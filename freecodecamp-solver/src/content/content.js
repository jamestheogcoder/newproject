/* freeCodeCamp Solver — content script entry point. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});
  const Shared = globalThis.FCCSolverShared;
  const MESSAGE = Shared.MESSAGE;

  const runtime = { active: false, paused: false, stopped: false };
  NS.runtime = runtime;
  NS.settings = Shared.DEFAULT_SETTINGS;

  let initialized = false;
  let currentStatus = 'Idle';
  let currentKind = null;
  let currentPage = null;
  let pendingRoute = false;
  let routeTimer = null;
  let runTimer = null;
  let lastUrl = location.href;
  let localLogs = [];
  let advancing = false;

  function loadSolvedPaths() {
    const set = new Set();
    try {
      const saved = NS.course && NS.course.getLocalSolvedPaths
        ? NS.course.getLocalSolvedPaths()
        : new Set();
      for (const p of saved) set.add(p);
    } catch (_) {
      // ignore
    }
    return set;
  }

  NS.solved = NS.solved || loadSolvedPaths();
  if (!NS.solved.size) {
    try {
      const raw = JSON.parse(sessionStorage.getItem(Shared.STORAGE_KEYS.SOLVED_PATHS) || '[]');
      if (Array.isArray(raw)) raw.forEach((p) => NS.solved.add(String(p).replace(/\/+$/, '')));
    } catch (_) {
      // ignore
    }
  }

  function markSolved(pathname) {
    const path = String(pathname || location.pathname).replace(/\/+$/, '');
    NS.solved.add(path);
    try {
      if (NS.course && NS.course.markLocalSolved) NS.course.markLocalSolved(path);
      else sessionStorage.setItem(Shared.STORAGE_KEYS.SOLVED_PATHS, JSON.stringify([...NS.solved]));
    } catch (_) {
      // ignore
    }
  }

  function unmarkSolved(pathname) {
    const path = String(pathname || location.pathname).replace(/\/+$/, '');
    NS.solved.delete(path);
    try {
      if (NS.course && NS.course.unmarkLocalSolved) NS.course.unmarkLocalSolved(path);
      else sessionStorage.setItem(Shared.STORAGE_KEYS.SOLVED_PATHS, JSON.stringify([...NS.solved]));
    } catch (_) {
      // ignore
    }
  }

  class StopError extends Error {
    constructor() {
      super('Stopped by user');
      this.name = 'StopError';
    }
  }

  function log(level, message, meta) {
    const entry = { level: level || 'info', message: String(message || ''), meta: meta || null };
    localLogs.push(Object.assign({ ts: Date.now() }, entry));
    if (localLogs.length > 80) localLogs.splice(0, localLogs.length - 80);
    try {
      console.debug('[fcc-solver]', entry.message);
    } catch (_) {
      // ignore
    }
    if (NS.hud && NS.hud.setDetail) NS.hud.setDetail(entry.message);
    Shared.messages.sendRuntimeMessage({ type: MESSAGE.LOG, entry });
  }

  function setStatus(text, kind) {
    currentStatus = text || 'Idle';
    if (NS.hud && NS.hud.setStatus) NS.hud.setStatus(currentStatus, kind || 'idle');
  }

  function refreshHudVisibility() {
    if (!NS.hud) return;
    const enabled = NS.settings && NS.settings.behavior && NS.settings.behavior.enabled;
    if (enabled) NS.hud.show();
    else NS.hud.hide();
  }

  function togglePause() {
    if (!runtime.active) return;
    runtime.paused = !runtime.paused;
    NS.hud.setPaused(runtime.paused);
    if (runtime.paused) {
      setStatus('Paused', 'warn');
      log('info', 'Paused by user');
    } else {
      setStatus(`Solving ${NS.pageData.kindLabel(currentKind)}…`, 'busy');
      log('info', 'Resumed by user');
    }
  }

  function requestStop() {
    // Always clear the persisted course run so a stop between page
    // navigations does not silently resume on the next page.
    if (NS.course && NS.course.clearCourseRun) NS.course.clearCourseRun();
    if (!runtime.active) {
      setStatus('Stopped', 'warn');
      log('info', 'Stop requested (course run cleared)');
      return;
    }
    runtime.stopped = true;
    runtime.paused = false;
    NS.hud.setPaused(false);
    setStatus('Stopping…', 'warn');
    log('info', 'Stop requested');
  }

  function createJob(challenge, route) {
    const job = {
      challenge,
      route,
      settings: NS.settings,
      log,
      rand: NS.humanizer.rand,
      async sleep(ms) {
        const ok = await NS.humanizer.sleep(ms, runtime);
        if (!ok) throw new StopError();
      },
      async actionPause() {
        await this.sleep(NS.humanizer.actionDelayMs());
      },
      async readingDwell(nodulesCount) {
        const ms = NS.humanizer.readingDelayMs(nodulesCount);
        if (ms > 0) await this.sleep(ms);
      },
      async aiChat(messages, options) {
        const opts = Object.assign({ provider: NS.settings.provider }, options || {});
        const res = await Shared.messages.aiChat(messages, opts);
        if (!res || !res.ok) {
          throw new Error((res && res.error) || 'AI request failed');
        }
        return res.content;
      }
    };
    return job;
  }

  async function waitForDomReady(kind) {
    const M = NS.modal;
    if (kind === 'lecture') {
      await M.waitFor(() => document.getElementById('mc-question-0-answer-0') ||
        M.findVisibleButton(/Check your answer|^Submit$/i), { timeout: 10000, interval: 200 });
    } else if (kind === 'review') {
      await M.waitFor(() => M.findVisibleButton(/^Submit$/i), { timeout: 10000, interval: 200 });
    } else if (kind === 'quiz') {
      await M.waitFor(() => document.querySelector('[role="radiogroup"]'), { timeout: 12000, interval: 200 });
    } else if (kind === 'coding') {
      await M.waitFor(() => document.querySelector('textarea.inputarea') || M.findVisibleButton(/Check Your Code/i),
        { timeout: 12000, interval: 200 });
    } else if (kind === 'project-url') {
      await M.waitFor(() => document.querySelector('#solution'), { timeout: 10000, interval: 200 });
    }
  }

  /** Signed-in check after submitting: poll /user/session-user for the id. */
  async function verifyServerProgress(challenge, title) {
    if (!challenge || !challenge.id || !NS.user || !NS.user.fetchSessionUser) return { skipped: true };
    const session = await NS.user.fetchSessionUser();
    if (!session.ok || !session.signedIn) return { skipped: true, signedIn: false };
    let completed = NS.user.completedIdSet(session);
    if (completed.has(challenge.id)) return { verified: true };
    for (let attempt = 0; attempt < 5; attempt++) {
      await NS.humanizer.rawSleep(700);
      const next = await NS.user.fetchSessionUser();
      if (next.ok && next.signedIn) {
        completed = NS.user.completedIdSet(next);
        if (completed.has(challenge.id)) return { verified: true };
      }
    }
    log('warn', `Server check: "${title}" (${challenge.id}) is not in completedChallenges yet.`);
    return { verified: false };
  }

  /** Move to the next uncompleted challenge in the superblock queue. */
  async function advanceCourse(route, challenge, fromSkip) {
    const superblock = (route && route.superblock) || (challenge && challenge.superBlock);
    if (!superblock || !NS.course) {
      log('warn', 'Auto-run: could not determine superblock; stopping.');
      return;
    }
    let queue;
    try {
      queue = await NS.course.loadQueue(superblock);
    } catch (error) {
      log('warn', `Auto-run: failed to load course queue: ${error && error.message ? error.message : error}`);
      return;
    }

    const session = await NS.user.fetchSessionUser();
    const completedIds = session.ok && session.signedIn
      ? NS.user.completedIdSet(session)
      : new Set();
    const localPaths = NS.course.getLocalSolvedPaths();
    if (challenge && challenge.id) completedIds.add(challenge.id);
    const currentPath = NS.course.normalizePath((route && route.pathname) || location.pathname);
    localPaths.add(currentPath);

    const behavior = (NS.settings && NS.settings.behavior) || {};
    const decision = NS.course.findNext(
      queue,
      {
        id: challenge && challenge.id,
        slug: currentPath,
        nextChallengePath: challenge && challenge.nextChallengePath
      },
      completedIds,
      localPaths,
      behavior.stopAtExam !== false
    );

    if (decision.stopReason === 'exam') {
      if (routeTimer) {
        clearTimeout(routeTimer);
        routeTimer = null;
      }
      pendingRoute = false;
      NS.course.clearCourseRun();
      setStatus('Stopped at exam', 'idle');
      log('info', `Exam reached: ${decision.exam && decision.exam.title ? decision.exam.title : 'exam'}. Stopping auto-run.`);
      return;
    }
    if (!decision.next) {
      if (routeTimer) {
        clearTimeout(routeTimer);
        routeTimer = null;
      }
      pendingRoute = false;
      NS.course.clearCourseRun();
      setStatus('Course complete ✓', 'ok');
      log('ok', `Course complete: ${superblock} (${queue.length} challenges in queue).`);
      return;
    }

    advancing = true;
    setTimeout(() => { advancing = false; }, 4000);
    if (routeTimer) {
      clearTimeout(routeTimer);
      routeTimer = null;
    }
    pendingRoute = false;
    setStatus(`Next: ${decision.next.title}`.slice(0, 60), 'busy');
    log('info', `Advancing to: ${decision.next.title}${decision.next.block ? ` (${decision.next.block})` : ''}${fromSkip ? ' [skipped completed]' : ''}`);
    await NS.humanizer.rawSleep(450);
    location.assign(decision.next.slug);
  }

  async function startCourseRun(options) {
    const opts = options || {};
    const route = NS.pageData.getRouteInfo();
    if (!route || !route.superblock) throw new Error('Open a freeCodeCamp Learn page first');
    NS.settings = await Shared.storage.getSettings();
    NS.course.setCourseRun(route.superblock);

    if (route.isChallenge) {
      runPage(!!opts.force, { fromCourse: true }).catch((err) => log('error', err.message || String(err)));
      return { ok: true, started: true, superblock: route.superblock };
    }

    // Superblock landing page: start at the first uncompleted challenge.
    const queue = await NS.course.loadQueue(route.superblock);
    const session = await NS.user.fetchSessionUser();
    const completedIds = session.ok && session.signedIn
      ? NS.user.completedIdSet(session)
      : new Set();
    const localPaths = NS.course.getLocalSolvedPaths();
    const stopAtExam = !(NS.settings.behavior && NS.settings.behavior.stopAtExam === false);
    const decision = NS.course.findNext(queue, null, completedIds, localPaths, stopAtExam);

    if (decision.stopReason === 'exam') {
      NS.course.clearCourseRun();
      return { ok: true, stoppedAtExam: true, message: 'Stopped at exam before starting.' };
    }
    if (!decision.next) {
      NS.course.clearCourseRun();
      return { ok: true, complete: true, message: `Course already complete (${queue.length} challenges).` };
    }

    setStatus('Starting course…', 'busy');
    log('info', `Starting course ${route.superblock} at: ${decision.next.title}`);
    setTimeout(() => location.assign(decision.next.slug), 450);
    return { ok: true, started: true, superblock: route.superblock, first: decision.next.title };
  }

  async function runPage(force, options) {
    const opts = options || {};
    if (runtime.active) return;
    const route = NS.pageData.getRouteInfo();
    if (!route || !route.isChallenge) {
      currentKind = null;
      currentPage = null;
      if (initialized) setStatus('Idle', 'idle');
      return;
    }

    const courseRun = NS.course ? NS.course.getCourseRun() : null;
    const courseStateActive = !!(courseRun && (!courseRun.superblock || courseRun.superblock === route.superblock));
    const cleanPath = route.pathname.replace(/\/+$/, '');

    if (!force && NS.solved.has(cleanPath)) {
      if (courseStateActive) {
        await advanceCourse(route, { id: null, superBlock: route.superblock }, true);
      } else {
        setStatus('Already solved (skipped)', 'ok');
      }
      return;
    }

    NS.settings = await Shared.storage.getSettings();
    if (!force && !courseStateActive && !NS.settings.behavior.enabled) {
      updateCurrentPageState(route, null, null);
      setStatus('Solver disabled', 'idle');
      NS.hud.hide();
      return;
    }

    setStatus('Loading challenge…', 'busy');
    let challenge;
    try {
      challenge = await NS.pageData.fetchChallengeData(route.pathname);
    } catch (error) {
      log('error', `Failed to load page data: ${error.message}`);
      setStatus('Page-data error', 'error');
      return;
    }
    if (!challenge) {
      log('warn', 'No challenge data found for this URL.');
      setStatus('No challenge data', 'warn');
      return;
    }

    const kind = NS.pageData.classifyChallenge(challenge);
    currentKind = kind;
    currentPage = { route, challenge, kind };
    const adapter = NS.adapters && NS.adapters[kind];
    const title = challenge.title || challenge.dashedName || route.challengeSlug;
    const autoRun = !!(NS.settings.behavior.autoRunCourse || courseStateActive);

    if (kind === 'exam' && NS.settings.behavior.stopAtExam) {
      if (courseStateActive && NS.course) NS.course.clearCourseRun();
      log('info', `Exam page reached: ${title}. Stopping here.`);
      setStatus('Exam page (stop point)', 'idle');
      return;
    }
    if (!adapter) {
      log('warn', `No adapter for ${NS.pageData.kindLabel(kind)} (challengeType ${challenge.challengeType}).`);
      setStatus(`${NS.pageData.kindLabel(kind)} not supported yet`, 'warn');
      if (autoRun && NS.course && !runtime.stopped) {
        log('info', `Skipping unsupported challenge: ${title}`);
        await advanceCourse(route, challenge, true);
      }
      return;
    }

    // In auto-run modes, skip challenges the signed-in user already completed.
    if (!force && challenge.id && NS.user) {
      const session = await NS.user.fetchSessionUser();
      if (session.ok && session.signedIn) {
        const completed = NS.user.completedIdSet(session);
        if (completed.has(challenge.id)) {
          markSolved(route.pathname);
          log('info', `Already completed, skipping: ${title}`);
          setStatus('Already completed (skipped)', 'ok');
          if (autoRun) {
            await advanceCourse(route, challenge, true);
          }
          return;
        }
      }
    }

    runtime.active = true;
    runtime.paused = false;
    runtime.stopped = false;
    NS.hud.setPaused(false);
    setStatus(`Solving ${NS.pageData.kindLabel(kind)}…`, 'busy');
    log('info', `Starting ${NS.pageData.kindLabel(kind)}: ${title}`);

    const job = createJob(challenge, route);
    const targetPath = route.pathname;

    try {
      await waitForDomReady(kind);
      await job.sleep(NS.humanizer.rand(200, 450));
      if (kind === 'exam') {
        log('info', `Exam page: ${title}`);
      }
      const result = (await adapter.solve(job)) || { status: 'solved' };

      if (result.status === 'reloading') {
        setStatus('Reloading for retry…', 'warn');
        log('info', result.message || 'Reloading page for a fresh attempt.');
      } else if (result.status === 'needs-human') {
        setStatus('Needs hosted URL', 'warn');
        log('warn', result.message || 'Needs a human action.');
        if (NS.course) NS.course.clearCourseRun();
      } else {
        markSolved(targetPath);
        setStatus('Solved ✓', 'ok');
        log('info', `Solved: ${title}`);
        if (NS.settings.behavior.enabled && challenge.id && NS.user) {
          const check = await verifyServerProgress(challenge, title);
          if (check.verified) log('info', `Server progress confirmed: ${title}`);
        }
        if (autoRun && NS.course && !runtime.stopped) {
          await advanceCourse(route, challenge, false);
        }
      }
    } catch (error) {
      if (error && (error.name === 'StopError' || error instanceof StopError)) {
        log('info', 'Stopped by user.');
        setStatus('Stopped', 'warn');
      } else {
        const message = error && error.message ? error.message : String(error);
        log('error', `Failed: ${message}`);
        setStatus('Error (see popup logs)', 'error');
        if (autoRun && NS.course && challenge && !runtime.stopped) {
          log('warn', `Continuing to next challenge after error: ${title}`);
          try {
            await advanceCourse(route, challenge, true);
          } catch (_) {
            // keep the error status if advancing also fails
          }
        }
      }
    } finally {
      runtime.active = false;
      runtime.paused = false;
      runtime.stopped = false;
      NS.hud.setPaused(false);

      if (advancing) {
        pendingRoute = false;
      } else if (pendingRoute) {
        pendingRoute = false;
        const autoNow = !!(NS.settings.behavior && NS.settings.behavior.autoRunCourse) ||
          !!(NS.course && NS.course.isRunActive());
        if (autoNow) scheduleRouteRun();
      }
    }
  }

  function handleRouteChange(force, options) {
    if (runtime.active) {
      pendingRoute = true;
      return;
    }
    if (!initialized) return;
    refreshHudVisibility();
    const route = NS.pageData.getRouteInfo();
    if (!route || !route.isChallenge) {
      currentKind = null;
      currentPage = null;
      if (NS.settings.behavior.enabled) setStatus('Idle', 'idle');
      return;
    }
    const courseActive = !!(NS.course && NS.course.isRunActive(route.superblock));
    if (!force && !courseActive && (!NS.settings.behavior.enabled || !NS.settings.behavior.autoSolve)) {
      return;
    }
    runPage(!!force, Object.assign({ fromAuto: true }, options || {}))
      .catch((err) => log('error', err && err.message ? err.message : String(err)));
  }

  function scheduleRouteRun(delay) {
    if (routeTimer) clearTimeout(routeTimer);
    routeTimer = setTimeout(() => {
      routeTimer = null;
      handleRouteChange(false, { fromAuto: true });
    }, delay === undefined ? 450 : delay);
  }

  function checkUrlChange() {
    if (location.href === lastUrl) return;
    lastUrl = location.href;
    if (advancing) return;
    if (runtime.active) {
      pendingRoute = true;
      return;
    }
    scheduleRouteRun(350);
  }

  function updateCurrentPageState(route, challenge, kind) {
    currentKind = kind;
    currentPage = challenge ? { route, challenge, kind } : null;
  }

  function getTabState() {
    return {
      url: location.href,
      pathname: location.pathname,
      route: NS.pageData.getRouteInfo(),
      kind: currentKind,
      title: currentPage && currentPage.challenge ? currentPage.challenge.title : null,
      challengeId: currentPage && currentPage.challenge ? currentPage.challenge.id : null,
      status: currentStatus,
      solved: NS.solved.has(location.pathname.replace(/\/+$/, '')),
      runtime: Object.assign({}, runtime),
      enabled: !!(NS.settings.behavior && NS.settings.behavior.enabled),
      autoSolve: !!(NS.settings.behavior && NS.settings.behavior.autoSolve),
      autoRunCourse: !!(NS.settings.behavior && NS.settings.behavior.autoRunCourse),
      courseRun: NS.course && NS.course.getCourseRun ? NS.course.getCourseRun() : null,
      superblock: (NS.pageData.getRouteInfo() || {}).superblock || null,
      logs: localLogs.slice(-15)
    };
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || !msg.type) return undefined;
    try {
      if (msg.type === MESSAGE.GET_TAB_STATE) {
        sendResponse({ ok: true, state: getTabState() });
        return undefined;
      }
      if (msg.type === MESSAGE.SOLVE_PAGE) {
        if (runtime.active) {
          sendResponse({ ok: true, busy: true });
          return undefined;
        }
        unmarkSolved(location.pathname);
        // Auto Solve starts (or resumes) a course-wide run from this page and
        // keeps going until the stop condition (exam/end/needs-human).
        startCourseRun({ force: true })
          .then((res) => sendResponse(Object.assign({ started: true }, res)))
          .catch((err) => sendResponse({ ok: false, error: err && err.message ? err.message : String(err) }));
        return true;
      }
      if (msg.type === MESSAGE.PAUSE) {
        if (runtime.active) togglePause();
        sendResponse({ ok: true, paused: runtime.paused });
        return undefined;
      }
      if (msg.type === MESSAGE.RESUME) {
        if (runtime.active && runtime.paused) togglePause();
        sendResponse({ ok: true, paused: runtime.paused });
        return undefined;
      }
      if (msg.type === MESSAGE.STOP) {
        requestStop();
        sendResponse({ ok: true });
        return undefined;
      }
      if (msg.type === MESSAGE.RUN_COURSE) {
        if (runtime.active) {
          sendResponse({ ok: true, busy: true });
          return undefined;
        }
        startCourseRun()
          .then((res) => sendResponse(res))
          .catch((err) => sendResponse({ ok: false, error: err && err.message ? err.message : String(err) }));
        return true;
      }
      if (msg.type === MESSAGE.VERIFY_COURSE) {
        const route = NS.pageData.getRouteInfo();
        const superblock = route && route.superblock;
        if (!superblock) {
          sendResponse({ ok: false, error: 'Open a freeCodeCamp /learn/<superblock>/ page first.' });
          return undefined;
        }
        NS.course.verifyCourse(superblock, { log })
          .then((report) => sendResponse({ ok: true, report }))
          .catch((err) => sendResponse({ ok: false, error: err && err.message ? err.message : String(err) }));
        return true;
      }
      return undefined;
    } catch (error) {
      sendResponse({ ok: false, error: error && error.message ? error.message : String(error) });
      return undefined;
    }
  });

  async function init() {
    NS.hud.createHud({
      onPauseToggle: togglePause,
      onStop: requestStop
    });

    NS.settings = await Shared.storage.getSettings();
    Shared.storage.onSettingsChanged((next) => {
      const wasEnabled = NS.settings.behavior.enabled;
      const hadAutoSolve = NS.settings.behavior.autoSolve;
      NS.settings = next;
      refreshHudVisibility();
      if (!runtime.active && next.behavior.enabled && next.behavior.autoSolve &&
          (!wasEnabled || !hadAutoSolve) && NS.pageData.getRouteInfo()?.isChallenge) {
        handleRouteChange(false);
      }
    });

    initialized = true;
    refreshHudVisibility();
    initPopupSkipper();

    const route = NS.pageData.getRouteInfo();
    if (route && route.isChallenge) {
      setStatus('Ready', 'idle');
      handleRouteChange(false);
    } else {
      setStatus('Idle', 'idle');
    }

    // Gatsby SPA navigation watcher.
    setInterval(checkUrlChange, 450);
    window.addEventListener('popstate', checkUrlChange);
    window.addEventListener('hashchange', checkUrlChange);
  }

  function initPopupSkipper() {
    if (NS.popupSkipper && !NS.popupSkipper._started) {
      NS.popupSkipper._started = true;
      NS.popupSkipper.start();
    }
  }

  // Expose small debug surface in the isolated world (not page world).
  NS.log = log;
  NS.controls = { togglePause, requestStop, getTabState };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { init().catch((e) => console.error(e)); }, { once: true });
  } else {
    init().catch((e) => console.error(e));
  }
})();
