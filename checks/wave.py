"""Browser checks for the liquid's tidal wave (a tap away from the centre).

Run from the repo root:
    python3 checks/wave.py
Time is stepped by hand, so a slow computer gives the same answers.
"""
import http.server, os, socketserver, threading, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://localhost:{PORT}/"
fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)
STILL = """window.__f=null;window.requestAnimationFrame=f=>{window.__f=f;return 1};
const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return gc.call(this,t,t==='webgl'?{...o,preserveDrawingBuffer:true}:o)};
localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off');"""
# go(n): n frames of 1/20 s, at a fixed time of day. px(): the screen as it's drawn, small. diff: mean difference, 0 to 1.
# sea(): the share of the screen that is the sea's blue-green. white(x, y): how white the brightest spot near there is.
TOOLS = """()=>{let N=0;window.T0=new Date(2026,11,22,10,9,18).getTime();
window.go=n=>{for(let i=0;i<n;i++){N++;off=T0+N*50-Date.now();lastDraw=-1e9;const f=__f;f(9000+N*50);}};
window.px=()=>{const c=document.createElement('canvas');c.width=60;c.height=100;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bg,0,0,60,100);return x.getImageData(0,0,60,100).data;};
window.diff=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length/255*4/3;};
window.sea=()=>{const d=px();let n=0;for(let i=0;i<d.length;i+=4)if(d[i+2]>d[i]+25&&d[i+1]>d[i]+10)n++;return n/6000;};
window.white=(X,Y)=>{const c=document.createElement('canvas');c.width=c.height=9;const x=c.getContext('2d');x.drawImage(bg,X*D-4,Y*D-4,9,9,0,0,9,9);const d=x.getImageData(0,0,9,9).data;let m=0;for(let i=0;i<d.length;i+=4)m=Math.max(m,Math.min(d[i],d[i+1],d[i+2]));return m;};}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    errs = []
    def page(pal='marquis', style='{}', path='', **kw):
        c = b.new_context(viewport={"width": 300, "height": 500}, **kw); c.add_init_script(STILL + f"localStorage.setItem('lc.palette','{pal}');localStorage.setItem('lc.style','{style}');")
        g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.on("console", lambda m: errs.append(m.text) if m.type == 'error' else None)
        g.goto(URL + path); g.wait_for_timeout(400); g.evaluate(TOOLS); return g
    TIP = "[W/2+Math.sin(state().ma)*Math.min(W,H)*.42*.6,H/2-Math.cos(state().ma)*Math.min(W,H)*.42*.6]"   # on the minute hand

    pg = page(); pg.evaluate("go(3)")
    pg.mouse.move(230, 90); pg.mouse.down(); pg.mouse.move(190, 130, steps=4); pg.mouse.up(); ok(pg.evaluate("tide") is None, 'a drag only stirs')
    pg.evaluate("FL.reset();go(100);window.A=px();window.S0=sea()")
    pg.mouse.click(230, 90); a = pg.evaluate("[!!tide,(go(6),tide.t)]"); pg.mouse.click(60, 420); t = pg.evaluate("[tide.t,tide.x>0]")
    ok(a[0] and t[0] == a[1] and t[1], 'a tap away from the centre raises a wave, and a second one waits for the first')
    l = pg.evaluate("[S0,sea(),(go(26),sea()),ck.style.visibility,white(..."+TIP+"),(go(50),sea()),(go(30),tide),ck.style.visibility]")
    ok(l[0] < l[1] < l[2] and l[2] > .9 and l[5] < l[2] - .2 and l[6] is None, f'the sea covers the screen, then draws back ({l[0]:.2f}, {l[1]:.2f}, {l[2]:.2f}, {l[5]:.2f})')
    ok(l[3] == 'hidden' and l[7] == '' and l[4] > 220, f'the clock is drawn in the water, in white, then is itself again ({l[4]})')
    k = pg.evaluate("[mixN,diff(A,px()),(window.B=px(),go(20),diff(B,px()))]")
    ok(k[0] == 1 and k[1] > .12 and k[2] < k[1] / 2, f'the colours are left in a new mix, and it stays ({k[1]:.2f}, {k[2]:.2f})')
    pg.mouse.click(150, 250); pg.wait_for_timeout(500); o = pg.evaluate("[pn.classList.contains('open'),tide]"); pg.mouse.click(4, 4); pg.wait_for_timeout(100)
    ok(o == [True, None] and pg.evaluate("[pn.classList.contains('open'),tide]") == [False, None], "the centre still opens Settings, and the tap that closes them isn't a wave")
    pg.evaluate("off=new Date(2026,11,22,23,59,40).getTime()-Date.now()"); pg.mouse.click(230, 90); ok(pg.evaluate("tide") is None, 'not while midnight has the colours')
    pg.context.close()

    for pal, style, what in [('osaka', '{"clock":"digits","para":"on","deep":"on"}', 'digits, with Parallax and Deep, on a dark palette'), ('hightable', '{"cut":"on"}', 'Cut-out')]:
        g = page(pal, style); g.evaluate("go(3);tideAt(230,90)"); r = g.evaluate("[(go(32),sea()),(go(75),tide),mixN,gl.getError()]")
        ok(r[0] > .85 and r[1:] == [None, 1, 0], f'{what}: the wave comes and goes ({r[0]:.2f})'); g.context.close()

    g = page(reduced_motion='reduce'); g.evaluate("go(3)"); g.mouse.click(230, 90); r = g.evaluate("[(go(20),sea()),S0=sea(),mixN]"); g.wait_for_timeout(1800); r2 = g.evaluate("[mixN,tide,bg.style.opacity]")
    ok(r[0] < .5 and r[2] == 0 and r2 == [1, None, ''], 'with reduce motion there is no wave: the new mix fades in'); g.context.close()
    g = page(path='?embed'); g.mouse.click(230, 90); ok(g.evaluate("tide") is None, 'not on the card on bitscribbles.com'); g.context.close()
    ok(not errs, f'no page errors {errs or ""}')
    b.close()
print('\n' + ('All checks passed.' if not fails else f'{len(fails)} failed.'))
