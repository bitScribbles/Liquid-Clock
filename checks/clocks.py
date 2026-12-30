"""Browser checks for choosing a clock (1.40.0): material, face, colour and motion, and My clocks, which keeps six. Run from the repo root, on its own or beside the others:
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
            {"lc.welcomed": "1", "lc.count": "off", "lc.palette": pal, "lc.style": json.dumps(st), **({"lc.mine": json.dumps(mine)} if mine else {})}))
        g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(1000); return g
    def audit(g, el, tag):
        g.evaluate(axe); r = g.evaluate("i=>axe.run(document.getElementById(i),{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(' | ')))", el)
        ok(not r, f'{tag} axe: {r or "none"}')
        s = g.evaluate("i=>[...document.querySelectorAll('#'+i+' button')].filter(e=>e.offsetParent).map(e=>[e.id||e.textContent||e.getAttribute('aria-label'),e.offsetWidth,e.offsetHeight]).filter(([n,w,h])=>h<44||w<(/^Only/.test(n)?32:44))", el)
        ok(not s, f'{tag}: controls are big enough to tap {s or ""}')
    def tap(g, a, r):
        g.touchscreen.tap(*g.evaluate(SPOT, [a, r])); g.wait_for_timeout(900); return g.evaluate("YK.ed.sub.col==='own'&&YK.ed.part")
    look = lambda g: g.evaluate("JSON.stringify(YK.look())")
    calm = "!(STARS&&STARS.jumping>=0)&&!tide&&!pn.classList.contains('open')"
    c_ = lambda g, *ss: [g.click(x, timeout=60000) for x in ss]
    def hub(g): c_(g, '#hub'); g.wait_for_timeout(450)

    # what people had before 1.40.0
    kept = {"stars": {"pal": "mine1", "secs": "off", "face": "plain"}, "liquid": {"pal": "seine", "secs": "off", "face": "plain", "para": "off", "deep": "on"}}
    g = page('mine1', 'sand', mine=[OLD, None, {**OLD, 'name': '', 'base': '#0b0a14'}], style={"kept": kept})
    r = g.evaluate("YK.F.list.map(c=>[c.name,c.look.style.mat,c.look.style.secs,c.look.own.base].join())")
    ok(r == ['Ours,sand,on,#f7f5f0', 'Palette 3,liquid,off,#0b0a14', 'Ours, Starlight,stars,off,#f7f5f0'], f'before: palettes a person made become clocks, in the materials they were used in {r}')
    ok(g.evaluate("palId==='own'&&STYLE.mat==='sand'&&PAL.base==='#f7f5f0'&&YK.F.on===YK.F.list[0].id&&JSON.parse(localStorage.getItem('lc.mine'))[0].name==='Ours'"), "before: what was showing stays, and the old palettes aren't touched")
    r = g.evaluate("(l=>[l.pal,l.style.secs,l.style.face,l.style.deep].join())(YK.F.mats.liquid.look)")
    ok(r == 'seine,off,plain,on' and g.evaluate("!YK.F.mats.stars&&YK.F.list[2].look.style.face==='plain'"), f'before: a material is as it was left, unless that is a saved clock now {r}')
    g.reload(); g.wait_for_timeout(600); ok(g.evaluate("YK.F.list.length===3&&palId==='own'&&PAL.base==='#f7f5f0'"), 'before: and it happens once'); g.context.close()
    g = page(); ok(g.evaluate("!YK.F.list.length&&palId==='marquis'&&!YK.F.on"), 'before: with no palettes made, no clocks are')
    hub(g); ok(g.evaluate("YK.listed()&&document.activeElement===tClk&&getComputedStyle(flList.querySelector('.flMats')).gridTemplateColumns.split(' ').length===1&&[...flList.querySelectorAll('.flMats img')].filter(i=>/pictures/.test(i.src)).length>=2"), 'Clocks opens first: three materials, with pictures of how they come')
    g.context.close()
    g = page('golden', 'liquid'); hub(g); c_(g, '#flList [data-mat=liquid]', '[data-step=col]'); ok(g.evaluate("!!document.querySelector('[data-pal=golden][aria-pressed=true]')&&palId==='golden'"), "before: another material's palette stays, and is among the palettes"); g.context.close()
    g = page('own', 'liquid', style={"kept": {}}); ok(g.evaluate("palId==='marquis'"), 'before: a palette that is gone gives way to the first one'); g.context.close()

    # the whole way through, in each material: face, colour, motion, save, change
    WANT = {'stars': [('ha', .35, 'hour'), ('ma', .6, 'minute'), ('sa', .91, 'secs'), (4.2, .7, 'back')], 'sand': [('ha', .3, 'time'), ('sa', .91, 'secs')], 'liquid': [('ha', .35, 'time'), ('ma', .6, 'time'), ('sa', .7, 'secs')]}
    for mat, pal, w, h in (('stars', 'twinsuns', 320, 568), ('sand', 'island', 393, 739), ('liquid', 'ballerina', 393, 739)):
        g = page(pal, mat, w=w, h=h); hub(g); audit(g, 'pn', f'{mat}, Clocks'); c_(g, f'#flList [data-mat={mat}]'); g.wait_for_timeout(700)
        ok(g.evaluate("m=>STYLE.mat===m&&YK.ed.step==='face'&&!!document.querySelector('[data-tog=cut]')===(m==='liquid')", mat), f'{mat}: opens on Face, with Cut-out only for the liquid')
        ok(g.evaluate("(()=>{const s=ykSheet.getBoundingClientRect(),u=parseFloat(document.documentElement.style.getPropertyValue('--up'));return s.bottom<=innerHeight+1&&(innerHeight<600||H/2+u+Math.min(W,H)*.47<=s.top+30)})()"), f'{mat}: the clock is clear of the controls')
        g.evaluate("off=new Date(2026,11,22,10,9,44)-Date.now()"); got = [tap(g, a, r) for a, r, _ in WANT[mat]]; g.evaluate("off=0"); ok(got == [x for *_, x in WANT[mat]] and g.evaluate(calm), f'{mat}: a tap picks the part under it, and sets nothing off {got}')
        c_(g, '#flUp', '[data-step=face]'); audit(g, 'ykMake', f'{mat}, Face')
        for k in ('secs', 'face'):
            v = g.evaluate("k=>STYLE[k]", k); c_(g, f'[data-tog={k}]'); a = g.evaluate("k=>STYLE[k]", k); c_(g, f'[data-tog={k}]'); ok(a != v and g.evaluate("k=>STYLE[k]", k) == v, f'{mat}: {k} on and off ({v}, {a})')
        c_(g, '[data-set=clock][data-v=digits]', '[data-set=dot][data-v=dots]'); ok(g.evaluate("innerHeight<700||flBody.scrollHeight-flBody.clientHeight<2"), f'{mat}: what goes with digits fits')
        audit(g, 'ykMake', f'{mat}, Digits'); c_(g, '#ykUndo', '#ykUndo'); ok(g.evaluate("STYLE.dot==='on'&&STYLE.clock==='hands'"), f'{mat}: Undo goes back a step at a time')
        # colour
        c_(g, '[data-step=col]'); audit(g, 'ykMake', f'{mat}, Colour')
        ok(g.evaluate("m=>[...document.querySelectorAll('[data-pal]')].every(b=>(PRESETS[b.dataset.pal].sand?'sand':PRESETS[b.dataset.pal].star?'stars':'liquid')===m)", mat), f'{mat}: only its own palettes')
        s0 = look(g); c_(g, '[data-part]'); ok(look(g) == s0, f'{mat}: looking at a part changes nothing'); audit(g, 'ykMake', f'{mat}, one part')
        c_(g, '#ykIdeas button:nth-child(3)'); s1 = look(g); c_(g, '[data-mix]'); audit(g, 'ykMake', f'{mat}, mixing')
        ok(g.evaluate("innerHeight<=640||ykLit.getBoundingClientRect().bottom<=flBody.getBoundingClientRect().bottom+1"), f'{mat}: both sliders fit')
        g.evaluate("for(const v of [200,230,260]){ykHue.value=v;ykHue.dispatchEvent(new Event('input',{bubbles:true}))}ykHue.dispatchEvent(new Event('change',{bubbles:true}))"); s2 = look(g); c_(g, '#ykUndo'); a = look(g); c_(g, '#ykUndo')
        ok(len({s0, s1, s2}) == 3 and a == s1 and look(g) == s0, f'{mat}: a slide is one step, and so is a colour')
        c_(g, '#flUp', '#flUp', '[data-luck]'); s3 = look(g); c_(g, '[data-pal]:nth-child(3)'); a = look(g); c_(g, '[data-pal=own]'); ok(a != s3 and look(g) == s3, f'{mat}: Surprise me joins the palettes as Yours, and comes back')
        r = g.evaluate("""()=>{const draw=()=>{const S=state();S.pu=0;if(sandOn()){const s=sandState(S,1e9);SAND.draw(PAL.sand,s);}else if(starsOn()){STARS.draw(PAL.stars,starState(S));}else return null;const c=document.createElement('canvas'),v=sandOn()?SAND.canvas:STARS.canvas;c.width=v.width;c.height=v.height;const x=c.getContext('2d');x.drawImage(v,0,0);return x.getImageData(0,0,c.width,c.height).data;};
          const n=(a,b)=>{let k=0;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>12)k++;return k;},R=Date.now,t=R();Date.now=()=>t;const o={};for(const p of YK.parts())for(const k of p.keys){const was=OWN[k],A=draw();if(!A)break;const s=n(A,draw());OWN[k]='#38ff5a';if(was==='#38ff5a')OWN[k]='#ff38c0';applyPalette();o[k]=n(A,draw())-s;OWN[k]=was;applyPalette();}Date.now=R;return o;}""")
        if mat != 'liquid': ok(len(r) >= 5 and all(v > 60 for v in r.values()), f'{mat}: every colour offered changes the picture {r}')
        else: r = g.evaluate("(()=>{const f=i=>lum(hex(i)),o=[];for(let i=0;i<40;i++){document.querySelector('[data-luck]').click();o.push(Math.abs(f(OWN.hands)-f(OWN.base)))}return Math.min(...o)})()"); ok(r > .3, f'Surprise me keeps the hands clear of the background ({r:.2f})')
        # motion
        c_(g, '[data-step=move]'); audit(g, 'ykMake', f'{mat}, Motion'); ok(g.evaluate("m=>!!document.querySelector('[data-tog=deep]')===(m!=='stars')", mat), f'{mat}: Deep where it works')
        c_(g, '[data-tog=para]'); ok(g.evaluate("STYLE.para==='on'"), f'{mat}: Parallax')
        ok('Touch and depth' in g.inner_text('#flBody') and 'Every day' not in g.inner_text('#flBody'), f'{mat}: Motion has Touch and depth, and Moments')
        FAR = "sandOn()?SAND.struck>=0:starsOn()?STARS.jumping>=0:!!tide"; x, y = g.evaluate(SPOT, [5.6, .5]); c_(g, '[data-tog=touch]'); g.touchscreen.tap(x, y); g.wait_for_timeout(150)
        ok(g.evaluate(f"STYLE.touch==='off'&&YK.look().style.touch==='off'&&!({FAR})"), f'{mat}: Touch off, a tap does nothing'); c_(g, '[data-tog=touch]'); ok(g.evaluate("STYLE.touch==='on'"), f'{mat}: and on again')
        if mat != 'sand':
            x, y = g.evaluate(SPOT, [5.6, .5]); g.touchscreen.tap(x, y); g.wait_for_timeout(150); ok(g.evaluate("(starsOn()?STARS.jumping>=0:!!tide)&&YK.ed.step==='move'"), f'{mat}: under Motion the clock takes a tap as it always does')
        c_(g, '[data-sub=move][data-v=mom]'); g.wait_for_timeout(4000); audit(g, 'ykMake', f'{mat}, Moments')
        c_(g, '[data-tog=nys]', '[data-tog=hours]'); ok(g.evaluate("STYLE.nys==='on'&&STYLE.hours==='off'&&!document.querySelector('#vCol [data-k=nys]')"), f"{mat}: New Year's sound is beside New Year, not in Settings"); c_(g, '[data-tog=nys]', '[data-tog=hours]')
        r = g.evaluate("""()=>{const at=(D,h,m,s)=>{const d=new Date(2026,5,D,h,m,s);off=+d-Date.now();const S=state();return[S.mx>=-60&&S.mx<60,S.gth[0]>0||S.frz>0,S.spw>0,[S.dsd,starState(S).day].join()]};
          const o=[at(10,23,59,40),at(11,0,0,20)];setOption('mid','off');o.push(at(10,23,59,40),at(11,0,0,20));window.NY_TRYING=true;o.push(at(10,23,59,40));window.NY_TRYING=false;setOption('mid','on');off=0;state();return o}""")
        ok([x[:3] for x in r] == [[True, True, False]] * 2 + [[False, False, True]] * 2 + [[True, True, False]] and r[0][3] != r[1][3] and r[2][3] == r[3][3], f"{mat}: Midnight off, twelve is an hour like any other and nothing jumps; See it still shows it")
        c_(g, '[data-tog=mid]'); ok(g.evaluate("STYLE.mid==='off'&&!('mid' in YK.look().style)"), f"{mat}: Midnight's switch is the person's, not the clock's"); c_(g, '[data-tog=mid]')
        r = g.evaluate("""async()=>{const o=[];for(let i=0;i<3;i++)o.push(await new Promise(ok=>setTimeout(()=>{lastDraw=performance.now()+150;YK.shot(64,(c,x)=>ok(Math.max(...x.getImageData(0,0,64,64).data.filter((v,i)=>i%4<3))))},250)));return o}"""); ok(min(r) > 20, f'{mat}: a picture taken in a frame the clock skips is not black {r}')
        c_(g, '[data-see=hour]'); g.wait_for_timeout(1600); ok(g.evaluate("new Date(Date.now()+off).getMinutes()===59&&YK.showing==='hour'&&window.NY_TRYING===true"), f"{mat}: See it shows the hour, and no nudge goes off by that time")
        c_(g, '[data-see=mid]'); g.wait_for_timeout(1600); ok(g.evaluate("(x=>x<0&&x>-20)(state().mx)"), f'{mat}: and midnight'); c_(g, '[data-see=mid]'); g.wait_for_timeout(1600); ok(g.evaluate("off===0&&!YK.showing&&!window.NY_TRYING"), f'{mat}: and back to the time')
        # save, change, leave, save as, update
        c_(g, '#ykSave'); audit(g, 'flAsk', f'{mat}, naming'); g.fill('#flIn', 'Night <b>owl</b>'); c_(g, '#flAsk .go'); g.wait_for_timeout(6500 if mat == 'sand' else 2500)
        r = g.evaluate("(c=>[YK.F.list.length,c.name,c.look.style.mat,(c.pic||'').length,YK.F.on===c.id,!YK.ed])(YK.F.list[0])"); ok(r[:3] == [1, 'Night <b>owl</b>', mat] and 3000 < r[3] < 150000 and r[4] and r[5], f'{mat}: saved whole, with a picture {r}')
        hub(g); audit(g, 'pn', f'{mat}, My clocks'); c_(g, '[data-wear]'); sv = look(g); ok(g.evaluate("!!YK.ed.base&&ykSave.disabled"), f'{mat}: tapping the one that shows changes it'); c_(g, '[data-step=face]', '[data-set=clock][data-v=stacked]')
        ok(g.evaluate("YK.F.list[0].look.style.clock==='hands'"), f'{mat}: the saved one waits for Save'); c_(g, '#flDone'); audit(g, 'flAsk', f'{mat}, leaving'); c_(g, '[data-ask=drop]'); ok(look(g) == sv, f'{mat}: left as it was')
        hub(g); c_(g, '[data-wear]', '[data-step=face]', '[data-set=clock][data-v=stacked]', '#ykSave', '[data-ask=asnew]', '#flAsk .go'); g.wait_for_timeout(300); ok(g.evaluate("YK.F.list.map(c=>c.look.style.clock).join()") == 'hands,stacked', f'{mat}: saved as a new one')
        hub(g); c_(g, '[data-wear]:nth-child(2)', '[data-step=face]', '[data-set=clock][data-v=digits]', '#flBack', '[data-ask=update]'); g.wait_for_timeout(300); a = g.evaluate("YK.F.list[1].look.style.clock==='digits'&&YK.listed()"); c_(g, '#ykSay button'); ok(a and g.evaluate("YK.F.list[1].look.style.clock==='stacked'&&STYLE.clock==='stacked'"), f'{mat}: updated, back to Clocks, and Undo')
        o = 'stars' if mat == 'liquid' else 'liquid'; c_(g, f'#flList [data-mat={o}]', '[data-step=mat]'); audit(g, 'ykMake', f'{mat}, Material'); c_(g, f'#ykMake [data-mat={mat}]'); ok(g.evaluate("m=>JSON.stringify(YK.look())===JSON.stringify(YK.fresh(m))", mat), f'{mat}: starts afresh once its look is saved')
        c_(g, '[data-step=face]', '[data-set=clock][data-v=stacked]', '[data-step=col]', '[data-pal]:nth-child(2)'); un = look(g); c_(g, '[data-step=mat]', f'#ykMake [data-mat={o}]', f'#ykMake [data-mat={mat}]'); ok(look(g) == un, f"{mat}: a look that isn't saved is as it was left when you come back to it")
        c_(g, '[data-step=mat]', '[data-reset]'); ok(g.evaluate("m=>JSON.stringify(YK.look())===JSON.stringify(YK.fresh(m))", mat), f'{mat}: and can go back to how it came'); c_(g, '#ykSay button'); ok(look(g) == un, f'{mat}: with Undo')
        # deleting the one that shows: the unsaved one goes on, and nothing is lost
        c_(g, '#flBack'); g.wait_for_timeout(300); c_(g, '[data-wear]:nth-child(1)'); a = look(g) == sv; hub(g); c_(g, '[data-edit]', '[data-del]'); d = look(g) == un; c_(g, '#ykSay button'); ok(a and d and look(g) == sv and g.evaluate("YK.F.on===YK.F.list[0].id&&YK.F.list.length===2"), f"{mat}: deleting the clock that shows puts the unsaved one on, and Undo brings it back {[a, d]}")
        if g.query_selector('[data-edit]').inner_text() == 'Done': c_(g, '[data-edit]')
        c_(g, f'#flList [data-mat={mat}]'); ok(look(g) == un, f'{mat}: and the unsaved one is still there'); g.context.close()
    g = page('twinsuns', 'stars'); r = g.evaluate("(()=>{const f=()=>JSON.stringify([PAL.stars.h,PAL.stars.m,PAL.stars.g1]),a=f();YK.make({mat:'stars'});document.querySelector('[data-step=col]').click();document.querySelector('[data-part=secs]').click();document.querySelector('#ykIdeas button').click();const b=f();OWN={...PRESETS.marquis};applyPalette();const o=JSON.stringify(PAL.stars.h)===JSON.stringify(PAL.stars.s);OWN.highlight='#000000';applyPalette();return[a===b,o,PAL.stars.h.every(isFinite)]})()")
    ok(all(r), f"Starlight: one made from Twin suns keeps both blades; a palette without the new colours lends its tips; black doesn't break it {r}"); g.context.close()
    g = page(style={"cut": "on"}); ok(g.evaluate("YK.parts().map(p=>p.id).join()") == 'back,flecks,base', 'Cut-out: the hands are windows, so they have no colour to pick'); g.context.close()

    # a clock saved by 1.40.0: its picture came out black, and it has no Touch
    g = page('golden', 'sand'); g.evaluate("YK.make({mat:'sand'})"); c_(g, '[data-step=face]', '[data-set=clock][data-v=digits]', '#ykSave', '#flAsk .go'); g.wait_for_timeout(300)
    g.evaluate("(()=>{const c=document.createElement('canvas');c.width=c.height=320;const x=c.getContext('2d');x.fillRect(0,0,320,320);const F=JSON.parse(localStorage.getItem('lc.clocks')),k=F.list[0],b=c.toDataURL('image/jpeg',.8);k.pic=b;delete k.look.style.touch;const s={...k.look.style,clock:'stacked'};F.list.push({id:'two',name:'Two',look:{...k.look,style:s},pic:b});localStorage.setItem('lc.clocks',JSON.stringify(F));})()")
    was = g.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('lc.clocks')).list.map(c=>[c.id,c.name,c.look.pal,c.look.style.clock]))"); g.reload(); g.wait_for_timeout(2500); hub(g)
    ok(g.evaluate("YK.F.list.every(c=>!c.pic)&&document.querySelectorAll('[data-wear] svg').length===2&&YK.F.on===YK.F.list[0].id"), 'a black picture is found, and drawn from the colours at once')
    g.wait_for_timeout(9000); c_(g, '[data-wear]:nth-child(2)'); g.wait_for_timeout(7000)
    ok(g.evaluate("YK.F.list.every(c=>(c.pic||'').length>3000)") and g.evaluate("JSON.stringify(YK.F.list.map(c=>[c.id,c.name,c.look.pal,c.look.style.clock]))") == was, 'then each gets a real one when it is worn, and the clocks are as they were')
    hub(g); c_(g, '[data-wear]:nth-child(2)'); ok(g.evaluate("STYLE.touch==='on'&&ykSave.disabled&&!flName.textContent.includes('Changed')"), 'and Touch is on, without a change to save'); g.context.close()

    # New Year from Motion, and straight from another preview
    g = page('deepblue', 'stars'); g.evaluate("YK.make({mat:'stars'})"); c_(g, '[data-step=move]', '[data-sub=move][data-v=mom]', '[data-see=hour]'); g.wait_for_timeout(1600); c_(g, '[data-see=ny]'); g.wait_for_timeout(1600)
    ok(g.evaluate("!YK.ed&&!!state().ny&&nyWas===0"), 'New Year: See it plays it, with the controls out of the way'); ok('Sound is off' in g.inner_text('#ykSay'), 'New Year: with Sound off, it says so'); c_(g, '#hub'); g.wait_for_timeout(1600)
    ok(g.evaluate("off===0&&!window.NY_TRYING&&!pn.classList.contains('open')&&YK.ed.step==='move'&&!!document.querySelector('[data-see=ny]')"), 'New Year: the centre ends it, back at Moments'); c_(g, '[data-tog=nys]'); ok('New Year’s Eve, open the clock and touch it once' in g.inner_text('#flBody'), 'New Year: Sound says when to touch the clock')
    c_(g, '[data-see=ny]'); g.wait_for_timeout(1600); a = g.inner_text('#ykSay'); g.evaluate("off+=122e3"); g.wait_for_timeout(3500); ok('silently' not in a and g.evaluate("off===0&&YK.ed.step==='move'"), 'New Year: and so it does when it ends by itself'); g.context.close()

    # My clocks: six, renamed, deleted, replaced
    g = page('deepblue', 'stars'); g.evaluate("YK.make({mat:'stars'})"); c_(g, '#ykSave', '#flAsk .go'); g.wait_for_timeout(1800)
    g.evaluate("(()=>{const c=JSON.parse(localStorage.getItem('lc.clocks'));for(let i=1;i<6;i++)c.list.push({...c.list[0],id:'x'+i,name:'Clock '+i});localStorage.setItem('lc.clocks',JSON.stringify(c))})()"); g.reload(); g.wait_for_timeout(700)
    hub(g); audit(g, 'pn', 'six clocks'); ok(g.evaluate("YK.F.list.length===6&&YK.F.list[0].name==='Starlight 1'&&document.querySelectorAll('#flList [aria-current]').length===1"), 'six, and which is showing')
    c_(g, '#flList [data-mat=stars]', '#ykSave'); audit(g, 'flAsk', 'full'); c_(g, '[data-over=x3]'); a = g.evaluate("YK.F.list.length===6&&YK.F.list[3].name==='Starlight 2'"); c_(g, '#ykSay button'); ok(a and g.evaluate("YK.F.list[3].id==='x3'&&!YK.F.on&&!!YK.F.mats.stars"), 'a seventh asks which to replace, with Undo')
    hub(g); c_(g, '[data-edit]'); audit(g, 'pn', 'editing'); g.fill('[data-name=x1]', 'Kitchen'); c_(g, '[data-del=x2]'); ok(g.evaluate("YK.F.list.length===5&&YK.F.list[1].name==='Kitchen'&&JSON.parse(localStorage.getItem('lc.clocks')).list.length===5"), 'renamed and deleted')
    c_(g, '#ykSay button'); ok(g.evaluate("YK.F.list.length===6&&YK.F.list[2].id==='x2'"), 'and Undo puts it back in its place')
    c_(g, '[data-edit]', '[data-wear=x5]'); g.reload(); g.wait_for_timeout(1000); ok(g.evaluate("YK.F.on==='x5'&&YK.F.list.length===6"), 'one tap puts a clock on, and a reload keeps it')
    hub(g); c_(g, '#tCol'); audit(g, 'pn', 'Settings'); ok(g.evaluate("[...st.querySelectorAll('h3')].map(h=>h.textContent).join()") == 'Time,Nudges,Counting devices', 'Settings is what belongs to the person: Time, Nudges and Counting devices'); c_(g, '#tClk'); ok(g.evaluate("YK.listed()&&!vCol.offsetHeight&&!vAbout.offsetHeight"), 'three tabs, one at a time')
    c_(g, '[data-wear=x5]'); g.keyboard.press('Escape'); ok(g.evaluate("!YK.ed&&ykMake.hidden"), 'Escape leaves the maker'); g.context.close()

    # the notes for a phone that holds the picture still, and a browser that can't draw a material
    g = page(reduced_motion='reduce', style={"para": "on"}); g.evaluate("YK.make({mat:'liquid'})"); ok(g.evaluate("getComputedStyle(bg).transitionDuration") == '0s', 'reduce motion: the clock moves up at once')
    c_(g, '[data-step=move]'); ok('Held still' in g.inner_text('#flBody'), 'reduce motion: Parallax says it is held still'); g.context.close()
    g = page(); g.evaluate("starsNo=true;YK.make({mat:'stars'})"); ok(g.evaluate("STYLE.mat==='liquid'&&/can't draw Starlight/.test(ykSay.textContent)&&!ykSay.hidden"), "a material this browser can't draw: it stays liquid, and says so"); g.context.close()

    # sideways, small and with larger text
    for w, h, t in ((844, 390, 1), (320, 568, 1), (390, 844, 2), (320, 568, 2), (820, 1180, 1)):
        g = page(w=w, h=h); g.evaluate("t=>{if(t>1)document.documentElement.style.setProperty('--t','2px');YK.make({mat:'liquid'})}", t); g.wait_for_timeout(500)
        off = "i=>[...document.querySelectorAll('#'+i+' *')].filter(e=>e.offsetParent&&!e.closest('.flC')&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)).map(e=>e.id||e.outerHTML.slice(0,140)).slice(0,5)"
        a = []
        for s in ('mat', 'face', 'col', 'move'): c_(g, f'[data-step={s}]'); a += g.evaluate(off, 'ykMake')
        c_(g, '[data-sub=move][data-v=mom]'); a += g.evaluate(off, 'ykMake')
        top = g.evaluate("(innerHeight<800||H/2+parseFloat(document.documentElement.style.getPropertyValue('--up'))+Math.min(W,H)*.47<=ykSheet.getBoundingClientRect().top+(getComputedStyle(document.documentElement).getPropertyValue('--t')==='2px'?60:1))&&(ykSheet.getBoundingClientRect().height<innerHeight*.63||ykSheet.getBoundingClientRect().left>innerWidth*.4)"); c_(g, '#ykSave', '#flAsk .go'); g.evaluate("openPanel();document.querySelector('[data-edit]').click()"); g.wait_for_timeout(400); a += g.evaluate(off, 'ykList')
        ok(not a and top, f'{w} by {h}, text x{t}: nothing runs off the side, and the clock has room {a or ""}'); g.context.close()
    for w, h in ((844, 390), (568, 320)):
        g = page(w=w, h=h); hub(g); r = g.evaluate("[...document.querySelectorAll('.flMats .t')].map(t=>{const b=t.querySelector('b'),R=document.createRange();R.selectNodeContents(b);return R.getClientRects().length===1&&t.scrollWidth<=t.clientWidth})"); ok(r == [True] * 3, f'{w} by {h}: Clocks keeps each material on one line {r}'); g.context.close()
    c = b.new_context(viewport={"width": 390, "height": 500}); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(URL + '?embed'); g.wait_for_timeout(500); ok(g.evaluate("!YK.F.list.length&&localStorage.length===0"), "on bitscribbles.com's card it keeps nothing"); c.close()
    ok(not errs, f'no page errors {errs or ""}'); b.close()
print('\n' + ('All clock choosing checks passed.' if not fails else f'{len(fails)} failed.'))
