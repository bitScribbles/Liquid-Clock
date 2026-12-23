"""Browser checks for the clock as a guest in another page (?embed, 1.27.0), as on bitscribbles.com/apps.
Run from the repo root, on its own or beside check.py:
    python3 checks/embed.py
"""
import functools, http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path != '/host': return super().do_GET()
        self.send_response(200); self.send_header('Content-Type', 'text/html'); self.end_headers(); self.wfile.write(BODY.encode())
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
PORT = srv.server_address[1]; CLOCK = f"http://localhost:{PORT}/"
HOST = "http://127.0.0.1:%d/host" % PORT          # another origin, as the website is
BODY = """<body style="margin:0;height:3000px"><div style="height:300px"></div><iframe style="width:300px;height:225px;border:0;display:block" src="%s?embed"></iframe>
<script>window.got=[];addEventListener('message',e=>got.push(e.data.lc==='mat'?'mat:'+e.data.mat:e.data.lc));window.say=m=>document.querySelector('iframe').contentWindow.postMessage({lc:m},'*')</script>""" % CLOCK
WAKE = "window.__wake=0;Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{window.__wake++;throw Error('no')}}});"
OWN = """try{if(location.hostname==='localhost'&&!localStorage.length){localStorage.setItem('lc.palette','seine');localStorage.setItem('lc.style','{"clock":"digits"}');
localStorage.setItem('lc.reminders','{"list":[{"id":1,"words":"Tea"}]}')}}catch(e){}"""
fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    c = b.new_context(viewport={"width": 390, "height": 700}, has_touch=True, is_mobile=True); c.add_init_script(WAKE); c.add_init_script(OWN)
    pg = c.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(HOST)
    pg.wait_for_function("got.includes('loaded')"); f = pg.frames[1]; pg.wait_for_timeout(500)
    saved = f.evaluate("JSON.stringify(localStorage)")
    ok(pg.evaluate("got.join()") == 'loaded' and not f.evaluate("gRun"), 'says it has loaded, then waits to be told to run')
    ok(f.evaluate("palId==='marquis'&&STYLE.clock==='hands'"), "starts as new, not with the visitor's own settings")
    pg.evaluate("say({mat:'liquid',clock:'hands',run:true})"); pg.wait_for_function("got.includes('ready')", timeout=15000)
    ok(True, 'told to run: says when it is drawing')
    ok(f.evaluate("[hub,document.getElementById('say'),ob,pn].every(e=>{const s=getComputedStyle(e);return s.display==='none'||s.visibility==='hidden'})&&!window.REM"), 'no centre button, welcome, settings or nudges')
    ok(f.evaluate("(()=>{gFrom=1;const at=ms=>{const S={ha:0,ma:0};sweep(S,ms);return S};const a=at(1),z=at(5000);return Math.abs(a.ma-.942)<.01&&Math.abs(a.ha+.969)<.01&&z.ha===0&&z.ma===0})()"), 'the hands sweep from ten past ten to the time')
    # a drag straight up: stirs, and the page stays put
    cdp = c.new_cdp_session(pg)
    def drag(x, y):
        y0 = pg.evaluate("scrollY"); T = lambda t, pts: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': pts})
        T('touchStart', [{'x': x, 'y': y}])
        for i in range(1, 9): T('touchMove', [{'x': x + 2 * i, 'y': y - 15 * i}]); pg.wait_for_timeout(20)
        T('touchEnd', []); pg.wait_for_timeout(300); return pg.evaluate("scrollY") - y0
    ok(drag(150, 480) == 0 and f.evaluate("FL.on"), 'a drag on the clock stirs it and does not scroll the page')
    ok(drag(350, 480) > 50, 'a drag beside it scrolls the page'); pg.evaluate("scrollTo(0,0)")
    # the website passes on its own drags (1.27.1)
    f.evaluate("FL.reset();FL.on=false;FL.at=-1e9"); pg.evaluate("say({stir:[60,100,90,110,.016]})"); pg.wait_for_timeout(100)
    ok(f.evaluate("FL.on&&performance.now()-FL.at<2000"), 'a drag passed on by the page stirs the liquid')
    ok(f.evaluate("__wake") == 0, 'never asks to keep the screen on')
    pg.evaluate("say({run:false})"); pg.wait_for_timeout(300); a = f.evaluate("lastDraw"); pg.wait_for_timeout(500)
    ok(f.evaluate("lastDraw") == a, 'paused: draws nothing')
    pg.evaluate("say({run:true})"); pg.wait_for_timeout(700); ok(f.evaluate("lastDraw") > a, 'runs again')
    pg.evaluate("say({mat:'sand'})"); pg.wait_for_function("got.includes('mat:sand')"); pg.evaluate("say({clock:'digits'})"); pg.wait_for_timeout(500)
    ok(f.evaluate("sandOn()&&palId==='golden'&&STYLE.clock==='digits'"), 'changes to sand and digits when told')
    f.evaluate("SAND.at=-1e9"); pg.evaluate("say({stir:[60,100,'x',110,.016]});say({stir:[1,2]})"); pg.wait_for_timeout(200); a = f.evaluate("SAND.at")
    pg.evaluate("say({stir:[60,100,90,110,.016]})"); pg.wait_for_timeout(200)
    ok(a == -1e9 and f.evaluate("SAND.at") > 0, 'and the sand; a broken one is ignored')
    pg.evaluate("say({mat:'mud',clock:'sundial'});say(null);say('x')"); pg.wait_for_timeout(300); ok(f.evaluate("sandOn()&&STYLE.clock==='digits'"), 'ignores what it does not know')
    ok(f.evaluate("JSON.stringify(localStorage)") == saved and 'seine' in saved, "the visitor's own settings are untouched")
    ok(f.evaluate("navigator.serviceWorker.getRegistrations().then(r=>r.length)") == 0, 'keeps no offline copy')
    ok(not errs, f'no script errors: {errs or "none"}')
    b.close()
print(f'\n{len(fails)} failed' if fails else '\nAll passed'); raise SystemExit(bool(fails))
