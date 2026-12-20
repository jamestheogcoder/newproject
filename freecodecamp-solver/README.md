# freeCodeCamp Solver (Chrome extension)

Manifest V3 extension that solves freeCodeCamp curriculum pages in the browser with a user-supplied OpenAI-compatible AI endpoint, human-like pacing, result verification, and popup/ad skipping.

See `RESEARCH.md` for the live freeCodeCamp DOM/API research and `PLAN.md` for the full architecture and roadmap.

## Load unpacked

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this `freecodecamp-solver` folder
4. Open or reload a `https://www.freecodecamp.org/learn/...` page (content scripts only attach after reload)

## Configure

Click the extension icon and set:

- **Base URL** — OpenAI-compatible base, e.g. `https://api.openai.com/v1` or any compatible proxy/provider
- **API key** — stored locally in `chrome.storage.local`
- **Model** — e.g. `gpt-4o-mini` or your preferred model
- **Behavior** — enabled, auto-solve, auto-run course, stop at exam, skip donation ad, close preview modal, use answer key, humanize pacing, max repair attempts

Use **Test connection** to verify the endpoint from the background service worker.

## What works now (scaffold v0.2.0)

- **Manifest + popup settings** — saved automatically; popup shows current tab state, pause/resume/stop, connection test, and activity log.
- **Background AI client** — OpenAI-compatible `/chat/completions`; requests are sent from the service worker, never the page.
- **Content script orchestration** — SPA route watcher, page-data fetch (`/page-data.../page-data.json`), HUD chip with pause/stop, single-flight per page.
- **Lecture (`challengeType 19`)** — answers MCQs (answer key, AI fallback), ticks assignments, checks, submits through the completion modal.
- **Review (`challengeType 31`)** — ticks assignment, waits reading dwell, submits.
- **Quiz (`challengeType 8`)** — matches shuffled questions to the page-data answer key (AI fallback), verifies `aria-checked`, handles finish modal, verifies score, retries failed quiz by reloading (up to 2 retries).
- **Coding (`0, 1, 14, 20, 25, 26, 27`)** — closes preview modal, generates full file contents with AI, pastes into Monaco (synthetic paste + clipboard/execCommand fallbacks, multi-file tabs), runs `Check Your Code`, reads test results or workshop hint, repairs with AI until passing, then `Submit and continue`.
- **URL cert projects (`3, 4`)** — skeleton: submits a filled `#solution` URL; if empty, generates project code via AI and stores it in `sessionStorage` for hosting.
- **Signed-in progress checks** — fetches `/user/session-user` (page-origin, cookies included), merges `pageContext.challengeMeta` (`id`, `dashedName`, `chapter`, `module`, `nextChallengePath`) into challenge data, skips already-completed challenges in auto-run, and polls server progress after each submit.
- **Course runner** — `Auto Solve` and `Run course from here` work from a challenge or a superblock landing page: builds the ordered queue from superblock page-data (`allChallengeNode.nodes`, ordered curriculum; `allSuperBlockStructure` grouping), skips completed challenges, navigates to the next uncompleted challenge, skips unsupported challenges (logging a warning), and keeps going until it stops before an exam (`stopAtExam`) or at the end of the superblock.
- **Verify course** — audits the current superblock against `completedChallenges` (or this tab's local solved list when signed out), reports completed/remaining counts and per-block missing groups in the popup and activity log.
- **Popup skipper** — hides donation ad overlay and auto-clicks `Ask me later` when available; auto-closes preview modal; basic mobile-app modal dismiss.
- **Exam (`30`)** — recognized as a stop point.

Verified with Playwright loading the unpacked extension in Chromium:

- Lecture auto-solve navigates to the next challenge.
- Quiz auto-solve scored 20/20 and navigated.
- Review auto-solve submitted and navigated.
- Workshop auto-solve with a local mock AI endpoint: closed preview modal, pasted code, read failing hint, repaired, passed, clicked `Submit and continue`, and moved to step 2.
- Course runner with mocked freeCodeCamp page-data/session: skipped a server-completed challenge, advanced to the next one, solved it, stopped at the exam, and `Verify course` returned the expected report; `Run course from here` from a superblock page started at the first uncompleted challenge.

## Not yet implemented (next milestones)

- Multi-file editor verification beyond initial paste tests and Python terminal specifics.
- Hosted solution flow for legacy URL projects (types 3/4), including `#githubLink` for back-end projects.
- Optional human typing mode (currently paste) and richer humanization (scrolling, mouse paths).
- More robust mobile app modal selectors.

## File map

```text
manifest.json
assets/icons/                      extension icons
src/
  background/
    service-worker.js              message router + log state
    ai-client.js                   OpenAI-compatible client
  shared/
    constants.js                   defaults, challenge types, message names
    normalize.js                   HTML stripping + double entity decode
    storage.js                     settings load/save/merge
    messages.js                    runtime/tab message helpers
    prompts.js                     AI prompts + JSON parsing
  content/
    content.js                     entry: settings, route watcher, job runner, messages
    page-data.js                   page-data fetch + challenge classification + challengeMeta merge
    user.js                        /user/session-user session + completedChallenges helpers
    course.js                      superblock queue, auto-run state, verify-course audit
    humanizer.js                   pacing + pause/stop-aware sleep
    popup-skipper.js               donation ad / preview / mobile modal skipper
    hud.js + styles/hud.css        floating status chip
    dom/
      modal.js                     modal/button/navigation helpers
      editor.js                    Monaco focus/paste/file tabs
      tests.js                     test result / hint / console reading
    adapters/
      lecture.js review.js quiz.js coding.js project-url.js
  popup/
    popup.html popup.css popup.js
```
