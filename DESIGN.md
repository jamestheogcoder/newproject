# Design brief

Owner: Creative Director and Designer (Role 2 pass)
motion: video

## Three directions considered

### A. Cinematic lake morning
Big photo hero, dark green wash, large headline over the image.
Fit: warm and inviting. Risk: could belong to any cafe in any town. The hero
depends on one strong photo and weaker pages would feel empty.

### B. The stall board
The site looks like a clean board outside a small stall. Crisp white page,
near black ink, deep tea green, one red accent used like a price stamp.
The menu is a printed list with prices on the right. Sections are open, with
rules and space instead of boxes. Typography does the work.
Fit: honest, fast, easy to scan on a phone, and specific to a small tea shop.
Risk: can feel plain if spacing and type are not handled with care.

### C. Himalaya postcard
Nostalgic travel postcard look, stamp shapes, mountain imagery, archival type.
Fit: memorable and tied to place. Risk: tourist cliche, and it would need
scenery claims the shop has not made.

## Chosen direction: B, the stall board, with photo moments

Winner is B because a small tea shop sells a short list well. Visitors come
for a quick decision: what tea, what price, where, and when. A board layout
answers those questions fastest and stays light on a phone. Licensed photos
of tea and Pokhara scenery, plus a small animated steam motif, add warmth
without turning pages into adverts. A pouring video was planned here first
and later replaced after generation failed on account credits (see the
motion plan below).

Specific choices that belong only here:
1. Prices sit on the right of every menu row like a stall board, set in the
   red accent colour.
2. The words "One cup is a good start." stay plain and local, no hotel or
   cafe language.
3. Dark green closing sections read like the board at dusk, with one clear
   next step.
4. No cards. Rows, rules, numbers, and photo crops carry the structure.
5. Numbered steps and the make it yours options share one top rule motif on
   purpose, as one board system. Neighbouring content sections otherwise
   rotate layouts, including cold drinks, which now use plain stacked rows
   unlike the hot tea board.

## Tokens (implemented in assets/tokens.css)

- Page background: crisp white `#ffffff` (no tint, passes the contract scan)
- Dark surface: deep tea green `#10241a`, used for closing sections only
- Ink text: `#17211b`
- Soft text: `#3f5046` (checked for contrast on white)
- Tea green actions and links: `#14532d` family, dark enough for white text
- Stamp accent: `#a52f16` for prices and small marks only, never body text
- Hairline: `#d9ded9` for rules and borders only, never as a background tint
- Type: Fraunces for display headings (old style warmth, readable at large
  sizes), Public Sans for body and labels (plain, readable, not a default
  starter pairing used without thought)
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96 px tokens
- Radii: small 6px on inputs and buttons only, photos square cropped

Contract notes: no italic text anywhere (emphasis via weight), no tinted page
backgrounds, no dash characters in visible copy, ranges written with "to".

## Image brief (revised after generation failure)

Image and video generation were attempted first and failed on account
credits. The fallback order in the skill was then used: licensed photos from
Wikimedia Commons, downloaded locally, resized, and credited.

1. Hero tea: a glass cup of masala tea on wood, portrait crop. Photo by
   Gaurav Dhwaj Khadka, CC BY-SA 4.0, via Wikimedia Commons.
2. Cup from above: a cup of tea on a tiled table. Photo by Ganesh Mohan T,
   CC BY-SA 4.0, via Wikimedia Commons.
3. Lake in mist: Pokhara lake and hills in morning mist. Photo by Vyacheslav
   Argenberg, CC BY 4.0, via Wikimedia Commons.
4. Lake at sunset: boats on Phewa Lake at sunset. Photo by Iamavinashk,
   CC BY-SA 4.0, via Wikimedia Commons.
5. Lake and hills: Phewa Lake with snow covered hills. Photo by Sabina
   Bajracharya, CC BY-SA 4.0, via Wikimedia Commons.
Full source notes, file pages, and licence links live in `assets/SOURCES.md`.
Captions describe what each photo shows. No photo is presented as the shop
itself, and a candidate photo with visible brand umbrellas was rejected.

## Motion plan (Role 5, user chose video, revised)

The user chose motion video. Video generation was attempted and failed on
account credits, and no licensed clip could be verified in the timebox, so
the shipped substitute is an animated original SVG motif with rising steam
shown in the dark closing section of each page: a glass with a spoon on
Home, a cup on Menu, and a kettle on Contact. This is a recorded
limitation, not a silent swap: a real pouring clip can replace the SVG area
later without layout changes.

1. Steam animation (dark closing sections): two steam paths rise and fade
   three times over the page motif, then rest. Job: show the tea is hot.
   Only `transform` and `opacity` move. No endless loop.
2. Button and link feedback: short CSS colour change only. Job: feedback.
3. Question lists use native details elements. Job: disclosure without JS.
Rules: `prefers-reduced-motion` stops the steam animation and all
transitions. The first screen shows the hero photo at once and never waits
for media. HyperFrames and Remotion skills were not installed: no packages
are added to this site, and that choice is recorded in TEAM_LOG.md.

## Page map with value test

Value test per section: (1) visitor question, (2) missed if removed,
(3) layout differs from neighbours. All sections are listed with the question
they answer. Layouts rotate on purpose: split, rule row, numbered steps,
leader list, photo strip, glossary rows, sticky heading rows, two columns,
day table, dark close.

### Home (12 sections, top of the 8 to 12 range)

1. Hero split with photo. Q: What is this shop and why stop here?
2. Quick facts rule row. Q: Where is it, when is it open, what does tea cost?
3. How ordering works, 3 numbered steps. Q: I am new. How do I order?
4. Tea board preview, leader list. Q: What tea can I get?
5. Photo strip, 3 crops of tea and scenery. Q: What does the tea look like, and what is Pokhara like in the morning?
6. First cup guide, glossary rows. Q: Which tea should I pick first?
7. Snacks with tea, sticky heading plus rows. Q: Is there food with tea?
8. Who the stall is for, two plain columns. Q: Is this place for me?
9. Opening hours by day, open table. Q: When can I come?
10. Find us teaser, big text plus map button. Q: How do I find the shop?
11. Common questions, native details list. Q: Can I take tea away?
12. Dark closing section. Q: What do I do next?

### Menu (9 sections, top of the 6 to 9 range)

1. Menu hero, reversed split. Q: What can I buy here?
2. How ordering works, 3 steps. Q: How do I order and pay?
3. Hot teas, leader list. Q: What hot teas are on the board?
4. Cold drinks, plain stacked rows. Q: What cold drinks are there?
5. Snacks, rows with pair notes. Q: What food goes with tea?
6. What you pay for, plain explainer lines. Q: What does the price cover?
7. Make it yours, option rows. Q: Can I ask for less sugar or more ginger?
8. Good to know, details list. Q: Are prices final, do you take cards?
9. Dark closing section. Q: What do I do next?

### Contact (8 sections, utility page kept full but short)

1. Contact hero with photo crop. Q: How do I reach Himal Chiya?
2. Visit facts, definition rows. Q: What is the address, phone and email?
3. Find the way, map button and walk notes. Q: How do I get there?
4. Opening hours, day table. Q: When is the shop open?
5. Message form. Q: How do I ask a question or place a group order?
6. Group orders, short lines. Q: Can I order tea for a group?
7. Common questions, details list. Q: How fast will you reply?
8. Dark closing section. Q: What should I do now?

Nothing was cut from this map. Every section above passes the value test, so
no cut reasons are needed in TEAM_LOG.md for this iteration.
