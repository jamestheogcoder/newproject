/* Popup UI for freeCodeCamp Solver. */
(function () {
  const Shared = globalThis.FCCSolverShared;
  const MESSAGE = Shared.MESSAGE;

  const $ = (id) => document.getElementById(id);
  const els = {
    version: $('version'),
    tabStatus: $('tabStatus'),
    tabMeta: $('tabMeta'),
    solveBtn: $('solveBtn'),
    pauseBtn: $('pauseBtn'),
    stopBtn: $('stopBtn'),
    runCourseBtn: $('runCourseBtn'),
    verifyCourseBtn: $('verifyCourseBtn'),
    courseResult: $('courseResult'),
    baseUrl: $('baseUrl'),
    apiKey: $('apiKey'),
    toggleKeyBtn: $('toggleKeyBtn'),
    model: $('model'),
    temperature: $('temperature'),
    maxTokens: $('maxTokens'),
    testBtn: $('testBtn'),
    testResult: $('testResult'),
    enabled: $('enabled'),
    autoSolve: $('autoSolve'),
    autoRunCourse: $('autoRunCourse'),
    stopAtExam: $('stopAtExam'),
    skipDonationAd: $('skipDonationAd'),
    closePreviewModal: $('closePreviewModal'),
    useAnswerKey: $('useAnswerKey'),
    humanize: $('humanize'),
    maxRepairAttempts: $('maxRepairAttempts'),
    saveBtn: $('saveBtn'),
    saveResult: $('saveResult'),
    logList: $('logList'),
    clearLogsBtn: $('clearLogsBtn')
  };

  let activeTab = null;
  let lastTabState = null;
  let saveTimer = null;
  let logs = [];

  function setInline(el, text, cls) {
    el.textContent = text || '';
    el.className = 'inline-result' + (cls ? ' ' + cls : '');
  }

  function fillForm(settings) {
    const p = settings.provider || {};
    const b = settings.behavior || {};
    els.baseUrl.value = p.baseUrl || '';
    els.apiKey.value = p.apiKey || '';
    els.model.value = p.model || '';
    els.temperature.value = typeof p.temperature === 'number' ? p.temperature : 0.3;
    els.maxTokens.value = typeof p.maxTokens === 'number' ? p.maxTokens : 4096;
    els.enabled.checked = b.enabled !== false;
    els.autoSolve.checked = b.autoSolve !== false;
    els.autoRunCourse.checked = !!b.autoRunCourse;
    els.stopAtExam.checked = b.stopAtExam !== false;
    els.skipDonationAd.checked = b.skipDonationAd !== false;
    els.closePreviewModal.checked = b.closePreviewModal !== false;
    els.useAnswerKey.checked = b.useAnswerKey !== false;
    els.humanize.value = b.humanize || 'normal';
    els.maxRepairAttempts.value = typeof b.maxRepairAttempts === 'number' ? b.maxRepairAttempts : 5;
  }

  function collectSettings() {
    const temp = parseFloat(els.temperature.value);
    const maxTokens = parseInt(els.maxTokens.value, 10);
    const maxRepair = parseInt(els.maxRepairAttempts.value, 10);
    return {
      provider: {
        baseUrl: els.baseUrl.value.trim(),
        apiKey: els.apiKey.value.trim(),
        model: els.model.value.trim(),
        temperature: Number.isFinite(temp) ? temp : 0.3,
        maxTokens: Number.isFinite(maxTokens) ? maxTokens : 4096
      },
      behavior: {
        enabled: els.enabled.checked,
        autoSolve: els.autoSolve.checked,
        autoRunCourse: els.autoRunCourse.checked,
        stopAtExam: els.stopAtExam.checked,
        skipDonationAd: els.skipDonationAd.checked,
        closePreviewModal: els.closePreviewModal.checked,
        useAnswerKey: els.useAnswerKey.checked,
        humanize: els.humanize.value,
        maxRepairAttempts: Number.isFinite(maxRepair) ? Math.max(0, maxRepair) : 5
      }
    };
  }

  async function persist(showMessage) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      await Shared.storage.saveSettings(collectSettings());
      if (showMessage) setInline(els.saveResult, 'Saved', 'ok');
    } catch (error) {
      setInline(els.saveResult, 'Save failed: ' + (error && error.message ? error.message : String(error)), 'error');
    }
  }

  function scheduleAutoSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      persist(false);
    }, 450);
  }

  function formatTime(ts) {
    try {
      return new Date(ts).toLocaleTimeString([], { hour12: false });
    } catch (_) {
      return '';
    }
  }

  function renderLogs(list) {
    if (Array.isArray(list)) logs = list;
    els.logList.innerHTML = '';
    if (!logs.length) {
      const empty = document.createElement('div');
      empty.className = 'log-empty';
      empty.textContent = 'No activity yet.';
      els.logList.appendChild(empty);
      return;
    }
    for (const entry of logs.slice(-60)) {
      const line = document.createElement('div');
      line.className = 'log-line' + (entry.level ? ' ' + entry.level : '');
      const time = document.createElement('span');
      time.className = 'log-time';
      time.textContent = formatTime(entry.ts);
      const msg = document.createElement('span');
      msg.className = 'log-msg';
      msg.textContent = entry.message || '';
      line.appendChild(time);
      line.appendChild(msg);
      els.logList.appendChild(line);
    }
    els.logList.scrollTop = els.logList.scrollHeight;
  }

  async function refreshLogs() {
    const res = await Shared.messages.sendRuntimeMessage({ type: MESSAGE.GET_STATE });
    if (res && res.ok && res.state) renderLogs(res.state.logs || []);
  }

  function setCourseResult(text, cls) {
    els.courseResult.textContent = text || '';
    els.courseResult.className = 'course-result' + (cls ? ' ' + cls : '');
  }

  function disablePageButtons(disabled) {
    els.solveBtn.disabled = disabled;
    els.pauseBtn.disabled = disabled;
    els.stopBtn.disabled = disabled;
    els.runCourseBtn.disabled = disabled;
    els.verifyCourseBtn.disabled = disabled;
  }

  function updateTabUi(state) {
    lastTabState = state;
    if (!state) {
      els.tabStatus.textContent = 'freeCodeCamp tab not connected.';
      els.tabMeta.textContent = 'Open a freeCodeCamp /learn page and reload it after installing.';
      disablePageButtons(true);
      return;
    }
    const active = !!(state.runtime && state.runtime.active);
    const paused = !!(state.runtime && state.runtime.paused);
    els.tabStatus.textContent = state.status || 'Idle';
    const bits = [];
    if (state.title) bits.push(state.title);
    else if (state.route && state.route.challengeSlug) bits.push(state.route.challengeSlug);
    if (state.kind) bits.push(state.kind);
    if (state.challengeId) bits.push('id ' + state.challengeId);
    if (state.solved) bits.push('solved in this tab');
    if (state.courseRun && state.courseRun.active) bits.push('course run active');
    els.tabMeta.textContent = bits.filter(Boolean).join(' · ') || (state.pathname || '');
    els.solveBtn.disabled = active;
    els.solveBtn.textContent = active ? 'Solving…' : 'Auto Solve';
    els.pauseBtn.disabled = !active;
    els.pauseBtn.textContent = paused ? 'Resume' : 'Pause';
    els.stopBtn.disabled = !active && !(state.courseRun && state.courseRun.active);
    els.runCourseBtn.disabled = active;
    els.verifyCourseBtn.disabled = false;
  }

  function formatVerifyReport(report) {
    if (!report || !report.ok) {
      return { text: (report && report.error) || 'Verification failed', cls: 'error' };
    }
    const lines = [
      `${report.superblock}: ${report.completedCount}/${report.total} completed · ${report.remainingCount} remaining`
    ];
    if (!report.signedIn) {
      lines.push('Signed out — using this tab\'s local solved list. Sign in for a full server audit.');
    }
    const blocks = report.blocks || [];
    for (const b of blocks.slice(0, 8)) {
      const where = [b.chapter, b.module].filter(Boolean).join(' / ');
      lines.push(`• ${b.block}${where ? ` (${where})` : ''}: ${b.missing}/${b.total} missing`);
    }
    if (blocks.length > 8) lines.push(`…and ${blocks.length - 8} more block(s) with missing challenges.`);
    return { text: lines.join('\n'), cls: report.remainingCount ? 'warn' : 'ok' };
  }

  async function refreshTabState() {
    if (!activeTab || !activeTab.url || !/^https:\/\/www\.freecodecamp\.org\/learn\//.test(activeTab.url)) {
      els.tabStatus.textContent = 'Not on a freeCodeCamp Learn page.';
      els.tabMeta.textContent = activeTab && activeTab.url ? activeTab.url : '';
      disablePageButtons(true);
      return;
    }
    const res = await Shared.messages.sendTabMessage(activeTab.id, { type: MESSAGE.GET_TAB_STATE });
    if (!res || !res.ok) {
      els.tabStatus.textContent = 'Reload the freeCodeCamp tab to connect.';
      els.tabMeta.textContent = (res && res.error) || 'Content script not available on this tab yet.';
      disablePageButtons(true);
      return;
    }
    updateTabUi(res.state);
  }

  function queryActiveTab() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs && tabs.length ? tabs[0] : null);
      });
    });
  }

  async function onSolveClick() {
    if (!activeTab) return;
    await persist(false);
    const res = await Shared.messages.sendTabMessage(activeTab.id, { type: MESSAGE.SOLVE_PAGE });
    if (!res || !res.ok) {
      els.tabStatus.textContent = (res && res.error) || 'Could not start solver.';
    } else if (res.busy) {
      els.tabStatus.textContent = 'Already solving this page…';
    } else {
      els.tabStatus.textContent = 'Starting…';
    }
    setTimeout(refreshTabState, 350);
  }

  async function onPauseClick() {
    if (!activeTab) return;
    const paused = !!(lastTabState && lastTabState.runtime && lastTabState.runtime.paused);
    const type = paused ? MESSAGE.RESUME : MESSAGE.PAUSE;
    await Shared.messages.sendTabMessage(activeTab.id, { type });
    setTimeout(refreshTabState, 150);
  }

  async function onStopClick() {
    if (!activeTab) return;
    await Shared.messages.sendTabMessage(activeTab.id, { type: MESSAGE.STOP });
    setTimeout(refreshTabState, 150);
  }

  async function onRunCourseClick() {
    if (!activeTab) return;
    await persist(false);
    setCourseResult('Starting course run…', '');
    const res = await Shared.messages.sendTabMessage(activeTab.id, { type: MESSAGE.RUN_COURSE });
    if (!res || !res.ok) {
      setCourseResult((res && res.error) || 'Could not start course run.', 'error');
    } else if (res.busy) {
      setCourseResult('Already solving this page…', 'warn');
    } else if (res.stoppedAtExam) {
      setCourseResult(res.message || 'Stopped at exam.', 'warn');
    } else if (res.complete) {
      setCourseResult(res.message || 'Course already complete.', 'ok');
    } else if (res.first) {
      setCourseResult(`Starting at: ${res.first}`, 'ok');
    } else {
      setCourseResult('Course run started.', 'ok');
    }
    setTimeout(refreshTabState, 350);
  }

  async function onVerifyCourseClick() {
    if (!activeTab) return;
    els.verifyCourseBtn.disabled = true;
    setCourseResult('Verifying course progress…', '');
    const res = await Shared.messages.sendTabMessage(activeTab.id, { type: MESSAGE.VERIFY_COURSE });
    els.verifyCourseBtn.disabled = false;
    if (!res || !res.ok) {
      setCourseResult((res && res.error) || 'Verification failed.', 'error');
      return;
    }
    const formatted = formatVerifyReport(res.report);
    setCourseResult(formatted.text, formatted.cls);
  }

  async function onTestClick() {
    const provider = collectSettings().provider;
    if (!provider.baseUrl) {
      setInline(els.testResult, 'Base URL is required', 'error');
      return;
    }
    els.testBtn.disabled = true;
    setInline(els.testResult, 'Testing…', '');
    const res = await Shared.messages.sendRuntimeMessage({ type: MESSAGE.AI_TEST, provider });
    els.testBtn.disabled = false;
    if (res && res.ok) {
      const reply = res.reply ? ` (${res.reply})` : '';
      setInline(els.testResult, `Connected${res.model ? ' · ' + res.model : ''}${reply}`, 'ok');
    } else {
      setInline(els.testResult, (res && res.error) || 'Connection failed', 'error');
    }
  }

  function wireEvents() {
    const autoSaveIds = [
      'baseUrl', 'apiKey', 'model', 'temperature', 'maxTokens',
      'enabled', 'autoSolve', 'autoRunCourse', 'stopAtExam', 'skipDonationAd',
      'closePreviewModal', 'useAnswerKey', 'humanize', 'maxRepairAttempts'
    ];
    for (const id of autoSaveIds) {
      const el = els[id];
      if (!el) continue;
      el.addEventListener('change', scheduleAutoSave);
      if (el.tagName === 'INPUT' && (el.type === 'text' || el.type === 'url' || el.type === 'password' || el.type === 'number')) {
        el.addEventListener('input', scheduleAutoSave);
      }
    }

    els.toggleKeyBtn.addEventListener('click', () => {
      const hidden = els.apiKey.type === 'password';
      els.apiKey.type = hidden ? 'text' : 'password';
      els.toggleKeyBtn.textContent = hidden ? 'Hide' : 'Show';
    });

    els.saveBtn.addEventListener('click', async () => {
      await persist(true);
      setTimeout(() => setInline(els.saveResult, '', ''), 1600);
    });

    els.testBtn.addEventListener('click', onTestClick);
    els.solveBtn.addEventListener('click', onSolveClick);
    els.pauseBtn.addEventListener('click', onPauseClick);
    els.stopBtn.addEventListener('click', onStopClick);
    els.runCourseBtn.addEventListener('click', onRunCourseClick);
    els.verifyCourseBtn.addEventListener('click', onVerifyCourseClick);

    els.clearLogsBtn.addEventListener('click', () => {
      logs = [];
      renderLogs([]);
    });

    chrome.runtime.onMessage.addListener((msg) => {
      if (msg && msg.type === MESSAGE.STATE_CHANGED && msg.state) {
        renderLogs(msg.state.logs || []);
      }
    });
  }

  async function init() {
    els.version.textContent = 'v' + Shared.VERSION;
    wireEvents();
    const settings = await Shared.storage.getSettings();
    fillForm(settings);
    activeTab = await queryActiveTab();
    refreshTabState();
    refreshLogs();
    setInterval(refreshTabState, 1200);
  }

  init().catch((error) => {
    console.error('popup init failed', error);
  });
})();
