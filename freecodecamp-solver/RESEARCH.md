# freeCodeCamp Live Research

Verified on 2026-12-20 with Playwright (headless Chromium) against the live site and with freeCodeCamp source/docs. This file records the exact UI, selectors, data shapes, and network calls the extension must handle.

## 1. Curriculum model and data source

Hierarchy: `superblock -> chapter -> module -> block -> challenge`.

Blocks carry a `blockLabel`: `lecture`, `workshop`, `lab`, `review`, `quiz`, `exam` (and legacy blocks with `blockLabel: null`). Plant them into challenge groups in a superblock.

Challenge types observed live (from `packages/shared/src/config/challenge-types.ts`):

| Part | `challengeType` | View/component |
|---|---|---|
| Lecture/theory (multiple choice) | 19 | `generic` |
| Review | 31 | `generic` |
| Quiz | 8 | `quiz` |
| Workshop HTML/CSS | 0 | `classic` |
| Workshop JS/TS | 1 | `classic` |
| Workshop Python | 20 | `classic` (uses terminal) |
| Lab HTML/CSS | 25 | `classic` |
| Lab JS | 26 | `classic` |
| Lab Python | 27 | `classic` (uses terminal) |
| Legacy cert project (front-end URL) | 3 | `projects/frontend` |
| Legacy cert project (back-end URL) | 4 | `projects/backend` |
| Inline multi-file cert project (2022 RWD etc.) | 14 | `classic` with tests |
| Exam (new v9 certs) | 30 | external exam app |

### Page data (no HTML scraping needed for metadata)

Every learn page is Gatsby-rendered. The same data the app receives is available same-origin at:

```text
https://www.freecodecamp.org/page-data${location.pathname.replace(/\/$/, '')}/page-data.json
```

Confirmed with `fetch()` from the live page: HTTP 200, `result.data.challengeNode.challenge` contains the challenge. Superblock pages (`/learn/<superblock>`) return `result.data.allChallengeNode.nodes` plus `result.data.allSuperBlockStructure`.

Useful challenge fields:

- Lecture/review: `nodules` (HTML paragraphs), `assignments`, `questions` (lectures only), `title`, `block`, `superBlock`, `id` (course content).
- Quiz: `quizzes` (array of variants, each with `questions`), `description`, `id`.
- Workshop/lab/project 14: `description`, `instructions`, `challengeFiles` (`name`, `ext`, `contents`, `fileKey`), `tests` (`text` human-readable + `testString`), `hooks`, `demoType`, `usesMultifileEditor`, `saveSubmissionToDB`.
- `challengeNode.challenge.id` is the submission id used by the API (different from URL slug).

Example quiz shape:

```json
{
  "quizzes": [
    {
      "questions": [
        {
          "text": "<p>How does ...?</p>",
          "answer": "<p>It starts ...</p>",
          "distractors": ["<p>...</p>", "<p>...</p>", "<p>...</p>"],
          "audioData": null
        }
      ]
    }
  ]
}
```

The live Basic HTML Quiz has 4 variants x 20 questions. Answers are shuffled client-side. A question has one correct answer + 3 distractors.

Example lecture question shape:

```json
{
  "text": "<p>What does HTML stand for?</p>",
  "answers": [
    { "answer": "...", "feedback": "...", "audioId": null }
  ],
  "solution": 4
}
```

`solution` is 1-based. Radio ids in the DOM map to 0-based answer index: `#mc-question-{questionIndex}-answer-{answerIndex}`.

Workshop step seed files already contain the result of previous steps (verified: step 2 seed already contains `<h1>CatPhotoApp</h1>`), so each step can be solved from its own page-data + starter file.

## 2. Page flows and DOM selectors (verified live)

### 2.1 Lecture / theory (`challengeType: 19`, `blockLabel: lecture`)

URL example: `/learn/responsive-web-design-v9/lecture-understanding-html-attributes/what-is-html`

Flow:

1. Page renders `h1` (title), article content, and MCQ radios `input[type=radio][name=mc-question-N]` with ids `#mc-question-N-answer-M` (class `sr-only`, inside a clickable `<label>`).
2. Click the label/radio for each correct answer.
3. Button text: **`Check your answer`** (when questions exist) / **`Submit`** otherwise.
4. Correct selection opens the completion modal (`[role="dialog"]`), observed text: `Standing ovation! ...`. If wrong, feedback appears in the question area and no modal opens.
5. Completion modal button:
   - signed in: `Submit and go to next challenge (Ctrl + Enter)`
   - signed out: `Go to next challenge (Ctrl + Enter)` plus `Sign in to save your progress`
6. In our signed-in mock, clicking the modal button sent:

```http
POST https://api.freecodecamp.org/encoded/modern-challenge-completed
CSRF-Token: <csrf_token cookie>
Content-Type: application/json

{"id":"66f6db08d55022680a3cfbc9","challengeType":19}
```

Then Gatsby soft-navigates to the next challenge URL (`.../what-are-attributes`).

Assignments: if `assignments` is non-empty, each assignment must be checked before the completion modal opens (`input[name="assignment"]` checkboxes).

### 2.2 Review (`challengeType: 31`, `blockLabel: review`)

URL example: `/learn/responsive-web-design-v9/review-basic-html/basic-html-review`

- Reading-only `nodules` (~121 blocks in Basic HTML Review).
- Has an assignment checkbox `input[name="assignment"]` ("Review the Basic HTML topics and concepts.") that must be checked.
- Button text: **`Submit`**.
- Opens the same completion modal (observed: `Here's looking at you, Code! ...`), then submit/next as in lecture.
- Submission endpoint is also `/encoded/modern-challenge-completed` with `{ id, challengeType: 31 }` (via source flow).

### 2.3 Quiz (`challengeType: 8`, `blockLabel: quiz`)

URL example: `/learn/responsive-web-design-v9/quiz-basic-html/quiz-basic-html`

DOM:

- 20 `[role="radiogroup"]` elements. Each contains one `[role="radio"]` per option (4 options).
- Question label: `.quiz-question-label` inside the radiogroup label.
- Option text: `.quiz-answer-label` inside each `[role="radio"]`.
- Answers are shuffled per page load; the quiz variant is chosen at random from `quizzes`.

Flow verified end-to-end with Playwright:

1. Match each DOM question text to the page-data question; pick the option whose text matches the `answer` (or have the AI choose, then verify against the key). Use normalized text:
   - strip HTML tags
   - decode HTML entities, **twice** (page-data uses nested entities like `&#x26;lt;` and `&quot;` which render as `<` / `"` in DOM)
   - collapse whitespace
2. Click the matching `[role="radio"]`. Wait ~80ms and verify `aria-checked="true"`. Without waiting/verifying, one click can be lost and score drops from 20/20 to 19/20.
3. Click **`Finish the quiz`**.
   - If any question is unanswered, page shows: `The following questions are unanswered: N. You must answer all questions.` (no modal). Fill missing and click again.
   - If all answered, `[role="dialog"]` opens: `Finish Quiz` with buttons **`Yes, I am finished`**, **`No, I would like to continue the quiz`**, and `Close ×`.
4. Click **`Yes, I am finished`**.
5. Results view shows per-question feedback with `Correct!` markers and a score line: `You have X out of 20 questions correct.` Passing threshold = 18/20 (90%). Passing reveals button **`Submit and go to next challenge`**.
6. Clicking **`Submit and go to next challenge`** opens the completion modal (`[role="dialog"]`, success message `Terminated.` observed) with the submit/next button. Submitting uses `/encoded/modern-challenge-completed` with `{ id, challengeType: 8 }`.
7. On failure (<18), answers are locked; reload page (new random variant) to retry; passing is required.

### 2.4 Workshop (`0/1/20`), Lab (`25/26/27`), Inline cert project (`14`) — classic editor flow

Examples:

- Workshop HTML: `/learn/responsive-web-design-v9/workshop-cat-photo-app/step-1`
- Workshop JS: `/learn/javascript-v9/workshop-greeting-bot/step-1`
- Workshop Python: `/learn/python-v9/workshop-report-card-printer/step-1`
- Lab HTML: `/learn/responsive-web-design-v9/lab-debug-camperbots-profile-page/lab-debug-camperbots-profile-page`
- Lab JS: `/learn/javascript-v9/lab-javascript-trivia-bot/lab-javascript-trivia-bot`
- Lab Python: `/learn/python-v9/lab-travel-weather-planner/build-a-travel-weather-planner`
- Inline cert project: `/learn/2022/responsive-web-design/build-a-survey-form-project/build-a-survey-form`

DOM/editor facts:

- Editor is **Monaco**. The active editor exposes `textarea.inputarea` with `aria-label` like `index.html editor content. Press Alt+F1 for accessibility options.` / `script.js editor content...` / `main.py editor content...`.
- Multiple files are switched via tab buttons with text `${name}.${ext} Editor` (e.g. `index.html Editor`, `styles.css Editor`). Switching creates/shows the matching textarea (verify took: clicking `styles.css Editor` showed the styles.css textarea).
- Clicking `textarea.inputarea` directly often fails because `.view-line` overlays intercept pointer events. Reliable approach in Playwright: focus the textarea via `document.querySelector('textarea.inputarea').focus()`, `Control+A`, then paste via clipboard (`navigator.clipboard.writeText(code)` + `Control+V`). Pasting inserts exact code with formatting (no Monaco auto-indent/auto-close corruption). Typing with `keyboard.insertText` caused auto-indent/auto-closing artifacts.
- Python challenges show a terminal (`.terminal.xterm`) instead of HTML preview; same `Check Your Code` flow and `challengeType` 20/27.
- Workspace layout buttons: `Instructions`, `<file> Editor`, `Console`, `Hide the preview Preview` / `Hide the terminal Terminal`.

Check/verify flow:

1. Button **`Check Your Code`** (`button[aria-label="Check Your Code"]`, class `btn-cta tooltip`). Also supports `Ctrl+Enter`.
2. Tests are already rendered in DOM as `.challenge-test-suite` with `.test-result` list items; before running they read `Waiting: N. ...` in `.sr-only`.
3. After running, each `.test-result` has `.sr-only` status text `Passed:` or `Failed:` plus the test text; pass icons are `[data-playwright-test-label="test-pass-icon"]`. Console output with `// running tests` / `// tests completed` appears in `pre.output-text` for JS/Python.
4. If any test fails, inline hint and failed test descriptions/console error are shown; fix code and click Check again.
5. When all tests pass:
   - `.hint-container` shows **`Congratulations. Your code passes.`** (sr-only also `Congratulations. Your code passes. ... 0% complete`).
   - The primary button changes to `button[aria-label="Submit and continue"]` (text `Submit and continue` / `Ctrl + Enter`). Observed in both workshop and lab.
6. Clicking **`Submit and continue`** submits and navigates:
   - Workshop step 1 -> step 2 URL.
   - Lab -> block hash URL (e.g. `/learn/responsive-web-design-v9/#lab-debug-camperbots-profile-page`).
   - Signed out: no POST observed; signed in: classic completion uses `/encoded/modern-challenge-completed` with `{ id, challengeType }` (and client attaches encoded `challengeFiles` when `saveSubmissionToDB` is true, e.g. type 14 projects).
7. Preview modal: steps with `demoType: "onLoad"` (e.g. first workshop step) open a `[role="dialog"]` with text `Here's a preview of what you will build` and buttons **`Start coding!`** and **`Close ×`**. Auto-close it before interacting.
8. Lab debug example (type 25) had 10 tests and starter file with user stories; passing all tests required valid code satisfying both DOM assertions and `assert.match(code, ...)`. Inline cert project type 14 had 44 tests, 2 starter files (`index`,`html`; `styles`,`css`) and `saveSubmissionToDB: true`.
9. Python/JS labs sometimes preload `.test-result` lists (observed 15 waiting tests in JS lab) while Python workshop showed 0 until run; always wait for run completion and inspect results from DOM.

### 2.5 URL-based certification projects (`challengeType` 3/4, legacy)

Example: `/learn/front-end-development-libraries/front-end-development-libraries-projects/build-a-random-quote-machine` (type 3).

- No inline editor; page renders instructions/user stories and a Solution Form.
- Form: `form#dynamic-front-end-form` with required `<input type="url" id="solution" name="solution">` (placeholder `ex: https://codepen.io/camperbot/full/oNvPqqo`). Back-end projects also use `#githubLink` (source code link).
- Button: **`I've completed this challenge`**.
- Clicking it validates the URL and opens the completion modal (`The Dude abides! ...` observed) with button `Submit and go to next challenge (Ctrl + Enter)`.
- Clicking that submit button sends `POST /project-completed` with `{ id, challengeType, solution }` (+ `githubLink` for back-end) after the modal opens; captured request flow matches source `completion-epic.js` (`submitProject`).
- These projects require live hosted URLs, so a fully automatic solver needs hosting or an AI-generated code pipeline plus a hosting step; inline type 14 projects are fully solvable in-page.

### 2.6 Exam (`challengeType: 30`)

Example: `/learn/responsive-web-design-v9/exam-responsive-web-design-certification/exam-responsive-web-design-certification`

- Page is just a download/launch page: `Download the freeCodeCamp Exam Environment App`, `Open Exam Environment Application`, `Download the Latest Version`, `Manually download the app`. Actual exam runs in a separate desktop app via custom protocol. Out of scope for DOM automation; treat as manual/stop point.

## 3. Popups, donation "ad", and modal selectors

### 3.1 Donation modal — the "ad" (verified by mocking a signed-in user with 10 completed challenges + sessionStorage count 3)

Trigger conditions (`client/src/redux/selectors.js`, `donation-saga.js`):

- only when signed in and not donating
- total completed challenges >= 10
- and either a block/module was just completed, or >= 3 challenges completed in this session (or >= 20 since last saved count)

Behavior/DOM:

- Opens as `[role="dialog"]` containing `.donation-modal`.
- Starts with a **20-second animated "advertisement"** (`img#donation-animation`, `data-playwright-test-label="donation-animation"`). Screen-reader text explicitly says: `This is a 20 second animated advertisement to encourage campers to become supporters of freeCodeCamp.` Countdown text `This animation will stop after N seconds.`
- During animation: **no buttons** inside dialog.
- After animation (~24s wall time in probe): footer appears with buttons:
  - `Become a Supporter` (`button.confirm-donation-btn.donate-btn-group`)
  - **`Ask me later`** (`button.close-button`)
- Clicking `button.close-button` closes the dialog and writes `saved-session-completed-challenges` to `sessionStorage` (alongside `modalShownTimestamp`).
- There is no visible header close `X` during animation.

Skip strategies:

1. Preferred: intercept/close after buttons appear with a MutationObserver clicking `button.close-button` (or button with text `/Ask me later|Close/`).
2. Mask/remove overlay while waiting so it doesn't block automation, then close when possible.
3. Suppress triggers: set `sessionStorage['saved-session-completed-challenges']` to a high value before load (prevents the random/session trigger; block-completion trigger may still fire) or, once modal open, you can close it. Note: a recent `modalShownTimestamp` (<20s) actually keeps the modal open (`isAnimationRunning`), so do not set it to now to hide.
4. Do not click `Become a Supporter`; only close.

### 3.2 Other modals to handle

| Modal | Trigger | Selector / buttons | Action |
|---|---|---|---|
| Preview modal | first workshop step with `demoType: "onLoad"` | `[role="dialog"]`, buttons `Start coding!`, `Close ×` | click `Start coding!` or Close |
| Completion modal | after passing a lecture/review/quiz/project or clicking Submit and continue on coding pass | `[role="dialog"]`, success icon `[data-testid="fcc-completion-success-icon"]`; button `Submit and go to next challenge (Ctrl + Enter)` (signed in) / `Go to next challenge (Ctrl + Enter)` (signed out) | click submit/next and wait for navigation |
| Finish Quiz modal | `Finish the quiz` when all answered | `[role="dialog"]`: `Yes, I am finished` / `No, I would like to continue the quiz` | click `Yes, I am finished` |
| Exit Quiz modal | exiting quiz | leave/confirm if retrying quiz | confirm exit |
| Mobile App modal | mobile UA (iOS/Android) + v9 superblocks; dismissal key `mobileAppModalDismissedAt` in localStorage | modal in mobile layout | dismiss/ignore on desktop; auto-close on mobile |
| Reset modal | clicking Reset | confirm reset | only if needed on restart |
| Help / Shortcuts modal | manual buttons | close | optional |

No third-party ad network was observed on learn pages (network domains: freecodecamp.org, api.freecodecamp.org, gb.api.freecodecamp.org, cdn.freecodecamp.org, stripe.com, google-analytics.com, googletagmanager.com, algolia.net, cloudflareinsights.com; no doubleclick/googlesyndication).

## 4. API and auth details

- API base: `https://api.freecodecamp.org`.
- `GET /user/session-user`:
  - signed out: `{"user":{},"result":""}`
  - signed in: `{"user":{"<username>":{...}},"result":"<username>"}`. User has `completedChallenges` array, `savedChallenges`, `isDonating`, etc.
- Cookies from API Set-Cookie: `csrf_token` (not httpOnly, readable by page/extension), `_csrf` (httpOnly), session cookies httpOnly.
- Client requests use `credentials: 'include'` and header `CSRF-Token: <csrf_token>`.
- Captured/known submission endpoints:
  - `POST /encoded/modern-challenge-completed` body `{ id, challengeType }` (plus `challengeFiles` for `saveSubmissionToDB` challenges, encoded by the client).
  - `POST /project-completed` body `{ id, challengeType, solution, githubLink? }`.
  - Source also references `POST /encoded/save-challenge`, `/backend-challenge-completed`, `/exam-challenge-completed`, `/daily-coding-challenge-completed`.
- Because the client validates lectures/quizzes/workshop/lab tests in-browser, driving the UI is the safest authentic flow and triggers normal progress/navigation; the API is useful for read-only progress verification.

## 5. Verification signals

- Coding challenge: all `.test-result` statuses are `Passed:` / all test-pass icons present, plus `.hint-container` text `Congratulations. Your code passes.`
- Quiz: score line `You have X out of 20 questions correct.` with X >= 18 (target 20).
- Lecture/review: completion modal appears with success icon `[data-testid="fcc-completion-success-icon"]` (and no wrong-answer feedback).
- Project: completion modal appears after valid solution URL; POST `/project-completed` succeeds.
- Server-side check (signed in): after submit, `GET /user/session-user` -> `completedChallenges` contains the challenge id.
- Navigation check: URL changes to expected next challenge or block URL.

## 6. Useful source references

- `packages/shared/src/config/challenge-types.ts` — challenge type enum and submit types.
- `client/src/templates/Challenges/redux/completion-epic.js` — submission routing per type.
- `client/src/templates/Challenges/components/completion-modal.tsx` — completion modal text/buttons.
- `client/src/templates/Challenges/components/test-suite.tsx` — `.test-result` and pass/fail sr-only text.
- `client/src/templates/Challenges/projects/solution-form.tsx` — URL project form.
- `client/src/components/Donation/donation-modal-body.tsx` — donation ad animation, `.close-button`.
- `client/src/redux/selectors.js` / `donation-saga.js` — donation modal trigger logic.
- `api/src/routes/protected/challenge.ts` — server submission routes.
