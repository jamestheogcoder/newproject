/* URL-based legacy certification project adapter (challengeTypes 3 and 4).
   These challenges need an externally hosted solution URL. If one is already
   present it submits; otherwise it generates starter project code with AI and
   asks the user to host it and enter the URL. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});
  const Shared = globalThis.FCCSolverShared;

  async function solve(job) {
    const { challenge, log } = job;
    const solutionInput = document.querySelector('#solution');
    if (!solutionInput) throw new Error('Solution URL input (#solution) not found');

    let solutionUrl = (solutionInput.value || '').trim();
    if (!solutionUrl) {
      log('warn', 'URL project: no hosted solution URL is filled in. Generating project code with AI.');
      const messages = Shared.prompts.projectGenerateMessages({ challenge });
      const raw = await job.aiChat(messages, { expectJson: true });
      try {
        sessionStorage.setItem(`fccs:project-code:${challenge.id}`, raw);
      } catch (_) {
        // ignore storage quota
      }
      log('info', 'AI generated project code and stored it in sessionStorage under fccs:project-code:' + challenge.id);
      return {
        status: 'needs-human',
        message: 'Host the generated project, enter its live URL in the Solution Link field, then click Solve current page again.'
      };
    }

    // Fill the form via native setter + input event so React picks it up.
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(solutionInput, solutionUrl);
    solutionInput.dispatchEvent(new Event('input', { bubbles: true }));
    await job.actionPause();

    const submitBtn = NS.modal.findVisibleButton(/I've completed this challenge/i) ||
      NS.modal.findVisibleButton(/I’ve completed this challenge/i);
    if (!submitBtn) throw new Error("I've completed this challenge button not found");
    submitBtn.click();
    await job.sleep(500);

    const dialog = await NS.modal.waitForDialog({
      timeout: 10000,
      predicate: (d) => NS.modal.isCompletionDialog(d) || !!NS.modal.findVisibleButton(/Submit and go|Go to next challenge/i, d)
    });
    if (!dialog) throw new Error('Project completion modal did not appear (check URL validity)');

    await NS.modal.submitCompletionAndWaitForNavigation(job, log);
    return { status: 'solved' };
  }

  NS.adapters = NS.adapters || {};
  NS.adapters['project-url'] = { solve };
})();
