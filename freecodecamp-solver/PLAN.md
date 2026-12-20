# freeCodeCamp Solver — Extension Map

A Chrome Manifest V3 extension that solves freeCodeCamp curriculum in the browser using a user-supplied AI endpoint (custom base URL, API key, model), drives the normal UI with human-like pacing, verifies every result, and auto-skips freeCodeCamp's popups/ad.

Research backing every selector/flow below is in `RESEARCH.md`.

## 1. Product principles

1. **UI-driven first**: click the real radios/buttons, paste code into Monaco, run `Check Your Code`, submit through the normal completion modal. This keeps progress, streaks, and network payloads identical to a human and avoids server-format surprises.
2. **Verify before submit**: never submit until tests/quizzes are green and answer selections are confirmed. After submit, confirm server progress when signed in.
3. **Look human**: randomized pauses, reading dwell on theory/review, natural code style (not over-commented or over-engineered), spaced clicks, verify selections, no instant page-to-page snapping.
4. **Provider-agnostic AI**: OpenAI-compatible Chat Completions contract (`baseUrl`, `apiKey`, `model` configurable). Calls go from the background service worker, never from the page.
5. **Resume-safe**: every page is a self-contained job; state is persisted so SPA navigation/reloads never double-submit or loop.

## 2. Scope by challenge type

| Mode | Handles | How |
|---|---|---|
| Theory | `challengeType: 19` lecture | Read page-data key; optionally AI verify; select answers + assignments; check -> modal -> submit/next |
| Review | `challengeType: 31` review | Tick assignment, Submit, modal -> submit/next |
| Quiz | `challengeType: 8` quiz | Match variant via page-data key (AI fallback); click radios; verify `aria-checked`; finish modal; check score >= 18/20; submit |
| Coding (workshop/lab) | `0, 1, 20, 25, 26, 27` | AI writes code; paste into Monaco; Check Your Code; parse tests; repair loop until pass; Submit and continue |
| Inline cert project | `14` (multi-file) | Same as coding, handling multiple file tabs; tests are the user stories |
| URL cert project | `3, 4` (legacy) | AI generates the app, user/extension hosts it, fill `#solution` (+ `#githubLink` for back-end), click "I've completed this challenge", confirm modal |
| Exam | `30` | Stop point / optional manual (external Exam Environment app) |
| Popups/ads | donation modal, preview modal, mobile app modal, quiz/completion modals | Skip/auto-close helpers |

MVP priority: lecture, review, quiz, workshop, lab, inline project 14, popups. URL projects and course-wide auto-run come after core reliability.

## 3. High-level architecture

```text
+---------------------------------------------------------------+
| freeCodeCamp tab (www.freecodecamp.org/learn/...)             |
|                                                               |
|  Content scripts (isolated world)                             |
|   ├─ page-detector / SPA nav watcher                          |
|   ├─ page-data fetcher (same-origin fetch)                    |
|   ├─ adapters: lecture | review | quiz | coding | project     |
|   ├─ editor-bridge (Monaco focus/paste/file tabs)             |
|   ├─ test-reader (test results, console, completion state)    |
|   ├─ popup-skipper (donation ad, preview, modals)             |
|   ├─ humanizer (delays, scrolls, pacing)                      |
|   └─ HUD (small status chip + pause/stop)                     |
+---------------------------|-----------------------------------+
                            | chrome.runtime messages
                            v
+---------------------------------------------------------------+
| Background service worker (MV3)                               |
|   ├─ AI client (OpenAI-compatible baseUrl/apiKey/model)       |
|   ├─ prompt builders + JSON schema parsing/repair             |
|   ├─ job orchestrator / queue / state store                   |
|   └─ verification + logging + badge/progress                  |
+---------------------------|-----------------------------------+
                            |
                            v
                 User's AI endpoint (custom baseURL)
```

### Folder layout

```text
freecodecamp-solver/
  manifest.json
  src/
    background/
      service-worker.js
      ai-client.js
      prompts/
        code-generate.js
        code-repair.js
        lecture-solve.js
        quiz-solve.js
        project-generate.js
      orchestrator.js
      messages.js
    content/
      content.js                 # entry, SPA nav watcher, job lifecycle
      page-data.js               # fetch/cache challenge + superblock data
      adapters/
        lecture.js
        review.js
        quiz.js
        coding.js                # workshop + lab + inline project 14
        project-url.js           # types 3/4
      dom/
        selectors.js
        editor.js                # Monaco set/paste, tab switch
        tests.js                 # parse .test-result, console output
        modal.js                 # completion/finish/exit helpers
        popup-skipper.js         # donation ad + preview + mobile modal
      humanizer.js
      hud.js
      styles/hud.css
    popup/
      popup.html
      popup.js
      popup.css
    shared/
      messages.js
      storage.js
      constants.js
      normalize.js               # HTML strip + double entity decode
      types.js
  assets/icons/
```

### Manifest essentials

```json
{
  "manifest_version": 3,
  "name": "freeCodeCamp Solver",
  "version": "0.1.0",
  "permissions": ["storage", "alarms"],
  "host_permissions": [
    "https://www.freecodecamp.org/*",
    "https://api.freecodecamp.org/*",
    "<all_urls>"
  ],
  "background": { "service_worker": "src/background/service-worker.js", "type": "module" },
  "content_scripts": [
    {
      "matches": ["https://www.freecodecamp.org/learn/*"],
      "js": ["src/content/content.js"],
      "css": ["src/content/styles/hud.css"],
      "run_at": "document_idle"
    }
  ],
  "action": { "default_popup": "src/popup/popup.html" }
}
```

Use `optional_host_permissions` instead of `<all_urls>` if we want the user to grant the custom AI base URL at runtime. Content scripts on `/learn/*` only.

## 4. Settings model

Persisted in `chrome.storage.local` (API key never syncs by default).

```js
{
  provider: {
    baseUrl: "https://api.openai.com/v1",
    apiKey: "",
    model: "gpt-4o-mini",
    temperature: 0.3,
    maxTokens: 4096,
    extraHeaders: {}
  },
  behavior: {
    enabled: true,
    autoRunCourse: false,       // follow Next across the superblock
    stopAtExam: true,
    skipDonationAd: true,
    closePreviewModal: true,
    humanize: "normal",         // off | fast | normal | slow
    maxRepairAttempts: 5,
    useAnswerKey: true,         // deterministic key + AI verify
    targetQuizScore: 20
  }
}
```

Popup sections: connection test (`/models` or tiny chat), Start/Pause/Stop, "Solve current page", "Verify completed", "Run course from here", live log (last 20 events), current job state, progress counts, speed slider.

## 5. Content-script lifecycle and state machine

1. **Detect route**: match `/learn/<superblock>/<block>/<challenge>` via URL. Gatsby uses soft navigation (`history.pushState`); patch `history.pushState/replaceState` + `popstate` + MutationObserver fallback to emit `route-change`.
2. **Load metadata**:
   ```js
   const data = await fetch(`/page-data${location.pathname.replace(/\/$/, '')}/page-data.json`).then(r => r.json());
   const challenge = data.result.data.challengeNode.challenge;
   ```
   Cache per URL in memory/sessionStorage.
3. **Classify** by `challengeType` / `blockLabel`; pick adapter. If already completed (signed-in `completedChallenges` contains `challenge.id`, or page indicates completed) skip (unless Verify mode).
4. **Run adapter job** with single-flight lock keyed by challenge id (`chrome.storage.session` / memory) to prevent duplicates on re-renders.
5. **Persist outcome** (`solved`, `verified`, `needsHuman`, `failed`, timestamps, attempts, AI tokens) to storage/log. Emit progress to popup/background.
6. After success, adapter triggers normal navigation (completion modal button or Submit and continue). Content script waits for next route-change; if `autoRunCourse`, repeats; otherwise stops.
7. Any modal blocking state is cleared by `popup-skipper` in parallel.

## 6. Adapter specifications (exact actions)

### 6.1 Lecture (`19`)

- Read `questions` and `assignments` from page-data.
- For each question `i`: if `useAnswerKey`, correct 0-based index = `questions[i].solution - 1`. Optionally call AI (`lecture-solve`) with question text + option texts and compare; key wins. Click label of `#mc-question-${i}-answer-${correctIndex}`; verify `input.checked === true`.
- Check each `input[name="assignment"]` (click its label/checkbox) if `assignments.length > 0`.
- Human dwell (read time) then click button text `Check your answer` (or `Submit` if no questions).
- Wait for `[role="dialog"]`. If no modal but feedback says wrong, re-evaluate (AI fallback) and retry.
- In completion modal click button matching `/Submit and go|Go to next challenge/`.
- Verify: `[data-testid="fcc-completion-success-icon"]` present; URL changed (wait up to 10s). If signed in, optionally poll `/user/session-user` for id.

### 6.2 Review (`31`)

- Tick `input[name="assignment"]` (all, via label) if present.
- Human reading dwell (scale with number of nodules; e.g. 4–15s in normal mode).
- Click `Submit`; wait completion modal; click submit/next; verify success/URL.

### 6.3 Quiz (`8`)

- Pull `quizzes` variants from page-data. Build `questionKey -> Set(answerText)` for all variants using `normalizeHTMLText` (strip tags, double-decode entities, collapse spaces, NBSP).
- For each `[role="radiogroup"]` (20):
  - Extract question innerHTML from `.quiz-question-label`; option innerHTML from `.quiz-answer-label`.
  - Normalize and look up answer set. If unique exact option match -> choose. If no/ambiguous match -> call AI `quiz-solve` with question + options, then pick AI choice and cross-check against key if available.
  - Click `[role="radio"]` at chosen index; wait ~80–200ms; verify `aria-checked="true"`; retry once if false.
- Human pause then click `Finish the quiz`.
  - If DOM contains `The following questions are unanswered`, answer missing and click again.
  - Wait for `[role="dialog"]` `Finish Quiz`; click `Yes, I am finished`.
- Wait for score text `/You have (\d+) out of (\d+) questions correct/`. Require score >= 18 (config target 20).
  - If failed: click `Exit the quiz` -> confirm modal -> reload page to get new variant, up to 2 retries.
  - If passed: click `Submit and go to next challenge` -> completion modal -> click submit/next; verify success/URL.
- Persist score + wrong questions for logs.

### 6.4 Coding: workshop / lab / inline project (`0,1,20,25,26,27,14`)

1. **Clear blockers**: close preview modal if present (`Start coding!`/`Close ×`); ensure popup skipper running.
2. **Build problem context** from page-data:
   - `title`, `description`/`instructions` (strip HTML to text, keep code samples), `block`, `superBlock`, `challengeType`, `dashedName`.
   - `challengeFiles`: array of `{name, ext, fileKey, contents, editableRegionBoundaries}` (starter code already includes prior workshop steps).
   - `tests`: array of `{text, testString}`; pass `text` (user-facing requirement) to prompt; optionally include `testString` for exact hidden checks.
   - `hooks` if any; `demoType`.
   - For multi-file projects/labs include all files.
3. **Generate solution**:
   - Call AI `code-generate` with system prompt: "You are a careful learner solving a freeCodeCamp challenge. Return the complete updated contents for every file. Write clean, natural, idiomatic code; do not add unnecessary comments; follow the user stories and tests exactly. Return JSON `{files:[{name, ext, contents}]}` only."
   - Include prior history if repairing (failing tests, current files, console output).
4. **Apply to editor** (`editor.js`):
   - Build target file map `fileKey/name.ext -> contents`.
   - For each file in `challengeFiles`:
     - If multi-file and tab not active: click button matching `${name}.${ext}` + `Editor` (regex exact, case-insensitive).
     - Wait for visible `textarea.inputarea` whose aria-label starts with `${name}.${ext}`.
     - Focus it via JS, `Control+A`, paste exact contents (clipboard API from content script `navigator.clipboard.writeText` if permitted; fallbacks: synthetic paste event with `DataTransfer`, `document.execCommand('insertText')`, or chunked keyboard typing for small files in human mode).
     - Verify model text matches expected (compare textarea value / `.view-lines` normalized).
   - Keep all file contents in job state so repairs only change needed files (send all files to AI).
5. **Run tests**: human pause -> click `button[aria-label="Check Your Code"]` (or button containing text `Check Your Code`). Wait until tests settle:
   - Poll `.test-result` elements until each sr-only text contains `Passed:` or `Failed:` (and/or `pre.output-text` shows `// tests completed`), with timeout ~10–15s (Python may take longer).
   - Collect pass count, failed test texts, console output.
6. **Repair loop** (max `maxRepairAttempts`):
   - If all passed (or `.hint-container` has `Congratulations. Your code passes.`): go to 7.
   - Else call AI `code-repair` with original requirements + tests + current files + failed test texts + console output; ask for full corrected files JSON. Apply changes; re-run Check. Track attempt count; if no progress 2 rounds, include `testString` in prompt or switch to stronger model? (same model, add testString).
7. **Submit**: wait for `button[aria-label="Submit and continue"]`; human pause; click. For workshop this navigates to next step; for lab/project to block page. Verify URL changed or completion/modal state; signed-in progress should include challenge id.
8. **Multi-file nuance**: after clicking a tab, two textareas may exist in DOM; choose visible one (offsetParent !== null) with matching aria-label.
9. **Python**: terminal output; same test reader; console output may appear in xterm; capture `pre.output-text` / test results; if only terminal available, still rely on `.test-result` list.

### 6.5 URL-based cert projects (`3, 4`)

- Type 3/4 have no inline editor. To solve, generate a single-file app (HTML+CSS+JS bundled) via AI `project-generate` and host it (e.g. optional "publish to a URL" integration later, or open generated HTML in a new tab/blob + user-provided host).
- Fill `#solution` with the hosted URL; for type 4 also `#githubLink`.
- Click `I've completed this challenge`; completion modal opens; click `Submit and go to next challenge (Ctrl + Enter)`; verify navigation; POST `/project-completed` should include `{id, challengeType, solution, githubLink?}`.
- For MVP, support them in "submit URL mode": if `#solution` empty, AI generates code and opens a preview/saves to downloads + prompts for hosted URL; auto-submit once URL available.

## 7. AI layer

### 7.1 Provider client (`background/ai-client.js`)

- OpenAI-compatible `POST {baseUrl}/chat/completions` with `Authorization: Bearer {apiKey}`, `model`, `messages`, `temperature`, `max_tokens`, optional `response_format: {type:"json_object"}` when supported; fallback parser extracts JSON from fenced blocks.
- Timeout 60–120s (code) with AbortController; retries on 429/5xx with exponential backoff; clear error surface to HUD/log.
- `baseUrl` normalization: strip trailing slash; accept either `https://host/v1` or `https://host/v1/`; endpoint `/chat/completions`. Add option for custom extra headers (e.g. OpenRouter `HTTP-Referer`).
- Token/usage logging per job for progress display.

### 7.2 Prompt templates

- `code-generate`: system (natural learner code, exact JSON schema, no prose), user: challenge type/description, user stories, tests (text + optional testString), starter files with delimiters.
- `code-repair`: same plus previous files, failed tests verbatim, console output, attempt number; instruct minimal fixes, keep working parts unchanged, full file contents.
- `lecture-solve`: question + options, return `{answerIndex, confidence}`; used as fallback/verifier only (page-data has `solution`).
- `quiz-solve`: question + shuffled options, return `{answerIndex}`; used when normalized text match fails; cross-check with key when found.
- `project-generate`: full app spec/user stories -> single-file or multi-file code.

Use JSON-only outputs with schema validation and one automatic retry if malformed.

## 8. Humanizer

- Timing profiles:
  - `off`: minimal waits (testing)
  - `fast`: 0.3–0.8s between actions
  - `normal` (default): 0.8–2.5s between actions; reading dwell 4–15s for lecture/review scaled by nodules; quiz pacing 1–3s between questions, 2–5s before Finish; coding generation allowed to take its natural AI time, then 1–3s before paste/check/submit.
  - `slow`: 2–5s actions, longer reading dwell.
- Jitter all delays (random within range), avoid identical intervals; scroll theory page gradually before answering; verify selected radio checked before moving on; optionally type small code diffs instead of full paste (human-like), while large files use paste.
- Keep browser active tab; use real pointer click where possible (not `.click()` on all buttons in same tick); small mouse moves are optional tooling (content script synthetic events are fine).

## 9. Popup / ad skipper (`popup-skipper.js`)

- Runs a `MutationObserver` + interval while solver active:
  - Donation ad: if `[role="dialog"] .donation-modal` exists:
    - While animation running (no buttons): optionally add a CSS class to hide/neutralize the overlay so it does not intercept clicks.
    - As soon as `button.close-button` appears (text "Ask me later"): click it; fallback button text `/Ask me later|Close/`.
    - Optionally pre-seed `sessionStorage['saved-session-completed-challenges']` before page scripts run via `chrome.scripting.executeScript` at `document_start`/content script early injection for v9 paths to suppress donation triggers. (Note: don't set `modalShownTimestamp` to now; recent timestamp keeps it open.)
  - Preview modal: if `[role="dialog"]` contains button `Start coding!` or text `Here's a preview of what you will build`: click `Start coding!` (or `Close ×`) before solving.
  - Quiz finish modal handled by quiz adapter; completion modal handled by adapters.
  - Mobile app modal (mobile UA): click dismiss/close button if present; or set `localStorage.mobileAppModalDismissedAt = Date.now()`.
- Pause skipper via settings if debugging.

## 10. Verification ("verify course")

Two levels:

**Per challenge (gating before submit):**

- Lecture/review: all radios checked per key; assignment checkboxes ticked; completion modal success icon present after submit.
- Quiz: verified radio `aria-checked`; modal confirms finish; score line parsed and >= 18/20 (log actual).
- Coding: all `.test-result` passed (and pass icon count == test count); `.hint-container` passes text; after `Submit and continue` URL moved or progress updated.
- Project URL: form valid + completion modal appeared; after submit, URL changed and (if signed in) id in `completedChallenges`.
- Signed-in audit: `GET https://api.freecodecamp.org/user/session-user` via background/service worker or page fetch with credentials; confirm id in `completedChallenges`; if missing after a few seconds, surface warning and offer retry (do not loop blindly).

**Course level ("Verify course" mode):**

- Fetch superblock page-data `/page-data/learn/<superblock>/page-data.json` (e.g. 1553 nodes for `responsive-web-design-v9`) and `allSuperBlockStructure` for ordered chapters/modules/blocks.
- Build ordered queue of challenges; mark completed by matching `id` against `user.completedChallenges` and/or local log.
- Auto-run mode: after solving one page, navigate to next unconsumed challenge in queue (prefer UI navigation; fallback `location.assign(slug)`), stop at end / before exam (`exam` blockLabel or `challengeType: 30`) if `stopAtExam`.
- Verify-only mode: audit completion list without solving; report missing challenges grouped by block/module with links; final summary export.
- Handle blocks with multiple steps: each workshop step is its own node; lab/project is one node.

## 11. Reliability and edge cases

- Wait for Gatsby hydration: poll for `h1`/editor/radiogroup/button with timeouts; retry reload once on stuck.
- Soft navigation detection (history patch + URL polling) to avoid acting on stale DOM.
- Single-flight job lock per challenge id; reset on URL change; persist last action to avoid double-submit if reload occurs mid-flow.
- Quiz entity normalization (double-decode) and answer ambiguity -> AI fallback; random variant handled by matching question text.
- Quiz fail -> exit/confirm -> reload for new variant.
- Monaco focus/paste quirks: focus textarea via JS; clipboard permission fallback chain; verify file contents after paste; multi-file tab switch selectors.
- Python terminal latency: longer test wait timeouts; include terminal output in repair prompt.
- Donation modal blocks pointer events during animation -> hide overlay or wait/close via `.close-button`; never click Become a Supporter.
- AI provider errors/rate limits: retry/backoff; surface in popup; pause job with resume.
- Avoid duplicate solving when autoRunCourse and modal navigation both change URL.

## 12. Implementation milestones

1. **Skeleton**: `manifest.json`, content script route detection + page-data fetch, background worker, popup settings (baseUrl/key/model/speed/toggles), storage, HUD status, AI connection test.
2. **Non-coding solvers**: lecture, review, quiz (with key matching + verification + modal/navigation), popup skipper (preview modal + donation).
3. **Coding solver**: Monaco editor bridge (single + multi-file, paste), test reader, AI code-generate + repair loop for workshops and labs across HTML/CSS/JS/Python.
4. **Projects + course runner**: inline project 14; URL project form support; superblock queue, skip completed, auto-run and verify-only course audit; server progress check.
5. **Humanizer polish**: timing profiles, scroll/dwell, natural typing option, logs/report, retry handling.
6. **Testing**: Playwright extension loading (persistent context), mocked `/user/session-user` + `/encoded/modern-challenge-completed` for signed-in flows, mock donation trigger to verify skip, real account smoke test on one module.

## 13. Open questions / decisions

1. AI API compatibility: assume OpenAI-compatible `/chat/completions`; should Anthropic-native messages be a second provider preset?
2. For quizzes/lectures, use deterministic page-data answer keys (guaranteed) with AI as verifier only, or force AI to answer from DOM (learning look) with key as safety net? Plan: AI-first display, key-gated submit.
3. URL-based legacy cert projects: integrate a hosting step (GitHub Pages/Netlify/CodePen) or leave hosted-URL input manual?
4. Humanize default pacing and whether coding should type-in chunks vs paste; paste is more reliable, typing looks more human.
5. Exam (type 30, external app) treated as stop/manual for now?
6. Whether to include "learning" choices at all or skip completed challenges by default in auto-run mode.
