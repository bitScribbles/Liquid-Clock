"""Browser checks for Starlight (1.30.0). Run from the repo root, on its own or beside the others:
    python3 checks/stars.py
The page's own frames are stopped and time is stepped by hand, so a slow computer gives the same answers.
"""
import functools, http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://localhost:{srv.server_address[1]}/"
axe = open(os.path.join(ROOT, "checks", "node_modules", "axe-core", "axe.min.js")).read()
STILL = """window.requestAnimationFrame=()=>0;const gc=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(t,o){return gc.call(this,t,t==='webgl'?{...o,preserveDrawingBuffer:true}:o)};try{localStorage.setItem('lc.welcomed','1');localStorage.setItem('lc.count','off')}catch(e){}"""
STARS = """if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('lc.palette','deepblue');localStorage.setItem('lc.style','{"mat":"stars","secs":"on","face":"marks","h24":"off"}')}"""
# at(h, m, s, n): n steps of 1/20 s, ending at that time. glow(x, y): how bright it is round a spot (centre 0, 0; short side -1 to 1).
# px(), diff(): the whole picture, small, and how far two are apart (0 to 1); far(): how much of the picture has clearly changed since A (0 to 1)
TOOLS = """()=>{window.at=(h,m,s,n=3)=>{const t=new Date(2026,11,22,h,m,0).getTime()+s*1000;let S;for(let i=n-1;i>=0;i--){off=t-i*50-Date.now();S=state();S.pu=0;starFrame(S,.05);}};
const read=(sx,sy,w,h,W2,H2)=>{const c=document.createElement('canvas');c.width=W2;c.height=H2;const x=c.getContext('2d');x.drawImage(STARS.canvas,sx,sy,w,h,0,0,W2,H2);return x.getImageData(0,0,W2,H2).data;};
window.px=()=>read(0,0,STARS.canvas.width,STARS.canvas.height,60,100);window.diff=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length/255*4/3;};
window.glow=(x,y)=>{const k=Math.min(W,H)*D/2,X=W*D/2+x*k,Y=H*D/2-y*k,d=read(X-3,Y-3,6,6,6,6);let m=0;for(let i=0;i<d.length;i+=4)m+=(d[i]+d[i+1]+d[i+2])/3;return m/(d.length/4);};
window.far=A=>{const d=px();let n=0;for(let i=0;i<d.length;i+=4)n+=Math.abs(A[i]-d[i])+Math.abs(A[i+1]-d[i+1])+Math.abs(A[i+2]-d[i+2])>45;return n/(d.length/4);};
window.on=(a,r,o=0)=>glow(Math.sin(a+o)*r,Math.cos(a+o)*r);window.mean=()=>{const d=px();let m=0;for(let i=0;i<d.length;i+=4)m+=(d[i]+d[i+1]+d[i+2])/3;return m/(d.length/4);};}"""
fails = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    errs = []
    def page(*init, path='', **kw):
        c = b.new_context(**{"viewport": {"width": 320, "height": 568}, "service_workers": "block", **kw})
        for i in (STILL,) + init: c.add_init_script(i)
        g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
        g.on("console", lambda m: errs.append(m.text) if 'INVALID' in m.text or 'unavailable' in m.text else None)
        g.goto(URL + path); g.wait_for_timeout(400); g.evaluate(TOOLS); return g

    # choosing it
    pg = page(); ok(pg.evaluate("STYLE.mat==='liquid'&&!STARS"), 'liquid by default; Starlight is not even made')
    pg.evaluate("palId='seine';applyPalette();STYLE.secs='off';applyStyle();YK.F.mats.liquid.look=YK.look();openPanel()"); pg.wait_for_timeout(400); pg.click('#flList [data-mat=stars]', timeout=60000)
    ok(pg.evaluate("starsOn()&&!!STARS&&palId==='deepblue'&&STYLE.secs==='on'&&STYLE.face==='marks'&&bg.hidden&&ck.hidden&&!STARS.canvas.hidden"), 'Starlight: starts in Deep blue with the comet and the markings, in place of the liquid')
    pg.click('[data-step=move]'); a = pg.evaluate("!document.querySelector('[data-tog=deep]')&&!!document.querySelector('[data-tog=para]')&&/look around/.test(flBody.textContent)")
    pg.click('[data-step=face]'); a = a and pg.evaluate("!document.querySelector('[data-tog=cut]')"); pg.click('[data-step=col]'); ok(a and pg.evaluate("document.querySelectorAll('[data-pal]').length===5"), 'its five palettes, and only those; no Deep or Cut-out; Parallax says what it does')
    ok(pg.evaluate("ykSheet.scrollWidth<=ykSheet.clientWidth&&document.documentElement.scrollWidth<=innerWidth"), 'its choices fit a 320 px screen')
    pg.evaluate(axe); r = pg.evaluate("axe.run(document.getElementById('ykMake'),{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(' | ')))")
    ok(not r, f'colour axe: {r or "none"}')
    to = lambda m: (pg.click('[data-step=mat]', timeout=60000), pg.click(f'#ykMake [data-mat={m}]', timeout=60000))
    pg.click('[data-step=face]'); pg.click('[data-tog=secs]'); to('sand'); a = pg.evaluate("sandOn()&&palId==='golden'&&STARS.canvas.hidden&&!SAND.canvas.hidden")
    to('liquid'); l = pg.evaluate("palId==='seine'&&STYLE.secs==='off'&&!bg.hidden&&STARS.canvas.hidden&&SAND.canvas.hidden")
    to('stars'); ok(a and l and pg.evaluate("palId==='deepblue'&&STYLE.secs==='off'&&STYLE.face==='marks'"), 'each of the three materials keeps its own palette and options')
    pg.reload(); pg.wait_for_timeout(400); ok(pg.evaluate("starsOn()&&!!STARS"), 'survives a reload'); pg.context.close()

    # the time, in light
    pg = page(STARS); pg.evaluate(TOOLS)
    h = pg.evaluate("(at(3,2,45),[on(state().ha,.35),on(state().ma,.6),on(state().ha,.35,2.5),on(state().ma,.6,2.5),glow(-.93,0)])")
    ok(h[0] > 200 and h[1] > 200 and h[0] > h[2] + 100 and h[1] > h[3] + 100 and h[4] > 150, f'at 3:02 the hands are bright, where they should be, and the comet is at 45 seconds {[round(v) for v in h]}')
    q = page(STARS, viewport={"width": 900, "height": 900}); v = q.evaluate("(STYLE.hands='fine',at(3,0,45),[glow(-.021,-.021),glow(-.05,-.05)])"); q.context.close()
    ok(abs(v[0] - v[1]) < 25, f'the hilts cross with no disc over them {[round(x) for x in v]}')
    m = pg.evaluate("(STYLE.face='plain',STYLE.secs='off',at(3,2,45),[glow(-.82,0),glow(-.93,0)]).concat((STYLE.face='marks',STYLE.secs='on',at(3,2,45),glow(-.82,0)))")
    ok(m[2] > m[0] + 80 and h[4] > m[1] + 80, f'the markings and the comet can be turned off {[round(v) for v in m]}')
    d = pg.evaluate("[['digits','bold'],['stacked','fine']].map(([c,n])=>{STYLE.clock=c;STYLE.nums=n;at(8,8,30);const a=px();at(10,8,30);return[diff(a,px()),mean()]})")
    ok(d[0][0] > .015 and d[1][0] > .015, f'Digits and Stacked show the time {[round(v[0],3) for v in d]}'); pg.evaluate("STYLE.clock='hands'")
    q = pg.evaluate("Object.keys(PRESETS).map(id=>{palId=id;applyPalette();const s=PAL.stars;at(3,2,20,2);return[id,on(state().ha,.35)-on(state().ha,.35,2.5),on(state().ma,.6)-on(state().ma,.6,2.5),Object.values(s).flat().every(v=>v>=0&&v<=1)]})")
    bad = [x[0] for x in q if x[1] < 90 or x[2] < 90 or not x[3]]; ok(not bad, f'the hands stand clear in every palette {bad or ""}'); pg.evaluate("palId='deepblue';applyPalette()")

    # a tap: the jump
    pg.mouse.move(250, 90); pg.mouse.down(); pg.mouse.move(180, 120, steps=4); pg.mouse.up(); ok(pg.evaluate("STARS.jumping===-1"), "a drag isn't a jump")
    k = pg.evaluate("(at(10,9,20,2),window.A=px(),stirBy(60,200,200,260,.1),at(10,9,20,10),diff(A,px()))"); ok(k > .004, f'a drag looks around ({k:.3f})')
    pg.evaluate("STARS.at=-1e9;at(10,9,30,120);window.n0=STARS.sky;window.A=px()")
    pg.mouse.click(250, 90); pg.evaluate("at(10,9,31,8)"); a = pg.evaluate("STARS.jumping"); pg.mouse.click(60, 480); c2 = pg.evaluate("STARS.jumping")
    ok(a > .3 and c2 == a, 'a tap away from the centre jumps, and a second one waits for the first')
    t = pg.evaluate("[(at(10,9,33,30),STARS.now.tun),Math.min(...[1,2,3,4,5,6,7,8].map(i=>(at(10,9,33+i/10,2),far(A)))),glow(...[Math.sin(state().ma)*.5,Math.cos(state().ma)*.5]),(at(10,9,37,80),STARS.jumping),STARS.sky-n0,diff(A,px())]")
    ok(t[0] == 1 and t[1] > .6 and t[2] > 200, f'hyperspace fills the screen, and the hands stay bright ({t[1]:.2f}, {t[2]:.0f})')   # by how much changes, not how bright it is: the tunnel's brightness comes and goes, and drifting alone changes about .04
    ok(t[3] == -1 and t[4] == 1 and t[5] > .02, f'five seconds later it is another sky ({t[5]:.2f})')
    pg.mouse.click(160, 284); pg.wait_for_timeout(500); o = pg.evaluate("[pn.classList.contains('open'),STARS.jumping]"); pg.mouse.click(4, 4); pg.wait_for_timeout(100)
    ok(o == [True, -1] and pg.evaluate("[pn.classList.contains('open'),STARS.jumping]") == [False, -1], "the centre still opens Settings, and the tap that closes them isn't a jump")

    # the hour and midnight
    v = pg.evaluate("[[10,58,50],[10,59,30],[11,0,0],[11,0,30],[11,1,10]].map(a=>(at(...a),[STARS.now.rot,STARS.now.trail]))")
    ok(v[0][0] == 0 and v[4][0] == 0 and abs(v[2][0]) > 10 and abs(v[1][0] - v[3][0]) < .1 and v[1][1] * v[3][1] < 0, f'the hour: the stars wheel one way, then back {[round(x[0],1) for x in v]}')
    pg.evaluate("STYLE.hours='off'"); ok(pg.evaluate("(at(10,59,30),STARS.now.rot)") == 0, 'not with Spin off'); pg.evaluate("STYLE.hours='spin'")
    w = pg.evaluate("(at(23,59,58),window.s0=STARS.sky,[STARS.now.suck,glow(.3,-.12),[.12,.2,.28,.36].flatMap(r=>[1,2,3,4,5].map(a=>on(a,r))).reduce((a,b)=>a+b)/20])"); pg.mouse.click(250, 90)
    ok(w[0] > .9 and w[2] < 60 and pg.evaluate("STARS.jumping") == -1, f'midnight: a dark world at the centre, and no jumps ({w[2]:.0f})')
    z = pg.evaluate("[new Date(2026,11,23,0,0,2),new Date(2026,11,23,0,0,5),new Date(2026,11,23,0,0,20)].map(t=>{off=t-Date.now();starFrame(state(),.05);return[STARS.sky-s0,STARS.now.suck]})")
    ok(z[0][0] == 0 and z[0][1] > .9 and z[1][0] == 1 and z[2][1] == 0, f"it holds for four seconds, then lets go under the new day's sky {z}")

    # its rings go all the way round: across the line on the left where their texture meets itself, the light hardly changes (1.39.1)
    g = page(STARS, viewport={"width": 800, "height": 800}); m = g.evaluate("""(STYLE.face='plain',STYLE.secs='off',at(23,59,58),[...Array(30).keys()].map(i=>{const a=(1.5+i*.05)*STARS.now.suck/2,f=v=>glow(-.966*a-.259*v,-.259*a+.966*v);return Math.abs(f(.012)-f(-.012))}).reduce((a,b)=>a+b)/30)"""); g.context.close()
    ok(m < 4, f"no seam in the rings of midnight's world ({m:.1f})")

    # the sky answers the clock (1.31.0)
    q = pg.evaluate("(STYLE.face='plain',STYLE.secs='off',[[3,2],[6,32]].map(([h,m])=>(at(h,m,30),[glow(.45,.24),glow(.55,.28),glow(.35,.26)].reduce((a,b)=>a+b)/3)))"); pg.evaluate("STYLE.face='marks';STYLE.secs='on'")
    ok(q[0] > q[1] + 8, f'the gas near a hand is lit by it {[round(v) for v in q]}')
    pg.evaluate("""()=>{window.white=(x0,x1,y)=>{let n=0,t=0;for(let x=x0;x<=x1;x+=.02)for(let v=-y;v<=y;v+=.02){t++;if(glow(x,v)>235)n++;}return n/t;}}""")
    w = pg.evaluate("(STYLE.clock='digits',[[9,40],[9,59.6],[10,.8],[10,8]].map(([m,s])=>(at(10,m,s),[white(-.8,-.12,.22),white(.1,.8,.22)])))"); pg.evaluate("STYLE.clock='hands'")
    ok(min(v[0] for v in w) > .2 and w[1][1] < .1 and w[2][1] < .15 and min(w[0][1], w[3][1]) > .15, f'digits: at the minute the ones that change are redrawn, and the others stay {[[round(x,2) for x in v] for v in w]}')
    w = pg.evaluate("[[9,40],[10,.6],[10,8]].map(([m,s])=>{at(10,m,s);const a=state().ma;let n=0;for(let i=0;i<40;i++)if(on(a,.14+i*.015)>200)n++;return n/40})")
    ok(w[0] == 1 and w[2] == 1 and .4 < w[1] < .97, f'hands: the minute hand is redrawn a stretch at a time {w}')
    v = pg.evaluate("""()=>{const out=[],R=Math.random;STYLE.secs='off';for(const r of[.07,.23,.41,.58,.76,.93]){Math.random=()=>r;at(10,9,20);STARS.event('boom');at(10,9,20.1,2);const w=STARS.boomAt;const a=glow(...w);
      at(10,9,21.5,28);const b=glow(...STARS.boomAt);at(10,9,34,260);out.push([w[0],w[1],a,b,STARS.happening,glow(...STARS.boomAt)]);}Math.random=R;STYLE.secs='on';return out}""")
    ok(all(abs(x[0]) < 1 and abs(x[1]) < 1.775 and x[3] > 150 and x[4] == '' for x in v), f'a star explodes, on the screen, and is over in twelve seconds {[[round(y) for y in x[2:4]] for x in v]}')
    ok(max(x[1] for x in v) - min(x[1] for x in v) > .8 and len({round(x[0], 2) for x in v}) == 6, f'and it can be anywhere {[[round(y, 1) for y in x[:2]] for x in v]}')
    ok(pg.evaluate("(STARS.event('ships'),at(10,9,21,20),STARS.jump(250,90),at(10,9,22,20),STARS.event('star'),[STARS.happening,(at(10,9,28,120),STARS.jumping)])") == ['', -1], 'a jump ends whatever was passing, and nothing passes during it')
    HOUR = "(()=>{const c={star:0,ships:0,boom:0};let was='';const t=new Date(2026,11,22,13,2,0).getTime();for(let i=0;i<6720;i++){off=t+i*500-Date.now();STARS.step(.5,starState(state()));const h=STARS.happening;if(h&&h!==was)c[h]++;was=h;}return c})()"
    c = pg.evaluate(HOUR); ok(sum(c.values()) >= 20 and c['star'] > c['boom'] and c['ships'] > 0, f'something passes about every two minutes, an explosion least often {c}')
    ok(pg.evaluate("STARS.canvas.getContext('webgl').getError()") == 0, 'no WebGL errors')
    e = pg.evaluate("[STARS.ease(),STARS.ease(),STARS.ease(),STARS.ease(),(at(10,9,30),glow(...[Math.sin(state().ma)*.5,Math.cos(state().ma)*.5]))]"); ok(e[0] and not e[3] and e[4] > 150, 'a slow phone gets a softer sky, and the hands stay sharp')
    f = pg.evaluate("[frameGap(state(),9e9)>25,frameGap(state(),100)]"); ok(f == [True, 0], 'calm: 30 pictures a second; every frame during a jump')
    pg.evaluate("STARS.canvas.getContext('webgl').getExtension('WEBGL_lose_context').loseContext()"); pg.wait_for_timeout(200); ok(pg.evaluate("(at(10,9,30),!STARS.lost&&document.querySelectorAll('#sandBox canvas').length===1&&glow(...[Math.sin(state().ma)*.5,Math.cos(state().ma)*.5])>150)"), 'comes back if the browser drops its drawing')
    pg.context.close()

    g = page(STARS, reduced_motion='reduce'); g.evaluate("at(10,9,20);n0=STARS.sky"); g.mouse.click(250, 90)
    r = g.evaluate("[(at(10,9,21,14),STARS.now.tun),STARS.now.fade,(at(10,9,23,20),STARS.jumping),STARS.sky-n0,STARS.now.fade]"); ok(r[0] == 0 and r[1] < .1 and r[2:] == [-1, 1, 1], 'with reduce motion a tap fades to the next sky')
    c = g.evaluate(HOUR); g.evaluate("STYLE.clock='digits';STYLE.dot='off';at(10,9,59.9);window.A=px();at(10,9,57)"); d = g.evaluate("diff(A,px())"); ok(sum(c.values()) == 0 and d < .006, f'nor does anything pass by, and the minute simply changes ({d:.4f}, {c})'); g.context.close()
    g = page(path='?embed'); g.evaluate("setMat('stars');applyPalette();applyStyle();at(10,9,20)"); g.mouse.click(250, 90); ok(g.evaluate("starsOn()&&STARS.jumping") == -1, "on bitscribbles.com's card a tap does nothing"); g.context.close()
    g = page("window.makeStars=()=>null;Object.defineProperty(window,'makeStars',{value:()=>null,writable:false});", STARS); ok(g.evaluate("STYLE.mat==='liquid'&&!bg.hidden&&/can't draw Starlight/.test(ykSay.textContent)&&!ykSay.hidden"), 'without it, the clock stays liquid and says why'); g.context.close()
    ok(not errs, f'no page errors {errs or ""}')
    b.close()
print('\n' + ('All Starlight checks passed.' if not fails else f'{len(fails)} failed.'))
