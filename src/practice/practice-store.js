(() => {
  "use strict";

  function create(activity, onWriteError = () => {}) {
    if (typeof activity !== "string" || !/^[a-z][a-z0-9-]*$/.test(activity)) throw new TypeError("Invalid activity id");
    // Keep the original programming records and drafts readable in place.
    const root = activity === "programming" ? "typecraft." : "typecraft.activity." + activity + ".";
    const recordsPrefix = root + "record.";
    const draftsPrefix = root + "draft.";

    function read(key) {
      try { return JSON.parse(localStorage.getItem(key)); }
      catch { return null; }
    }
    function write(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; }
      catch { onWriteError(); return false; }
    }
    function entries(prefix, skip) {
      const found = [];
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (!key?.startsWith(prefix) || skip?.has(key)) continue;
          const value = read(key);
          if (value && typeof value === "object") found.push({ key, value });
        }
      } catch { /* An unavailable store still permits a live practice session. */ }
      return found;
    }
    const draftPrefix = group => draftsPrefix + encodeURIComponent(group).replace(/\./g, "%2E") + ".";
    return {
      recordsPrefix, draftsPrefix,
      records(skip) {
        return entries(recordsPrefix, skip).map(({ key, value }) => ({ ...value, id: key }));
      },
      saveResult(result, draft) {
        const uid = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2);
        const record = { ...result, id: recordsPrefix + uid };
        // Keep the checkpoint when storage is unavailable or full.
        if (write(record.id, record) && draft) this.removeDraft(draft.group, draft.id);
        return record;
      },
      readDraft(group, id) { return read(draftPrefix(group) + id); },
      saveDraft(group, id, snapshot) { return write(draftPrefix(group) + id, snapshot); },
      removeDraft(group, id) {
        try { localStorage.removeItem(draftPrefix(group) + id); } catch { /* No stored draft. */ }
      },
      drafts(group) {
        const prefix = draftPrefix(group);
        return entries(prefix).map(({ key, value }) => ({ id: key.slice(prefix.length), value }));
      }
    };
  }
  window.TypePracticeStore = { create };
})();
