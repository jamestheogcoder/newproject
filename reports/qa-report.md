# QA Report — Himal Chiya (Role 7, QA Auditor)

- **Site:** `index.html`, `menu.html`, `contact.html`; `assets/styles.css`, `assets/tokens.css`, `assets/site.js`
- **Verdict: PASS** (in QA scope; no `quality.md` critical gate failed in the checks run. Non-blocking findings below.)
- **Date basis:** tests run in this session against a locally served copy (see Environment). No code was changed by QA.

## Verdict rationale (critical gates, QA scope)

| Critical gate (`quality.md`) | QA result |
|---|---|
| Primary route / essential content does not load | Pass — all 3 pages HTTP 200, images decoded, titles/h1 present at all widths |
| Core journey / primary CTA broken | Pass — nav (all pages), mobile menu (all pages), details/summary, contact form all exercised (below) |
| Major mobile layout unusable | Pass — no horizontal overflow or clipped controls at 360/430; grids collapse; primary targets large |
| Severe accessibility blocker preventing core use | Pass — keyboard Tab reaches controls with `:focus-visible`; skip link works; form errors move focus. Two *non-severe* contrast items flagged (QA-01, QA-02) — focus ring on dark section is still visible in screenshots and does not prevent use |
| Essential form fake/nonfunctional | Pass — honestly opens visitor mail app via `mailto:` (captured, §Interactions). No false "sent" claim; status copy says email app must be used |
| Major runtime error | Pass — zero console errors/pageerrors in width sweep and interaction sessions (except the intentional `mailto:` abort in headless, which is the expected attempt signal) |
| Serious performance issue making experience unusable | Pass — 241,719 bytes estimated above-fold on Home; JS 3,959 bytes; LCP/CLS (localhost, unthrottled — indicative only) within targets (§Weight) |
| Strict contract / asset rights / build | **Not assessed by QA** — Role 6 / Orchestrator scope. Placeholder business facts are approved and registered in `PROJECT_CONTEXT.md` and were not flagged (per brief). No build step exists (static site). |

`BLOCK` requires a failed critical gate above; none failed. Findings QA-01…QA-06 are Medium/Low/Info and do not block.

## Test environment and methods actually used

- Served the site myself: `python3 -m http.server 8124` with workdir `/workspaces/newproject`; verified with `curl` (all local assets HTTP 200).
- Browser automation that worked: **Python Playwright** installed into `/tmp/opencode/qa-pylibs` (`pip install --target /tmp/opencode/qa-pylibs playwright`), run with `PYTHONPATH=/tmp/opencode/qa-pylibs` and `PLAYWRIGHT_BROWSERS_PATH=$HOME/.cache/ms-playwright`, driving the cached Chromium (`Google Chrome for Testing 160.0.8195.19`, chromium-1259, headless). System-wide Playwright was absent (`ModuleNotFoundError` before install) — not used.
- Test scripts and raw results kept as proof: `reports/shots/qa_test.py` → `qa-results.json`; `qa_test2.py` → `qa-results2.json`; `qa_test3.py` → `qa-results3.json`; `qa_test4.py` → `qa-results4.json`; `qa_test5.py` (menu on Menu/Contact pages, stdout in session log).
- Interactions were exercised with real clicks/keys (`click`, `keyboard.press("Tab"/"Escape"/"Enter")`, `fill`, `check`), not screenshots alone. A screenshot was taken *after* each exercised state.
- Honest method notes:
  - First LCP/CLS attempt (observer injected as an arrow-function string) returned `null` (script never executed). Re-run correctly (`qa_test3.py`) produced the numbers in §Weight. The `null` attempt is not used as evidence.
  - `mailto:` capture: (a) with a Playwright `mailto:**` route that aborted, and (b) without any route (`qa_test2.py`, group form). Both captured the full mailto URL via `requestfailed` (`net::ERR_ABORTED` — expected in headless with no mail handler). Page URL stayed on `contact.html`, as a mailto handoff should.
  - Chromium CLI `--screenshot/--dump-dom` fallback was **not needed** (Playwright worked) and was not used.
- Limits built into the environment: localhost, headless, unthrottled network/CPU. Timing numbers are indicative of relative weight, not field Core Web Vitals.

## Per-width results (all pages × 360, 430, 768, 1280, 1440)

JS check per load: `document.documentElement.scrollWidth` vs `clientWidth`, plus a scan of every element's bounding rect for `right > innerWidth+1 || left < -1`.

| Page | 360 | 430 | 768 | 1280 | 1440 |
|---|---|---|---|---|---|
| index (Home) | scroll 360 = client 360, 0 overflowing elements | 430 = 430, 0 | 768 = 768, 0 | 1280 = 1280, 0 | 1440 = 1440, 0 |
| menu | 360 = 360, 0 | 430 = 430, 0 | 768 = 768, 0 | 1280 = 1280, 0 | 1440 = 1440, 0 |
| contact | 360 = 360, 0 | 430 = 430, 0 | 768 = 768, 0 | 1280 = 1280, 0 | 1440 = 1440, 0 |

- Clipped-controls check at 360 (all `a, button, input, textarea, summary` visible rects): `index: []`, `menu: []`, `contact: []` (`qa-results2.json`).
- Mobile menu **open** at 360 (Home): `scrollWidth 360 = clientWidth 360`, nav rect `left 0, right 360, width 360` — no overflow introduced by the open panel.
- Screenshots (viewport, every width): `reports/shots/{index,menu,contact}-{360,430,768,1280,1440}.png`; full-page at 360 and 1280: `…-{360,1280}-full.png`. Visually inspected: Home 360/430/1280, Menu 768, Contact 360-full/1440 (see Findings for the two visual defects spotted).
- All internal local URLs returned 200 via `curl`: 3 pages, both CSS files, `site.js`, all 4 images, plus `robots.txt`/`sitemap.xml` (present, not QA-tested beyond existence).

## Interaction test results

### Mobile menu (360px, all three pages — `qa_test.py`, `qa_test5.py`)
- Initial: toggle visible, `aria-expanded="false"`, text `Open menu`, nav list hidden.
- Click: `aria-expanded="true"`, text `Close menu`, `site-header` gains `nav-open`, nav visible. Screenshot: `interaction-menu-open-360.png`.
- `Escape`: `aria-expanded="false"`, text `Open menu`, nav hidden, **focus returns to `.nav-toggle`**. ✔
- Keyboard: focusing toggle + `Enter` also opens (`aria-expanded="true"`). ✔
- Clicking a nav link while open navigates (Home → Menu; URL/title/h1 verified). ✔ (Same shared header/script markup on all pages; click+Escape verified separately on Menu and Contact too.)

### Navigation
- Desktop (1280): Menu → Contact and Contact → Home via primary nav; URLs, titles, h1 all correct for target page. Toggle correctly hidden on desktop (`is_visible = false`).
- Anchors: skip link (`#main`, see Keyboard), Menu `#hot-teas` (scrollY 2583 at 360), Contact `#message` (scrollY 4501 at 360) — all land on the right fragment.
- `aria-current="page"` present and correct on each page (Home/Menu/Contact respectively, `qa-results4.json`). Footer year set by JS to `2026`.

### Details / summary questions
- Home (4), Menu (4), Contact (4): first `<details>` clicked → `open = true`, answer visible (e.g. Home: "Yes. Ask for a takeaway cup at the counter."); second click closes (`open = false`). ✔

### Contact form (360px — `qa_test.py`, `qa_test2.py`)
- **Empty submit:** inline errors set — `field-name-error` "Please tell us your name.", `field-contact-error` "Please give a phone number or email where we can reply.", `field-message-error` "Please write a short message."; all three fields `aria-invalid="true"`; status "Some fields still need attention…"; **focus moved to `field-name`**. Screenshot: `interaction-form-empty-360.png`.
- **Partial (name only):** errors on contact+message only; focus moves to `field-contact` (first invalid). Typing in a field clears its error and resets `aria-invalid="false"`. ✔
- **Valid submit:** name error cleared; status set to "Your email app will open with the message ready to send. Press send there to deliver it. You can also call us at +977 61 460 000."; `mailto:` attempt captured in full: `mailto:hello@himalchiya.example?subject=Message%20from%20the%20website&body=This%20message%20is%20about%20a%20visit.%0AName%3A%20QA%20Tester%0AReply%20to%3A%20qa%40example.com%0A%0ATwo%20milk%20teas%20please.` (`net::ERR_ABORTED` in headless = attempt made, no mail app). ✔
- **Group checkbox:** subject becomes `Group order question`, body first line "This message is about a group order." ✔
- Screenshot: `interaction-form-valid-360.png`.

### Keyboard-only use and visible focus
- Tab sequence from page top (Home, 1280 and 360; Contact, 360 — `qa-results.json`): 1st stop is the skip link (appears at `top 12, left 16`, 197×50), then brand, nav (or Open menu button at 360), hero CTAs, … Contact Tab reaches `field-name → field-contact → field-message → field-group → Send message → first summary`. **Every** sampled stop: `matches(':focus-visible') = true`, outline `3px solid rgb(165, 47, 22)`. Screenshots: `interaction-tab-1280.png`, `interaction-tab-360b.png`.
- Skip link activation: `Enter` → URL `…/index.html#main`, page scrolls (scrollY 98). ✔
- Dark closing section reached by real Tabbing (Home, 16th Tab): "See the menu" button, `:focus-visible = true`. See QA-01 for its contrast. Screenshot: `interaction-dark-focus-keyboard.png`.

### Motion
- Normal: `.steam-path` computed style `animationName: steam-rise`, `duration 3s`, `iterationCount: infinite` (source `styles.css:704,711`; SVG present on all 3 pages' closing sections). ✔
- Reduced motion **emulated successfully** via Playwright `reduced_motion="reduce"`: `matchMedia('(prefers-reduced-motion: reduce)') = true`, steam `animationName: none`, `animationDuration: 0s`, `opacity: 0.9` (source rule `styles.css:1115-1134`). ✔ INP/lag was not instrumented (see Limitations); no jank was observed in headless runs, which is weak evidence only.

## Console and network findings

- Width sweep (15 page loads): **zero** console errors/warnings, **zero** pageerrors, **zero** failed requests, **zero** HTTP ≥400 responses.
- Interaction session (360px): `console_all_360session = []`. The only failed request in any session was the deliberate `mailto:` handoff above (×2 captures, both with complete, correctly-encoded subject/body).
- Google Fonts CSS loaded successfully in-browser (resource timing shows `fonts.googleapis.com/css2…` encoded 639 bytes, plus local CSS/JS/images all 200). Font *files* (`fonts.gstatic.com` woff2) did not appear as separate resource-timing entries at capture time, so the weight estimate below excludes their bytes (actual total slightly higher; headings/body render with the intended families in screenshots, with Georgia/system fallbacks declared in `tokens.css`).
- External links (Google Maps, Wikimedia Commons credits, `tel:`) were **not clicked/fetched** — href presence verified from DOM only.

## Headings, images, attributes

- Exactly **one `<h1>` per page** (Home: "Tea in Pokhara, made one cup at a time."; Menu: "The menu board"; Contact: "Visit, call, or write to us."). Heading sequences collected per page show no skipped levels (h1→h2→h3, returning correctly). Full lists in `qa-results.json`.
- Images: every `<img>` has descriptive `alt`; all decoded (`naturalWidth/Height > 0`: hero-tea 1000×1334, cup-top 900×1200, lake-mist 1200×800, lake-sunset 1200×800) and render in full-page screenshots. Hero images use `fetchpriority="high"`; below-fold images use `loading="lazy"`. (One duplicate lazy `lake-mist` instance on Home read `complete: false` at the instant of the DOM snapshot while already having `naturalWidth 1200`; it renders in `index-360-full.png` — a capture-timing artifact, not a broken image.)
- `<html lang="en">`, viewport meta, titles, and meta descriptions present on all pages (source inspection).

## Contrast (calculated from `assets/tokens.css`, WCAG relative luminance)

All **text** pairs pass AA for normal text (≥4.5:1):

| Pair | Ratio | AA normal | AA large |
|---|---|---|---|
| ink `#17211b` on page `#ffffff` (body/nav) | 16.54:1 | Pass | Pass |
| soft `#3f5046` on page (lede/secondary) | 8.58:1 | Pass | Pass |
| action `#14532d` on page (links) | 9.11:1 | Pass | Pass |
| white on action (primary button) | 9.11:1 | Pass | Pass |
| white on action-hover `#0d3d21` (button hover) | 12.31:1 | Pass | Pass |
| stamp `#a52f16` on page (price, errors, stamp label) | 6.96:1 | Pass | Pass |
| white on dark `#10241a` (closing section) | 16.29:1 | Pass | Pass |
| on-dark-soft `#cfe0d4` on dark (closing paragraph) | 11.84:1 | Pass | Pass |
| dark on white (`.btn-light` on dark section) | 16.29:1 | Pass | Pass |

Non-text pairs:
- Focus outline (stamp on page): **6.96:1 — Pass** (≥3:1).
- Focus outline on **dark**: stamp on dark = **2.34:1 — Fail** (<3:1) → QA-01.
- Input border `#8a9a8d` (styles.css, not a token) on page: **2.96:1 — marginal Fail** (<3:1 by 0.04) → QA-02.
- Decorative only, exempt from text/UI minima and not flagged as defects: rule lines `--color-line` (1.36:1), dotted leaders `#9fb0a2` (`aria-hidden="true"`), SVG tea fill `#b06a2c` (`aria-hidden="true"`).

## Page weight

File sizes (bytes, `wc -c`; local server sends identity encoding, so encoded ≈ file size):

| Asset | Bytes |
|---|---:|
| `index.html` | 15,856 |
| `menu.html` | 15,303 |
| `contact.html` | 13,136 |
| `assets/tokens.css` | 724 |
| `assets/styles.css` | 18,339 |
| `assets/site.js` | 3,959 |
| `assets/img/hero-tea.jpg` | 202,202 |
| `assets/img/cup-top.jpg` | 144,071 |
| `assets/img/lake-mist.jpg` | 96,388 |
| `assets/img/lake-sunset.jpg` | 58,336 |
| **All images (4 unique files)** | **500,997** |

Initial-load estimates (encoded bytes, incl. 639-byte Google Fonts CSS; excludes woff2 font files, see §Console):

| Page | Above-fold estimate | Notes |
|---|---:|---|
| Home | **241,719** | HTML + both CSS + JS + hero image (fetchpriority high). If all lazy Home images load: 482,178. Rule budgets: images <1 MB ✔, JS <200 KB ✔ (3,959 bytes) |
| Menu | 183,035 | + cup-top hero |
| Contact | 95,133 | + lake-sunset hero |

Localhost timing (unthrottled, indicative only): Home `load` event ≈188 ms (1280px sweep); PerformanceObserver LCP (hero IMG) 260 ms @1280 / 176 ms @360; CLS 0.00044 @1280 / 0.0289 @360 — all inside the Role 7 targets (LCP <2.5 s, CLS <0.1), but these are **not** field/lab-throttled Core Web Vitals. INP: not measured.

## Findings

No Critical or High findings. None of the following blocks a critical gate.

### QA-01 — Medium (accessibility, non-blocking): focus ring contrast on dark section
- **Where:** `:focus-visible` outline `--color-stamp #a52f16` on `--color-dark #10241a` backgrounds (`.close` `.btn-light`/`.btn-ghost`, all pages).
- **Proof:** calculated 2.34:1 (< 3:1 non-text minimum); computed style on keyboard focus `3px solid rgb(165,47,22)`, `:focus-visible = true` at Tab 16; ring is visible in `interaction-dark-focus-keyboard.png` (partly because it borders the white button) but relies on that adjacency.
- **Impact:** keyboard users can still see/locate focus; core use not prevented → not a "severe accessibility blocker". Suggested fix (builder/Orchestrator): a light focus colour (e.g. `#cfe0d4` or white double ring) inside `.close`.

### QA-02 — Low (accessibility): text-input border just under 3:1
- **Where:** `.field input/textarea` border `#8a9a8d` (`styles.css`, form).
- **Proof:** calculated 2.96:1 vs white (needs 3.00:1 for an essential UI component boundary). Visible in `interaction-form-empty-360.png`; labels, errors, and focus ring carry identification, so use is not blocked.

### QA-03 — Low (visual): hero decorative frame strikes through caption text
- **Where:** Home `.hero-media::after` offset border extends 14px below the image into the figcaption.
- **Proof:** `index-1280.png` / `index-430.png` — the frame's bottom/left rules cross the caption "A cup of masala tea, ready at the counter." (first letter struck). Text remains readable; no control is clipped. Suggested fix: keep the frame inside the image box or add caption clearance.

### QA-04 — Low (target size): small footer links at 360px
- **Where:** footer nav/contact/credit links measure 17–20px tall at 360px (`qa-results4.json`).
- **Proof:** JS measurement. Credit links sit inline in a sentence (inline-link exception plausibly applies); primary journey targets are large (mobile nav links 56px tall when open, toggle ≈73px, buttons well above 44px). Recommend builder confirm intent against WCAG 2.5.8; not a blocker.

### QA-05 — Info (cosmetic): header wraps at 360px
- Brand wraps to two lines ("Himal / Chiya") and the toggle wraps ("Open / menu", 112.8×72.7px). Everything fits — zero overflow, zero clipped controls — but the header is taller than at 430px. See `index-360.png`.

### QA-06 — Info (focus positioning): first form field can sit partly under the sticky header after error-focus
- **Proof:** `interaction-form-empty-360.png` — after empty-submit focus lands on `field-name` (confirmed via `document.activeElement.id`), the field's top/focus ring is partly covered by the sticky header in that scrolled position. Focus is correctly set per JS; a `scroll-margin-top` on fields would polish this. Low.

## Not run / limitations

- **Lighthouse, axe, and any automated a11y audit: not run.** Accessibility evidence here is manual (keyboard, computed focus styles, calculated contrast, heading/alt/aria inspection).
- **Real-device / real-network testing: not run.** Headless Chromium on localhost, unthrottled CPU/network. No throttled lab CWV, no INP measurement, no low-end Android or iOS Safari check, no 200% zoom/reflow test, no forced-colors/Windows High Contrast test.
- **Real mail-app delivery: not run** (headless has no mail handler). The `mailto:` URL construction, subject/body encoding, group-mode subject, and status copy were verified; actual delivery depends on the visitor's mail app. The `.example` address is an approved placeholder (`PROJECT_CONTEXT.md`) — flagged here only as a publishing reminder, not a QA defect.
- **External destinations not fetched:** Google Maps links, Wikimedia Commons credit links, and `tel:` links were href-checked only, never opened; Google Fonts *files* were not separately counted in resource timing (see §Console).
- **Strict contract (dashes, italics-by-eye, slop patterns), SEO, and content truth:** not run — Role 6 / Role 8 scope. QA-03/QA-05 are the only aesthetic observations made incidentally during QA.
- **Screen-reader testing: not run.** ARIA behaviour was verified programmatically (attributes, focus targets, live regions present in markup), not by listening to output.
- **Print stylesheet, dark-mode-by-OS, and JS-disabled behaviour: not tested.** (With JS disabled the mobile nav would be unreachable at ≤680px — `display:none` list with only a JS toggle — noted as an untested/known static-site trade-off, not exercised.)
- Steam smoothness/jank: only computed-style animation presence and reduced-motion emulation were verified; frame-rate smoothness on a real device was not measured.

## Evidence index

- Screenshots (15 viewport + 6 full-page + 7 interaction = 28): `reports/shots/*.png` (naming: `{page}-{width}.png`, `{page}-{width}-full.png`, `interaction-*.png`)
- Raw results: `reports/shots/qa-results.json`, `qa-results2.json`, `qa-results3.json`, `qa-results4.json`
- Scripts: `reports/shots/qa_test.py`, `qa_test2.py`, `qa_test3.py`, `qa_test4.py`, `qa_test5.py`

---

## Recheck after fix round 1

- **Verdict: PASS** (in QA scope; no `quality.md` critical gate failed in the checks run). Five of QA-01…QA-06 are closed; QA-04 is **partially closed** (residual Low, QA-04R below — same non-blocking severity reasoning as round 1). One new Info cosmetic item (QA-07, no-JS header layout). No regressions that break a critical gate were found.
- **Date basis:** this recheck session, against a locally served copy (Methods). Code was not changed by QA; the only writes are this section and `reports/shots2/`.

### Verdict rationale (critical gates, QA scope)

| Critical gate (`quality.md`) | Recheck result |
|---|---|
| Primary route / essential content does not load | Pass — 3 pages HTTP 200 at all widths, hero/below-fold images decode (incl. `lake-hills` after scroll), one h1 per page, draft notice present |
| Core journey / primary CTA broken | Pass — nav (desktop + mobile, all pages), details/summary, contact form (empty/partial/valid/group) all re-exercised §Interactions |
| Major mobile layout unusable | Pass — 0 horizontal overflow and 0 clipped controls at 360/430/768/1280/1440 on all pages; QA-05 header wrap fixed |
| Severe accessibility blocker preventing core use | Pass — QA-01 (dark-section focus) and QA-02 (input border) now pass their contrast minima; keyboard Tab, skip link, error-focus all verified. QA-04R footer-link hit height (20px `<a>` in 42.3px rows) is a Low residual, does not prevent use |
| Essential form fake/nonfunctional | Pass — unchanged honest behaviour: valid submit opens visitor mail app via `mailto:` (captured ×2), status copy says so; no false "sent" claim. `.example` address is an approved placeholder (`PROJECT_CONTEXT.md`) |
| Major runtime error | Pass — zero console errors/pageerrors/failed requests/HTTP ≥400 across the 15-load width sweep; only failed requests in the session were the two deliberate `mailto:` handoffs |
| Serious performance issue making experience unusable | Pass — above-fold estimates fell on all pages despite larger CSS (Home 241,719 → 136,738 encoded bytes est. at DPR 1, §Weight); JS unchanged at 3,959 bytes |
| Strict contract / asset rights / build | **Not assessed by QA** — Role 6 / Orchestrator scope, as in round 1 |

### Methods actually used

- Served the site myself: `python3 -m http.server 8125 --bind 127.0.0.1` (workdir `/workspaces/newproject`); verified HTTP 200 by `curl` for pages and the new `-640`/`-600` variants.
- Browser automation: round-1 Python Playwright libs reused at `/tmp/opencode/qa-pylibs` with `PLAYWRIGHT_BROWSERS_PATH=$HOME/.cache/ms-playwright`, headless Chromium. JS-disabled and reduced-motion and DPR-2 contexts were Playwright contexts (`java_script_enabled=False`, `reduced_motion="reduce"`, `device_scale_factor=2`). Chromium CLI fallback was not needed.
- Scripts/results (proof): `reports/shots2/qa_recheck.py` → `qa-recheck-results.json`; `qa_recheck2.py` → `qa-recheck-results2.json` (footer `<li>` vs `<a>` geometry, natural-size probe, hero-caption geometry, lazy image after scroll).
- Interactions used real clicks/keys (`click`, `keyboard.press(Tab/Escape/Enter)`, `fill`, `check`), screenshots taken after each exercised state. Contrast recalculated from tokens (WCAG relative luminance, same method as round 1).
- Honest method notes:
  - Hero `<img>` DOM `naturalWidth` in this Chromium build reports the decode-to-slot size (e.g. 360 at 360px, 540 at 1280px), **not** the file's intrinsic size. Intrinsic variant sizes were therefore proven two other ways: `file` on disk (hero-tea-640.jpg 640×854, cup-top-600.jpg 600×800, lake-sunset-640.jpg 640×427, full files 1000×1334 / 900×1200 / 1200×800) and an isolated `new Image()` probe in-page, which returned the true file sizes (640, 1000, 600, 900, 1200). `currentSrc` proves which variant the browser selected. The DOM `naturalWidth` anomaly is a browser decode behaviour, not a site defect.
  - `mailto:` captured via `requestfailed` (`net::ERR_ABORTED` in headless, no mail handler) — the attempt signal, as in round 1.
  - `lake-hills.jpg` (lazy, below fold) read `complete:false, naturalWidth:0` in the initial 360px DOM snapshot; after `scroll_into_view_if_needed` it decoded 1200×900 (`qa-lake-hills-loaded-360.png`). Capture-timing artifact, not a broken image.
  - Localhost, headless, unthrottled: timing/weight figures are encoded-byte estimates, not field Core Web Vitals (unchanged limitation from round 1).

### QA-01…QA-06 closure verification

| ID | Claim | Recheck evidence | Status |
|---|---|---|---|
| QA-01 light focus ring in `.close` | `.close :focus-visible { outline-color:#fff }` (`styles.css:83-86`) | Real Tab into dark section: Home 1280, 16th Tab, "See the menu" `.btn-light` → `:focus-visible=true`, outline `3px solid rgb(255,255,255)`, offset 4px (`interaction-dark-focus-after-fix-1280.png`); Menu 360, 10th Tab, "Visit the shop" → identical white outline (`interaction-dark-focus-menu360.png`). Contrast white on `--color-dark #10241a` = **16.29:1** (was stamp-on-dark 2.34:1). General focus outside `.close` unchanged stamp on white 6.96:1 | **Closed** |
| QA-02 darker input border | `--color-input-border:#6b7f6e` (`tokens.css:12`), used at `styles.css:920` | Computed on `#field-name`: `2px solid rgb(107,127,110)`. Contrast vs page white = **4.30:1** (pass ≥3:1; was #8a9a8d = 2.96:1). Visible in `interaction-form-empty-after-fix-360.png` | **Closed** |
| QA-03 hero frame around photo only | `<span class="hero-frame">` wraps only the `<img>` (`index.html:54`); `::after` on `.hero-frame` (`styles.css:309-320`); figcaption margin-top 28px | Geometry: frame `::after` extends 12px below the photo box at 1280 (inset `12px -12px -12px 12px`) and 10px at 360 (`10px -10px -10px 10px`); caption top is 28px below frame bottom at both widths → clearance 16px (1280) / 18px (360), no strike-through. Visually confirmed: `qa03-hero-caption-1280.png`, `qa03-hero-caption-360.png` — caption "A glass of masala tea on a wooden table." sits fully below the frame rule | **Closed** |
| QA-04 taller footer link rows | `.site-footer li { padding-block: var(--space-2) }` (`styles.css:995-997`) | At 360 (all 3 pages): `<li>` rows now **42.3px** tall (8+8px padding), link pitch 42.3px — rows are taller. **But** the `<a>` itself is `display:inline` and still measures **20px** tall (widths 45–213px); credit links in `.footer-credits` remain 17px (39.8px when they wrap). Padding is on the `<li>`, so the anchor hit-box did not grow | **Partially closed** → residual QA-04R (Low) |
| QA-05 single-line brand + toggle at 360px | `.brand-place{display:none}` ≤680px (`styles.css:1156-1158`); brand/toggle already `white-space:nowrap` | At 360, Home: brand-place `display:none` (0×0); brand-name Range rects = **1 line**, brand 128×32px; toggle Range rects = **1 line**, 128×46px; header height 71px (round 1: toggle alone was 112.8×72.7px wrapped). At 1280 brand-place visible again ("Pokhara", 61×24px). See `index-360.png` | **Closed** |
| QA-06 `scroll-margin-top` clears sticky header | `main [id]{ scroll-margin-top: calc(var(--offset-sticky) + 8px) }` (`styles.css:89-91`) | Computed `scrollMarginTop: 120px` on sampled `main [id]` incl. `#field-name`, `#message`, sections/headings. Behaviour: empty-submit focus lands on `#field-name` with field top at 154px vs sticky-header bottom 71px → **83px clear**, label and full focus ring visible (`interaction-form-empty-after-fix-360.png`; round 1 screenshot showed the ring partly covered) | **Closed** |

Other fix-round-1 claims verified:

- **`img{height:auto}` so 4:3 crops apply** (`styles.css:37`): global rule present; rendered aspect ratio at 360 is exactly 1.333 (328×246) for hero, photo-strip, page-hero and find images in the width-sweep data — crops apply. (`.hero-media img` intentionally overrides with `height:100%` + `aspect-ratio`, rendering 4:5 at desktop / 4:3 ≤900px; Chromium reports the used pixel height for `height:auto`/replaced elements, so source rule + rendered ratio are the evidence.)
- **No-JS noscript fallback**: with JS disabled at 360, `#site-nav-list` computed `display:flex; position:static`, all 3 links visible (~45px tall), toggle `display:none`, no overflow (360=360) — `noscript-nav-360.png`; Menu page also `display:flex`. Previously (round 1 limitations) the mobile nav was unreachable without JS. Cosmetic caveat → QA-07.
- **Responsive srcset variants**: hero images only. At 360px/DPR 1, `currentSrc` selects the small variant on all 3 pages (Home `hero-tea-640.jpg`, Menu `cup-top-600.jpg`, Contact `lake-sunset-640.jpg`; rendered 328px wide). At 1280 (slot 540–580px) the same variants are selected; at 768 (slot 100vw) and at 360/DPR 2 the full-size file is correctly selected. Declared `w` descriptors match true file widths (`file` + `Image()` probe). Below-fold images still have **no** `srcset` (full-size lazy files) — see §Weight note.
- **Draft notice on each page**: exactly one `.draft-note` per page at every width ("Draft notice. Sample address, phone, email, hours and prices will be replaced with confirmed shop facts before publishing."), in the footer.
- **Finite steam animation**: normal computed style `animationName:steam-rise; duration:2.6s; iterationCount:3; fillMode:both`. With `prefers-reduced-motion: reduce` emulated: `matchMedia=true`, `animationName:none`, `duration:0s`, opacity 0.9 (`reduced-motion-close-1280.png`).

### Per-width results (all pages × 360, 430, 768, 1280, 1440)

Same JS check as round 1 per load (`scrollWidth` vs `clientWidth` + full-element overflow scan + clipped interactive-controls scan):

| Page | 360 | 430 | 768 | 1280 | 1440 |
|---|---|---|---|---|---|
| index (Home) | 360=360, 0 overflow, 0 clipped | 430=430, 0, 0 | 768=768, 0, 0 | 1280=1280, 0, 0 | 1440=1440, 0, 0 |
| menu | 360=360, 0, 0 | 430=430, 0, 0 | 768=768, 0, 0 | 1280=1280, 0, 0 | 1440=1440, 0, 0 |
| contact | 360=360, 0, 0 | 430=430, 0, 0 | 768=768, 0, 0 | 1280=1280, 0, 0 | 1440=1440, 0, 0 |

Screenshots: `reports/shots2/{index,menu,contact}-{360,430,768,1280,1440}.png` + `-360/-1280-full.png` variants. Visually inspected: Home 360/1280 + hero crops, Menu 360, Contact 360-full, no-JS 360, dark-focus and form states.

### Interaction test results

- **Mobile menu (360px, all 3 pages):** initial `aria-expanded=false`/hidden → click opens (`true`, `nav-open`, nav 360px wide, no overflow; `interaction-menu-open-360.png`) → `Escape` closes and **focus returns to `.nav-toggle`** → `Enter` on toggle re-opens → nav-link click while open navigates to the correct page/title on every page. No change from round 1 (no regression).
- **Desktop nav / anchors / aria-current:** `aria-current="page"` correct on each page at every width. Skip link: 1st Tab at 360 shows it at top 12/left 16, 197×50, `:focus-visible=true` (`interaction-skip-360.png`); `Enter` → `…/index.html#main`, scrollY 71.
- **Details/summary:** 4 per page; first two on each page toggle open (answer visible) → closed on second click. ✔
- **Contact form (360px):**
  - *Empty submit:* all 3 inline errors + `aria-invalid=true` + status text; focus → `#field-name`, now fully clear of the header (QA-06 evidence above).
  - *Partial (name only):* typing clears name error/`aria-invalid=false`; submit leaves contact+message errors, focus → `#field-contact`. ✔
  - *Valid submit:* status "Your email app will open with the message ready to send…"; URL stays on `contact.html`; captured `mailto:hello@himalchiya.example?subject=Message%20from%20the%20website&body=…Name%3A%20QA%20Tester…Two%20milk%20teas%20please.` (`interaction-form-valid-after-fix-360.png`).
  - *Group checkbox:* second capture `subject=Group%20order%20question`, body "This message is about a group order." ✔
- **Keyboard Tab (1280, Home):** 16 stops sampled until the dark-section button — every stop `:focus-visible=true`, outline `3px solid rgb(165,47,22)` offset 3px, except inside `.close` where it is white/4px (QA-01). Sequence: skip link → brand → nav links → hero CTAs → section CTAs → summaries → `.close` button, matching round 1.
- **Headings/images:** exactly one `<h1>` per page at every width; heading sequences descend h1→h2→h3 with no skips on all pages (h1 texts changed in fix round 1 — Menu "Tea menu at Himal Chiya in Pokhara", Contact "Visit Himal Chiya in Pokhara" — still single and ordered). Every `<img>` has descriptive `alt`; heroes `fetchpriority=high`/srcset (above), below-fold `loading=lazy`; all decode (hero `currentSrc` + file/probe sizes; below-fold `naturalWidth>0` at snapshot except lazy `lake-hills`, decoded 1200×900 after scroll).

### Console and network findings

- Width sweep (15 loads): **zero** console errors/warnings, **zero** pageerrors, **zero** failed requests, **zero** HTTP ≥400.
- Interaction sessions: the only failed requests were the two deliberate `mailto:` handoffs (complete, correctly encoded URLs above).
- Google Fonts CSS loaded (639 encoded bytes in resource timing); woff2 font files again did not appear as separate resource-timing entries, so weight estimates exclude them (same caveat as round 1). No new third-party requests were introduced by the fixes.

### Contrast (changed tokens, recalculated)

| Pair | Ratio | Threshold | Result |
|---|---|---|---|
| QA-01: white `#ffffff` focus outline on dark `#10241a` | **16.29:1** | ≥3:1 non-text | Pass (was 2.34:1) |
| QA-02: input border `#6b7f6e` on page `#ffffff` | **4.30:1** | ≥3:1 UI component | Pass (was 2.96:1) |
| General focus stamp `#a52f16` on white (unchanged) | 6.96:1 | ≥3:1 | Pass |
| Retained text pairs (ink 16.54, soft 8.58, action 9.11, white-on-dark 16.29, on-dark-soft 11.84) | as round 1 | ≥4.5:1 | Pass |

### Page weight (with new variants, DPR 1)

File sizes: `index.html` 16,723 · `menu.html` 15,914 · `contact.html` 14,265 · `tokens.css` 883 · `styles.css` 19,724 (round 1: 18,339) · `site.js` 3,959 (unchanged). Images on disk (8 files) total 807,913 bytes vs 500,997 in round 1 — but that includes all variants plus lazy below-fold files; **served above-fold weight fell**:

| Page | Above-fold estimate (HTML+CSS+JS+fonts CSS+hero, encoded) | Round 1 | Hero variant served at 360/1280 DPR 1 |
|---|---:|---:|---|
| Home | **136,738** | 241,719 | `hero-tea-640.jpg` 94,810 (was 202,202 full) |
| Menu | **106,186** | 183,035 | `cup-top-600.jpg` 65,067 (was 144,071 full) |
| Contact | **59,600** | 95,133 | `lake-sunset-640.jpg` 20,130 (was 58,336 full) |

Notes: (a) estimates exclude woff2 font files (see §Console), so true totals are slightly higher, as in round 1. (b) At DPR 2 / 768px-wide slots the browser correctly selects the full-size hero, so above-fold weight rises back toward round-1 figures for those contexts — expected srcset behaviour, not a regression. (c) Below-fold Home images (`cup-top.jpg` 144,071, `lake-sunset.jpg` 58,336, `lake-mist.jpg` 96,388, `lake-hills.jpg` 126,909) have no small variants and are fetched lazily when approached (resource timing at capture: Home total transfer 421,210 incl. below-fold files fetched during the session). An Info-level opportunity, not a gate failure: small variants for below-fold images would cut scroll-in weight. (d) Budgets: JS 3,959 bytes ≪ 200 KB; above-fold images ≪ 1 MB on every page.

### Findings (recheck)

No Critical or High findings. QA-01, QA-02, QA-03, QA-05, QA-06 **closed**. Residual/new:

#### QA-04R — Low (accessibility, residual of QA-04): footer `<a>` hit height still 20px
- **Where:** footer nav/contact links, all pages, 360px (and other widths — inline anchors).
- **Proof:** `<li>` rows are now 42.3px with 8px/8px padding, but the `<a>` elements are `display:inline` and measure 20px tall × 45–213px wide (`qa-recheck-results2.json`, `footer_geometry_360`); `.footer-credits` links 17px (inline-in-sentence, exception plausibly applies). Row pitch improved mis-tap safety vs round 1, but the anchor box itself remains below a 24px target-height reading of WCAG 2.5.8.
- **Impact:** unchanged from round 1's assessment — secondary footer links, primary journey targets (nav, toggle, buttons, summaries) are all large, core use not prevented → Low, non-blocking. Closing it fully needs padding/display on the `<a>` itself (builder decision).

#### QA-07 — Info (cosmetic, new): no-JS mobile header layout is awkward but functional
- **Where:** ≤680px with JavaScript disabled, all pages (noscript style in `<head>`).
- **Proof:** `noscript-nav-360.png` — links are reachable and visible (~45px tall, toggle hidden, no overflow), but the nav renders as a narrow 129px right-hand column inside a stretched header (≈210px tall) with the brand vertically centred opposite it, and the nav's bottom border appears as a short segment under the column.
- **Impact:** strictly better than round 1 (nav was unreachable without JS); purely cosmetic. No action required for the gate; polish only if desired.

### Not run / limitations

- **Lighthouse, axe, automated a11y audit: not run** (as round 1). Accessibility evidence is manual: keyboard, computed focus styles, calculated contrast, ARIA/heading/alt inspection.
- **Real devices/networks: not run.** Headless Chromium on localhost, unthrottled. No throttled lab CWV, no INP, no low-end Android/iOS Safari, no 200% zoom/reflow, no forced-colors mode. LCP/CLS instrumentation from round 1 was not re-run; weight evidence is encoded-byte estimates (§Weight).
- **Real mail-app delivery: not run** (headless). `mailto:` construction/encoding/group subject/status copy verified; delivery depends on the visitor's mail app. `.example` address is an approved placeholder.
- **External destinations not fetched:** Maps/Wikimedia/`tel:` href-checked only; woff2 font files not separately counted.
- **No-JS form behaviour: not exercised** beyond nav visibility (form validation/submit requires JS by design; with JS off the form is inert — the noscript fallback covers navigation only). No-JS checked at 360 on Home (screenshot) and Menu (computed display); Contact no-JS not separately rendered.
- **Screen-reader testing: not run** (programmatic ARIA/focus checks only). **Print stylesheet / OS dark-mode: not tested.**
- **Finite-motion perception:** iteration count/duration and reduced-motion computed styles verified; whether 3 plays "feels right" on a real device was not assessed.
- Strict contract / SEO / content truth: not run — Role 6 / Role 8 scope, as in round 1.

### Evidence index (recheck)

- Screenshots: `reports/shots2/*.png` (34 files: 15 viewport + 6 full-page width shots, `interaction-menu-open-360.png`, `interaction-skip-360.png`, `interaction-dark-focus-after-fix-1280.png`, `interaction-dark-focus-menu360.png`, `interaction-form-empty/valid-after-fix-360.png`, `qa03-hero-caption-360.png`, `qa03-hero-caption-1280.png`, `qa03-hero-360.png`, `qa03-hero-1280.png`, `noscript-nav-360.png`, `reduced-motion-close-1280.png`, `qa-lake-hills-loaded-360.png`)
- Raw results: `reports/shots2/qa-recheck-results.json`, `reports/shots2/qa-recheck-results2.json`
- Scripts: `reports/shots2/qa_recheck.py`, `reports/shots2/qa_recheck2.py`

