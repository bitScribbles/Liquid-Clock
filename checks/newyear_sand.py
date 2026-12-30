"""Browser checks for New Year in the sand (1.37.0). Run from the repo root, on its own or beside the others:
    python3 checks/newyear_sand.py
Needs the same as check.py. Screenshots go to checks/out/.
"""
import base64, http.server, os, socketserver, threading, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(ROOT, "checks", "out"); os.makedirs(S, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer): daemon_threads = True
srv = Srv(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://localhost:{PORT}/"
fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)
# play the sand by hand from a to b, 20 steps a second (drawing here is slow, moving the grains less so)
PLAY = """window.rAF=requestAnimationFrame;window.requestAnimationFrame=()=>1;
window.play=(a,b)=>{let s;for(let x=a;x<=b;x+=.05){off=nyEve()+x*1000-Date.now();s=sandState(state(),1e9);SAND.step(.05,s);}SAND.draw(PAL.sand,s);return s;};
window.near=(x,y,r)=>{const p=SAND.places();let n=0;for(let i=0;i<p.length;i+=2)if(Math.hypot(p[i]-x,p[i+1]-y)<r)n++;return n;};0"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    def page(style="{}", **kw):
        c = b.new_context(**{**dict(viewport={"width": 390, "height": 664}, has_touch=True, is_mobile=True), **kw})
        c.add_init_script("try{if(!localStorage.getItem('lc.welcomed')){localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off');localStorage.setItem('lc.palette','golden');localStorage.setItem('lc.style',JSON.stringify(Object.assign({mat:'sand',secs:'on',face:'marks'}," + style + ")))}}catch(e){}")
        g = c.new_page(); g.errs = []; g.on("pageerror", lambda e: g.errs.append(str(e))); g.reqs = []; g.on("request", lambda r: g.reqs.append(r.url)); return g
    pg = page(); pg.goto(URL); pg.wait_for_timeout(1500); pg.evaluate(PLAY)
    n = pg.evaluate("[-13,-9.5,-4.5,-.5,3,30,41,46].map(x=>{off=nyEve()+x*1000-Date.now();const s=sandState(state(),1e9);return s.lines?s.lines.join('/'):''})")
    y = str(pg.evaluate("new Date(nyEve()).getFullYear()")); ok(n == ['', '10', '5', '1', y, y, y, ''], f'hands, then the countdown, then the year, then hands again {n}')
    m = pg.evaluate("[-62,-30.5,-.5,3,20,45].map(x=>{off=nyEve()+x*1000-Date.now();return sandState(state(),1e9).ny.m.reduce((n,v)=>{for(;v;v&=v-1)n++;return n},0)})")
    ok(m[0] == 60 and 28 <= m[1] <= 32 and m[2] == 1 and m[3] == 0 and 15 < m[4] < 40 and m[5] == 60, f'the markings leave one a second, and are all back by the end {m}')
    ok(pg.evaluate("[31,59].every(d=>{off=nyEve()+d*864e5-20e3-Date.now();const s=sandState(state(),1e9);return !s.ny&&s.g[1]>0})"), 'other midnights still draw the sand into its heap')
    # where the grains are: round the top of the dial (12), and in the figure
    pg.evaluate("play(-3.2,-2.05)"); a = pg.evaluate("[near(0,.0,.12),near(.0,1.1,.05)]")
    ok(a[1] > 40, f'one marking is left at the top near the end {a}')
    pg.evaluate("play(-.4,1)"); ok(0 < pg.evaluate("SAND.struck") < 1.5, 'midnight: the hammer falls by itself'); pg.evaluate("play(1.05,5.4)"); ok(pg.evaluate("SAND.struck") == -1, 'and its lava is back before the first note')
    pg.evaluate("play(5.4,9.5)"); a = pg.evaluate("[NY_DOTS[3],NY_DOTS[30]].map(i=>near(Math.sin(i*Math.PI/30)*1.1,Math.cos(i*Math.PI/30)*1.1,.035))"); ok(a[0] > 30 and a[1] < a[0] / 3, f'the notes bring markings back in turn {a}')
    q = pg.evaluate("[0,1,2].map(i=>{off=nyEve()+(NY_SONG.notes[[0,3,12][i]].x+.05)*1000-Date.now();return sandState(state(),1e9).ny.note[1]})"); ok(q[0] < q[1] < q[2], f'a higher note, finer lines {q}')
    ok(not pg.errs, f'no errors {pg.errs}'); pg.context.close()

    for style, x in (("{}", (-6.6, -5.1)), ("{clock:'digits'}", (-6.6, -5.1)), ("{clock:'stacked'}", (9, 11.5))):
        g = page(style); g.goto(URL); g.wait_for_timeout(1200); g.evaluate(PLAY); u = g.evaluate("([a,b])=>{play(a,b);return SAND.canvas.toDataURL()}", list(x))
        open(f"{S}/newyear-sand-{'hands' if style == '{}' else style[8:-2]}.png", 'wb').write(base64.b64decode(u.split(',')[1])); ok(not g.errs and len(u) > 1e5, f'{style} draws, no errors {g.errs}'); g.context.close()

    # Motion, the sound, and trying it
    g = page(); g.goto(URL); g.wait_for_timeout(1200); g.evaluate("YK.make({mat:STYLE.mat});document.querySelector('[data-step=move]').click();document.querySelector('[data-sub=move][data-v=mom]').click()"); g.wait_for_timeout(500)
    ok(g.locator('[data-tog=nys]').is_visible() and g.locator('[data-see=ny]').is_visible(), 'the sound and See it show for Sand'); g.locator('[data-tog=nys]').click(); g.wait_for_timeout(2500)
    f = [r.split('/')[-1] for r in g.reqs if '.mp3' in r]; ok(f == ['new-year-sand.mp3'] and g.evaluate("!!NYT.el&&NYT.el.duration>120"), f'the sand has its own recording {f}')
    g.locator('[data-tog=nys]').scroll_into_view_if_needed(); g.screenshot(path=S + "/newyear-sand-settings.png", timeout=60000)
    g.locator('[data-see=ny]').click(); g.wait_for_timeout(6000); r = g.evaluate("[state().ny&&state().ny.x,NYT.el.currentTime-62,NYT.el.paused]"); ok(not r[2] and abs(r[0] - r[1]) < .12, f'See it plays it, in time {r}')
    g.evaluate("SAND.strike=()=>{window.__s=1};0"); g.touchscreen.tap(60, 80); g.wait_for_timeout(300); ok(not g.evaluate("window.__s"), "a tap doesn't bring the hammer down meanwhile")
    g.evaluate("setMat('liquid');applyPalette();applyStyle()"); g.wait_for_timeout(3000); f = [r.split('/')[-1] for r in g.reqs if '.mp3' in r]; ok(f == ['new-year-sand.mp3', 'new-year.mp3'], f'changing to Liquid changes the recording {f}')
    g.evaluate("setMat('stars');applyPalette();applyStyle()"); g.wait_for_timeout(3500); ok(g.evaluate("!!state().ny&&nyWas!==null") and any('new-year-stars.mp3' in r for r in g.reqs), 'changing to Starlight carries on there, with its own recording'); ok(not g.errs, f'no errors {g.errs}'); g.context.close()
    g = page(reduced_motion='reduce'); g.goto(URL); g.wait_for_timeout(1000); g.evaluate(PLAY); r = g.evaluate("(()=>{off=nyEve()-2990-Date.now();const k=sandState(state(),1e9).ny.kick;play(-.2,.6);return[k,SAND.struck]})()"); ok(r[0] < 2 and r[1] == -1, f'reduce motion: a small throw, and no lava {r}'); b.close()
print('\n' + (f'{len(fails)} FAILED: ' + '; '.join(fails) if fails else 'All passed'))
raise SystemExit(bool(fails))
