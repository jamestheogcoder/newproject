// Project check for Himal Chiya. Run with: npm run check
// It proves the strict contract basics from source: no slanted text styles,
// no dash characters in visible text or key attributes, one h1 per page,
// image alt text and sizes, and that every local link target exists.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pages = ["index.html", "menu.html", "contact.html"];
const dashPattern = /[-\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/;

let errors = 0;
function fail(message) {
  errors += 1;
  console.log("FAIL " + message);
}
function pass(message) {
  console.log("PASS " + message);
}

function readText(relativePath) {
  return readFileSync(join(root, relativePath), "utf8");
}

function visibleText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function attributeValues(html, attribute) {
  const values = [];
  const pattern = new RegExp(attribute + '="([^"]*)"', "gi");
  let match;
  while ((match = pattern.exec(html)) !== null) {
    values.push(match[1]);
  }
  return values;
}

for (const page of pages) {
  if (!existsSync(join(root, page))) {
    fail(page + " is missing");
    continue;
  }
  const html = readText(page);
  const text = visibleText(html);

  //Contract: no dash characters in visible text or key attributes.
  if (dashPattern.test(text)) {
    const found = text.match(/.{0,30}[-\u2010\u2011\u2012\u2013\u2014\u2015\u2212].{0,30}/);
    fail(page + " has a dash character in visible text near: " + found);
  } else {
    pass(page + " visible text has no dash characters");
  }
  for (const attribute of ["alt", "aria-label", "placeholder", "title"]) {
    const bad = attributeValues(html, attribute).filter((v) => dashPattern.test(v));
    if (bad.length > 0) {
      fail(page + " has a dash in " + attribute + ": " + bad[0]);
    }
  }

  // One h1 per page, and title plus meta description present.
  const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
  if (h1Count !== 1) {
    fail(page + " has " + h1Count + " h1 elements, expected exactly 1");
  } else {
    pass(page + " has exactly one h1");
  }
  const title = (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
  const meta = (html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] || "";
  console.log("INFO " + page + " title length " + title.length + " chars");
  console.log("INFO " + page + " meta description length " + meta.length + " chars");
  if (!title) fail(page + " has no title");
  if (!meta) fail(page + " has no meta description");
  if (dashPattern.test(title)) fail(page + " title has a dash character");
  if (dashPattern.test(meta)) fail(page + " meta description has a dash character");
  for (const og of attributeValues(html, "content")) {
    if (dashPattern.test(og) && !og.includes("device-width") && !og.includes("assets/img/")) {
      fail(page + " meta or og content has a dash character: " + og.slice(0, 60));
    }
  }
  if (!html.includes('class="draft-note"')) {
    fail(page + " is missing the visible draft notice for placeholder facts");
  }

  // Every image needs alt text and declared dimensions.
  const images = html.match(/<img\b[^>]*>/gi) || [];
  for (const image of images) {
    if (!/alt="[^"]+"/.test(image)) {
      fail(page + " image without alt text: " + image.slice(0, 80));
    }
    if (!/width="\d+"/.test(image) || !/height="\d+"/.test(image)) {
      fail(page + " image without width and height: " + image.slice(0, 80));
    }
    const src = (image.match(/src="([^"]+)"/) || [])[1];
    if (src && !existsSync(join(root, src))) {
      fail(page + " image file missing: " + src);
    }
    const srcset = (image.match(/srcset="([^"]+)"/) || [])[1] || "";
    for (const candidate of srcset.split(",").map((part) => part.trim().split(/\s+/)[0]).filter(Boolean)) {
      if (!existsSync(join(root, candidate))) {
        fail(page + " srcset file missing: " + candidate);
      }
    }
  }
  pass(page + " checked " + images.length + " images");

  // Local links and anchors must point at real files and ids.
  const hrefs = [...html.matchAll(/href="([^"]+)"/gi)].map((m) => m[1]);
  for (const href of hrefs) {
    // Skip web, mail, phone, and inline data links. Only local files and
    // page anchors can be checked against disk.
    if (
      href.startsWith("http") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      href.startsWith("data:")
    ) {
      continue;
    }
    const [filePart, anchor] = href.split("#");
    const target = filePart || page;
    if (!existsSync(join(root, target))) {
      fail(page + " links to missing file: " + href);
      continue;
    }
    if (anchor) {
      const targetHtml = readText(target);
      if (!targetHtml.includes('id="' + anchor + '"')) {
        fail(page + " links to missing anchor: " + href);
      }
    }
  }
  pass(page + " local links checked: " + hrefs.length + " hrefs total");
}

//Contract: no slanted text styles in CSS, and emphasis reset exists.
const css = readText("assets/styles.css") + readText("assets/tokens.css");
if (/font-style\s*:\s*(italic|oblique)/i.test(css)) {
  fail("CSS contains slanted font styles");
} else {
  pass("CSS has no slanted font styles");
}
if (!/font-style\s*:\s*normal/.test(css)) {
  fail("CSS is missing the emphasis reset with font-style normal");
}
if (!/img\s*\{[^}]*height\s*:\s*auto/.test(css)) {
  fail("CSS images lack height auto, so aspect ratio crops cannot apply");
} else {
  pass("CSS images use height auto so aspect ratio crops apply");
}
const siteJs = readText("assets/site.js");
// Only sentence strings (those containing a space) are visitor visible.
// Class names and ids legitimately contain hyphens and are not copy.
const jsSentences = [...siteJs.matchAll(/"([^"]*)"/g)].map((m) => m[1]).filter((s) => s.includes(" "));
const badJsSentence = jsSentences.find((s) => dashPattern.test(s));
if (badJsSentence) {
  fail("site.js sentence strings contain a dash character: " + badJsSentence.slice(0, 60));
} else {
  pass("site.js sentence strings have no dash characters");
}

// Tokens must keep the page background at plain white.
const tokens = readText("assets/tokens.css");
if (!/--color-page:\s*#ffffff/i.test(tokens)) {
  fail("Page background token is not plain white");
} else {
  pass("Page background token is plain white");
}

// Shared assets must exist.
for (const asset of ["assets/site.js", "assets/SOURCES.md", "robots.txt", "sitemap.xml"]) {
  if (!existsSync(join(root, asset))) {
    fail("Missing file: " + asset);
  }
}

if (errors > 0) {
  console.log("RESULT FAIL with " + errors + " problems");
  process.exit(1);
}
console.log("RESULT PASS all checks");
