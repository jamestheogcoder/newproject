import json, os, sys
sys.path.insert(0,"/tmp/opencode/qa-pylibs"); os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", os.path.expanduser("~/.cache/ms-playwright"))
from playwright.sync_api import sync_playwright
BASE="http://127.0.0.1:8124"
out={}
with sync_playwright() as p:
    b=p.chromium.launch(headless=True, args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":360,"height":800}); pg=ctx.new_page()
    for nm,url in [("index","/index.html"),("menu","/menu.html"),("contact","/contact.html")]:
        pg.goto(BASE+url, wait_until="networkidle")
        out[nm]={
          "year": pg.locator("#year").inner_text(),
          "aria_current": pg.evaluate("()=>Array.from(document.querySelectorAll('[aria-current]')).map(e=>e.textContent.trim()+'->'+e.getAttribute('href'))"),
          "small_targets": pg.evaluate("""()=>{const small=[]; document.querySelectorAll('a,button,input,textarea,summary').forEach(el=>{const r=el.getBoundingClientRect(); const cs=getComputedStyle(el); if(cs.display==='none')return; if(r.width>0&&(r.height<24||r.width<24)&&el.offsetParent!==null){small.push({tag:el.tagName,id:el.id||'',text:(el.textContent||'').trim().slice(0,30),w:Math.round(r.width),h:Math.round(r.height)})}}); return small;}"""),
          "toggle_rect": pg.evaluate("()=>{const e=document.querySelector('.nav-toggle'); const r=e.getBoundingClientRect(); return {w:r.width,h:r.height}}") if nm=="index" else None,
        }
    # open menu target heights
    pg.goto(BASE+"/index.html", wait_until="networkidle"); pg.locator(".nav-toggle").click(); pg.wait_for_timeout(200)
    out["mobile_open_nav_targets"]=pg.evaluate("()=>Array.from(document.querySelectorAll('#site-nav-list a')).map(a=>{const r=a.getBoundingClientRect(); return {text:a.textContent.trim(),w:Math.round(r.width),h:Math.round(r.height)}})")
    ctx.close(); b.close()
print(json.dumps(out,indent=2)); json.dump(out,open("/workspaces/newproject/reports/shots/qa-results4.json","w"),indent=2)
