/* Monaco editor bridge: file tabs, focus, paste/insert code, read value. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});

  function rawSleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function normalize(text) {
    return String(text || '').replace(/\r\n/g, '\n').trim();
  }

  function isTextareaUsable(el) {
    if (!el || !el.isConnected) return false;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    return el.offsetParent !== null || el.getClientRects().length > 0;
  }

  function allEditorTextareas() {
    return [...document.querySelectorAll('textarea.inputarea, .monaco-editor textarea')].filter(
      (el) => el.tagName === 'TEXTAREA'
    );
  }

  function fileLabel(file) {
    return `${file.name}.${file.ext}`;
  }

  function textareaMatchesFile(el, label) {
    const aria = String(el.getAttribute('aria-label') || '');
    return aria.toLowerCase().startsWith(label.toLowerCase() + ' editor') ||
      aria.toLowerCase().includes(label.toLowerCase() + ' editor content');
  }

  function getVisibleTextareas() {
    return allEditorTextareas().filter(isTextareaUsable);
  }

  function findTextareaForFile(label) {
    const visible = getVisibleTextareas();
    const exact = visible.filter((el) => textareaMatchesFile(el, label));
    if (exact.length) return exact[exact.length - 1];
    if (visible.length) return visible[visible.length - 1];
    const all = allEditorTextareas().filter((el) => textareaMatchesFile(el, label));
    return all.length ? all[all.length - 1] : null;
  }

  function findEditorTab(file) {
    const label = `${fileLabel(file)} Editor`.toLowerCase();
    const buttons = [...document.querySelectorAll('button')];
    for (const btn of buttons) {
      const text = (btn.innerText || btn.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (text === label) return btn;
    }
    return null;
  }

  async function activateFile(file) {
    const label = fileLabel(file);
    const existing = getVisibleTextareas().find((el) => textareaMatchesFile(el, label));
    if (existing) return existing;
    const tab = findEditorTab(file);
    if (!tab) {
      // Single-file editor: just return whatever textarea is visible.
      const any = getVisibleTextareas();
      if (any.length) return any[any.length - 1];
      throw new Error(`No editor found for ${label}`);
    }
    tab.click();
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline) {
      await rawSleep(100);
      const visible = getVisibleTextareas().find((el) => textareaMatchesFile(el, label));
      if (visible) return visible;
    }
    const fallback = getVisibleTextareas();
    if (fallback.length) return fallback[fallback.length - 1];
    throw new Error(`Editor tab for ${label} did not become active`);
  }

  function readTextareaValue(textarea) {
    if (!textarea) return '';
    // Monaco's textarea value mirrors the full model in freeCodeCamp's setup.
    const value = textarea.value || '';
    if (value) return value;
    const view = document.querySelector('.monaco-editor .view-lines');
    return view ? view.innerText || '' : '';
  }

  function dispatchSelectAll(textarea) {
    try {
      textarea.focus();
      textarea.setSelectionRange(0, textarea.value.length);
    } catch (_) {
      // ignore
    }
    try {
      textarea.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'a', code: 'KeyA', keyCode: 65, which: 65,
        ctrlKey: true, metaKey: false, bubbles: true, cancelable: true
      }));
    } catch (_) {
      // ignore
    }
  }

  async function tryPasteEvent(textarea, contents) {
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', contents);
      const event = new ClipboardEvent('paste', {
        clipboardData: dt,
        bubbles: true,
        cancelable: true
      });
      textarea.focus();
      textarea.dispatchEvent(event);
      await rawSleep(180);
      return normalize(readTextareaValue(textarea)) === normalize(contents);
    } catch (_) {
      return false;
    }
  }

  async function tryExecInsertText(textarea, contents) {
    try {
      textarea.focus();
      textarea.setSelectionRange(0, textarea.value.length);
      textarea.select();
      const ok = document.execCommand('insertText', false, contents);
      await rawSleep(200);
      if (ok && normalize(readTextareaValue(textarea)) === normalize(contents)) return true;
    } catch (_) {
      // fall through
    }
    try {
      // Direct value + input event fallback.
      textarea.focus();
      textarea.value = contents;
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      await rawSleep(200);
      return normalize(readTextareaValue(textarea)) === normalize(contents);
    } catch (_) {
      return false;
    }
  }

  async function tryClipboardThenPasteEvent(textarea, contents) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(contents);
      }
    } catch (_) {
      // permission/focus issue; synthetic paste below still carries data
    }
    return tryPasteEvent(textarea, contents);
  }

  /**
   * Set an editor file's contents.
   * Order: synthetic paste with DataTransfer -> clipboard-aware paste -> execCommand/input fallback.
   */
  async function setEditorContent(file, contents) {
    const textarea = await activateFile(file);
    const label = fileLabel(file);
    const expected = normalize(contents);

    dispatchSelectAll(textarea);
    await rawSleep(60);

    let ok = await tryClipboardThenPasteEvent(textarea, contents);
    if (!ok) {
      dispatchSelectAll(textarea);
      ok = await tryExecInsertText(textarea, contents);
    }
    if (!ok) {
      // Last resort: focus + select all via keyboard-like events, paste again.
      dispatchSelectAll(textarea);
      await rawSleep(80);
      ok = await tryPasteEvent(textarea, contents);
    }

    const actual = readTextareaValue(textarea);
    return {
      ok: ok || normalize(actual) === expected,
      file: label,
      length: actual.length
    };
  }

  async function applyFiles(files, options) {
    const opts = Object.assign({ onFile: null, pauseBetween: 250 }, options || {});
    const results = [];
    for (const file of files) {
      const res = await setEditorContent(file, file.contents || '');
      results.push(res);
      if (opts.onFile) opts.onFile(res);
      if (opts.pauseBetween) await rawSleep(opts.pauseBetween);
    }
    return results;
  }

  NS.editor = {
    activateFile,
    allEditorTextareas,
    getVisibleTextareas,
    findTextareaForFile,
    findEditorTab,
    readTextareaValue,
    setEditorContent,
    applyFiles
  };
})();
