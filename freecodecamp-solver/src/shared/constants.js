/* Shared constants / defaults for freeCodeCamp Solver.
   Classic script (IIFE) because it is loaded by content scripts,
   the popup, and the background service worker. */
(function () {
  const NS = (globalThis.FCCSolverShared = globalThis.FCCSolverShared || {});

  NS.VERSION = '0.2.0';

  NS.CHALLENGE_TYPES = {
    html: 0,
    js: 1,
    backend: 2,
    frontEndProject: 3,
    backEndProject: 4,
    jsProject: 5,
    modern: 6,
    step: 7,
    quiz: 8,
    pythonProject: 10,
    multifileCertProject: 14,
    colab: 16,
    exam: 17,
    multipleChoice: 19,
    python: 20,
    dialogue: 21,
    fillInTheBlank: 22,
    multifilePythonCertProject: 23,
    generic: 24,
    lab: 25,
    jsLab: 26,
    pyLab: 27,
    dailyChallengeJs: 28,
    dailyChallengePy: 29,
    examDownload: 30,
    review: 31,
    freeCodeCampOsCert: 33
  };

  NS.EDITOR_CHALLENGE_TYPES = [0, 1, 6, 14, 20, 25, 26, 27];
  NS.URL_PROJECT_TYPES = [3, 4, 10];
  NS.LECTURE_TYPES = [19];
  NS.REVIEW_TYPES = [31];
  NS.QUIZ_TYPES = [8];
  NS.EXAM_TYPES = [17, 30];

  NS.MESSAGE = {
    GET_STATE: 'fccs:get-state',
    STATE_CHANGED: 'fccs:state-changed',
    AI_CHAT: 'fccs:ai-chat',
    AI_TEST: 'fccs:ai-test',
    LOG: 'fccs:log',
    GET_TAB_STATE: 'fccs:get-tab-state',
    SOLVE_PAGE: 'fccs:solve-page',
    PAUSE: 'fccs:pause',
    RESUME: 'fccs:resume',
    STOP: 'fccs:stop',
    VERIFY_COURSE: 'fccs:verify-course',
    RUN_COURSE: 'fccs:run-course'
  };

  NS.DEFAULT_SETTINGS = {
    provider: {
      baseUrl: 'https://api.openai.com/v1',
      apiKey: '',
      model: 'gpt-4o-mini',
      temperature: 0.3,
      maxTokens: 4096,
      extraHeaders: {}
    },
    behavior: {
      enabled: true,
      autoSolve: true,
      autoRunCourse: false,
      stopAtExam: true,
      skipDonationAd: true,
      closePreviewModal: true,
      humanize: 'normal',
      maxRepairAttempts: 5,
      useAnswerKey: true,
      targetQuizScore: 20
    }
  };

  NS.HUMANIZE_PROFILES = {
    off: { actionMin: 0, actionMax: 0, readingPerNodule: 0, readingMax: 0 },
    fast: { actionMin: 300, actionMax: 800, readingPerNodule: 40, readingMax: 1500 },
    normal: { actionMin: 800, actionMax: 2500, readingPerNodule: 120, readingMax: 15000 },
    slow: { actionMin: 2000, actionMax: 5000, readingPerNodule: 250, readingMax: 30000 }
  };

  NS.STORAGE_KEYS = {
    SETTINGS: 'settings',
    SOLVED_PATHS: 'fccs:solved-paths',
    COURSE_RUN: 'fccs:course-run'
  };
})();
