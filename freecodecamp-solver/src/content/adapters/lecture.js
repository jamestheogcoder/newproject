/* Lecture adapter: challengeType 19 (multiple choice + assignments). */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});
  const Shared = globalThis.FCCSolverShared;

  function tickAssignments(job) {
    const boxes = [...document.querySelectorAll('input[name="assignment"]')];
    for (const box of boxes) {
      if (box.checked || box.disabled) continue;
      const label = box.closest('label') || box;
      label.click();
      if (!box.checked) box.click();
    }
  }

  async function chooseWithAi(job, question, options) {
    const messages = Shared.prompts.lectureSolveMessages({ question, options });
    const content = await job.aiChat(messages, { expectJson: true });
    const parsed = Shared.prompts.parseJsonLoose(content);
    const idx = Number(parsed.answerIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= options.length) {
      throw new Error(`AI returned invalid lecture answerIndex: ${parsed.answerIndex}`);
    }
    return idx;
  }

  async function solve(job) {
    const { challenge, settings, log } = job;
    const questions = challenge.questions || [];
    const useKey = !settings || !settings.behavior || settings.behavior.useAnswerKey !== false;

    log('info', `Lecture: ${challenge.title || challenge.id} (${questions.length} questions)`);
    await job.readingDwell((challenge.nodules || []).length);

    tickAssignments(job);
    await job.actionPause();

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const options = (q.answers || []).map((a) => a.answer || '');
      let idx = null;
      const keyIdx = Number(q.solution) - 1;
      if (useKey && Number.isInteger(keyIdx) && keyIdx >= 0 && keyIdx < options.length) {
        idx = keyIdx;
      } else {
        idx = await chooseWithAi(job, q.text || '', options);
      }

      const input =
        document.getElementById(`mc-question-${i}-answer-${idx}`) ||
        document.querySelector(`input[name="mc-question-${i}"][value="${idx}"]`);
      if (!input) throw new Error(`Lecture radio not found for question ${i + 1}, answer ${idx}`);

      const label = input.closest('label') || input;
      label.click();
      await job.sleep(Math.max(90, job.rand(120, 260)));
      if (!input.checked) input.click();
      if (!input.checked) throw new Error(`Could not select answer for question ${i + 1}`);

      log('info', `Answered lecture question ${i + 1}/${questions.length}`);
      await job.actionPause();
    }

    tickAssignments(job);
    await job.actionPause();

    const checkBtn =
      NS.modal.findVisibleButton(/^Check your answer$/i) ||
      NS.modal.findVisibleButton(/^Submit$/i);
    if (!checkBtn) throw new Error('Lecture check/submit button not found');
    checkBtn.click();
    await job.sleep(500);

    const dialog = await NS.modal.waitForDialog({
      timeout: 10000,
      predicate: (d) => NS.modal.isCompletionDialog(d) || !!NS.modal.findVisibleButton(/Submit and go|Go to next challenge/i, d)
    });
    if (!dialog) throw new Error('Lecture completion modal did not appear (an answer may be wrong)');

    await NS.modal.submitCompletionAndWaitForNavigation(job, log);
    return { status: 'solved' };
  }

  NS.adapters = NS.adapters || {};
  NS.adapters.lecture = { solve };
})();
