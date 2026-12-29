/* Saves to localStorage. If it is blocked, full or damaged, the game keeps working from memory and says so honestly. */
(function () {
  'use strict';
  const SG = window.SG = window.SG || {}, memory = {}, unsaved = {}, PREFIX = 'sellgrandpa.';
  let writable = false, store = null, listener = null;
  try { store = window.localStorage; store.getItem(PREFIX + 'test'); } catch (e) { store = null; }
  // Writes, reads back and removes one separate key. It never touches the player's saves.
  function probe() {
    if (!store) return false; const k = PREFIX + 'test', v = 'ok' + Date.now();
    try { store.setItem(k, v); const same = store.getItem(k) === v; store.removeItem(k); return same; } catch (e) { return false; }
  }
  function put(key) { try { store.setItem(PREFIX + key, memory[key]); if (store.getItem(PREFIX + key) !== memory[key]) return false; delete unsaved[key]; return true; } catch (e) { return false; } }
  function flush() { return Object.keys(unsaved).every(put); }
  function report(now) { if (now === writable) return; writable = now; if (listener) listener(now); }
  writable = probe();
  SG.storage = {
    get persistent() { return writable; },
    // true: the browser gave no storage at all, so earlier progress (if any) cannot even be read
    get closed() { return !store; },
    onchange(fn) { listener = fn; },
    // Tries again, and writes only what this session could not write before.
    check() { report(probe() && flush()); return writable; },
    // The memory copy is the newest one; what was saved earlier is still readable even when writing stops working.
    get(key, fallback) {
      let raw = memory[key];
      if (raw === undefined) try { raw = store ? store.getItem(PREFIX + key) : null; } catch (e) { raw = null; }
      if (raw === null || raw === undefined) return fallback;
      try { const v = JSON.parse(raw); return v === null ? fallback : v; } catch (e) { return fallback; }
    },
    set(key, value) { memory[key] = JSON.stringify(value); unsaved[key] = 1; report(!!store && flush()); }
  };
})();
