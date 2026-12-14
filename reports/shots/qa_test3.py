import json, os, sys
sys.path.insert(0,"/tmp/opencode/qa-pylibs"); os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", os.path.expanduser("~/.cache/ms-playwright"))
from playwright.sync_api import sync_playwright
BASE="http://127.0.0.1:8124"; SHOTS="/workspaces/newproject/reports/shots"
out={}
with sync_playwright() as p:
    b=p.chromium.launch(headless=True, args=["--no-sandbox"])
    for label,w in [("1280",1280),("360",360)]:
        ctx=b.new_context(viewport={"width":w,"height":900})
        pg=ctx.new_page()
        pg.add_init_script("window.__lcpEntries=[]; window.__cls=0; try{ new PerformanceObserver(function(l){ l.getEntries().forEach(function(e){ window.__lcpEntries.push({startTime:e.startTime, size:e.size, element:e.element?e.element.tagName+' '+(e.element.className||''):''});});}).observe({type:'largest-contentful-paint',buffered:true}); new PerformanceObserver(function(l){ l.getEntries().forEach(function(e){ if(!e.hadRecentInput) window.__cls+=e.value;});}).observe({type:'layout-shift',buffered:true}); }catch(e){window.__perfErr=String(e)}")
        t={}
        pg.goto(BASE+"/index.html", wait_until="networkidle"); pg.wait_for_timeout(2000)
        out[f"home_{label}"]=pg.evaluate("()=>({lcp:window.__lcpEntries, cls:window.__cls, err:window.__perfErr||null, entriesLcp: performance.getEntriesByType('largest-contentful-paint').map(e=>e.startTime), entriesCls: performance.getEntriesByType('layout-shift').reduce((s,e)=>s+(e.hadRecentInput?0:e.value),0)})")
        ctx.close()
    b.close()
print(json.dumps(out,indent=2)); json.dump(out,open(f"{SHOTS}/qa-results3.json","w"),indent=2)
