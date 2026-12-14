import json, os, sys, traceback
sys.path.insert(0, "/tmp/opencode/qa-pylibs")
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", os.path.expanduser("~/.cache/ms-playwright"))
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8124"
SHOTS = "/workspaces/newproject/reports/shots"
PAGES = [("index","/index.html"),("menu","/menu.html"),("contact","/contact.html")]
WIDTHS = [360,430,768,1280,1440]
results = {"widths":{}, "interactions":{}, "console":[], "network":[], "headings":{}, "images":{}, "timing":{}, "links":[]}

def overflow_js():
    return """() => {
      const de=document.documentElement;
      const over=[];
      document.querySelectorAll('*').forEach(el=>{
        const r=el.getBoundingClientRect();
        if(r.width && (r.right>window.innerWidth+1 || r.left< -1)){
          // ignore sticky/absolute nav when closed? report all
          over.push({tag:el.tagName, cls:el.className&&el.className.baseVal!==undefined?String(el.className.baseVal):String(el.className||''), left:Math.round(r.left), right:Math.round(r.right), w:Math.round(r.width), text:(el.textContent||'').trim().slice(0,60)});
        }
      });
      return {innerWidth:window.innerWidth, clientWidth:de.clientWidth, scrollWidth:de.scrollWidth, bodyScrollWidth:document.body.scrollWidth, overflowCount:over.length, overflow:over.slice(0,20)};
    }"""

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--no-sandbox"])
    # --- width sweep ---
    for name,path in PAGES:
        results["widths"][name]={}
        results["headings"][name]={}
        for w in WIDTHS:
            ctx = browser.new_context(viewport={"width":w,"height":900})
            page = ctx.new_page()
            errs=[]; net=[]
            page.on("console", lambda m, errs=errs: errs.append(f"{m.type}: {m.text}") if m.type in ("error","warning") else None)
            page.on("pageerror", lambda e, errs=errs: errs.append(f"pageerror: {e}"))
            page.on("requestfailed", lambda r, net=net: net.append(f"FAILED {r.url} {r.failure}"))
            page.on("response", lambda r, net=net: net.append(f"{r.status} {r.url}") if r.status>=400 else None)
            try:
                page.goto(BASE+path, wait_until="networkidle", timeout=30000)
            except Exception as e:
                errs.append(f"goto: {e}")
            try: page.wait_for_timeout(600)
            except: pass
            data = page.evaluate(overflow_js())
            # headings once per page
            if w==1280:
                heads = page.evaluate("""() => Array.from(document.querySelectorAll('h1,h2,h3,h4')).map(e=>({lvl:e.tagName,text:e.textContent.trim().slice(0,80)}))""")
                results["headings"][name]={"h1":page.locator("h1").count(), "headings":heads,
                    "title":page.title(),
                    "images": page.evaluate("""() => Array.from(document.images).map(i=>({src:i.getAttribute('src'), alt:i.getAttribute('alt'), nw:i.naturalWidth, nh:i.naturalHeight, complete:i.complete, loading:i.loading}))"""),
                    "links": page.evaluate("""() => Array.from(document.querySelectorAll('a')).map(a=>({href:a.getAttribute('href'), text:a.textContent.trim().slice(0,50)}))"""),
                    "timing": page.evaluate("""() => { const n=performance.getEntriesByType('navigation')[0]; const r={}; if(n){r.responseEnd=n.responseEnd; r.domContentLoaded=n.domContentLoadedEventEnd; r.load=n.loadEventEnd; r.transferSize=n.transferSize; r.encodedBodySize=n.encodedBodySize;} try{r.resources=performance.getEntriesByType('resource').map(e=>({name:e.name.split('/').slice(-2).join('/'), transfer:e.transferSize, encoded:e.encodedBodySize, initiator:e.initiatorType}))}catch(e){} return r;}"""),
                }
            data["console"] = errs; data["net"]=net
            results["widths"][name][str(w)]=data
            shot=f"{SHOTS}/{name}-{w}.png"
            page.screenshot(path=shot, full_page=False)
            # full page at 360 and 1280 for visual proof
            if w in (360,1280):
                page.screenshot(path=f"{SHOTS}/{name}-{w}-full.png", full_page=True)
            ctx.close()
    # --- interactions at 360 ---
    ctx = browser.new_context(viewport={"width":360,"height":800})
    page = ctx.new_page()
    console_all=[]; net_all=[]
    page.on("console", lambda m: console_all.append(f"{m.type}: {m.text}"))
    page.on("pageerror", lambda e: console_all.append(f"pageerror: {e}"))
    page.on("requestfailed", lambda r: net_all.append(f"FAILED {r.url} {r.failure}"))
    page.on("response", lambda r: net_all.append(f"{r.status} {r.url}") if r.status>=400 else None)
    inter = results["interactions"]

    # Mobile menu on home
    page.goto(BASE+"/index.html", wait_until="networkidle")
    toggle = page.locator(".nav-toggle")
    inter["menu_initial"] = {"visible": toggle.is_visible(), "aria": toggle.get_attribute("aria-expanded"), "text": toggle.inner_text(), "nav_visible": page.locator("#site-nav-list").is_visible()}
    toggle.click(); page.wait_for_timeout(300)
    inter["menu_after_open_click"] = {"aria": toggle.get_attribute("aria-expanded"), "text": toggle.inner_text(), "nav_visible": page.locator("#site-nav-list").is_visible(), "header_class": page.locator(".site-header").get_attribute("class")}
    page.screenshot(path=f"{SHOTS}/interaction-menu-open-360.png")
    # Escape
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    focused = page.evaluate("() => document.activeElement ? (document.activeElement.className||document.activeElement.tagName) + '|' + (document.activeElement.textContent||'').trim().slice(0,40) : 'none'")
    inter["menu_after_escape"] = {"aria": toggle.get_attribute("aria-expanded"), "text": toggle.inner_text(), "nav_visible": page.locator("#site-nav-list").is_visible(), "focused": focused}
    # toggle again via keyboard Enter (focus toggle first)
    toggle.focus(); page.keyboard.press("Enter"); page.wait_for_timeout(300)
    inter["menu_after_keyboard_enter_on_toggle"] = {"aria": toggle.get_attribute("aria-expanded"), "text": toggle.inner_text(), "nav_visible": page.locator("#site-nav-list").is_visible()}
    page.keyboard.press("Escape"); page.wait_for_timeout(200)

    # Nav link navigation (desktop context for reliability + mobile open menu click)
    # mobile: open then click Menu
    toggle.click(); page.wait_for_timeout(200)
    page.locator("#site-nav-list a[href='menu.html']").click()
    page.wait_for_load_state("networkidle"); page.wait_for_timeout(400)
    inter["nav_mobile_menu_to_menu"] = {"url": page.url, "title": page.title(), "h1": page.locator("h1").inner_text() if page.locator("h1").count() else None}
    # back home via nav (desktop width context new page)
    ctx2 = browser.new_context(viewport={"width":1280,"height":900})
    p2 = ctx2.new_page()
    p2.goto(BASE+"/menu.html", wait_until="networkidle")
    inter["desktop_toggle_visible_menu_page"] = p2.locator(".nav-toggle").is_visible()
    p2.locator("#site-nav-list a[href='contact.html']").click(); p2.wait_for_load_state("networkidle")
    inter["nav_desktop_menu_to_contact"] = {"url":p2.url,"title":p2.title(),"h1":p2.locator("h1").inner_text()}
    p2.locator("#site-nav-list a[href='index.html']").click(); p2.wait_for_load_state("networkidle")
    inter["nav_desktop_contact_to_home"] = {"url":p2.url,"title":p2.title(),"h1":p2.locator("h1").inner_text()}
    # details on home
    det = p2.locator("details").first
    inter["details_before"] = {"count":p2.locator("details").count(), "open":det.get_attribute("open"), "answer_visible": det.locator(".answer").is_visible() if det.count() else None}
    det.locator("summary").scroll_into_view_if_needed(); det.locator("summary").click(); p2.wait_for_timeout(300)
    inter["details_after_click"] = {"open_attr":det.evaluate("e=>e.open"), "answer_visible": det.locator(".answer").is_visible(), "answer_text": det.locator(".answer").inner_text() if det.locator(".answer").count() else None}
    det.locator("summary").click(); p2.wait_for_timeout(200)
    inter["details_after_second_click"] = {"open_attr":det.evaluate("e=>e.open")}
    # details on menu & contact also
    for nm,url in [("menu","/menu.html"),("contact","/contact.html")]:
        p2.goto(BASE+url, wait_until="networkidle")
        d=p2.locator("details").first
        if d.count():
            d.locator("summary").scroll_into_view_if_needed(); d.locator("summary").click(); p2.wait_for_timeout(250)
            inter[f"details_{nm}"]={"count":p2.locator("details").count(),"open_after_click":d.evaluate("e=>e.open"),"answer_visible":d.locator(".answer").is_visible()}
    ctx2.close()

    # Keyboard Tab sequence on home at 1280 and 360
    for label,w in [("1280",1280),("360b",360)]:
        c = browser.new_context(viewport={"width":w,"height":900})
        pg=c.new_page(); pg.goto(BASE+"/index.html", wait_until="networkidle")
        seq=[]
        for i in range(10):
            pg.keyboard.press("Tab"); pg.wait_for_timeout(120)
            info=pg.evaluate("""()=>{const a=document.activeElement; if(!a||a===document.body) return {tag:'BODY/none'}; const cs=getComputedStyle(a); return {tag:a.tagName, cls:String(a.className||''), text:(a.textContent||a.getAttribute('aria-label')||a.href||'').trim().slice(0,60), href:a.href||'', outlineStyle:cs.outlineStyle, outlineWidth:cs.outlineWidth, outlineColor:cs.outlineColor, matchesFocusVisible: a.matches(':focus-visible')}}""")
            seq.append(info)
        inter[f"tab_sequence_home_{label}"]=seq
        pg.screenshot(path=f"{SHOTS}/interaction-tab-{label}.png")
        # steam animation computed
        steam=pg.evaluate("""()=>{const e=document.querySelector('.steam-path'); if(!e) return null; const cs=getComputedStyle(e); return {animationName:cs.animationName, animationDuration:cs.animationDuration, animationIterationCount:cs.animationIterationCount}}""")
        inter[f"steam_home_{label}"]=steam
        c.close()

    # Contact form at 360
    page.goto(BASE+"/contact.html", wait_until="networkidle")
    page.locator("#message-form").scroll_into_view_if_needed()
    # capture mailto attempts via route + framenavigated + console? Try route interception
    mailto_attempts=[]
    try:
        page.route("mailto:**", lambda route: (mailto_attempts.append(route.request.url), route.abort()))
    except Exception as e:
        inter["mailto_route_error"]=str(e)
    page.on("framenavigated", lambda f: mailto_attempts.append(f"NAV:{f.url}"))
    # empty submit via button click
    page.locator("#message-form button[type=submit]").click(); page.wait_for_timeout(500)
    empty_state = page.evaluate("""()=>({nameErr:document.getElementById('field-name-error').textContent, contactErr:document.getElementById('field-contact-error').textContent, msgErr:document.getElementById('field-message-error').textContent, status:document.getElementById('form-status').textContent, activeId:document.activeElement.id, nameInvalid:document.getElementById('field-name').getAttribute('aria-invalid'), contactInvalid:document.getElementById('field-contact').getAttribute('aria-invalid'), msgInvalid:document.getElementById('field-message').getAttribute('aria-invalid'), url:location.href})""")
    inter["form_empty_submit"]=empty_state
    page.screenshot(path=f"{SHOTS}/interaction-form-empty-360.png")
    # valid submit
    page.fill("#field-name","QA Tester")
    page.fill("#field-contact","qa@example.com")
    page.fill("#field-message","Two milk teas please.")
    # also try monkey-patch location.href capture in addition to route
    patch_result = page.evaluate("""()=>{ try{ window.__mailtoCap=null; let proto=null; return 'patch attempt skipped - location props: '+Object.getOwnPropertyNames(window.location).slice(0,5).join(',');}catch(e){return 'ERR '+e}}""")
    inter["mailto_patch_note"]=patch_result
    page.locator("#message-form button[type=submit]").click(); page.wait_for_timeout(1200)
    valid_state = page.evaluate("""()=>({status:document.getElementById('form-status').textContent, nameErr:document.getElementById('field-name-error').textContent, url:location.href, activeId:document.activeElement.id})""")
    inter["form_valid_submit"]=valid_state
    inter["mailto_attempts_captured"]=mailto_attempts
    page.screenshot(path=f"{SHOTS}/interaction-form-valid-360.png")
    # keyboard Tab reaching form controls on contact
    tabseq=[]
    page.keyboard.press("Control+Home") if False else None
    # focus first field via Tab from top: reload
    page.goto(BASE+"/contact.html", wait_until="networkidle")
    for i in range(14):
        page.keyboard.press("Tab"); page.wait_for_timeout(100)
        info=page.evaluate("""()=>{const a=document.activeElement; if(!a||a===document.body) return {tag:'BODY'}; const cs=getComputedStyle(a); return {tag:a.tagName,id:a.id||'',cls:String(a.className||''),text:(a.textContent||'').trim().slice(0,40), fv:a.matches(':focus-visible'), ow:cs.outlineWidth, os:cs.outlineStyle, oc:cs.outlineColor}}""")
        tabseq.append(info)
    inter["tab_sequence_contact_360"]=tabseq
    ctx.close()

    # Reduced motion emulation
    try:
        ctxr = browser.new_context(viewport={"width":1280,"height":900}, reduced_motion="reduce")
        pr=ctxr.new_page(); pr.goto(BASE+"/index.html", wait_until="networkidle"); pr.wait_for_timeout(300)
        rm=pr.evaluate("""()=>{const e=document.querySelector('.steam-path'); const cs=e?getComputedStyle(e):null; const b=document.querySelector('.btn'); return {steamAnimationName:cs?cs.animationName:null, steamOpacity:cs?cs.opacity:null, steamDuration:cs?cs.animationDuration:null, mediaReduceMatch:matchMedia('(prefers-reduced-motion: reduce)').matches}}""")
        inter["reduced_motion_emulated"]=rm
        ctxr.close()
    except Exception as e:
        inter["reduced_motion_emulated"]={"error":str(e)}
        traceback.print_exc()

    inter["console_all_360session"]=console_all
    inter["network_all_360session"]=net_all
    browser.close()

print(json.dumps(results, indent=2))
with open(f"{SHOTS}/qa-results.json","w") as f: json.dump(results,f,indent=2)
