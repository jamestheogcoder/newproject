# Himal Chiya website

A small static website for Himal Chiya, a tea shop in Pokhara.
Pages: Home (`index.html`), Menu (`menu.html`), Contact (`contact.html`).

No framework, no packages, and no build step. Open the HTML files, or run a
local server with `npm start` and visit http://localhost:8000

## Before publishing: confirm the placeholder facts

The shop owner approved placeholder facts for this first build. Replace them
with real facts before the site goes live. The full list is in
`PROJECT_CONTEXT.md`. In short:

- Exact street address (now: Lake Side Road, Pokhara)
- Phone number (now: +977 61 460 000)
- Email inbox (now: hello@himalchiya.example)
- Opening hours (now: Mon to Sat 07:00 to 20:00, Sun 08:00 to 18:00)
- Every menu price and snack item
- Payment, seating, delivery and group order policies
- Domain name in `sitemap.xml`, `robots.txt`, and Open Graph tags
  (now: himalchiya.example)

Search each page for "460 000" and "Rs" to find every place to update.

## Where do I change things?

| I want to change | Go to |
|---|---|
| Any words on the site | The page HTML file, in the matching section |
| Menu items and prices | `menu.html` hot teas, cold drinks, and snacks lists |
| Address, phone, email | `contact.html` shop details, and the footer in all pages |
| Opening hours | Hours tables on Home and Contact, plus footer lines |
| Colours, fonts, spacing | `assets/tokens.css` (one place for all tokens) |
| Layout and component styles | `assets/styles.css` |
| Mobile menu and form behaviour | `assets/site.js` |
| Photos | `assets/img/`, and update `assets/SOURCES.md` with the new source |
| Photo credits in the footer | Footer credits paragraph in each page |
| Steam animation | The `.steam-art` SVG in the dark closing section of each page |

## Commands

- `npm start` serves the site at http://localhost:8000
- `npm run check` runs the contract check script in `scripts/check.mjs`
- `npm run build` runs the same check (there is no bundling step)

Checks cover: no dash characters in visible text, no slanted text styles,
one h1 per page, image alt text and sizes, and local link targets.

## Photos and fonts

Photos are from Wikimedia Commons with Creative Commons licences. Full
details, photographer names, and file page links are in
`assets/SOURCES.md` and in the footer of every page. The photos show tea
and Pokhara scenery. They are illustrative, not photos of the shop itself.

Fonts are Fraunces and Public Sans from Google Fonts, with system fallbacks.

## Known limits

- The motion video the user picked could not be generated because the media
  account has no credits. Small animated SVG motifs with rising steam
  (a glass with a spoon, a cup, and a kettle) stand in its place. A real
  pouring clip can drop into the same closing sections later with no layout
  change.
- The contact form opens the visitor email app with a ready message. There
  is no server inbox behind this static site yet.
- Facts marked as placeholders above must be confirmed before publishing.
