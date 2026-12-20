/* Course queue, auto-run state, and "Verify course" audit.
   Uses the superblock page-data (`allChallengeNode.nodes` is already in
   curriculum order; `allSuperBlockStructure` is kept as a fallback grouping). */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});
  const Shared = globalThis.FCCSolverShared;
  const SESSION_KEYS = Shared.STORAGE_KEYS;

  function normalizePath(path) {
    return String(path || '').split(/[?#]/)[0].replace(/\/+$/, '');
  }

  function readSessionJson(key, fallback) {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeSessionJson(key, value) {
    try {
      if (value === null || value === undefined) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // sessionStorage may be unavailable; ignore.
    }
  }

  /* ---- Course run state (persists across full page navigations) ---- */
  function getCourseRun() {
    const state = readSessionJson(SESSION_KEYS.COURSE_RUN, null);
    return state && state.active ? state : null;
  }

  function isRunActive(superblock) {
    const state = getCourseRun();
    if (!state) return false;
    if (superblock && state.superblock && state.superblock !== superblock) return false;
    return true;
  }

  function setCourseRun(superblock) {
    const state = { active: true, superblock: superblock || null, startedAt: Date.now() };
    writeSessionJson(SESSION_KEYS.COURSE_RUN, state);
    return state;
  }

  function clearCourseRun() {
    writeSessionJson(SESSION_KEYS.COURSE_RUN, null);
  }

  /* ---- Local solved paths (used when signed out) ---- */
  function getLocalSolvedPaths() {
    const list = readSessionJson(SESSION_KEYS.SOLVED_PATHS, []);
    return new Set((Array.isArray(list) ? list : []).map((p) => normalizePath(p)));
  }

  function saveLocalSolvedPaths(paths) {
    writeSessionJson(SESSION_KEYS.SOLVED_PATHS, [...paths].map((p) => normalizePath(p)));
  }

  function markLocalSolved(path) {
    const paths = getLocalSolvedPaths();
    paths.add(normalizePath(path));
    saveLocalSolvedPaths(paths);
    return paths;
  }

  function unmarkLocalSolved(path) {
    const paths = getLocalSolvedPaths();
    paths.delete(normalizePath(path));
    saveLocalSolvedPaths(paths);
    return paths;
  }

  /* ---- Queue building ---- */
  function isExamNode(node) {
    return !!node && (
      Shared.EXAM_TYPES.includes(Number(node.challengeType)) ||
      node.blockLabel === 'exam'
    );
  }

  function buildQueue(superblockData) {
    const data = superblockData || {};
    const rawNodes = (data.allChallengeNode && data.allChallengeNode.nodes) || [];
    const queue = [];
    for (const raw of rawNodes) {
      const c = raw && raw.challenge ? raw.challenge : raw;
      if (!c) continue;
      const slug = (c.fields && c.fields.slug) || c.slug || null;
      queue.push({
        id: c.id || null,
        title: c.title || c.dashedName || slug || '(untitled)',
        block: c.block || null,
        blockLabel: c.blockLabel || null,
        challengeType: c.challengeType,
        chapter: c.chapter || null,
        module: c.module || null,
        slug,
        pathname: slug ? normalizePath(slug) : null,
        isExam: isExamNode(c)
      });
    }
    return queue;
  }

  async function loadQueue(superblock) {
    const data = await NS.pageData.fetchSuperblockData(superblock);
    if (!data) throw new Error(`No superblock page-data for ${superblock}`);
    const queue = buildQueue(data);
    if (!queue.length) throw new Error(`Course queue is empty for ${superblock}`);
    return queue;
  }

  function isDone(node, completedIds, localPaths) {
    if (node.id && completedIds && completedIds.has(node.id)) return true;
    if (node.slug && localPaths && localPaths.has(normalizePath(node.slug))) return true;
    return false;
  }

  /** Decide the next challenge to run.
   *  after: { id, slug, nextChallengePath } or null to start from the top.
   *  Returns { next } or { next: null, stopReason: 'exam'|'complete'|'not-in-queue', exam }. */
  function findNext(queue, after, completedIds, localPaths, stopAtExam) {
    let startIdx = 0;
    if (after) {
      const afterId = after.id || null;
      const afterPath = normalizePath(after.slug || after.pathname);
      let idx = queue.findIndex((node) =>
        (afterId && node.id === afterId) ||
        (afterPath && node.pathname && node.pathname === afterPath)
      );
      if (idx >= 0) {
        startIdx = idx + 1;
      } else {
        const nextPath = normalizePath(after.nextChallengePath);
        if (!nextPath) {
          return { next: null, stopReason: 'not-in-queue' };
        }
        const ni = queue.findIndex((node) => node.pathname === nextPath);
        if (ni < 0) return { next: null, stopReason: 'not-in-queue' };
        startIdx = ni;
      }
    }

    for (let i = startIdx; i < queue.length; i++) {
      const node = queue[i];
      if (isDone(node, completedIds, localPaths)) continue;
      if (stopAtExam && node.isExam) {
        return { next: null, stopReason: 'exam', exam: node };
      }
      return { next: node };
    }
    return { next: null, stopReason: 'complete' };
  }

  /** Audit completion of a superblock against the signed-in user (or local
   *  solved paths when signed out). Also logs a readable summary.
   *  Returns a report object suitable for the popup. */
  async function verifyCourse(superblock, options) {
    const opts = options || {};
    const log = typeof opts.log === 'function' ? opts.log : null;
    if (!superblock) {
      return { ok: false, error: 'Not inside a superblock (/learn/<superblock>/...)', superblock: null };
    }

    const queue = await loadQueue(superblock);
    const session = await NS.user.fetchSessionUser();
    const signedIn = !!session.signedIn;
    if (!signedIn && !session.ok && log) {
      log('warn', `Session check failed (${session.error || 'unknown error'}); using local solved list.`);
    }
    const completedIds = signedIn ? NS.user.completedIdSet(session) : new Set();
    const localPaths = signedIn ? new Set() : getLocalSolvedPaths();

    const missing = [];
    const blockMap = new Map();
    let completedCount = 0;

    for (const node of queue) {
      const done = isDone(node, completedIds, localPaths);
      const key = `${node.chapter || ''}::${node.module || ''}::${node.block || ''}`;
      if (!blockMap.has(key)) {
        blockMap.set(key, {
          chapter: node.chapter,
          module: node.module,
          block: node.block,
          total: 0,
          completed: 0,
          missing: 0,
          missingSlugs: []
        });
      }
      const group = blockMap.get(key);
      group.total += 1;
      if (done) {
        completedCount += 1;
        group.completed += 1;
      } else {
        group.missing += 1;
        group.missingSlugs.push(node.slug);
        missing.push({
          id: node.id,
          title: node.title,
          slug: node.slug,
          block: node.block,
          chapter: node.chapter,
          module: node.module,
          challengeType: node.challengeType,
          isExam: node.isExam
        });
      }
    }

    const blocks = [...blockMap.values()].filter((b) => b.missing > 0);
    const report = {
      ok: true,
      superblock,
      signedIn,
      username: session.username || null,
      total: queue.length,
      completedCount,
      remainingCount: missing.length,
      missing,
      blocks
    };

    if (log) {
      log('info', `Course audit ${superblock}: ${completedCount}/${queue.length} completed, ${missing.length} remaining${signedIn ? '' : ' (local solved list)'}.`);
      if (!signedIn) {
        log('warn', 'Verify course: not signed in — progress from the server cannot be checked; using this tab\'s local solved list.');
      }
      const shown = blocks.slice(0, 15);
      for (const b of shown) {
        const where = [b.chapter, b.module].filter(Boolean).join(' / ');
        log('info', `  Missing in ${b.block}${where ? ` (${where})` : ''}: ${b.missing}/${b.total}`);
      }
      if (blocks.length > shown.length) {
        log('info', `  …and ${blocks.length - shown.length} more block(s) with missing challenges.`);
      }
      if (!missing.length) {
        log('ok', `Course complete: every challenge in ${superblock} is marked completed.`);
      }
    }

    return report;
  }

  NS.course = {
    normalizePath,
    getCourseRun,
    isRunActive,
    setCourseRun,
    clearCourseRun,
    getLocalSolvedPaths,
    saveLocalSolvedPaths,
    markLocalSolved,
    unmarkLocalSolved,
    isExamNode,
    buildQueue,
    loadQueue,
    findNext,
    verifyCourse
  };
})();
