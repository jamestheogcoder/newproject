import json, os, sys
sys.path.insert(0,"/tmp/opencode/qa-pylibs"); os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", os.path.expanduser("~/.cache/ms-playwright"))
from playwright.sync_api import sync_playwright
out={}
with sync_playwright() as p:
    b=p.chromium.launch(headless=True, args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":360,"height":800}); pg=ctx.new_page()
    for nm,url in [("menu","/menu.html"),("contact","/contact.html")]:
        pg.goto("http://127.0.0.1:8124"+url, wait_until="networkidle")
        t=pg.locator(".nav-toggle"); before={"aria":t.get_attribute("aria-expanded"),"text":t.inner_text(),"visible":t.is_visible()}
        t.click(); pg.wait_for_timeout(250)
        opened={"aria":t.get_attribute("aria-expanded"),"text":t.inner_text(),"nav":pg.locator("#site-nav-list").is_visible()}
        pg.keyboard.press("Escape"); pg.wait_for_timeout(250)
        closed={"aria":t.get_attribute("aria-expanded"),"text":t.inner_text(),"nav":pg.locator("#site-nav-list").is_visible(),"focused":pg.evaluate("()=>document.activeElement.className")}
        out[nm]={"before":before,"opened":opened,"after_escape":closed}
    ctx.close(); b.close()
print(json.dumps(out,indent=2))
