/* Route detection, page-data fetch, and challenge classification. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});

  const challengeCache = new Map();
  const superblockCache = new Map();

  function getRouteInfo(pathname) {
    const path = pathname || location.pathname;
    const parts = path.split('/').filter(Boolean);
    if (parts[0] !== 'learn') return null;
    return {
      pathname: path,
      superblock: parts[1] || null,
      block: parts[2] || null,
      challengeSlug: parts[3] || null,
      isChallenge: parts.length >= 4,
      isSuperblock: parts.length === 2
    };
  }

  async function fetchJson(url) {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) throw new Error(`page-data HTTP ${response.status} for ${url}`);
    return response.json();
  }

  async function fetchChallengeData(pathname) {
    const path = String(pathname || location.pathname).replace(/\/+$/, '');
    if (challengeCache.has(path)) return challengeCache.get(path);
    const url = `/page-data${path}/page-data.json`;
    const json = await fetchJson(url);
    const data = json && json.result && json.result.data;
    const challenge = data && data.challengeNode ? data.challengeNode.challenge : null;
    // The freeCodeCamp challenge node itself omits id/dashedName; those live in
    // pageContext.challengeMeta. Merge them so adapters can verify completion
    // server-side and navigate reliably.
    const meta = json && json.result && json.result.pageContext
      ? json.result.pageContext.challengeMeta
      : null;
    if (challenge && meta) {
      if (!challenge.id && meta.id) challenge.id = meta.id;
      if (!challenge.dashedName && meta.dashedName) challenge.dashedName = meta.dashedName;
      if (!challenge.chapter && meta.chapter) challenge.chapter = meta.chapter;
      if (!challenge.module && meta.module) challenge.module = meta.module;
      if (!challenge.nextChallengePath && meta.nextChallengePath) challenge.nextChallengePath = meta.nextChallengePath;
      if (!challenge.prevChallengePath && meta.prevChallengePath) challenge.prevChallengePath = meta.prevChallengePath;
      if (challenge.isLastChallengeInBlock === undefined && meta.isLastChallengeInBlock !== undefined) {
        challenge.isLastChallengeInBlock = meta.isLastChallengeInBlock;
      }
    }
    if (challenge) challengeCache.set(path, challenge);
    return challenge;
  }

  async function fetchSuperblockData(superblock) {
    if (superblockCache.has(superblock)) return superblockCache.get(superblock);
    const url = `/page-data/learn/${superblock}/page-data.json`;
    const json = await fetchJson(url);
    const data = (json && json.result && json.result.data) || null;
    superblockCache.set(superblock, data);
    return data;
  }

  function classifyChallenge(challenge) {
    const Shared = globalThis.FCCSolverShared;
    const T = Shared.CHALLENGE_TYPES;
    if (!challenge) return 'unknown';
    const type = Number(challenge.challengeType);
    const label = challenge.blockLabel;
    const hasEditorFiles = Array.isArray(challenge.challengeFiles) && challenge.challengeFiles.length > 0;
    if (Shared.QUIZ_TYPES.includes(type)) return 'quiz';
    if (Shared.LECTURE_TYPES.includes(type) || label === 'lecture') return 'lecture';
    if (Shared.REVIEW_TYPES.includes(type) || label === 'review') return 'review';
    if (Shared.URL_PROJECT_TYPES.includes(type)) return 'project-url';
    if (Shared.EXAM_TYPES.includes(type) || label === 'exam') return 'exam';
    if (Shared.EDITOR_CHALLENGE_TYPES.includes(type) || label === 'workshop' || label === 'lab' || hasEditorFiles) return 'coding';
    if (type === T.html || type === T.js || type === T.python) return 'coding';
    return 'unknown';
  }

  function kindLabel(kind) {
    return {
      lecture: 'Lecture',
      review: 'Review',
      quiz: 'Quiz',
      coding: 'Workshop / Lab',
      'project-url': 'Cert Project',
      exam: 'Exam',
      unknown: 'Unknown'
    }[kind] || kind;
  }

  NS.pageData = {
    getRouteInfo,
    fetchChallengeData,
    fetchSuperblockData,
    classifyChallenge,
    kindLabel
  };
})();
