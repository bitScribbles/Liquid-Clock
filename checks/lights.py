"""Browser checks for Lights (1.32.0). Run from the repo root, on its own or beside the others:
    python3 checks/lights.py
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
HTMLCanvasElement.prototype.getContext=function(t,o){return gc.call(this,t,t==='webgl2'?{...o,preserveDrawingBuffer:true}:o)};try{localStorage.setItem('lc.welcomed','1')}catch(e){}"""
LIGHTS = """if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('lc.palette','fairylights');localStorage.setItem('lc.style','{"mat":"lights","secs":"on","face":"marks","h24":"off"}')}"""
# at(h, m, s, n): n steps of 1/20 s, ending at that time, drawing the last. glow(x, y): how bright it is round a spot (centre 0, 0; short side
# -1 to 1). px(), diff(): the whole picture, small, and how far two are apart (0 to 1). warm(): how much redder than blue the picture is
TOOLS = """()=>{window.at=(h,m,s,n=3)=>{const t=new Date(2026,11,22,h,m,0).getTime()+s*1000;let S;for(let i=n-1;i>=0;i--){off=t-i*50-Date.now();S=lightState(state());LIGHTS.step(.05,S);if(i%5===0)LIGHTS.draw(PAL.lights,S);}};
const read=(sx,sy,w,h,W2,H2)=>{const c=document.createElement('canvas');c.width=W2;c.height=H2;const x=c.getContext('2d');x.drawImage(LIGHTS.canvas,sx,sy,w,h,0,0,W2,H2);return x.getImageData(0,0,W2,H2).data;};
window.px=()=>read(0,0,LIGHTS.canvas.width,LIGHTS.canvas.height,60,100);window.diff=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length/255*4/3;};
window.warm=()=>{const d=px();let m=0;for(let i=0;i<d.length;i+=4)m+=d[i]-d[i+2];return m/(d.length/4);};
window.glow=(x,y)=>{const q=LIGHTS.canvas.width/W,k=Math.min(W,H)*q/2,X=W*q/2+x*k,Y=H*q/2-y*k,d=read(X-5,Y-5,10,10,10,10);let m=0;for(let i=0;i<d.length;i+=4)m+=(d[i]+d[i+1]+d[i+2])/3;return m/(d.length/4);};
window.along=(a,r0,r1,o=0)=>{let m=0;for(let i=0;i<12;i++){const r=r0+(r1-r0)*i/11;m+=glow(Math.sin(a+o)*r,Math.cos(a+o)*r);}return m/12;};
window.hands=()=>{const s=state();return[along(s.ha,.1,.48),along(s.ma,.1,.76),along(s.ha,.1,.48,2.5),along(s.ma,.1,.76,2.5)]};}"""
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
    pg = page(); ok(pg.evaluate("STYLE.mat==='liquid'&&!LIGHTS"), 'liquid by default; Lights is not even made')
    pg.evaluate("palId='seine';applyPalette();openPanel()"); pg.wait_for_timeout(400); pg.click('[data-k=mat] [data-v=lights]')
    ok(pg.evaluate("lightsOn()&&!!LIGHTS&&palId==='fairylights'&&STYLE.secs==='on'&&STYLE.face==='marks'&&bg.hidden&&ck.hidden&&!LIGHTS.canvas.hidden"), 'Lights: starts in Fairy lights with the seconds and the markings, in place of the liquid')
    ok(not pg.is_visible('#oDeep') and not pg.is_visible('#oLiquid') and pg.is_visible('[data-k=para]') and pg.evaluate("document.querySelector('#ps h4').textContent==='Lights'&&document.querySelector('#ps .pg').children.length===5&&/off the wall/.test(paraHint.textContent)"), 'its five palettes come first; Deep and Cut-out are not offered')
    ok(pg.evaluate("pn.scrollWidth<=pn.clientWidth&&document.documentElement.scrollWidth<=innerWidth&&new Set([...document.querySelectorAll('[data-k=mat] button')].map(b=>b.offsetTop)).size===1"), 'Settings fit a 320 px screen, with the four materials in one row')
    pg.evaluate(axe); r = pg.evaluate("axe.run(document.getElementById('pn'),{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(' | ')))")
    ok(not r, f'settings axe: {r or "none"}')
    pg.click('[data-k=secs]'); pg.click('[data-k=mat] [data-v=stars]'); a = pg.evaluate("starsOn()&&palId==='deepblue'&&LIGHTS.canvas.hidden&&!STARS.canvas.hidden")
    pg.click('[data-k=mat] [data-v=liquid]'); l = pg.evaluate("palId==='seine'&&STYLE.secs==='off'&&!bg.hidden&&LIGHTS.canvas.hidden&&!oLiquid.hidden")
    pg.click('[data-k=mat] [data-v=lights]'); ok(a and l and pg.evaluate("palId==='fairylights'&&STYLE.secs==='off'&&STYLE.face==='marks'"), 'each material keeps its own palette and options')
    pg.reload(); pg.wait_for_timeout(400); ok(pg.evaluate("lightsOn()&&!!LIGHTS"), 'survives a reload'); pg.context.close()

    # the time, in bulbs
    pg = page(LIGHTS); h = pg.evaluate("(at(3,2,45,100),hands())")
    ok(h[0] > h[2] + 60 and h[1] > h[3] + 60, f'at 3:02 the hands are lit, where they should be {[round(v) for v in h]}')
    m = pg.evaluate("(at(3,2,46),[glow(-.93,0),glow(-.905*Math.sin(.733),-.905*Math.cos(.733))])"); n2 = pg.evaluate("(STYLE.secs='off',STYLE.face='plain',at(3,2,46,60),[glow(-.93,0),LIGHTS.now.bulbs])"); pg.evaluate("STYLE.secs='on';STYLE.face='marks'")
    ok(m[0] > m[1] + 50 and n2[0] < m[0] - 60, f'the bulb at 45 seconds has just lit; the dial goes when the seconds and markings are off {[round(v) for v in m + n2]}')
    d = pg.evaluate("[['digits','bold'],['stacked','fine']].map(([c,n])=>{STYLE.clock=c;STYLE.nums=n;at(8,8,30,100);const a=px();at(10,9,30,100);return[diff(a,px()),LIGHTS.now.bulbs]})")
    ok(d[0][0] > .01 and d[1][0] > .01 and max(v[1] for v in d) < 420, f'Digits and Stacked show the time {[[round(v[0],3),v[1]] for v in d]}')
    ok(pg.evaluate("(STYLE.clock='digits',STYLE.h24='on',[0,1,2,3,4,5,6,7,8,9].every(k=>{at(20+k%4,k*5,30,70);return LIGHTS.now.bulbs>90&&LIGHTS.now.bulbs<420}))"), 'every figure can be made of bulbs'); pg.evaluate("STYLE.clock='hands';STYLE.nums='bold';STYLE.h24='off'")
    q = pg.evaluate("Object.keys(PRESETS).map(id=>{palId=id;applyPalette();at(3,2,20,id==='marquis'?100:2);const v=hands();return[id,v[0]-v[2],v[1]-v[3],Object.values(PAL.lights).flat(2).every(x=>x>=0&&x<=1)]})")
    bad = [x[0] for x in q if x[1] < 50 or x[2] < 50 or not x[3]]; ok(not bad, f'the hands stand clear in every palette {bad or ""}'); pg.evaluate("palId='fairylights';applyPalette()")

    # a drag, and a tap: the other side
    pg.evaluate("at(10,9,20,100);window.A=px()"); pg.mouse.move(250, 90); pg.mouse.down(); pg.mouse.move(120, 70, steps=6); pg.mouse.up(); ok(pg.evaluate("LIGHTS.crossing===-1&&LIGHTS.side===0"), "a drag isn't a crossing")
    k = pg.evaluate("(at(10,9,20.2,6),diff(A,px()))"); ok(k > .001, f'a drag sets the bulbs swinging ({k:.4f})')
    k = pg.evaluate("""()=>{at(3,2,20,160);const far=()=>glow(0,-.905),a=hands(),d0=far(),s=state(),p=r=>[W/2+Math.sin(s.ha)*r*W/2,H/2-Math.cos(s.ha)*r*W/2],[x,y]=p(0),[u,v]=p(.6);stirBy(x,y,u,v,.05);
        at(3,2,21.5,30);const b=hands(),d1=far();at(3,2,30,160);const c=hands();return[a[0]-a[2],b[0]-b[2],c[0]-c[2],d0,d1]}""")
    ok(k[0] > 60 and k[1] < k[0] * .4 and k[2] > k[0] * .8 and abs(k[3] - k[4]) < 25, f'even one quick drag puts out the bulbs it passes, and no others; seconds later they are back {[round(v) for v in k]}')
    pg.evaluate("at(10,9,30,60);window.A=px();window.w0=warm()"); pg.mouse.click(250, 90); pg.evaluate("at(10,9,31,20)"); a = pg.evaluate("LIGHTS.crossing"); pg.mouse.click(60, 480); c2 = pg.evaluate("LIGHTS.crossing")
    ok(a > .5 and c2 == a, 'a tap away from the centre crosses over, and a second one waits for the first')
    t = pg.evaluate("(at(10,9,37,120),[LIGHTS.side,LIGHTS.crossing,diff(A,px()),w0-warm(),...hands()])")
    ok(t[:2] == [1, -1] and t[2] > .04 and t[3] > 8, f'within six seconds it is the other side: another picture, and a colder one ({t[2]:.2f}, {t[3]:.0f})')
    ok(t[4] > t[6] + 30 and t[5] > t[7] + 30, f'where the vines still show the time {[round(v) for v in t[4:]]}')
    v = pg.evaluate("Object.keys(PRESETS).slice(0,4).concat('candlelight').map(id=>{palId=id;applyPalette();at(6,20,20,60);const v=hands();return Math.min(v[0]-v[2],v[1]-v[3])})"); pg.evaluate("palId='fairylights';applyPalette()"); ok(min(v) > 25, f'in any palette {[round(x) for x in v]}')
    f = pg.evaluate("""()=>{let n=0,was=0,last=-9,gap=99;const t=new Date(2026,11,22,13,2,0).getTime();for(let i=0;i<6000;i++){off=t+i*50-Date.now();LIGHTS.step(.05,lightState(state()));const f=LIGHTS.now.flash;if(f>.3&&was<=.3&&i*.05-last>.6){if(n)gap=Math.min(gap,i*.05-last);n++;last=i*.05;}was=f;}return[n,gap]}""")
    ok(20 < f[0] < 90 and f[1] >= 2, f'lightning every few seconds, never closer than two seconds {f}')
    g0 = pg.evaluate("(at(10,9,30,40),window.B=px(),stirBy(150,480,160,490,.05),stirBy(160,490,170,500,.05),stirBy(170,500,175,505,.05),at(10,9,30.3,6),diff(B,px()))"); ok(g0 > .001, f'a drag there parts the vines and wakes the bulbs ({g0:.4f})')
    pg.mouse.click(60, 480); t = pg.evaluate("(at(10,9,40,200),[LIGHTS.side,LIGHTS.crossing,warm()-w0])"); ok(t[:2] == [0, -1] and abs(t[2]) < 8, f'the next tap comes home {t}')
    pg.mouse.click(160, 284); pg.wait_for_timeout(500); o = pg.evaluate("[pn.classList.contains('open'),LIGHTS.crossing]"); pg.mouse.click(4, 4); pg.wait_for_timeout(100)
    ok(o == [True, -1] and pg.evaluate("[pn.classList.contains('open'),LIGHTS.crossing]") == [False, -1], "the centre still opens Settings, and the tap that closes them isn't a crossing")

    # the hour and midnight
    v = pg.evaluate("[[10,58,50],[10,59,30],[11,0,1],[11,0,30],[11,1,10]].map(a=>(at(...a),LIGHTS.now.crack))")
    ok(v[0] == 0 and v[4] == 0 and v[2] > .9 and .1 < v[1] < .9 and .1 < v[3] < .9, f'the hour: the wall cracks open, then heals {[round(x,2) for x in v]}')
    pg.evaluate("STYLE.hours='off'"); ok(pg.evaluate("(at(11,0,1),LIGHTS.now.crack)") == 0, 'not with Spin off'); pg.evaluate("STYLE.hours='spin'")
    w = pg.evaluate("(at(23,59,30,20),LIGHTS.side)"); pg.mouse.click(250, 90); w2 = pg.evaluate("LIGHTS.crossing")
    z = pg.evaluate("""()=>{const t=new Date(2026,11,23,0,0,0).getTime(),out={};for(let s=-14;s<=20;s+=.05){off=t+s*1000-Date.now();LIGHTS.step(.05,lightState(state()));for(const k of[-13,-1,9,19.9])if(Math.abs(s-k)<.025)out[k]=[LIGHTS.side,LIGHTS.crossing];}return[out[-13],out[-1],out[9],out[19.9]]}""")
    ok([w, w2] == [0, -1] and z == [[0, -1], [1, -1], [1, -1], [0, -1]], f'midnight: no taps; it crosses by itself, and comes home {z}')
    z = pg.evaluate("""()=>{at(22,0,0);LIGHTS.cross(50,50);at(22,0,20,200);const a=LIGHTS.side,t=new Date(2026,11,23,0,0,0).getTime();for(let s=-14;s<=20;s+=.05){off=t+s*1000-Date.now();LIGHTS.step(.05,lightState(state()));}return[a,LIGHTS.side]}"""); ok(z == [1, 0], 'and left on the other side, it comes home at midnight too')
    ok(pg.evaluate("LIGHTS.canvas.getContext('webgl2').getError()") == 0, 'no WebGL errors')
    f = pg.evaluate("(at(10,9,30),LIGHTS.at=-1e9,[frameGap(state(),performance.now()-LIGHTS.at)>25,(LIGHTS.cross(20,20),frameGap(state(),performance.now()-LIGHTS.at))])"); ok(f == [True, 0], 'calm: 30 pictures a second; every frame while crossing')
    e = pg.evaluate("[(at(10,9,40,160),LIGHTS.cross(20,20),at(10,9,50,200),LIGHTS.ease()),LIGHTS.ease(),LIGHTS.ease(),LIGHTS.ease(),(at(10,9,55),hands())]"); ok(e[0] and not e[3] and e[4][1] > e[4][3] + 40, 'a slow phone gets a softer picture, and the time stays clear')
    pg.set_viewport_size({"width": 568, "height": 320}); pg.wait_for_timeout(500); h = pg.evaluate("(at(3,2,45,100),hands())"); ok(h[0] > h[2] + 50 and h[1] > h[3] + 50, 'on its side too')
    pg.evaluate("LIGHTS.canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"); pg.wait_for_timeout(200); ok(pg.evaluate("(at(3,2,45),lightFrame(state(),.05),at(3,2,45,100),!LIGHTS.lost&&document.querySelectorAll('#sandBox canvas').length===1&&hands()[0]>hands()[2]+50)"), 'comes back if the browser drops its picture')
    pg.context.close()

    g = page(LIGHTS, reduced_motion='reduce'); g.evaluate("at(10,9,20,100)"); g.mouse.click(250, 90)
    r = g.evaluate("(()=>{const a=px();let top=0;for(let i=0;i<60;i++){const b=px();at(10,9,20+i*.05,1);LIGHTS.draw(PAL.lights,lightState(state()));top=Math.max(top,diff(b,px()));}return[LIGHTS.side,LIGHTS.crossing,top]})()"); ok(r[:2] == [1, -1] and r[2] < .02, f'with reduce motion a tap fades to the other side {r}')
    g.context.close()
    g = page(path='?embed'); g.evaluate("setMat('lights');applyPalette();applyStyle();at(10,9,20)"); g.mouse.click(250, 90); ok(g.evaluate("lightsOn()&&LIGHTS.crossing") == -1, "on bitscribbles.com's card a tap does nothing"); g.context.close()
    n = page(LIGHTS + "HTMLCanvasElement.prototype.getContext=(g=>function(t,o){return t==='webgl2'?null:g.call(this,t,o)})(HTMLCanvasElement.prototype.getContext);"); ok(n.evaluate("STYLE.mat==='liquid'&&!bg.hidden&&/lights/.test(snote.textContent)"), 'without WebGL 2 the clock stays liquid, and says so'); n.context.close()
    ok(not errs, f'no page errors {errs[:3]}')
    b.close()
print('\n' + ('All Lights checks passed.' if not fails else f'{len(fails)} failed.'))
