(() => {
  "use strict";

  function create({read, write, sound, reactions, onDisplayChange}) {
    const get = id => document.getElementById(id);
    const panel = get("settings");
    const soundLevel = get("settings-sound-level");
    const quickLevel = get("sound-level");
    const tone = get("sound-tone");
    const frequency = get("reaction-frequency");
    const soundPreview = get("preview-sound");
    const reactionPreview = get("preview-reaction");
    frequency.replaceChildren(...Object.entries(TypeReactions.frequencies).map(([value, rule]) => new Option(rule.label, value)));

    function previewLabel(button, off, name) {
      button.querySelector(".preview-label").textContent = off ? "小音量试听" : "试听";
      button.setAttribute("aria-label", (off ? "以小音量试听" : "试听") + name);
    }
    function applySoundLevel(value) {
      sound.setLevel(value);
      soundLevel.value = quickLevel.value = sound.level;
      previewLabel(soundPreview, sound.level === "off", "击键音");
    }
    for (const control of [soundLevel, quickLevel]) {
      control.onchange = () => {
        applySoundLevel(control.value);
        write("soundLevel", sound.level);
        if (control === quickLevel) {
          sound.unlock();
          sound.play("type");
        }
      };
    }
    function applyTone(value) {
      sound.setTone(value);
      tone.value = sound.tone;
    }
    tone.onchange = () => {
      applyTone(tone.value);
      write("soundTone", sound.tone);
    };
    soundPreview.onclick = () => {
      reactions.stop();
      sound.preview();
    };
    reactionPreview.onclick = () => {
      sound.stopPreview();
      reactions.preview();
    };

    function applyReactions(value) {
      const prefs = reactions.configure(value);
      get("reaction-level").value = prefs.level;
      frequency.value = prefs.frequency;
      get("reaction-lines").value = prefs.lines ? "all" : "short";
      get("reaction-frequency-hint").textContent = TypeReactions.frequencies[prefs.frequency].description;
      previewLabel(reactionPreview, prefs.level === "off", "角色反应");
      return prefs;
    }
    get("reaction-settings").onchange = () => {
      write("reactions", applyReactions({level:get("reaction-level").value, frequency:frequency.value,
        lines:get("reaction-lines").value === "all"}));
    };

    const editorTheme = get("editor-theme"), theme = get("settings-editor-theme");
    function applyTheme(value) {
      const selected = [...editorTheme.options].some(option => option.value === value) ? value : "vscode";
      get("practice-editor").dataset.theme = selected;
      theme.value = editorTheme.value = selected;
    }
    for (const control of [theme, editorTheme]) {
      control.onchange = () => {
        applyTheme(control.value);
        write("editorTheme", editorTheme.value);
      };
    }
    function applyDisplay(prefs) {
      const root = document.documentElement;
      root.dataset.codeSize = prefs?.codeSize === "large" ? "large" : "standard";
      root.dataset.motion = prefs?.motion === "reduced" ? "reduced" : "system";
      for (const input of panel.querySelectorAll('input[name="codeSize"],input[name="motion"]')) {
        input.checked = root.dataset[input.name] === input.value;
      }
      onDisplayChange();
    }
    panel.addEventListener("change", event => {
      if (!event.target.matches('input[name="codeSize"],input[name="motion"]')) return;
      const prefs = {codeSize:panel.querySelector('input[name="codeSize"]:checked').value,
        motion:panel.querySelector('input[name="motion"]:checked').value};
      applyDisplay(prefs);
      write("display", prefs);
    });
    const bindings = {soundLevel:applySoundLevel, soundTone:applyTone, reactions:applyReactions, editorTheme:applyTheme, display:applyDisplay};
    function sync(key) {
      for (const [name, apply] of Object.entries(bindings)) {
        if (!key || key === "typecraft." + name) apply(read(name, null));
      }
    }
    sync();
    function stopPreview() {
      sound.stopPreview();
      reactions.stop();
    }
    return {sync, stopPreview};
  }
  window.TypeSettings = {create};
})();
