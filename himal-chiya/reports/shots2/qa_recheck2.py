#!/usr/bin/env python3
import json, sys, traceback
sys.path.insert(0, "/tmp/opencode/qa-pylibs")
from playwright.sync_api import sync_playwright
BASE="http://127.0.0.1:8125"; OUT="/workspaces/newproject/reports/shots2"
R={}
try:
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True)
  # naturalWidth anomaly investigation
  ctx=b.new_context(viewport={"width":360,"height":900}); pg=ctx.new_page()
  pg.goto(BASE+"/index.html", wait_until="load"); pg.wait_for_timeout(400)
  R["natural_probe"]=pg.evaluate("""async () => {
    const out={};
    const urls=['assets/img/hero-tea-640.jpg','assets/img/hero-tea.jpg','assets/img/cup-top-600.jpg','assets/img/cup-top.jpg','assets/img/lake-sunset.jpg'];
    for (const u of urls){ const im=new Image(); im.src=u; await im.decode().catch(()=>{}); out[u]={naturalW:im.naturalWidth,naturalH:im.naturalHeight,complete:im.complete}; }
    const hero=document.querySelector('.hero-media img');
    out.heroImg={naturalW:hero.naturalWidth,naturalH:hero.naturalHeight,currentSrc:hero.currentSrc.split('/').pop()};
    out.viewport={w:innerWidth,dpr:devicePixelRatio};
    return out; }""")
  # lake-hills scroll decode
  pg.locator('img[src*="lake-hills"]').scroll_into_view_if_needed(); pg.wait_for_timeout(1200)
  R["lake_hills_after_scroll"]=pg.evaluate("""() => { const im=document.querySelector('img[src*="lake-hills"]'); return {complete:im.complete,naturalW:im.naturalWidth,naturalH:im.naturalHeight,currentSrc:im.currentSrc}; }""")
  pg.locator('img[src*="lake-hills"]').screenshot(path=f"{OUT}/qa-lake-hills-loaded-360.png")
  ctx.close()

  # footer li vs anchor geometry 360
  ctx=b.new_context(viewport={"width":360,"height":900}); pg=ctx.new_page()
  pg.goto(BASE+"/index.html", wait_until="load"); pg.wait_for_timeout(300)
  R["footer_geometry_360"]=pg.evaluate("""() => [...document.querySelectorAll('.site-footer li')].map(li=>{ const a=li.querySelector('a'); const lr=li.getBoundingClientRect(), ar=a?a.getBoundingClientRect():null;
    return {text:(a?a.textContent:li.textContent).trim().slice(0,40), liH:+lr.height.toFixed(1), aH: ar?+ar.height.toFixed(1):null, aW: ar?Math.round(ar.width):null,
            liPad: getComputedStyle(li).paddingTop+'/'+getComputedStyle(li).paddingBottom, aDisplay: a?getComputedStyle(a).display:null}; })""")
  # QA03 better crop: scroll hero into view incl caption, screenshot region
  pg.locator('.hero-media').scroll_into_view_if_needed(); pg.wait_for_timeout(300)
  pg.screenshot(path=f"{OUT}/qa03-hero-caption-360.png")
  R["qa03_360_detail"]=pg.evaluate("""() => { const hf=document.querySelector('.hero-frame'), cap=document.querySelector('.hero-media figcaption');
    const a=hf.getBoundingClientRect(), c=cap.getBoundingClientRect(); const ins=getComputedStyle(hf,'::after').inset;
    // inset shorthand computed: top right bottom left
    return {inset:ins, frameBottom:Math.round(a.bottom), captionTop:Math.round(c.top), gap:Math.round(c.top-a.bottom)}; }""")
  ctx.close()
  ctx=b.new_context(viewport={"width":1280,"height":1000}); pg=ctx.new_page()
  pg.goto(BASE+"/index.html", wait_until="load"); pg.wait_for_timeout(300)
  pg.locator('.hero-media').scroll_into_view_if_needed(); pg.wait_for_timeout(300)
  pg.screenshot(path=f"{OUT}/qa03-hero-caption-1280.png")
  R["qa03_1280_detail"]=pg.evaluate("""() => { const hf=document.querySelector('.hero-frame'), cap=document.querySelector('.hero-media figcaption');
    const a=hf.getBoundingClientRect(), c=cap.getBoundingClientRect();
    return {inset:getComputedStyle(hf,'::after').inset, frameBottom:Math.round(a.bottom), captionTop:Math.round(c.top), gap:Math.round(c.top-a.bottom), captionText:cap.textContent.trim()}; }""")
  ctx.close()
  b.close()
except Exception as e:
 R["error"]=str(e); R["tb"]=traceback.format_exc()
open(f"{OUT}/qa-recheck-results2.json","w").write(json.dumps(R,indent=1))
print(json.dumps(R,indent=1))
