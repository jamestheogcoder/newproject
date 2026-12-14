# Himal Chiya: AI Slop Detector report (Role 6)

Verdict: BLOCK

Role: AI Slop Detector (Role 6, independent checker, no site files edited).
Date of checks: 14 Dec 2026 (system and file dates in workspace).
Site scope: index.html, menu.html, contact.html, assets/tokens.css,
assets/styles.css, assets/site.js, assets/img/*.jpg, plus DESIGN.md,
PROJECT_CONTEXT.md, TEAM_LOG.md, README.md, assets/SOURCES.md,
package.json, scripts/check.mjs, robots.txt, sitemap.xml.

Screenshot and DOM proof retained outside the repo at
/tmp/opencode/slop-check/ (index-1280.png, menu-1280.png,
contact-1280.png, index-390.png, menu-390.png, contact-390.png,
index-full1280.png, menu-full1280.png, contact-full1280.png and
index.audit.json / menu.audit.json / contact.audit.json). Key
measurements are copied into this report so the proof survives
without those temporary files.

## Method (independent, not just npm run check)

1. Source scans with Python and grep on all three pages, CSS and JS:
   tags em, i, cite, address, dfn, var; font style italic and oblique;
   dash characters U+002D and U+2010 to U+2015 and U+2212 in visible
   text and in alt, aria-label, placeholder, title, page title and
   meta description; background declarations; buzzword and invented
   praise scans; price, hour and phone counts; repeated phrases.
2. npm run check and npm run build run independently. Both printed
   RESULT PASS all checks. That script pass is recorded as proof for
   its own scope only. Its blind spots are finding F10.
3. Rendered checks with cached Chromium
   ~/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome,
   headless, served locally. Screenshots at 1280 by 1000 and
   390 by 844, and full page captures at 1280 wide. Computed style
   audit (dash walker from team.md, font style on every element and
   on generated content, computed backgrounds on body and every
   section, bordered and rounded element counts, image natural and
   client sizes) run in the browser on an injected copy in /tmp.
   The original site files were not modified for this audit.
4. Live licence fetch: the four Wikimedia Commons file pages named
   in assets/SOURCES.md were fetched and matched for photographer
   name and licence (details in Pass C below).
5. npm start tested: served menu.html with HTTP 200 on port 8000,
   then stopped.

## Verdict

Overall verdict: BLOCK.

Zero tolerance scan sub verdict: PASS. No rendered italics, no dash
characters in visible text or in the checked attributes and metadata
(subject to technical filename exceptions listed in Pass A), no
prohibited light tinted page or section backgrounds, no missing
image or font source notes, and no packages at all.

The overall BLOCK rests on two non scan grounds, each evidenced
below: (1) a high severity rendered image defect on all three pages
that breaks the intended photo crops and mobile first screens
(F1, with F2 and F3), and (2) visitor facing truth marking gaps:
placeholder shop facts and illustrative photos are properly
registered in project documents but are not marked as such on the
pages a visitor sees, and several policy claims have no register
entry at all (F4, F5, F6). This iteration should not pass or
publish until fix round 1 closes F1 to F6 and this role rechecks.

Pass summary:

| Pass | Result | Short proof |
|---|---|---|
| A scan | PASS on zero tolerance items, findings F1 and F10 | Computed audit: italic elements 0 on all pages; dashFound empty on all pages; body background rgb(255, 255, 255) on all pages |
| B design review | FAIL, findings F1, F2, F3, F7, F8, F11 | Screenshots and client size measurements; neighbour layout analysis in F11 |
| C truth | FAIL for visitor facing marking, findings F4, F5, F6, F9 | Register in PROJECT_CONTEXT.md lines 19 to 39 and README.md lines 9 to 24 exists; no equivalent marking on the pages; extra claims at menu.html line 64 and elsewhere have no register row |

## Pass A: scan evidence (the parts that pass, with counts)

Italics and oblique: PASS, zero.
Source grep found no italic or oblique declarations in
assets/styles.css or assets/tokens.css (only the reset at styles.css
lines 10 to 18, font-style: normal on em, i, cite, address, dfn,
var). Source grep found zero occurrences of those six tags in any
page. Computed audit on all elements, plus ::before and ::after,
found fontStyle normal everywhere and zero italic elements on all
three pages. Google Fonts requests use wght axes only (for example
Fraunces wght 600;700 in index.html line 15), no italic axis.

Dashes: PASS for visible copy, zero, with technical exceptions only.
Rendered DOM walker (team.md script pattern, dash class hyphen plus
U+2010 to U+2015 and U+2212) returned an empty list on index, menu
and contact, including alt, aria-label, placeholder, title
attributes, page title, meta description and og description.
Source stripped visible text also had zero dash hits on all pages.
CSS generated content is only "" and "+" and "×" (styles.css lines
567, 657, 664, 794). JS inserted strings in assets/site.js lines
23, 30, 38, 74 to 83 and 111 to 112 contain no dash characters.
Candidate matches that are contract exceptions, not visible copy:
meta viewport content width=device-width (technical identifier, all
pages line 5), and og:image paths assets/img/hero-tea.jpg,
cup-top.jpg and lake-sunset.jpg (filenames, preserved by the
contract; the same filenames are listed in assets/SOURCES.md).
No title attributes exist in the HTML. Ranges on the pages use the
word to, for example index.html lines 66, 277 and 370.

Prohibited backgrounds: PASS, zero.
Declared tokens (assets/tokens.css lines 3 to 11): page #ffffff,
dark #10241a, ink #17211b, soft text #3f5046, action #14532d, stamp
#a52f16, line #d9ded9. Computed backgrounds: body rgb(255, 255, 255)
on all pages, header rgb(255, 255, 255), every content section
transparent over white, closing section rgb(16, 36, 26), footer
transparent. No cream, beige, ivory, warm off white, pale blue or
blue gray background was found by declaration, computed style or
eye in screenshots. Pure white has no warm or blue tint. The
hairline colour #d9ded9 is used for borders only; no background
declaration uses it. The pale green #cfe0d4 is text colour on the
dark closing section, not a background.

Boxes and cards: PASS with minor decoration noted in F2 and F11.
Computed audit counted bordered elements only because rules count:
index 49, menu 64, contact 44. Almost all are one sided 1px rules
on rows (board, rowline, hours, guide, questions). Rounded bordered
containers are controls only: buttons, the mobile nav toggle, and
the three form fields on contact, all at 6px radius
(assets/tokens.css line 26). No card grid, no nested card in card,
and no bordered panel around paragraphs was found in screenshots
or DOM. The only bordered decorations are the rotated stamp label
(styles.css lines 270 to 282, one per page hero) and the offset
hero photo frame (styles.css lines 289 to 295, defect F2).

Fake content (narrow scan): PASS for testimonials, ratings,
awards, years in business, fake statistics and logos. Keyword scan
found none in visible copy; there are no logo image files and the
brand is text. Placeholder shop facts are a separate marking
question and are findings F4 and F6, not this narrow scan.

Packages: PASS, zero dependencies.
package.json (11 lines) has no dependencies and no
devDependencies keys. There is no node_modules directory and no
lockfile in the workspace. Scripts are only python3 http server
and node scripts/check.mjs (package.json lines 6 to 10). No
registry package, publisher or typo risk exists to check. Google
Fonts is an external stylesheet, not a package; its source note is
in assets/SOURCES.md lines 45 to 48.

Images and fonts source notes: PASS on presence, findings F8 and
F9 on usage accuracy and presentation.
Four image files exist (assets/img/hero-tea.jpg 198KB,
cup-top.jpg 141KB, lake-mist.jpg 95KB, lake-sunset.jpg 57KB).
Each has photographer, licence and file page in
assets/SOURCES.md lines 8 to 38, and each is credited with a link
in every page footer (index.html lines 374 to 381, mirrored on
menu and contact). Live fetch matched all four licence and
photographer pairs (Pass C). Fonts Fraunces and Public Sans are
noted as SIL Open Font License in assets/SOURCES.md lines 47 to 48
with system fallbacks in assets/tokens.css line 14.

Code slop: findings F1 and F10. No console logging in
assets/site.js, no TODO or lorem text in site files, no unused CSS
classes found (class cross check HTML against styles.css), no
gradients, shadows, blur or glass effects in CSS.

## Findings

Severity scale: Critical means a zero tolerance contract breach.
High means the intended design or a release truth gate fails.
Medium means a visible defect or unmarked claim that must be fixed
before passing. Low means polish or maintainability debt.

### F1. Content images render at HTML height pixels, intended crops never apply

Place: assets/styles.css lines 34 to 37 (img rule sets display and
max-width only, no height auto); intended crops at styles.css
lines 463 to 467 (photo strip, aspect ratio 4 / 3) and lines 743
to 747 (page hero, aspect ratio 4 / 3); affected placements
index.html lines 152, 156, 160, 288; menu.html line 44;
contact.html lines 53 and 94.
Proof: computed measurements at 1280px viewport, Chromium DOM
audit, client size against declared attributes and CSS:
menu cup-top.jpg attributes 900 by 1200, client 594 by 1200,
computed height 1200px despite aspect ratio 4 / 3; home strip
cup-top client 377 by 1200, hero-tea client 377 by 1334,
lake-mist client 377 by 800; home find lake-mist client 623 by 800;
contact sunset client 594 by 800, lake-mist client 623 by 800.
Only the home hero is correct (538 by 672) because styles.css line
299 sets height 100 percent inside an aspect ratio frame.
Screenshots: /tmp/opencode/slop-check/menu-full1280.png shows a
1200px tall menu hero pushing the headline to the vertical centre
of an oversized left column; index-full1280.png shows strip images
two to three times taller than the designed 4 / 3 boxes. The same
three measurements were recorded independently in TEAM_LOG.md
lines 145 to 149; this checker reproduced them.
Severity: High. Every content photo on every page is mistreated,
object position intent is lost, and the mobile menu hero fails
first (see F3).
Fix idea: set height auto on content images in styles.css so the
CSS aspect ratio controls the box, keep width and height
attributes for ratio hints, then reshoot the crops and recheck
object position per image. Extend scripts/check.mjs or the QA
check with a rendered client size assertion (see F10).

### F2. Home hero offset frame draws through the caption text

Place: index.html lines 52 to 55 (figure.hero-media contains img
and figcaption); assets/styles.css lines 289 to 295 (frame inset
14px, minus 14px, minus 14px, 14px on the figure) and lines 305
to 309 (figcaption inside the same figure).
Proof: screenshots /tmp/opencode/slop-check/index-1280.png and
index-390.png. The bottom frame line strikes through the caption
"A cup of masala tea, ready at the counter." on desktop and mobile.
DOM measure: hero media client height 712px at 1280px viewport
while the caption sits at its foot inside the framed box.
Severity: Medium. A visible first screen defect; the decorative
frame has no meaning and currently damages the text it frames.
Fix idea: move the offset border onto an image only wrapper so it
surrounds the photo and never the caption, or drop the frame.

### F3. Mobile header wraps badly and the menu hero buries the headline

Place: assets/styles.css lines 139 to 157 (brand), 185 to 195 (nav
toggle), 1035 to 1059 (mobile nav block), and menu.html lines 42
to 46 (reversed hero, figure first in source).
Proof: screenshot /tmp/opencode/slop-check/index-390.png and
menu-390.png and contact-390.png at 390 by 844. The brand name
wraps to two lines ("Himal" over "Chiya"), the red place word
Pokhara floats orphaned in the middle, and the Open menu button
wraps to two tall lines. On menu at this width the first screen
shows only the top of the tea photograph; the H1 "The menu board"
is below the fold because the reversed split puts the figure
first and, with F1 unfixed, that figure is 1200px tall in source
pixels (page hero client height measured 1657px in the small
viewport DOM audit). Home mobile hero photo also crops the glass
awkwardly at 16 / 10, cutting the spoon and handle.
Severity: Medium. The mobile version reads as compressed rather
than designed at the most important screens (header and menu
entry), which is anti slop question 8.
Fix idea: keep the brand name on one line at small widths (smaller
size or nowrap) and hide or move the place word, prevent the
toggle label wrapping, and place menu hero text before the image
on mobile with a designed crop (order property or source order),
after fixing F1.

### F4. Placeholder shop facts are marked in project documents but never on the pages

Place: visible examples index.html lines 59 to 72 (address, hours,
starting price), 109 to 136 (prices), 206 to 233 (snack prices),
267 to 282 (hours table), 310 to 325 (payment and seating answers),
368 to 372 (footer phone, email, hours); menu.html lines 93 to 177
(all prices); contact.html lines 65 to 86 (address, phone, email),
124 to 143 (hours), 152 to 182 (form that mails
hello@himalchiya.example via assets/site.js lines 104 to 113).
Marking that does exist: PROJECT_CONTEXT.md lines 19 to 39 (full
placeholder register, "must be replaced with real facts before
this site is published") and README.md lines 9 to 24 (before
publishing list). Page level hedges cover only price guidance
(index.html line 136, menu.html line 135) and holiday hour changes
(index.html line 272).
Proof: rendered pages present settled facts with working tel and
mailto links. The email domain .example is visibly fictional; the
phone number +977 61 460 000 is not visibly marked. No draft,
sample or illustrative notice appears in any rendered page text
(dash walker and text extract contain none).
Severity: High for publishing, Medium for this draft iteration.
Judgment: properly marked for user review inside the project, as
Pass C requires, so this is not concealed fabrication by the team.
It is unmarked fake content from the visitor point of view, so
publishing the pages as they stand would breach the same gate.
Fix idea: do not publish with samples. Either replace every
registered item with owner confirmed facts before launch, or add
a visible draft notice on each page until then. Retire the .example
mailto target at the same time.

### F5. Photo captions and section framing imply these are photos of the stall

Place: index.html line 147 heading "A small stall, in three
pictures", lines 151 to 162 captions ("One cup, seen from above.",
"Milk tea with a spoon, still warm.", "Pokhara in the morning
mist."), line 54 hero caption "A cup of masala tea, ready at the
counter."; footer disclaimer at index.html line 380 "Photos show
tea and Pokhara scenery." (same footer on menu and contact).
Contradicted records: assets/SOURCES.md lines 5 to 6 says photos
"are illustrative and are not presented as photos of the shop
itself", and DESIGN.md lines 75 to 76 claims no photo is presented
as the shop itself. The hero subject in SOURCES.md line 10 is a
glass on a wooden table, and the lake mist photo is scenery, not
a stall interior or exterior.
Proof: quotes above from rendered text; full page screenshot
/tmp/opencode/slop-check/index-full1280.png.
Severity: Medium. Licence credit is complete, but authenticity
marking on the page is weaker than the internal record.
Fix idea: retitle the section to what the pictures actually show
(tea and Pokhara), make captions purely descriptive, and add one
explicit page sentence such as "Pictures show tea and Pokhara
scenery. They do not show this shop."

### F6. Policy claims with no placeholder register entry, plus a register range mismatch

Place: menu.html line 64 "We understand tea words in many
languages."; menu.html line 251 "Most small changes cost nothing.";
menu.html line 303 remake promise "We will make it again, your
way."; index.html line 324 no sugar promise and line 96 "We bring
your cup when it is ready."; contact.html lines 46 and 150 reply
during opening hours promises. Register coverage checked at
PROJECT_CONTEXT.md lines 24 to 36: address, phone, email, hours,
tea prices, snack items and prices, group orders, payment,
seating, delivery and bookings, photos. None of the claims in the
first sentences of this finding has a row.
Proof: quotes above; register table lines 24 to 36 contain no
language, customisation price, remake, reply time or cup delivery
row. Range mismatch: PROJECT_CONTEXT.md line 30 describes tea
prices as NPR 50 to 120, while menu.html line 170 sells cold water
at Rs 30, line 175 gives hot water free, and index.html line 232
sells tea biscuits at Rs 40.
Severity: Medium collectively. Each claim is small; together they
are invented shop policies presented as fact, which Pass C does
not allow unless sourced or marked.
Fix idea: add each policy as a register row marked confirm before
publishing, or delete or soften the claim until the owner
confirms it. Correct the register range to match the actual price
floor and the free item, or remove those items.

### F7. User chose motion video; shipped substitute is a constant looping generic icon

Place: DESIGN.md line 4 "motion: video" and lines 80 to 85 (video
generation failed on account credits, animated SVG substitute
recorded), TEAM_LOG.md lines 89 to 101 (same failure recorded),
README.md lines 61 to 64 (known limits). Built reality:
assets/styles.css line 704 animation steam-rise 3s ease-in-out
infinite, lines 711 to 723 keyframes; identical inline SVG tea
glass at index.html lines 341 to 347 and the closing sections of
menu and contact. Grep for video markup in all pages, CSS and JS:
zero hits.
Proof: grep count 0 for video elements; screenshot dark closing
sections show the same simple line cup icon on all three pages,
steam visible only at some animation moments. Disclosure judgment:
properly recorded in DESIGN.md, TEAM_LOG.md and README.md, and no
page claims to show video, so this is a documented limitation, not
a false on page claim. The slop issue is design level: team.md
Role 5 forbids constant looping decoration, and this loop asserts
only brand warmth (DESIGN.md lines 87 to 89). Reduced motion is
handled at styles.css lines 1115 to 1134.
Severity: Medium.
Fix idea: either ship the requested short pouring clip when
generation is available, as DESIGN.md lines 83 to 85 anticipates,
or make the steam finite and purposeful (plays once, or on
interaction) and vary the closing motif per page instead of
copying one generic line icon to all three.

### F8. Four photos carry eight placements; repeats are visible as one set

Place: hero-tea.jpg at index.html line 53 (hero) and line 156
(photo strip, same page); lake-mist.jpg at index.html lines 160
and 288 and contact.html line 94; cup-top.jpg at index.html line
152 and menu.html line 44; lake-sunset.jpg at contact.html line 53.
Alt text for the same hero-tea file differs between placements
(index.html lines 53 and 156).
Proof: DOM audit image list per page (index 5 placements from 3
files, menu 1, contact 2; 8 placements total from 4 files) and
full page screenshots, where the tea glass repeats large in the
hero and again in the strip. DESIGN.md line 111 describes the
photo section as answering what the stall looks like inside and
outside; no placement shows the stall itself.
Severity: Medium. Subjects are relevant, but repetition and the
broken crops in F1 mean the set does not read as art directed.
Fix idea: one placement per file per page, distinct crops or
additional licensed files for the strip, consistent alt text per
file, and real shop photos before any inside or outside claim.

### F9. Design and source documents contain stale or wrong statements

Place and proof, grouped:
(a) DESIGN.md lines 29 to 31 still promises "Real photos and one
short pouring video"; DESIGN.md line 107 page map still says
"Hero split with video". Built pages contain no video element and
the photos are illustrative, as the revised text at DESIGN.md
lines 60 to 85 itself records. Stale direction text was never
updated after the pivot in TEAM_LOG.md lines 89 to 101.
(b) DESIGN.md line 36 quotes "One cup is enough to start" as site
wording; the built closing line is "One cup is a good start."
(contact.html line 245). No exact match exists on the pages.
(c) assets/SOURCES.md line 16 says cup-top.jpg is used in the
"Contact snacks area"; contact.html contains zero cup-top
placements (grep count 0 outside footer file links). Line 24 omits
the contact.html line 94 use of lake-mist.jpg. Line 8 describes
hero-tea.jpg as used on Home without noting its second home
placement at index.html line 156.
Severity: Medium for the source log errors (this file is the
licence record, so wrong usage lines erode trust), Low for the
two stale DESIGN.md phrases. The licence and photographer facts
in the same file verified live (Pass C), so this is accuracy debt,
not a licence failure.
Fix idea: correct the page map and motion wording, fix the three
usage lines after F8 is decided, and add a checked date to each
licence line.

### F10. Code slop: magic values, duplicated row patterns, and a check script narrower than its claims

Place: assets/styles.css is 1134 lines in one file for three
pages. Untokenised values include line 208 padding 14px 26px,
line 292 frame inset 14px, line 484 grid 220px, line 516 sticky
top 110px, line 699 width 260px, line 835 grid 200px, line 892
padding 12px 14px, lines 912 to 913 checkbox 22px, plus repeated
max widths 52rem at lines 396, 479, 628, 830, 867, 926.
Duplicated patterns: guide rows lines 477 to 503 against visit
facts lines 828 to 859; board rows lines 399 to 409 against cold
drink rows lines 766 to 772. Static duplication of the header,
footer credits and closing SVG appears in all three HTML files.
Check script blind spots: scripts/check.mjs lines 56 to 67 test
stripped source text and four attributes but not page title, meta
description or og tags for dashes, not JS inserted strings, and
not CSS generated content; lines 128 to 145 test the background
token and CSS slant declarations only, with no rendered computed
style or rendered size test, which is how F1 passed the developer
check (TEAM_LOG.md line 132 claims dash scan clean and all checks
pass, true for the script scope, not evidence for rendered
layout).
Proof: line citations above; wc counts (styles.css 1134 lines,
site.js 122 lines, check.mjs 158 lines); npm run check and npm run
build both RESULT PASS while F1 measurements show broken renders.
Severity: Low for magic values and duplication; Medium for the
check scope gap because the pass claim overstates the evidence.
Fix idea: move repeated values into tokens.css, merge the two
row systems where they are truly one pattern, and extend the
check with rendered assertions (image client height equals the
aspect ratio box, computed font style, title and meta dash tests).

### F11. Neighbour sections mostly vary, with two repeated patterns and one uniform rhythm

Place: menu.html hot teas board lines 93 to 134 immediately
followed by cold drinks two column list lines 146 to 177 using the
same name, dotted leader and right aligned price treatment;
repeated three column top rule motif across steps sections
(index.html lines 82 to 98, menu.html lines 66 to 82, contact.html
lines 193 to 209) and the options grid (menu.html lines 253 to
278); uniform section rhythm from the repeated section head
pattern (grep counts index 7, menu 7, contact 5) on a white
background in every content section.
Proof: full page screenshots /tmp/opencode/slop-check/
menu-full1280.png (hot and cold lists read as one treatment split
in two) and the DOM section lists in the audit JSON files.
DESIGN.md lines 98 to 103 claims layouts rotate so neighbours
differ; the hot to cold neighbour pair does not meet that test.
Severity: Low. Inner layouts genuinely vary elsewhere (split
hero, rule row facts, steps, leader board, offset photo strip,
glossary rows, sticky snack rows, two column audience, day table,
photo and text find section, details questions, dark close), and
no card grid repeats. The fault is a repeated motif and rhythm,
not template slop.
Fix idea: differentiate cold drinks from hot teas (for example
plain two column text rows without dotted leaders), and record
the steps and options top rule as one intentional system motif
in DESIGN.md rather than claiming full rotation.

## Pass B: anti slop questions (design.md lines 43 to 62, numbering as printed)

1. Could the hero belong to 500 unrelated businesses? Partly. A
headline left, photograph right, two buttons hero is a familiar
cafe shape. Local facts, the stall board price lists, red stamp
label and Pokhara specifics pull it back from generic. Weak pass.
2. Personality without logo and text? Partly. Crisp white, serif
display type, deep green and stamp red, dotted price leaders and
the dark closing band communicate a stall board even without the
wordmark. The offset photo frame in F2 currently works against it.
3. At least three brand specific decisions visible? Yes: dotted
leader price board with red right aligned prices
(styles.css lines 426 to 439); rotated stamp label and stamp red
used only for prices and marks (styles.css lines 270 to 282);
open rule based sections with no card boxes; dark green closing
sections (styles.css lines 675 to 679). Counted by screenshot.
4. Images have a reason and read as a set? No. Subjects are
relevant, but F8 repetition plus F1 broken crops mean the set
reads assembled, not art directed. Fail until fixed.
5. Each section layout reasoned, not another card grid? Mostly
yes. No card grid exists; neighbour layouts are listed under F11
with two repeated exceptions (menu hot to cold, repeated top rule
three column motif) and one uniform white section rhythm.
6. Effects carry meaning? Weak. Button feedback is colour only
(styles.css lines 220 to 224). The stamp rotation and hero frame
are decoration (F2). The steam loop is claimed as brand warmth in
DESIGN.md lines 87 to 89 but loops forever (F7).
7. Typography doing real work? Yes. Fraunces display for headings,
prices and day names; Public Sans for body and labels; tabular
numerals in hours (styles.css lines 39 to 59, 595 to 598). One
fashionable serif and sans pairing, mitigated by clear roles and
the one line rationale in DESIGN.md lines 51 to 53.
8. Mobile designed, not compressed? No. Evidence F3: wrapped
brand, orphan place word, two line toggle button, menu headline
below the fold. Fail.
9. Copy specific enough a competitor could not paste it? Mixed.
Item names (sel roti, pakoda, masala tea), Lake Side Road and
rupee prices are specific. Repeated closing lines ("Come for one
cup" index.html line 334, menu.html line 314, contact.html line
245 variants) and map search copy could move to any tea shop.
10. A human designer comfortable signing this? Not yet, with F1,
F2 and F3 visible in first screen captures. After fix round 1
and a recheck, plausibly yes.
13. (numbering as printed) Boxes genuinely necessary? Yes overall.
No nested boxes or card walls; borders are rules and controls.
Exceptions are the decorative stamp border and the hero frame in
F2, both single motifs rather than a boxing habit.
15. (as printed) Unusual fonts adding identity while readable?
Fraunces is a trendy soft serif, used at large sizes and weights
600 and 700 only, readable in screenshots, not futuristic or
distorted. Pass with the fashionable pairing noted in question 7.
16. Copy simple, direct, scannable? Yes mostly. Short lines, plain
headings, zero buzzwords in the scan list (revolutionize, unlock,
seamless, elevate and similar: zero hits). Deductions for repeated
home preview content that duplicates the menu page (F8 pattern in
text form: home board and snack prices repeat menu.html) and for
the unregistered claims in F6.
17. Fast on target devices? Not verified by this role. Local
assets are light (CSS about 18KB, JS about 4KB, images 57KB to
198KB each, no dependencies), but no lab or field timing was run
here. Listed under Not run.

Warning signs checklist result: present are repeated image
treatments (F8), constant looping motion (F7), same background and
left aligned rhythm on most sections (F11), and mobile collapse
(F3). Absent are centred glow heroes, pill button pairs, purple or
blue gradients, glass, shadows, oversized radii (maximum 6px on
controls), emoji icons, buzzword copy, fake testimonials,
statistics or logos, text only heroes, scroll hijacking, and
JavaScript dependent empty shells (native details elements carry
the questions). Tiny uppercase eyebrows appear once per page as
the stamp motif plus small caps fact labels, not above every
heading (section head count in F11).

## Pass C: truth inventory

Sourced or user supplied core facts: business name Himal Chiya,
tea shop, Pokhara and the three page names are recorded as user
supplied in PROJECT_CONTEXT.md lines 14 to 15.
Registered placeholders (marked for confirmation before publishing
in PROJECT_CONTEXT.md lines 19 to 39 and README.md lines 9 to 24):
street address, phone +977 61 460 000, email
hello@himalchiya.example, hours Mon to Sat 07:00 to 20:00 and Sun
08:00 to 18:00, tea and snack prices, group order note, payment,
seating, delivery and bookings, illustrative photos. Page counts
found by scan: Rs prices index 10, menu 18 plus one Free; hour
values 07:00, 08:00, 18:00, 20:00 only. Unregistered claims are
F6. Visitor facing marking gap is F4. Photo authenticity marking
gap is F5.
Form truth: contact.html line 181 and assets/site.js lines 44 to
45 and 111 to 113 state honestly that the form opens the visitor
email app and that nothing is sent from the page alone. That
labelling is truthful; delivery still fails in practice because
the mailto target is the .example placeholder (F4).
Licences verified live during this audit (fetched this session,
Wikimedia Commons file pages): Mix_Masala_Tea.jpg by Gaurav Dhwaj
Khadka, CC BY-SA 4.0; Masala_Chai.jpg by Ganesh Mohan T, CC BY-SA
4.0; Pokhara,_Lake,_Nepal.jpg by Vyacheslav Argenberg, CC BY 4.0;
Phewa_Lake_of_Pokhara_city.jpg by Iamavinashk, CC BY-SA 4.0. All
four match assets/SOURCES.md lines 8 to 38 and the footer credits.
Shipped pixel sizes match the width and height attributes and the
browser natural sizes: 1000 by 1334, 900 by 1200, 1200 by 800,
1200 by 800.
Tool and command claims: package.json scripts verified by running
them (npm run check PASS within script scope, npm run build PASS
within same scope, npm start HTTP 200 on port 8000). No project
dependencies installed matches the absence of node_modules and
lockfile, and matches TEAM_LOG.md lines 57 to 65 which claim no
specialist skills were installed. No fabricated test claim was
found in TEAM_LOG.md or README.md beyond the scope overstatement
in F10. Generation failure receipts for the four image jobs and
one video job (TEAM_LOG.md lines 91 to 98) are not stored in the
repo, so that sub claim rests on the team record and the visible
absence of generated media; see Not run. The rejected candidate
in assets/SOURCES.md lines 40 to 43 could not be rechecked from
repo files alone.
Structured facts: no JSON LD or other structured data containing
sample facts exists in the pages (script tags contain only the
deferred site.js include), so no sample fact leaks into search
data through markup.

## Not run

The following were not run by this checker and are not claimed.
They belong to QA, SEO or a later recheck after fix round 1.

1. Full viewport matrix (360, 430, 768, 1440px) and exact small
   viewport DOM measurement. This role used 1280px measurements
   plus 390 by 844 screenshots. In DOM dump mode the browser
   reported a 500px inner width for the small window setting, so
   small width client measurements are indicative only; the
   390px PNG screenshots are the direct mobile evidence.
2. Keyboard only journey, focus visibility sequence, mobile menu
   toggle interaction, details open and close interaction, hover
   states, and form error and success states in the browser.
   JS strings for those states were read in source (no dashes,
   honest mailto wording) but not executed here.
3. Accessibility audit beyond computed font style and background
   colour (contrast ratios, screen reader pass, heading order
   audit beyond the one H1 check in the project script).
4. Performance measurement: Lighthouse, Core Web Vitals lab or
   field values, LCP, CLS and INP. Page console and network logs
   were not audited (headless Chrome harness noise such as dbus
   errors was ignored and is not page evidence).
5. Live licence text fetch for the Google Fonts families. The
   SIL Open Font License note in assets/SOURCES.md lines 47 to 48
   was checked for presence; the licence text itself was not
   fetched. Image licences were fetched live (Pass C above).
6. Original Wikimedia upload dimensions and pixel level comparison
   of shipped files against originals. Shipped dimensions were
   verified via browser natural sizes.
7. Generation failure receipts for image and video jobs, and the
   rejected candidate photograph. Neither is stored in the repo.
8. External link destinations beyond the licence pages (Google
   Maps search target not opened; font stylesheet content beyond
   reaching the font service).
9. Scoring under quality.md, SEO review, and any recheck after
   fixes. Those are orchestrator, SEO advisor and a fresh Role 6
   pass respectively. This report is a single pass on the files
   as found, including the TEAM_LOG.md review card at lines 138
   to 158 whose three defects this checker independently
   reproduced as F1, F2 and F3.

End of report. Verdict restated: BLOCK, for findings F1 to F6
above. Zero tolerance scans (italics rendered, dashes in visible
text and checked attributes, prohibited light tinted backgrounds,
missing licence notes, unknown packages) returned zero hits.

## Recheck after fix round 1

Recheck date: 14 Dec 2026. Role: AI Slop Detector (Role 6,
independent recheck from the start, no site files edited; the
only write is this appended section). Proof retained outside
the repo at /tmp/opencode/slop-recheck/shots/ (index, menu and
contact screenshots at 1280 by 1000 and 390 by 844, full page
captures at 1280 wide, and DOM audit dumps). Rendered audit was
run on an injected copy in /tmp with cached Chromium
(~/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome);
the live site files were served read only. Key measurements
are copied into this section.

### New verdict: PASS (draft iteration only)

Zero tolerance scan sub verdict: PASS again. No rendered
italics (computed font style audit found 0 italic elements on
all three pages), no dash characters in rendered visible text
or in alt, aria-label, placeholder, title, page title, meta
description or og copy (only the same technical filename
exceptions as the original pass: og:image paths such as
assets/img/hero-tea.jpg and the viewport width=device-width
token), no prohibited light tinted page or section
backgrounds (body rgb(255, 255, 255) on all pages, every
content section transparent over white, closing section
rgb(16, 36, 26) dark green only), no unmarked fake content
for this draft iteration (draft notice on every page, photo
disclaimer in every footer, see F4 and F5), no missing
licence notes (all five photos credited in every footer and
in assets/SOURCES.md, verified live below), and still zero
packages (no dependencies keys in package.json, no
node_modules, no lockfile).

This PASS is for the draft iteration, not a publish approval.
Placeholder facts, the example domain in sitemap.xml and
robots.txt, and the low findings R1 to R3 below must be
resolved with owner confirmed facts before publishing, which
is exactly what the on page draft notice states. Canonical
and structured data remain deliberately deferred until a real
domain and confirmed facts exist (TEAM_LOG.md lines 167 to
176 SEO card); that documented deferral is not counted as a
slop failure for this draft, and adding sample facts to
search data now would have been the worse fault.

npm run check and npm run build were re-run by this checker
and both printed RESULT PASS (title lengths reported as 51,
50 and 53 chars). npm start was re-run: menu.html served
HTTP 200 on port 8000, then stopped. That script pass is
proof for its own scope only, as in the original report.

### Per finding closure status, with proof

F1. Content images render at HTML height pixels, intended
crops never apply. Status: CLOSED.
Proof: assets/styles.css lines 34 to 38 set img height auto;
lines 40 to 43 add the .obj-lower crop class; photo strip,
find, page hero and hero rules keep their aspect ratios
(lines 322 to 328, 488 to 492, 634 to 638, 769 to 773).
Rendered measurements at 1280px viewport, this checker:
index hero 538 by 672 (4 / 5 as designed), index strip three
images 377 by 283 each (4 / 3), index find lake-hills 623 by
467, menu hero 594 by 446, contact hero 594 by 446, contact
find 623 by 467. No image renders at its attribute height in
pixels any more (the broken originals were 1200px and 1334px
tall). The 390px screenshots show the same 4 / 3 crops.
object-position is correct where claimed: hero-tea and both
cup-top placements compute to 50% 62%.

F2. Home hero offset frame draws through the caption.
Status: CLOSED.
Proof: index.html line 54 wraps only the img in
span.hero-frame; the figcaption at line 55 sits outside that
wrapper. styles.css lines 308 to 320 draw the offset border
on .hero-frame::after (inset 12px, minus 12px on the right
and bottom). DOM measure at 1280px: hero frame 538 by 672
exactly the photo box, caption starts below the frame. The
index 1280 and 390 screenshots show the frame line right and
bottom of the photo only, with the caption text clear under
it. No strikethrough remains.

F3. Mobile header wraps badly and the menu hero buries the
headline. Status: CLOSED, with one low crop note.
Proof: styles.css line 168 .brand-name white-space nowrap,
line 205 .nav-toggle white-space nowrap, lines 1156 to 1162
hide .brand-place and shrink the brand name at max-width
680px, lines 1038 to 1040 put .page-hero-text first
(order -1) at max-width 900px for the reversed menu hero.
Rendered proof: the 390 by 844 screenshots show "Himal
Chiya" on one line with no orphan red place word, an
"Open menu" button on one line, and on menu.html the stamp,
H1 "Tea menu at Himal Chiya in Pokhara" and both buttons
above the photograph inside the first screen, where before
only the top of the photo showed. In the small window DOM
dump (browser reported 500px inner width in dump mode, same
limitation as the original pass; the 390px PNGs are the
direct evidence) the menu hero text sits at y 119 and the
figure at y 470.
Low residual note, not blocking: on the 390px home hero the
4 / 3 mobile crop still truncates the spoon tip at the top
edge and clips the glass handle at the lower left
(index-390.png). The headline, header and menu order defects
that made up F3 are gone; this close crop reads as a tight
detail shot rather than a broken layout.

F4. Placeholder shop facts never marked on the pages.
Status: CLOSED for this draft iteration.
Proof: a visible .draft-note paragraph now sits in the
footer of every page at index.html line 376, menu.html line
349 and contact.html line 288, styled at styles.css lines
1004 to 1010: "Draft notice. Sample address, phone, email,
hours and prices will be replaced with confirmed shop facts
before publishing." Rendered full page captures show the
notice, set in body text with a red left rule, directly under
the footer contact block that carries the sample phone and
.example email. DOM audit found the notice present and sized
(704 by 69px at 1280px) on all three pages. The .example
mailto target remains in place as the registered sample, now
visibly framed as a sample to be replaced rather than a
settled fact. Publishing with samples is still barred, by
the notice itself and by PROJECT_CONTEXT.md lines 21 to 22.

F5. Photo captions imply photos of the stall. Status:
CLOSED, with one low wording note in R4.
Proof: index.html line 148 retitles the section "Tea and
Pokhara, in three pictures"; strip captions at lines 153 to
163 are descriptive only ("One cup, seen from above.",
"Boats on the lake at sunset.", "Pokhara in the morning
mist."); the hero caption at line 55 now reads "A glass of
masala tea on a wooden table." Contact captions describe
the lake and mist only. Every footer now ends "Pictures
show tea and Pokhara scenery. They do not show this shop."
(index.html line 383, menu.html line 356, contact.html
line 295), matching assets/SOURCES.md lines 5 to 6 and
DESIGN.md lines 84 to 85. DESIGN.md line 121 no longer
claims the strip answers what the stall looks like.

F6. Policy claims with no register entry, plus a register
range mismatch. Status: CLOSED for visitor claims, with low
residual R1 and R3.
Proof: the three invented promises are gone or softened.
"Many languages" claim: zero hits on any page; menu.html
line 65 now says "Say it in your own words. Point at the
board if that is easier." and line 71 "Name the tea, or
point at the board." (pointing itself is now register row
"Ordering help", PROJECT_CONTEXT.md line 38). "Most small
changes cost nothing": zero hits; menu.html line 246 now
reads "Ask at the counter if a change costs extra."
Remake promise "make it again": zero hits; menu.html lines
297 to 298 now say "Tell us at once at the counter. We will
talk through what you would like instead." The remaining
claims have register rows at PROJECT_CONTEXT.md lines 37 to
40: custom drinks (no sugar, less sweet, taste changes;
covers index.html line 325 and menu.html lines 250 to 264),
ordering help (pointing), reply time (covers contact.html
lines 47, 151 and 223), and cup service (covers index.html
line 97 "We bring your cup when it is ready."; menu.html
line 81 is softened to "Your tea comes when it is ready.").
Free hot water is now in the register price row (line 30)
and on the page at menu.html lines 169 to 170 and 236.
Residuals are low and recorded as R1 (register price ceiling)
and R3 (two generic help promises with no explicit row).

F7. Constant looping generic steam icon in place of the
chosen video. Status: CLOSED as a design defect; the video
gap itself remains a documented limitation.
Proof: styles.css line 730 now animates steam-rise 2.6s
ease-out 3 both, with no infinite anywhere in the CSS.
Computed audit on every page: animationIterationCount 3,
duration 2.6s, fill mode both, so the steam rises three
times on arrival and then rests, as DESIGN.md lines 97 to 99
record. The motif now varies per page and is visibly
different in the full page captures: Home is a glass with a
spoon line (index.html line 347), Menu is a cup with a
handle (menu.html line 319), Contact is a kettle with a
spout (contact.html line 258). No page claims to show video,
and DESIGN.md lines 89 to 95 plus README.md lines 61 to 64
still record the failed generation honestly. Reduced motion
handling remains at styles.css lines 1165 to 1184.

F8. Four photos, eight placements, inconsistent alt text.
Status: CLOSED.
Proof: DOM placement counts this checker: index 5 image
placements from 5 different files (hero-tea, cup-top,
lake-sunset, lake-mist, lake-hills each once), menu 1
(cup-top once), contact 2 (lake-sunset and lake-mist, each
once). No file repeats within a page; the fifth photo
assets/img/lake-hills.jpg exists (1200 by 900px) and is used
once, in the home find section at index.html line 289.
Alt text per file is now identical at every placement:
cup-top.jpg "Cup of tea seen from above on a tiled table"
(index.html line 153 and menu.html line 45), lake-sunset.jpg
and lake-mist.jpg likewise match between home and contact.
Cross page repeats of the same tea and lake subjects remain,
which the original fix idea allowed (one placement per file
per page); within each page the set now reads as distinct
pictures.

F9. Stale or wrong statements in DESIGN.md and
assets/SOURCES.md. Status: CLOSED, with low residual R2.
Proof: DESIGN.md lines 30 to 34 now say licensed photos plus
an animated steam motif, with the planned pouring video
recorded as replaced after the generation failure; the
stale phrases "Real photos and one short pouring video" and
"Hero split with video" return zero hits, and line 117 says
"Hero split with photo". Line 39 quotes the built wording
"One cup is a good start.", which matches contact.html line
246 exactly. assets/SOURCES.md usage lines now match the
built placements: hero-tea "used once, on the Home hero"
(line 13), cup-top "Home photo strip and Menu hero" (line
21), lake-mist "Home photo strip and Contact find section"
(line 29), lake-sunset "Home photo strip and Contact hero"
(line 37), lake-hills "used once, Home find section" (line
45); the wrong "Contact snacks area" line is gone. Line 8
records licences checked against each file page on 14 Dec
2026, and lines 9 to 11 note the three responsive variants
carry the same licence. This checker re-verified all five
licences live via the Wikimedia Commons API: Mix Masala Tea
by Gaurav Dhwaj Khadka CC BY-SA 4.0, Masala Chai by Ganesh
Mohan T CC BY-SA 4.0, Pokhara Lake Nepal by Vyacheslav
Argenberg CC BY 4.0, Phewa Lake of Pokhara city by
Iamavinashk CC BY-SA 4.0, and the new Phewa Lake-Pokhara 05
by Sabina Bajracharya CC BY-SA 4.0. All five match
assets/SOURCES.md and the footer credits on every page
(five Wikimedia file links per footer).

F10. Magic values, duplicated patterns, check script
narrower than its claims. Status: CLOSED for the claimed
extensions; low residual noted.
Proof: the previously listed magic values are tokenised in
assets/tokens.css lines 27 to 34 (radius, wrap and reading
widths, label width 210px, steam art width 260px, sticky
offset 112px, checkbox size 22px, motion). Grep this
checker on styles.css: zero hits for the old 52rem repeats
(now var(--width-reading) six times), 220px grid, 14px 26px
padding, top 110px, width 260px, 200px grid and 22px checkbox
literals. scripts/check.mjs now tests page title dashes
(line 82), meta description dashes (line 83), og and meta
content dashes with the filename and viewport exceptions
(lines 84 to 88), draft-note presence on every page (lines
89 to 91), srcset candidate file existence (lines 106 to
111), the img height auto rule (lines 154 to 158), and dash
characters in JS sentence strings (lines 159 to 168). All
claimed extensions are present and the script passes when
run by this checker. Residual low debt: the script remains
a source scan, honestly scoped in its own header comment
(lines 1 to 4); it has no rendered size assertion, so this
audit's rendered measurements, not the script, are the
proof for F1. A few literals survive outside tokens (for
example the 10px mobile frame inset at styles.css line
1153 and repeated 44rem and 38rem max widths), and the
guide and visit-facts row patterns remain two similar code
blocks. Low severity only.

F11. Repeated neighbour patterns and uniform rhythm.
Status: CLOSED.
Proof: cold drinks on menu.html lines 147 to 172 are now a
plain .cols-2 list with no .dots spans (computed audit:
6 items, 0 dotted leaders in the cold section) and the
price set as a block under each name (styles.css lines 798
to 802), visibly different from the hot tea dotted leader
board in the menu full page capture. The shared top rule
motif is now recorded as intentional in DESIGN.md lines 44
to 47 ("Numbered steps and the make it yours options share
one top rule motif on purpose, as one board system"), and
the menu page map at line 135 describes cold drinks as
plain stacked rows. The original low severity repetition
is therefore either removed or honestly declared.

### QA and SEO items claimed in fix round 1, verified

QA-01 light focus ring in dark sections: styles.css lines
83 to 86 set .close :focus-visible outline to white.
QA-02 darker input borders: tokens.css line 12
--color-input-border #6b7f6e, used at styles.css line 920.
QA-03 hero frame off the caption: closed under F2 above.
QA-04 taller footer link rows: styles.css lines 995 to 997
give .site-footer li padding-block var(--space-2).
QA-05 single line brand and toggle: closed under F3 above.
QA-06 scroll margin under the sticky header: styles.css
lines 89 to 91, main [id] scroll-margin-top calc of the
sticky offset token plus 8px. The no JavaScript nav fallback
is also present as a noscript style at line 18 of every page.

SEO titles are 51, 50 and 53 chars (index.html line 6,
menu.html line 6, contact.html line 6; confirmed by the
check script INFO lines and by source count). H1 lines now
name shop and town where claimed: menu.html line 50 "Tea
menu at Himal Chiya in Pokhara", contact.html line 46
"Visit Himal Chiya in Pokhara". Responsive variants exist
and are used: hero-tea-640.jpg (640 by 854px), cup-top-600.jpg
(600 by 800px) and lake-sunset-640.jpg (640 by 427px) are
real files, named in assets/SOURCES.md lines 9 to 11, and
the rendered audit shows the browser selecting each variant
as currentSrc for the home, menu and contact first screen
photos respectively, with sizes attributes on all three.
Seven day opening lines are present: index.html lines 67
and 372, menu.html line 345, contact.html lines 85 and 284.
Canonical tags and structured data are absent (grep zero
hits for canonical and ld+json on all pages), matching the
documented rejection in TEAM_LOG.md lines 167 to 176 until
a real domain and confirmed facts exist; robots.txt and
sitemap.xml still point at the example domain, listed as a
before publishing replacement in README.md. Deferred, not
failed, for this draft.

### New findings from this recheck (all low, none blocking)

R1. Low. Register tea price range still does not match the
built prices at the ceiling. PROJECT_CONTEXT.md line 30
says "NPR 30 to 120 range, per item list, plus free hot
water". Measured paid prices on the built pages run from
Rs 30 to Rs 100 only (unique values 30, 40, 50, 60, 70, 80,
90, 100, plus free hot water), and the hot tea boards
themselves run Rs 50 to Rs 80 on home and Rs 50 to Rs 90 on
menu, so no Rs 120 item exists. The floor and free item
parts of the original F6 mismatch are fixed; the ceiling is
internal register wording only and becomes moot when real
prices are confirmed, but it should be corrected to the
actual range at that point.

R2. Low. Two small document leftovers after the F7 and F8
fixes. README.md line 62 still describes the substitute as
"a small animated SVG tea glass with steam" in the singular,
although the motifs now vary (glass with spoon on home,
cup on menu, kettle on contact). assets/SOURCES.md lines 45
to 51 omit the original size for lake-hills.jpg (4,160 by
3,120px per the live Commons record) where every other entry
lists one. No licence, photographer or usage statement is
wrong; this is completeness debt in the source log.

R3. Low. Two generic help promises still have no explicit
register row. index.html line 295 and contact.html line 114
promise "we will guide you" to lost callers, and menu.html
line 271 promises "We will help you pick"; the register
rows at PROJECT_CONTEXT.md lines 37 to 40 cover custom
drinks, pointing to order, reply time and cup service, but
not guiding or picking help by name. These are soft service
lines on a page already carrying the general draft notice,
so they do not reopen F6 at medium severity; register or
soften them when real facts are confirmed.

R4. Low. One caption is not purely descriptive. menu.html
line 46 captions the hero photo "A cup of tea, made to
order.", which asserts stall practice rather than only
describing the picture. The same page footer states the
pictures do not show this shop, and made to order service
is covered by the custom drinks register row, so F5 stays
closed; the caption wording itself could be tightened to
pure description ("A cup of tea on a dark table.") in a
later pass.

### Pass B and Pass C summary on the current files

Pass B anti slop questions: images now have a reason and
read as a set (F1 and F8 closed); mobile is designed rather
than compressed at the header and menu entry (F3 closed,
low crop note aside); effects now carry a finite job (F7);
neighbour sections vary or the shared motif is declared
(F11). Remaining deductions from the original pass stand
unchanged and were already accepted as weak passes: the
split hero shape is a familiar cafe layout pulled back by
local board, stamp and price specifics, and repeated
closing lines remain generic in places. No card grid,
gradient, shadow, pill pair, emoji, buzzword copy (scan
list zero hits again) or fake social proof was found.

Pass C truth: user supplied core facts unchanged (name,
tea shop, Pokhara, three pages). The placeholder register
now has fifteen rows (PROJECT_CONTEXT.md lines 26 to 40)
and, critically, the visitor facing marking gap from the
original report is closed by the draft notice plus the
photo disclaimer. Form labelling remains honest
(contact.html line 182; assets/site.js lines 111 to 113
state the email app opens and nothing is sent from the
page alone). Shipped pixel sizes match the width and
height attributes and browser natural sizes, including the
three new variants. No structured data carries sample
facts anywhere. Generation failure receipts and the
rejected candidate still rest on the team record only, as
in the original report.

### Not run

The following were not run by this checker and are not
claimed. They belong to QA, SEO or a later pass.

1. Full viewport matrix beyond the widths used here (1280px
desktop measurements plus 390px screenshots; 360, 430, 768
and 1440px not captured). In DOM dump mode the small window
reported a 500px inner width, so small width DOM numbers
are corroboration only; the 390px PNG screenshots are the
direct mobile evidence.
2. Keyboard only journey, focus sequence, mobile menu
toggle click interaction, details open and close
interaction, hover states, and form error and success
states in the browser. JS strings for those states were
read in source (no dashes, honest mailto wording) but not
executed here beyond page load.
3. Accessibility audit beyond computed font style and
background colour (contrast ratios by instrument, screen
reader pass, heading order beyond the one H1 check).
4. Performance measurement: Lighthouse, Core Web Vitals,
LCP, CLS and INP. Local asset weights were noted only.
5. Live SIL Open Font License text fetch for the Google
Fonts families; the note in assets/SOURCES.md lines 60 to
61 was checked for presence, as in the original pass.
Image licences, by contrast, were re-fetched live for all
five photos this time (see F9).
6. Pixel level comparison of shipped files against the
Wikimedia originals beyond dimensions, and the rejected
candidate photograph, which is not stored in the repo.
7. Generation failure receipts for the image and video
jobs; not stored in the repo.
8. External destinations beyond the licence records (the
Google Maps search target was not opened; font stylesheet
behaviour beyond it loading in the renders).
9. Scoring under quality.md and any SEO recheck. Canonical
URLs, Open Graph absolute addresses and structured data
remain open publishing items for the SEO advisor once a
real domain and confirmed facts exist, per the TEAM_LOG.md
SEO card.

End of recheck. Verdict restated: PASS for this draft
iteration, with low findings R1 to R4 open. Zero tolerance
scans (rendered italics, dashes in visible text and checked
attributes, prohibited light tinted backgrounds, unmarked
fake content, missing licence notes, unknown packages)
returned zero hits. This PASS does not authorise publishing
with placeholder facts; the draft notice on every page
states the replacement condition.
