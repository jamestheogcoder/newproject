/* Auto-closes/hides freeCodeCamp popups: donation ad, project preview, mobile app modal. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});

  let observer = null;
  let timer = null;
  let running = false;
  const hiddenDonationDialogs = new WeakSet();

  function log(level, message) {
    if (typeof NS.log === 'function') NS.log(level, message);
  }

  function getDonationDialog() {
    const modal = document.querySelector('[role="dialog"] .donation-modal');
    if (!modal) return null;
    return modal.closest('[role="dialog"]');
  }

  function tickDonation() {
    const behavior = (NS.settings && NS.settings.behavior) || {};
    if (behavior.skipDonationAd === false) return;
    const dialog = getDonationDialog();
    if (!dialog) return;

    // Hide the 20-second animated ad overlay so it does not block interaction.
    if (!hiddenDonationDialogs.has(dialog)) {
      hiddenDonationDialogs.add(dialog);
      dialog.dataset.fccsHidden = '1';
      dialog.style.opacity = '0';
      dialog.style.pointerEvents = 'none';
      log('info', 'Detected donation ad; hiding overlay while it finishes.');
    }

    const closeBtn =
      dialog.querySelector('button.close-button') ||
      NS.modal.findVisibleButton(/Ask me later|^Close$/i, dialog) ||
      dialog.querySelector('button.close-button');
    if (closeBtn && !dialog.dataset.fccsCloseClicked) {
      dialog.dataset.fccsCloseClicked = '1';
      closeBtn.click();
      log('info', 'Closed donation ad (Ask me later).');
    }
  }

  function tickPreview() {
    const behavior = (NS.settings && NS.settings.behavior) || {};
    if (behavior.closePreviewModal === false) return;
    const dialog = NS.modal.getVisibleDialog();
    if (!dialog) return;
    const text = NS.modal.normalizeText(dialog.innerText || '');
    if (!/preview of what you will build/i.test(text)) return;
    if (dialog.dataset.fccsPreviewClosing === '1') return;
    const start = NS.modal.findVisibleButton(/Start coding/i, dialog);
    const close = NS.modal.findVisibleButton(/^Close/i, dialog);
    const target = start || close;
    if (target) {
      dialog.dataset.fccsPreviewClosing = '1';
      target.click();
      log('info', 'Closed project preview modal.');
    }
  }

  function tickMobileApp() {
    const dialog = NS.modal.getVisibleDialog();
    if (!dialog) return;
    const text = NS.modal.normalizeText(dialog.innerText || '');
    if (!/freeCodeCamp mobile app|download the app|mobile app/i.test(text)) return;
    const dismiss = NS.modal.findVisibleButton(/Remind me later|Not now|Maybe later|No thanks|^Close/i, dialog);
    if (dismiss) {
      dismiss.click();
      log('info', 'Closed mobile app modal.');
    }
  }

  function tick() {
    if (!running) return;
    try {
      tickDonation();
      tickPreview();
      tickMobileApp();
    } catch (_) {
      // never break the page
    }
  }

  function start() {
    if (running) return;
    running = true;
    timer = setInterval(tick, 450);
    try {
      observer = new MutationObserver(() => tick());
      observer.observe(document.body, { childList: true, subtree: true });
    } catch (_) {
      observer = null;
    }
    tick();
  }

  function stop() {
    running = false;
    if (timer) clearInterval(timer);
    if (observer) observer.disconnect();
    timer = null;
    observer = null;
  }

  NS.popupSkipper = { start, stop, tick };
})();
