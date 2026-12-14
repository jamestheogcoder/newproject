import json, os, sys
sys.path.insert(0,"/tmp/opencode/qa-pylibs"); os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", os.path.expanduser("~/.cache/ms-playwright"))
from playwright.sync_api import sync_playwright
BASE="http://127.0.0.1:8124"; SHOTS="/workspaces/newproject/reports/shots"
out={}
with sync_playwright() as p:
    b=p.chromium.launch(headless=True, args=["--no-sandbox"])
    # LCP/CLS with buffered observer injected before nav via add_init_script
    ctx=b.new_context(viewport={"width":1280,"height":900})
    pg=ctx.new_page()
    pg.add_init_script("""() => { window.__lcp=0; window.__cls=0; try{ new PerformanceObserver(l=>{for(const e of l.getEntries()){ if(e.startTime>window.__lcp) window.__lcp=e.startTime; }}).observe({type:'largest-contentful-paint',buffered:true}); new PerformanceObserver(l=>{for(const e of l.getEntries()){ if(!e.hadRecentInput) window.__cls+=e.value; }}).observe({type:'layout-shift',buffered:true}); }catch(e){ window.__perfErr=String(e);} }""")
    pg.goto(BASE+"/index.html", wait_until="networkidle"); pg.wait_for_timeout(1500)
    out["home_perf_1280"]=pg.evaluate("()=>({lcp_ms:window.__lcp, cls:window.__cls, err:window.__perfErr||null})")
    # dark-section focus: focus btn-light via keyboard simulation - focus() then check computed, and screenshot; also Tab many times is slow, use element.focus + matches? Keyboard Tab to closing buttons: press Tab until text 'See the menu' in .close
    pg.locator(".close .btn-light").scroll_into_view_if_needed()
    pg.locator(".close .btn-light").focus(); pg.wait_for_timeout(300)
    out["dark_focus_focusMethod"]=pg.evaluate("()=>{const a=document.activeElement; const cs=getComputedStyle(a); return {text:a.textContent.trim(), fv:a.matches(':focus-visible'), outline:cs.outlineWidth+' '+cs.outlineStyle+' '+cs.outlineColor, bg:cs.backgroundColor, color:cs.color}}")
    pg.screenshot(path=f"{SHOTS}/interaction-dark-focus-programmatic.png")
    # true keyboard: from body end? Reload, then press Tab repeatedly up to 40 recording when in .close
    pg.goto(BASE+"/index.html", wait_until="networkidle")
    found=None
    for i in range(45):
        pg.keyboard.press("Tab"); pg.wait_for_timeout(60)
        info=pg.evaluate("()=>{const a=document.activeElement; if(!a||!a.closest) return null; const inClose=!!a.closest('.close'); if(!inClose) return null; const cs=getComputedStyle(a); return {text:a.textContent.trim().slice(0,40), fv:a.matches(':focus-visible'), ow:cs.outlineWidth, os:cs.outlineStyle, oc:cs.outlineColor}}")
        if info:
            found={"tab_index":i+1, **info}; break
    out["dark_focus_keyboard"]=found
    pg.screenshot(path=f"{SHOTS}/interaction-dark-focus-keyboard.png")
    ctx.close()

    # anchors, skip link, internal ids
    ctx=b.new_context(viewport={"width":360,"height":800})
    pg=ctx.new_page(); pg.goto(BASE+"/index.html", wait_until="networkidle")
    pg.keyboard.press("Tab"); pg.wait_for_timeout(150)
    skip_before=pg.evaluate("()=>{const e=document.querySelector('.skip-link'); const r=e.getBoundingClientRect(); return {top:r.top,left:r.left,width:r.width,height:r.height, text:e.textContent}}")
    pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
    out["skip_link"]={"focused_rect":skip_before, "after_enter_url":pg.url, "main_focus_or_scrollY":pg.evaluate("()=>({sy:window.scrollY, hash:location.hash, activeTag:document.activeElement.tagName})")}
    # anchor links on menu/contact
    for name,url,sel in [("menu_hot_teas","/menu.html","a[href='#hot-teas']"),("contact_message_anchor","/contact.html","a[href='#message']")]:
        pg.goto(BASE+url, wait_until="networkidle")
        pg.locator(sel).first.click(); pg.wait_for_timeout(400)
        out[name]=pg.evaluate("()=>({url:location.href, sy:window.scrollY, hash:location.hash})")
    # menu-open overflow at 360
    pg.goto(BASE+"/index.html", wait_until="networkidle")
    pg.locator(".nav-toggle").click(); pg.wait_for_timeout(300)
    out["menu_open_360_overflow"]=pg.evaluate("()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,iw:window.innerWidth, navRect:(()=>{const r=document.querySelector('#site-nav-list').getBoundingClientRect(); return {left:r.left,right:r.right,top:r.top,width:r.width}})()})")
    # clipped controls check all pages 360: interactive elements with rect outside viewport horizontally or zero size while visible
    clipped={}
    for nm,url in [("index","/index.html"),("menu","/menu.html"),("contact","/contact.html")]:
        pg.goto(BASE+url, wait_until="networkidle"); pg.wait_for_timeout(400)
        clipped[nm]=pg.evaluate("""()=>{const bad=[]; document.querySelectorAll('a,button,input,textarea,summary').forEach(el=>{const r=el.getBoundingClientRect(); const cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden') return; if(r.width===0||r.height===0) return; if(r.right>window.innerWidth+1||r.left<-1){bad.push({tag:el.tagName,text:(el.textContent||'').trim().slice(0,40),left:Math.round(r.left),right:Math.round(r.right)})}}); return bad;}""")
    out["clipped_controls_360"]=clipped
    # form partial: only name filled -> focus to contact (first bad), group checkbox mailto subject
    pg.goto(BASE+"/contact.html", wait_until="networkidle")
    pg.fill("#field-name","QA Tester")
    pg.locator("#message-form button[type=submit]").click(); pg.wait_for_timeout(400)
    out["form_partial_name_only"]=pg.evaluate("()=>({activeId:document.activeElement.id, contactErr:document.getElementById('field-contact-error').textContent, msgErr:document.getElementById('field-message-error').textContent, status:document.getElementById('form-status').textContent})")
    # clear errors on input: type in contact should clear its error (listening input)
    pg.fill("#field-contact","qa@example.com"); pg.wait_for_timeout(200)
    out["form_input_clears_error"]=pg.evaluate("()=>({contactErr:document.getElementById('field-contact-error').textContent, contactInvalid:document.getElementById('field-contact').getAttribute('aria-invalid')})")
    pg.fill("#field-message","Group of ten please."); pg.check("#field-group")
    fails=[]
    pg.on("requestfailed", lambda r: fails.append(r.url))
    pg.locator("#message-form button[type=submit]").click(); pg.wait_for_timeout(1000)
    out["form_group_valid"]={"status":pg.locator("#form-status").inner_text(), "mailto_failed_urls":fails}
    ctx.close()
    b.close()
print(json.dumps(out,indent=2))
json.dump(out, open(f"{SHOTS}/qa-results2.json","w"), indent=2)
