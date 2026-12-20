/* Prompt builders shared by content adapters and background AI client. */
(function () {
  const NS = (globalThis.FCCSolverShared = globalThis.FCCSolverShared || {});
  const N = NS.normalize;

  function plain(html) {
    return N ? N.normalizeHTMLText(html) : String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function fileKey(name, ext) {
    return `${name}.${ext}`;
  }

  function formatFiles(files) {
    return (files || [])
      .map((f) => `--- FILE: ${fileKey(f.name, f.ext)} ---\n${f.contents || ''}`)
      .join('\n\n');
  }

  function formatTests(tests, includeTestStrings) {
    if (!tests || !tests.length) return '(no tests listed)';
    return tests
      .map((t, i) => {
        const text = plain(t.text || '');
        if (includeTestStrings && t.testString) {
          return `${i + 1}. ${text}\n   test code: ${t.testString}`;
        }
        return `${i + 1}. ${text}`;
      })
      .join('\n');
  }

  function challengeHeader(challenge) {
    const lines = [];
    lines.push(`Challenge title: ${challenge.title || '(untitled)'}`);
    lines.push(`Challenge type: ${challenge.challengeType}`);
    if (challenge.block) lines.push(`Block: ${challenge.block}`);
    if (challenge.superBlock) lines.push(`Superblock: ${challenge.superBlock}`);
    if (challenge.dashedName) lines.push(`Name: ${challenge.dashedName}`);
    return lines.join('\n');
  }

  function codeGenerateMessages({ challenge, files, tests, includeTestStrings }) {
    const system = [
      'You are a careful human learner solving a freeCodeCamp challenge.',
      'Write clean, natural, idiomatic code that looks like a person wrote it: simple structure, consistent 2-space indentation, only a few useful comments when they help.',
      'Follow the instructions and tests exactly. Do not over-engineer.',
      'Return ONLY valid JSON with this shape: {"files":[{"name":"<file name without extension>","ext":"<extension>","contents":"<complete file contents>"}]}',
      'Include the complete updated contents of EVERY file listed below, not diffs.'
    ].join('\n');

    const user = [
      challengeHeader(challenge),
      '',
      'DESCRIPTION:',
      plain(challenge.description || challenge.instructions || ''),
      '',
      'TESTS / USER STORIES:',
      formatTests(tests || [], includeTestStrings),
      '',
      'STARTER FILES:',
      formatFiles(files || []),
      '',
      'Return the JSON now.'
    ].join('\n');

    return [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ];
  }

  function codeRepairMessages({ challenge, files, tests, failedTests, consoleOutput, attempt, includeTestStrings }) {
    const system = [
      'You are a careful human learner fixing your freeCodeCamp solution after running the tests.',
      'Make the smallest sensible changes needed to make the failing tests pass while keeping the code clean, natural, and readable.',
      'Return ONLY valid JSON: {"files":[{"name":"<name without extension>","ext":"<extension>","contents":"<complete updated file contents>"}]}',
      'Include the complete contents of EVERY file, not diffs.'
    ].join('\n');

    const user = [
      challengeHeader(challenge),
      '',
      'DESCRIPTION:',
      plain(challenge.description || challenge.instructions || ''),
      '',
      'ALL TESTS / USER STORIES:',
      formatTests(tests || [], includeTestStrings),
      '',
      'CURRENT FILES:',
      formatFiles(files || []),
      '',
      'FAILED TESTS:',
      (failedTests || []).map((t, i) => `${i + 1}. ${t}`).join('\n') || '(none reported)',
      '',
      'CONSOLE / TEST OUTPUT:',
      (consoleOutput || '(empty)').slice(0, 3000),
      '',
      `Repair attempt: ${attempt || 1}`,
      'Fix the failures and return the JSON now.'
    ].join('\n');

    return [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ];
  }

  function lectureSolveMessages({ question, options }) {
    const system = 'You are answering a multiple-choice question from a freeCodeCamp lecture. Return ONLY valid JSON: {"answerIndex": <0-based index>}';
    const user = [
      `Question: ${plain(question)}`,
      'Options:',
      (options || []).map((o, i) => `${i}. ${plain(o)}`).join('\n'),
      'Return JSON only.'
    ].join('\n');
    return [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ];
  }

  function quizSolveMessages({ question, options }) {
    const system = 'You are answering a multiple-choice quiz question from freeCodeCamp. Return ONLY valid JSON: {"answerIndex": <0-based index>}';
    const user = [
      `Question: ${plain(question)}`,
      'Options:',
      (options || []).map((o, i) => `${i}. ${plain(o)}`).join('\n'),
      'Return JSON only.'
    ].join('\n');
    return [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ];
  }

  function projectGenerateMessages({ challenge }) {
    const system = 'You are building a freeCodeCamp certification project. Write a complete, self-contained app. Return ONLY valid JSON: {"files":[{"name":"index","ext":"html","contents":"..."},{"name":"style","ext":"css","contents":"..."},{"name":"script","ext":"js","contents":"..."}]}';
    const user = [
      challengeHeader(challenge),
      '',
      'PROJECT DESCRIPTION / USER STORIES:',
      plain(challenge.description || challenge.instructions || ''),
      '',
      'Return the JSON now.'
    ].join('\n');
    return [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ];
  }

  function parseJsonLoose(text) {
    if (!text) throw new Error('Empty AI response');
    let cleaned = String(text).trim();
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch (_) {
      const firstObj = cleaned.indexOf('{');
      const firstArr = cleaned.indexOf('[');
      let start = -1;
      if (firstObj === -1) start = firstArr;
      else if (firstArr === -1) start = firstObj;
      else start = Math.min(firstObj, firstArr);
      const lastObj = cleaned.lastIndexOf('}');
      const lastArr = cleaned.lastIndexOf(']');
      const end = Math.max(lastObj, lastArr);
      if (start >= 0 && end > start) {
        const snippet = cleaned.slice(start, end + 1);
        return JSON.parse(snippet);
      }
      throw new Error('Could not parse AI JSON response');
    }
  }

  /** Parse AI file edits into a map keyed by "name.ext".
   *  expectedFiles: [{name, ext}] from page-data, fallbackFiles: { "name.ext": contents } */
  function parseFilesJson(text, expectedFiles, fallbackFiles) {
    const parsed = parseJsonLoose(text);
    let rawFiles = [];
    if (Array.isArray(parsed)) rawFiles = parsed;
    else if (Array.isArray(parsed.files)) rawFiles = parsed.files;
    else if (parsed.files && typeof parsed.files === 'object') {
      rawFiles = Object.keys(parsed.files).map((filename) => {
        const dot = filename.lastIndexOf('.');
        return {
          name: dot > 0 ? filename.slice(0, dot) : filename,
          ext: dot > 0 ? filename.slice(dot + 1) : '',
          contents: parsed.files[filename]
        };
      });
    }

    const expectedByKey = new Map();
    (expectedFiles || []).forEach((f) => expectedByKey.set(fileKey(f.name, f.ext).toLowerCase(), f));

    const result = {};
    if (fallbackFiles) {
      for (const k of Object.keys(fallbackFiles)) result[k] = fallbackFiles[k];
    }

    for (const item of rawFiles) {
      if (!item || typeof item !== 'object') continue;
      let name = item.name;
      let ext = item.ext;
      let filename = item.filename || item.file || item.path;
      if (filename && (name === undefined || ext === undefined)) {
        const base = String(filename).split('/').pop();
        const dot = base.lastIndexOf('.');
        name = dot > 0 ? base.slice(0, dot) : base;
        ext = dot > 0 ? base.slice(dot + 1) : '';
      }
      if (!name || ext === undefined) continue;
      if (!ext && String(name).includes('.')) {
        const dot = String(name).lastIndexOf('.');
        ext = String(name).slice(dot + 1);
        name = String(name).slice(0, dot);
      }
      let key = fileKey(name, ext);
      const matched = expectedByKey.get(key.toLowerCase());
      if (matched) key = fileKey(matched.name, matched.ext);
      if (typeof item.contents === 'string') result[key] = item.contents;
    }

    return result;
  }

  NS.prompts = {
    fileKey,
    plain,
    codeGenerateMessages,
    codeRepairMessages,
    lectureSolveMessages,
    quizSolveMessages,
    projectGenerateMessages,
    parseJsonLoose,
    parseFilesJson
  };
})();
