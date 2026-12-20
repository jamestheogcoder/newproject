/* Test-runner DOM reading for classic challenges (workshops / labs / projects). */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});

  function getTestResults() {
    const nodes = [...document.querySelectorAll('.challenge-test-suite .test-result, .test-result')];
    return nodes.map((el, index) => {
      const sr = el.querySelector('.sr-only');
      const srText = (sr && sr.textContent) || '';
      let status = 'unknown';
      if (/Passed:/i.test(srText)) status = 'passed';
      else if (/Failed:/i.test(srText)) status = 'failed';
      else if (/Waiting:/i.test(srText)) status = 'waiting';
      const textEl = el.querySelector('.test-output > span:last-child') || el.querySelector('.test-output') || el;
      const text = (textEl.innerText || textEl.textContent || '').replace(/\s+/g, ' ').trim();
      return { index, status, text };
    });
  }

  function getConsoleOutput() {
    const chunks = [];
    const pre = document.querySelector('pre.output-text');
    if (pre && pre.innerText) chunks.push(pre.innerText);
    const terminal = document.querySelector('.xterm-rows');
    if (terminal && terminal.innerText && terminal.innerText.trim()) chunks.push(terminal.innerText);
    const consoleOut = document.querySelector('[class*="console-output"], .console-output');
    if (consoleOut && consoleOut.innerText && !chunks.includes(consoleOut.innerText)) chunks.push(consoleOut.innerText);
    return chunks.join('\n').trim().slice(0, 4000);
  }

  function hasPassHint() {
    const hint = document.querySelector('.hint-container');
    if (hint && /Your code passes/i.test(hint.innerText || '')) return true;
    const sr = document.querySelector('.independent-lower-jaw .sr-only');
    if (sr && /Your code passes/i.test(sr.textContent || '')) return true;
    const submitBtn = document.querySelector('button[aria-label="Submit and continue"]');
    return !!submitBtn && NS.modal.isVisible(submitBtn);
  }

  function getHintText() {
    const hint = document.querySelector('.hint-container');
    if (!hint) return '';
    return (hint.innerText || hint.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function failureSummary(results) {
    return results
      .filter((r) => r.status === 'failed')
      .map((r) => r.text || `Test ${r.index + 1} failed`);
  }

  /** Click "Check Your Code" and wait for test results to settle.
   *  Workshop steps often do not render a .test-result list; they only show
   *  hint text in .hint-container, so handle both UI shapes. */
  async function runAndReadTests(job, log, options) {
    const opts = Object.assign({ timeout: 18000 }, options || {});
    const checkBtn = NS.modal.findVisibleButton(/Check Your Code/i);
    if (!checkBtn) throw new Error('Check Your Code button not found');
    checkBtn.click();
    if (log) log('info', 'Clicked Check Your Code');
    await job.sleep(350);

    const settled = await NS.modal.waitFor(() => {
      if (hasPassHint()) return true;
      const results = getTestResults();
      if (results.length) {
        const done = results.every((r) => r.status === 'passed' || r.status === 'failed');
        if (done) return results;
        return false;
      }
      const out = getConsoleOutput();
      if (/tests completed/i.test(out)) return true;
      const hint = getHintText();
      if (hint && !/running tests|tests? (is|are) running|waiting/i.test(hint)) return true;
      return false;
    }, { timeout: opts.timeout, interval: 250 });

    // Let UI settle briefly after the run.
    await job.sleep(job.rand(250, 600));

    const results = getTestResults();
    const hint = getHintText();
    const hintPass = /Your code passes/i.test(hint);
    const passedFlag = hasPassHint() || hintPass || (results.length > 0 && results.every((r) => r.status === 'passed'));
    let failed = failureSummary(results);
    if (!passedFlag && !failed.length && hint) failed = [hint.slice(0, 600)];
    return {
      results,
      allPassed: passedFlag,
      passedCount: results.filter((r) => r.status === 'passed').length,
      totalCount: results.length,
      failed,
      hint,
      consoleOutput: getConsoleOutput(),
      settled: !!settled
    };
  }

  async function waitForSubmitAndContinue(job, timeout) {
    const btn = await NS.modal.waitFor(() => {
      const b = document.querySelector('button[aria-label="Submit and continue"]');
      if (b && NS.modal.isVisible(b)) return b;
      return NS.modal.findVisibleButton(/Submit and continue/i);
    }, { timeout: timeout || 8000, interval: 150 });
    return btn;
  }

  NS.tests = {
    getTestResults,
    getConsoleOutput,
    getHintText,
    hasPassHint,
    failureSummary,
    runAndReadTests,
    waitForSubmitAndContinue
  };
})();
