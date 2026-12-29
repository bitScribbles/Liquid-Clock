"""Auld Lang Syne for a space-opera orchestra, in time with NY_SONG: python3 orch.py heroic|horn|grand [x0 x1]
The players are MuseScore_General (S. Christian Collins, MIT), through fluidsynth; the arrangement is our own."""
import struct,subprocess,sys,os,tempfile
import numpy as np
from concurrent.futures import ThreadPoolExecutor
SR=44100;rng=np.random.default_rng(3);SF='/usr/share/sounds/sf3/MuseScore_General_Full.sf3';Bt=.577;T0=5.2;TOP=3.2     # TOP: where the recording begins, seconds after midnight
STR,TREM,PIZZ,CELLO,BASS,TIMP,TPT,TBN,TUBA,HORN,BRASS,AAH,HARP,GLOCK,TUBULAR,ORGAN,FLUTE,PICC,SAW,VLN=48,44,45,42,43,47,56,57,58,60,61,52,46,9,14,19,73,72,81,40
G,A,C,D,E,g,a=72,74,77,79,81,84,86      # the tune in F
l1=[(C,1.5),(C,.5),(C,1),(E,1),(D,1.5),(C,.5),(D,1),(E,1),(C,1.5),(C,.5),(E,1),(g,1),(a,3)];l2=[(a,1),(g,1.5),(E,.5),(E,1),(C,1),(D,1.5),(C,.5),(D,1),(E,1),(C,1.5),(A,.5),(A,1),(G,1),(C,3)]
c1=[(a,1),(g,1.5),(E,.5),(E,1),(C,1),(D,1.5),(C,.5),(D,1),(a,1),(g,1.5),(E,.5),(E,1),(g,1),(a,3)];notes=[(G,1)]+l1+l2+c1+l2[:-1]+[(C,4)]
CH=dict(C=(41,(0,4,7)),G=(36,(7,11,2)),F=(34,(5,9,0)),Am=(38,(9,0,4)),C7=(39,(0,4,10)))      # bass note, and the notes of the chord above F
seq='C C G G C C7 F F C Am G G F G C C C Am G G C C7 F F C Am G G F G C C'.split()
def near(c,lo,hi):return [m for m in range(lo,hi+1) if (m-65)%12 in [k%12 for k in CH[c][1]]]
class Part:
    def __init__(s,prog,pan=0,chans=1,bank=0,early=0):s.p=prog;s.pan=pan;s.ev=[];s.bank=bank;s.early=early
    def n(s,m,t,d,v):t=T0+t*Bt-s.early+rng.normal(0,.006);s.ev.append((t,1,int(m),int(np.clip(v+rng.normal(0,3),1,127))));s.ev.append((t+d*Bt,0,int(m),0));return s
    def x(s,t,v):s.ev.append((T0+t*Bt,2,11,int(np.clip(v,0,127))));return s                   # how loud, as it goes
    def swell(s,t,d,a,b,k=16):
        for i in range(k+1):s.x(t+d*i/k,a+(b-a)*i/k)
        return s
    def midi(s):
        ch=9 if s.p<0 else 0;o=b'';last=0;E_=[(0,-1,0,0)]+sorted(s.ev,key=lambda e:(e[0],e[1]))
        for t,k,a_,b_ in E_:
            tk=max(0,int((t-TOP)*960));
            if k==-1:
                q=[bytes([0xB0|ch,0,s.bank]),bytes([0xC0|ch,-s.p if s.p<0 else s.p]),bytes([0xB0|ch,10,int(64+s.pan*60)]),bytes([0xB0|ch,7,110]),bytes([0xB0|ch,91,0]),bytes([0xB0|ch,93,0])]
                for z in q:o+=b'\0'+z
                continue
            dt=tk-last;last=tk;v=[dt&127];dt>>=7
            while dt:v.insert(0,dt&127|128);dt>>=7
            o+=bytes(v)+(bytes([0x90|ch,a_,b_]) if k==1 else bytes([0x80|ch,a_,0]) if k==0 else bytes([0xB0|ch,a_,b_]))
        o+=b'\0\xff\x2f\0';return b'MThd'+struct.pack('>IHHH',6,0,1,480)+b'MTrk'+struct.pack('>I',len(o))+o
def play(part,N):
    d=tempfile.mkdtemp();open(d+'/a.mid','wb').write(part.midi());subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','.6','-o','synth.dynamic-sample-loading=1','-r',str(SR),'-T','raw','-O','float','-F',d+'/a.raw',SF,d+'/a.mid'],check=True,capture_output=True)
    x=np.fromfile(d+'/a.raw','<f4').reshape(-1,2).T;o=np.zeros((2,N));m=min(N,x.shape[1]);o[:,:m]=x[:,:m];return o
def loud(x):                            # how loud it is while it plays (the loudest third of its half-seconds)
    w=x[:,:x.shape[1]//22050*22050].reshape(2,-1,22050);e=np.sort((w**2).mean((0,2)))[::-1];return np.sqrt(e[:max(1,len(e)//3)].mean()+1e-12)
def score(kind):
    P=[];mk=lambda db,*a,**k:(P.append((db,Part(*a,**k))),P[-1][1])[1];O=[];b=0
    for i,(m,n) in enumerate(notes):O.append((i,m,b,n));b+=n
    end=O[-1][2];v1=[q for q in O if q[0]<14];v2=[q for q in O if 14<=q[0]<28];ch=[q for q in O if q[0]>=28];c2=[q for q in ch if q[0]>=42]
    bar=lambda i:1+2*i;hero=kind!='horn'
    # the tune
    tp=mk(0,TPT,.15,early=.012);tp2=mk(-6,TPT,-.05,early=.012);hn=mk(-1 if hero else -2,HORN,-.35,early=.02);hn2=mk(-7,HORN,-.45,early=.02);vn=mk(-1,STR,-.5,early=.045);vn2=mk(-3.5,STR,-.25,early=.045);tb=mk(-6,TBN,.4,early=.015);pc=mk(-16,PICC,.2,early=.01);gl=mk(-17,GLOCK,.35)
    hold=lambda n:n*.93 if n>=1 else n*.82
    def third(m,t):c=seq[min(31,max(0,int((t-1)//2)))];return max(x for x in near(c,40,m-3))
    for i,m,t,n in O:
        L=hold(n) if i<55 else 6
        if kind=='heroic':
            if i<14:tp.n(m-12,t,L,104);hn.n(m-12,t,L,100);hn2.n(m-24,t,L,92)
            elif i<28:vn.n(m,t,n*1.02,100);vn2.n(m-12,t,n*1.02,98);hn2.n(third(m-12,t),t,L,84);hn.n(m-12,t,L,88)
            else:tp.n(m-12,t,L,118);tp2.n(third(m-12,t),t,L,108);vn.n(m,t,n*1.02,112);vn2.n(m-12,t,n*1.02,108);tb.n(m-24,t,L,108);pc.n(m+(12 if m<85 else 0),t,L,96);gl.n(m,t,1,90)
        elif kind=='horn':
            if i<14:hn.n(m-12,t,n*.97,74)
            elif i<28:vn.n(m,t,n*1.03,88);vn2.n(m-12,t,n*1.03,92);(hn2.n(third(m-12,t),t,L,70) if n>=1 else 0)
            else:vn.n(m,t,n*1.02,112);vn2.n(m-12,t,n*1.02,108);hn.n(m-12,t,L,112);hn2.n(third(m-12,t),t,L,98);(tp.n(m-12,t,L,108),tb.n(m-24,t,L,98)) if i>=42 else 0;gl.n(m,t,1,80) if i>=42 else 0
        else:
            if i<14:hn.n(m-12,t,L,102);hn2.n(m-24,t,L,96);tb.n(m-24,t,L,90)
            elif i<28:tp.n(m-12,t,L,104);vn.n(m,t,n*1.02,100);hn2.n(third(m-12,t),t,L,92);hn.n(m-12,t,L,96)
            else:tp.n(m-12,t,L,118);tp2.n(third(m-12,t),t,L,110);vn.n(m,t,n*1.02,112);vn2.n(m-12,t,n*1.02,108);tb.n(m-24,t,L,108);hn.n(m-12,t,L,114);pc.n(m+(12 if m<85 else 0),t,L,94)
    # what's under it
    tr=mk(-12 if hero else -9,TREM,.3,early=.03);va=mk(-11,STR,.25,early=.045);bs=mk(-7,STR,.5,early=.03);tu=mk(-9,TUBA,.5,early=.02);st=mk(-8,TBN,.5,early=.01);st2=mk(-10,BRASS,-.1,early=.01);hc=mk(-9,HORN,-.55,early=.02)
    ti=mk(-9,TIMP,.1);dr=mk(-13,-48,.05);cy=mk(-12,-48,-.1);hp=mk(-13,HARP,-.6);ah=mk(-10,AAH,0,early=.05);og=mk(-8,ORGAN,0,early=.02);sw=mk(-15,SAW,0)
    for i,c in enumerate(seq[:-1]):
        t=bar(i);lo=CH[c][0];big=i>=16;vv=1 if big else .8;up=near(c,60,74)
        d=2 if i<30 else 5
        for m in up[-3:]:va.n(m-(0 if big else 0),t,d*1.02,96*vv)
        for m in near(c,72,86)[-2:]:tr.n(m,t,d,88 if big else 70)
        bs.n(lo,t,d*1.0,100*vv);bs.n(lo+12,t,d*1.0,96*vv)
        if big or kind=='grand':tu.n(lo,t,d*.95,104*vv)
        if hero and i<30:                # brass and drum in short strides: one, and a triplet into the next
            rh=((0,.45),(1,.28),(4/3,.28),(5/3,.28)) if i%2==0 else ((0,.45),(1,.6))
            if kind=='heroic' or big:
                for at,l in rh:
                    for m in near(c,50,64)[-3:]:st.n(m,t+at,l,(100 if at==0 else 86)*vv);
                    if big:
                        for m in near(c,60,70)[-2:]:st2.n(m,t+at,l,98 if at==0 else 84)
            if kind=='heroic' or big:
                for at in (0,.5,.75,1,4/3,5/3):dr.n(38,t+at,.1,(92 if at in(0,1) else 62)*(1 if big else .75))
            ti.n(lo+(12 if lo<41 else 0),t,.9,108*vv);ti.n(lo+(12 if lo<41 else 0)-(5 if lo>=41 else 0),t+1,.9,88*vv)
        if not hero and i<30:
            ar=near(c,53,88)
            for j in range(8 if big else 4):hp.n(ar[(j if (i%2==0) else 7-j)%len(ar)],t+j*(.25 if big else .5),1.5,82)
            if big:ti.n(lo+(12 if lo<41 else 0),t,1.5,96)
        if big and i<30:                 # a horn call that leaps up through each chord
            q=near(c,53,72);
            for at,k in((.5,0),(1,2),(1.5,3)):hc.n(q[min(k,len(q)-1)],t+at,.48,104)
        if not hero and i>=16 or kind=='grand' and big:
            for m in near(c,62,76)[-3:]:ah.n(m,t,d,100)
        if kind=='grand':
            for m in near(c,48,65)[-3:]+[lo,lo+12]+([m+12 for m in near(c,48,65)[-2:]] if big else []):og.n(m,t,d*.98,100)
            sw.n(lo-(0 if lo>=36 else -12),t,d*.9,90)
    # the big joins: a drum roll and a cymbal into the chorus and into the last chord
    def roll(t0,t1,m,a_,b_):
        k=int((t1-t0)*Bt/.062)
        for j in range(k):ti.n(m,t0+(t1-t0)*j/k,.3,a_+(b_-a_)*(j/k)**1.5)
    def rolls(t0,t1,a_,b_):
        k=int((t1-t0)*Bt/.055)
        for j in range(k):dr.n(38,t0+(t1-t0)*j/k,.08,a_+(b_-a_)*(j/k)**1.5)
    chs=ch[0][2]
    roll(chs-1.2,chs+.9,48,40,112);cy.n(49,chs+1,4,112);cy.n(49,c2[0][2]+1,4,100);roll(end-1.5,end,48,50,115);cy.n(49,end,5,118);cy.n(57,end,5,100);dr.n(35,end,2,115)
    if hero:
        rolls(-1.6,0,30,96);roll(-1.4,0,48,40,100);cy.n(49,1,4,96);rolls(chs-1.2,chs,40,105);rolls(end-1.5,end,50,112);dr.n(35,chs+1,2,110)
        for at,m in((-2.6,60),(-1.9,65),(-1.3,69),(-.65,72)):hn.n(m,at,.55,96);tb.n(m-12,at,.55,92)        # a call to begin
    else:
        for m in(65,72,77,81):tr.n(m,-3,4,56)
        for j,m in enumerate((53,60,65,69,72,77)):hp.n(m,-1.6+j*.25,3,74)
    ti.n(41,end,4,118);roll(end+2.5,end+4,41,50,110);ti.n(41,end+4,4,120);cy.n(49,end+4,6,120)
    for m in near('C',53,84)[-6:]:st2.n(m,end+2.5,3.2,110)
    for q,m in enumerate((65,69,72,77)):         # the four closing notes, for 3, 6, 9 and 12
        L=.45 if q<3 else 3.2
        for part,o_ in((tp,0),(hn,-12),(tb,-12)):part.n(m+o_,end+1+.5*q,L,120)
        vn.n(m+12,end+1+.5*q,L,112);gl.n(m+12,end+1+.5*q,2,96)
    if kind=='heroic':P=[p for p in P if p[1] not in(ah,og,sw,hp)]
    return [p for p in P if p[1].ev],end
def render(kind,hi=62):
    N=int((hi-TOP)*SR);P,end=score(kind)
    with ThreadPoolExecutor(4) as ex:X=list(ex.map(lambda p:play(p[1],N),P))
    dry=np.zeros((2,N))
    for (db,p),x in zip(P,X):
        l=loud(x)
        if l<1e-5:print('silent part',p.p);continue
        dry+=x*(10**(db/20)*.12/l)
    n=int(3.6*SR);t=np.arange(n)/SR;wet=[]                                                   # one hall for everyone
    for c in(0,1):
        r=rng.standard_normal(n);F=np.fft.rfft(r,n*2);f=np.fft.rfftfreq(n*2,1/SR);r=np.fft.irfft(F/np.sqrt(1+(f/3200)**2)*(f/(f+140)))[:n]*np.minimum(1,t/.012)*np.exp(-t/.62);r=np.concatenate([np.zeros(int(.022*SR)),r]);r/=np.sqrt((r**2).sum())
        wet.append(np.fft.irfft(np.fft.rfft(r,N*2)*np.fft.rfft(dry[c]*.7+dry[1-c]*.3,N*2))[:N])
    return dry+np.stack(wet)*.55,end
if __name__=='__main__':
    kind=sys.argv[1];o,end=render(kind,52);o=o.T;s=lambda x:int((x-TOP)*SR);last=T0+end*Bt
    g=10**(-15.5/20)/np.sqrt((o[s(22):s(38)]**2).mean());o=o*g;pk=np.abs(o).max();o=np.where(np.abs(o)>.7,np.sign(o)*(.7+.27*np.tanh((np.abs(o)-.7)/.27)),o)
    x=np.arange(len(o))/SR+TOP;o*=np.interp(x,[TOP,TOP+.1,48,52],[0,1,1,0])[:,None];db=lambda a_,b_:round(float(10*np.log10((o[s(a_):s(b_)]**2).mean())),1)
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','128k',f'orch-{kind}.mp3'],input=(o*32000).astype('<i2').tobytes(),check=True)
    print(kind,'verse',db(5.2,13),'second half',db(14,22),'chorus',db(23.5,39),'end',db(41,44),'peak before',round(float(pk),2),'soft%',round(float((np.abs(o)>.7).mean()*100),2),'last note',round(last,2))
