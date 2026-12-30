"""Browser checks for nudges (1.26.0). Run from the repo root, on its own or beside check.py and sand.py:
    python3 checks/reminders.py
Float is played by a stand-in here, and so is the browser's push address; nothing leaves this computer.
"""
import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://localhost:{srv.server_address[1]}/"
axe = open(os.path.join(ROOT, "checks", "node_modules", "axe-core", "axe.min.js")).read()
SEEN = "try{localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off')}catch(e){}window.requestAnimationFrame=()=>0;"
PUSH = """(()=>{let sub=null;window.__subs=0;const pm={getSubscription:async()=>sub,subscribe:async()=>{window.__subs++;const n=window.__subs;return sub={toJSON:()=>({endpoint:'https://web.push.apple.com/'+n,keys:{}}),unsubscribe:async()=>{sub=null;return true}}}};
 Object.defineProperty(navigator.serviceWorker,'ready',{value:Promise.resolve({pushManager:pm})});
 let perm=localStorage.getItem('__perm')||'default';window.__asked=0;Object.defineProperty(Notification,'permission',{get:()=>perm});
 Notification.requestPermission=async()=>{window.__asked++;perm=window.__say||'granted';localStorage.setItem('__perm',perm);return perm};})();"""
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1'
fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)
HEAD = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json'}
class Float:
    def __init__(self): self.calls, self.down, self.lost, self.next = [], False, False, None
    def __call__(self, route):
        q = route.request
        if q.method == 'OPTIONS': return route.fulfill(status=204, headers=HEAD)
        if self.down: return route.abort()
        path = q.url.split('.com')[1]; body = json.loads(q.post_data) if q.post_data else None
        self.calls.append((q.method, path, body, q.headers.get('authorization')))
        if path == '/v1/nudges/key': return route.fulfill(status=200, headers=HEAD, body='{"publicKey":"BAAA"}')
        if q.method == 'PUT' and self.lost: self.lost = False; return route.fulfill(status=404, headers=HEAD, body='{"error":"unknown-reminders"}')
        nxt = self.next if self.next is not None else {r['id']: 4e12 for r in (body or {}).get('reminders', [])}
        out = {'next': nxt}
        if q.method == 'POST': out['token'] = 'tok%d' % len(self.calls)
        route.fulfill(status=201 if q.method == 'POST' else 200, headers=HEAD, body=json.dumps(out))
    def said(self, m): return [c for c in self.calls if c[0] == m and c[1] == '/v1/reminders']
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    errs = []
    def page(fl, *init, **kw):
        kw = {"viewport": {"width": 390, "height": 844}, "service_workers": "block", "timezone_id": "America/Vancouver", "locale": "en-CA", **kw}
        c = b.new_context(**kw); c.route('https://sync.bitscribbles.com/**', fl)
        for i in (SEEN, PUSH) + init: c.add_init_script(i)
        pg = c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.clock.install(time='2026-12-22T19:00:00Z')   # Tuesday noon in Vancouver
        pg.goto(URL); pg.wait_for_timeout(300); pg.evaluate("openPanel();view(false)"); pg.wait_for_timeout(100); return pg
    def idle(pg): pg.wait_for_timeout(60); pg.evaluate("REM.idle()")
    def settle(pg): pg.evaluate("REM.sync()")
    def audit(pg, tag, el='pn'):
        pg.evaluate(axe); r = pg.evaluate(f"axe.run(document.getElementById('{el}'),{{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(' | ')))")
        ok(not r, f'{tag} axe: {r or "none"}')
    def add(pg, words, time, rep='Once', days=()):
        pg.click('#rmAdd'); pg.fill('#rmWords', words); pg.fill('#rmTime', time); pg.click(f'.rmForm .seg button:text-is("{rep}")')
        for d in days: pg.click(f'.days [aria-label={d}]')
        pg.click('.rmActs [type=submit]'); idle(pg)

    fl = Float(); pg = page(fl)
    ok(not fl.calls and pg.evaluate("__asked") == 0, 'nothing is asked or sent until a reminder is made')
    style = pg.evaluate("JSON.stringify(STYLE)")
    pg.click('#rmAdd'); audit(pg, 'the form')
    # the focus ring (3px out, 2px wide) must fit inside the scrolling body, which clips it
    cut = pg.evaluate("""(()=>{const b=document.getElementById('pbody').getBoundingClientRect(),out=[];for(const e of document.querySelectorAll('#pbody input,#pbody button,#pbody a')){
      if(!e.offsetParent)continue;const r=e.getBoundingClientRect();if(r.left-5<b.left||r.right+5>b.right)out.push(e.id||e.className||e.textContent.slice(0,20))}return [...new Set(out)]})()""")
    ok(not cut, f'the ring round whatever is in use is whole on both sides {cut or ""}')
    pg.click('.rmActs [type=submit]'); ok('few words' in pg.inner_text('#rmErr'), 'a reminder needs words')
    pg.fill('#rmWords', 'x'); pg.click('.rmForm .seg button:text-is("Days")'); pg.click('.rmActs [type=submit]'); ok('at least one day' in pg.inner_text('#rmErr'), 'and, for Days, a day')
    pg.click('.rmGhost'); ok(pg.locator('.rem').count() == 0 and pg.evaluate("document.activeElement.id") == 'rmAdd', 'Cancel keeps nothing, and focus goes back')
    add(pg, 'Call <b>Mum</b>', '15:15')
    c = fl.said('POST')
    ok(pg.evaluate("__asked") == 1 and len(c) == 1 and c[0][2]['reminders'] == [{'id': 0, 'time': '15:15', 'on': '2026-12-22'}] and c[0][2]['zone'] == 'America/Vancouver', 'the first one asks to notify, then tells Float when')
    ok('Mum' not in json.dumps(fl.calls), 'the words are never sent')
    ok('Call <b>Mum</b>' in pg.inner_text('.rem') and 'Once, today' in pg.inner_text('.rem') and '3:15' in pg.inner_text('.rem'), 'it is listed, its words as typed')
    add(pg, 'Water the plants', '08:30', 'Days', ('Thursday', 'Monday')); add(pg, 'Wind down', '22:00', 'Daily'); add(pg, 'Early', '09:00')
    c = fl.said('PUT')[-1]
    ok(c[3] == 'Bearer tok2' and c[2]['reminders'] == [{'id': 0, 'time': '15:15', 'on': '2026-12-22'}, {'id': 1, 'time': '08:30', 'days': [1, 4]}, {'id': 2, 'time': '22:00'}, {'id': 3, 'time': '09:00', 'on': '2026-12-23'}], 'days, daily, and a once already past today is for tomorrow')
    ok([x.split('\n')[0] for x in pg.locator('.rem').all_inner_texts()] == ['8:30 a.m.', '9:00 a.m.', '3:15 p.m.', '10:00 p.m.'] and 'Mondays and Thursdays' in pg.inner_text('.rems'), 'listed by time of day')
    ok(pg.evaluate("JSON.stringify(STYLE)") == style, "the clock's own settings are untouched")
    pg.click('[data-k=h24]'); ok('15:15' in pg.inner_text('.rems'), '24-hour time applies to them too')
    pg.click('[data-k=h24]'); audit(pg, 'the list')
    pg.click('[aria-label^="Wind down"]'); idle(pg)
    ok(2 not in [r['id'] for r in fl.said('PUT')[-1][2]['reminders']] and pg.get_attribute('[aria-label^="Wind down"]', 'aria-checked') == 'false', 'switched off: kept here, gone from Float')
    pg.click('.remE:has-text("Early")'); pg.fill('#rmWords', 'Early walk'); n = len(fl.calls); pg.click('.rmActs [type=submit]'); idle(pg)
    ok(fl.said('PUT')[-1][2]['reminders'][-1] == {'id': 3, 'time': '09:00', 'on': '2026-12-23'} and 'Early walk' in pg.inner_text('.rems'), 'new words, same time')
    pg.click('.remE:has-text("Early")'); pg.click('.rmDel'); pg.wait_for_timeout(200); ok(pg.locator('.rem').count() == 3, 'Remove removes it')
    # Float forgot this phone
    fl.lost = True; settle(pg); ok(fl.said('POST')[-1][2]['subscription']['endpoint'].endswith('/2') and len(fl.said('POST')) == 2, 'if Float has let it go, it signs up afresh')
    fl.down = True; pg.click('[aria-label^="Wind down"]'); idle(pg)
    ok("couldn't be reached" in pg.inner_text('#rmBody .note'), 'offline: says so, and keeps it')
    fl.down = False; pg.evaluate("dispatchEvent(new Event('online'))"); idle(pg)
    ok(len(fl.said('PUT')[-1][2]['reminders']) == 3 and 'usual sound' in pg.inner_text('#rmBody .note'), 'back online: Float is told')

    # on the clock
    pg.evaluate("closePanel()"); ok(pg.locator('#say button').count() == 0, 'nothing on the clock before its time')
    fl.next = {'1': 4e12, '2': 4e12}
    pg.clock.set_fixed_time('2026-12-22T22:15:01Z'); pg.evaluate("REM.tick()")
    ok(pg.inner_text('#say').startswith('Call <b>Mum</b>'), 'at its time, the words are on the clock'); audit(pg, 'on the clock', 'say')
    settle(pg); ok(0 in [r['id'] for r in fl.said('PUT')[-1][2]['reminders']], "just due: it isn't called off at Float")
    pg.click('#say button'); pg.evaluate("REM.tick()"); ok(pg.locator('#say button').count() == 0, 'touched: gone, and it stays gone')
    ok(pg.evaluate("!pn.classList.contains('open')") and pg.get_attribute('[aria-label^="Call"]', 'aria-checked') == 'false', 'its switch is off, for another day')
    pg.clock.set_fixed_time('2026-12-22T22:50:00Z'); settle(pg)
    ok(0 not in [r['id'] for r in fl.said('PUT')[-1][2]['reminders']], 'half an hour on, it leaves the list')
    pg.reload(); pg.wait_for_timeout(300); ok(pg.locator('.rem').count() == 3 and pg.locator('#say button').count() == 0, 'all there after a reload; nothing shown twice')
    pg.evaluate("openPanel();view(false)"); pg.click('[aria-label^="Call"]'); idle(pg); ok(fl.said('PUT')[-1][2]['reminders'][0] == {'id': 0, 'time': '15:15', 'on': '2026-12-23'}, 'switched on again: tomorrow')
    for w in ('Call', 'Water', 'Wind'): pg.click(f'[aria-label^="{w}"]'); idle(pg)
    ok(fl.calls[-1][0] == 'DELETE' and pg.evaluate("REM.state.token===null"), 'all off: Float deletes what it kept')
    pg.context.close()

    # a flight west: Float's word that a once has gone wins over the phone's clock
    fl = Float(); fl.next = {'0': 1797977700000}; pg = page(fl); add(pg, 'Paris', '15:15')
    pg.evaluate("caches.open('lc-reminders').then(c=>c.put('next',new Response(JSON.stringify({token:REM.state.token,zone:'America/Vancouver',next:{}}))))"); pg.wait_for_timeout(100)
    fl.next = {}; settle(pg); ok(pg.get_attribute('[aria-label^="Paris"]', 'aria-checked') == 'false', "a once Float has sent doesn't come round again after a flight")
    pg.context.close()

    # opened from the notification a few minutes later
    fl = Float(); pg = page(fl); add(pg, 'Tea', '12:10'); pg.clock.set_fixed_time('2026-12-22T19:20:00Z'); pg.reload(); pg.wait_for_timeout(300)
    ok('Tea' in pg.inner_text('#say'), 'opened ten minutes after its time, the words are there'); pg.context.close()

    # refused, and iPhone in the browser
    fl = Float(); pg = page(fl, "window.__say='denied'"); add(pg, 'Tea', '16:00')
    ok(not fl.calls and 'Notifications are off' in pg.inner_text('#rmBody .note') and pg.locator('.rem').count() == 1, 'notifications refused: says so, works on the clock, tells Float nothing'); pg.context.close()
    fl = Float(); pg = page(fl, user_agent=IPHONE, is_mobile=True, has_touch=True)
    ok(pg.locator('#rmAdd').count() == 0 and 'Home Screen' in pg.inner_text('#rmBody'), 'iPhone, in Safari: says to put it on the Home Screen first')
    pg.click('#rmBody .rmBtn'); pg.wait_for_timeout(200); ok(pg.is_visible('#ob2'), 'and shows how'); pg.context.close()

    # large text, small screen
    fl = Float(); pg = page(fl, viewport={"width": 320, "height": 568}, is_mobile=True, has_touch=True); pg.evaluate("document.documentElement.style.setProperty('--t','2px')")
    wide = "[...document.querySelectorAll('#pn *')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className||e.tagName).slice(0,5)"
    pg.click('#rmAdd'); pg.click('.rmForm .seg button:text-is("Days")'); w1 = pg.evaluate(wide); pg.click('.rmGhost'); add(pg, 'Water the extraordinarily thirsty plants', '08:30', 'Days', ('Monday', 'Thursday')); w2 = pg.evaluate(wide)
    ok(not w1 and not w2, f'larger text (200%) at 320px: nothing runs off the side {w1 + w2 or ""}'); pg.context.close()

    # the service worker, with a real push through the browser
    b2 = p.chromium.launch(channel='chromium', args=['--enable-unsafe-swiftshader'])   # the small headless browser can't show notifications
    c = b2.new_context(permissions=['notifications']); c.add_init_script(SEEN); fl = Float(); fl.next = {'3': 4e12}; c.route('https://sync.bitscribbles.com/**', fl); pg = c.new_page(); pg.goto(URL)
    pg.evaluate("navigator.serviceWorker.ready.then(()=>caches.open('lc-reminders')).then(c=>c.put('list',new Response(JSON.stringify({token:'tokA',words:{3:{words:'Call Mum',time:'3:15 PM'}}}))))")
    cdp = c.new_cdp_session(pg); regs = []; cdp.on('ServiceWorker.workerRegistrationUpdated', lambda e: regs.extend(e['registrations'])); cdp.send('ServiceWorker.enable'); pg.wait_for_timeout(500)
    def push(data): cdp.send('ServiceWorker.deliverPushMessage', {'origin': URL[:-1], 'registrationId': regs[-1]['registrationId'], 'data': data}); pg.wait_for_timeout(700)
    notes = lambda: pg.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(n=>n.map(x=>[x.title,x.body]))")
    push('{"reminder":3}'); ok(notes() == [['Call Mum', '3:15 PM']], f"a push shows that reminder's words {notes()}")
    push('{"reminder":3}'); ok(len(notes()) == 1, 'sent twice, shown once')
    push('{"reminder":9}'); push(''); ok(['Liquid Clock', 'A nudge is due.'] in notes(), 'an unknown one still shows something')
    ok(any(x[3] == 'Bearer tokA' and list(x[2]) == ['zone'] for x in fl.said('PUT')) and pg.evaluate("caches.open('lc-reminders').then(c=>c.match('next')).then(r=>r.json()).then(j=>j.token)") == 'tokA', 'then tells Float the time zone, and leaves its answer for the page')
    c.close()
    ok(not errs, f'no page errors {errs or ""}')
    b.close()
print('\n' + ('All checks passed.' if not fails else f'{len(fails)} failed.'))
