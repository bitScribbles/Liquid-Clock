"""Browser checks for Liquid Clock: behaviour, timed events, accessibility (axe), offline.

Run from the repo root after `cd checks && npm install`:
    python3 checks/check.py
(checks/clocks.py covers choosing a clock, checks/sand.py the sand, checks/wave.py the liquid's tidal wave, checks/stars.py Starlight, checks/seconds.py the seconds with figures; they can run at the same time.)
Needs Python Playwright with Chromium. Screenshots go to checks/out/.
"""
import http.server, os, socketserver, threading, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(ROOT, "checks", "out"); os.makedirs(S, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT)); PORT = srv.server_address[1]
srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://localhost:{PORT}/"
axe = open(os.path.join(ROOT, "checks", "node_modules", "axe-core", "axe.min.js")).read()
INIT = "window.__wake=0;Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{window.__wake++;return Object.assign(new EventTarget(),{released:false,release:async()=>{}});}}});"
SEEN = "try{localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off')}catch(e){}"   # past the welcome, for checks about the clock itself
SAFARI27 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1'
SAFARI26 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
def audit(pg, tag, el='pn'):
    pg.evaluate(axe)
    r = pg.evaluate("axe.run(document.getElementById('"+el+"'),{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>v.id+' ('+v.nodes.length+'): '+v.nodes.slice(0,3).map(n=>n.target.join(' ')).join(' | ')))")
    ok(not r, f'{tag} axe: {r or "none"}')
def now_at(pg, base_js, x):       # set the time and read the state in one step (bursts make frames slow here)
    return pg.evaluate(f"x=>{{off=({base_js})+x-Date.now();return state()}}", int(x*1000))
def at(pg, base_js, x):           # move the clock to x seconds from an event and let it settle
    pg.evaluate(f"x=>{{window.__B={base_js};off=window.__B+x-Date.now()}}", int(x*1000)); pg.wait_for_timeout(500)
    pg.evaluate("x=>{off=window.__B+x-Date.now()}", int(x*1000)); pg.wait_for_timeout(50)
    return pg.evaluate("state()")

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={"width": 844, "height": 390}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.add_init_script(INIT); ctx.add_init_script(SEEN)
    def page(**kw):
        c = b.new_context(**kw); c.add_init_script(SEEN); return c.new_page()
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1500)
    ok(pg.evaluate("gl.getProgramParameter(pr,gl.LINK_STATUS)"), 'shader compiles and links')
    ok(pg.evaluate("document.fonts.check('500 20px \"Space Grotesk\"')"), 'Space Grotesk loaded for the face numerals')
    pg.screenshot(path=S + "/clock.png")

    # the settings panel: only the centre opens it; closed, it can't be reached by keyboard
    open_ = lambda: pg.evaluate("document.getElementById('pn').classList.contains('open')")
    pg.touchscreen.tap(780, 40); pg.wait_for_timeout(300); ok(not open_(), 'a tap away from the centre does nothing')
    ok(pg.evaluate("window.__wake") >= 1, 'the first touch asks for the screen to stay on')
    wk = page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    wk.add_init_script("""window.__n=0;window.__no=true;window.__l=[];Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{window.__n++;
      if(window.__no)throw new DOMException('no','NotAllowedError');
      const l=new EventTarget();l.released=false;l.release=async()=>{if(!l.released){l.released=true;l.dispatchEvent(new Event('release'))}};window.__l.push(l);return l}}});""")
    wk.goto(URL); wk.wait_for_timeout(1000)
    held = "window.__l.filter(l=>!l.released).length"; said = "document.getElementById('awake').textContent"
    wk.evaluate("dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch'}))"); wk.wait_for_timeout(200)
    ok(wk.evaluate("window.__n") == 0, 'screen on: a finger landing does not ask yet')
    wk.touchscreen.tap(300, 60); wk.wait_for_timeout(300)
    ok(wk.evaluate("window.__n") >= 1 and 'NotAllowedError' in wk.evaluate(said), 'screen on: a refusal shows in About')
    wk.evaluate("window.__no=false"); wk.touchscreen.tap(300, 60); wk.wait_for_timeout(300)
    ok(wk.evaluate(held) == 1 and 'is being kept on' in wk.evaluate(said), 'screen on: the next touch asks again, and one lock is held')
    n = wk.evaluate("window.__n"); wk.touchscreen.tap(300, 60); wk.wait_for_timeout(300)
    ok(wk.evaluate("window.__n") == n, 'screen on: no more asking while it is held')
    wk.evaluate("window.__l.find(l=>!l.released).release()"); wk.wait_for_timeout(1800)
    ok(wk.evaluate(held) == 1, 'screen on: asks again when the phone drops it')
    wk.context.close()
    pg.keyboard.press('Tab'); pg.keyboard.press('Tab')
    ok(pg.evaluate("!document.getElementById('pn').contains(document.activeElement)"), 'closed panel is out of the keyboard order')
    pg.touchscreen.tap(422, 195); pg.wait_for_timeout(600); ok(open_(), 'a tap at the centre opens the panel')
    audit(pg, 'Clocks')
    # the phone standard (brand guide, 12 November 2026): 44px targets, text that grows, nothing sideways
    small = pg.evaluate("""[...document.querySelectorAll('#pn button,#pn select,#pn .links a')].filter(e=>e.offsetParent)
       .map(e=>{const r=e.getBoundingClientRect();return [e.id||e.textContent.trim().slice(0,20)||e.dataset.k,Math.round(r.width),Math.round(r.height)]})
       .filter(([n,w,h])=>h<44||(w<44&&!/^#/.test(n)))""")
    ok(not small, f'Clocks: every control at least 44px to tap {small or ""}')
    # the ring round what's chosen fits inside the scrolling body: a material here, a palette and a face in the maker
    ring = lambda sel, box: pg.evaluate("([q,box])=>{const b=document.querySelector(box).getBoundingClientRect(),r=document.querySelector(q).getBoundingClientRect();return r.left-5>=b.left-.5&&r.right+5<=b.right+.5}", [sel, box])
    ok(ring('#flList .on', '#pbody'), "Clocks: the ring round what's showing is never clipped")
    pg.click('#tCol'); pg.wait_for_timeout(200); audit(pg, 'Settings')
    ok(pg.evaluate("[...document.querySelectorAll('#st h3')].map(h=>h.textContent).join()") == 'Time,Nudges,Counting devices' and [pg.text_content(x) for x in ('#tClk', '#tCol', '#tHelp', '#tAbout')] == ['Clocks', 'Settings', 'Help', 'About'],
       'One window: Clocks, Settings (Time, Nudges and Counting devices), Help and About')
    small = pg.evaluate("[...document.querySelectorAll('#vCol button')].filter(e=>e.offsetParent&&(e.offsetWidth<44||e.offsetHeight<44)).map(e=>e.textContent)"); ok(not small, f'Settings: every control at least 44px to tap {small or ""}')
    pg.click('#vCol .qa summary'); pg.wait_for_timeout(200); audit(pg, 'Settings, what a nudge sends'); ok('It never gets the words' in pg.inner_text('#vCol') and 'Settings says exactly' in pg.text_content('#vAbout'), 'Settings: what a nudge sends is under Nudges, and About points to it')
    # Help: short answers, one open at a time
    pg.click('#tHelp'); pg.wait_for_timeout(200); audit(pg, 'Help'); n = pg.locator('#vHelp summary').count()
    for i in range(n): pg.locator('#vHelp summary').nth(i).click()
    pg.wait_for_timeout(200); ok(n == 14 and pg.evaluate("[...document.querySelectorAll('#vHelp details')].map(d=>+d.open).join('')") == '0' * 13 + '1', f'Help: {n} questions, one open at a time')
    pg.evaluate("document.querySelectorAll('#vHelp details').forEach(d=>{d.removeAttribute('name');d.open=true})"); audit(pg, 'Help, every answer'); ok(pg.evaluate("[...document.querySelectorAll('#vHelp summary,#vHelp button,#vHelp a')].every(e=>e.offsetHeight>=44)&&mail2.href.includes(encodeURIComponent(VERSION))&&!!document.querySelector('#vHelp #awake').textContent"), 'Help: easy to tap, says how the screen stands, and has a way to ask')
    # what the answers name is really there
    pg.evaluate("YK.make({mat:'liquid'})"); names = pg.evaluate("(()=>{const o=[],q=s=>document.querySelector(s).click();for(const s of ['face','col','move']){q('[data-step='+s+']');o.push(ykMake.innerText)}q('[data-sub=move][data-v=mom]');o.push(ykMake.innerText);return o.join(' ')})()"); pg.click('#flDone')
    ok(all(x in names for x in ('Face', 'Colour', 'Motion', 'Moments', 'Touch', 'Parallax', 'Deep', 'Cut-out', 'Digits', 'Stacked', 'Sound', 'See it', 'Save')), 'Help: what the answers name is there to find'); pg.evaluate("openPanel()"); pg.wait_for_timeout(400)
    # Face: three; only the chosen one's options show
    faces = lambda: pg.evaluate("[...document.querySelectorAll('.flF button')].map(b=>b.lastChild.textContent+':'+b.getAttribute('aria-pressed')).join()")
    opts = lambda: pg.evaluate("[...document.querySelectorAll('.flRows .flL>span')].map(o=>o.firstChild.textContent).join()")
    pg.evaluate("YK.make({mat:'liquid'})"); pg.wait_for_timeout(400)
    ok(faces() == 'Hands:true,Digits:false,Stacked:false' and opts() == 'Weight,Second hand,Markings,Cut-out', f'Face: Hands by default, with its own options {opts()}')
    pg.click('.flF [data-v=stacked]'); pg.wait_for_timeout(200)
    ok(faces() == 'Hands:false,Digits:false,Stacked:true' and opts() == 'Weight,Seconds,Cut-out' and pg.evaluate("STYLE.clock==='stacked'&&gl.getUniform(pr,uDg)===1"),
       "Face: a tap picks Stacked and shows the digits' options")
    pg.click('.flF [data-v=hands]'); pg.click('#flDone'); pg.wait_for_timeout(200); pg.evaluate("openPanel()"); pg.wait_for_timeout(500)
    ok(pg.evaluate("hub.classList.contains('new')&&tAbout.classList.contains('new')&&/updated/.test(hub.getAttribute('aria-label'))"),
       "what's new: after an update, a dot at the centre and on the About tab")
    pg.click('#tAbout'); pg.wait_for_timeout(300); audit(pg, 'About')
    ok(pg.evaluate("!hub.classList.contains('new')&&!tAbout.classList.contains('new')&&localStorage.getItem('lc.seen')===WHATS_NEW[0].v"),
       "what's new: opening About clears both dots and remembers it")
    ok(pg.evaluate("document.querySelector('#wn .v').textContent==='Version '+WHATS_NEW[0].v&&document.getElementById('wnOlder').hidden"), "what's new: the latest entry first, earlier ones folded away")
    pg.click('#wnMore'); pg.wait_for_timeout(200)
    ok(pg.evaluate("!document.getElementById('wnOlder').hidden&&document.getElementById('wnMore').getAttribute('aria-expanded')==='true'&&document.querySelectorAll('#wn .wv').length===WHATS_NEW.length"),
       "what's new: Earlier updates opens the rest")
    audit(pg, "About with What's new open"); pg.click('#vAbout .qa summary'); pg.wait_for_timeout(200); audit(pg, 'About, credits')
    ok('final duel' in pg.inner_text('#vAbout') and 'final act' not in pg.inner_text('#vAbout'), 'About tells the origin right')
    ok(pg.inner_text('#ver') == pg.evaluate("VERSION"), 'About shows the version')
    ok(pg.evaluate("[...document.querySelectorAll('#vAbout a')].some(a=>a.href==='https://github.com/amandaghassaei/gpu-io')")
       and 'Amanda Ghassaei' in pg.inner_text('#vAbout') and pg.evaluate("[...document.querySelectorAll('#vAbout a')].some(a=>a.getAttribute('href')==='lib/gpu-io-LICENSE.txt')")
       and 'no other outside code' not in pg.inner_text('#vAbout'), 'About credits gpu-io by Amanda Ghassaei, with its licence')
    ok(pg.evaluate("[...document.querySelectorAll('#vAbout a')].some(a=>a.href==='https://bitscribbles.com/takepart.html'&&a.textContent==='Contribute')")
       and 'coffee' not in pg.inner_text('#vAbout').lower() and '™' not in pg.inner_text('#vAbout'), 'About links Contribute to Take part, no coffee link')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500); ok(not open_(), 'Escape closes the panel')

    # style choices persist
    pg.evaluate("palId='seine';applyPalette();STYLE.hands='fine';STYLE.face='marks';STYLE.secs='on';STYLE.para='off';STYLE.deep='on';applyStyle()")
    pg.reload(); pg.wait_for_timeout(1200)
    ok(pg.evaluate("palId==='seine'&&STYLE.hands==='fine'&&STYLE.face==='marks'&&STYLE.secs==='on'&&STYLE.para==='off'&&STYLE.deep==='on'"), 'palette and style (Second hand, Parallax and Deep too) survive a reload')
    ok(pg.evaluate("(()=>{off=new Date(2026,0,1,10,8,45).getTime()-Date.now();const s=state();return Math.abs(s.sa-1.5*Math.PI)<.01&&gl.getUniform(pr,uSec)===1})()"), 'Seconds: the second hand points at 9 at 45 s')
    pg.evaluate("YK.make({mat:'liquid'})"); pg.wait_for_timeout(300)
    def sw(k):       # a switch, wherever it is: under Face, or under Motion's two halves
        for go in ('[data-step=face]', '[data-step=move]', '[data-sub=move][data-v=mom]'):
            v = pg.evaluate("([g,k])=>{document.querySelector(g).click();const b=document.querySelector(`[data-tog=${k}]`);return b&&b.getAttribute('aria-checked')}", [go, k])   # by script: a real tap takes ten seconds on this big a picture here
            if v: return v
    ok(sw('secs') == 'true' and sw('para') == 'false' and sw('deep') == 'true' and sw('face') == 'true',
       'Face and Motion offer Second hand, Markings, Parallax and Deep as switches')
    sw('para'); pg.click('[data-tog=para]'); pg.wait_for_timeout(200)
    ok(sw('para') == 'true' and pg.evaluate("STYLE.para==='on'"), 'a switch turns its setting on')
    pg.click('[data-tog=para]'); pg.wait_for_timeout(200)
    ok(pg.evaluate("gl.getUniform(pr,uPara)===0&&gl.getUniform(pr,uLit)===1"), 'Deep works without Parallax')
    sw('cut'); pg.click('[data-tog=cut]'); pg.wait_for_timeout(1500)
    ok(sw('cut') == 'true' and pg.evaluate("STYLE.cut==='on'&&gl.getUniform(pr,uCt)===1&&ck.style.mixBlendMode==='normal'"),
       'Cut-out: a switch under Face; the clock canvas covers the liquid (no blending, no hand shadow)')
    ok(pg.evaluate("(()=>{const w=ck.width,h=ck.height,g=cx.getImageData(0,0,w,h).data,at=(x,y)=>g[(y*w+x)*4+3];return at(4,4)===255&&at(w/2|0,h/2|0)<20})()"),
       'Cut-out: the background is solid at the corner and open at the centre of the hands')
    pg.click('[data-tog=cut]'); pg.wait_for_timeout(300)
    ok(pg.evaluate("STYLE.cut==='off'&&gl.getUniform(pr,uCt)===0&&ck.style.mixBlendMode!=='normal'"), 'Cut-out off: blended over the liquid again')
    ok(sw('hours') == 'true' and 'On the hour' in pg.inner_text('#flBody') and not sw('ink') and not sw('depth'),
       'no Edges (Ink), no single Depth; On the hour is a switch')
    pg.click('[data-sub=move][data-v=day]'); audit(pg, 'Motion with Deep', 'ykMake'); pg.click('#flDone'); pg.evaluate('openPanel()'); pg.wait_for_timeout(400)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    pg.screenshot(path=S + "/seine-styled.png")

    # depth: tilt moves the hands and the liquid; with no sensor it drifts on its own; Off holds everything still
    # (software rendering here is slow, so step the tilt directly rather than waiting on frames)
    ok(pg.evaluate("tiltAim=[1,-1];tiltAt=performance.now();for(let i=0;i<20;i++)tiltStep(.1);tilt[0]>.9&&tilt[1]<-.9"), 'tilt: the picture follows the tilt')
    a = pg.evaluate("tiltAt=-1e9;mouseAt=-1e9;for(let i=0;i<20;i++)tiltStep(.1);tilt.slice()"); pg.wait_for_timeout(4000)   # the drift is slow, and can sit at a turning point
    ok(pg.evaluate("t=>{for(let i=0;i<20;i++)tiltStep(.1);return Math.hypot(tilt[0]-t[0],tilt[1]-t[1])}", a) > .05, 'tilt: with no tilt sensor it drifts on its own')
    pg.screenshot(path=S + "/seine-deep.png")
    pg.evaluate("STYLE.para='on';STYLE.deep='off';applyStyle()")
    ok(pg.evaluate("gl.getUniform(pr,uPara)===1&&gl.getUniform(pr,uLit)===0"), 'Parallax works without Deep')
    pg.evaluate("STYLE.para='off';STYLE.deep='off';applyStyle()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("gl.getUniform(pr,uPara)===0&&gl.getUniform(pr,uLit)===0"), 'Parallax and Deep Off turn the shader effects off')
    dm = page(viewport={"width": 1280, "height": 800})
    dm.goto(URL); dm.wait_for_timeout(600); dm.evaluate("STYLE.para='on';applyStyle()")
    dm.mouse.move(1270, 10); dm.wait_for_timeout(300)
    ok(dm.evaluate("for(let i=0;i<20;i++)tiltStep(.1);tilt[0]>.8&&tilt[1]>.8"), 'tilt: on a computer the mouse stands in for tilt')
    dm.context.close()
    # saved settings from 1.14 and before carry over: Depth Deep → Parallax and Deep on; Ink and Drop are gone
    oc = b.new_context(viewport={"width": 844, "height": 390}); oc.add_init_script(SEEN)
    oc.add_init_script("""try{localStorage.setItem('lc.style','{"ink":"1","depth":"deep","hours":"drop"}')}catch(e){}""")
    op = oc.new_page(); op.goto(URL); op.wait_for_timeout(800)
    ok(op.evaluate("STYLE.para==='on'&&STYLE.deep==='on'&&STYLE.hours==='spin'&&!('ink' in STYLE)&&!('depth' in STYLE)"),
       'old settings carry over: Depth Deep becomes Parallax and Deep, Drop becomes Spin, Ink is dropped')
    oc.close()

    # digits: the time drawn as numbers, the seconds as a dot round it, saved with the rest
    dg = page(viewport={"width": 390, "height": 664}, device_scale_factor=2)
    dg.goto(URL); dg.wait_for_timeout(800)
    ok(dg.evaluate("STYLE.clock==='hands'"), 'digits: an older saved style (no clock) stays on Hands')
    mg = page(viewport={"width": 390, "height": 664})
    mg.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off');localStorage.setItem('lc.palette','custom');localStorage.setItem('lc.custom',JSON.stringify({name:'Custom',base:'#101010',c1:'#ff0000',c2:'#00ff00',accent:'#0000ff',highlight:'#ffff00',hands:'#eeeeee',s1:'#111111',s2:'#222222',s3:'#333333'}))}")
    mg.goto(URL); mg.wait_for_timeout(800)
    ok(mg.evaluate("palId==='own'&&YK.F.list.length===1&&YK.F.list[0].name==='Custom'&&OWN.base==='#101010'&&PAL.base==='#101010'"), 'My clocks: an older Custom palette becomes a clock, still showing')
    mg.context.close()
    dg.evaluate("STYLE.clock='digits';applyStyle()"); dg.reload(); dg.wait_for_timeout(1200)
    ok(dg.evaluate("STYLE.clock==='digits'&&STYLE.dot==='on'&&gl.getUniform(pr,uSec)===0"), 'digits: survives a reload, Seconds on by default, no second-hand wake')
    ln = dg.evaluate("[13,9].map(h=>numLines(new Date(2026,0,1,h,5)).join('|'))")
    ok(ln in (['1:05', '9:05'], ['13:05', '09:05']), f'digits: 12 or 24 hours, minutes always two figures {ln}')
    ok(dg.evaluate("STYLE.h24===(REGION24?'on':'off')"), 'digits: 24-hour time starts from the region')
    sw = dg.evaluate("(()=>{const b=document.querySelector('#st [data-k=h24]');const was=STYLE.h24;b.click();const on=STYLE.h24==='on'?numLines(new Date(2026,0,1,13,5))[0]==='13:05'&&numLines(new Date(2026,0,1,9,5))[0]==='09:05':numLines(new Date(2026,0,1,13,5))[0]==='1:05';const r=[STYLE.h24!==was,b.getAttribute('aria-checked')===String(STYLE.h24==='on'),on];b.click();return r})()")
    ok(all(sw), f'digits: the 24-hour time switch changes the time and says so {sw}')
    ok(dg.evaluate("STYLE.clock='stacked';const l=numLines(new Date(2026,0,1,9,5));STYLE.clock='digits';l.length===2&&l[1]==='05'&&l[0].length===2"), 'stacked: the hour over the minutes')
    pos = dg.evaluate("""[0,15,30,45].map(s=>{const R=200;numMask(new Date(2026,0,1,10,24),R);const P=dotPath(R),q=roundPt(...P,s/60);return [Math.round(q[0]),Math.round(q[1]-(P[1]+P[3])/2)]})""")
    ok(pos[0][0] == 0 and pos[0][1] < 0 and pos[1][0] > 0 and pos[1][1] == 0 and pos[2][0] == 0 and pos[2][1] > 0 and pos[3][0] < 0 and pos[3][1] == 0,
       f'digits: the dot is at the top at 0 s, right at 15, bottom at 30, left at 45 {pos}')
    dd = dg.evaluate("(()=>{const o=cx.arc.bind(cx);let n=0;cx.arc=(...a)=>{n++;return o(...a)};const R=200;STYLE.dot='on';drawDigits(R,.1,0,false);const on=n;n=0;STYLE.dot='off';drawDigits(R,.1,0,false);const off=n;STYLE.dot='on';delete cx.arc;return [on,off]})()")
    ok(dd == [30, 0], f'digits: the seconds are a dot with its wake (28 trail dots, soft pass and core), none with Seconds off {dd}')
    bf = dg.evaluate("(()=>{const o=drawBoldFace;let n=0;drawBoldFace=R=>{n++;o(R)};const r=[];for(const h of ['bold','fine']){n=0;STYLE.hands=h;drawFace(200);r.push(n)}drawBoldFace=o;STYLE.hands='bold';return r})()")
    ok(bf == [1, 0], f'face markings follow the hands: bold with Bold, fine with Fine {bf}')
    fl = dg.evaluate("""(()=>{const R=200,real=numLines;NUM.cur=null;NUM.key='';window.numLines=()=>['10:29'];numMask(new Date(),R);
      window.numLines=()=>['10:30'];numMask(new Date(),R);const on=!!NUM.from&&NUM.from[0]==='10:29';
      NUM.flipAt-=FLIP+1;numMask(new Date(),R);window.numLines=real;return on&&!NUM.from})()""")
    ok(fl, 'digits: a change flips (from the old time), then settles')
    dg.wait_for_timeout(2500); dg.screenshot(path=S + "/digits.png")
    dg.context.close()

    # midnight: the colours gather into a knot, stop dead at 12:00, then spin back out in the new day's mix
    M = "(()=>{const d=new Date();d.setHours(24,0,0,0);if(!d.getMonth()&&d.getDate()===1)d.setDate(2);return d.getTime()})()"   # never New Year's, which is its own (checks/newyear.py)
    s = at(pg, M, -300); ok(s['gth'][0] == 0 and 'mid' not in s, 'midnight: nothing building through the minutes before')
    ok(pg.evaluate("!document.querySelector('#void,#flash,#glow,#hint')"), 'no black, white or orange screens (or the old hint) left')
    g = [now_at(pg, M, x)['gth'][0] for x in (-61, -45, -20, -5, -.1)]
    ok(g[0] == 0 and 0 < g[1] < g[2] < g[3] < g[4] <= pg.evaluate("1/KF")+1e-6, 'midnight: the colours gather into an ever tighter knot through the last minute')
    s = now_at(pg, M, -20); ok(s['frz'] == 0 and s['gth'][1] > 0, 'midnight: spiralling in')
    ok(pg.evaluate("(()=>{off=("+M+")-20e3-Date.now();return fluidDrive(state()).om>0})()"), 'midnight: the fluid turns it counterclockwise as it gathers')
    ok([now_at(pg, M, x)['frz'] for x in (-.2, .1, 3.9, 4.1)] == [0, 1, 1, 0], 'midnight: everything stops dead from 12:00:00 for 4 s')
    s = at(pg, M, 2); ok(s['frz'] == 1 and pg.evaluate("getComputedStyle(ck).opacity") == '1', 'midnight: held still, the hands still showing')
    g = [now_at(pg, M, x)['gth'][0] for x in (5, 15, 30, 60)]
    ok(g[0] > g[1] > g[2] > 0 and 1 / g[2] > 1.6 and g[3] == 0, 'midnight: the knot lets go, the colours fill the screen by about +30 s, gone by a minute past')
    s = at(pg, M, 65); ok(s['gth'][0] == 0 and s['frz'] == 0, 'midnight: clock back after a minute')
    mx = [now_at(pg, M, x)['dsd'] for x in (-3000, -1, 1, 3000)]
    ok(mx[0] == mx[1] and mx[2] == mx[3] and mx[1] != mx[2], "midnight: a new mix for the new day, kept all day")
    # on the hour, Spin (the default): the liquid turns through the minute before and the minute after each hour, not at midnight
    Hr = "(()=>{const d=new Date();d.setHours(d.getHours()+1,0,0,0);if(d.getHours()===0)d.setHours(1);return d.getTime()})()"
    ok(pg.evaluate("STYLE.hours") == 'spin', 'on the hour: Spin by default')
    sp = [now_at(pg, Hr, x) for x in (-70, -30, 30, 70)]
    ok([round(s['spw']) for s in sp] == [0, 1, 1, 0] and sp[1]['hsp'] == -30 and sp[2]['hsp'] == 30,
       'on the hour: turns through the minute before and the minute after')
    ok(now_at(pg, Hr, -5)['pu'] < .15, 'on the hour: the minute surge is gentler while it turns')
    ok(now_at(pg, M, -30)['spw'] == 0 and now_at(pg, M, 30)['spw'] == 0, 'on the hour: not at midnight, which has its own build')
    om = lambda x: pg.evaluate("(x=>{off=("+Hr+")+x-Date.now();const d=fluidDrive(state());return d?d.om:0})", int(x*1000))
    ok(om(-30) > 0 and om(30) < 0 and om(-70) == 0, 'on the hour: the fluid turns counterclockwise before, clockwise after')
    # On the hour: Spin or Off; drops and Paris dawn are gone
    pg.evaluate("STYLE.hours='off'"); t = now_at(pg, Hr, -30)
    fd = pg.evaluate("(x=>{off=("+Hr+")+x-Date.now();return fluidDrive(state())})", -30000); pg.evaluate("STYLE.hours='spin'")
    ok(t['spw'] == 0 and fd is None, 'on the hour: Off means no spin')
    NY = "new Date(new Date().getFullYear()+1,0,1).getTime()"
    s = now_at(pg, NY, 2); ok(s['frz'] == 0 and s['gth'][0] == 0 and s['ny']['x'] > 1.9, 'New Year: not the ordinary midnight (checks/newyear.py has the rest)')
    ok(pg.evaluate("['bursts','burst','dawnState','parisSunrise'].every(n=>typeof window[n]==='undefined')"), 'no drops or Paris dawn left in the code')

    # battery: 30 fps while calm, every frame through midnight and after a touch
    gap = lambda base_js, x: pg.evaluate(f"x=>{{const B={base_js};off=B+x-Date.now();return frameGap(state(),1e9)}}", int(x*1000))  # set and read in one go
    calm = gap("Date.now()-(new Date().getSeconds()-25)*1000", 0)
    ok(30 <= calm <= 34, f'battery: calm clock draws at 30 fps (gap {calm:.0f} ms)')
    ok(gap(M, -30) == 0, 'battery: midnight gathering at full speed')
    ok(gap(M, 30) == 0, 'battery: full speed while the colours spin back out')
    ok(gap(M, 2) == 0, 'battery: full speed through the hold (the hands keep moving)')
    ok(pg.evaluate("frameGap({gth:[0,0,1]},200)") == 0, 'battery: full speed just after a touch')

    # Stir: a drag stirs the liquid (not from the panel); after 15 s untouched the fluid rests
    ok(pg.evaluate("!!FL && gl.getProgramParameter(pr,gl.LINK_STATUS)"), 'stir: the fluid starts, sharing the clock\'s WebGL')
    pg.evaluate("off=new Date(2026,0,5,10,10,20).getTime()-Date.now();if(pn.classList.contains('open'))closePanel();FL.reset();FL.on=false;FL.at=-1e9"); pg.wait_for_timeout(300)   # a calm moment, nothing driving the fluid
    pg.mouse.move(150, 100); pg.mouse.down(); pg.mouse.move(320, 130, steps=6); pg.mouse.up(); pg.wait_for_timeout(100)
    ok(pg.evaluate("FL.on && FL.at>0"), 'stir: a drag across the liquid stirs it')
    ok(pg.evaluate("FL.clockOn()>0"), 'stir: the clock goes with the liquid')
    fw = page(viewport={"width": 390, "height": 664})   # stepped by hand, with its own time: the clock bends, then is back; a moment never moves it
    fw.add_init_script("window.requestAnimationFrame=()=>0;window.__ms=1000;performance.now=()=>window.__ms")
    fw.goto(URL); fw.wait_for_timeout(600)
    fw.evaluate("""window.go=(n,stir,at)=>{for(let i=0;i<n;i++){__ms+=33;if(stir)FL.stir(200+i*8,300,208+i*8,300);off=at-Date.now();lastDraw=-1e9;frame(__ms);}
      const t=FL.clockTex(),f=gl.createFramebuffer(),w=Math.ceil(innerWidth/3),h=Math.ceil(innerHeight/3),a=new Float32Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,a);const e=gl.getError();gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);
      let m=0;for(let i=0;i<a.length;i+=4)m=Math.max(m,Math.abs(a[i])*innerWidth,Math.abs(a[i+1])*innerHeight);return [m,ck.style.visibility,e]}""")
    T_ = "new Date(2026,0,5,10,10,20).getTime()"
    bent = fw.evaluate(f"go(12,true,{T_})"); back = fw.evaluate(f"go(105,false,{T_})"); rest = fw.evaluate(f"go(150,false,{T_})")
    ok(bent[0] > 20 and bent[1] == 'hidden' and bent[2] == 0, f'stir: the hands bend with the liquid (up to {bent[0]:.0f} px)')
    ok(back[0] < bent[0] * .25, f'stir: the time is flowing back 3.5 s later ({back[0]:.1f} px)')
    ok(rest[0] == 0 and rest[1] == '', 'stir: then the clock is its own canvas again, in place')
    hr = fw.evaluate("go(20,false,new Date(2026,0,5,10,59,40).getTime())"); hs = fw.evaluate("go(10,true,new Date(2026,0,5,10,59,41).getTime())")
    ok(hr[0] == 0 and hs[0] == 0, "stir: the hour's spin never moves the hands"); fw.context.close()
    ok(pg.evaluate("FL.at=performance.now()-16e3;FL.drive(null);FL.step(.016);!FL.on"), 'stir: after 15 s untouched the fluid rests')
    pg.evaluate("FL.at=-1e9"); pg.click('#hub', force=True); pg.wait_for_timeout(500)
    bb = pg.query_selector('#pn').bounding_box(); pg.mouse.move(bb['x']+20, bb['y']+bb['height']/2); pg.mouse.down()
    pg.mouse.move(bb['x']+120, bb['y']+bb['height']/2+20, steps=6); pg.mouse.up()
    ok(pg.evaluate("FL.at===-1e9"), 'stir: a drag on the settings panel does not stir')
    pg.evaluate("if(pn.classList.contains('open'))closePanel()"); pg.wait_for_timeout(300)

    # the panel's tabs and Done stay on screen on a short, sideways phone, even after scrolling to the end
    ls = page(viewport={"width": 844, "height": 350}, has_touch=True, is_mobile=True)
    ls.goto(URL); ls.wait_for_timeout(800); ls.touchscreen.tap(422, 175); ls.wait_for_timeout(600)
    ls.evaluate("document.getElementById('pbody').scrollTop=9999"); ls.wait_for_timeout(200)
    d = ls.evaluate("(()=>{const r=document.getElementById('pd').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()")
    ok(d[0] >= 0 and d[1] <= d[2], f'panel: Done stays on screen sideways after scrolling to the end (top {d[0]:.0f})')

    # reduce motion: a calmer clock
    rm = page(viewport={"width": 844, "height": 390}, reduced_motion='reduce')
    rm.goto(URL + "?t=23:59:50"); rm.wait_for_timeout(800)
    ok(rm.evaluate("state().gth[1]") < 2.6, 'reduce motion: midnight spirals half as much')
    rm.evaluate("STYLE.para='on';STYLE.deep='on';applyStyle();tiltAim=[1,1];tiltAt=performance.now();for(let i=0;i<20;i++)tiltStep(.1)")
    ok(rm.evaluate("Math.hypot(tilt[0],tilt[1])<.01") and rm.evaluate("YK.F.mats.liquid.look=YK.look();YK.make({mat:'liquid'});document.querySelector('[data-step=move]').click();(flBody.textContent.match(/reduce motion/g)||[]).length") == 2, 'reduce motion: Parallax and Deep hold still, and say why')
    rm.context.close()

    # offline: the service worker serves the clock with no connection
    pg.goto(URL); pg.wait_for_timeout(1500)
    pg.evaluate("navigator.serviceWorker.ready"); pg.reload(); pg.wait_for_timeout(1000)
    ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1500)
    ok(pg.evaluate("typeof VERSION!=='undefined' && document.fonts.check('500 20px \"Space Grotesk\"')"), 'opens offline, fonts included')
    ok(pg.evaluate("!!window.GPUIO && !!FL"), 'offline: the fluid (gpu-io) is there too')
    ctx.set_offline(False)
    pg.evaluate("fetch('clips/install-iphone-safari.jpg').then(r=>r.blob())"); pg.wait_for_timeout(400)
    ok(pg.evaluate("caches.keys().then(ks=>Promise.all(ks.map(k=>caches.open(k).then(c=>c.keys())))).then(a=>a.flat().every(r=>!r.url.includes('/clips/')))"),
       'the install clips are never kept offline')

    # iPad (1.24.1): Settings sits in the middle, whole, with no transform or backdrop blur left on it for iPadOS to misplace
    ip = page(viewport={"width": 744, "height": 1133}, is_mobile=True, has_touch=True); ip.goto(URL); ip.wait_for_timeout(800)
    ip.evaluate("openPanel()"); ip.wait_for_timeout(700)
    for w_, h_ in [(744, 1133), (1133, 744)]:
        ip.set_viewport_size({"width": w_, "height": h_}); ip.wait_for_timeout(500)
        box = ip.evaluate("(()=>{const r=pn.getBoundingClientRect(),c=getComputedStyle(pn);return [r.left,innerWidth-r.right,r.top,innerHeight-r.bottom,c.transform,c.backdropFilter]})()")
        ok(abs(box[0] - box[1]) < 1 and min(box[:4]) >= 11 and box[4:] == ['none', 'none'], f'iPad {w_}×{h_}: Settings is centred and whole {box}')
    # Chromium can't pretend to be on the Home Screen, so its rule is read and applied by hand
    full = ip.evaluate("""(()=>{const r=[...document.styleSheets].flatMap(x=>[...x.cssRules]).find(r=>r.media&&/standalone/.test(r.media.mediaText)&&/fullscreen/.test(r.media.mediaText)),h=r&&[...r.cssRules].find(q=>q.selectorText==='html');
      if(!h)return null;const e=document.documentElement;e.style.minHeight=h.style.minHeight;return [getComputedStyle(e).minHeight===innerHeight+'px',e.scrollHeight<=innerHeight]})()""")
    ok(full == [True, True], f'on the Home Screen the page asks for the full height, and nothing scrolls {full}')
    ip.context.close()

    # motion on iPhone (1.25.1): a saved Parallax asks on the first touch, at its end (iPhone refuses the start), and only once
    mc = b.new_context(viewport={"width": 390, "height": 664}, has_touch=True, is_mobile=True); mc.add_init_script(SEEN)
    mc.add_init_script("""localStorage.setItem('lc.style','{"para":"on"}');window.asks=0;window.says='refuse';
      window.DeviceOrientationEvent=class extends Event{};DeviceOrientationEvent.requestPermission=()=>{asks++;const e=window.event&&event.type;return says==='refuse'||!/touchend|click/.test(e)?Promise.reject(Error('gesture')):Promise.resolve(says)}""")
    mt = mc.new_page(); mt.goto(URL); mt.wait_for_timeout(600); a0 = mt.evaluate("asks")
    mt.touchscreen.tap(60, 80); mt.wait_for_timeout(150); a1 = mt.evaluate("[asks>0,tiltAsk]"); mt.evaluate("asks=0;says='granted'")
    mt.touchscreen.tap(60, 80); mt.wait_for_timeout(150); mt.touchscreen.tap(60, 120); mt.wait_for_timeout(150)
    ok(a0 == 0 and a1 == [True, ''] and mt.evaluate("[asks,tiltAsk,tiltDenied].join()") == '1,done,false', f'motion: asked on the first touch, again if iPhone refused it, then not again {[a0, a1]}')
    mc.close()

    # larger text: at twice the usual size (as iPhone's largest standard Larger Text setting), nothing runs sideways
    for w_, h_ in [(390, 844), (320, 568)]:
        lt = page(viewport={"width": w_, "height": h_}, is_mobile=True, has_touch=True)
        lt.goto(URL); lt.wait_for_timeout(800); lt.evaluate("document.documentElement.style.setProperty('--t','2px');openPanel()"); lt.wait_for_timeout(500)
        wide = lt.evaluate("""[...document.querySelectorAll('#pn *')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id||e.className||e.tagName).slice(0,5)""")
        lt.evaluate("document.querySelectorAll('#pn details').forEach(d=>{d.removeAttribute('name');d.open=true})")
        for t_ in ('#tCol', '#tHelp', '#tAbout'):
          lt.click(t_); lt.wait_for_timeout(200)
          wide += lt.evaluate("""[...document.querySelectorAll('#pn h2 button,#vCol *,#vHelp *,#vAbout *')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id||e.className||e.tagName).slice(0,5)""")
        ok(not wide, f'larger text (200%) at {w_}px: nothing runs off the side {wide or ""}')
        lt.context.close()

    # welcome: first visit only; what it is and where the settings are; then install steps for the device
    def iphone(ua=SAFARI27, init=None, **kw):
        c = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True, user_agent=ua, **kw)
        if init: c.add_init_script(init)
        w = c.new_page(); w.on("pageerror", lambda e: errs.append(str(e))); w.goto(URL); w.wait_for_timeout(1400); return w
    shown = lambda w: w.evaluate("document.getElementById('ob').classList.contains('open')")
    w = iphone()
    ok(shown(w) and w.is_visible('#ob1') and not w.is_visible('#ob2'), 'welcome: opens on the first visit, at screen 1')
    ok(w.evaluate("!hub.classList.contains('new')&&localStorage.getItem('lc.seen')===WHATS_NEW[0].v"), "what's new: new people (the welcome) see no update dot")
    ok(w.evaluate("document.activeElement.id") == 'obT1' and 'Touch the centre' in w.inner_text('#ob1'), 'welcome: focus on its title; says to touch the centre for settings')
    w.screenshot(path=S + "/welcome-1.png"); audit(w, 'Welcome 1', 'ob')
    w.click('#obNext'); w.wait_for_timeout(300)
    steps = w.inner_text('#obSteps')
    ok(w.is_visible('#ob2') and '≡' in steps and 'View More' in steps and 'Open as Web App' in steps and 'an iPhone, in Safari' in w.inner_text('#obDev'),
       'welcome: Safari 27 on iPhone gets ≡ → Share → View More → Add')
    ok(w.is_visible('#obPlay') and '26 s' in w.inner_text('#obPlay') and not w.is_visible('#obVid'), 'welcome: Safari clip offered, closed until tapped')
    w.click('#obPlay'); w.wait_for_timeout(1200)
    ok(w.evaluate("obVid.src.startsWith('blob:')&&obVid.muted&&obVid.loop&&obVid.playsInline&&obVid.getAttribute('aria-label').includes('Add to Home Screen')"),
       'welcome: the clip plays muted, looping, inline, from memory, with the steps as its label')
    w.screenshot(path=S + "/welcome-2.png"); audit(w, 'Welcome 2 with clip', 'ob')
    w.click('#obChange'); w.select_option('#obOs', 'android'); w.select_option('#obBr', 'chrome'); w.wait_for_timeout(200)
    ok('Install app' in w.inner_text('#obSteps') and not w.is_visible('#obClip') and w.evaluate("JSON.parse(localStorage.getItem('lc.device')).os") == 'android',
       'welcome: Not right? Change switches the steps, hides the clip, and is remembered')
    w.select_option('#obOs', 'iphone'); w.select_option('#obBr', 'safari'); w.wait_for_timeout(200)
    ok(w.evaluate("localStorage.getItem('lc.device')") is None, 'welcome: choosing the detected device again goes back to detecting')
    w.click('#obDone'); w.wait_for_timeout(300)
    ok(not shown(w) and w.evaluate("localStorage.getItem('lc.welcomed')") == '1' and w.evaluate("document.activeElement.id") == 'hub',
       'welcome: Start the clock closes it, remembers, and leaves focus on the centre')
    w.reload(); w.wait_for_timeout(1400); ok(not shown(w), 'welcome: not shown again')
    w.click('#hub', force=True); w.wait_for_timeout(500); w.click('#tHelp'); w.wait_for_timeout(200); w.click('#vHelp details:has(#howTo) summary'); w.click('#howTo'); w.wait_for_timeout(1200)
    ok(shown(w) and w.is_visible('#ob2') and not w.evaluate("document.getElementById('pn').classList.contains('open')"), 'welcome: Help → Show me how opens the install screen')
    ok(w.is_visible('#obVid') and w.evaluate("obVid.src.startsWith('blob:')") and w.inner_text('#obDone') == 'Done' and not w.is_visible('#obBack') and not w.inner_text('#obStep2'),
       'how to: from Help, the video is already open, with Done and no welcome steps')
    if not w.is_visible('#obBr'): w.click('#obChange')
    w.select_option('#obBr', 'chrome')
    try: w.wait_for_function("Math.round(obVid.duration)===24", timeout=8000)   # Chrome's is 24 s, Safari's 26
    except Exception: pass
    ok(w.is_visible('#obVid') and 'Chrome' in w.inner_text('#obCap') and w.evaluate("Math.round(obVid.duration)") == 24, "how to: changing the browser plays that browser's video")
    w.select_option('#obBr', 'safari')
    w.keyboard.press('Escape'); w.wait_for_timeout(200); ok(not shown(w), 'welcome: Escape closes it')
    w.click('#hub', force=True); w.wait_for_timeout(500)
    w.click('#tCol'); ok('Add to your Home Screen' in w.inner_text('#vCol .how') and 'video' in w.inner_text('#vCol .how'), 'how to: a row in the card at the top of Settings')
    w.click('#vCol .how'); w.wait_for_timeout(1200); ok(shown(w) and w.is_visible('#obVid'), 'how to: from Settings, the video is already open'); audit(w, 'How to', 'ob')
    w.click('#obDone'); w.wait_for_timeout(200); ok(not shown(w), 'how to: Done closes it')
    w.context.close()
    w = iphone(SAFARI26); w.click('#obNext'); w.wait_for_timeout(200)
    ok('⋯' in w.inner_text('#obSteps') and not w.is_visible('#obClip'), 'welcome: Safari 26 gets ⋯ and no clip')
    w.context.close()
    w = iphone(init="localStorage.setItem('lc.hinted','1')")
    ok(not shown(w), 'welcome: not shown to people who were already here')
    w.context.close()
    # Lights is gone (1.35.0): clocks left on it, or on one of its palettes, open on something of their own
    def kept_on(pal, style, extra=''):
        return iphone(init="localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off');if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('lc.palette','%s');localStorage.setItem('lc.style','%s');%s}" % (pal, style, extra))
    SAVED = "(()=>{const s=JSON.parse(localStorage.getItem('lc.style'));return s.mat+' '+localStorage.getItem('lc.palette')+' '+s.secs+' '+!!(s.kept&&s.kept.lights)})()"
    GONE = [('fairylights', '{"mat":"lights","secs":"on","face":"marks","kept":{"liquid":{"pal":"seine","secs":"off","face":"plain","para":"off","deep":"on"}}}', 'liquid seine off false', 'a clock left on Lights opens on the liquid as it was'),
            ('fairylights', '{"mat":"lights","secs":"on"}', 'liquid marquis on false', 'and on Marquis if the liquid was never used'),
            ('holly', '{"mat":"sand","secs":"on"}', 'sand golden on false', "a Lights palette on the sand gives way to the sand's first"),
            ('frost', '{"mat":"stars","secs":"on"}', 'stars deepblue on false', "and in Starlight to Starlight's"),
            ('seine', '{"mat":"liquid","secs":"off","kept":{"lights":{"pal":"holly"},"sand":{"pal":"sherbet","secs":"off","face":"plain"}}}', 'liquid seine off false', 'someone who only tried Lights keeps what they have')]
    for pal, style, want, msg in GONE:
        w = kept_on(pal, style); got = w.evaluate(SAVED); w.reload(); w.wait_for_timeout(500); again = w.evaluate(SAVED)
        ok(got == want == again, f'Lights gone: {msg} ({got})')
        if pal == 'seine': w.evaluate("YK.make({mat:'sand'})"); ok(w.evaluate("palId==='golden'&&STYLE.secs==='off'"), 'Lights gone: a palette kept for another material gives way too')
        w.context.close()
    w = kept_on('mine1', '{"mat":"lights"}', "localStorage.setItem('lc.mine',JSON.stringify([{name:'Ours',bulbs:['#ff3324'],paper:['#63755a','#2f4a35','#6e3a30'],base:'#0e1711',c1:'#1f6b3a',c2:'#8c1f1f',accent:'#c8302a',highlight:'#ff5a48',hands:'#f4efe0',s1:'#2fcf57',s2:'#f6e6c0',s3:'#ff3324'},null,null]))")
    ok(w.evaluate("STYLE.mat==='liquid'&&YK.F.list[0].name==='Ours'&&YK.F.list[0].look.style.mat==='liquid'&&YK.F.list[0].look.own.base==='#0e1711'"), 'Lights gone: a palette of your own made from one of its five stays')
    w.context.close()
    w = iphone(init="Object.defineProperty(navigator,'standalone',{value:true})")
    ok(shown(w) and w.inner_text('#obNext') == 'Start the clock' and not w.is_visible('#howWrap'), 'welcome: installed, just screen 1, and no How to install')
    w.click('#obNext'); w.wait_for_timeout(200); ok(not shown(w), 'welcome: installed, Start the clock closes it')
    w.click('#hub', force=True); w.wait_for_timeout(500); w.click('#tCol'); ok(not w.is_visible('#vCol .how'), 'how to: installed, not in Settings')
    w.click('#tAbout'); w.click('#vAbout .how'); w.wait_for_timeout(1200)
    ok(shown(w) and w.is_visible('#obVid') and 'Already installed' in w.inner_text('#obDev'), 'how to: installed, About still shows it, for someone else')
    w.context.close()

    ok(not errs, f'no page errors {errs or ""}')
    b.close()
print('\n' + ('All checks passed.' if not fails else f'{len(fails)} failed.'))
