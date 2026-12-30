"""Browser checks for the seconds with figures: Off, Glide and Dots (1.39.0). Run from the repo root, on its own or beside the others:
    python3 checks/seconds.py
Needs the same as check.py. Screenshots go to checks/out/.
"""
import http.server, os, socketserver, threading, functools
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
SET = "([h,m,s])=>{const d=new Date();d.setHours(h,m,s,0);off=d-Date.now();}"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    def page(style, **kw):
        c = b.new_context(**{**dict(viewport={"width": 390, "height": 664}, has_touch=True, is_mobile=True), **kw})
        c.add_init_script("try{if(!localStorage.getItem('lc.welcomed')){localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off');localStorage.setItem('lc.style',JSON.stringify(" + style + "))}}catch(e){}")
        g = c.new_page(); g.errs = []; g.on("pageerror", lambda e: g.errs.append(str(e))); g.goto(URL); g.wait_for_timeout(900); return g

    # what was saved before 1.39 still means the same
    g = page("{clock:'digits',dot:'off'}"); ok(g.evaluate("STYLE.dot") == 'off', 'seconds turned off before stay off'); g.context.close()
    g = page("{clock:'digits',dot:'on'}"); ok(g.evaluate("STYLE.dot") == 'on', 'the travelling dot stays, as Glide')

    # the setting
    g.evaluate("YK.make({mat:'liquid'})"); g.wait_for_timeout(500); seg = g.locator('.ykG:has([data-set=dot])')
    ok(seg.locator('button').all_inner_texts() == ['Off', 'Glide', 'Dots'] and seg.locator('[aria-pressed=true]').inner_text() == 'Glide', 'Seconds: Off, Glide or Dots, with Glide on')
    seg.locator('[data-v=dots]').click(); ok('brightens' in g.inner_text('#flBody') and g.evaluate("JSON.parse(localStorage.getItem('lc.style')).dot") == 'dots', 'Dots: chosen, explained and saved')
    seg.scroll_into_view_if_needed(); g.wait_for_timeout(300); g.screenshot(path=S + "/seconds-settings.png")
    ok(g.evaluate("(()=>{const q=document.getElementById('ykSheet');return q.scrollWidth<=q.clientWidth})()"), 'the panel is no wider than the phone')
    g.evaluate(axe); r = g.evaluate("axe.run(document.getElementById('ykMake'),{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>v.id))"); ok(not r, f'axe: {r or "none"}')
    # each material keeps its own; one never set starts with Glide
    g.click('#flDone'); m = g.evaluate("(()=>{const o=[];setMat('stars');o.push(STYLE.dot);setMat('sand');STYLE.dot='off';setMat('liquid');o.push(STYLE.dot);setMat('sand');o.push(STYLE.dot);setMat('stars');o.push(STYLE.dot);setMat('liquid');return o})()")
    ok(m == ['on', 'dots', 'off', 'on'], f'each material remembers its own {m}')
    ok(not g.errs, f'no errors {g.errs}'); g.context.close()

    # which dots are lit
    g = page("{clock:'digits',dot:'dots'}")
    n = g.evaluate("[.5,20.5,59.5].map(s=>[...Array(60).keys()].filter(i=>secDot(i,s)[0]>.5).length)")
    ok(n[1:] == [21, 60] and g.evaluate("[...Array(60).keys()].filter(i=>secDot(i,1.95)[0]>.5).length") == 2, f'one more is lit each second, and they dim within two of the turn {n}')
    ok(g.evaluate("[...Array(60).keys()].every(i=>Math.abs(secDot(i,59.999)[0]-secDot(i,0)[0])<.02||i===0)"), 'no jump as the minute turns')
    q = g.evaluate("(()=>{const R=100;numMask(new Date(),R);PTH.box=null;const P=dotPts(R),d=P.map((p,i)=>Math.hypot(p[0]-P[(i+1)%60][0],p[1]-P[(i+1)%60][1]));return[Math.min(...d),Math.max(...d),P[0][0],P[15][0],P[30][0],P[0][1]<P[30][1]]})()")
    ok(q[0] > .85 * q[1] and abs(q[2]) < 1 and abs(q[4]) < 1 and q[3] > 50 and q[5], f'evenly spaced, clockwise from the top ({q[0]:.1f} to {q[1]:.1f})')
    g.context.close()

    # they're drawn: how much changes on the right (seconds 5 to 25) and left between 28 and 58 seconds
    for mat in ('liquid', 'stars', 'sand'):
        for clock in ('digits', 'stacked'):
            g = page("{mat:'%s',clock:'%s',dot:'dots'}" % (mat, clock)); g.evaluate(SET, [10, 24, 28 if mat != 'sand' else 20]); g.wait_for_timeout(1500 if mat != 'sand' else 1500)
            if mat == 'liquid':
                a = g.evaluate("(()=>{const w=ck.width,h=ck.height,R=Math.min(w,h)*.42,P=dotPts(R),x=ck.getContext('2d');return[10,15,20,40,45,50].map(i=>x.getImageData(Math.round(w/2+P[i][0]),Math.round(h/2+P[i][1]),1,1).data[3])})()")
                ok(min(a[:3]) > 200 and 20 < min(a[3:]) and max(a[3:]) < 110, f'{mat} {clock}: lit on the right, faint on the left {a}')
            if mat == 'sand':
                g.evaluate("(()=>{for(let i=0;i<160;i++)SAND.step(.05,sandState(state(),1e9))})()")   # let the grains settle, however few frames a busy computer has drawn
                a = g.evaluate("(()=>{const P=SAND.places();const n=k=>{const t=k*Math.PI/30,x=Math.sin(t)*1.12,y=Math.cos(t)*1.12;let c=0;for(let i=0;i<P.length;i+=2)if(Math.hypot(P[i]-x,P[i+1]-y)<.03)c++;return c};return[n(10),n(12.5),n(40),n(42.5)]})()")
                ok(a[0] > 2 * a[1] and a[2] > 2 * a[3], f'{mat} {clock}: heaps at the seconds, clear between {a}')
            ok(not g.errs, f'{mat} {clock}: no errors {g.errs}'); g.screenshot(path=f"{S}/seconds-{mat}-{clock}.png"); g.context.close()
    g = page("{cut:'on',clock:'digits',dot:'dots'}"); g.evaluate(SET, [10, 24, 28]); g.wait_for_timeout(1200); g.screenshot(path=S + "/seconds-cut.png"); ok(not g.errs, 'Cut-out: no errors'); g.context.close()
    # New Year's own markings take over from them
    g = page("{clock:'digits',dot:'dots'}"); g.evaluate("off=nyEve()-50e3-Date.now()"); g.wait_for_timeout(1500); ok(g.evaluate("NUM.dk===1&&!!state().ny") and not g.errs, f'New Year: no errors {g.errs}'); g.screenshot(path=S + "/seconds-newyear.png"); g.context.close()
    b.close()
print('\nAll seconds checks passed' if not fails else f'\n{len(fails)} FAILED: ' + '; '.join(fails)); raise SystemExit(bool(fails))
