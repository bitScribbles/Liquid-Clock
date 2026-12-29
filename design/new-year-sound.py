"""New Year's sound for the liquid (new-year.mp3): soft pops for the markings and the countdown, then Auld Lang Syne on bells.

    python3 design/new-year-sound.py        (needs numpy, and ffmpeg on the path)

124 seconds, from 62 before midnight to 62 after, timed to NY_SONG in bubbles.js: change one and change the other.
The bells are the Quantum Tree's (bell() in the website's quantum-tree.html), with its low bells and its echo.
"""
import os,subprocess
import numpy as np
SR=44100;rng=np.random.default_rng(7);G,A,C,D,E,g,a=392,440,523.25,587.33,659.26,783.99,880
def lp(x,fc,n=2):                       # simple one-pole low-pass, n times (in the frequency domain)
    X=np.fft.rfft(x,len(x)*2);f=np.fft.rfftfreq(len(x)*2,1/SR);return np.fft.irfft(X/np.sqrt(1+(f/fc)**2)**n)[:len(x)]
def env(n,a,fade):t=np.arange(n)/SR;return t,np.minimum(1,t/a)*np.minimum(1,(n/SR-t)/min(.02,n/SR/4))*np.exp(-t/fade)
def burst(f,a=1,r=1.0,dec=.011):       # the pop itself: the air letting go. Starts at once, sweeps up as the opening widens, and is gone in a few hundredths
    k=(f/261.6)**.5;n=int(.09*SR);t=np.arange(n)/SR;fr=k*r*(300+620*np.minimum(1,t/.022)**1.5);x=np.sin(2*np.pi*np.cumsum(fr)/SR+.6)*np.exp(-t/dec)*np.minimum(1,t/.0008)
    return (x+.5*np.sin(2*np.pi*95*k*t)*np.exp(-t/.018))*a
def mix(a,b,at=0):
    n=max(len(a),len(b)+at);o=np.zeros(n);o[:len(a)]+=a;o[at:at+len(b)]+=b;return o
def popsoft(f,d):                                                                            # G: mostly pop, hollow, with just enough note
    n=int((.16+.22*min(d,1.2))*SR);t,e=env(n,.0015,.035+.055*min(d,1.2));fr=f*(1-.3*np.exp(-t/.009));p=2*np.pi*np.cumsum(fr)/SR
    return mix((np.sin(p)+.3*np.sin(2*p)*np.exp(-t/.02))*e*.8,burst(f,.6,.8,.009))
def popwood(f,d):                                                                            # H: E, with the pop in place of the Soundings drop
    n=int((.6+.8*min(d,1.2))*SR);t,e=env(n,.004,.17+.2*min(d,1.2));return mix((np.sin(2*np.pi*f*t)+.14*np.sin(2*np.pi*f*3.93*t)*np.exp(-t/.025)+.14*np.sin(4*np.pi*f*t)*np.exp(-t/.12))*e*.55,burst(f,.8))
def thud(bright):
    n=int(1.4*SR);t=np.arange(n)/SR;f=(170 if bright else 74)*(1+(4 if bright else 1.6)*np.exp(-t/.02));x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/(.06 if bright else .16))
    w=lp(rng.standard_normal(n),6000 if bright else 700,1 if bright else 2);return x*.9+w*np.exp(-t/(.35 if bright else .3))*(.22 if bright else .5)*np.minimum(1,t/.004)
POP=True;A0=-62;N=int(124*SR);B_=np.zeros((2,N));P_=np.zeros((2,N));Bt=.577;T0=5.2;K=4/3     # bells and pops; K: the tune in F, near the carol's own pitch
def put(o,x,t,g=1,p=0):
    i=int(round((t-A0)*SR));m=min(x.shape[-1],N-i)
    if m>0:a=(p*.6+1)*np.pi/4;o[0,i:i+m]+=x[:m]*g*np.cos(a)*1.41;o[1,i:i+m]+=x[:m]*g*np.sin(a)*1.41
def bell(f,vol,ln=1.8):                                       # as the card: four partials, a 4 ms strike, each dying away at its own rate
    n=int((ln+.05)*SR);t=np.arange(n)/SR;o=np.zeros(n)
    for m,v,l in((1,1,1),(2,.45,.6),(3.01,.22,.35),(5.4,.1,.16)):
        L=ln*l;e=np.where(t<.004,vol*v*t/.004,vol*v*(.0001/(vol*v))**np.clip((t-.004)/(L-.004),0,1));e[t>L]=0;o+=np.sin(2*np.pi*f*m*t)*e
    return o
def ding(f,t,v,ln=1.8,p=0):put(B_,bell(f,v,ln),t,1,p)
l1=[(C,1.5),(C,.5),(C,1),(E,1),(D,1.5),(C,.5),(D,1),(E,1),(C,1.5),(C,.5),(E,1),(g,1),(a,3)];l2=[(a,1),(g,1.5),(E,.5),(E,1),(C,1),(D,1.5),(C,.5),(D,1),(E,1),(C,1.5),(A,.5),(A,1),(G,1),(C,3)]
c1=[(a,1),(g,1.5),(E,.5),(E,1),(C,1),(D,1.5),(C,.5),(D,1),(a,1),(g,1.5),(E,.5),(E,1),(g,1),(a,3)];notes=[(G,1)]+l1+l2+c1+l2[:-1]+[(C,4)];assert len(notes)==56
CH=dict(C=(130.81,(0,4,7)),G=(98,(7,11,2)),F=(87.31,(5,9,0)),Am=(110,(9,0,4)),C7=(116.54,(0,4,10)))   # low note, and which notes of the scale belong
seq='C C G G C C7 F F C Am G G F G C C C Am G G C C7 F F C Am G G F G C C'.split()
tones=lambda c:[261.63*2**((k+12*o)/12) for o in(-1,0,1) for k in CH[c][1]]
dots=[i for i in range(60) if i%15];b=0
for i,(f,n) in enumerate(notes):
    t=T0+b*Bt;p=np.sin(dots[i]*np.pi/30)*.5;c=seq[min(31,max(0,int((b-1)//2)))];cho=i>=28
    ding(f*K,t,.20 if n>=1 else .16,1.8+.5*(n>=3)+1.4*(i==55),p)
    if (cho or n>=3) and n>=1:                                # the chorus in two parts: the nearest note of the chord below
        h=max(x for x in tones(c) if x<f/2**(2.5/12));ding(h*K,t,.085,1.6,-p)
    if POP:put(P_,burst(f/2,1),t,.16,p)
    last=t;b+=n
for i,c in enumerate(seq[:-1]):                               # low bells under each half bar, then the chord moving gently between the beats
    t=T0+Bt+i*2*Bt;lo=CH[c][0]*K;ding(lo*2,t,.12 if i%2==0 else .085,2.6);ding(lo,t,.10 if i%2==0 else .07,2.6)
    ts=sorted(x*K for x in tones(c) if 240<x<530)[:3]
    if i<30:
        for j,at in enumerate((.5,1,1.5) if i>=16 else (1,)):ding(ts[j%len(ts)],t+at*Bt,.05 if i>=16 else .055,1.1,(.45,-.45,.2)[j])
for q,f in enumerate((523.25,659.26,783.99,1046.5)):ding(f*K,last+(1+.5*q)*Bt,.13,4,(0,.6,0,-.6)[q])
ding(87.31*2,last,.12,4.5);ding(87.31,last,.10,4.5);ding(349.23,last,.09,4);ding(440,last+.03,.08,4)
# the last minute: a soft pop for each marking, and a quiet bell at 3, 6 and 9
for i in range(1,50):
    s=np.sin(i*np.pi/30);put(P_,popsoft((293.7,261.6,220,196)[int(i/50*4)],.12),-60+i,.15 if i%5 else .2,s)
    if i%15==0:ding((1046.5,880,698.46)[i//15-1],-60+i,.07,2.4,s)
for i in range(10):                                           # ten to one: a pop, over a bell that waits on C, nearer each time, for the F at midnight
    t=-10+i;put(P_,popwood((196,196,185,185,175,175,165,165,156,147)[i],.4),t,.34+.02*i);ding(261.63,t,.055+.010*i,1.5);ding(130.81,t,.05+.009*i,1.6)
    if i>=6:ding(523.25,t,.03+.02*(i-5),1.2)
put(P_,thud(False),0,.5);put(P_,burst(130.8,1,.8,.03),0,.3)
for f,v in((87.31,.12),(174.61,.13),(349.23,.12),(523.25,.10),(698.46,.12)):ding(f,.02,v,4)
F8=[1396.9,1318.5,1174.7,1046.5,932.3,880,784,698.5]           # then the bells ring down the scale, round and round, as from a tower
for r in range(3):
    for j,f in enumerate(F8):ding(f,.45+(r*8.6+j)*.158,.085*(1-.16*r),1.5,.7-j*.2)
lv=lambda x:((x+60)/60)**2 if x<0 else 1.5-.9*x/5 if x<5 else .4 if x<42.4 else .4*max(0,1-(x-42.4)/14)
x=-58.
while x<58:put(P_,burst(rng.uniform(120,420),1,rng.uniform(.7,1.3),rng.uniform(.004,.009)),x,(.045 if not 5<x<44 else .022)*rng.uniform(.3,1),rng.uniform(-1,1));x+=.05/max(.06,lv(x))*rng.uniform(.4,2)
# the card's echo, on the bells only: fed back at a third, softened, here half a beat apart, crossing sides
d=int(Bt/2*SR);wet=np.zeros_like(B_);e=B_
for r in range(5):
    e=np.stack([lp(np.concatenate([np.zeros(d),e[1-ch][:-d]]),2600,1) for ch in(0,1)])*.31;wet+=e
o=(B_+wet)*1.35+P_*.95;pk=np.abs(o).max();o=o.T*min(1.25,1.15/pk);o=np.where(np.abs(o)>.7,np.sign(o)*(.7+.27*np.tanh((np.abs(o)-.7)/.27)),o)
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'new-year.mp3')
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','112k',OUT],input=(o*32000).astype('<i2').tobytes(),check=True)
print(OUT,round(len(o)/SR),'s, peak',round(float(np.abs(o).max()),2))
