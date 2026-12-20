/* Quiz adapter: challengeType 8 (random variant, shuffled options, 90% passing). */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});
  const Shared = globalThis.FCCSolverShared;
  const N = Shared.normalize;

  const MAX_QUIZ_RETRIES = 2;

  function buildAnswerMap(challenge) {
    const map = new Map();
    for (const variant of challenge.quizzes || []) {
      for (const q of variant.questions || []) {
        const key = N.normalizeHTMLText(q.text || '');
        const answer = N.normalizeHTMLText(q.answer || '');
        if (!key) continue;
        if (!map.has(key)) map.set(key, new Set());
        map.get(key).add(answer);
      }
    }
    return map;
  }

  function readGroup(group) {
    const labelledBy = group.getAttribute('aria-labelledby');
    const labelledEl = labelledBy ? document.getElementById(labelledBy) : null;
    let qLabel = labelledEl ? labelledEl.querySelector('.quiz-question-label') : null;
    if (!qLabel && group.parentElement) qLabel = group.parentElement.querySelector('.quiz-question-label');
    const radios = [...group.querySelectorAll('[role="radio"]')];
    return {
      questionHtml: qLabel ? qLabel.innerHTML : '',
      questionText: qLabel ? (qLabel.innerText || '').trim() : '',
      radios,
      optionHtmls: radios.map((r) => {
        const el = r.querySelector('.quiz-answer-label');
        return el ? el.innerHTML : (r.innerText || '');
      }),
      optionTexts: radios.map((r) => {
        const el = r.querySelector('.quiz-answer-label');
        return el ? (el.innerText || '').trim() : (r.innerText || '').trim();
      })
    };
  }

  function findKeyIndex(info, answerMap) {
    const qKey = N.normalizeHTMLText(info.questionHtml);
    let answers = answerMap.get(qKey);
    if (!answers) {
      for (const [k, v] of answerMap.entries()) {
        if (N.normalizeText(k) === N.normalizeText(qKey)) {
          answers = v;
          break;
        }
      }
    }
    if (!answers) return -1;
    const opts = info.optionHtmls.map((h) => N.normalizeHTMLText(h));
    const answerList = [...answers];
    let idx = opts.findIndex((o) => answerList.some((a) => a === o));
    if (idx < 0) {
      idx = opts.findIndex((o) => answerList.some((a) => a && (o.includes(a) || a.includes(o))));
    }
    return idx;
  }

  async function chooseWithAi(job, info) {
    const messages = Shared.prompts.quizSolveMessages({
      question: info.questionHtml || info.questionText,
      options: info.optionHtmls
    });
    const content = await job.aiChat(messages, { expectJson: true });
    const parsed = Shared.prompts.parseJsonLoose(content);
    const idx = Number(parsed.answerIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= info.radios.length) {
      throw new Error(`AI returned invalid quiz answerIndex: ${parsed.answerIndex}`);
    }
    return idx;
  }

  async function selectRadio(job, radio) {
    radio.scrollIntoView({ block: 'center', inline: 'nearest' });
    radio.click();
    await NS.humanizer.rawSleep(90);
    if (radio.getAttribute('aria-checked') !== 'true') {
      await NS.humanizer.rawSleep(100);
      radio.click();
      await NS.humanizer.rawSleep(90);
    }
    if (radio.getAttribute('aria-checked') !== 'true') {
      const label = radio.querySelector('label');
      if (label) label.click();
      await NS.humanizer.rawSleep(100);
    }
    return radio.getAttribute('aria-checked') === 'true';
  }

  async function solveGroups(job, groups, answerMap, log) {
    let answered = 0;
    for (let i = 0; i < groups.length; i++) {
      const group = groups[i];
      const info = readGroup(group);
      if (!info.radios.length) continue;

      const keyIdx = findKeyIndex(info, answerMap);
      const useKey = !job.settings || !job.settings.behavior || job.settings.behavior.useAnswerKey !== false;
      let idx = -1;
      let source = 'key';

      if (useKey && keyIdx >= 0) {
        idx = keyIdx;
      } else {
        try {
          idx = await chooseWithAi(job, info);
          source = 'ai';
        } catch (error) {
          if (keyIdx >= 0) {
            idx = keyIdx;
            source = 'key-fallback';
          } else {
            throw error;
          }
        }
      }

      if (idx < 0 || idx >= info.radios.length) {
        throw new Error(`No valid answer found for quiz question ${i + 1}`);
      }

      const radio = info.radios[idx];
      const ok = await selectRadio(job, radio);
      if (!ok) throw new Error(`Could not select quiz answer for question ${i + 1}`);

      answered += 1;
      log('info', `Quiz question ${i + 1}/${groups.length} answered (${source}).`);
      await job.actionPause();
    }
    return answered;
  }

  async function solve(job) {
    const { challenge, log } = job;
    const answerMap = buildAnswerMap(challenge);
    const retryKey = `fccs:quiz-attempt:${challenge.id}`;

    const groups = await NS.modal.waitFor(() => {
      const found = [...document.querySelectorAll('[role="radiogroup"]')];
      return found.length ? found : null;
    }, { timeout: 12000, interval: 200 });
    if (!groups || !groups.length) throw new Error('Quiz question groups not found');

    log('info', `Quiz: ${challenge.title || challenge.id} (${groups.length} questions, ${answerMap.size} known question keys)`);

    await solveGroups(job, groups, answerMap, log);

    // If any group somehow lost its selection, re-select before finishing.
    const checkedGroups = [...document.querySelectorAll('[role="radiogroup"]')];
    const missing = checkedGroups.filter((g) => !g.querySelector('[role="radio"][aria-checked="true"]'));
    if (missing.length) {
      log('warn', `Re-selecting ${missing.length} unanswered quiz question(s).`);
      await solveGroups(job, missing, answerMap, log);
    }

    await job.actionPause();
    const finishBtn = NS.modal.findVisibleButton(/Finish the quiz/i);
    if (!finishBtn) throw new Error('Finish the quiz button not found');
    finishBtn.click();
    await NS.humanizer.rawSleep(500);

    let finishDialog = await NS.modal.waitForDialog({
      timeout: 4000,
      predicate: (d) => !!NS.modal.findVisibleButton(/Yes, I am finished/i, d)
    });
    if (!finishDialog && /questions are unanswered/i.test(document.body.innerText || '')) {
      // Last attempt to answer anything flagged unanswered.
      const stillMissing = [...document.querySelectorAll('[role="radiogroup"]')].filter(
        (g) => !g.querySelector('[role="radio"][aria-checked="true"]')
      );
      if (stillMissing.length) await solveGroups(job, stillMissing, answerMap, log);
      const again = NS.modal.findVisibleButton(/Finish the quiz/i);
      if (again) again.click();
      await NS.humanizer.rawSleep(500);
      finishDialog = await NS.modal.waitForDialog({
        timeout: 5000,
        predicate: (d) => !!NS.modal.findVisibleButton(/Yes, I am finished/i, d)
      });
    }
    if (!finishDialog) throw new Error('Finish Quiz confirmation dialog did not appear');

    const yesBtn = NS.modal.findVisibleButton(/Yes, I am finished/i, finishDialog);
    if (!yesBtn) throw new Error('Yes, I am finished button not found');
    yesBtn.click();

    const outcome = await NS.modal.waitFor(() => {
      const dlg = NS.modal.getVisibleDialog();
      if (dlg && NS.modal.isCompletionDialog(dlg)) {
        const m = (document.body.innerText || '').match(/You have (\d+) out of (\d+) questions correct/i);
        return {
          passed: true,
          scoreLine: m ? m[0] : 'passed',
          correct: m ? Number(m[1]) : null,
          total: m ? Number(m[2]) : null
        };
      }
      const m = (document.body.innerText || '').match(/You have (\d+) out of (\d+) questions correct/i);
      if (m) {
        const correct = Number(m[1]);
        const total = Number(m[2]);
        return {
          passed: correct >= Math.ceil(total * 0.9),
          scoreLine: m[0],
          correct,
          total
        };
      }
      return null;
    }, { timeout: 10000, interval: 200 });

    if (!outcome) throw new Error('Quiz result/score did not appear after finishing');

    if (outcome.passed) {
      sessionStorage.removeItem(retryKey);
      log('info', `Quiz passed: ${outcome.scoreLine}`);
      await NS.modal.submitCompletionAndWaitForNavigation(job, log);
      return { status: 'solved', score: outcome.scoreLine };
    }

    const attempts = Number(sessionStorage.getItem(retryKey) || 0) + 1;
    log('warn', `Quiz failed: ${outcome.scoreLine} (attempt ${attempts}/${MAX_QUIZ_RETRIES + 1})`);
    if (attempts > MAX_QUIZ_RETRIES) {
      sessionStorage.removeItem(retryKey);
      throw new Error(`Quiz failed after ${attempts} attempts: ${outcome.scoreLine}`);
    }
    sessionStorage.setItem(retryKey, String(attempts));
    await job.actionPause();
    location.reload();
    return { status: 'reloading' };
  }

  NS.adapters = NS.adapters || {};
  NS.adapters.quiz = { solve };
})();
