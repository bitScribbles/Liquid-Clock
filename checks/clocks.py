"""Browser checks for Your clocks (1.40.0): changing a clock by tapping it, and keeping six. Run from the repo root, on its own or beside the others:
    python3 checks/clocks.py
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
fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)
OLD = {'name': 'Ours', 'base': '#f7f5f0', 'c1': '#f22614', 'c2': '#ff8c14', 'accent': '#8c26c7', 'highlight': '#ff1a94', 'hands': '#7a4a7e', 's1': '#1f4dff', 's2': '#edb32e', 's3': '#009ead'}
# where a point of the clock is on the screen: angle, distance (half the short side is 1)
SPOT = "([a,r])=>{const c=getComputedStyle(document.documentElement),u=Math.min(W,H)/2,S=state(),t=typeof a==='string'?S[a]:a;return[W/2+(parseFloat(c.getPropertyValue('--side'))||0)+Math.sin(t)*r*u,H/2+(parseFloat(c.getPropertyValue('--up'))||0)-Math.cos(t)*r*u]}"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    errs = []
    def page(pal='marquis', mat='liquid', clock='hands', w=390, h=844, mine=None, style=None, **kw):
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=True, service_workers='block', **kw)
        st = {"mat": mat, "clock": clock, "secs": "on", "face": "marks", "dot": "on", "h24": "off", **(style or {})}
        c.add_init_script("(()=>{const T=new Date(2026,11,22,10,9,24)-Date.now(),N=Date.now;Date.now=()=>N.call(Date)+T;if(localStorage.getItem('lc.style'))return;for(const[k,v]of Object.entries(%s))localStorage.setItem(k,v)})()" % json.dumps(
            {"lc.welcomed": "1", "lc.palette": pal, "lc.style": json.dumps(st), **({"lc.mine": json.dumps(mine)} if mine else {})}))
        g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(1000); return g
    def audit(g, el, tag):
        g.evaluate(axe); r = g.evaluate("i=>axe.run(document.getElementById(i),{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(' | ')))", el)
        ok(not r, f'{tag} axe: {r or "none"}')
        s = g.evaluate("i=>[...document.querySelectorAll('#'+i+' button')].filter(e=>e.offsetParent).map(e=>[e.id||e.textContent||e.getAttribute('aria-label'),e.offsetWidth,e.offsetHeight]).filter(([n,w,h])=>h<44||w<(/^Only/.test(n)?32:44))", el)
        ok(not s, f'{tag}: controls are big enough to tap {s or ""}')
    def tap(g, a, r):
        g.touchscreen.tap(*g.evaluate(SPOT, [a, r])); g.wait_for_timeout(900); return g.evaluate("YK.ed.part")
    look = lambda g: g.evaluate("JSON.stringify([OWN,STYLE.mat,STYLE.clock])")
    calm = "!(STARS&&STARS.jumping>=0)&&!tide&&!pn.classList.contains('open')"

    # palettes made before
    g = page('mine1', 'sand', mine=[OLD, None, {**OLD, 'name': '', 'base': '#0b0a14'}], style={"kept": {"stars": {"pal": "mine1", "secs": "off", "face": "plain"}, "liquid": {"pal": "seine", "secs": "off", "face": "plain"}}})
    r = g.evaluate("YK.list.map(c=>[c.name,c.style.mat,c.style.secs,c.pal.base].join())")
    ok(r == ['Ours,sand,on,#f7f5f0', 'Palette 3,liquid,off,#0b0a14', 'Ours, Starlight,stars,off,#f7f5f0'], f'palettes made before become clocks, in the materials they were used in {r}')
    ok(g.evaluate("palId==='own'&&STYLE.mat==='sand'&&PAL.base==='#f7f5f0'&&JSON.parse(localStorage.getItem('lc.mine'))[0].name==='Ours'"), "what was showing stays, and the old palettes aren't touched")
    g.evaluate("setMat('stars');applyPalette();applyStyle()"); ok(g.evaluate("palId==='deepblue'"), "another material goes back to a palette that's there")
    g.reload(); g.wait_for_timeout(600); ok(g.evaluate("YK.list.length") == 3, 'and it happens once'); g.context.close()
    g = page(); ok(g.evaluate("!YK.list.length&&palId==='marquis'"), 'nothing made before: nothing is'); g.context.close()

    # changing one, in each material
    WANT = {'stars': [('ha', .35, 'hour'), ('ma', .6, 'minute'), ('sa', .91, 'secs'), (4.2, .7, 'back')], 'sand': [('ha', .1, 'time'), ('sa', .91, 'secs')], 'liquid': [('ha', .35, 'time'), ('ma', .6, 'time'), ('sa', .7, 'secs')]}
    for mat, pal, clock in (('stars', 'twinsuns', 'hands'), ('sand', 'island', 'digits'), ('liquid', 'ballerina', 'hands')):
        g = page(pal, mat, clock); g.touchscreen.tap(195, 422); g.wait_for_timeout(500); g.click('#ykNow'); g.wait_for_timeout(700)
        ok(g.evaluate("(()=>{const s=ykSheet.getBoundingClientRect(),u=parseFloat(document.documentElement.style.getPropertyValue('--up'));return s.bottom<=innerHeight+1&&H/2+u+Math.min(W,H)*.47<=s.top+1})()"), f'{mat}: the clock is clear of the controls')
        got = [tap(g, a, r) for a, r, _ in WANT[mat]]; ok(got == [w for *_, w in WANT[mat]] and g.evaluate(calm), f'{mat}: a tap picks the part under it, and sets nothing off {got}')
        audit(g, 'ykMake', mat)
        r = g.evaluate("""()=>{const draw=()=>{const S=state();S.pu=0;if(sandOn()){const s=sandState(S,1e9);SAND.draw(PAL.sand,s);}else if(starsOn()){STARS.draw(PAL.stars,starState(S));}else return null;const c=document.createElement('canvas'),v=sandOn()?SAND.canvas:STARS.canvas;c.width=v.width;c.height=v.height;const x=c.getContext('2d');x.drawImage(v,0,0);return x.getImageData(0,0,c.width,c.height).data;};
          const n=(a,b)=>{let k=0;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>12)k++;return k;},R=Date.now,t=R();Date.now=()=>t;const o={};for(const p of YK.parts())for(const k of p.keys){const was=OWN[k],A=draw();if(!A)break;const s=n(A,draw());OWN[k]='#38ff5a';if(was==='#38ff5a')OWN[k]='#ff38c0';applyPalette();o[k]=n(A,draw())-s;OWN[k]=was;applyPalette();}Date.now=R;return o;}""")
        if mat != 'liquid': ok(len(r) >= 5 and all(v > 60 for v in r.values()), f'{mat}: every colour offered changes the picture {r}')
        s0 = look(g); g.click('#ykIdeas button:nth-child(3)'); s1 = look(g); g.click('#ykLuck'); s2 = look(g); g.click('#ykUndo'); s3 = look(g); g.click('#ykUndo'); s4 = look(g)
        ok(len({s0, s1, s2}) == 3 and s3 == s1 and s4 == s0 and g.is_disabled('#ykUndo'), f'{mat}: a colour, Surprise me, and Undo back through both')
        g.evaluate("for(const v of [200,230,260]){ykHue.value=v;ykHue.dispatchEvent(new Event('input',{bubbles:true}))}ykHue.dispatchEvent(new Event('change',{bubbles:true}))"); s5 = look(g); g.click('#ykUndo'); ok(s5 != s4 and look(g) == s4, f'{mat}: a slide is one step')
        if mat == 'liquid': r = g.evaluate("(()=>{const f=i=>lum(hex(i)),o=[];for(let i=0;i<40;i++){ykLuck.click();o.push(Math.abs(f(OWN.hands)-f(OWN.base)))}return Math.min(...o)})()"); ok(r > .3, f'Surprise me keeps the hands clear of the background ({r:.2f})')
        else: g.click('#ykLuck')
        mid = look(g); g.click('#ykCancel'); ok(g.evaluate("p=>palId===p&&!YK.ed", pal), f'{mat}: Cancel puts it back'); g.click('#ykSay button'); ok(look(g) == mid, f'{mat}: and Undo brings the changes back')
        g.click('[data-tab=kind]'); g.click('[data-set=clock][data-v=stacked]'); g.fill('#ykName', 'Night <b>owl</b>'); g.click('#ykSave'); g.wait_for_timeout(2500)
        r = g.evaluate("(c=>[YK.list.length,c.name,c.style.clock,c.style.mat,(c.pic||'').length,palId])(YK.list[0])"); ok(r[:4] == [1, 'Night <b>owl</b>', 'stacked', mat] and 3000 < r[4] < 150000 and r[5] == 'own', f'{mat}: saved whole, with a picture {r}')
        g.reload(); g.wait_for_timeout(600); ok(g.evaluate("palId==='own'&&STYLE.clock==='stacked'&&JSON.stringify(OWN)===JSON.stringify(YK.list[0].pal)"), f'{mat}: still there after a reload')
        g.context.close()
    g = page('twinsuns', 'stars'); r = g.evaluate("(()=>{const f=()=>JSON.stringify([PAL.stars.h,PAL.stars.m,PAL.stars.g1]),a=f();YK.change(null);const b=f();OWN={...PRESETS.marquis};applyPalette();const o=JSON.stringify(PAL.stars.h)===JSON.stringify(PAL.stars.s);OWN.highlight='#000000';applyPalette();return[a===b,o,PAL.stars.h.every(isFinite)]})()")
    ok(all(r), f"Starlight: one made from Twin suns keeps both blades; a palette without the new colours lends its tips; black doesn't break it {r}"); g.context.close()
    g = page(style={"cut": "on"}); ok(g.evaluate("YK.parts().map(p=>p.id).join()") == 'back,flecks,base', 'Cut-out: the hands are windows, so they have no colour to pick'); g.context.close()

    # the list
    g = page('deepblue', 'stars'); g.evaluate("YK.change(null)"); g.click('#ykSave'); g.wait_for_timeout(1800)
    g.evaluate("(()=>{const c=JSON.parse(localStorage.getItem('lc.clocks'));for(let i=1;i<5;i++)c.list.push({...c.list[0],id:'x'+i,name:'Clock '+i});localStorage.setItem('lc.clocks',JSON.stringify(c))})()"); g.reload(); g.wait_for_timeout(700)
    ok(g.evaluate("(()=>{openPanel();return ykRow.textContent})()") == 'Your clocks5 of 6 saved. Showing Starlight 1Open', 'Settings says how many, and which is showing')
    g.wait_for_timeout(500); g.click('#ykRow'); g.wait_for_timeout(200); audit(g, 'ykList', 'the list'); g.click('[data-new]'); g.wait_for_timeout(300)
    ok(g.input_value('#ykName') == 'Starlight 2', 'a new one has a plain name that is free'); g.click('#ykSave'); g.wait_for_timeout(200)
    g.evaluate("YK.openList()"); ok(g.evaluate("YK.list.length===6&&!document.querySelector('[data-new]')&&!ykFull.hidden&&ykGrid.getBoundingClientRect().bottom<innerHeight"), 'six: they fit one screen, there is no new one, and it says why')
    g.click('#ykDone'); g.evaluate("palId='violet';applyPalette();YK.change(null)"); ok(g.evaluate("!YK.ed&&!ykList.hidden"), 'a seventh opens the list instead')
    g.click('#ykEdit'); audit(g, 'ykList', 'editing the list'); g.fill('[data-name=x1]', 'Kitchen'); g.click('[data-del=x2]'); ok(g.evaluate("YK.list.length===5&&YK.list[1].name==='Kitchen'&&JSON.parse(localStorage.getItem('lc.clocks')).list.length===5"), 'renamed and deleted')
    g.click('#ykSay button'); ok(g.evaluate("YK.list.length===6&&YK.list[2].id==='x2'"), 'and Undo puts it back in its place')
    g.click('#ykEdit'); g.click('[data-wear=x3]'); g.evaluate("openPanel()"); g.wait_for_timeout(400); g.click('[data-k=secs]'); ok(g.evaluate("YK.list.find(c=>c.id==='x3').style.secs==='off'&&YK.list.find(c=>c.id==='x4').style.secs==='on'"), "an option changed in Settings is saved with the clock that's showing, and no other")
    g.click('.pc[data-id=darkred]'); ok('Showing' not in g.inner_text('#ykRow') and g.evaluate("YK.list.length===6"), 'a palette from the list takes the saved clock off')
    g.evaluate("closePanel();YK.openList()"); g.keyboard.press('Escape'); ok(g.evaluate("ykList.hidden"), 'Escape closes the list'); g.context.close()

    # sideways, small and with larger text
    for w, h, t in ((844, 390, 1), (320, 568, 1), (390, 844, 2), (320, 568, 2), (820, 1180, 1)):
        g = page(w=w, h=h); g.evaluate("t=>{if(t>1)document.documentElement.style.setProperty('--t','2px');YK.change(null)}", t); g.wait_for_timeout(500)
        off = "i=>[...document.querySelectorAll('#'+i+' *')].filter(e=>e.offsetParent&&!e.closest('#ykParts,#ykIdeas')&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)).map(e=>e.id||e.className||e.textContent).slice(0,5)"
        a = g.evaluate(off, 'ykMake'); top = g.evaluate("ykSheet.getBoundingClientRect().height<innerHeight*.63||ykSheet.getBoundingClientRect().left>innerWidth*.4"); g.click('#ykSave'); g.evaluate("YK.openList();ykEdit.click()"); a += g.evaluate(off, 'ykList')
        ok(not a and top, f'{w} by {h}, text x{t}: nothing runs off the side, and the clock has room {a or ""}'); g.context.close()
    g = page(reduced_motion='reduce'); g.evaluate("YK.change(null)"); ok(g.evaluate("getComputedStyle(bg).transitionDuration") == '0s', 'reduce motion: the clock moves up at once'); g.context.close()
    c = b.new_context(viewport={"width": 390, "height": 500}); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(URL + '?embed'); g.wait_for_timeout(500); ok(g.evaluate("!YK.list.length&&localStorage.length===0"), "on bitscribbles.com's card it keeps nothing"); c.close()
    ok(not errs, f'no page errors {errs or ""}'); b.close()
print('\n' + ('All Your clocks checks passed.' if not fails else f'{len(fails)} failed.'))
