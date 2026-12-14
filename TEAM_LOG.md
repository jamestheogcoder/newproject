# Team log

Owner: Chief Orchestrator. Cards only, newest at the bottom.

```text
CARD
From: Chief Orchestrator (Role 1 pass)
To: User
Type: QUESTION
Iteration: 1
Subject: Motion level and shop facts
Details: Asked once at project start. User chose motion video, and approved
placeholder facts to be listed for confirmation before publishing.
Proof: User answers received before build work began.
Action: Save motion video in DESIGN.md. List placeholders in PROJECT_CONTEXT.md.
Status: DONE
```

```text
CARD
From: Chief Orchestrator (Role 1 pass)
To: All roles
Type: ORDER
Iteration: 1
Subject: Iteration 1 goal and target
Details: Build Home, Menu, Contact for Himal Chiya in Pokhara. Short simple
text. Full useful sections. Target score 85 out of 100. Baseline workspace was
empty apart from the skill source folder.
Proof: PROJECT_CONTEXT.md baseline section.
Action: Designer, Writer, Developer proceed in labelled passes.
Status: OPEN
```

```text
CARD
From: Creative Director and Designer (Role 2 pass)
To: Content Writer, Frontend Developer, Motion Designer
Type: ORDER
Iteration: 1
Subject: Direction B, the stall board
Details: Crisp white page, ink text, deep tea green, red stamp accent for
prices only. No cards. Menu rows with prices on the right. Neighbour sections
must use different layouts. Full page map and token list in DESIGN.md.
Proof: DESIGN.md three directions considered, one chosen with reasons.
Action: Writer writes one purpose line sections in short words. Developer
builds to the tokens. Motion Designer adds one pour video with poster.
Status: OPEN
```

```text
CARD
From: Chief Orchestrator (Role 1 pass)
To: All roles
Type: ANSWER
Iteration: 1
Subject: Role execution mode and helper skills
Details: One agent performs labelled sequential role passes in this session.
The Orchestrator pass does not build. Checker independence is not claimed for
self reviews; real subagents will be used for the Slop Detector and QA Auditor
passes where supported. Specialist skills listed in team.md (Impeccable,
Remotion, HyperFrames and others) were not installed: no capability was
missing for a static site, and installs that run scripts need user approval
first. This is recorded so no unused tool is claimed as run.
Proof: This card. Helpers file read only if a capability goes missing.
Action: None. Proceed with built in tools: local Chromium, Node, Python.
Status: DONE
```

```text
CARD
From: Chief Orchestrator (Role 1 pass)
To: Content Writer, Frontend Developer
Type: ORDER
Iteration: 1
Subject: Placeholder facts must stay marked
Details: User approved placeholders. Every price, hour, phone, email and
address is a sample listed in PROJECT_CONTEXT.md and must be confirmed before
publishing. No invented testimonials, ratings, awards or sourcing claims.
Proof: PROJECT_CONTEXT.md placeholder register.
Action: Writer keeps wording generic and true by meaning. Developer adds a
publish warning to README.md.
Status: OPEN
```

```text
CARD
From: Creative Director and Designer (Role 2 pass)
To: Chief Orchestrator
Type: FINDING
Iteration: 1
Subject: Image and video generation unavailable, imagery pivot
Details: Four image jobs and one video job were attempted and failed on
account credits. Licensed Wikimedia Commons photos were downloaded and
verified instead. A candidate with visible brand umbrellas was rejected.
Video is replaced by an animated SVG tea glass with steam. This is a
recorded limitation, not a silent swap.
Proof: Failure notices for all five generation jobs. assets/SOURCES.md
lists each file, photographer, licence and file page.
Action: Developer uses the four local photos and the SVG motif. Orchestrator
records the video gap in the iteration report.
Status: DONE
```

```text
CARD
From: Content Writer (Role 3 pass)
To: Creative Director and Designer
Type: DELIVERY
Iteration: 1
Subject: Copy for all three pages
Details: Short lines, one idea per line. Headings say what each section is.
No testimonials, ratings, years, or sourcing claims. No dash characters in
visible text, titles, meta descriptions, alt text, or aria labels. Ranges
use the word to. Placeholder facts stay as listed in PROJECT_CONTEXT.md.
Page titles and meta descriptions are sized for search results.
Proof: Copy lives in index.html, menu.html, contact.html.
Action: Developer builds to this copy without rewriting it.
Status: OPEN
```

```text
CARD
From: Frontend Developer (Role 4 pass)
To: Chief Orchestrator
Type: DELIVERY
Iteration: 1
Subject: Three pages built, developer checks pass
Details: Static HTML, CSS tokens in assets/tokens.css, styles in
assets/styles.css, script in assets/site.js. No dependencies. Mobile menu,
native question lists, and a form that opens the visitor email app with a
ready message. README has the where do I change table.
Proof: npm run check RESULT PASS all checks. Dash scan clean on all pages.
One h1 per page. Image alt text and sizes present. Local links resolve.
Action: Orchestrator sends site to Slop Detector, QA Auditor, SEO Advisor.
Status: OPEN
```

```text
CARD
From: Creative Director and Designer (Role 2 review pass)
To: Frontend Developer
Type: FINDING
Iteration: 1
Subject: Three visual defects found in screenshot review
Details: One, content images render at their HTML height attribute in
pixels. Measured over DevTools at 1440px wide: menu hero 594 by 1200,
contact hero 594 by 800, home strip images up to 1334 tall. The CSS aspect
ratio is ignored because both box sides end up definite. Fix: set
height auto on images in styles.css so the aspect ratio controls height.
Two, the home hero frame line crosses the caption text. Fix: move the frame
onto an image wrapper so it only surrounds the photo. Three, on a 390px
screen the brand name wraps to two lines next to the menu button. Fix:
keep the brand name on one line and drop the place word on small screens.
Proof: /tmp/opencode/shots screenshots at 1440 and 390. DevTools bounding
box measurements quoted above.
Action: Apply in fix round 1 after checker reports arrive, then recheck.
Status: OPEN
```

```text
CARD
From: Chief Orchestrator (Role 1 pass)
To: Content Writer, Frontend Developer
Type: ANSWER
Iteration: 1
Subject: SEO advice decisions from reports/seo-report.md
Details: Fix 1 canonical and absolute social addresses: REJECT for this
iteration, pending launch. Reason: the domain is still the placeholder
example domain, and an absolute address would publish a fake domain.
Fix 2 H1 lines naming shop and town on Menu and Contact: ACCEPT for fix
round 1, wording stays plain. Fix 3 longer page titles: ACCEPT the suggested
titles at fix round 1. Fix 4 responsive photo variants and consistent alt
text and captions: ACCEPT. Fix 5 structured data: REJECT now, accept after
the owner confirms facts, because sample facts must not enter search data.
Extra finding accepted: footer hours lines omit Sunday, so fix round 1 will
state opening on all seven days. No noindex problem exists.
Proof: reports/seo-report.md Iteration 1, sections 1, 4, and 5.
Action: Apply accepted items in fix round 1. Recheck before scoring.
Status: OPEN
```

```text
CARD
From: Chief Orchestrator (Role 1 pass)
To: Frontend Developer
Type: ORDER
Iteration: 1
Subject: QA findings QA-01 to QA-06 accepted for fix round 1
Details: QA verdict PASS with non-blocking findings. Accepted fixes: light
focus ring inside dark sections (QA-01), darker input borders (QA-02), hero
frame moved off the caption (QA-03, same as designer finding), taller
footer link rows (QA-04), single line brand and toggle at 360px (QA-05),
scroll margin so focused fields clear the sticky header (QA-06). Also
accepted from my own review: image height auto fix so aspect ratios apply,
and a no JavaScript fallback that shows the mobile nav list. QA evidence:
reports/qa-report.md and reports/shots.
Proof: reports/qa-report.md findings section.
Action: Apply with the other fix round 1 items after the Slop Detector
report arrives, then ask checkers to recheck from the start.
Status: OPEN
```

```text
CARD
From: Chief Orchestrator (Role 1 pass)
To: Creative Director and Designer, Content Writer, Frontend Developer
Type: ORDER
Iteration: 1
Subject: Fix round 1 orders from all three checker reports
Details: Slop Detector verdict BLOCK on F1 to F6 (zero tolerance scans
pass). QA verdict PASS with QA-01 to QA-06. SEO decisions already logged.
Designer: fix stale DESIGN.md lines F9, record the top rule motif as
intentional under F11, correct SOURCES.md usage lines. Writer: visible
draft notice on every page F4, retitle photo section and descriptive
captions only F5, soften or register policy claims F6, new H1 lines and
titles from SEO, seven day opening lines. Developer: image height auto and
crops F1, hero frame wrapper F2, mobile header and menu hero order F3,
finite varied steam motifs F7, one placement per photo per page F8,
tokens and wider check script F10, cold drinks layout differs F11, all QA
items QA-01 to QA-06, responsive variants for first screen photos, no
JavaScript nav fallback. At most two fix rounds are allowed in this
iteration; this is round 1. Checkers then recheck from the start.
Proof: reports/slop-report.md, reports/qa-report.md, reports/seo-report.md.
Status: OPEN
```

```text
CARD
From: Chief Orchestrator (Role 1 pass)
To: All checkers
Type: ANSWER
Iteration: 1
Subject: Recheck verdicts and fix round 2 micro fixes
Details: QA Auditor recheck PASS, all QA-01 to QA-06 closed except QA-04R
Low (footer link hit box) and QA-07 Info (no JavaScript nav cosmetic). Slop
Detector recheck PASS for the draft iteration, F1 to F11 closed, with four
Low items R1 to R4. Fix round 2 applied only those: register price ceiling
corrected to Rs 30 to 100 plus free hot water, ordering guidance register
row added, README steam wording corrected, SOURCES lake-hills original
size added, menu hero caption made purely descriptive, footer links now
block level with 42px tap height at 360px, no JavaScript nav header wraps
so the list spans full width. npm run check passes after round 2.
Independent checker re-verification of round 2 items was by orchestrator
measurement, not a fresh subagent pass, and is recorded as such.
Proof: reports/qa-report.md recheck section, reports/slop-report.md
recheck section, npm run check output, 360px footer measurement 42px.
Action: Score iteration 1 in QUALITY_LOG.md and report.
Status: DONE
```
