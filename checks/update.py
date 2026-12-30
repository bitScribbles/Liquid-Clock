"""An update arriving on a slow connection must not leave the clock half old and half new (1.38.0). Run from the repo root:
    python3 checks/update.py
The version before is this one under another name, with a sand.js that says so; then sand.js takes five seconds to arrive.
"""
import http.server, os, socketserver, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails = []; now = {'old': True}
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        f = self.path.split('?')[0].lstrip('/') or 'index.html'; p = os.path.join(ROOT, f)
        if f == 'sand.js' and not now['old']: time.sleep(5)
        if not os.path.isfile(p): return self.send_error(404)
        d = open(p, 'rb').read()
        if now['old'] and f == 'sw.js': d = d.replace(b"CACHE = 'liquid-clock-", b"CACHE = 'liquid-clock-before-")
        if now['old'] and f == 'sand.js': d += b"\nwindow.OLD_SAND=1;"
        self.send_response(200); self.send_header('content-type', self.guess_type(p)); self.send_header('content-length', str(len(d))); self.send_header('cache-control', 'no-cache'); self.end_headers()
        try: self.wfile.write(d)
        except (BrokenPipeError, ConnectionResetError): pass
class Srv(socketserver.ThreadingTCPServer): daemon_threads = True
srv = Srv(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f"http://localhost:{srv.server_address[1]}/"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    for touched in (False, True):
        now['old'] = True; c = b.new_context(viewport=dict(width=390, height=664)); g = c.new_page(); g.add_init_script("localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off')")
        g.goto(URL); g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); g.wait_for_timeout(1500); g.reload(); g.wait_for_timeout(500)
        now['old'] = False; n = [0]; g.on('load', lambda: n.__setitem__(0, n[0] + 1)); g.goto(URL); half = g.evaluate("!!window.OLD_SAND")
        if touched: g.mouse.click(60, 80)
        g.wait_for_timeout(13000)
        if not touched: ok(half and n[0] == 2 and not g.evaluate("!!window.OLD_SAND"), f'half an update: it starts again by itself, all new, and only once (was half: {half}, loads: {n[0]})')
        else:
            ok(half and n[0] == 1, 'touched: it waits'); g.evaluate("Object.defineProperty(document,'hidden',{get:()=>true});setTimeout(()=>document.dispatchEvent(new Event('visibilitychange')),50);0"); g.wait_for_timeout(5000)
            ok(n[0] == 2 and not g.evaluate("!!window.OLD_SAND"), 'and starts again once out of sight')
        c.close()
    b.close()
print('\n' + (f'{len(fails)} FAILED: ' + '; '.join(fails) if fails else 'All passed'))
raise SystemExit(bool(fails))
