"""New Year's sound for the sand (new-year-sand.mp3): thumps under the plate, a hiss of grains, lava, then Auld Lang Syne on gongs.

    python3 design/new-year-sand-sound.py        (needs numpy, and ffmpeg on the path)

As new-year-sound.py, which is the liquid's: 124 seconds, from 62 before midnight to 62 after, timed to NY_SONG in bubbles.js.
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
def hiss(n,lo,hi):                      # dry sand: soft noise with the top and the bottom taken off
    x=rng.standard_normal(n);y=lp(x,hi,2);return y-lp(y,lo,1)
def shake(d,a=1,hi=2300):               # a pinch of grains jumping and landing
    n=int((d*5+.02)*SR);t=np.arange(n)/SR;gr=.55+.45*lp((rng.random(n)<.02)*8.,900,1)[:n];return hiss(n,500,hi)*gr*np.minimum(1,t/.004)*np.exp(-t/d)*a
def thump(a=1,low=62):                  # a blow under the plate: low, with a woody knock a small speaker can play, and the sand coming down after
    n=int(.7*SR);t=np.arange(n)/SR;p=2*np.pi*np.cumsum(low*(1+1.1*np.exp(-t/.018)))/SR
    x=np.sin(p)*np.exp(-t/.13)+.55*np.sin(2.9*p+.3)*np.exp(-t/.045)+.25*np.sin(5.3*p)*np.exp(-t/.018);return mix(np.tanh(1.3*x)*.8*a,shake(.11,.55*a),int(.02*SR))
A0=-62;N=int(124*SR);B_=np.zeros((2,N));P_=np.zeros((2,N));Bt=.577;T0=5.2;K=4/3     # bells and pops; K: the tune in F, near the carol's own pitch
def put(o,x,t,g=1,p=0):
    i=int(round((t-A0)*SR));m=min(x.shape[-1],N-i)
    if m>0:a=(p*.6+1)*np.pi/4;o[0,i:i+m]+=x[:m]*g*np.cos(a)*1.41;o[1,i:i+m]+=x[:m]*g*np.sin(a)*1.41
def bell(f,vol,ln=1.8):                                       # as the card: four partials, a 4 ms strike, each dying away at its own rate
    n=int((ln+.05)*SR);t=np.arange(n)/SR;o=np.zeros(n)
    for m,v,l in((1,1,1),(2,.45,.6),(3.01,.22,.35),(5.4,.1,.16)):
        L=ln*l;e=np.where(t<.004,vol*v*t/.004,vol*v*(.0001/(vol*v))**np.clip((t-.004)/(L-.004),0,1));e[t>L]=0;o+=np.sin(2*np.pi*f*m*t)*e
    return o
def gong(f,vol,ln=1.8):                 # a tuned gong, an octave under the bell: a felt mallet, a note that sags a little, partials in slightly
    f=f/2 if f>240 else f;L=ln*(1.5 if f>240 else 1.7)      # unlike pairs, so it shimmers, and the upper ones bloom after the blow
    n=int((L+.05)*SR);t=np.arange(n)/SR;o=np.zeros(n);bend=t+.012*.09*(1-np.exp(-t/.09))
    for m,v,l,up in((1,1,1,.012),(1.006,.45,.95,.02),(1.52,.20,.55,.05),(2.0,.42,.62,.035),(2.013,.24,.58,.06),(2.74,.20,.42,.10),(3.43,.13,.34,.13),(4.16,.10,.26,.15),(5.31,.06,.20,.16)):
        o+=v*np.sin(2*np.pi*f*m*bend+m)*(1-np.exp(-t/up))*np.exp(-t*4.2/(L*l))
    w=lp(rng.standard_normal(n),f*7,2)-lp(rng.standard_normal(n),f*2,1)*.5   # the metal's wash
    o+=w*.10*(1-np.exp(-t/.09))*np.exp(-t/(.16*L));return o*vol*(.80 if f>120 else .46)*np.minimum(1,(L+.05-t)/.05)
def ding(f,t,v,ln=1.8,p=0):put(B_,(gong if t>5 else bell)(f,v,ln),t,1,p)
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
    put(P_,shake(.045 if n<1 else .07,.5),t,.42,p)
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
    s=np.sin(i*np.pi/30);put(P_,mix(shake(.05,.5),thump(.22,95)[:int(.2*SR)]*np.linspace(1,0,int(.2*SR))),-60+i,.55 if i%5 else .8,s)
    if i%15==0:ding((1046.5,880,698.46)[i//15-1],-60+i,.07,2.4,s)
for i in range(10):                                           # ten to one: a pop, over a bell that waits on C, nearer each time, for the F at midnight
    t=-10+i;put(P_,thump(.8,58+i*1.5),t,.55+.035*i);ding(261.63,t,.055+.010*i,1.5);ding(130.81,t,.05+.009*i,1.6)
    if i>=6:ding(523.25,t,.03+.02*(i-5),1.2)
put(P_,thump(1.1,46),0,.95)
n=int(5.4*SR);t=np.arange(n)/SR;roll=np.interp(t,[0,.25,1.4,1.8,4.2,5.0,5.4],[.2,1,.75,.6,.5,.12,0]);put(P_,lp(rng.standard_normal(n),170,2)*roll*(1+.35*np.sin(2*np.pi*2.3*t+np.sin(3*t))),0,.55)   # the lava rolls out and back
put(P_,hiss(n,400,1500)*roll,0,.10)
for f,v in((87.31,.12),(174.61,.13),(349.23,.12),(523.25,.10),(698.46,.12)):ding(f,.02,v,4)
F8=[1396.9,1318.5,1174.7,1046.5,932.3,880,784,698.5]           # then the bells ring down the scale, round and round, as from a tower
for r in range(3):
    for j,f in enumerate(F8):ding(f,.45+(r*8.6+j)*.158,.085*(1-.16*r),1.5,.7-j*.2)
lv=lambda x:((x+60)/60)**2 if x<0 else 1.5-.9*x/5 if x<5 else .4 if x<42.4 else .4*max(0,1-(x-42.4)/14)
n=int(56*SR);t=np.arange(n)/SR;put(P_,hiss(n,500,1700)*np.interp(t,[0,8,49,55.9,56],[0,.1,1,.6,0])**1.3*.05,-58)   # the plate trembles more and more
# the card's echo, on the bells only: fed back at a third, softened, here half a beat apart, crossing sides
d=int(Bt/2*SR);wet=np.zeros_like(B_);e=B_
for r in range(5):
    e=np.stack([lp(np.concatenate([np.zeros(d),e[1-ch][:-d]]),2600,1) for ch in(0,1)])*.31;wet+=e
o=(B_+wet)*1.35+P_*.95;pk=np.abs(o).max();o=o.T*min(1.25,1.15/pk);o=np.where(np.abs(o)>.7,np.sign(o)*(.7+.27*np.tanh((np.abs(o)-.7)/.27)),o)
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'new-year-sand.mp3')
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','112k',OUT],input=(o*32000).astype('<i2').tobytes(),check=True)
print(OUT,round(len(o)/SR),'s, peak',round(float(np.abs(o).max()),2))
