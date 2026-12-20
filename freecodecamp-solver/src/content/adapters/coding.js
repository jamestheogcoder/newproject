/* Coding adapter: workshops, labs, and inline certification projects
   (challengeTypes 0, 1, 14, 20, 25, 26, 27). Generates code with AI,
   applies it to Monaco, runs tests, and repairs until green. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});
  const Shared = globalThis.FCCSolverShared;
  const P = Shared.prompts;

  function getExpectedFiles(challenge) {
    return (challenge.challengeFiles || []).map((f) => ({
      name: f.name,
      ext: f.ext,
      fileKey: f.fileKey,
      contents: f.contents || ''
    }));
  }

  function toMap(files) {
    const map = {};
    for (const f of files) map[P.fileKey(f.name, f.ext)] = f.contents || '';
    return map;
  }

  function mergeUpdated(expectedFiles, updatedMap, fallbackFiles) {
    const fallbackMap = toMap(fallbackFiles);
    return expectedFiles.map((f) => {
      const key = P.fileKey(f.name, f.ext);
      const has = Object.prototype.hasOwnProperty.call(updatedMap, key);
      return Object.assign({}, f, {
        contents: has ? updatedMap[key] : (fallbackMap[key] !== undefined ? fallbackMap[key] : f.contents)
      });
    });
  }

  function isPythonType(type) {
    return type === Shared.CHALLENGE_TYPES.python ||
      type === Shared.CHALLENGE_TYPES.pyLab ||
      type === Shared.CHALLENGE_TYPES.multifilePythonCertProject;
  }

  async function applyFiles(job, files, log) {
    const results = await NS.editor.applyFiles(files, {
      pauseBetween: 250,
      onFile: (res) => {
        if (res.ok) log('info', `Set editor content for ${res.file} (${res.length} chars).`);
        else log('warn', `Could not confirm editor content for ${res.file}; continuing and testing.`);
      }
    });
    return results;
  }

  async function solve(job) {
    const { challenge, settings, log } = job;
    const expectedFiles = getExpectedFiles(challenge);
    if (!expectedFiles.length) throw new Error('No challengeFiles found in page data for this coding challenge');
    const tests = challenge.tests || [];
    const behavior = (settings && settings.behavior) || {};
    const maxRepair = Number.isFinite(behavior.maxRepairAttempts) ? behavior.maxRepairAttempts : 5;
    const testOptions = { timeout: isPythonType(challenge.challengeType) ? 25000 : 18000 };

    log('info', `Coding: ${challenge.title || challenge.dashedName || challenge.id} (type ${challenge.challengeType}, ${expectedFiles.length} file(s), ${tests.length} tests)`);

    // Dismiss first-step preview modal if it is open.
    await NS.modal.closePreviewModal(job, log);
    await job.sleep(job.rand(250, 700));

    // 1) Generate initial solution.
    let currentFiles = expectedFiles;
    let raw = await job.aiChat(
      P.codeGenerateMessages({
        challenge,
        files: currentFiles,
        tests,
        includeTestStrings: false
      }),
      { expectJson: true }
    );
    let updatedMap = P.parseFilesJson(raw, expectedFiles, toMap(currentFiles));
    currentFiles = mergeUpdated(expectedFiles, updatedMap, currentFiles);
    log('info', 'AI generated solution draft.');
    await applyFiles(job, currentFiles, log);

    // 2) Run tests, repair until green.
    await job.actionPause();
    let testRun = await NS.tests.runAndReadTests(job, log, testOptions);
    let repairAttempt = 1;

    while (!testRun.allPassed && repairAttempt <= maxRepair) {
      const total = testRun.results.length;
      log('warn', `Tests not green yet (${testRun.passedCount}/${total} passed). Repair attempt ${repairAttempt}/${maxRepair}.`);
      if (testRun.failed.length) {
        log('info', `Failed: ${testRun.failed.slice(0, 3).join(' | ').slice(0, 320)}`);
      }

      const repairMessages = P.codeRepairMessages({
        challenge,
        files: currentFiles,
        tests,
        failedTests: testRun.failed,
        consoleOutput: testRun.consoleOutput,
        attempt: repairAttempt,
        includeTestStrings: true
      });
      raw = await job.aiChat(repairMessages, { expectJson: true });
      updatedMap = P.parseFilesJson(raw, expectedFiles, toMap(currentFiles));
      currentFiles = mergeUpdated(expectedFiles, updatedMap, currentFiles);
      log('info', `AI returned repair attempt ${repairAttempt}.`);
      await applyFiles(job, currentFiles, log);

      await job.actionPause();
      repairAttempt += 1;
      testRun = await NS.tests.runAndReadTests(job, log, testOptions);
    }

    if (!testRun.allPassed) {
      const summary = testRun.failed.slice(0, 4).join(' | ');
      throw new Error(`Tests still failing after ${maxRepair} repair attempt(s). ${summary}`.trim());
    }

    log('info', `All tests passed (${testRun.passedCount}/${testRun.results.length || testRun.passedCount}).`);

    // 3) Submit and continue (normal fCC navigation).
    const submitBtn = await NS.tests.waitForSubmitAndContinue(job, 8000);
    if (!submitBtn) throw new Error('Submit and continue button not found after passing tests');
    await job.actionPause();
    const oldUrl = location.href;
    submitBtn.click();
    const navigated = await NS.modal.waitForUrlChange(oldUrl, job, 15000);
    if (!navigated) log('warn', 'Submitted; URL did not change (may be the last challenge in the block).');
    return { status: 'solved', navigated };
  }

  NS.adapters = NS.adapters || {};
  NS.adapters.coding = { solve };
})();
