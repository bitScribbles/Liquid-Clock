// Starlight for Liquid Clock (1.30.0; the sky answers the clock from 1.31.0): deep space, with the time in blades of light.
// Drifting stars (streaks when they rush), gas and worlds in a shader, and the hands or figures drawn over them.
// Plain WebGL on its own canvas. index.html tells it the time, the colours and what's going on:
//   const s = makeStars(() => reducedMotion);  s.resize(w, h, density);  each frame: s.step(dt, now);  s.draw(colours, now)
// The clock lights the sky: gas glows in the blades' colours, bends round them and curls behind the hands and the comet, and worlds catch it.
// With digits, the ones that change are redrawn each minute, pixel by pixel, and so is the minute hand, from its hilt to its tip.
// Now and then something small happens, clear of the time: a shooting star, ships passing through or, rarely, one of the stars exploding (s.event(kind)).
//   s.jump(x, y): a tap. Hyperspace from under the finger, then another sky, five seconds in all. s.look(dx, dy): a drag looks around.
// Units: the clock's centre is 0, 0 and the screen's shorter side runs from -1 to 1.
window.makeStars = calm => {
const c=document.createElement('canvas'),gl=c.getContext('webgl',{antialias:false,alpha:false});if(!gl)return null;
const NOISE=`float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float pn(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,w),b=mod(i.x+1.,w);return mix(mix(h1(vec2(a,i.y)),h1(vec2(b,i.y)),f.x),mix(h1(vec2(a,i.y+1.)),h1(vec2(b,i.y+1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`;
// the sky, at half size: gas and dust, a world (five kinds, one after another), midnight's dark world, and hyperspace's tunnel
const SKY=`precision highp float;uniform vec2 r,vp,look,asp;uniform float t,seed,place,zoom,tun,rot,suck,T;uniform vec3 cb,g1,g2;
uniform float ha,ma,sa,dg,lit,run,ig,og,nr;uniform vec4 rip,boom;uniform float bs;uniform vec2 mv;uniform vec3 ch,cm;uniform vec4 csec;uniform sampler2D lt;float mask=0.;vec2 PL;${NOISE}
vec2 off(vec2 p,vec2 u,float l){return p-u*clamp(dot(p,u),.10,l);}   // from the nearest point of a blade
float figs(vec2 p){vec2 u=p/3.6+.5;vec4 g=texture2D(lt,u);vec2 b=smoothstep(0.,.12,u)*smoothstep(1.,.88,u);return (g.r+g.g*ig+g.b*og)*b.x*b.y;}   // the figures' glow: those that stay, those that are changing, and what they change from or to
vec3 lamp(float R,vec2 q,float z){                                   // the clock's light on a world, the comet's as it passes, and an explosion's
 vec2 sp=vec2(sin(sa),cos(sa))*.92,b=PL+sp;vec3 N=vec3(q,z);vec3 l=mix(ch,cm,.5)*pow(max(0.,dot(N,normalize(vec3(PL,.25*length(PL))))),1.6)*.42+mix(csec.rgb,vec3(1.),.4*csec.a)*run*pow(max(0.,dot(N,normalize(vec3(b,.35)))),3.)*.5*exp(-length(b)*2.);
 if(boom.w>0.){vec2 e=PL-mv+boom.xy;l+=vec3(1.,.72,.45)*pow(max(0.,dot(N,normalize(vec3(e,.3)))),1.5)*exp(-boom.z*.9)*boom.w*1.5/(1.+dot(e,e)*2.);}
 return l;}
float world(vec2 p,vec2 c,float R,vec3 a,vec3 b,vec2 L,inout vec3 col,float band){vec2 q=(p-c)/R;float d=length(q),e=3./(r.y*R);
 float m=smoothstep(1.+e,1.-e,d);mask=max(mask,m);float z=sqrt(max(0.,1.-d*d));vec3 N=vec3(q,z);float l=smoothstep(-.12,.9,dot(N,normalize(vec3(L,.12))));
 float s=band>0.?n(vec2(q.x*1.2+seed,(q.y+q.x*.25)*9.+1.6*n(q*4.+seed)))*.7+.3*fbm(q*5.+seed):fbm(q/(.55+z)*2.6+seed);
 vec3 c2=mix(a,b,smoothstep(.3,.7,s))*l;c2+=a*pow(1.-z,3.)*l*.9;if(lit>0.)c2+=lamp(R,q,z)*(.35+.9*s)*lit*(R>1.?.45:1.);col=mix(col,c2,m);
 col+=a*exp(-max(d-1.,0.)*9.)*(1.-m)*.38*smoothstep(-.5,.9,dot(normalize(q+1e-4),normalize(L)));return m;}
vec3 dark(vec3 c,vec3 c0,vec2 p,float R){float gone=smoothstep(.1,.45,suck);c=mix(c,c0,gone);mask*=1.-gone;                       // midnight's dark world, with its rings
 float h=suck*.5,e=3./r.y,m=smoothstep(h+e,h-e,R),on=min(1.,suck*4.);vec2 q=p/max(h,.01);float d=R/max(h,.01),z=sqrt(max(0.,1.-d*d));
 vec3 hot=mix(vec3(1.,.93,.82),g1*1.4,.45);float to=dot(q/max(d,1e-3),vec2(-.80,.60)),band=n(vec2(q.x*1.2+seed,(q.y-q.x*.2)*7.+1.6*n(q*3.+seed)));
 vec3 b=hot*(.010+.030*smoothstep(.35,.8,band))*(.3+.7*z);
 b+=hot*(pow(1.-z,3.5)*smoothstep(-.1,1.,to)*1.5+pow(1.-z,7.)*.35)*(.55+.45*band);                                                  // lit from behind: a thin crescent
 if(d<1.){float k=smoothstep(.25,1.05,suck);vec2 v=q/(.62+z*.6)*3.+seed*1.7;v+=.9*vec2(fbm(v*1.1),fbm(v*1.1+7.));                  // it cracks as midnight comes nearer
  float r1=abs(2.*n(v)-1.),r2=abs(2.*n(v*2.7+4.)-1.),dep=smoothstep(.62-.32*k,.80-.18*k,fbm(v*.8+3.)),br=.4+.6*n(v*4.+T*.7);
  float vein=(exp(-r1*20.)+.5*exp(-r2*14.)*exp(-r1*2.5))*br*dep;b+=(ch*(vein*1.05+exp(-r1*4.)*dep*.16)+vec3(1.,.85,.7)*vein*vein*.3)*smoothstep(0.,.4,z)*mix(1.,mix(.10,1.,smoothstep(.5,.9,d)),nr);}
 c=mix(c,b,m);
 c+=hot*on*(1.-m)*(exp(-(d-1.)*22.)*(.30+.85*smoothstep(-.2,1.,to))+exp(-(d-1.)*5.)*.30*smoothstep(-.5,1.,to));
 vec2 u=mat2(.966,-.259,.259,.966)*p;u.y*=4.2;float a=length(u)/max(h,.01),an=atan(u.y,u.x)/6.2831853+.5;                             // pn: the grain of the rings meets itself all the way round
 float dk=smoothstep(1.30,1.42,a)*smoothstep(3.5,2.3,a)*(.25+.75*pn(vec2(an*18.,a*11.-T*.5),18.))*(1.-.85*smoothstep(.07,.02,abs(a-2.05)));
 float front=smoothstep(.02,-.02,u.y);dk*=max(front,1.-m)*(1.-max(nr,.55)*m);float sh=mix(1.,.15,smoothstep(0.,1.6,u.y/max(h,.01))*smoothstep(-.2,.5,-to)*smoothstep(2.6,1.2,d));
 return c+mix(hot,g1*1.6,.35)*dk*sh*(.30+.45*smoothstep(-1.,1.,to))*min(1.,suck*3.);}
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y)*2.,p0=p;
 vec2 q=vp+(p-vp)*zoom;float cs=cos(rot),sn=sin(rot);q=mat2(cs,-sn,sn,cs)*q;
 float R=length(p)+1e-4;if(suck>0.){float k=suck/(R+.02),a=k*k*.55;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q*(1.+k*k*.9);}
 vec2 P=p-mv,push=vec2(0.);vec3 L=vec3(0.);PL=mv-p;
 if(lit>0.){vec2 ed=vec2(sin(P.y*8.+t*.21+2.6*sin(P.x*4.6-t*.13)),sin(P.x*7.4-t*.18+2.6*sin(P.y*5.2+t*.11)));   // slow eddies
  if(dg<.5){vec2 h=vec2(sin(ha),cos(ha)),m=vec2(sin(ma),cos(ma)),a=off(P,h,.5),b=off(P,m,.76);float x=length(a)+1e-3,y=length(b)+1e-3;
   L+=ch*(exp(-x*3.4)*.8+exp(-x*10.)*.5)+cm*(exp(-y*3.)*.9+exp(-y*10.)*.5);push+=a/(x+.05)*exp(-x*7.)*.17+b/(y+.05)*exp(-y*7.)*.17;
   push+=ed*(exp(-x*3.6)*(.03+.05*smoothstep(.02,-.12,dot(a,vec2(h.y,-h.x))))+exp(-y*3.)*(.03+.10*smoothstep(.02,-.12,dot(b,vec2(m.y,-m.x)))));}   // more of them behind each hand
  else{float g=figs(P),e=.07;L+=ch*g*1.25;push-=vec2(figs(P+vec2(e,0))-g,figs(P+vec2(0,e))-g)*.55;push+=ed*g*.05;}
  if(run>0.){float an=atan(P.x,P.y),bk=mod(sa-an,6.2831853),rr=length(P)-.92;vec2 a=P-vec2(sin(sa),cos(sa))*.92;float x=length(a)+1e-3;   // the comet, and its wake
   float wk=smoothstep(0.,.3,bk)*exp(-bk*2.4)*exp(-rr*rr*26.);L+=mix(csec.rgb,vec3(1.),.35*csec.a)*(exp(-x*5.)*.6+wk*.32)*run;push+=(ed*wk*.10+a*exp(-x*x*40.)*.9)*run;}
if(boom.w>0.){float x=length(p-boom.xy);L+=vec3(1.,.66,.40)*exp(-x*2.6)*boom.w*1.2*exp(-boom.z*.8);}
  if(rip.w>0.){vec2 a=P-rip.xy;float x=length(a)+1e-3,k=(x+.55*(fbm(P*1.5+vec2(t*.05,seed))-.5)-rip.z)/.5,f=exp(-k*k)*rip.w*smoothstep(0.,.3,x);push+=ed*f*.035;L+=ch*f*.26;}   // uneven, so it's a swell and never a ring
 }
 vec2 s=(q+push*lit)*.62+look*.10+vec2(seed*7.13,seed*3.71)+.12*vec2(sin(t*.021),sin(t*.017));float e=.14*sin(t*.013);
 vec2 w=vec2(fbm(s+e),fbm(s+vec2(5.2,1.3)));float f=fbm(s+1.7*w),d=smoothstep(.36,.82,f),dust=smoothstep(.45,.75,fbm(s*2.3+w*2.+9.));
 vec3 gas=mix(g1,g2,smoothstep(.35,.65,w.y));
 vec3 c=cb+gas*(d*d*1.25+d*.16)*(1.-.75*dust)+gas*.9*pow(max(d-.45,0.),2.)*3.;
 c-=cb;c=cb+c/(1.+.9*max(c.r,max(c.g,c.b)))*mix(.38,1.,smoothstep(.25,1.15,length(p)));
 if(lit>0.){float wisp=1.-abs(2.*n(s*5.+w*4.)-1.);c+=L*lit*(.06+.30*smoothstep(.15,.55,f)+.70*d+.34*wisp*wisp*smoothstep(.12,.55,f))*(1.-.65*dust);
  float top=max(c.r,max(c.g,c.b));if(top>.7)c*=(.7+.3*(1.-exp(-(top-.7)*1.6)))/top;}   // bright gas keeps its colour
 vec3 c0=c;vec2 W=q+look*.16;float k=mod(place,5.);vec3 A=mix(g1,vec3(1.),.35),B=g1*.35;
 if(k<.5)world(W,asp*vec2(-.62,-.86),.74,A,B,vec2(.8,.55),c,0.);
 else if(k<1.5){vec2 u=W-asp*vec2(.52,.74),v=W-asp*vec2(.18,.86);float a=length(u),b=length(v);
  c+=vec3(1.,.86,.62)*(smoothstep(.135,.12,a)*1.+.10/(a*a*18.+.12))+vec3(1.,.55,.34)*(smoothstep(.085,.072,b)*.9+.045/(b*b*22.+.1));}
 else if(k<2.5){vec2 C=asp*vec2(.60,.78),u=W-C;u=mat2(.94,-.34,.34,.94)*u;vec2 e=vec2(u.x,u.y*3.6);float a=length(e)/.46;
  float ring=smoothstep(1.35,1.42,a)*smoothstep(2.25,2.15,a)*(.35+.65*n(vec2(a*26.,seed)))*(1.-.8*smoothstep(.03,.0,abs(a-1.86)));
  vec3 rc=mix(A,vec3(.95,.9,.85),.4)*ring*.75;if(u.y>0.)c=mix(c,rc,ring*.8);world(W,C,.46,A,mix(g2,vec3(.8,.7,.6),.3),vec2(-.8,.35),c,1.);if(u.y<=0.)c=mix(c,rc,ring*.8);}
 else if(k<3.5){world(W,vec2(asp.x*.1,-asp.y-1.55),2.1,A,B,vec2(.25,1.),c,0.);world(W,asp*vec2(-.55,.72),.15,vec3(.85),vec3(.4),vec2(.8,-.3),c,0.);}
 else c+=gas*pow(d,3.)*1.1;
 if(boom.w>0.){vec2 a=p-boom.xy;float bt=boom.z,x=length(a),Rb=bs*(1.-exp(-bt*1.1))+.05*bs*bt+.01;vec2 u=a/Rb;                      // the explosion: a white flash, then a torn cloud of fire
  float nn=fbm(u*1.7+vec2(seed*3.,bt*.10)+.8*vec2(n(u*2.2+seed),n(u*2.2+9.)))-.5,dd=x/Rb+nn*1.5,hol=smoothstep(.6,5.,bt);          // that opens, thins and cools
  float fire=smoothstep(1.05,.30,dd)*mix(1.,smoothstep(.05,.75,dd),hol)*(.55+1.1*smoothstep(-.12,.25,nn)),heat=exp(-bt*.44);
  vec3 hotc=mix(mix(g2,vec3(.75,.16,.06),.6),vec3(1.,.52,.16),clamp(fire*heat*2.2,0.,1.));hotc=mix(hotc,vec3(1.,.93,.78),clamp(fire*heat*2.4-.9,0.,1.));
  c+=hotc*fire*(.25+1.5*heat)*boom.w;
  vec2 sq=vec2(a.x*.94+a.y*.34,(a.y*.94-a.x*.34)*2.6);float w=length(sq)-2.2*bs*bt;c+=mix(vec3(1.,.8,.6),g1,.35)*exp(-w*w*900.)*.55*exp(-bt*1.5)*smoothstep(.35,.62,n(sq*5.+seed))*boom.w*smoothstep(.1,.3,bt);   // a broken wave of light, tilted away
  float fl=exp(-max(bt-.10,0.)*3.4)*smoothstep(0.,.08,bt);c+=(vec3(1.,.95,.86)*exp(-x*x*420.)*2.2+vec3(1.,.74,.48)*exp(-x*11.)*.4)*fl*boom.w;}
 if(suck>0.)c=dark(c,c0,p,R);
 if(tun>0.){vec2 u=p-vp;float a=length(u)+1e-3,lr=log(a),an=atan(u.y,u.x+1e-5)/6.2831853+.5+.05*lr+.025*T;
  float s1=pn(vec2(an*14.,lr*1.1-T*3.2),14.),s2=pn(vec2(an*46.,lr*.8-T*5.),46.),s3=pn(vec2(an*130.,lr*.35-T*6.5),130.);
  float v=s1*.5+s2*.32+s3*.18;vec3 h=mix(vec3(.01,.05,.20),vec3(.10,.38,.95),smoothstep(.3,.62,v));h=mix(h,vec3(.72,.9,1.),smoothstep(.60,.80,v)*.8);
  h*=.55+.45*smoothstep(0.,.9,a);h+=vec3(.55,.78,1.)*exp(-a*5.5)*.8;c=mix(c,h,tun);}
 gl_FragColor=vec4(pow(max(c,0.),vec3(.92)),1.-mask*(1.-tun));}`;
// the stars: each a point, or a line from where it is to where it was
const STARV=`precision highp float;attribute vec4 a;attribute vec3 e;uniform vec2 vp,asp,look,px;uniform sampler2D sky;uniform vec3 dead;uniform float trav,str,rot,trail,suck,zoom,amp,T,wide;
varying vec4 v;varying vec3 col;varying float br;
vec2 at(float z,float an){float M=max(asp.x,asp.y);vec2 q=a.xy*M*1.12/(.06+z)*.98;q+=look*.42/(.2+z);float R=length(q);
 if(suck>0.){float k=suck/(R+.02);an-=k*k*.9;q*=max(0.,1.-.42*k*k);}
 return vp+mat2(cos(an),-sin(an),sin(an),cos(an))*q;}
void main(){float z=fract(a.z-trav);vec2 h=at(z,-rot),t=at(z+str,-rot+trail);
 vec2 H=h/px,L=t/px;float len=length(L-H);vec2 d=len>.01?(L-H)/len:vec2(1,0),s=vec2(-d.y,d.x);
 float big=pow(a.w,9.),w=(.75+1.9*big+.5*(1.-z))*wide;float W=w*2.6;vec2 P=H+d*(e.x*len+(e.x*2.-1.)*W)+s*e.y*W;
 v=vec4(e.x*len+(e.x*2.-1.)*W,e.y*W,len,w);
 col=mix(mix(vec3(.72,.83,1.),vec3(1.,.86,.72),fract(a.w*57.)),vec3(1.),.35);
 br=(.28+.5*a.w*a.w+.9*big)*smoothstep(0.,.05,z)*smoothstep(1.,.86,z)*amp*(.86+.14*sin(T*(1.+3.*fract(a.w*91.))+a.w*400.))/(1.+len/wide*.0035);
 if(suck>0.)br*=smoothstep(suck*.5,suck*.56,length(h));
 br*=texture2D(sky,h/asp*.5+.5).a*step(1e-5,distance(a.xyz,dead));   // dead: the star that has exploded
 gl_Position=vec4(P*px/asp,0.,1.);}`;
const STARF=`precision highp float;varying vec4 v;varying vec3 col;varying float br;void main(){float d=length(vec2(v.x-clamp(v.x,0.,v.z),v.y))/v.w;gl_FragColor=vec4(col*br*(exp(-d*d*1.6)+.10*exp(-d*1.1)),0.);}`;
// the clock: blades of light, drawn over everything. Its alpha darkens what's behind a little, so the time is always clear
const CLK=`precision highp float;uniform vec2 r;uniform float ha,ma,sa,T,dg,dim,fw,marks,run,flare,vis,dots;uniform vec2 mv;uniform vec3 ch,cm;uniform vec4 csec;uniform sampler2D tx;uniform sampler2D ty;uniform vec4 tb,cut,mv2;uniform float two,k,k2,rd;${NOISE}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.));}
void add(inout vec3 c,inout float al,float d,float w,vec3 k,float g){float e=1.5/(min(r.x,r.y)*.5);
 float x=max(d-w*.55,0.);float core=smoothstep(w*.55+e,w*.55-e,d),in2=smoothstep(w+e*1.5,w*.6,d);
 vec3 sat=k;c+=(sat*(exp(-x*52.)*.85+exp(-x*15.)*.34+exp(-x*4.5)*.10)*g);c=mix(c,mix(sat,vec3(1.),.45),in2);c=mix(c,vec3(1.),core);al=max(al,max(in2,exp(-x*9.)*.55));}
void hilt(inout vec3 c,inout float al,vec2 p,vec2 u,float a,float b){vec2 v=vec2(u.y,-u.x);float x=dot(p,v),y=dot(p,u),w=.021*(.35+.65*fw),e=2./min(r.x,r.y);
 vec2 q=abs(vec2(x,y-(a+b)*.5))-vec2(w,(b-a)*.5)+.006;float d=length(max(q,0.))-.006,m=smoothstep(e,-e,d);
 float sh=.30+.62*pow(max(0.,1.-abs(x/w+.35)),1.6);float f=(y-a)/(b-a);sh*=1.-.55*step(.5,fract(f*7.))*step(.12,f)*step(f,.62);sh*=1.-.5*step(.70,f)*step(f,.75);
 c=mix(c,vec3(.80,.85,.92)*sh,m);al=max(al,m);}
const float PX=.0115;                                           // a pixel's size
vec2 cell(vec2 q){vec2 i=floor(q);return vec2(clamp(h1(i)*.72+n(i*.11)*.28,.005,.965),0.);}   // when its turn comes: by chance, a patch a little before its neighbours
float spark(float d){return smoothstep(0.,.01,d)*smoothstep(.10,.01,d);}
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y)*2.-mv;vec3 c=vec3(0.);float al=0.,fl=1.+flare+.035*sin(T*37.)+.03*sin(T*23.+1.);
 float R=length(p),an=atan(p.x,p.y);
 if(dg<.5){vec2 h=vec2(sin(ha),cos(ha)),m=vec2(sin(ma),cos(ma));al=exp(-max(R-.6,0.)*4.)*.22;
  float k=6.2831853/12.,i=floor(an/k+.5),b=i*k;vec2 dv=vec2(sin(b),cos(b));float q=mod(i,3.)<.5||mod(i,3.)>2.5?1.:0.;
  float dm=seg(p,dv*(q>.5?.80:.835),dv*.845);vec3 ink=mix(cm,vec3(1.),.72)*marks;float e=2./min(r.x,r.y);
  c+=ink*(smoothstep(.0085+e,.0085-e,dm)+exp(-dm*46.)*.28);al=max(al,smoothstep(.0085+e,.0085-e,dm)*.9*marks);
  add(c,al,seg(p,h*.10,h*.50),.030*fw,ch,fl);{vec3 c1=c;float a1=al,dm2=seg(p,m*.10,m*.76);add(c,al,dm2,.024*fw,cm,fl);
   if(rd>0.&&rd<1.){vec2 q=vec2(dot(p,vec2(m.y,-m.x)),dot(p,m)),e2=(floor(q/PX)+.5)*PX;float F=rd*1.5-.02,y=clamp((q.y-.1)/.66,0.,1.);   // the minute hand is redrawn along its length:
    float o=clamp((e2.y-.1)/.66,0.,1.)*.82+h1(floor(q/PX)+7.)*.30,g=1.-smoothstep(0.,.02,F-o)*smoothstep(.22,.20,F-o),gs=1.-.75*smoothstep(-.12,.10,F-y*.82-.15)*smoothstep(.28,.06,F-y*.82-.15);
    float l=mix(gs,g,smoothstep(.030*fw+.006,.026*fw,dm2));c=mix(c1,c,l);al=mix(a1,al,l);c+=cm*spark(F-o-.20)*step(dm2,.024*fw)*.6;}}   // each pixel goes out, and is lit again soon after
  hilt(c,al,p,h,-.115,.10);hilt(c,al,p,m,-.115,.10);
  float dc=R;c=mix(c,vec3(.12,.14,.18),smoothstep(.036+e,.036-e,dc));c=mix(c,vec3(.85,.9,.97),smoothstep(e*1.5,0.,abs(dc-.034)));al=max(al,smoothstep(.036+e,.036-e,dc));}
 else{vec2 u=(p-tb.xy)/tb.zw*.5+.5;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec3 s;float r2=0.,f1=1.,f2=0.,hot=0.;
   if(k>.999&&k2<.001)s=texture2D(tx,u).rgb;
   else{float lo=step(.5,two)*step(u.y,.5);vec2 a=u-vec2(mix(mv2.x,mv2.y,lo),0.),b=u-vec2(mix(mv2.z,mv2.w,lo),0.);   // the turn of the minute, redrawn pixel by pixel.
    float on=smoothstep(-.004,.004,a.x-mix(cut.x,cut.y,lo));vec2 z=tb.zw*2./PX;                                       // k: how many are lit of the figures now, and k2: of the others
    vec2 A=cell(a*z),B=cell(b*z+31.);vec3 sa1=texture2D(tx,a).rgb,sb1=texture2D(ty,b).rgb;
    f1=mix(1.,smoothstep(0.,.03,k-A.x),on);f2=on*smoothstep(0.,.03,k2-B.x);r2=sb1.r;
    hot=on*(sa1.r*spark(k-A.x)*step(k,.999)+sb1.r*spark(k2-B.x));s=vec3(sa1.r,mix(sa1.gb,sa1.gb*k+sb1.gb*k2,smoothstep(-.07,.05,a.x-mix(cut.x,cut.y,lo))*mix(1.,smoothstep(.5,.40,u.y),lo)));}
   c+=ch*(s.b*.75+s.g*.8)*fl;
   c=mix(c,mix(mix(c,mix(ch,vec3(1.),.45),smoothstep(.02,.4,s.r)),vec3(1.),smoothstep(.55,.95,s.r)),f1);c=mix(c,vec3(1.),smoothstep(.1,.9,r2)*f2);c+=ch*hot*.5;
   al=max(al,max(max(smoothstep(.02,.4,s.r)*f1,smoothstep(.02,.4,r2)*f2),min(1.,s.b*1.1)*.5));}}
 float back=mod(sa-an,6.2831853),rr=dg>.5?.90:.93;vec2 sp=vec2(sin(sa),cos(sa))*rr;   // the seconds: a comet running round
 float tl=exp(-back*3.4)*exp(-pow(abs(R-rr)/(.0045+.004*exp(-back*6.)),2.));vec3 sc=mix(csec.rgb,vec3(1.),.6*csec.a)*run;c+=sc*tl*.75;float ds=length(p-sp);c+=vec3(run)*smoothstep(.017,.010,ds)+sc*exp(-ds*38.)*.7;
 if(dots>.5){float k=.10471976,i=mod(floor(an/k+.5)+60.,60.),s=sa/k,x=s-i,g=x>=0.?exp(-x*3.5)*smoothstep(0.,.1,x):0.,was=x<0.?1.-smoothstep(0.,.7,s-i*.018):0.,v=max(x>=0.?smoothstep(0.,.18,x):0.,was);   // sixty small stars, one for each second (secDot in index.html), and each brightens in turn
  v=.2+.8*v;g*=step(.8,dots);   // no flash with reduce motion
  float w=mod(i,15.)<.5?.0125:mod(i,5.)<.5?.0100:.0068,d=length(p-vec2(sin(i*k),cos(i*k))*rr),e=1.5/min(r.x,r.y)*2.;w*=.7+.3*v+.5*g;
  vec3 ik=mix(csec.rgb,vec3(1.),.72*csec.a);float m=smoothstep(w+e,w-e*.5,d);c+=ik*(m+exp(-max(d-w,0.)*58.)*(.32+.7*g))*v;al=max(al,m*.9*v);}
 gl_FragColor=vec4(c,clamp(al*dim,0.,1.))*vis;}`;
// one glowing line (a shooting star, or part of a ship): from A to B, w wide, fading to its tail by f
const LINV=`precision highp float;attribute vec3 e;uniform vec2 A,B,px,asp;uniform float w;varying vec4 v;void main(){vec2 a=A/px,b=B/px;float len=length(b-a);vec2 d=len>.01?(b-a)/len:vec2(1,0),s=vec2(-d.y,d.x);float W=w*3.;
 vec2 P=a+d*(e.x*len+(e.x*2.-1.)*W)+s*e.y*W;v=vec4(e.x*len+(e.x*2.-1.)*W,e.y*W,len,w);gl_Position=vec4(P*px/asp,0.,1.);}`;
const LINF=`precision highp float;varying vec4 v;uniform vec3 k;uniform float f;void main(){float x=clamp(v.x,0.,v.z),d=length(vec2(v.x-x,v.y))/v.w;gl_FragColor=vec4(k*(exp(-d*d*1.8)+.12*exp(-d*1.2))*mix(1.,1.-x/max(v.z,1e-3),f),0.);}`;
// New Year's own stars, all in one go: each a glowing point or line, a: from and to, k: its colour and width
const NYV=`precision highp float;attribute vec4 a;attribute vec2 e;attribute vec4 k;uniform vec2 px,asp;varying vec4 v;varying vec3 col;void main(){vec2 A=a.xy/px,B=a.zw/px;float len=length(B-A);vec2 d=len>.01?(B-A)/len:vec2(1,0),s=vec2(-d.y,d.x);float W=k.w*3.;
 vec2 P=A+d*(e.x*len+(e.x*2.-1.)*W)+s*e.y*W;v=vec4(e.x*len+(e.x*2.-1.)*W,e.y*W,len,k.w);col=k.rgb;gl_Position=vec4(P*px/asp,0.,1.);}`;
const NYF=`precision highp float;varying vec4 v;varying vec3 col;void main(){float x=clamp(v.x,0.,v.z),d=length(vec2(v.x-x,v.y))/v.w;gl_FragColor=vec4(col*(exp(-d*d*1.8)+.12*exp(-d*1.2))*(1.-step(1.,v.z)*x/max(v.z,1.)),0.);}`;
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}',COPY='precision mediump float;uniform vec2 r;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,gl_FragCoord.xy/r);}';
function prog(v,f){const P=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([k,s])=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);
  if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(o));gl.attachShader(P,o);});
 gl.bindAttribLocation(P,0,v===VS?'p':v===LINV?'none':'a');gl.bindAttribLocation(P,1,'e');gl.linkProgram(P);const u={};for(let i=0,n=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS)||0;i<n;i++){const k=gl.getActiveUniform(P,i).name;u[k]=gl.getUniformLocation(P,k);}return{P,u};}
const sky=prog(VS,SKY),star=prog(STARV,STARF),clk=prog(VS,CLK),copy=prog(VS,COPY),lin=prog(LINV,LINF),nys=prog(NYV,NYF);
const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
let N=2600;const SD=new Float32Array(N*4),sb=gl.createBuffer(),eLoc=gl.getAttribLocation(star.P,'e');
{const sd=new Float32Array(N*42);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<N;i++){const a=[rnd()*2-1,rnd()*2-1,rnd(),rnd()];SD.set(a,i*4);[[0,-1],[1,-1],[0,1],[0,1],[1,-1],[1,1]].forEach((e,j)=>sd.set([...a,...e,0],(i*6+j)*7));}
 gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,sd,gl.STATIC_DRAW);}
const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t;};
const st=tex(),tt=tex(),gt=tex(),ot=tex(),fb=gl.createFramebuffer();
let W=1,H=1,D=1,sw=1,sh=1,asp=[1,1],q=.5,seen='';
function skySize(){sw=Math.max(1,Math.ceil(W*D*q));sh=Math.max(1,Math.ceil(H*D*q));gl.bindTexture(gl.TEXTURE_2D,st);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sw,sh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,st,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);seen='';}
// the figures: red is the figures themselves, green a close glow and blue a wide one
const tc=document.createElement('canvas');let shown='';
const G=64,ker=[];for(let i=-20;i<=20;i++)ker.push(.72*Math.exp(-i*i/18)/7.5+.28*Math.exp(-i*i/110)/18.6);
// L is the time now and O the one across the nearest turn of the minute: each gets a texture, for the one to melt into the other
let cut=[2,2,2,2],far=[0,0],mid=[0,0];
function figures(L,wt,O){O=O&&O.length===L.length?O:L;const k=[L,O,wt,document.fonts.status].join();if(k===shown)return;shown=k;const now=paint(L,wt,tt),glow=new Uint8Array(G*G*4);
 cut=[2,2,2,2];far=[0,0];let sx=0,sy=0,sn=0;const was=O.join()===L.join()?null:paint(O,wt,ot);
 if(was)L.forEach((l,i)=>{const b=O[i];if(b===l)return;let j=0;while(j<l.length&&b.length===l.length&&b[j]===l[j])j++;                 // everything from the first that differs
  const a=now.at(i,j),z=was.at(i,j);cut[i]=a-.004;cut[i+2]=z-.004;far[i]=j?z-a:0;sx+=(a+now.at(i,l.length)-1)*1.14;sy+=now.y(i);sn++;});mid=sn?[sx/sn,sy/sn]:[0,0];
 soft(now,cut[0],cut[1],glow,0);if(was){soft(was,cut[2],cut[3],glow,2);}
 gl.bindTexture(gl.TEXTURE_2D,gt);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,G,G,0,gl.RGBA,gl.UNSIGNED_BYTE,glow);}
function paint(L,wt,to){const two=L.length>1,w=tc.width=1024,h=tc.height=two?1024:512,x=tc.getContext('2d');
 x.fillStyle='#000';x.fillRect(0,0,w,h);x.globalCompositeOperation='lighter';x.textAlign='center';x.textBaseline='alphabetic';
 let f=two?430:330;const font=()=>x.font=`${wt} ${f}px "Space Grotesk",-apple-system,system-ui,sans-serif`;font();const m=Math.max(...L.map(l=>x.measureText(l).width));if(m>720)f*=720/m;font();
 const y=two?[h/2-f*.06,h/2+f*.77]:[h/2+f*.355],put=dx=>L.forEach((l,i)=>x.fillText(l,w/2+dx,y[i])),wd=L.map(l=>[...l,''].map((_,j)=>(w/2-x.measureText(l).width/2+x.measureText(l.slice(0,j)).width)/w));
 x.fillStyle='#f00';put(0);x.fillStyle='#000';x.shadowOffsetX=4000;for(const[col,b,n]of[['#0f0',26,1],['#00f',95,2]]){x.shadowColor=col;x.shadowBlur=b;for(let i=0;i<n;i++)put(-4000);}
 gl.bindTexture(gl.TEXTURE_2D,to);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,tc);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,0);
 const g=document.createElement('canvas');g.width=g.height=G;const q=g.getContext('2d'),gw=G*2.28/3.6,gh=gw*h/w;q.fillStyle='#000';q.fillRect(0,0,G,G);q.drawImage(tc,(G-gw)/2,(G-gh)/2,gw,gh);
 return{at:(i,j)=>wd[i][j],y:i=>(.5-(y[i]-f*.35)/h)*2*(two?1.14:.57),im:q.getImageData(0,0,G,G).data,gw,two};}
// the figures' glow on the sky, small and very soft: those that stay go to red, and those that change to green, or blue for the others
function soft(F,c0,c1,out,ch0){for(const ch of ch0?[2]:[0,1]){let A=new Float32Array(G*G),B=new Float32Array(G*G);
 for(let Y=0;Y<G;Y++)for(let X=0;X<G;X++){const u=(X+.5-(G-F.gw)/2)/F.gw;A[Y*G+X]=(u>(F.two&&Y>=G/2?c1:c0))===!!ch?F.im[(Y*G+X)*4]/255:0;}
 for(let p=0;p<2;p++){B.fill(0);for(let Y=0;Y<G;Y++)for(let X=0;X<G;X++){let t=0;for(let i=-20;i<=20;i++){const a=p?X:X+i,b=p?Y+i:Y;if(a>=0&&b>=0&&a<G&&b<G)t+=A[b*G+a]*ker[i+20];}B[Y*G+X]=t;}[A,B]=[B,A];}
 for(let Y=0;Y<G;Y++)for(let X=0;X<G;X++)out[((G-1-Y)*G+X)*4+ch]=Math.min(255,A[Y*G+X]*520);}}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const SKIES=[0,1,2,3,14,15,21,27,33,39,20,6,7,18,34,45,31,12,38,9,30,41,22,43,44];   // the best of fifty, each unlike the one before (% 5 is its world)
const SPIN=.35,JUMP=5;                                // the hour's fastest turn (radians a second), and the jump's length (seconds)
// small things between taps. Each knows how long it lasts; an explosion is the rare one, about four times an hour
const SWELL=1.3,LAST={star:1.5,ships:17,boom:12},hash=i=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x);};
let dead=[9,9,9],last=-1,hap=null,due=-1,k1=1,k2=0,rd=0,rp=[0,0,0,0];
function begin(kind,sd){hap={kind,t:0,sd,who:kind==='boom'?last=choose(sd):-1};api.at=performance.now();}
function band(u,v){const tall=asp[1]>=asp[0],L=tall?asp[1]:asp[0],lo=Math.min(1.02,L*.8);return tall?[u,lo+(L-lo)*v]:[lo+(L-lo)*v,u];}   // a place clear of the clock: above it, or beside it
let ev=null,jumps=0,trav=0,T=0,lk=[0,0],aim=[0,0],o={},n=0,tick=0;
const api={canvas:c,at:-1e9,lost:false,
 get jumping(){return ev?ev.t:-1;},get sky(){return n;},get now(){return o;},get ny(){return{n:nf,on:nb,off:nf?NS.reduce((m,v,i)=>i%4<2?m+Math.abs(v-lay(nf).spots[(i>>2)*2+i%4]*lay(nf).h)/M:m,0):-1};},get happening(){return hap?hap.kind:'';},get boomAt(){return last>=0?where(last).slice(0,2):null;},event(kind){if(!ev&&!o.midnight)begin(kind,Math.random());},
 resize(w,h,d){W=w;H=h;D=d;c.width=W*D;c.height=H*D;const m=Math.min(W,H);asp=[W/m,H/m];skySize();},
 ease(){if(q>.3)q*=.75;else if(N>1300)N=1300;else return false;skySize();return true;},   // a device that can't keep up: a softer sky, then fewer stars
 look(dx,dy){const m=Math.min(W,H)/2,k=v=>Math.max(-1.2,Math.min(1.2,v));aim=[k(aim[0]+dx/m),k(aim[1]-dy/m)];api.at=performance.now();},
 jump(x,y){if(ev||o.midnight)return false;const m=Math.min(W,H)/2;ev={t:0,vp:[(x-W/2)/m,(H/2-y)/m]};api.at=performance.now();return true;},
 // s: ha, ma, sa (the hands' angles), pu (the minute's surge), hsp and spw (seconds from the hour, and whether it turns),
 // mx (seconds from midnight), day (which sky), tilt; and for draw: lines, weight, fine, marks, run
 step(dt,s){T+=dt;const still=calm();
  const Y=s.ny;o={vis:1,str:.0004,sp:still?.0015:.0042,tun:0,zoom:1,vp:[0,0],rot:0,trail:0,suck:0,amp:1,wide:1,fade:1,dim:1,midnight:!!Y||s.mx>=-60&&s.mx<60};
  if(ev){ev.t+=dt;api.at=performance.now();const t=ev.t;
   if(still){o.fade=1-ss(0,.7,t)+ss(.8,1.5,t);if(t>=.75&&!ev.there){ev.there=true;jumps++;}if(t>=1.5)ev=null;}   // reduce motion: a fade to the next sky
   else{const pull=Math.pow(Math.min(1,t/1.25),3),on=t<3.75?pull:1-Math.min(1,Math.pow((t-3.75)/.8,.45));      // the stars stretch, the tunnel, and out
    if(t>=2.4&&!ev.there){ev.there=true;jumps++;}
    o.vp=ev.vp.map(v=>v*Math.min(1,t/.35)*(1-ss(3.9,5,t)));o.str+=.85*on;o.sp=.0042+(t<1.25?.25*pull:t<3.75?.9:.9*Math.pow(1-ss(3.75,4.75,t),3));
    o.wide=1+.4*on;o.tun=ss(1.05,1.45,t)*(1-ss(3.7,3.95,t));o.amp=1+.6*on-1.32*o.tun;o.dim=1+.9*on;o.zoom=t<2.4?1-.55*pull:1+1.1*Math.pow(1-ss(3.6,5,t),2);
    if(t>=JUMP)ev=null;}}
  if(s.spw>0){const h=Math.max(-60,Math.min(60,s.hsp)),v=SPIN*s.spw*Math.sin(Math.PI*h/60);                    // the hour: the stars wheel one way through the
   o.rot=-SPIN*s.spw*60/Math.PI*(1+Math.cos(Math.PI*h/60));o.trail=v*.75;o.amp+=.3*Math.abs(v)/SPIN;}          // minute before it, and back through the one after
  if(Y)nyStep(Y,dt,still,s);else if(o.midnight){const x=s.mx,k=still?.15:1,g=x<0?Math.pow(ss(-60,-1,x),1.6):1,t=x+3;                          // midnight: a dark world grows at the centre, draws the
   o.suck=.95*g*(1-(x<4?0:ss(7,8.1,t)));o.trail+=.05*g*(1-ss(7,8.1,t));                                        // stars in, holds for four seconds, then lets them all go
   if(x>=4){const b=Math.exp(-Math.max(0,t-8)*1.1)*ss(7.4,8,t);o.str+=.5*b*k*ss(7.7,8.3,t);o.sp+=.6*b*k;o.zoom=1+.8*k*Math.pow(1-ss(7,10,t),2);}}
  // the minute's turn: for about two seconds before the old figures' pixels go out, and for three after the new ones' are lit; and the light swells a little
  const u=s.s,x=u<30?u:u-60,gone=1-Math.min(1,Math.max(0,(x+2.2)/3.2)),come=Math.min(1,Math.max(0,(x+1.3)/4));k1=1;k2=0;rd=0;rp=[0,0,0,0];
  if(!still&&!(Y&&o.vis<1)){if(s.lines){k1=x<0?gone:come;k2=x<0?come:gone;}else rd=Math.min(1,Math.max(0,(x+1)/4));}
  if(!still&&u<9&&!ev&&!o.midnight){const c=s.lines?mid:[Math.sin(s.ma)*.4,Math.cos(s.ma)*.4];rp=[c[0],c[1],.05+.17*u,ss(0,2.2,u)*(1-ss(3.5,9,u))];}
  const turning=!still&&(u<9||u>57.7);
  // small events: about one every two minutes, at a time the clock itself decides, unlike the day before; none in the big moments, or with reduce motion
  const slot=Math.floor(s.min/2)+(s.day%97)*720,at=12+hash(slot)*78,now2=(s.min%2)*60+u;
  if(!still&&!ev&&!hap&&!o.midnight&&!s.spw&&due!==slot&&now2>=at&&now2<at+2){due=slot;const k=hash(slot+.5);begin(k<.55?'star':k<.86?'ships':'boom',hash(slot+.25));}
  if(hap){hap.t+=dt;if(hap.who>=0&&hap.t>SWELL)dead=[...SD.subarray(hap.who*4,hap.who*4+3)];if(ev||o.midnight||hap.t>LAST[hap.kind])hap=null;else api.at=performance.now();}
  n=s.day+jumps;trav=(trav+o.sp*dt)%1;
  const to=[aim[0]+s.tilt[0]*.45,aim[1]+s.tilt[1]*.45],was=lk;lk=lk.map((v,i)=>v+(to[i]-v)*Math.min(1,dt*5));if(performance.now()-api.at>400)aim=aim.map(v=>v*Math.exp(-dt*.7));
  o.busy=!!Y||!!ev||turning||hap&&hap.kind==='boom'||o.suck>0||o.rot!==0||Math.hypot(lk[0]-was[0],lk[1]-was[1])>.002;},
 draw(p,s){const F=(u,m)=>{for(const k in m)gl.uniform1f(u[k],m[k]);},px=2/(Math.min(W,H)*D),f=v=>v.map(x=>x*o.fade);
  gl.disable(gl.BLEND);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.disableVertexAttribArray(eLoc);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  if(s.lines)figures(s.lines,s.weight,s.other);
  let u=sky.u;const key=[p.b,p.g1,p.g2,n].join();
  if(o.busy||o.fade<1||key!==seen||++tick%4===0){seen=o.busy||o.fade<1?'':key;                                 // the gas drifts slowly: while calm, every fourth picture is plenty
   gl.useProgram(sky.P);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,sw,sh);gl.uniform2f(u.r,sw,sh);gl.uniform2fv(u.vp,o.vp);gl.uniform2fv(u.look,lk);gl.uniform2fv(u.asp,asp);
   const k=SKIES[n%SKIES.length];
   F(u,{t:T,T:T%1000,seed:1.7+(k*3.37)%50,place:k%5,zoom:o.zoom,tun:o.tun,rot:o.rot,suck:o.suck,
    ha:s.ha,ma:s.ma,sa:s.sa,dg:s.lines?1:0,lit:o.vis*o.fade*(1-o.tun)*(1-.8*Math.min(1,o.suck))*(1+.25*s.pu),run:s.run?1:0,ig:k1,og:k2,nr:s.ny?.85:0});gl.uniform3fv(u.ch,p.h);gl.uniform3fv(u.cm,p.m);gl.uniform4f(u.csec,...p.s,p.own?.3:1);gl.uniform2f(u.mv,s.tilt[0]*.035,s.tilt[1]*.035);gl.uniform4fv(u.rip,rp);{const b=hap&&hap.kind==='boom'&&hap.t>SWELL?where(hap.who):null,t=b?hap.t-SWELL:0;gl.uniform4f(u.boom,b?b[0]:0,b?b[1]:0,t,b?1-ss(6.5,10.6,t):0);gl.uniform1f(u.bs,b?.13+.10*hash(hap.sd):1);if(s.ny&&o.boom){gl.uniform4f(u.boom,0,0,o.boom[0],o.boom[1]);gl.uniform1f(u.bs,.52);}}
   gl.bindTexture(gl.TEXTURE_2D,gt);gl.uniform3fv(u.cb,f(p.b));gl.uniform3fv(u.g1,f(p.g1));gl.uniform3fv(u.g2,f(p.g2));gl.drawArrays(gl.TRIANGLES,0,3);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,c.width,c.height);gl.useProgram(copy.P);gl.uniform2f(copy.u.r,c.width,c.height);gl.bindTexture(gl.TEXTURE_2D,st);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);u=star.u;gl.useProgram(star.P);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(eLoc);gl.vertexAttribPointer(eLoc,3,gl.FLOAT,false,28,16);
  gl.uniform2fv(u.vp,o.vp);gl.uniform2fv(u.asp,asp);gl.uniform2fv(u.look,lk);gl.uniform2f(u.px,px,px);gl.uniform3fv(u.dead,dead);
  F(u,{trav,str:o.str,rot:o.rot,trail:o.trail,suck:o.suck,amp:o.amp*o.fade,T:T%1000,wide:o.wide*D*.62});gl.drawArrays(gl.TRIANGLES,0,N*6);
  if(hap)small(p,D);if(s.ny)nyDraw(p,s,s.ny);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);u=clk.u;gl.useProgram(clk.P);gl.disableVertexAttribArray(eLoc);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindTexture(gl.TEXTURE_2D,tt);
  gl.uniform2f(u.r,c.width,c.height);{const q=.5*(1-ss(0,2.5,Math.min(s.s,60-s.s)));gl.uniform4fv(u.cut,cut);gl.uniform4f(u.mv2,far[0]*q,far[1]*q,-far[0]*(1-q),-far[1]*(1-q));}gl.uniform1i(u.ty,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ot);gl.activeTexture(gl.TEXTURE0);gl.uniform4f(u.tb,0,0,1.14,s.lines&&s.lines.length>1?1.14:.57);gl.uniform2f(u.mv,s.tilt[0]*.035,s.tilt[1]*.035);
  F(u,{ha:s.ha,ma:s.ma,sa:s.sa,T:calm()?0:T%1000,dg:s.lines?1:0,dim:o.dim,k:k1,k2,rd,two:s.lines&&s.lines.length>1?1:0,fw:s.fine?.55:1,marks:+s.marks,run:s.run?o.vis:0,dots:s.dots?calm()?.6:1:0,flare:.4*s.pu,vis:o.vis});gl.uniform3fv(u.ch,p.h);gl.uniform3fv(u.cm,p.m);gl.uniform4f(u.csec,...p.s,p.own?.3:1);gl.drawArrays(gl.TRIANGLES,0,3);}};
// ---- New Year: the markings are stars that drift off; stars rush in and make each number on a growing dark world; at midnight it goes
// up as an exploding star, under a new sky; then the stars draw the year as a constellation, and every note of the tune sets off a starburst
const FIG=(()=>{const sm=(...P)=>{const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];for(let j=0;j<10;j++){const t=j/10,f=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);o.push([f(0),f(1)]);}}o.push(P[P.length-1]);return o;},
  el=(x,y,a,b,s=0)=>[...Array(41).keys()].map(i=>{const q=s+i/40*6.2832;return[x+a*Math.sin(q),y+b*Math.cos(q)];}),turn=L=>L.map(l=>l.map(([x,y])=>[-x,-y]));
 const six=[sm([.17,.5],[-.06,.28],[-.24,-.02],[-.28,-.2]),el(0,-.2,.28,.3,-1.57)];
 return[[el(0,0,.29,.5)],[[[-.17,.31],[.05,.5],[.05,-.5]]],[sm([-.27,.25],[-.2,.42],[0,.5],[.2,.42],[.27,.23],[.2,.04],[.02,-.16],[-.28,-.5]),[[-.28,-.5],[.3,-.5]]],
  [sm([-.25,.39],[-.07,.5],[.13,.47],[.23,.3],[.17,.12],[-.02,.04]),sm([-.02,.04],[.2,-.03],[.28,-.22],[.18,-.43],[-.03,-.5],[-.28,-.37])],[[[.12,-.5],[.12,.5],[-.3,-.2],[.32,-.2]]],
  [[[.24,.5],[-.19,.5],[-.24,.05]],sm([-.24,.05],[-.02,.14],[.2,.06],[.28,-.16],[.2,-.4],[-.03,-.5],[-.28,-.38])],six,[[[-.28,.5],[.29,.5],[-.06,-.5]]],[el(0,.26,.21,.24,3.14),el(0,-.24,.27,.26)],turn(six)];})();
const M=520,NS=new Float32Array(M*4),NR=[...Array(M*3).keys()].map(i=>hash(i*1.37+5)),perm=[...Array(M).keys()].sort((a,b)=>hash(a+.21)-hash(b+.21)),laid={};
function lay(txt){if(laid[txt])return laid[txt];const L=[];txt.split('/').forEach((l,r,R)=>{const w=[...l].map(c=>c==='1'?.52:.76),W=w.reduce((a,b)=>a+b,0);let x=-W/2;[...l].forEach((c,i)=>{const cx=x+w[i]/2,cy=R.length>1?(r?-.6:.6):0;x+=w[i];for(const q of FIG[+c])L.push(q.map(([a,b])=>[a+cx,b+cy]));});});
 const seg=[];let T=0;for(const l of L)for(let i=1;i<l.length;i++){const d=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);seg.push([l[i-1],l[i],T,d]);T+=d;}
 const at=u=>{let s=seg.find(s=>u<=s[2]+s[3])||seg[seg.length-1];const t=(u-s[2])/s[3];return[s[0][0]+(s[1][0]-s[0][0])*t,s[0][1]+(s[1][1]-s[0][1])*t];};
 const spots=new Float32Array(M*2);for(let i=0;i<M;i++){const q=at((perm[i]+.5)/M*T),a=NR[i]*6.283,r=.024*Math.sqrt(-2*Math.log(1-.98*NR[i+M]))*.6;spots[i*2]=q[0]+Math.cos(a)*r;spots[i*2+1]=q[1]+Math.sin(a)*r;}
 const nodes=[],links=[];for(const l of L){let run=0,prev=nodes.push(l[0])-1;const len=l.reduce((s,q,i)=>i?s+Math.hypot(q[0]-l[i-1][0],q[1]-l[i-1][1]):0,0),step=len/Math.max(1,Math.round(len/.27));   // the constellation: a brighter star every so often, joined up
  for(let i=1;i<l.length;i++){run+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);if(l.length<5||run>=step-1e-3||i===l.length-1&&run>step*.4){const k=nodes.push(l[i])-1;links.push([prev,k]);prev=k;run=0;}}}
 return laid[txt]={spots,nodes,links,h:txt.includes('/')?.62:txt.length>2?.57:txt.length>1?.66:.74};}
let nf='',nb=0,nx=-1e9,quads=[];const NB=gl.createBuffer(),ND=new Float32Array(2600*60),RING=.93;
const nyYear=Y=>Y.stacked?String(Y.year).replace(/^(..)/,'$1/'):String(Y.year);
function nyStep(Y,dt,still,s){const x=Y.x,S=NY_SONG,last=S.notes[55].x,kick=still?.12:1;if(x<nx-.5||x>nx+3){nf='';nb=0;}const born=nx<0&&x>=0&&x-nx<3;nx=x;
 o.vis=x<0?1-ss(-13.5,-10.9,x):ss(S.end+.6,S.end+3.4,x);
 const g=x<0?Math.pow(ss(-60,-.5,x),1.5):0;o.suck=x<0?.22*g+.86*Math.pow(ss(-46,-9.8,x),1.4):1.08*(1-ss(0,.22,x));o.trail+=.05*o.suck;o.amp*=x<0?1-.35*ss(-40,-8,x):1;o.boom=x>=0&&x<6.4?[x*.85+.02,(still?.45:1)*(1-ss(3.4,6.2,x))]:null;
 if(x>=0){const b=Math.exp(-x*1.3)*kick;o.str+=.35*b;o.sp+=.55*b;o.zoom=1+.7*kick*Math.pow(1-ss(0,3,x),2);}
 const want=x>=-10.35&&x<0?String(Math.max(1,Math.min(10,Math.ceil(-x-.02)))):x>=1.15&&x<last+3.5?nyYear(Y):'';
 if(want!==nf){if(!nf&&want&&x<0||want&&nb<.02)for(let i=0;i<M;i++){const a=NR[i]*6.283,r=1.1+1.3*NR[i+M];NS.set([Math.cos(a)*r,Math.sin(a)*r,0,0],i*4);}   // from all round the sky
  else if(x<0)for(let i=0;i<M;i++){const a=Math.atan2(NS[i*4+1],NS[i*4])+(NR[i+M]-.5)*1.6,v=(1.1+2.6*NR[i+2*M])*kick;NS[i*4+2]+=Math.cos(a)*v;NS[i*4+3]+=Math.sin(a)*v;}
  nf=want;}
 if(born)for(let i=0;i<M;i++){const a=Math.atan2(NS[i*4+1],NS[i*4])+(NR[i+M]-.5)*.8,v=(1.2+4.5*NR[i+2*M])*kick;NS[i*4+2]=Math.cos(a)*v;NS[i*4+3]=Math.sin(a)*v;}
 nb+=((nf?1:0)-nb)*Math.min(1,dt*(nf?(x<0?7:1.6):x<2?.6:1.1));
 const F=nf?lay(nf):null,m=Math.max(1,Math.ceil(dt/.012)),h=dt/m;
 for(let i=0;i<M;i++){const j=i*4;for(let q=0;q<m;q++){if(F){const K=(x<0?190:14)*(.55+.9*NR[i]),c=1.8*Math.sqrt(K);NS[j+2]+=((F.spots[i*2]*F.h-NS[j])*K-NS[j+2]*c)*h;NS[j+3]+=((F.spots[i*2+1]*F.h-NS[j+1])*K-NS[j+3]*c)*h;}
   else{const c=Math.exp(-h*(x<3?1.5:.4));NS[j+2]=NS[j+2]*c+(x>5?(NR[i+M]-.5)*.10*h:0);NS[j+3]=NS[j+3]*c+(x>5?(NR[i+2*M]-.5)*.10*h:0);}
   NS[j]+=NS[j+2]*h;NS[j+1]+=NS[j+3]*h;}}}
const nq=(ax,ay,bx,by,w,r,g,b)=>{if(quads.length<2600)quads.push([ax,ay,bx,by,r,g,b,w]);};
function burst(c,t,z,n,sd,k,D){if(t<0||t>3.4)return;const f=Math.exp(-t*7);if(f>.02)nq(c[0],c[1],c[0],c[1],(1.5+7*z*f)*D,f,f*.95,f*.88);   // a firework, far off
 const g=Math.exp(-t*.8)*ss(0,.05,t)*(1-ss(2.1,3.3,t)),w=Math.exp(-t*2.2);for(let i=0;i<n;i++){const a=hash(sd*31+i)*6.283,v=z*Math.sqrt(1-Math.pow(hash(sd*17+i+.3)*.96,2))*(.8+.35*hash(sd*5+i+.6)),q=T=>v*(1-Math.exp(-Math.max(0,T)*2.3)),A=q(t),B=q(t-.10-.10*t),tw=t>1?.6+.4*Math.sin(t*(19+9*hash(i+sd))+i):1,e=g*tw,C=Math.cos(a),S=Math.sin(a);
  nq(c[0]+C*A,c[1]+S*A,c[0]+C*B,c[1]+S*B,(.65+.6*z)*D,e*(k[0]+(1-k[0])*w),e*(k[1]+(1-k[1])*w),e*(k[2]+(1-k[2])*w));}}
const spot=[];function away(i){const key=asp.join();if(spot.key!==key){spot.length=0;spot.key=key;}if(spot[i])return spot[i];let b=null,bd=-1;for(let j=0;j<40;j++){const q=[(hash(i*7.7+j)*2-1)*asp[0]*.88,(hash(i*3.1+j+.5)*2-1)*asp[1]*.90],d=Math.min(1.12,Math.hypot(...q))+.35*Math.min(...[1,2,3].map(k=>spot[i-k]?Math.hypot(q[0]-spot[i-k][0],q[1]-spot[i-k][1]):1));if(d>bd){bd=d;b=q;}}return spot[i]=b;}   // clear of the clock, and of the last few
function nyDraw(p,s,Y){const x=Y.x,S=NY_SONG,last=S.notes[55].x,W2=(c,k)=>c.map(v=>v+(1-v)*k),hw=W2(p.h,.62),mw=W2(p.m,.62);quads=[];
 // the stars that make the figures
 if(nb>.01)for(let i=0;i<M;i++){const j=i*4,z=NR[i+M],k=i%3?hw:mw,b=nb*(x<0?1.35:1)*(.42+.75*z*z)*(.86+.14*Math.sin(T*(2+5*NR[i])+i))*(nf&&x>0?.62:1),l=.022;nq(NS[j],NS[j+1],NS[j]-NS[j+2]*l,NS[j+1]-NS[j+3]*l,(x<0?1.25:1)*(.62+1.0*Math.pow(z,4))*D,k[0]*b,k[1]*b,k[2]*b);}
 if(x>1.15&&x<last+6){const F=lay(nyYear(Y)),out=1-ss(last+3.3,last+5.2,x),n=F.links.length;
  F.links.forEach(([a,b],i)=>{const u=ss(2.1+i/n*2.4,2.7+i/n*2.4,x);if(u<=0)return;const A=F.nodes[a],B=F.nodes[b],q=[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u],e=.42*out;for(const[P,Q]of[[A,q],[q,A]])nq(P[0]*F.h,P[1]*F.h,Q[0]*F.h,Q[1]*F.h,.55*D,p.h[0]*e+.08*out,p.h[1]*e+.08*out,p.h[2]*e+.08*out);});
  F.nodes.forEach((q,i)=>{const u=ss(1.9+i/F.nodes.length*2.4,2.3+i/F.nodes.length*2.4,x)*out*(.88+.12*Math.sin(T*2.3+i*1.9));if(u>0)nq(q[0]*F.h,q[1]*F.h,q[0]*F.h,q[1]*F.h,(2.1+.8*hash(i+2))*D,u,u*.98,u*.95);});}
 // the markings
 for(let i=0;i<60;i++){const a=i*Math.PI/30,C=Math.sin(a),c=Math.cos(a),big=i%15===0?2.6:i%5===0?2.0:1.15,g=i?i-60:0;
  if(x<0||x<6&&!i){const t=x-g,f=ss(-63,-61,x);if(t<0)nq(C*RING,c*RING,C*RING,c*RING,big*D,mw[0]*f,mw[1]*f,mw[2]*f);else if(t<7){const r=RING+.05*t+.018*t*t,q=a+.03*t*(hash(i)-.5)*2,e=(1-ss(3,7,t))*(1+1.2*Math.exp(-t*5)),v=.02+.012*t;nq(Math.sin(q)*r,Math.cos(q)*r,Math.sin(q)*(r-v),Math.cos(q)*(r-v),big*.9*D,mw[0]*e,mw[1]*e,mw[2]*e);}}
  if(x>0&&x>=nyBack()[i]){const t=x-nyB[i],f=1-ss(56,59.5,x),w=1+1.9*Math.exp(-t*3.5),e=f*Math.min(1.6,.9+1.2*Math.exp(-t*4));nq(C*RING,c*RING,C*RING,c*RING,big*w*D,mw[0]*e,mw[1]*e,mw[2]*e);}}
 // midnight's sparks and rays, then a starburst for each note
 if(x>=0&&x<5){const f=Math.min(1,x/.06)*Math.exp(-Math.max(0,x-.12)*2.4)*(calm()?.25:1);for(const[a,b,w]of[[1.5,.05,1.6],[.05,1.1,1.3]])for(const m of[1,-1])nq(0,0,a*m*(.4+.6*f),b*m*(.4+.6*f),w*D,f,f*.88,f*.72);nq(0,0,0,0,26*f*D+1,f,f*.95,f*.86);
  const n=calm()?40:150;for(let i=0;i<n;i++){const a=hash(i+.9)*6.283,v=.5+2.3*Math.pow(hash(i+.4),1.6),k=.9+hash(i+.7),e=1.1*Math.exp(-x*(.5+.5*hash(i+.2)))*ss(.02,.12,x)*(1-ss(3.4,4.9,x)),q=T=>v*(1-Math.exp(-Math.max(0,T)*k)),A=q(x),B=q(x-.12-.08*x),h=Math.exp(-x*.8);nq(Math.cos(a)*A,Math.sin(a)*A,Math.cos(a)*B,Math.sin(a)*B,(.8+.9*hash(i+.1))*D,e,e*(.5+.45*h),e*(.22+.6*h));}}
 const cols=[p.h,p.m,[1,.72,.42],W2(p.g1,.25),W2(p.g2,.25)];
 for(const n of S.notes){const g=n.i<14?.72:n.i<28?.95:n.i<42?1.2:1.35;burst(away(n.i),x-n.x,g*(n.n>1?.60:n.n>.4?.44:.32),Math.round(g*(n.n>1?64:44)),n.i+1,cols[n.i%5],D);}   // small for the lone horn, larger with the strings, and largest with everyone
 S.nums.forEach((n,i)=>{const t=x-n.x;if(t>=0&&t<3.4)burst(away(60+i),t,.78,80,70+i,cols[i],D);});
 let v=0;for(const q of quads)for(const e of EDGE){ND[v++]=q[0];ND[v++]=q[1];ND[v++]=q[2];ND[v++]=q[3];ND[v++]=e[0];ND[v++]=e[1];ND[v++]=q[4];ND[v++]=q[5];ND[v++]=q[6];ND[v++]=q[7];}
 if(!v)return;const u=nys.u,kl=gl.getAttribLocation(nys.P,'k');gl.useProgram(nys.P);gl.bindBuffer(gl.ARRAY_BUFFER,NB);gl.bufferData(gl.ARRAY_BUFFER,ND.subarray(0,v),gl.DYNAMIC_DRAW);gl.uniform2fv(u.asp,asp);gl.uniform2f(u.px,2/(Math.min(W,H)*D),2/(Math.min(W,H)*D));
 for(const[l,n,at]of[[0,4,0],[1,2,16],[kl,4,24]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,40,at);}gl.drawArrays(gl.TRIANGLES,0,v/10);if(kl!==eLoc)gl.disableVertexAttribArray(kl);}
const EDGE=[[0,-1],[1,-1],[0,1],[0,1],[1,-1],[1,1]];let nyB=null;   // when each marking returns (bubbles.js has the tune)
function nyBack(){if(!nyB){nyB={};NY_SONG.notes.forEach(n=>nyB[NY_DOTS[n.i]]=n.x);NY_SONG.nums.forEach(n=>nyB[n.q*15]=n.x);}return nyB;}
// the star that explodes: any that can be seen, wherever it is, and followed as it drifts
function where(i){const z=((SD[i*4+2]-trav)%1+1)%1,k=Math.max(asp[0],asp[1])*1.0976/(.06+z),l=.42/(.2+z);return[SD[i*4]*k+lk[0]*l,SD[i*4+1]*k+lk[1]*l,z];}
function covered(x,y){const pl=SKIES[n%SKIES.length]%5,q=(cx,cy,R)=>Math.hypot(x+lk[0]*.16-cx,y+lk[1]*.16-cy)<R;                  // behind a world or a sun
 return pl===0?q(-.62*asp[0],-.86*asp[1],.8):pl===1?q(.52*asp[0],.74*asp[1],.2)||q(.18*asp[0],.86*asp[1],.15):pl===2?q(.60*asp[0],.78*asp[1],.52):pl===3?q(asp[0]*.1,-asp[1]-1.55,2.15)||q(-.55*asp[0],.72*asp[1],.2):false;}
function choose(sd){let i=Math.floor(sd*N);for(let j=0;j<N;j++,i=(i+1)%N){const[x,y,z]=where(i);if(z>.25&&z<.85&&SD[i*4+3]>.45&&Math.abs(x)<asp[0]*.93&&Math.abs(y)<asp[1]*.95&&!covered(x,y))break;}return i;}
// the shooting star and the ships
function small(p,D){const u=lin.u,sd=hap.sd;let t=hap.t;gl.useProgram(lin.P);gl.uniform2fv(u.asp,asp);gl.uniform2f(u.px,2/(Math.min(W,H)*D),2/(Math.min(W,H)*D));
 const line=(a,b,w,k,f)=>{gl.uniform2fv(u.A,a);gl.uniform2fv(u.B,b);gl.uniform1f(u.w,w*D);gl.uniform3fv(u.k,k);gl.uniform1f(u.f,f);gl.drawArrays(gl.TRIANGLES,0,6);};
 if(hap.kind==='star'){const dir=sd<.5?1:-1,a=band(-dir*(.85-.2*sd),.95),b=band(dir*(.35+.4*sd),.12),h=Math.min(1,t/1.05),e=h*(2-h),q=Math.max(0,e-.38*(1-h*.4)),at=v=>[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v];
  const g=ss(0,.12,t)*(1-ss(.85,1.4,t));line(at(e),at(q),1.7,[g,g*.97,g*.9],1);line(at(e),at(e),2.6,[g,g,g],0);return;}
 if(hap.kind==='boom'){const c=where(hap.who).slice(0,2),z=.6+.6*hash(sd);                                   // the star swells and trembles, then the flash's rays, and sparks thrown out
  if(t<SWELL){const g=Math.pow(t/SWELL,2.2),b=g*(.9+.1*Math.sin(t*31));line(c,c,.8+2.6*g,[b,b*.9,b*.74],0);return;}
  t-=SWELL;const f=Math.min(1,t/.07)*Math.exp(-Math.max(0,t-.12)*3.2);
  if(f>.01){for(const[x,y,w]of[[.42,.02,1.],[.02,.17,.8]])for(const m of[1,-1])line(c,[c[0]+x*z*m*(.4+.6*f),c[1]+y*z*m*(.4+.6*f)],w,[f,f*.88,f*.72],1);line(c,c,(7*f+1)*z,[f,f*.95,f*.86],0);}
  for(let i=0;i<26;i++){const a=hash(sd+i)*6.283,v=z*.75*(.16+.42*Math.pow(hash(sd+i+.4),2)),k=1.1+hash(sd+i+.7),g=.9*Math.exp(-t*(.55+.5*hash(sd+i+.2)))*ss(.05,.2,t)*(1-ss(4,6,t));if(g<.02)continue;
   const q=x=>v*(1-Math.exp(-Math.max(0,x)*k)),A=q(t),B=q(t-.22-.1*t),h=Math.exp(-t*.9);line([c[0]+Math.cos(a)*A,c[1]+Math.sin(a)*A],[c[0]+Math.cos(a)*B,c[1]+Math.sin(a)*B],.75+.5*h,[g,g*(.45+.45*h),g*(.18+.6*h)],1);}return;}
 const dir=sd<.5?1:-1,c=band(0,.5);                          // five small ships: out of hyperspace one by one, a slow glide, and away
 for(let i=0;i<5;i++){const row=(i+1)>>1,side=i%2?1:-1,t0=.35+i*.28+.2*hash(i+sd),out=14+row*.35+(i%2)*.15,T=t-t0;if(T<0)continue;
  const x=dir*(-.42+.040*t)-dir*row*.10,y=side*row*.062*(i?1:0)+.02*t*.25,P=[c[0]+x,c[1]+y],d=[dir*.995,.10],on=(q)=>[P[0]+d[0]*q,P[1]+d[1]*q];
  const come=1-ss(0,.32,T),go=ss(out,out+.45,t),fl=Math.exp(-T*5)*1.2,k=1-ss(out+.25,out+.5,t),z=i?.8:1.25;
  if(k<=0)continue;if(come>0)line(on(0),on(-1.6*come),1.1,[.55,.75,1],1);
  line(on(.030*z+go*1.7),on(-.026*z),1.15*z,[.40*k,.44*k,.50*k],0);line(on(-.004*z),on(-.028*z),1.9*z,[.34*k,.37*k,.43*k],0);   // the hull, wider at the back
  const e=(.85+.15*Math.sin(t*23+i*2))*k;line(on(-.034*z),on(-.034*z-.030*z),1.5*z,p.m.map(v=>(v*.6+.4)*e),1);if(fl>.02)line(P,P,5+4*fl,[fl*.7,fl*.85,fl],0);}}
c.addEventListener('webglcontextlost',()=>{api.lost=true;});       // the page makes a new one
return api;};
