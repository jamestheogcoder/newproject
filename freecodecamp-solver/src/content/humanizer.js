/* Human-like pacing and pause/stop-aware sleep. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});

  function rawSleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
  }

  function rand(min, max) {
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    return Math.floor(lo + Math.random() * (hi - lo + 1));
  }

  function getProfileName() {
    const behavior = NS.settings && NS.settings.behavior;
    return (behavior && behavior.humanize) || 'normal';
  }

  function getProfile() {
    const Shared = globalThis.FCCSolverShared;
    const name = getProfileName();
    return Shared.HUMANIZE_PROFILES[name] || Shared.HUMANIZE_PROFILES.normal;
  }

  function actionDelayMs() {
    const p = getProfile();
    return rand(p.actionMin, p.actionMax);
  }

  function readingDelayMs(nodulesCount) {
    const p = getProfile();
    if (!p.readingPerNodule && !p.readingMax) return 0;
    const count = Math.max(0, Number(nodulesCount) || 0);
    return Math.min(p.readingMax, rand(p.readingPerNodule * 0.6, p.readingPerNodule * 1.2) * Math.max(1, count));
  }

  /** Sleep that respects pause/stop flags. Returns false if stopped. */
  async function sleep(ms, runtime) {
    let remaining = Math.max(0, Number(ms) || 0);
    if (!remaining) {
      if (runtime && runtime.stopped) return false;
      return true;
    }
    const started = Date.now();
    const target = started + remaining;
    while (Date.now() < target) {
      if (runtime && runtime.stopped) return false;
      if (runtime && runtime.paused) {
        await rawSleep(120);
        continue;
      }
      const left = target - Date.now();
      await rawSleep(Math.min(100, left));
    }
    return !(runtime && runtime.stopped);
  }

  NS.humanizer = {
    rawSleep,
    rand,
    getProfileName,
    getProfile,
    actionDelayMs,
    readingDelayMs,
    sleep
  };
})();
