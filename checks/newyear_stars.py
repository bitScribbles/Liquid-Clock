"""Browser checks for New Year in Starlight (1.38.0). Run from the repo root, on its own or beside the others:
    python3 checks/newyear_stars.py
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
# play the sky by hand from a to b, 30 steps a second
PLAY = """window.rAF=requestAnimationFrame;window.requestAnimationFrame=()=>1;
window.at=x=>{off=nyEve()+x*1000-Date.now();return starState(state());};
window.play=(a,b)=>{let s;for(let x=a;x<=b;x+=1/30){s=at(x);STARS.step(1/30,s);}STARS.draw(PAL.stars,s);return STARS.ny;};
window.lit=(x,y,r)=>{const g=STARS.canvas,c=document.createElement('canvas'),m=Math.min(innerWidth,innerHeight)/2,k=g.width/innerWidth;c.width=c.height=Math.ceil(2*r*m*k);c.getContext('2d').drawImage(g,-(innerWidth/2+(x-r)*m)*k,-(innerHeight/2-(y+r)*m)*k);return Math.max(...c.getContext('2d').getImageData(0,0,c.width,c.height).data.filter((v,i)=>i%4<3));};0"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    def page(style="{}", **kw):
        c = b.new_context(**{**dict(viewport={"width": 390, "height": 664}, has_touch=True, is_mobile=True), **kw})
        c.add_init_script("try{if(!localStorage.getItem('lc.welcomed')){localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off');localStorage.setItem('lc.palette','deepblue');localStorage.setItem('lc.style',JSON.stringify(Object.assign({mat:'stars',secs:'on',face:'marks'}," + style + ")))}}catch(e){}")
        g = c.new_page(); g.errs = []; g.on("pageerror", lambda e: g.errs.append(str(e))); g.reqs = []; g.on("request", lambda r: g.reqs.append(r.url)); return g
    pg = page(); pg.goto(URL); pg.wait_for_timeout(1500); pg.evaluate(PLAY)
    ok(pg.evaluate("[-70,-62,61,63].map(x=>!!at(x).ny)") == [False, True, True, False], 'it runs from a minute before the year turns to a minute after')
    ok(pg.evaluate("[31,59].every(d=>{off=nyEve()+d*864e5-20e3-Date.now();const s=starState(state());STARS.step(.03,s);return !s.ny&&STARS.now.suck>0&&STARS.now.vis===1})"), 'other midnights keep the dark world, with the time over it')
    y = str(pg.evaluate("new Date(nyEve()).getFullYear()"))
    for x, n in ((-9.05, '10'), (-4.05, '5'), (-.05, '1'), (9, y)):
        r = pg.evaluate("([a,b])=>play(a,b)", [x - (.95 if x < 0 else 9), x]); ok(r['n'] == n and r['off'] < .03, f"the stars have made {n} in time ({r['off']:.3f})")
        if x == -4.05: ok(pg.evaluate("STARS.now.vis") == 0 and .9 < pg.evaluate("STARS.now.suck") < 1.2, 'the hands are away, and the dark world holds the number')
    a = pg.evaluate("(()=>{play(20,20.1);const v=(q)=>lit(Math.sin(q*Math.PI/30)*.93,Math.cos(q*Math.PI/30)*.93,.012);return[v(NY_DOTS[3]),v(NY_DOTS[20]),v(NY_DOTS[45])]})()"); ok(a[0] > 200 and a[1] > 200 and a[2] < 200, f'the notes light the markings again in turn {a}')
    d = pg.evaluate("[at(-1).day,at(1).day,at(61).day]"); ok(d[1] == d[0] + 1 and d[2] == d[1], f'a new sky on the stroke, and the same one after {d}')
    r = pg.evaluate("(play(41,58),[STARS.ny.n,STARS.now.vis,at(61.9).marks])"); ok(r == ['', 1, 1], f'then the hands and the clock\'s own markings are back {r}')
    ok(pg.evaluate("(at(20),STARS.step(.03,starState(state())),STARS.jump(60,80))") is False, "a tap doesn't jump during New Year")
    ok(not pg.errs, f'no errors {pg.errs}'); pg.context.close()

    for style, x in (("{}", (-3.95, -3.2)), ("{clock:'digits'}", (-.5, .4)), ("{clock:'stacked'}", (35, 42.3))):
        g = page(style); g.goto(URL); g.wait_for_timeout(1200); g.evaluate(PLAY); u = g.evaluate("([a,b])=>{play(a,b);return STARS.canvas.toDataURL()}", list(x))
        open(f"{S}/newyear-stars-{'hands' if style == '{}' else style[8:-2]}.png", 'wb').write(base64.b64decode(u.split(',')[1])); ok(not g.errs and len(u) > 1e5, f'{style} draws, no errors {g.errs}'); g.context.close()

    # Motion, the sound, and trying it
    g = page(); g.goto(URL); g.wait_for_timeout(1200); g.evaluate("YK.make({mat:STYLE.mat});document.querySelector('[data-step=move]').click();document.querySelector('[data-sub=move][data-v=mom]').click()"); g.wait_for_timeout(500)
    ok(g.locator('[data-tog=nys]').is_visible() and g.locator('[data-see=ny]').is_visible() and not any('.mp3' in r for r in g.reqs), 'the sound and See it show for Starlight, and nothing is fetched until asked'); g.locator('[data-tog=nys]').click(); g.wait_for_timeout(2500)
    f = [r.split('/')[-1] for r in g.reqs if '.mp3' in r]; ok(f == ['new-year-stars.mp3'] and g.evaluate("!!NYT.el&&NYT.el.duration>120"), f'Starlight has its own recording {f}')
    g.locator('[data-tog=nys]').scroll_into_view_if_needed(); g.screenshot(path=S + "/newyear-stars-settings.png", timeout=60000)
    g.locator('[data-see=ny]').click(); g.wait_for_timeout(6000); r = g.evaluate("[state().ny&&state().ny.x,NYT.el.currentTime-62,NYT.el.paused]"); ok(not r[2] and abs(r[0] - r[1]) < .12, f'See it plays it, in time {r}')
    g.evaluate("off+=122e3"); g.wait_for_timeout(3500); ok(g.evaluate("off===0&&nyWas===null&&NYT.el.paused&&STARS.canvas.style.opacity===''"), 'and at the end the real time is back, quiet'); ok(not g.errs, f'no errors {g.errs}'); g.context.close()
    g = page(reduced_motion='reduce'); g.goto(URL); g.wait_for_timeout(1000); g.evaluate(PLAY); r = g.evaluate("(play(-.2,.3),[STARS.now.str,STARS.now.boom[1]])"); ok(r[0] < .06 and r[1] < .5, f'reduce motion: the stars hardly streak, and a softer blast {r}'); b.close()
print('\n' + (f'{len(fails)} FAILED: ' + '; '.join(fails) if fails else 'All passed'))
raise SystemExit(bool(fails))
