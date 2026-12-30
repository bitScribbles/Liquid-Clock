"""Browser checks for New Year in the liquid (1.36.0). Run from the repo root, on its own or beside the others:
    python3 checks/newyear.py
Needs the same as check.py. Screenshots go to checks/out/.
"""
import http.server, os, re, socketserver, threading, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(ROOT, "checks", "out"); os.makedirs(S, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer): daemon_threads = True
srv = Srv(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://localhost:{PORT}/"
axe = open(os.path.join(ROOT, "checks", "node_modules", "axe-core", "axe.min.js")).read()
fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)
# play the show at 10 steps a second without waiting for it: frames are asked for by hand
STEP = """window.__go=(a,b)=>{const e=nyEve();for(let x=a;x<=b;x+=.1){const S={};off=e+x*1000-Date.now();NYB&&state().ny&&NYB.step(x,.1,{W:innerWidth,H:innerHeight,cx:innerWidth/2,cy:innerHeight/2,R:.42*Math.min(innerWidth,innerHeight),year:state().ny.year,num:{},calm:CALM.matches});}};0"""
SEE = "x=>{off=nyEve()+x*1000-Date.now()}"

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required'])
    def page(style='{}', **kw):
        c = b.new_context(**{**dict(viewport={"width": 390, "height": 664}, has_touch=True, is_mobile=True), **kw})
        c.add_init_script("try{if(!localStorage.getItem('lc.welcomed')){localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off');localStorage.setItem('lc.style',JSON.stringify(" + style + "))}}catch(e){}")
        g = c.new_page(); g.errs = []; g.on("pageerror", lambda e: g.errs.append(str(e))); g.reqs = []; g.on("request", lambda r: g.reqs.append(r.url)); return g
    pg = page(); pg.goto(URL); pg.wait_for_timeout(1200)
    see = lambda x: pg.evaluate(f"(({SEE})({x}),state())")
    ok(see(-70)['ny'] is None and see(-62)['ny'] and see(61)['ny'] and see(63)['ny'] is None, 'it runs from a minute before the year turns to a minute after')
    ok(see(5)['ny']['year'] == pg.evaluate("new Date(nyEve()).getFullYear()"), 'the year in bubbles is the new one')
    ok(pg.evaluate("[1,60,363].every(d=>{off=nyEve()+d*864e5+2000-Date.now();const m=new Date(Date.now()+off);m.setHours(24,0,-20,0);off=+m-Date.now();return state().ny===null})"), 'no other midnight has it')
    ok(pg.evaluate("NY_SONG.notes.length===56&&NY_DOTS.length===56&&Math.abs(NY_SONG.notes[55].x-40.397)<.01"), 'the tune: 56 notes for the 56 markings between 12, 3, 6 and 9')
    m = pg.evaluate("[-60,-30.5,-.5,3,20,45].map(x=>[...Array(60).keys()].filter(i=>NYB.mark(i,x)>0).length)")
    ok(m[0] == 60 and 28 <= m[1] <= 32 and m[2] == 1 and m[3] == 0 and 15 < m[4] < 40 and m[5] == 60, f'the markings leave one a second, and are all back by the end {m}')
    ok(pg.evaluate("document.getElementById('nyTap').children.length") == 0 and not any('new-year' in r for r in pg.reqs), 'sound off (the start): nothing is fetched or asked')

    # the pictures, for each clock: no errors as each comes to its big moments
    for style, x in (("{}", -4), ("{clock:'digits'}", -4), ("{clock:'stacked'}", 12), ("{cut:'on'}", -4), ("{cut:'on',clock:'digits'}", 12)):
        q = page(style); q.goto(URL); q.wait_for_timeout(900); q.evaluate(f"({SEE})({x}-1.5)"); q.wait_for_timeout(1700)
        n = q.evaluate("NYB.count()"); q.screenshot(path=f"{S}/newyear-{re.sub('[^a-z]', '', style) or 'hands'}.png")
        c = q.evaluate("[cutNow,ck.style.mixBlendMode]")
        ok(n > 20 and not q.errs and c[0] is False and c[1] != 'normal', f'{style} at {x}: {n} bubbles, the whole liquid, no errors {q.errs}')
        if 'cut' in style:
            q.evaluate(f"({SEE})(61.7)"); q.wait_for_timeout(500); r = q.evaluate("[cutNow,ck.style.mixBlendMode]"); ok(r == [True, 'normal'], 'Cut-out is back at the end')
        q.context.close()

    # the sound: the switch, and one touch
    q = page(); q.goto(URL); q.wait_for_timeout(900); q.evaluate("YK.make({mat:STYLE.mat});document.querySelector('[data-step=move]').click();document.querySelector('[data-sub=move][data-v=mom]').click()"); q.wait_for_timeout(500)
    sw = q.locator('[data-tog=nys]'); ok(sw.get_attribute('aria-checked') == 'false', 'New Year sound is off to start')
    sw.click(); q.wait_for_timeout(1200); ok(sw.get_attribute('aria-checked') == 'true' and q.evaluate("!!NYT.el&&NYT.el.duration>120"), 'turned on, it fetches the recording')
    q.evaluate(axe); r = q.evaluate("axe.run(document.getElementById('ykMake'),{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>v.id))"); ok(not r, f'axe: {r or "none"}')
    sw.scroll_into_view_if_needed(); q.screenshot(path=S + "/newyear-settings.png")
    q.locator('[data-see=ny]').click(); q.wait_for_timeout(5000)
    r = q.evaluate("[state().ny.x,NYT.el.currentTime-62,NYT.el.paused,!!YK.ed]")
    ok(not r[2] and not r[3] and abs(r[0] - r[1]) < .1, f'See it: it plays, and the sound keeps time (clock {r[0]:.2f}, sound {r[1]:.2f})')
    q.evaluate("off+=57000"); q.wait_for_timeout(3000); r = q.evaluate("[state().ny.x,NYT.el.currentTime-62]"); ok(abs(r[0] - r[1]) < .12, f'the sound follows the clock ({r[0]:.2f}, {r[1]:.2f})')
    q.evaluate("off+=60500"); q.wait_for_timeout(3500)
    r = q.evaluate("[off,NYT.el.paused,window.NY_TRYING,bg.style.opacity]"); ok(r == [0, True, False, ''], f'at the end the clock is back to the real time, and quiet {r}')
    q.evaluate("YK.make({mat:STYLE.mat});document.querySelector('[data-step=move]').click();document.querySelector('[data-sub=move][data-v=mom]').click();document.querySelector('[data-see=ny]').click()"); q.wait_for_timeout(1500); on = q.evaluate("nyWas!==null"); q.evaluate("YK.make({mat:STYLE.mat});document.querySelector('[data-step=move]').click();document.querySelector('[data-sub=move][data-v=mom]').click();document.querySelector('[data-see=ny]').click()"); q.wait_for_timeout(1500)
    ok(on and q.evaluate("nyWas===null&&off===0"), 'See it again stops it'); ok(not q.errs, f'no errors {q.errs}'); q.context.close()

    # opened with the switch already on, and never touched: it asks, and joins in at the right place
    # (Playwright's own evaluate counts as a touch, so the refusal is put in by hand)
    q = page("{nys:'on'}"); q.add_init_script("addEventListener('touchstart',()=>{window.__t=1},true);const P=HTMLMediaElement.prototype,play=P.play;P.play=function(){return window.__t?play.call(this):Promise.reject(new DOMException('no','NotAllowedError'))}")
    q.goto(URL + "?newyear"); q.wait_for_timeout(1000); q.evaluate("off+=8000"); q.wait_for_timeout(2500)
    ok(q.locator('#nyTap button').count() == 1 and q.evaluate("NYT.el.paused"), 'untouched: "Tap for the sound"'); q.screenshot(path=S + "/newyear-tap.png")
    q.locator('#nyTap button').tap(); q.wait_for_timeout(2500); r = q.evaluate("[state().ny.x,NYT.el.currentTime-62,NYT.el.paused]")
    ok(not r[2] and abs(r[0] - r[1]) < .1 and q.locator('#nyTap button').count() == 0, f'a touch starts it where it should be ({r[0]:.2f}, {r[1]:.2f})')
    q.evaluate("STYLE.nys='off'"); q.wait_for_timeout(300); ok(q.evaluate("NYT.el.paused"), 'switched off, it stops'); q.context.close()

    # offline: the recording is there once it has been fetched
    q = page("{nys:'on'}"); q.goto(URL + "?newyear"); q.wait_for_timeout(2500); q.reload(); q.wait_for_timeout(2500); q.context.set_offline(True); q.reload(); q.wait_for_timeout(4500)
    ok(q.evaluate("!!NYT.el&&NYT.el.duration>120"), 'offline: the recording is kept'); q.context.close()

    q = page(reduced_motion='reduce'); q.goto(URL); q.wait_for_timeout(800); a = []
    for z in (pg, q): z.evaluate(STEP); z.evaluate("state();off=nyEve()+1000-Date.now();state();NYB.reset();__go(-2,.4)"); a.append(z.evaluate("NYB.count()"))
    ok(a[1] < a[0] * .75, f'reduce motion: fewer bubbles {a}'); q.context.close()
    q = page(); q.goto(URL + "?embed&newyear"); q.wait_for_timeout(1500); ok(q.evaluate("state().ny===null&&!NYT.el"), 'the guest on the website keeps the ordinary midnight, and is silent'); q.context.close()
    ok(not pg.errs, f'no errors on the page {pg.errs}'); b.close()
print('\n' + (f'{len(fails)} FAILED: ' + '; '.join(fails) if fails else 'All passed'))
raise SystemExit(bool(fails))
