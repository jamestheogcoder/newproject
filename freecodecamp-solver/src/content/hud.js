/* Small floating HUD inside freeCodeCamp Learn pages. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});

  let root = null;
  let statusEl = null;
  let detailEl = null;
  let pauseBtn = null;
  let stopBtn = null;
  let handlers = {};

  function createHud(options) {
    if (root && root.isConnected) return root;
    handlers = options || {};
    root = document.createElement('div');
    root.id = 'fccs-hud';
    root.className = 'fccs-hud fccs-hidden';
    root.setAttribute('data-fccs-hud', '1');
    root.innerHTML = [
      '<div class="fccs-hud-dot" aria-hidden="true"></div>',
      '<div class="fccs-hud-main">',
      '  <div class="fccs-hud-title">freeCodeCamp Solver</div>',
      '  <div class="fccs-hud-status">Idle</div>',
      '  <div class="fccs-hud-detail"></div>',
      '</div>',
      '<div class="fccs-hud-actions">',
      '  <button type="button" class="fccs-hud-btn" data-fccs-act="pause" title="Pause or resume">Pause</button>',
      '  <button type="button" class="fccs-hud-btn fccs-hud-btn-stop" data-fccs-act="stop" title="Stop current solve">Stop</button>',
      '</div>'
    ].join('');

    document.documentElement.appendChild(root);
    statusEl = root.querySelector('.fccs-hud-status');
    detailEl = root.querySelector('.fccs-hud-detail');
    pauseBtn = root.querySelector('[data-fccs-act="pause"]');
    stopBtn = root.querySelector('[data-fccs-act="stop"]');

    pauseBtn.addEventListener('click', () => {
      if (typeof handlers.onPauseToggle === 'function') handlers.onPauseToggle();
    });
    stopBtn.addEventListener('click', () => {
      if (typeof handlers.onStop === 'function') handlers.onStop();
    });
    return root;
  }

  function show() {
    if (root) root.classList.remove('fccs-hidden');
  }

  function hide() {
    if (root) root.classList.add('fccs-hidden');
  }

  function setStatus(text, kind) {
    if (!root) createHud({});
    root.classList.remove('fccs-hidden');
    root.dataset.kind = kind || 'idle';
    if (statusEl) statusEl.textContent = text || 'Idle';
  }

  function setDetail(text) {
    if (!root) return;
    if (detailEl) detailEl.textContent = text ? String(text).slice(0, 140) : '';
  }

  function setPaused(paused) {
    if (pauseBtn) pauseBtn.textContent = paused ? 'Resume' : 'Pause';
    if (root) root.classList.toggle('fccs-paused', !!paused);
  }

  NS.hud = {
    createHud,
    show,
    hide,
    setStatus,
    setDetail,
    setPaused
  };
})();
