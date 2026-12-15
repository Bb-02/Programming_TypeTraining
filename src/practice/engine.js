(() => {
  'use strict';

  const checkpointVersion = 1;
  const normalize = material => String((typeof material === 'string' ? material : material?.text) ?? '').replace(/\r\n?/g, '\n');
  const countCharacters = value => Array.from(value).length;
  const isCount = value => Number.isSafeInteger(value) && value >= 0;

  function validCheckpoint(material, saved) {
    const text = normalize(material);
    if (!text || !saved || saved.version !== checkpointVersion || saved.text !== text ||
        !['running', 'paused'].includes(saved.status) || typeof saved.wrong !== 'string') return false;
    const { index, attempts, correct, errors, backspaces, replacedErrors = 0, elapsedMs, misses } = saved;
    if (![index, attempts, correct, errors, backspaces, replacedErrors, elapsedMs].every(isCount) ||
        attempts === 0 || attempts !== correct + errors || index > text.length ||
        (index === text.length && !saved.wrong)) return false;
    // A saved cursor must fall between complete code points.
    if (index && /[\uD800-\uDBFF]/.test(text.charAt(index - 1)) &&
        /[\uDC00-\uDFFF]/.test(text.charAt(index))) return false;
    const kept = countCharacters(text.slice(0, index));
    const wrongCount = countCharacters(saved.wrong);
    if (kept > correct || wrongCount + replacedErrors > errors ||
        attempts - backspaces - replacedErrors !== kept + wrongCount) return false;
    if (!misses || typeof misses !== 'object' || Array.isArray(misses)) return false;
    let recordedErrors = 0;
    for (const [key, count] of Object.entries(misses)) {
      if (countCharacters(key) !== 1 || !text.includes(key) || !isCount(count) || count === 0) return false;
      recordedErrors += count;
      if (recordedErrors > errors) return false;
    }
    return true;
  }

  function create({ onChange = () => {}, onComplete = () => {}, onFeedback = () => {}, correctionMode = 'backspace', createTracker } = {}) {
    if (correctionMode !== 'retry') correctionMode = 'backspace';
    let text = '';
    let indentWithTab = false;
    let acceptFullWidthSpace = false;
    let index = 0;
    let characters = 0;
    let wrong = '';
    let attempts = 0;
    let correct = 0;
    let errors = 0;
    let backspaces = 0;
    let replacedErrors = 0;
    let misses = Object.create(null);
    let status = 'ready';
    let pausedBy = '';
    let accumulated = 0;
    let startedAt = null;
    let tick = null;
    let field = null;
    let composing = false;
    let compositionVersion = 0;
    let tracker;

    function elapsed() {
      return accumulated + (startedAt === null ? 0 : performance.now() - startedAt);
    }

    function snapshot() {
      const elapsedMs = Math.round(elapsed());
      return {
        version: checkpointVersion, text, index, characters, wrong, attempts, correct, errors,
        backspaces, replacedErrors, correctionMode, elapsedMs, status, pausedBy,
        wpm: elapsedMs > 0 ? Math.round(characters * 12000 / Math.max(1000, elapsedMs)) : 0,
        accuracy: attempts ? Math.round(100 * correct / attempts) : 100,
        progress: text.length ? 100 * index / text.length : 0,
        misses: { ...misses }
      };
    }

    function notify(gesture) {
      onChange(snapshot(), gesture);
    }

    function startClockOnEdit() {
      // An IME candidate may arrive after blur. Keep that edit, but stay paused.
      if (startedAt !== null || status === 'paused') return;
      status = 'running';
      startedAt = performance.now();
      tick = setInterval(notify, 250);
    }

    function stopClock() {
      accumulated = elapsed();
      startedAt = null;
      clearInterval(tick);
      tick = null;
    }

    function buffer() {
      return text.slice(0, index) + wrong;
    }

    function syncField() {
      if (!field || composing) return;
      const value = buffer();
      if (field.value !== value) field.value = value;
      if (field.selectionStart !== value.length || field.selectionEnd !== value.length) {
        field.setSelectionRange(value.length, value.length);
      }
    }

    function useMaterial(material) {
      text = normalize(material);
      // The original string API used code indentation. Plain documents opt in.
      indentWithTab = typeof material === 'string' || material?.indentWithTab === true;
      acceptFullWidthSpace = material?.acceptFullWidthSpace === true;
    }

    function start(material) {
      stopClock();
      useMaterial(material);
      tracker = createTracker?.(text);
      index = characters = attempts = correct = errors = backspaces = replacedErrors = accumulated = 0;
      wrong = pausedBy = '';
      misses = Object.create(null);
      composing = false;
      compositionVersion++;
      status = 'ready';
      syncField();
      notify();
    }

    function restore(material, saved) {
      if (!validCheckpoint(material, saved)) {
        start(material);
        return false;
      }
      stopClock();
      useMaterial(material);
      tracker = createTracker?.(text, saved.positions);
      ({ index, wrong, attempts, correct, errors, backspaces } = saved);
      replacedErrors = saved.replacedErrors ?? 0;
      characters = countCharacters(text.slice(0, index));
      accumulated = saved.elapsedMs;
      misses = Object.assign(Object.create(null), saved.misses);
      composing = false;
      compositionVersion++;
      status = 'paused';
      pausedBy = 'restore';
      syncField();
      notify();
      return true;
    }

    function pause(reason = 'manual') {
      tracker?.interrupt();
      if (status === 'complete' || (status === 'ready' && reason === 'blur')) return;
      if (status === 'running') stopClock();
      if (status !== 'paused' || reason !== 'blur') pausedBy = reason;
      status = 'paused';
      notify();
    }

    function resume() {
      if (status !== 'paused') return;
      pausedBy = '';
      // Focus makes the draft editable. Only the next edit resumes its clock.
      status = attempts || accumulated ? 'running' : 'ready';
      syncField();
      notify();
    }

    function editable(finishingComposition = false) {
      return Boolean(text) && (status === 'ready' || status === 'running' ||
        (finishingComposition && status === 'paused'));
    }

    function setCorrectionMode(mode) {
      if ((mode !== 'backspace' && mode !== 'retry') || mode === correctionMode) return;
      correctionMode = mode;
      notify();
    }

    function changedBuffer(feedback, gesture) {
      syncField();
      if (index === text.length && !wrong) {
        stopClock();
        status = 'complete';
        const state = snapshot();
        const result = {
          wpm: state.wpm, accuracy: state.accuracy, elapsedMs: state.elapsedMs,
          attempts, correct, errors, backspaces, replacedErrors, characters, misses: { ...misses },
          finishedAt: new Date().toISOString()
        };
        result.correctionMode = correctionMode;
        if (tracker) result.insights = tracker.finish();
        onChange(state, gesture);
        onFeedback('complete');
        onComplete(result, state);
      } else {
        notify(gesture);
        onFeedback(feedback);
      }
    }

    function append(value, finishComposition = false, direct = true) {
      if (!editable(finishComposition) || !value) return;
      startClockOnEdit();
      const priorErrors = errors;
      const priorReplaced = replacedErrors;
      const measure = direct && !finishComposition && value.length === 1 && !wrong && status === 'running';
      if (!measure) tracker?.interrupt();
      for (const character of value) {
        const target = index < text.length ? String.fromCodePoint(text.codePointAt(index)) : '';
        // An IME may alternate the two double quotes independently of our cursor.
        const matches = character === target ||
          (acceptFullWidthSpace && target === ' ' && character === '\u3000') ||
          (target === '“' && character === '”') || (target === '”' && character === '“');
        attempts++;
        if (measure && target) tracker?.observe(index, matches, performance.now());
        if (wrong && correctionMode === 'retry' && matches) {
          replacedErrors += countCharacters(wrong);
          wrong = '';
        }
        if (!wrong && matches) {
          correct++;
          characters++;
          index += target.length;
        } else {
          wrong += character;
          errors++;
          if (target) misses[target] = (misses[target] || 0) + 1;
        }
      }
      const singleKey = direct && !finishComposition && value.length === 1;
      changedBuffer(errors > priorErrors ? 'error' : replacedErrors > priorReplaced ? 'correct' : 'type', singleKey ? 'key' : 'indirect');
    }

    function removeLast() {
      tracker?.interrupt();
      const source = wrong || text.slice(0, index);
      if (!source) return;
      startClockOnEdit();
      const last = source.charCodeAt(source.length - 1);
      const size = last >= 0xdc00 && last <= 0xdfff && source.length >= 2 ? 2 : 1;
      if (wrong) wrong = wrong.slice(0, -size);
      else {
        index -= size;
        characters--;
      }
      backspaces++;
    }

    function readInput(finishComposition = false, direct = true) {
      if (!field || composing) return;
      if (!editable(finishComposition)) {
        syncField();
        return;
      }
      const value = field.value;
      const previous = buffer();
      if (value === previous) return;
      if (value.startsWith(previous)) {
        append(value.slice(previous.length), finishComposition, direct);
        return;
      }
      if (previous.startsWith(value)) {
        const feedback = wrong ? 'correct' : 'type';
        for (const _ of previous.slice(value.length)) removeLast();
        changedBuffer(feedback, direct && !finishComposition && previous.length - value.length === 1 ? 'backspace' : 'indirect');
        return;
      }
      // The exercise has a single writing position. Ignore edits to earlier text.
      syncField();
    }

    function blockedType(type) {
      return /^(insertFromPaste|insertFromDrop|insertFromYank|deleteByCut|deleteByDrag|history)/.test(type || '');
    }

    function keydown(event) {
      if (!editable() || composing || event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const prefix = text.slice(text.lastIndexOf('\n', index - 1) + 1, index);
        const indentation = indentWithTab && /^[ \t]*$/.test(prefix) && text.slice(index).match(/^ {1,4}/);
        const inserted = text[index] === '\t' ? '\t' : indentation && indentation[0];
        if (inserted) {
          event.preventDefault();
          if (!wrong || correctionMode === 'retry') append(inserted, false, false);
        }
      } else if (event.key === 'Backspace' && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (wrong || index) {
          const feedback = wrong ? 'correct' : 'type';
          removeLast();
          changedBuffer(feedback, event.repeat ? 'indirect' : 'backspace');
        }
      }
    }

    function beforeinput(event) {
      if (blockedType(event.inputType) || !editable(composing)) {
        event.preventDefault();
        return;
      }
      if (!composing && !event.isComposing && !/Composition/i.test(event.inputType || '')) {
        syncField();
      }
    }

    function input(event) {
      if (blockedType(event.inputType)) syncField();
      else if (!event.isComposing) readInput(false, !/Composition|Replacement/i.test(event.inputType || ''));
    }

    function compositionstart() {
      if (!editable()) return;
      tracker?.interrupt();
      composing = true;
      compositionVersion++;
      if (startedAt === null) {
        startClockOnEdit();
        notify();
      }
    }

    function compositionend() {
      if (!composing) return;
      const version = compositionVersion;
      // Browsers differ on whether the committed input event precedes compositionend.
      // Compare the native buffer after both events so the candidate is counted once.
      queueMicrotask(() => {
        if (version !== compositionVersion) return;
        composing = false;
        // A candidate started while the editor was active may commit after blur.
        // Accept that final edit while keeping the clock paused.
        readInput(true);
      });
    }

    function focus() {
      if (status === 'paused' && pausedBy === 'blur') resume();
    }

    function blur() {
      if (!composing) readInput();
      pause('blur');
    }

    const prevent = event => event.preventDefault();
    const listeners = {
      keydown, beforeinput, input, compositionstart, compositionend, focus, blur,
      paste: prevent, drop: prevent, cut: prevent
    };

    function bind(textarea) {
      if (field === textarea) return;
      if (field) {
        for (const [type, handler] of Object.entries(listeners)) field.removeEventListener(type, handler);
        pause('blur');
      }
      field = textarea;
      composing = false;
      compositionVersion++;
      if (!field) return;
      field.spellcheck = false;
      field.setAttribute('autocapitalize', 'off');
      field.setAttribute('autocomplete', 'off');
      field.setAttribute('autocorrect', 'off');
      for (const [type, handler] of Object.entries(listeners)) field.addEventListener(type, handler);
      syncField();
    }

    function checkpoint() {
      return {...snapshot(), positions:tracker?.checkpoint()};
    }
    return { start, restore, reset: () => start({ text, indentWithTab, acceptFullWidthSpace }), bind, pause, resume, snapshot, checkpoint, setCorrectionMode };
  }

  window.TypeEngine = { create, validCheckpoint };
})();
