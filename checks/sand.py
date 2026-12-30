"""Browser checks for the sand (1.23.0). Run from the repo root, on its own or beside check.py:
    python3 checks/sand.py
Drawing is in software here and slow, so most checks stop the page's own frames and step the sand by hand.
"""
import functools, http.server, math, os, re, socketserver, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(ROOT, "checks", "out"); os.makedirs(S, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://localhost:{srv.server_address[1]}/"
axe = open(os.path.join(ROOT, "checks", "node_modules", "axe-core", "axe.min.js")).read()
SEEN = "try{localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off')}catch(e){}"
STILL = "window.requestAnimationFrame=()=>0;"
SAND = """if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('lc.palette','golden');localStorage.setItem('lc.style','{"mat":"sand","secs":"on","face":"marks"}')}"""
# run(h, m, s, secs): play the sand up to that time, then leave it there; place(q): how many grains are where q(x, y) says
TOOLS = """window.run=(h,m,s,secs,fps=20)=>{const t=new Date(2026,11,22,h,m,s).getTime();for(let i=secs*fps;i>=0;i--){off=t-i/fps*1000-Date.now();SAND.step(1/fps,sandState(state(),1e9));}
 SAND.draw(PAL.sand,sandState(state(),1e9));};
window.share=q=>{const a=SAND.places();let n=0;for(let i=0;i<a.length;i+=2)if(q(a[i],a[i+1]))n++;return n/(a.length/2);};
window.bad=()=>SAND.places().some(v=>!Number.isFinite(v));"""
fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    errs = []
    def page(*init, **kw):
        kw = {"viewport": {"width": 390, "height": 664}, "service_workers": "block", **kw}
        c = b.new_context(**kw)
        for i in (SEEN,) + init: c.add_init_script(i)
        pg = c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if 'INVALID' in m.text or 'Sand unavailable' in m.text else None)
        pg.goto(URL); pg.wait_for_timeout(500); return pg

    # choosing it: each material keeps its own palette, second hand and markings
    pg = page(STILL)
    ok(pg.evaluate("STYLE.mat==='liquid'&&!SAND&&!bg.hidden"), 'liquid by default; the sand is not even made')
    pg.evaluate("palId='seine';applyPalette();YK.F.mats.liquid.look=YK.look();openPanel()"); pg.wait_for_timeout(500)
    pg.click('#flList [data-mat=sand]'); pg.wait_for_timeout(300)
    ok(pg.evaluate("sandOn()&&!!SAND&&palId==='golden'&&STYLE.secs==='on'&&STYLE.face==='marks'&&bg.hidden&&ck.hidden&&!SAND.canvas.hidden"), 'Sand: starts in gold, with the ring and the runner, in place of the liquid')
    a = pg.evaluate("!document.querySelector('[data-tog=cut]')"); pg.click('[data-step=col]'); ok(a and pg.evaluate("document.querySelectorAll('[data-pal]').length===7"), 'Sand: no Cut-out; the seven Sand palettes, and only those')
    pg.click('[data-step=mat]'); ok(pg.evaluate("[...document.querySelectorAll('#ykMake [data-mat]')].map(b=>b.getAttribute('aria-pressed')).join()") == 'false,true,false', 'Sand: the choice says so')
    pg.evaluate(axe); r = pg.evaluate("axe.run(document.getElementById('ykMake'),{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(' | ')))")
    ok(not r, f'Sand axe: {r or "none"}')
    to = lambda m: (pg.click('[data-step=mat]', timeout=60000), pg.click(f'#ykMake [data-mat={m}]', timeout=60000))
    pg.click('[data-step=face]'); pg.click('[data-tog=secs]'); to('liquid')
    ok(pg.evaluate("!sandOn()&&palId==='seine'&&STYLE.secs==='off'&&STYLE.face==='plain'&&!bg.hidden&&!ck.hidden&&SAND.canvas.hidden"), 'back to Liquid: its palette and options as they were')
    to('sand'); ok(pg.evaluate("palId==='golden'&&STYLE.secs==='off'&&STYLE.face==='marks'"), 'Sand again: as it was left')
    # Parallax and Deep (1.25.0): each material keeps its own
    pg.click('[data-step=move]'); a = pg.inner_text('#flBody'); pg.click('[data-tog=para]'); pg.click('[data-tog=deep]')
    ok(pg.evaluate("STYLE.para==='on'&&STYLE.deep==='on'") and 'eaps lean' in a and 'aller heaps' in a, 'Sand has Parallax and Deep, in its own words')
    to('liquid'); pg.click('[data-step=move]'); l = pg.evaluate("STYLE.para+STYLE.deep"); t = pg.inner_text('#flBody'); to('sand')
    ok(l == 'offoff' and 'The clock floats over the liquid as you tilt' in t and pg.evaluate("STYLE.para+STYLE.deep") == 'onon', 'the liquid keeps its own Parallax and Deep')
    pg.reload(); pg.wait_for_timeout(500); ok(pg.evaluate("sandOn()&&!!SAND&&palId==='golden'"), 'Sand survives a reload')
    pg.context.close()

    # the grains: they settle into a pattern, the time stands clear, a new pattern each minute
    pg = page(STILL, SAND); pg.evaluate(TOOLS)
    pg.evaluate("run(3,0,20,5)")
    hand = "(x,y)=>x>.2&&x<.6&&Math.abs(y)<.075"; moat = "(x,y)=>x>.2&&x<.55&&Math.abs(y)>.085&&Math.abs(y)<.115"
    a, m = pg.evaluate(f"[share({hand}),share({moat})]")
    ok(a > .02 and m < a * .12, f'at 3:00 the hour hand is a heap pointing right, with a clear margin ({a:.3f}, {m:.4f})')
    ok(not pg.evaluate("bad()"), 'every grain is somewhere')
    d = pg.evaluate("""(()=>{const c=(n=24)=>{const g=new Float32Array(n*n),a=SAND.places();for(let i=0;i<a.length;i+=2){const x=(a[i]/1.1+1)/2*n|0,y=(a[i+1]/1.1+1)/2*n|0;if(x>=0&&y>=0&&x<n&&y<n)g[y*n+x]++;}return g};
      const diff=(p,q)=>{let d=0,s=0;for(let i=0;i<p.length;i++){d+=Math.abs(p[i]-q[i]);s+=p[i]+q[i];}return d/s};
      const x=c();run(3,0,40,3);const y=c();run(3,1,12,6);return [diff(x,y),diff(y,c())]})()""")
    ok(d[1] > .25 and d[1] > d[0] * 2, f'the pattern holds through the minute, then changes with the next ({d[0]:.2f}, {d[1]:.2f})')
    far = "(x,y)=>Math.hypot(x,y)>.75"
    # stirring
    q = pg.evaluate(f"(()=>{{const k={hand};run(3,1,20,1);const w=share(k);for(let i=0;i<6;i++){{SAND.stir(250,180+i*30,250,210+i*30,.03);SAND.step(.03,sandState(state(),1e9))}}const s=share(k);run(3,1,28,6);return [w,s,share(k)]}})()")
    ok(q[1] < q[0] * .85 and q[2] > q[0] * .93, f'stir: a finger scatters the hand, and it finds its way back {[round(v,3) for v in q]}')
    pg.evaluate("off=new Date(2026,11,22,3,1,30).getTime()-Date.now();SAND.at=-1e9"); pg.mouse.move(60, 80); pg.mouse.down(); pg.mouse.move(200, 160, steps=5); pg.mouse.up()
    ok(pg.evaluate("SAND.at>0&&!(FL&&FL.on)"), 'stir: a drag stirs the sand, not the hidden liquid')
    # midnight
    n = pg.evaluate(f"(()=>{{const f={far};run(23,58,30,3);const a=share(f);run(23,59,58,30,15);const b=share(f);run(24,0,1,3);const p=SAND.places();run(24,0,3,1);const q=SAND.places();let mv=0;for(let i=0;i<p.length*.87;i++)mv=Math.max(mv,Math.abs(p[i]-q[i]));run(24,0,50,46,15);return [a,b,mv,share(f)]}})()")
    ok(n[0] > .6 and n[1] < .06, f'midnight: every grain is drawn into one heap at the centre ({n[0]:.2f} to {n[1]:.2f} outside it)')
    ok(n[2] < .002, f'midnight: the heap holds still after 12:00 ({n[2]:.4f})')
    ok(n[3] > .55, f'midnight: then it spreads over the whole plate again ({n[3]:.2f})')
    # the hour
    pg.evaluate("run(10,59,30,3)"); ok(pg.evaluate("sandState(state(),1e9).spw===1") and not pg.evaluate("bad()"), 'on the hour: the pattern turns')
    pg.evaluate("STYLE.hours='off'"); ok(pg.evaluate("sandState(state(),1e9).spw===0"), 'on the hour: Off means no turning'); pg.evaluate("STYLE.hours='spin'")
    # Parallax and Deep are only in the drawing: the grains themselves stay where they are
    v = pg.evaluate("""(()=>{run(3,0,20,4);const g=SAND.canvas.getContext('webgl2'),w=SAND.canvas.width,h=SAND.canvas.height,k=w<h?w*.42:h*.42;
      const look=o=>{SAND.draw(PAL.sand,{...sandState(state(),1e9),...o});const p=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,p);return p};
      const mid=p=>{let s=0,n=0;for(let y=h/2+k*-.2|0;y<h/2+k*.2;y++)for(let x=w/2+k*.25|0;x<w/2+k*.5;x++){const i=(y*w+x)*4,b=Math.max(0,p[i+2]-90);s+=b*y;n+=b;}return (s/n-h/2)/k};   // the hour hand's height, by its pale sand
      const dif=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length};
      const at=SAND.places().join().length,f=look({}),f2=look({tilt:[0,1]}),pu=look({tilt:[0,1],para:true}),pd=look({tilt:[0,-1],para:true}),d=look({deep:true});
      return [mid(pu)-mid(pd),mid(f2)-mid(f),dif(f,d),dif(f,look({})),SAND.places().join().length===at]})()""")
    ok(.07 < v[0] < .15 and abs(v[1]) < .02, f'Parallax: the hand moves with the tilt ({v[0]:.3f}), and only with Parallax on ({v[1]:.3f})')
    ok(v[2] > 3 and v[3] == 0 and v[4], f'Deep changes the light and shadows, not the grains ({v[2]:.1f})')
    old = page(STILL, SAND.replace('"mat":"sand"', '"mat":"sand","para":"on","kept":{"liquid":{"pal":"seine","secs":"off","face":"plain"}}'))
    ok(old.evaluate("STYLE.para==='off'&&STYLE.kept.liquid.para==='on'"), 'a Parallax chosen for the liquid before 1.25 stays with the liquid'); old.context.close()

    # a hammer blow (1.28.0): lava to the edges and back, and a new pattern behind it
    st = page(STILL, SAND); st.evaluate(TOOLS); st.evaluate("run(10,9,10,5)")
    st.evaluate("""()=>{const T0=new Date(2026,11,22,10,9,10).getTime();window.go=n=>{for(let i=0;i<n;i++){window.K=(window.K||0)+1;off=T0+K*50-Date.now();SAND.step(.05,sandState(state(),1e9));}};
      window.map=()=>{const n=40,g=new Float32Array(n*n),a=SAND.places();for(let i=0;i<a.length*.87;i+=2){const x=(a[i]/1.1+1)/2*n|0,y=(a[i+1]/1.7+1)/2*n|0;if(x>=0&&y>=0&&x<n&&y<n)g[y*n+x]++;}return g};
      window.like=(a,b)=>{let x=0,y=0,z=0;const m=q=>q.reduce((s,v)=>s+v,0)/q.length,p=m(a),r=m(b);for(let i=0;i<a.length;i++){x+=(a[i]-p)*(b[i]-r);y+=(a[i]-p)**2;z+=(b[i]-r)**2;}return x/Math.sqrt(y*z)};
      window.lava=()=>{SAND.draw(PAL.sand,sandState(state(),1e9));const g=SAND.canvas.getContext('webgl2'),w=SAND.canvas.width,h=SAND.canvas.height,p=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,p);let n=0;for(let i=0;i<p.length;i+=4)if(p[i]>150&&p[i+2]<60&&p[i]>1.6*p[i+1])n++;return n*4/p.length}}""")
    st.mouse.move(300, 120); st.mouse.down(); st.mouse.move(250, 160, steps=4); st.mouse.up(); ok(st.evaluate("SAND.struck") == -1, 'blow: a drag only stirs')
    st.evaluate("window.A=(go(60),map());go(40);window.B=map()")
    st.mouse.click(300, 120); a = st.evaluate("SAND.struck"); st.evaluate("go(4)"); st.mouse.click(100, 500); b_ = st.evaluate("SAND.struck")
    ok(a == 0 and .15 < b_ < .25, 'blow: a tap away from the centre strikes, and a second one waits for the first')
    l = st.evaluate("[lava(),(go(26),lava()),(go(80),lava()),SAND.struck]")
    ok(l[0] < l[1] and l[1] > .2 and l[2] < .02 and l[3] == -1, f'blow: lava runs out over the screen, then is gone {[round(v,3) for v in l]}')
    k = st.evaluate("(go(60),[like(A,B),like(B,map()),SAND.places().some(v=>!Number.isFinite(v))])")
    ok(k[0] > .7 and k[1] < k[0] - .3 and not k[2], f'blow: the sand has a new pattern {[round(k[0],2), round(k[1],2)]}')
    st.mouse.click(195, 332); st.wait_for_timeout(500); o = st.evaluate("[pn.classList.contains('open'),SAND.struck]"); st.mouse.click(5, 5); st.wait_for_timeout(100)
    ok(o == [True, -1] and st.evaluate("[pn.classList.contains('open'),SAND.struck]") == [False, -1], 'blow: the centre still opens Settings, and the tap that closes them is not a blow')
    st.evaluate("off=new Date(2026,11,22,23,59,40).getTime()-Date.now();SAND.step(.05,sandState(state(),1e9))"); st.mouse.click(300, 120); ok(st.evaluate("SAND.struck") == -1, 'blow: not while midnight has the sand')
    st.context.close()
    sr = page(STILL, SAND, reduced_motion='reduce'); sr.evaluate(TOOLS); sr.evaluate("run(10,9,10,2)"); sr.mouse.click(300, 120)
    ok(sr.evaluate("SAND.struck===-1&&performance.now()-SAND.at<5000"), 'blow: with reduce motion there is no lava, only the new pattern'); sr.context.close()

    # digits, stacked, and options that put grains to use
    pg.evaluate("STYLE.clock='digits';STYLE.h24='off';applyStyle();run(10,8,30,5)")
    w = pg.evaluate("share((x,y)=>Math.abs(x)<1&&Math.abs(y)<.3)"); ok(w > .08, f'digits: the figures are heaps of sand ({w:.2f})')
    k = pg.evaluate("(()=>{const L=x=>share((a,b)=>a<-.05&&a>-1&&Math.abs(b)<.3);const w=L();run(10,9,0,0);let lo=1;for(let i=0;i<14;i++){run(10,9,i/20,0);lo=Math.min(lo,L())}return [w,lo]})()")
    ok(k[1] > k[0] * .8, f'digits: figures that do not change stay standing as the minute turns {[round(v,3) for v in k]}')
    pg.screenshot(path=S + "/sand-digits.png")
    k = pg.evaluate("(()=>{const a=SAND.places(),n=a.length*.87,o=[0,0];for(let i=0;i<n;i+=2){const x=Math.abs(a[i]),y=Math.abs(a[i+1]);if(x<.7&&y>.22&&y<.34)o[0]++;if(x<.75&&y<.15)o[1]++;}return o.map(v=>v/n*2)})()")
    ok(k[0] > .025 and k[1] < .004, f"digits: the plate's sand comes right up to the figures, and stays out of them {[round(v,4) for v in k]}")   # it kept to a box round them until 1.24.1
    pg.evaluate("STYLE.clock='stacked';applyStyle();run(10,9,30,4)")
    w = pg.evaluate("[share((x,y)=>Math.abs(x)<.5&&y>.05&&y<.65),share((x,y)=>Math.abs(x)<.5&&y<-.05&&y>-.65)]"); ok(min(w) > .035, f'stacked: the hour over the minutes {[round(v,3) for v in w]}')
    ring = "share((x,y)=>Math.abs(Math.hypot(x,y)-1.06)<.035)"
    w = pg.evaluate("""(()=>{STYLE.clock='hands';applyStyle();run(10,9,40,4);const s=sandState(state(),1e9).sa,a=SAND.places(),n=a.length/2,o=[0,0,0];let c=0;
      for(let i=Math.ceil(n*.99);i<n;i++){const b=((s-Math.atan2(a[2*i],a[2*i+1]))%6.2832+6.2832)%6.2832;c++;if(b<.3||b>6.1)o[0]++;else if(b<1.8)o[1]++;if(Math.abs(Math.hypot(a[2*i],a[2*i+1])-1.06)>.04)o[2]++;}return o.map(v=>v/c)})()""")
    ok(w[0] > .6 and w[1] > .1 and w[2] > .05, f'the seconds: a loose heap at the front, a long trail, and grains astray {[round(v,2) for v in w]}')   # a solid blob in a groove until 1.30.1: next to none astray (0.001)
    m = [float(x) for x in re.search(r"texture\(hgt,uv\)\*([.\d]+).*?\*([.\d]+)\+.*?\*([.\d]+);", open(os.path.join(ROOT, 'sand.js')).read()).groups()]
    ok(min(m[0] + 2*m[1]*math.cos(t/50) + 2*m[2]*math.cos(t/25) for t in range(158)) > -.002, f'the height blur never turns a ripple upside down, so ridges stay free of ribs {m}')
    v = pg.evaluate(f"(()=>{{STYLE.clock='hands';applyStyle();run(10,9,40,4);const on={ring};STYLE.face='plain';STYLE.secs='off';applyStyle();const s=sandState(state(),1e9);return [on,s.ring,s.run]}})()")
    ok(v[0] > .012 and v[1] is False and v[2] is False, 'Face markings and Second hand put out the ring and the runner')
    # sizes: sideways and on a big screen
    pg.evaluate("STYLE.face='marks';STYLE.secs='on';applyStyle()"); pg.set_viewport_size({"width": 844, "height": 390}); pg.wait_for_timeout(300); pg.evaluate("run(10,9,20,4)")
    e = pg.evaluate("[share((x,y)=>x<-1.5),share((x,y)=>x>1.5)]"); ok(min(e) > .1, f'sideways: the sand covers the wider plate {[round(v,2) for v in e]}'); pg.screenshot(path=S + "/sand-sideways.png")
    n0 = pg.evaluate("SAND.grains"); pg.evaluate("SAND.ease()"); ok(pg.evaluate("SAND.grains") < n0, 'a slow device gets fewer, larger grains')
    # a lost drawing context (phones do this in the background) makes a new one
    pg.evaluate("window.__was=SAND.canvas;SAND.lost=true;sandFrame(state(),.03,1e9)")
    ok(pg.evaluate("!!SAND&&!SAND.lost&&SAND.canvas!==window.__was&&document.querySelectorAll('#sandBox canvas').length===1"), 'a lost context: the sand is made afresh')
    pg.context.close()

    # calmer with reduce motion
    rm = page(STILL, SAND, reduced_motion='reduce')
    ok(rm.evaluate("off=new Date(2026,11,22,23,59,50).getTime()-Date.now();sandState(state(),1e9).g[2]") < 2.5, 'reduce motion: midnight turns half as much'); rm.context.close()
    # no WebGL 2: the liquid stays, and says why
    no = page(STILL, "const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:g.call(this,t,...a)}")
    no.evaluate("openPanel()"); no.wait_for_timeout(400); no.click('#flList [data-mat=sand]')
    ok(no.evaluate("!sandOn()&&palId==='marquis'&&!bg.hidden&&/can't draw the sand/.test(ykSay.textContent)&&!ykSay.hidden"), 'without WebGL 2 the clock stays liquid and says why'); no.context.close()
    # a palette picked while the sand shows reaches the liquid too
    pc = page(SAND); pc.evaluate("palId='osaka';applyPalette();setMat('liquid');palId='osaka';applyPalette();applyStyle()"); pc.wait_for_timeout(1500)
    ok(pc.evaluate("Math.abs(gl.getUniform(pr,U.cBase)[2]-20/255)<.01"), 'a palette chosen while the sand shows reaches the liquid'); pc.context.close()
    # running for real, and offline
    lv = page(SAND, service_workers='allow', viewport={"width": 320, "height": 568}); lv.wait_for_timeout(4000)
    ok(lv.evaluate("lastDraw>0&&!bad_()".replace("bad_()", "SAND.places().some(v=>!Number.isFinite(v))")), 'runs on its own frames')
    lv.evaluate("navigator.serviceWorker.ready"); lv.reload(); lv.wait_for_timeout(1500); lv.context.set_offline(True); lv.reload(); lv.wait_for_timeout(2500)
    ok(lv.evaluate("typeof makeSand==='function'&&!!SAND"), 'offline: the sand is there too'); lv.context.close()
    ok(not errs, f'no page errors {errs[:3] or ""}')
    b.close()
print('\n' + ('All sand checks passed.' if not fails else f'{len(fails)} failed.'))
