/* Review adapter: challengeType 31 (reading + Submit). */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});

  function tickAssignments() {
    const boxes = [...document.querySelectorAll('input[name="assignment"]')];
    for (const box of boxes) {
      if (box.checked || box.disabled) continue;
      const label = box.closest('label') || box;
      label.click();
      if (!box.checked) box.click();
    }
  }

  async function solve(job) {
    const { challenge, log } = job;
    log('info', `Review: ${challenge.title || challenge.id}`);
    tickAssignments();
    await job.readingDwell((challenge.nodules || []).length);
    await job.actionPause();

    const submitBtn = NS.modal.findVisibleButton(/^Submit$/i);
    if (!submitBtn) throw new Error('Review Submit button not found');
    submitBtn.click();
    await job.sleep(500);

    const dialog = await NS.modal.waitForDialog({
      timeout: 10000,
      predicate: (d) => NS.modal.isCompletionDialog(d) || !!NS.modal.findVisibleButton(/Submit and go|Go to next challenge/i, d)
    });
    if (!dialog) throw new Error('Review completion modal did not appear');

    await NS.modal.submitCompletionAndWaitForNavigation(job, log);
    return { status: 'solved' };
  }

  NS.adapters = NS.adapters || {};
  NS.adapters.review = { solve };
})();
