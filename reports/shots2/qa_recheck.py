#!/usr/bin/env python3
"""QA recheck after fix round 1 — independent test only, no site code changes."""
import json, math, os, sys, traceback
sys.path.insert(0, "/tmp/opencode/qa-pylibs")
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8125"
OUT = "/workspaces/newproject/reports/shots2"
PAGES = {"index": f"{BASE}/index.html", "menu": f"{BASE}/menu.html", "contact": f"{BASE}/contact.html"}
WIDTHS = [360, 430, 768, 1280, 1440]
R = {"widths": {}, "console_network": [], "errors": []}

def srgb(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

def lum(hexc):
    h = hexc.lstrip("#")
    r, g, b = (int(h[i:i+2], 16) for i in (0, 2, 4))
    return 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b)

def contrast(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return round((hi + 0.05) / (lo + 0.05), 2)

# Contrast for changed tokens + retained pairs
R["contrast"] = {
    "QA01 white #ffffff focus on dark #10241a": contrast("#ffffff", "#10241a"),
    "old QA01 stamp #a52f16 on dark #10241a (round1)": contrast("#a52f16", "#10241a"),
    "QA02 input-border #6b7f6e on page #ffffff": contrast("#6b7f6e", "#ffffff"),
    "old QA02 input border #8a9a8d on white (round1)": contrast("#8a9a8d", "#ffffff"),
    "stamp #a52f16 on white (general focus)": contrast("#a52f16", "#ffffff"),
    "ink #17211b on white": contrast("#17211b", "#ffffff"),
    "soft #3f5046 on white (draft-note/footer text)": contrast("#3f5046", "#ffffff"),
    "white on dark text": contrast("#ffffff", "#10241a"),
    "on-dark-soft #cfe0d4 on dark": contrast("#cfe0d4", "#10241a"),
    "action #14532d on white": contrast("#14532d", "#ffffff"),
}

def overflow_eval(page):
    return page.evaluate("""() => {
      const iw = window.innerWidth;
      const out = [];
      document.querySelectorAll('*').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        if (r.right > iw + 1 || r.left < -1) out.push({tag: el.tagName, cls: el.className && el.className.baseVal !== undefined ? '' : String(el.className), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width)});
      });
      const clipped = [];
      document.querySelectorAll('a,button,input,textarea,summary,select').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        if (r.left < -1 || r.right > window.innerWidth + 1) clipped.push({tag: el.tagName, cls: String(el.className), text: (el.textContent||'').trim().slice(0,40), left: Math.round(r.left), right: Math.round(r.right)});
      });
      return {scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth,
              innerWidth: iw, overflowCount: out.length, overflowSample: out.slice(0,10), clippedControls: clipped};
    }""")

def headings_images(page):
    return page.evaluate("""() => {
      const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => ({level: h.tagName, text: h.textContent.trim().slice(0,80)}));
      const imgs = [...document.querySelectorAll('img')].map(im => ({
        srcAttr: im.getAttribute('src'), currentSrc: im.currentSrc, srcset: im.getAttribute('srcset'), sizes: im.getAttribute('sizes'),
        alt: im.getAttribute('alt'), complete: im.complete, naturalWidth: im.naturalWidth, naturalHeight: im.naturalHeight,
        renderedW: Math.round(im.getBoundingClientRect().width), renderedH: Math.round(im.getBoundingClientRect().height),
        ratio: im.getBoundingClientRect().height ? +(im.getBoundingClientRect().width/im.getBoundingClientRect().height).toFixed(3) : null,
        computedHeightStyle: getComputedStyle(im).height, loading: im.loading, fetchpriority: im.getAttribute('fetchpriority')
      }));
      return {h1count: document.querySelectorAll('h1').length,
              ariaCurrent: [...document.querySelectorAll('[aria-current]')].map(a => ({href: a.getAttribute('href'), val: a.getAttribute('aria-current'), text: a.textContent.trim()})),
              title: document.title, headings: hs, images: imgs,
              draftNote: [...document.querySelectorAll('.draft-note')].map(e => e.textContent.trim()),
              lang: document.documentElement.lang};
    }""")

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # ---------- Width sweep all pages ----------
        for pname, url in PAGES.items():
            R["widths"][pname] = {}
            for w in WIDTHS:
                ctx = browser.new_context(viewport={"width": w, "height": 900})
                page = ctx.new_page()
                console = []
                page.on("console", lambda m, c=console: c.append({"type": m.type, "text": m.text[:300]}))
                page.on("pageerror", lambda e, c=console: c.append({"type": "pageerror", "text": str(e)[:300]}))
                failed = []
                page.on("requestfailed", lambda r, f=failed: f.append({"url": r.url[:200], "err": r.failure}))
                bad = []
                page.on("response", lambda r, b=bad: b.append(r.status) if r.status >= 400 else None)
                try:
                    page.goto(url, wait_until="load", timeout=30000)
                    page.wait_for_timeout(400)
                    ov = overflow_eval(page)
                    hi = headings_images(page)
                    # resource weights
                    res = page.evaluate("""() => performance.getEntriesByType('resource').map(r => ({name: r.name.split('/').slice(-2).join('/'), transferSize: r.transferSize||0, encodedBodySize: r.encodedBodySize||0, decodedBodySize: r.decodedBodySize||0, duration: Math.round(r.duration)}))""")
                    tim = page.evaluate("""() => { const n = performance.getEntriesByType('navigation')[0]; return n ? {duration: Math.round(n.duration), responseEnd: Math.round(n.responseEnd)} : null }""")
                    page.screenshot(path=f"{OUT}/{pname}-{w}.png")
                    R["widths"][pname][str(w)] = {"overflow": ov, "console": console, "failed": failed, "httpBad": bad,
                                                  "h1count": hi["h1count"], "ariaCurrent": hi["ariaCurrent"], "title": hi["title"],
                                                  "draftNote": hi["draftNote"], "lang": hi["lang"],
                                                  "headingLevels": [h["level"] for h in hi["headings"]],
                                                  "headings": hi["headings"], "images": hi["images"],
                                                  "resources": res, "navTiming": tim}
                    if w in (360, 1280):
                        page.screenshot(path=f"{OUT}/{pname}-{w}-full.png", full_page=True)
                except Exception as e:
                    R["errors"].append({"where": f"{pname}@{w}", "err": str(e), "tb": traceback.format_exc()[-800:]})
                ctx.close()

        # ---------- 360 detailed: QA-03/04/05 geometry, image selection ----------
        ctx = browser.new_context(viewport={"width": 360, "height": 900})
        page = ctx.new_page()
        page.goto(PAGES["index"], wait_until="load"); page.wait_for_timeout(500)
        R["qa05_360_index"] = page.evaluate("""() => {
          const bn = document.querySelector('.brand-name'), bp = document.querySelector('.brand-place'), tog = document.querySelector('.nav-toggle'), brand = document.querySelector('.brand');
          function lines(el){ const r = document.createRange(); r.selectNodeContents(el); return r.getClientRects().length; }
          const br = brand.getBoundingClientRect(), tr = tog.getBoundingClientRect(), hr = document.querySelector('.site-header').getBoundingClientRect();
          return {brandPlaceDisplay: getComputedStyle(bp).display, brandPlaceRect: biz(bp), brandNameLines: lines(bn), brandNameText: bn.textContent.trim(),
                  brandRect: {w: Math.round(br.width), h: Math.round(br.height)}, toggleLines: lines(tog), toggleText: tog.textContent.trim(),
                  toggleRect: {w: Math.round(tr.width), h: Math.round(tr.height)}, headerH: Math.round(hr.height),
                  brandNameWhiteSpace: getComputedStyle(bn).whiteSpace, toggleWhiteSpace: getComputedStyle(tog).whiteSpace};
          function biz(el){ const r = el.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height)}; }
        }""")
        R["qa03_360_index"] = page.evaluate("""() => {
          const hf = document.querySelector('.hero-frame'), cap = document.querySelector('.hero-media figcaption'), img = document.querySelector('.hero-media img');
          const a = hf.getBoundingClientRect(), b = cap.getBoundingClientRect(), ir = img.getBoundingClientRect();
          const pseudo = getComputedStyle(hf, '::after');
          return {heroFrameRect: {top: Math.round(a.top), bottom: Math.round(a.bottom), h: Math.round(a.height)},
                  imgRect: {top: Math.round(ir.top), bottom: Math.round(ir.bottom), h: Math.round(ir.height), w: Math.round(ir.width)},
                  captionRect: {top: Math.round(b.top), bottom: Math.round(b.bottom)},
                  captionMarginTop: getComputedStyle(cap).marginTop, pseudoInset: pseudo.inset, pseudoBorder: pseudo.borderTopWidth + ' ' + pseudo.borderTopColor,
                  gapCaptionTopMinusFrameBottom: Math.round(b.top - a.bottom),
                  frameAfterExtendsBelowPx: 12, clearanceAfterExtension: Math.round(b.top - a.bottom) - 12,
                  captionText: cap.textContent.trim()};
        }""")
        page.screenshot(path=f"{OUT}/qa03-hero-360.png", clip={"x": 0, "y": 0, "width": 360, "height": 900})
        # footer link heights 360 all pages collected in loop below; do index now
        def footer_links(pg):
            return pg.evaluate("""() => [...document.querySelectorAll('.site-footer a')].map(a => { const r = a.getBoundingClientRect(); return {text: a.textContent.trim().slice(0,50), h: Math.round(r.height), w: Math.round(r.width), inLi: !!a.closest('li'), inCredits: !!a.closest('.footer-credits')}; })""")
        R["qa04_footer360_index"] = footer_links(page)
        ctx.close()

        # QA-05 at 1280 comparison (brand-place visible)
        ctx = browser.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page()
        pg.goto(PAGES["index"], wait_until="load"); pg.wait_for_timeout(300)
        R["qa05_1280_index"] = pg.evaluate("""() => { const bp = document.querySelector('.brand-place'); const r = bp.getBoundingClientRect(); return {display: getComputedStyle(bp).display, w: Math.round(r.width), h: Math.round(r.height), text: bp.textContent.trim()}; }""")
        # QA-03 at 1280 geometry
        R["qa03_1280_index"] = pg.evaluate("""() => {
          const hf = document.querySelector('.hero-frame'), cap = document.querySelector('.hero-media figcaption');
          const a = hf.getBoundingClientRect(), b = cap.getBoundingClientRect();
          return {gapCaptionTopMinusFrameBottom: Math.round(b.top - a.bottom), captionMarginTop: getComputedStyle(cap).marginTop, pseudoInset: getComputedStyle(hf, '::after').inset};
        }""")
        pg.screenshot(path=f"{OUT}/qa03-hero-1280.png", clip={"x": 600, "y": 80, "width": 680, "height": 700})
        ctx.close()

        # ---------- Mobile menu all pages at 360: click/Escape/Enter/nav-click ----------
        R["mobileMenu"] = {}
        for pname, url in PAGES.items():
            ctx = browser.new_context(viewport={"width": 360, "height": 900}); pg = ctx.new_page()
            pg.goto(url, wait_until="load"); pg.wait_for_timeout(300)
            def mstate(pg):
                return pg.evaluate("""() => { const t = document.querySelector('.nav-toggle'), h = document.querySelector('.site-header'), nl = document.getElementById('site-nav-list');
                  const nr = nl.getBoundingClientRect(); const cs = getComputedStyle(nl);
                  return {expanded: t.getAttribute('aria-expanded'), text: t.textContent.trim(), navOpenClass: h.classList.contains('nav-open'),
                          navDisplay: cs.display, navRectW: Math.round(nr.width), navVisible: cs.display !== 'none' && nr.height > 0,
                          toggleVisible: getComputedStyle(t).display !== 'none',
                          scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth}; }""")
            before = mstate(pg)
            pg.click(".nav-toggle"); pg.wait_for_timeout(250)
            opened = mstate(pg)
            if pname == "index": pg.screenshot(path=f"{OUT}/interaction-menu-open-360.png")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            afterEscFocus = pg.evaluate("() => document.activeElement && document.activeElement.className")
            afterEsc = mstate(pg)
            # Enter path
            pg.focus(".nav-toggle"); pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
            afterEnter = mstate(pg)
            # nav click while open -> navigate to another page
            target = "menu.html" if pname != "menu" else "contact.html"
            pg.click(f'.nav-list a[href="{target}"]'); pg.wait_for_timeout(800)
            navClick = {"url": pg.url, "title": pg.title()}
            R["mobileMenu"][pname] = {"before": before, "afterClick": opened, "afterEscape": afterEsc, "escapeFocusClass": afterEscFocus,
                                      "afterEnter": afterEnter, "navClickTo": target, **navClick}
            ctx.close()

        # ---------- Details/summary all pages ----------
        R["details"] = {}
        for pname, url in PAGES.items():
            ctx = browser.new_context(viewport={"width": 768, "height": 900}); pg = ctx.new_page()
            pg.goto(url, wait_until="load"); pg.wait_for_timeout(300)
            n = pg.evaluate("() => document.querySelectorAll('details').length")
            res = []
            for i in range(min(n, 2)):
                pg.locator("details summary").nth(i).scroll_into_view_if_needed(); pg.wait_for_timeout(200)
                pg.locator("details summary").nth(i).click(); pg.wait_for_timeout(200)
                st1 = pg.evaluate(f"() => {{ const d = document.querySelectorAll('details')[{i}]; return {{open: d.open, text: d.textContent.trim().slice(0,160)}} }}")
                pg.locator("details summary").nth(i).click(); pg.wait_for_timeout(200)
                st2 = pg.evaluate(f"() => document.querySelectorAll('details')[{i}].open")
                res.append({"firstClick": st1, "secondClickOpen": st2})
            R["details"][pname] = {"count": n, "toggles": res}
            ctx.close()

        # ---------- Keyboard Tab sequence, skip link, dark-section focus, QA-01 ----------
        ctx = browser.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page()
        pg.goto(PAGES["index"], wait_until="load"); pg.wait_for_timeout(300)
        stops = []
        for i in range(24):
            pg.keyboard.press("Tab"); pg.wait_for_timeout(120)
            info = pg.evaluate("""() => { const a = document.activeElement; if (!a || a.tagName === 'BODY') return null;
              const r = a.getBoundingClientRect(), cs = getComputedStyle(a);
              return {tag: a.tagName, cls: String(a.className).slice(0,60), id: a.id || null, text: (a.textContent||'').trim().slice(0,50),
                      focusVisible: a.matches(':focus-visible'), outline: cs.outlineWidth + ' ' + cs.outlineStyle + ' ' + cs.outlineColor, outlineOffset: cs.outlineOffset,
                      inClose: !!a.closest('.close'), rect: {top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height)}}; }""")
            stops.append(info)
            if info and info.get("inClose"):
                pg.screenshot(path=f"{OUT}/interaction-dark-focus-after-fix-1280.png")
                break
        R["tabSequence1280_index"] = stops
        ctx.close()

        # Skip link fresh (Home 360 + 1280 path)
        ctx = browser.new_context(viewport={"width": 360, "height": 900}); pg = ctx.new_page()
        pg.goto(PAGES["index"], wait_until="load"); pg.wait_for_timeout(300)
        pg.keyboard.press("Tab"); pg.wait_for_timeout(200)
        skip1 = pg.evaluate("""() => { const s = document.querySelector('.skip-link'); const r = s.getBoundingClientRect(); return {cls: document.activeElement.className, text: s.textContent.trim(), rect: {top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height)}, focusVisible: document.activeElement.matches(':focus-visible')}; }""")
        pg.screenshot(path=f"{OUT}/interaction-skip-360.png")
        pg.keyboard.press("Enter"); pg.wait_for_timeout(500)
        skip2 = {"url": pg.url, "scrollY": pg.evaluate("() => Math.round(window.scrollY)"), "activeTag": pg.evaluate("() => document.activeElement.tagName + '#' + document.activeElement.id")}
        R["skipLink360"] = {"firstTab": skip1, "afterEnter": skip2}
        ctx.close()

        # Focus inside .close via real Tab on Contact 360 (shorter path?) + computed outline QA-01 on index by tabbing to close already; also verify CSS rule presence
        ctx = browser.new_context(viewport={"width": 360, "height": 900}); pg = ctx.new_page()
        pg.goto(PAGES["menu"], wait_until="load"); pg.wait_for_timeout(300)
        dark = None
        for i in range(30):
            pg.keyboard.press("Tab"); pg.wait_for_timeout(100)
            info = pg.evaluate("""() => { const a = document.activeElement; if (!a || a.tagName === 'BODY') return null; const cs = getComputedStyle(a);
              return {tag: a.tagName, cls: String(a.className), text: (a.textContent||'').trim().slice(0,60), focusVisible: a.matches(':focus-visible'),
                      outline: cs.outlineWidth + ' ' + cs.outlineStyle + ' ' + cs.outlineColor, offset: cs.outlineOffset, inClose: !!a.closest('.close')}; }""")
            if info and info.get("inClose"):
                dark = {"tabNumber": i + 1, **info}; break
        R["qa01_darkFocus_menu360_viaTab"] = dark
        if dark: pg.screenshot(path=f"{OUT}/interaction-dark-focus-menu360.png")
        # QA-06 scroll-margin computed on main [id]
        R["qa06_scrollMargin_menu360"] = pg.evaluate("""() => [...document.querySelectorAll('main [id]')].slice(0,12).map(el => ({tag: el.tagName, id: el.id, scrollMarginTop: getComputedStyle(el).scrollMarginTop}))""")
        ctx.close()

        # ---------- Contact form 360: empty / partial / valid + mailto capture ----------
        ctx = browser.new_context(viewport={"width": 360, "height": 900}); pg = ctx.new_page()
        mailtos = []
        def on_failed(req):
            if req.url.startswith("mailto:"): mailtos.append(req.url)
        pg.on("requestfailed", on_failed)
        pg.goto(PAGES["contact"], wait_until="load"); pg.wait_for_timeout(300)
        R["qa06_scrollMargin_contact360"] = pg.evaluate("""() => [...document.querySelectorAll('main [id]')].filter(el => el.id.startsWith('field-') || el.id === 'message' || el.id === 'main').map(el => ({tag: el.tagName, id: el.id, scrollMarginTop: getComputedStyle(el).scrollMarginTop}))""")
        R["contact_border"] = pg.evaluate("""() => { const f = document.getElementById('field-name'); const cs = getComputedStyle(f); return {borderColor: cs.borderTopColor, borderWidth: cs.borderTopWidth, borderStyle: cs.borderTopStyle}; }""")
        # empty submit (scroll to form first as a user would)
        pg.locator("#message-form").scroll_into_view_if_needed(); pg.wait_for_timeout(300)
        pg.click("#field-group", force=True) if False else None
        pg.evaluate("() => document.getElementById('message-form').scrollIntoView()"); pg.wait_for_timeout(300)
        pg.locator('button[type="submit"]').click(); pg.wait_for_timeout(600)
        R["formEmpty"] = pg.evaluate("""() => { const f = document.getElementById('field-name'); const r = f.getBoundingClientRect(); const hr = document.querySelector('.site-header').getBoundingClientRect();
          return {errors: {name: document.getElementById('field-name-error').textContent, contact: document.getElementById('field-contact-error').textContent, message: document.getElementById('field-message-error').textContent},
                  invalid: {name: document.getElementById('field-name').getAttribute('aria-invalid'), contact: document.getElementById('field-contact').getAttribute('aria-invalid'), message: document.getElementById('field-message').getAttribute('aria-invalid')},
                  status: document.getElementById('form-status').textContent, activeId: document.activeElement.id,
                  fieldTop: Math.round(r.top), fieldBottom: Math.round(r.bottom), headerBottom: Math.round(hr.bottom), headerH: Math.round(hr.height),
                  fieldBelowHeader: Math.round(r.top) >= Math.round(hr.bottom), gapTopMinusHeaderBottom: Math.round(r.top - hr.bottom)}; }""")
        pg.screenshot(path=f"{OUT}/interaction-form-empty-after-fix-360.png")
        # partial: fill name only, submit, check focus on contact; typing clears name error
        pg.fill("#field-name", "QA Tester"); pg.wait_for_timeout(200)
        nameCleared = pg.evaluate("() => ({err: document.getElementById('field-name-error').textContent, invalid: document.getElementById('field-name').getAttribute('aria-invalid')})")
        pg.locator('button[type="submit"]').click(); pg.wait_for_timeout(500)
        partial = pg.evaluate("""() => ({activeId: document.activeElement.id, contactErr: document.getElementById('field-contact-error').textContent, messageErr: document.getElementById('field-message-error').textContent, nameErr: document.getElementById('field-name-error').textContent, status: document.getElementById('form-status').textContent})""")
        R["formPartial"] = {"afterTypingName": nameCleared, "afterSubmit": partial}
        # valid + group variant second capture
        pg.fill("#field-contact", "qa@example.com"); pg.fill("#field-message", "Two milk teas please."); pg.wait_for_timeout(200)
        pg.locator('button[type="submit"]').click(); pg.wait_for_timeout(800)
        R["formValid"] = {"urlAfter": pg.url, "status": pg.evaluate("() => document.getElementById('form-status').textContent"),
                          "errorsCleared": pg.evaluate("() => document.getElementById('field-name-error').textContent + '|' + document.getElementById('field-contact-error').textContent + '|' + document.getElementById('field-message-error').textContent"),
                          "mailtosCaptured": list(mailtos)}
        pg.screenshot(path=f"{OUT}/interaction-form-valid-after-fix-360.png")
        # group checkbox
        pg.check("#field-group"); pg.wait_for_timeout(200)
        pg.locator('button[type="submit"]').click(); pg.wait_for_timeout(800)
        R["formValidGroup"] = {"mailtosCaptured": list(mailtos), "status": pg.evaluate("() => document.getElementById('form-status').textContent"), "urlAfter": pg.url}
        ctx.close()

        # ---------- Steam: normal finite + reduced motion ----------
        ctx = browser.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page()
        pg.goto(PAGES["index"], wait_until="load"); pg.wait_for_timeout(300)
        R["steamNormal"] = pg.evaluate("""() => { const p = document.querySelector('.steam-path'); const cs = getComputedStyle(p);
          return {name: cs.animationName, duration: cs.animationDuration, iterationCount: cs.animationIterationCount, delay: cs.animationDelay, fillMode: cs.animationFillMode, opacity: cs.opacity, reducedMQ: matchMedia('(prefers-reduced-motion: reduce)').matches}; }""")
        ctx.close()
        ctx = browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce"); pg = ctx.new_page()
        pg.goto(PAGES["index"], wait_until="load"); pg.wait_for_timeout(300)
        R["steamReduced"] = pg.evaluate("""() => { const p = document.querySelector('.steam-path'); const cs = getComputedStyle(p);
          return {name: cs.animationName, duration: cs.animationDuration, iterationCount: cs.animationIterationCount, opacity: cs.opacity, reducedMQ: matchMedia('(prefers-reduced-motion: reduce)').matches}; }""")
        pg.locator(".close").scroll_into_view_if_needed(); pg.wait_for_timeout(400)
        pg.screenshot(path=f"{OUT}/reduced-motion-close-1280.png")
        ctx.close()

        # ---------- No-JS noscript at 360 ----------
        ctx = browser.new_context(viewport={"width": 360, "height": 900}, java_script_enabled=False); pg = ctx.new_page()
        pg.goto(PAGES["index"], wait_until="load"); pg.wait_for_timeout(400)
        R["noscript360_index"] = pg.evaluate("""() => { const nl = document.getElementById('site-nav-list'), t = document.querySelector('.nav-toggle');
          const r = nl.getBoundingClientRect(); const cs = getComputedStyle(nl);
          return {navDisplay: cs.display, navPosition: cs.position, navRect: {w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), left: Math.round(r.left)},
                  links: [...nl.querySelectorAll('a')].map(a => { const ar = a.getBoundingClientRect(); return {text: a.textContent.trim(), href: a.getAttribute('href'), h: Math.round(ar.height), visible: ar.height > 0 && getComputedStyle(a).display !== 'none'}; }),
                  toggleDisplay: getComputedStyle(t).display, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth}; }""")
        pg.screenshot(path=f"{OUT}/noscript-nav-360.png")
        ctx.close()
        # no-JS on menu page too (presence)
        ctx = browser.new_context(viewport={"width": 360, "height": 900}, java_script_enabled=False); pg = ctx.new_page()
        pg.goto(PAGES["menu"], wait_until="load"); pg.wait_for_timeout(300)
        R["noscript360_menu_navDisplay"] = pg.evaluate("() => getComputedStyle(document.getElementById('site-nav-list')).display")
        ctx.close()

        # ---------- Footer link heights all pages 360 + 1280 ----------
        R["qa04_footer"] = {}
        for pname, url in PAGES.items():
            ctx = browser.new_context(viewport={"width": 360, "height": 900}); pg = ctx.new_page()
            pg.goto(url, wait_until="load"); pg.wait_for_timeout(300)
            R["qa04_footer"][pname] = pg.evaluate("""() => [...document.querySelectorAll('.site-footer a')].map(a => { const r = a.getBoundingClientRect(); return {text: a.textContent.trim().slice(0,45), h: +r.height.toFixed(1), inLi: !!a.closest('li'), inCredits: !!a.closest('.footer-credits')}; })""")
            ctx.close()

        # ---------- srcset selection at 360 with DPR1 and DPR2 contexts (fresh, cache-neutral note) ----------
        for label, dpr in (("dpr1", 1), ("dpr2", 2)):
            ctx = browser.new_context(viewport={"width": 360, "height": 900}, device_scale_factor=dpr); pg = ctx.new_page()
            pg.goto(PAGES["index"], wait_until="load"); pg.wait_for_timeout(500)
            R[f"srcset360_{label}"] = pg.evaluate("""() => { const im = document.querySelector('.hero-media img'); const r = im.getBoundingClientRect();
              return {currentSrc: im.currentSrc, naturalW: im.naturalWidth, renderedW: Math.round(r.width), renderedH: Math.round(r.height), srcset: im.getAttribute('srcset'), sizes: im.getAttribute('sizes'), dpr: window.devicePixelRatio}; }""")
            ctx.close()
        # menu/contact hero srcset at 360 dpr1
        R["srcset360_heroes"] = {}
        for pname in ("menu", "contact"):
            ctx = browser.new_context(viewport={"width": 360, "height": 900}); pg = ctx.new_page()
            pg.goto(PAGES[pname], wait_until="load"); pg.wait_for_timeout(500)
            R["srcset360_heroes"][pname] = pg.evaluate("""() => { const im = document.querySelector('img'); const r = im.getBoundingClientRect();
              return {currentSrc: im.currentSrc, naturalW: im.naturalWidth, renderedW: Math.round(r.width), renderedH: Math.round(r.height), srcset: im.getAttribute('srcset')}; }""")
            ctx.close()

        browser.close()
except Exception as e:
    R["errors"].append({"where": "top-level", "err": str(e), "tb": traceback.format_exc()})

# file weights
import pathlib
weights = {}
for f in ["index.html","menu.html","contact.html","assets/tokens.css","assets/styles.css","assets/site.js"]:
    weights[f] = pathlib.Path("/workspaces/newproject", f).stat().st_size
imgw = {}
for p in sorted(pathlib.Path("/workspaces/newproject/assets/img").glob("*")):
    imgw[p.name] = p.stat().st_size
R["fileWeights"] = {**weights, "images": imgw, "imagesTotal": sum(imgw.values())}
with open(f"{OUT}/qa-recheck-results.json", "w") as fh:
    json.dump(R, fh, indent=1)
print(json.dumps({"contrast": R["contrast"], "errors": R["errors"],
                  "qa01dark": R.get("qa01_darkFocus_menu360_viaTab"),
                  "steamNormal": R.get("steamNormal"), "steamReduced": R.get("steamReduced"),
                  "srcset360_dpr1": R.get("srcset360_dpr1"), "noscript": R.get("noscript360_index"),
                  "formValidMailtos": R.get("formValid", {}).get("mailtosCaptured"),
                  "qa05_360": R.get("qa05_360_index"), "qa03_360": R.get("qa03_360_index")}, indent=1))
print("DONE written", f"{OUT}/qa-recheck-results.json")
