"""Real DOM/CSS bounding-box regression test, without loading the WebGL scene.

Run with Python Playwright and a Chromium installation (HUD_CHROME may point to
an existing Chrome/Chromium executable). The actual HTML and inline fullscreen
handler are used; only the game module and service worker are bypassed.
"""
import itertools
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CONTROLS = ["radar","sprint","crouch","jump","stick","audio","whistle","torch","mapBtn","pause","tally","belongings","trafficLoot","inventoryBtn","beacon","terrace"]
MOBILE_SIZES = [
    (360, 640, (0, 0, 0, 0)),
    (390, 844, (0, 47, 0, 34)),
    (412, 915, (0, 24, 0, 24)),
    (640, 360, (0, 0, 0, 0)),
    (844, 390, (44, 0, 44, 21)),
    (915, 412, (0, 0, 0, 24)),
    (844, 300, (0, 0, 0, 16)),  # Chrome browser bars visible
    (740, 250, (40, 0, 40, 18)),
    (568, 240, (24, 0, 24, 16)),
    (320, 480, (0, 0, 0, 16)),
    (360, 360, (0, 10, 0, 10)),
    (320, 240, (0, 0, 0, 0)),
    (360, 260, (0, 0, 0, 0)),
    (480, 320, (0, 0, 0, 0)),
    (640, 240, (0, 0, 0, 0)),
    (873, 300, (0, 0, 0, 0)),
    (1280, 500, (0, 0, 0, 0)),
]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def overlaps(a, b):
    return (min(a["right"], b["right"]) - max(a["left"], b["left"]) > .1
            and min(a["bottom"], b["bottom"]) - max(a["top"], b["top"]) > .1)


def setup_page(context, url):
    page = context.new_page()
    # This tests production CSS/markup and the menu script, not GPU performance.
    page.route("**/street/main.js?*", lambda route: route.fulfill(
        status=200, content_type="application/javascript", body=""))
    page.goto(url)
    return page


def playing(page, safe=(0, 0, 0, 0)):
    page.evaluate("""safe=>{
        const r=document.documentElement;
        ['left','top','right','bottom'].forEach((key,i)=>
            r.style.setProperty('--safe-'+key,safe[i]+'px'));
        document.body.classList.add('ready','playing','started','mode-openworld');
        for(const id of ['radar','pause','shopBtn','trafficLoot','inventoryBtn','beacon','terrace'])document.getElementById(id).hidden=false;
        document.getElementById('next').textContent='QUICK RELOAD · 3/6';
        document.getElementById('objective').textContent='L20 · WAVE 10/10 · ★ HEADSHOTS 20/20';
        document.getElementById('weapon').textContent='SHOTGUN';
        document.getElementById('beacon').textContent='SIGNAL 20';
        document.getElementById('terrace').textContent='CLIMB';
    }""", safe)


def boxes(page):
    return page.evaluate("""ids=>Object.fromEntries(ids.flatMap(id=>{
      const el=document.getElementById(id),r=el.getBoundingClientRect();
      return r.width&&r.height&&getComputedStyle(el).visibility!=='hidden'?
          [[id,{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}]]:[];
    }))""", CONTROLS)


def verify(page, width, height, safe, mobile):
    playing(page, safe)
    rects = boxes(page)
    tag = f"{width}×{height} safe={safe}"
    required = set(CONTROLS) if mobile else set(CONTROLS)-{"fire","aim","sprint","crouch","jump","stick"}
    assert required <= rects.keys(), (tag, "missing", required-rects.keys())
    if not mobile:
        assert not ({"fire","aim","sprint","crouch","jump","stick"} & rects.keys()), tag
    for (name, a), (other, b) in itertools.combinations(rects.items(), 2):
        assert not overlaps(a, b), (tag, name, other, a, b)
    for name, a in rects.items():
        left, top, right, bottom = safe
        assert a["left"] >= left-.1 and a["top"] >= top-.1, (tag, name, a)
        assert a["right"] <= width-right+.1 and a["bottom"] <= height-bottom+.1, (tag, name, a)
    if mobile:
        assert rects["radar"]["top"] >= rects["pause"]["bottom"]+4, tag
        assert rects["radar"]["width"] <= 72.1, tag
        assert page.locator("#radar").evaluate("el=>getComputedStyle(el).pointerEvents") == "none", tag
        assert rects["sprint"]["bottom"] <= rects["stick"]["top"]-4, tag
        assert rects["crouch"]["bottom"] <= rects["stick"]["top"]-4, tag
        assert rects["tally"]["bottom"] <= rects["sprint"]["top"]-4, tag
    for control in ("fire","aim","weapon","reload","shopBtn","reticle"):
        assert not page.locator("#"+control).is_visible(), (tag,control)
    if mobile:
        # Real hit testing also catches invisible overlay layers stealing taps.
        covered = page.evaluate("""rects=>Object.entries(rects)
            .filter(([id])=>id!=='radar'&&id!=='tally'&&id!=='belongings')
            .filter(([id,r])=>!document.getElementById(id).contains(
                 document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)))
            .map(([id])=>id)""", rects)
        assert not covered, (tag, "blocked touch targets", covered)
    for armed in ("melee","gun"):
        page.evaluate("""kind=>{
          document.body.classList.add('armed');
          document.body.classList.toggle('gun-armed',kind==='gun');
          document.getElementById('weaponGuide').hidden=false;
          document.getElementById('scopeBtn').hidden=kind!=='gun';
          document.getElementById('scopeBtn').textContent='SCOPE · THERMAL';
          document.getElementById('weaponDistance').textContent='VETTUKATHI · 110 m';
        }""",armed)
        ids=CONTROLS+["fire","aim","reload","weaponGuide","scopeBtn"]
        active=page.evaluate("""ids=>Object.fromEntries(ids.flatMap(id=>{
          const r=document.getElementById(id).getBoundingClientRect();
          return r.width&&r.height?[[id,{left:r.left,top:r.top,right:r.right,bottom:r.bottom}]]:[]
        }))""",ids)
        for (name,a),(other,b) in itertools.combinations(active.items(),2):
            assert not overlaps(a,b),(tag,armed,name,other,a,b)
        if mobile:
            assert "fire" in active,(tag,armed)
        assert ("scopeBtn" in active)==(armed=="gun"),(tag,armed)
        for name,a in active.items():
            left,top,right,bottom=safe
            assert a["left"]>=left-.1 and a["right"]<=width-right+.1 and a["top"]>=top-.1 and a["bottom"]<=height-bottom+.1,(tag,armed,name,a)
        if mobile:
            covered=page.evaluate("""rects=>Object.entries(rects)
              .filter(([id])=>!['radar','tally','belongings','weaponGuide'].includes(id))
              .filter(([id,r])=>!document.getElementById(id).contains(
                document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)))
              .map(([id])=>id)""",active)
            assert not covered,(tag,armed,"blocked touch targets",covered)
    page.evaluate("document.body.classList.remove('armed','gun-armed');document.getElementById('weaponGuide').hidden=true;document.getElementById('scopeBtn').hidden=true")
    print("PASS", tag, "mobile" if mobile else "desktop", flush=True)


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as p:
        opts = {"headless": True, "args": ["--no-sandbox"]}
        if os.environ.get("HUD_CHROME"):
            opts["executable_path"] = os.environ["HUD_CHROME"]
        browser = p.chromium.launch(**opts)
        # Use the same open page for rotation and browser-toolbar-height changes.
        ctx = browser.new_context(viewport={"width":360,"height":640},
                                  is_mobile=True, has_touch=True, service_workers="block")
        page = setup_page(ctx, url)
        for width,height,safe in MOBILE_SIZES:
            page.set_viewport_size({"width":width,"height":height})
            verify(page,width,height,safe,True)
        ctx.close()
        ctx = browser.new_context(viewport={"width":1280,"height":720}, service_workers="block")
        page = setup_page(ctx,url)
        for width,height in [(1280,720),(960,540),(1920,1080)]:
            page.set_viewport_size({"width":width,"height":height})
            verify(page,width,height,(0,0,0,0),False)
        ctx.close()
        # Check the real fullscreen button, including removal of fullscreen.
        ctx = browser.new_context(viewport={"width":390,"height":844},
                                  is_mobile=True,has_touch=True,service_workers="block")
        page = setup_page(ctx, url)
        page.locator("#fullscreenBtn").click()
        page.wait_for_function("!!document.fullscreenElement")
        assert page.locator("#fullscreenLabel").inner_text()=="EXIT FULLSCREEN"
        page.locator("#fullscreenBtn").click()
        page.wait_for_function("!document.fullscreenElement")
        assert page.locator("#fullscreenLabel").inner_text()=="FULLSCREEN"
        # Pause uses the same menu control.
        page.evaluate("document.body.classList.add('started')")
        assert page.locator("#fullscreenBtn").is_visible()
        ctx.close()
        print("PASS fullscreen enter, exit, and pause menu", flush=True)
        # Exercise unavailable/rejected Safari-style fullscreen without a fake success.
        for script in [
            "Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;",
            "Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Unsupported'));",
            "Element.prototype.requestFullscreen=()=>undefined;"
        ]:
            ctx = browser.new_context(viewport={"width":390,"height":844},
                                      is_mobile=True,has_touch=True,service_workers="block")
            ctx.add_init_script(script)
            page = setup_page(ctx,url)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.locator("#fullscreenBtn").click()
            page.locator("#fullscreenHint").wait_for(state="visible",timeout=5000)
            assert "Add to Home Screen" in page.locator("#fullscreenHint").inner_text()
            assert not errors,errors
            ctx.close()
        print("PASS unsupported, rejected and silent fullscreen: Add to Home Screen hint", flush=True)
        # Simulate an older browser lacking dvh while the visible viewport changes.
        ctx = browser.new_context(viewport={"width":640,"height":360},
                                  is_mobile=True,has_touch=True,service_workers="block")
        ctx.add_init_script("""const supports=CSS.supports.bind(CSS);
            CSS.supports=(...args)=>args.join(':')==='height:100dvh'?false:supports(...args);""")
        page=setup_page(ctx,url)
        page.wait_for_function("document.documentElement.style.getPropertyValue('--hud-h')==='360px'")
        page.set_viewport_size({"width":640,"height":270})
        page.wait_for_function("document.documentElement.style.getPropertyValue('--hud-h')==='270px'")
        verify(page,640,270,(0,0,0,0),True)
        ctx.close()
        print("PASS older browser visible-height fallback",flush=True)
        browser.close()
    server.shutdown()


if __name__=="__main__":
    main()
