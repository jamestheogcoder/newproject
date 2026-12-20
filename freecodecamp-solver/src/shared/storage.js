/* Settings storage helpers (chrome.storage.local). */
(function () {
  const NS = (globalThis.FCCSolverShared = globalThis.FCCSolverShared || {});

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function mergeDeep(base, patch) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base || {});
    if (!isPlainObject(patch)) return out;
    for (const key of Object.keys(patch)) {
      const bv = out[key];
      const pv = patch[key];
      if (isPlainObject(bv) && isPlainObject(pv)) {
        out[key] = mergeDeep(bv, pv);
      } else if (pv !== undefined) {
        out[key] = pv;
      }
    }
    return out;
  }

  function getSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get([NS.STORAGE_KEYS.SETTINGS], (result) => {
        const stored = (result && result[NS.STORAGE_KEYS.SETTINGS]) || {};
        resolve(mergeDeep(NS.DEFAULT_SETTINGS, stored));
      });
    });
  }

  function saveSettings(partial) {
    return getSettings().then((current) => {
      const next = mergeDeep(current, partial);
      return new Promise((resolve) => {
        chrome.storage.local.set({ [NS.STORAGE_KEYS.SETTINGS]: next }, () => resolve(next));
      });
    });
  }

  function onSettingsChanged(callback) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (!changes[NS.STORAGE_KEYS.SETTINGS]) return;
      const next = mergeDeep(NS.DEFAULT_SETTINGS, changes[NS.STORAGE_KEYS.SETTINGS].newValue || {});
      callback(next);
    });
  }

  NS.storage = {
    mergeDeep,
    getSettings,
    saveSettings,
    onSettingsChanged
  };
})();
