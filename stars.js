// Starlight for Liquid Clock (1.30.0): deep space, with the time in blades of light.
// Drifting stars (streaks when they rush), gas and worlds in a shader, and the hands or figures drawn over them.
// Plain WebGL on its own canvas. index.html tells it the time, the colours and what's going on:
//   const s = makeStars(() => reducedMotion);  s.resize(w, h, density);  each frame: s.step(dt, now);  s.draw(colours, now)
//   s.jump(x, y): a tap. Hyperspace from under the finger, then another sky, five seconds in all. s.look(dx, dy): a drag looks around.
// Units: the clock's centre is 0, 0 and the screen's shorter side runs from -1 to 1.
window.makeStars = calm => {
const c=document.createElement('canvas'),gl=c.getContext('webgl',{antialias:false,alpha:false});if(!gl)return null;
const NOISE=`float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float pn(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,w),b=mod(i.x+1.,w);return mix(mix(h1(vec2(a,i.y)),h1(vec2(b,i.y)),f.x),mix(h1(vec2(a,i.y+1.)),h1(vec2(b,i.y+1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`;
// the sky, at half size: gas and dust, a world (five kinds, one after another), midnight's black hole, and hyperspace's tunnel
const SKY=`precision highp float;uniform vec2 r,vp,look,asp;uniform float t,seed,place,zoom,tun,rot,suck,T;uniform vec3 cb,g1,g2;float mask=0.;${NOISE}
float world(vec2 p,vec2 c,float R,vec3 a,vec3 b,vec2 L,inout vec3 col,float band){vec2 q=(p-c)/R;float d=length(q),e=3./(r.y*R);
 float m=smoothstep(1.+e,1.-e,d);mask=max(mask,m);float z=sqrt(max(0.,1.-d*d));vec3 N=vec3(q,z);float l=smoothstep(-.12,.9,dot(N,normalize(vec3(L,.12))));
 float s=band>0.?n(vec2(q.x*1.2+seed,(q.y+q.x*.25)*9.+1.6*n(q*4.+seed)))*.7+.3*fbm(q*5.+seed):fbm(q/(.55+z)*2.6+seed);
 vec3 c2=mix(a,b,smoothstep(.3,.7,s))*l;c2+=a*pow(1.-z,3.)*l*.9;col=mix(col,c2,m);
 col+=a*exp(-max(d-1.,0.)*9.)*(1.-m)*.38*smoothstep(-.5,.9,dot(normalize(q+1e-4),normalize(L)));return m;}
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y)*2.,p0=p;
 vec2 q=vp+(p-vp)*zoom;float cs=cos(rot),sn=sin(rot);q=mat2(cs,-sn,sn,cs)*q;
 float R=length(p)+1e-4;if(suck>0.){float k=suck/(R+.02),a=k*k*.55;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q*(1.+k*k*.9);}
 vec2 s=q*.62+look*.10+vec2(seed*7.13,seed*3.71)+.12*vec2(sin(t*.021),sin(t*.017));float e=.14*sin(t*.013);
 vec2 w=vec2(fbm(s+e),fbm(s+vec2(5.2,1.3)));float f=fbm(s+1.7*w),d=smoothstep(.36,.82,f),dust=smoothstep(.45,.75,fbm(s*2.3+w*2.+9.));
 vec3 gas=mix(g1,g2,smoothstep(.35,.65,w.y));
 vec3 c=cb+gas*(d*d*1.25+d*.16)*(1.-.75*dust)+gas*.9*pow(max(d-.45,0.),2.)*3.;
 c-=cb;c=cb+c/(1.+.9*max(c.r,max(c.g,c.b)))*mix(.38,1.,smoothstep(.25,1.15,length(p)));vec3 c0=c;vec2 W=q+look*.16;float k=mod(place,5.);vec3 A=mix(g1,vec3(1.),.35),B=g1*.35;
 if(k<.5)world(W,asp*vec2(-.62,-.86),.74,A,B,vec2(.8,.55),c,0.);
 else if(k<1.5){vec2 u=W-asp*vec2(.52,.74),v=W-asp*vec2(.18,.86);float a=length(u),b=length(v);
  c+=vec3(1.,.86,.62)*(smoothstep(.135,.12,a)*1.+.10/(a*a*18.+.12))+vec3(1.,.55,.34)*(smoothstep(.085,.072,b)*.9+.045/(b*b*22.+.1));}
 else if(k<2.5){vec2 C=asp*vec2(.60,.78),u=W-C;u=mat2(.94,-.34,.34,.94)*u;vec2 e=vec2(u.x,u.y*3.6);float a=length(e)/.46;
  float ring=smoothstep(1.35,1.42,a)*smoothstep(2.25,2.15,a)*(.35+.65*n(vec2(a*26.,seed)))*(1.-.8*smoothstep(.03,.0,abs(a-1.86)));
  vec3 rc=mix(A,vec3(.95,.9,.85),.4)*ring*.75;if(u.y>0.)c=mix(c,rc,ring*.8);world(W,C,.46,A,mix(g2,vec3(.8,.7,.6),.3),vec2(-.8,.35),c,1.);if(u.y<=0.)c=mix(c,rc,ring*.8);}
 else if(k<3.5){world(W,vec2(asp.x*.1,-asp.y-1.55),2.1,A,B,vec2(.25,1.),c,0.);world(W,asp*vec2(-.55,.72),.15,vec3(.85),vec3(.4),vec2(.8,-.3),c,0.);}
 else c+=gas*pow(d,3.)*1.1;
 if(suck>0.){float gone=smoothstep(.1,.45,suck);c=mix(c,c0,gone);mask*=1.-gone;float h=suck*.5;c*=smoothstep(h*.94,h*1.06,R);float ring=exp(-abs(R-h*1.13)/(.02+h*.05));vec2 e=vec2(p.x,p.y*4.2);float a=length(e),dk=smoothstep(h*1.15,h*1.6,a)*smoothstep(h*3.6,h*1.7,a)*(.55+.45*n(vec2(atan(e.y,e.x)*3.,a*22./max(h,.05)-T*3.)));
  vec3 hot=mix(vec3(1.,.93,.82),g1*1.4,.35);c+=hot*ring*1.1*min(1.,suck*4.);float front=smoothstep(.01,-.01,p.y)+smoothstep(h*.94,h*1.06,R);c+=hot*dk*min(front,1.)*.9*min(1.,suck*3.);}
 if(tun>0.){vec2 u=p-vp;float a=length(u)+1e-3,lr=log(a),an=atan(u.y,u.x+1e-5)/6.2831853+.5+.05*lr+.025*T;
  float s1=pn(vec2(an*14.,lr*1.1-T*3.2),14.),s2=pn(vec2(an*46.,lr*.8-T*5.),46.),s3=pn(vec2(an*130.,lr*.35-T*6.5),130.);
  float v=s1*.5+s2*.32+s3*.18;vec3 h=mix(vec3(.01,.05,.20),vec3(.10,.38,.95),smoothstep(.3,.62,v));h=mix(h,vec3(.72,.9,1.),smoothstep(.60,.80,v)*.8);
  h*=.55+.45*smoothstep(0.,.9,a);h+=vec3(.55,.78,1.)*exp(-a*5.5)*.8;c=mix(c,h,tun);}
 gl_FragColor=vec4(pow(max(c,0.),vec3(.92)),1.-mask*(1.-tun));}`;
// the stars: each a point, or a line from where it is to where it was
const STARV=`precision highp float;attribute vec4 a;attribute vec3 e;uniform vec2 vp,asp,look,px;uniform sampler2D sky;uniform float trav,str,rot,trail,suck,zoom,amp,T,wide;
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
 br*=texture2D(sky,h/asp*.5+.5).a;
 gl_Position=vec4(P*px/asp,0.,1.);}`;
const STARF=`precision highp float;varying vec4 v;varying vec3 col;varying float br;void main(){float d=length(vec2(v.x-clamp(v.x,0.,v.z),v.y))/v.w;gl_FragColor=vec4(col*br*(exp(-d*d*1.6)+.10*exp(-d*1.1)),0.);}`;
// the clock: blades of light, drawn over everything. Its alpha darkens what's behind a little, so the time is always clear
const CLK=`precision highp float;uniform vec2 r;uniform float ha,ma,sa,T,dg,dim,fw,marks,run,flare;uniform vec2 mv;uniform vec3 ch,cm;uniform sampler2D tx;uniform vec4 tb;
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.));}
void add(inout vec3 c,inout float al,float d,float w,vec3 k,float g){float e=1.5/(min(r.x,r.y)*.5);
 float x=max(d-w*.55,0.);float core=smoothstep(w*.55+e,w*.55-e,d),in2=smoothstep(w+e*1.5,w*.6,d);
 vec3 sat=k;c+=(sat*(exp(-x*52.)*.85+exp(-x*15.)*.34+exp(-x*4.5)*.10)*g);c=mix(c,mix(sat,vec3(1.),.45),in2);c=mix(c,vec3(1.),core);al=max(al,max(in2,exp(-x*9.)*.55));}
void hilt(inout vec3 c,inout float al,vec2 p,vec2 u,float a,float b){vec2 v=vec2(u.y,-u.x);float x=dot(p,v),y=dot(p,u),w=.021*(.35+.65*fw),e=2./min(r.x,r.y);
 vec2 q=abs(vec2(x,y-(a+b)*.5))-vec2(w,(b-a)*.5)+.006;float d=length(max(q,0.))-.006,m=smoothstep(e,-e,d);
 float sh=.30+.62*pow(max(0.,1.-abs(x/w+.35)),1.6);float f=(y-a)/(b-a);sh*=1.-.55*step(.5,fract(f*7.))*step(.12,f)*step(f,.62);sh*=1.-.5*step(.70,f)*step(f,.75);
 c=mix(c,vec3(.80,.85,.92)*sh,m);al=max(al,m);}
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y)*2.-mv;vec3 c=vec3(0.);float al=0.,fl=1.+flare+.035*sin(T*37.)+.03*sin(T*23.+1.);
 float R=length(p),an=atan(p.x,p.y);
 if(dg<.5){vec2 h=vec2(sin(ha),cos(ha)),m=vec2(sin(ma),cos(ma));al=exp(-max(R-.6,0.)*4.)*.22;
  float k=6.2831853/12.,i=floor(an/k+.5),b=i*k;vec2 dv=vec2(sin(b),cos(b));float q=mod(i,3.)<.5||mod(i,3.)>2.5?1.:0.;
  float dm=seg(p,dv*(q>.5?.80:.835),dv*.845);vec3 ink=mix(cm,vec3(1.),.72)*marks;float e=2./min(r.x,r.y);
  c+=ink*(smoothstep(.0085+e,.0085-e,dm)+exp(-dm*46.)*.28);al=max(al,smoothstep(.0085+e,.0085-e,dm)*.9*marks);
  add(c,al,seg(p,h*.10,h*.50),.030*fw,ch,fl);add(c,al,seg(p,m*.10,m*.76),.024*fw,cm,fl);
  hilt(c,al,p,h,-.115,.10);hilt(c,al,p,m,-.115,.10);
  float dc=R;c=mix(c,vec3(.12,.14,.18),smoothstep(.036+e,.036-e,dc));c=mix(c,vec3(.85,.9,.97),smoothstep(e*1.5,0.,abs(dc-.034)));al=max(al,smoothstep(.036+e,.036-e,dc));}
 else{vec2 u=(p-tb.xy)/tb.zw*.5+.5;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec3 s=texture2D(tx,u).rgb;
   c+=ch*(s.b*.75+s.g*.8)*fl;c=mix(c,mix(ch,vec3(1.),.45),smoothstep(.02,.4,s.r));c=mix(c,vec3(1.),smoothstep(.55,.95,s.r));al=max(al,max(smoothstep(.02,.4,s.r),min(1.,s.b*1.1)*.5));}}
 float back=mod(sa-an,6.2831853),rr=dg>.5?.90:.93;vec2 sp=vec2(sin(sa),cos(sa))*rr;   // the seconds: a comet running round
 float tl=exp(-back*3.4)*exp(-pow(abs(R-rr)/(.0045+.004*exp(-back*6.)),2.));vec3 sc=mix(cm,vec3(1.),.6)*run;c+=sc*tl*.75;float ds=length(p-sp);c+=vec3(run)*smoothstep(.017,.010,ds)+sc*exp(-ds*38.)*.7;
 gl_FragColor=vec4(c,clamp(al*dim,0.,1.));}`;
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}',COPY='precision mediump float;uniform vec2 r;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,gl_FragCoord.xy/r);}';
function prog(v,f){const P=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([k,s])=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);
  if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(o));gl.attachShader(P,o);});
 gl.bindAttribLocation(P,0,v===VS?'p':'a');gl.linkProgram(P);const u={};for(let i=0,n=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS)||0;i<n;i++){const k=gl.getActiveUniform(P,i).name;u[k]=gl.getUniformLocation(P,k);}return{P,u};}
const sky=prog(VS,SKY),star=prog(STARV,STARF),clk=prog(VS,CLK),copy=prog(VS,COPY);
const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
let N=2600;const sb=gl.createBuffer(),eLoc=gl.getAttribLocation(star.P,'e');
{const sd=new Float32Array(N*42);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<N;i++){const a=[rnd()*2-1,rnd()*2-1,rnd(),rnd()];[[0,-1],[1,-1],[0,1],[0,1],[1,-1],[1,1]].forEach((e,j)=>sd.set([...a,...e,0],(i*6+j)*7));}
 gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,sd,gl.STATIC_DRAW);}
const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t;};
const st=tex(),tt=tex(),fb=gl.createFramebuffer();
let W=1,H=1,D=1,sw=1,sh=1,asp=[1,1],q=.5,seen='';
function skySize(){sw=Math.max(1,Math.ceil(W*D*q));sh=Math.max(1,Math.ceil(H*D*q));gl.bindTexture(gl.TEXTURE_2D,st);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sw,sh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,st,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);seen='';}
// the figures: red is the figures themselves, green a close glow and blue a wide one
const tc=document.createElement('canvas');let shown='';
function figures(L,wt){const k=[L,wt,document.fonts.status].join();if(k===shown)return;shown=k;const two=L.length>1,w=tc.width=1024,h=tc.height=two?1024:512,x=tc.getContext('2d');
 x.fillStyle='#000';x.fillRect(0,0,w,h);x.globalCompositeOperation='lighter';x.textAlign='center';x.textBaseline='alphabetic';
 let f=two?430:330;const font=()=>x.font=`${wt} ${f}px "Space Grotesk",-apple-system,system-ui,sans-serif`;font();const m=Math.max(...L.map(l=>x.measureText(l).width));if(m>720)f*=720/m;font();
 const y=two?[h/2-f*.06,h/2+f*.77]:[h/2+f*.355],put=dx=>L.forEach((l,i)=>x.fillText(l,w/2+dx,y[i]));
 x.fillStyle='#f00';put(0);x.fillStyle='#000';x.shadowOffsetX=4000;for(const[col,b,n]of[['#0f0',26,1],['#00f',95,2]]){x.shadowColor=col;x.shadowBlur=b;for(let i=0;i<n;i++)put(-4000);}
 gl.bindTexture(gl.TEXTURE_2D,tt);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,tc);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,0);}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const SKIES=[0,1,2,3,14,15,21,27,33,39,20,6,7,18,34,45,31,12,38,9,30,41,22,43,44];   // the best of fifty, each unlike the one before (% 5 is its world)
const SPIN=.35,JUMP=5;                                // the hour's fastest turn (radians a second), and the jump's length (seconds)
let ev=null,jumps=0,trav=0,T=0,lk=[0,0],aim=[0,0],o={},n=0,tick=0;
const api={canvas:c,at:-1e9,lost:false,
 get jumping(){return ev?ev.t:-1;},get sky(){return n;},get now(){return o;},
 resize(w,h,d){W=w;H=h;D=d;c.width=W*D;c.height=H*D;const m=Math.min(W,H);asp=[W/m,H/m];skySize();},
 ease(){if(q>.3)q*=.75;else if(N>1300)N=1300;else return false;skySize();return true;},   // a device that can't keep up: a softer sky, then fewer stars
 look(dx,dy){const m=Math.min(W,H)/2,k=v=>Math.max(-1.2,Math.min(1.2,v));aim=[k(aim[0]+dx/m),k(aim[1]-dy/m)];api.at=performance.now();},
 jump(x,y){if(ev||o.midnight)return false;const m=Math.min(W,H)/2;ev={t:0,vp:[(x-W/2)/m,(H/2-y)/m]};api.at=performance.now();return true;},
 // s: ha, ma, sa (the hands' angles), pu (the minute's surge), hsp and spw (seconds from the hour, and whether it turns),
 // mx (seconds from midnight), day (which sky), tilt; and for draw: lines, weight, fine, marks, run
 step(dt,s){T+=dt;const still=calm();
  o={str:.0004,sp:still?.0015:.0042,tun:0,zoom:1,vp:[0,0],rot:0,trail:0,suck:0,amp:1,wide:1,fade:1,dim:1,midnight:s.mx>=-60&&s.mx<60};
  if(ev){ev.t+=dt;api.at=performance.now();const t=ev.t;
   if(still){o.fade=1-ss(0,.7,t)+ss(.8,1.5,t);if(t>=.75&&!ev.there){ev.there=true;jumps++;}if(t>=1.5)ev=null;}   // reduce motion: a fade to the next sky
   else{const pull=Math.pow(Math.min(1,t/1.25),3),on=t<3.75?pull:1-Math.min(1,Math.pow((t-3.75)/.8,.45));      // the stars stretch, the tunnel, and out
    if(t>=2.4&&!ev.there){ev.there=true;jumps++;}
    o.vp=ev.vp.map(v=>v*Math.min(1,t/.35)*(1-ss(3.9,5,t)));o.str+=.85*on;o.sp=.0042+(t<1.25?.25*pull:t<3.75?.9:.9*Math.pow(1-ss(3.75,4.75,t),3));
    o.wide=1+.4*on;o.tun=ss(1.05,1.45,t)*(1-ss(3.7,3.95,t));o.amp=1+.6*on-1.32*o.tun;o.dim=1+.9*on;o.zoom=t<2.4?1-.55*pull:1+1.1*Math.pow(1-ss(3.6,5,t),2);
    if(t>=JUMP)ev=null;}}
  if(s.spw>0){const h=Math.max(-60,Math.min(60,s.hsp)),v=SPIN*s.spw*Math.sin(Math.PI*h/60);                    // the hour: the stars wheel one way through the
   o.rot=-SPIN*s.spw*60/Math.PI*(1+Math.cos(Math.PI*h/60));o.trail=v*.75;o.amp+=.3*Math.abs(v)/SPIN;}          // minute before it, and back through the one after
  if(o.midnight){const x=s.mx,k=still?.15:1,g=x<0?Math.pow(ss(-60,-1,x),1.6):1,t=x+3;                          // midnight: a black hole grows at the centre, draws the
   o.suck=.95*g*(1-(x<4?0:ss(7,8.1,t)));o.trail+=.05*g*(1-ss(7,8.1,t));                                        // stars in, holds for four seconds, then lets them all go
   if(x>=4){const b=Math.exp(-Math.max(0,t-8)*1.1)*ss(7.4,8,t);o.str+=.5*b*k*ss(7.7,8.3,t);o.sp+=.6*b*k;o.zoom=1+.8*k*Math.pow(1-ss(7,10,t),2);}}
  n=s.day+jumps;trav=(trav+o.sp*dt)%1;
  const to=[aim[0]+s.tilt[0]*.45,aim[1]+s.tilt[1]*.45],was=lk;lk=lk.map((v,i)=>v+(to[i]-v)*Math.min(1,dt*5));if(performance.now()-api.at>400)aim=aim.map(v=>v*Math.exp(-dt*.7));
  o.busy=!!ev||o.suck>0||o.rot!==0||Math.hypot(lk[0]-was[0],lk[1]-was[1])>.002;},
 draw(p,s){const F=(u,m)=>{for(const k in m)gl.uniform1f(u[k],m[k]);},px=2/(Math.min(W,H)*D),f=v=>v.map(x=>x*o.fade);
  gl.disable(gl.BLEND);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.disableVertexAttribArray(eLoc);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  let u=sky.u;const key=[p.b,p.g1,p.g2,n].join();
  if(o.busy||o.fade<1||key!==seen||++tick%4===0){seen=o.busy||o.fade<1?'':key;                                 // the gas drifts slowly: while calm, every fourth picture is plenty
   gl.useProgram(sky.P);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,sw,sh);gl.uniform2f(u.r,sw,sh);gl.uniform2fv(u.vp,o.vp);gl.uniform2fv(u.look,lk);gl.uniform2fv(u.asp,asp);
   const k=SKIES[n%SKIES.length];
   F(u,{t:T,T:T%1000,seed:1.7+(k*3.37)%50,place:k%5,zoom:o.zoom,tun:o.tun,rot:o.rot,suck:o.suck});gl.uniform3fv(u.cb,f(p.b));gl.uniform3fv(u.g1,f(p.g1));gl.uniform3fv(u.g2,f(p.g2));gl.drawArrays(gl.TRIANGLES,0,3);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,c.width,c.height);gl.useProgram(copy.P);gl.uniform2f(copy.u.r,c.width,c.height);gl.bindTexture(gl.TEXTURE_2D,st);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);u=star.u;gl.useProgram(star.P);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(eLoc);gl.vertexAttribPointer(eLoc,3,gl.FLOAT,false,28,16);
  gl.uniform2fv(u.vp,o.vp);gl.uniform2fv(u.asp,asp);gl.uniform2fv(u.look,lk);gl.uniform2f(u.px,px,px);
  F(u,{trav,str:o.str,rot:o.rot,trail:o.trail,suck:o.suck,amp:o.amp*o.fade,T:T%1000,wide:o.wide*D*.62});gl.drawArrays(gl.TRIANGLES,0,N*6);
  if(s.lines)figures(s.lines,s.weight);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);u=clk.u;gl.useProgram(clk.P);gl.disableVertexAttribArray(eLoc);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindTexture(gl.TEXTURE_2D,tt);
  gl.uniform2f(u.r,c.width,c.height);gl.uniform4f(u.tb,0,0,1.14,s.lines&&s.lines.length>1?1.14:.57);gl.uniform2f(u.mv,s.tilt[0]*.035,s.tilt[1]*.035);
  F(u,{ha:s.ha,ma:s.ma,sa:s.sa,T:calm()?0:T%1000,dg:s.lines?1:0,dim:o.dim,fw:s.fine?.55:1,marks:s.marks?1:0,run:s.run?1:0,flare:.4*s.pu});gl.uniform3fv(u.ch,p.h);gl.uniform3fv(u.cm,p.m);gl.drawArrays(gl.TRIANGLES,0,3);}};
c.addEventListener('webglcontextlost',()=>{api.lost=true;});       // the page makes a new one
return api;};
