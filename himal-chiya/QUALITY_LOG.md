# Quality log

## Iteration 1 — 14 Dec 2026

Overall score: 81/100
Target: 85/100 (user set)
Status: NOT YET (below target; all draft critical gates pass, publishing
blocked pending owner-confirmed facts)
Unsuccessful improvement rounds: 1 iteration, 2 fix rounds used out of the
2 allowed inside the iteration. The skill limit of six unsuccessful rounds
is not reached. Further gains toward 85 need assets only the owner can
supply: a real pouring video or credits to generate one, real shop photos,
and confirmed facts and domain.

Category scores:

- Visual design and art direction: 8.2/10 (30%)
- Originality and creative execution: 7.9/10 (20%)
- Imagery and visual storytelling: 7.8/10 (15%)
- Interaction, motion, and usability: 7.8/10 (15%)
- Code quality and technical execution: 8.3/10 (20%)

### 20-criterion scorecard

1. Visual hierarchy: 8.5/10 — Named H1s, price right aligned stamp red,
   facts rule row; screenshots at 1440 and 390.
2. Typography: 8/10 — Fraunces display with Public Sans body, no italics
   anywhere, responsive sizes. Pairing is fashionable, noted by checker.
3. Composition and layout: 8/10 — Neighbour sections rotate; cold drinks
   de-leadered in fix round 1. One uniform white section rhythm remains.
4. Color and surfaces: 8.5/10 — Plain white page, deep green close, red
   only for stamps and prices. Contrast calculated AA pass by QA.
5. Design-system consistency: 8/10 — tokens.css drives type, space, colour;
   repeated values tokenised in fix round 1.
6. Detail and finish: 8/10 — Crops, hero frame, footer tap height fixed and
   measured. Round 2 caption fix verified by source check only.
7. Responsive art direction: 8.5/10 — Measured at 360, 430, 768, 1280, 1440:
   zero overflow, 4:3 crops, menu H1 above fold on mobile.
8. Concept strength: 8/10 — The stall board: menu rows as a board with
   dotted leaders and red prices.
9. Distinctiveness: 7.5/10 — Hero shape is familiar; board lists, stamp
   labels and Pokhara specifics pull it back from generic (checker Q1).
10. Creative range: 8/10 — Offset photo frame, stamp labels, glossary rows,
    day table, three varied steam motifs.
11. Coherence: 8/10 — One board system across pages; documented motif.
12. Asset quality and relevance: 7.5/10 — Five licensed Commons photos,
    credits verified live by checker. Illustrative only, not shop photos.
13. Art direction and composition: 8/10 — Correct 4:3 and 4:5 boxes, lower
    object position on cup photos, responsive variants.
14. Image-text integration: 8/10 — Descriptive captions, frame around photo
    only, footer states pictures do not show the shop.
15. Interaction quality: 8.5/10 — QA exercised menu toggle, form, details,
    keyboard; all pass with visible focus.
16. Motion craft: 6.5/10 — Steam rises three times then rests, reduced
    motion verified. The requested pouring video could not be generated
    (account credits), so motion stays modest. Main score limiter.
17. User experience: 8.5/10 — Clear next steps, honest form wording, skip
    link, no-JavaScript nav fallback.
18. Architecture and readability: 8/10 — Static HTML/CSS/JS, tokens, README
    where-to-change table. Header and footer markup repeats per page.
19. Reliability and correctness: 8.5/10 — npm run check and build pass;
    QA sweep found zero console or network errors in 15 loads per round.
20. Performance, accessibility, maintainability: 8.5/10 — Home first load
    about 137KB after variants, dependency free, AA contrast. No field
    Core Web Vitals or screen reader test run.

Overall = 10 × (0.30×8.21 + 0.20×7.88 + 0.15×7.83 + 0.15×7.83 + 0.20×8.33)
= 80.6, reported as 81/100.

### Critical gates

- Strict contract: PASS. Zero italic renderings, zero dashes in visible
  text, titles, meta, alt, aria or JS sentences, plain white page.
- Asset rights: PASS for draft. Five photos credited with licences in
  footers and assets/SOURCES.md, verified live by the Slop Detector.
- Build: PASS. npm run check and npm run build both RESULT PASS.
- Primary routes load: PASS at all tested widths (QA recheck).
- Core journey and CTA: PASS (menu toggle, form mailto handoff, details).
- Mobile layout usable: PASS, zero overflow at 360 to 1440.
- Accessibility blocker: none found. Focus visible, AA text contrast.
- Runtime errors: none in QA sweeps.
- Form fake or nonfunctional: PASS, honest mail app handoff stated on page.
- Fabricated significant content: PASS for draft because placeholder facts
  carry a visible draft notice on every page and a register in
  PROJECT_CONTEXT.md. Publishing remains blocked until facts are confirmed.
- Performance unusable: no serious issue found locally. Field data not run.

### AI-generic pattern audit

- Patterns detected: familiar split hero, one looping steam icon, repeated
  photo placements, uniform white section rhythm, claims without register.
- Removed or retained with reasons: steam looping replaced by finite varied
  motifs; photo repeats replaced with a fifth photo and one placement per
  page; photo framing retitled to what pictures show; unregistered claims
  softened or registered. Split hero retained because the stall board lists
  and stamp labels carry the identity. Steps top rule retained as one
  documented board motif in DESIGN.md.
- Remaining concerns: motion is a substitute for the requested video;
  photos are illustrative scenery, not the shop; titles and meta are good
  but canonical, absolute social tags and structured data wait for the real
  domain and facts (SEO decisions logged in TEAM_LOG.md).

### Changes in this iteration

- Built index.html, menu.html, contact.html with assets/tokens.css,
  assets/styles.css, assets/site.js — dependency free static site.
- Fix round 1 — F1 to F11, QA-01 to QA-06, accepted SEO items: image
  height auto crops, hero frame wrapper, mobile header and menu order,
  draft notice, photo retitle and captions, register rows, finite varied
  steam, fifth photo, tokenised values, wider check script, cold drinks
  rows, focus ring on dark, darker input borders, scroll margin, titles
  51/50/53 chars, named H1s, srcset variants, seven day opening lines.
- Fix round 2 — R1 to R4 lows plus QA-04R and QA-07: register ceiling
  Rs 30 to 100, guidance row, README wording, SOURCES original size,
  descriptive menu caption, 42px footer tap height, wrapping no-JavaScript
  header.

### Verification

- Build: npm run build RESULT PASS.
- Lint/type-check: not applicable, no linter configured. Source check
  script covers contract points listed in scripts/check.mjs.
- Tests: npm run check RESULT PASS after every round.
- Browser/routes: QA Auditor served site and exercised all routes and
  interactions at 360, 430, 768, 1280, 1440 in both rounds.
- Mobile: measured overflow, crops, brand line, H1 position by
  orchestrator; screenshots retained in reports/shots and reports/shots2.
- Accessibility: keyboard journey, focus visibility, contrast calculation,
  heading order by QA. No screen reader pass, no axe or Lighthouse run.
- Performance: local weight measured (Home first load about 137KB).
  No field Core Web Vitals, no throttled network test.
- Not tested / limitations: real mail delivery, Maps destination fetch,
  font licence text fetch, generation receipts, field metrics, real
  devices. Round 2 micro fixes verified by orchestrator source check and
  one rendered measurement, not by a fresh independent checker pass.

### Regression check

- Existing behavior preserved: nav, form, details, anchors re-verified by
  QA recheck after fix round 1 with no critical regressions.
- New defects found: QA-04R and QA-07 cosmetics, fixed in round 2.
  Slop R1 to R4 document lows, fixed in round 2.

### Top remaining priorities

1. Owner confirms real address, phone, email, hours, menu and prices;
   remove draft notice and .example targets.
2. Real domain, then canonical, og:url, og:image and LocalBusiness
   structured data with confirmed facts only.
3. Real pouring video clip and real shop photos replace SVG motifs and
   illustrative pictures. These two items are the path from 81 to 85+.

Previous score: none (iteration 1 baseline had no site)
Change: new site scored 81/100
Reason for change: first scored build; fix rounds closed all High and
Medium checker findings, leaving video and real asset gaps as blockers.
