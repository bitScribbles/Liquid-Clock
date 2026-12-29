"""New Year's sound for Starlight (new-year-stars.mp3): a low hum that builds, bells for the countdown, a star going up in two blows,
then Auld Lang Syne on one quiet horn, then strings, then a whole orchestra (new_year_orchestra.py).

    python3 design/new-year-stars-sound.py        (needs numpy, fluidsynth, musescore-general-soundfont, and ffmpeg on the path)

As new-year-sound.py, which is the liquid's: 124 seconds, from 62 before midnight to 62 after, timed to NY_SONG in bubbles.js.
"""
import os,subprocess,sys
import numpy as np
SR=44100;rng=np.random.default_rng(7);G,A,C,D,E,g,a=392,440,523.25,587.33,659.26,783.99,880
def lp(x,fc,n=2):                       # simple one-pole low-pass, n times (in the frequency domain)
    X=np.fft.rfft(x,len(x)*2);f=np.fft.rfftfreq(len(x)*2,1/SR);return np.fft.irfft(X/np.sqrt(1+(f/fc)**2)**n)[:len(x)]
def env(n,a,fade):t=np.arange(n)/SR;return t,np.minimum(1,t/a)*np.minimum(1,(n/SR-t)/min(.02,n/SR/4))*np.exp(-t/fade)
A0=-62;N=int(124*SR);B_=np.zeros((2,N));P_=np.zeros((2,N));Bt=.577;T0=5.2;K=4/3     # bells, and everything else; K: the tune in F, near the carol's own pitch
def put(o,x,t,g=1,p=0):
    i=int(round((t-A0)*SR));m=min(x.shape[-1],N-i)
    if m>0:a=(p*.6+1)*np.pi/4;o[0,i:i+m]+=x[:m]*g*np.cos(a)*1.41;o[1,i:i+m]+=x[:m]*g*np.sin(a)*1.41
def bell(f,vol,ln=1.8):                                       # as the card: four partials, a 4 ms strike, each dying away at its own rate
    n=int((ln+.05)*SR);t=np.arange(n)/SR;o=np.zeros(n)
    for m,v,l in((1,1,1),(2,.45,.6),(3.01,.22,.35),(5.4,.1,.16)):
        L=ln*l;e=np.where(t<.004,vol*v*t/.004,vol*v*(.0001/(vol*v))**np.clip((t-.004)/(L-.004),0,1));e[t>L]=0;o+=np.sin(2*np.pi*f*m*t)*e
    return o
def ding(f,t,v,ln=1.8,p=0):put(B_,bell(f,v*.92,ln*1.75),t,1,p)     # each rings on nearly twice as long as in the liquid
def chirp(fs):return 2*np.pi*np.cumsum(fs)/SR
def soft(p,b):return np.sin(p)+b*.5*np.sin(2*p)+b*.33*np.sin(3*p)+b*.2*np.sin(4*p)          # a rounder saw
# midnight
def boom(a=1,f=43.65,d=.9):
    n=int(6*SR);t=np.arange(n)/SR;ph=chirp(f*(1+2.2*np.exp(-t/.05)));return np.tanh(1.6*(np.sin(ph)*np.exp(-t/d)+.6*np.sin(2*ph+.4)*np.exp(-t/(d*.6))+.35*np.sin(4*ph)*np.exp(-t/.3)))*np.minimum(1,t/.002)*a
def air(d,lo,hi,s=6):
    n=int(s*SR);t=np.arange(n)/SR;x=rng.standard_normal(n);y=lp(x,hi,2)-lp(lp(x,hi,2),lo,1);return y*np.minimum(1,t/.004)*np.exp(-t/d)*np.minimum(1,(s-t)/.3)
def implode():                          # everything is drawn in, a breath of nothing, then it goes up in two blows and a long roll of thunder with bits flying past
    n=int(2.4*SR);t=np.arange(n)/SR;u=t/2.4;p=chirp(70*2**(3.2*u**2.2));x=(soft(p,.8)*.30+(lp(rng.standard_normal(n),2600,1)-lp(rng.standard_normal(n),300,1)*.5)*.5)*u**3.2*(t<2.38);put(P_,x,-2.72,.75)
    put(P_,boom(1),0,.8);put(P_,air(.28,300,3800),0,.9);put(P_,boom(.9,36,1.4),.21,.7);put(P_,air(1.5,60,620),.2,1.7)
    for i in range(46):                 # debris, crackling away
        s=.25+3.6*rng.random()**1.6;q=int(.12*SR);tt=np.arange(q)/SR;put(P_,(lp(rng.standard_normal(q),1400+2600*rng.random(),2))*np.exp(-tt/(.012+.03*rng.random()))*np.exp(-s*.55),s,.9,rng.random()*2-1)
# the last minute: a glint for each marking that lets go, high, faint and far off, and a quiet bell at 3, 6 and 9
for i in range(1,50):
    s=np.sin(i*np.pi/30);ding((1396.9,1046.5,1568,1174.7,2093)[i%5],-60+i,.013 if i%5 else .022,1.2,s*.9)
    if i%15==0:ding((1046.5,880,698.46)[i//15-1],-60+i,.07,2.4,s)
for i in range(10):                                           # ten to one: a bell on C, nearer each time, for the F at midnight
    t=-10+i;ding(261.63,t,.075+.011*i,1.7);ding(130.81,t,.05+.008*i,1.7);ding(523.25,t,.03+.006*i,1.4)
    if i>=6:ding(784,t,.02+.014*(i-5),1.2)
# the hum: low notes that beat slowly against each other, on C, opening up as midnight comes near; then a breath of nothing
n=int(61.7*SR);t=np.arange(n)/SR;gr=np.interp(t,[0,3,20,42,52,60,61.45,61.7],[0,.10,.20,.42,.70,1.15,1.35,0]);dk=np.interp(t,[0,40,61.7],[0,.25,1])
for ch in(0,1):
    x=np.zeros(n)
    for m,v,hi in((1,1,0),(2,.9,0),(3,.42,.2),(4,.40,.4),(6,.20,.8),(8,.16,1.),(12,.06,1.2)):
        for q in(-1,1):x+=v*(1+hi*(2.2*dk-.8))*np.sin(2*np.pi*65.41*m*(1+q*(.0011+.0004*m*(ch-.5)))*t+m*1.7*q+ch)*.5
    P_[ch,:n]+=x*gr*.17
    P_[ch,:n]+=(lp(rng.standard_normal(n),420,2)-lp(rng.standard_normal(n),120,1)*.3)*gr**2*.14     # and the air in it
implode()
for f,v in((87.31,.12),(174.61,.14),(349.23,.13),(523.25,.10),(698.46,.12),(1046.5,.05)):ding(f,.01,v*.6,4)
# the orchestra, in a hall of its own; the horn is lifted a little, so a phone can carry it, and it still grows three times as loud
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import new_year_orchestra as O
y,_=O.render('horn',62);i=int((O.TOP-A0)*SR);m=min(y.shape[1],N-i);x=np.arange(m)/SR+O.TOP;c=slice(int((22-O.TOP)*SR),int((38-O.TOP)*SR))
y=y[:,:m]*10**(-17.2/20)/np.sqrt((y[:,c]**2).mean())*10**(np.interp(x,[O.TOP,14,22,24],[5.5,4.5,3,0])/20)*np.interp(x,[O.TOP,O.TOP+.4],[0,1])
# the space: a long, dark echo of the bells, wider than it is loud, and the card's own echo half a beat apart
d=int(Bt/2*SR);wet=np.zeros_like(B_);e=B_
for r in range(4):
    e=np.stack([lp(np.concatenate([np.zeros(d),e[1-ch][:-d]]),2600,1) for ch in(0,1)])*.26;wet+=e
n=int(4.5*SR);t=np.arange(n)/SR;room=[]
for ch in(0,1):
    r=lp(rng.standard_normal(n),2400,1)*np.minimum(1,t/.06)*np.exp(-t/1.05);r-=lp(r,160,1);r/=np.sqrt((r**2).sum());F=np.fft.rfft(r,N*2)*np.fft.rfft(B_[ch]*.75+B_[1-ch]*.25,N*2);room.append(np.fft.irfft(F)[:N])
o=(B_+wet+np.stack(room)*.42)*.66+P_*.55;pk=np.abs(o).max();o=o.T*min(1.25,1.15/pk)
o[i:i+m]+=y.T
x=np.arange(N)/SR;o*=np.interp(x,[0,121,124],[1,1,0])[:,None];o=np.where(np.abs(o)>.7,np.sign(o)*(.7+.27*np.tanh((np.abs(o)-.7)/.27)),o)
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'new-year-stars.mp3')
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','112k',OUT],input=(o*32000).astype('<i2').tobytes(),check=True)
m=lambda a,b:round(float(10*np.log10((o[int((a+62)*SR):int((b+62)*SR)]**2).mean())),1)
print('dB: early',m(-55,-40),'late hum',m(-20,-11),'countdown',m(-10,-1),'midnight',m(0,2),'tune',m(5,40),'end',m(48,58),'horn',m(5.2,13),'strings',m(14,22),'all',m(23.5,39),'softened',round(float((np.abs(o)>.7).mean()*100),3),'%')
print(OUT,round(len(o)/SR),'s, peak',round(float(np.abs(o).max()),2))
