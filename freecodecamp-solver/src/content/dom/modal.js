/* Modal, button, and wait helpers for freeCodeCamp's React UI. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0';
  }

  function normalizeText(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  function getVisibleDialogs() {
    return [...document.querySelectorAll('[role="dialog"]')].filter(isVisible);
  }

  function getVisibleDialog() {
    const dialogs = getVisibleDialogs();
    return dialogs.length ? dialogs[dialogs.length - 1] : null;
  }

  function findVisibleButton(matcher, root) {
    const scope = root || document;
    const regex = matcher instanceof RegExp ? matcher : new RegExp(matcher, 'i');
    const buttons = [...scope.querySelectorAll('button, [role="button"]')];
    for (const btn of buttons) {
      if (!isVisible(btn)) continue;
      const text = normalizeText(btn.innerText || btn.textContent || '');
      const aria = normalizeText(btn.getAttribute('aria-label') || '');
      if (regex.test(text) || regex.test(aria)) return btn;
    }
    return null;
  }

  function clickVisibleButton(matcher, root) {
    const btn = findVisibleButton(matcher, root);
    if (!btn) return null;
    btn.click();
    return btn;
  }

  async function waitFor(predicate, options) {
    const opts = Object.assign({ timeout: 10000, interval: 120 }, options || {});
    const deadline = Date.now() + opts.timeout;
    while (Date.now() < deadline) {
      try {
        const value = predicate();
        if (value) return value;
      } catch (_) {
        // keep polling
      }
      await NS.humanizer.rawSleep(opts.interval);
    }
    try {
      return predicate() || null;
    } catch (_) {
      return null;
    }
  }

  async function waitForDialog(options) {
    const opts = Object.assign({ timeout: 10000, predicate: null }, options || {});
    return waitFor(() => {
      const dialogs = getVisibleDialogs();
      if (!dialogs.length) return null;
      if (!opts.predicate) return dialogs[dialogs.length - 1];
      for (let i = dialogs.length - 1; i >= 0; i--) {
        if (opts.predicate(dialogs[i])) return dialogs[i];
      }
      return null;
    }, { timeout: opts.timeout, interval: 150 });
  }

  function isCompletionDialog(dialog) {
    if (!dialog) return false;
    if (dialog.querySelector('[data-testid="fcc-completion-success-icon"]')) return true;
    return !!findVisibleButton(/Submit and go|Go to next challenge/i, dialog);
  }

  async function waitForUrlChange(oldUrl, job, timeout) {
    const changed = await waitFor(() => location.href !== oldUrl, {
      timeout: timeout || 15000,
      interval: 150
    });
    if (!changed) return false;
    // Give Gatsby a moment to render the next page.
    if (job) await job.sleep(350);
    else await NS.humanizer.rawSleep(350);
    return true;
  }

  /** Click the completion modal's submit/next button and wait for navigation. */
  async function submitCompletionAndWaitForNavigation(job, log) {
    const dialog = await waitForDialog({
      timeout: 10000,
      predicate: (d) => isCompletionDialog(d) || !!findVisibleButton(/Submit and go|Go to next challenge/i, d)
    });
    if (!dialog) throw new Error('Completion modal did not appear');
    if (job) await job.sleep(job.rand(350, 900));
    const oldUrl = location.href;
    const btn = findVisibleButton(/Submit and go|Go to next challenge/i, dialog);
    if (!btn) throw new Error('Submit/next button not found in completion modal');
    btn.click();
    const navigated = await waitForUrlChange(oldUrl, job, 15000);
    if (!navigated && log) log('warn', 'Submitted, but URL did not change (may be the last challenge in the block).');
    return { navigated, url: location.href };
  }

  async function closePreviewModal(job, log) {
    const settings = NS.settings && NS.settings.behavior;
    if (settings && settings.closePreviewModal === false) return false;
    const dialog = getVisibleDialog();
    if (!dialog) return false;
    const text = normalizeText(dialog.innerText || '');
    if (!/preview of what you will build/i.test(text)) return false;
    const start = findVisibleButton(/Start coding/i, dialog);
    const close = findVisibleButton(/^Close/i, dialog);
    const target = start || close;
    if (!target) return false;
    target.click();
    if (log) log('info', 'Closed project preview modal');
    if (job) await job.sleep(job.rand(400, 900));
    else await NS.humanizer.rawSleep(500);
    return true;
  }

  NS.modal = {
    isVisible,
    normalizeText,
    getVisibleDialogs,
    getVisibleDialog,
    findVisibleButton,
    clickVisibleButton,
    waitFor,
    waitForDialog,
    isCompletionDialog,
    waitForUrlChange,
    submitCompletionAndWaitForNavigation,
    closePreviewModal
  };
})();
