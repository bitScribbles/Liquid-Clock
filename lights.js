// Lights for Liquid Clock (1.32.0): a clock with two sides. At home the time is coloured bulbs on a papered wall. A tap crosses over:
// the bulbs flicker out, the wall burns away from under the finger, and there the same clock is made of vines, with ash in the air and red
// lightning in the clouds. The next tap comes home. WebGL 2 on its own canvas. index.html tells it the time, the colours and what's going on:
//   const l = makeLights(() => reducedMotion);  l.resize(w, h, density);  each frame: l.step(dt, now);  l.draw(colours, now)
//   l.cross(x, y): a tap. l.stir(x0, y0, x1, y1, secs): a drag puts out the bulbs it passes for a few seconds (1.32.1), and they swing;
//   over there it parts the vines, and dead bulbs glimmer.
// On the hour the wall cracks open, a little at a time, then heals. At midnight the clock crosses by itself, and comes home to the new day.
// The time is drawn once, as single lines (FIG and hand()): bulbs sit along them, and vines wind round them.
// Units: the clock's centre is 0, 0 and the screen's shorter side runs from -1 to 1.
window.makeLights = still => {
const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:true});if(!gl)return null;
const {sin,cos,PI,hypot,min,max,abs,floor,exp,sqrt,atan2,random}=Math;
const ss=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x);},hs=x=>{x=sin(x*127.1+3.7)*43758.5453;return x-floor(x);};
const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}
`;
const QV=`#version 300 es
in vec2 q;out vec2 p;uniform vec2 asp;void main(){p=q*asp;gl_Position=vec4(q,0.,1.);}`;
// the sky on the other side: slow storm clouds, lit red from inside
const SKY=HEAD+`in vec2 p;out vec4 o;uniform float T,storm;uniform vec4 L1,L2;
float bolt(vec2 p,vec4 L){float y=L.y-p.y;if(y<0.||y>1.1)return 0.;float x=p.x-L.x-(n(vec2(p.y*3.+L.w,L.w))-.5)*.7-(n(vec2(p.y*11.,L.w+4.))-.5)*.20-(n(vec2(p.y*37.,L.w+8.))-.5)*.05;float x2=x+(y-.35)*.55*step(.35,y);
 float a=smoothstep(1.1,.2,y);return (.0032/(abs(x)+.0022)*a+.0016/(abs(x2)+.0022)*a*step(.35,y)*.7);}
void main(){vec2 w=vec2(fbm(p*.9+vec2(T*.018,2.)),fbm(p*.9+vec2(7.,-T*.014)));float c=fbm(p*1.5+w*2.3+vec2(T*.02,-T*.008)),c2=fbm(p*3.1-w*1.7-vec2(T*.03,0.)+9.);
 float d=smoothstep(.22,.78,c*.72+c2*.30),r=length(p*vec2(1.,.8));
 vec3 s=mix(vec3(.004,.008,.018),vec3(.026,.052,.088),d*d);s+=vec3(.012,.028,.046)*exp(-r*r*1.3)*(.3+d);s*=1.-.35*smoothstep(.8,2.2,r);
 vec3 R=vec3(1.,.10,.06);float thin=pow(1.-abs(d-.45)*1.3,2.);
 s+=R*(.07+.10*storm)*smoothstep(.55,.25,c)*smoothstep(.3,.75,c2)*(1.+.4*sin(T*.5+c*9.));
 for(int k=0;k<2;k++){vec4 L=k==0?L1:L2;if(L.z<.004)continue;float q=length((p-L.xy)*vec2(.8,1.));s+=R*L.z*(exp(-q*q*2.6)*.95*(.25+thin)+.10*thin);s+=vec3(1.,.42,.30)*L.z*bolt(p,L)*(.35+.65*smoothstep(.62,.35,d));}
 o=vec4(sqrt(s),1.);}`;
// where the other side shows: it spreads from where you touched, and on the hour a crack opens
const MASK=`uniform vec2 at;uniform float R,side,fade,crack,T;
float front(vec2 p){return R-length(p-at)+(fbm(p*2.6+4.)-.5)*.75+(n(p*17.)-.5)*.10+(n(p*70.)-.5)*.05;}
float rift(vec2 p){float x=p.x-(n(vec2(p.y*2.3,5.))-.5)*.55-(n(vec2(p.y*8.,1.))-.5)*.16-(n(vec2(p.y*31.,2.))-.5)*.035;return crack*.17*smoothstep(1.25,.1,abs(p.y+.02))-abs(x)-.004+(n(p*24.+T*.2)-.5)*.02*step(.01,crack);}
`;
const WALL=HEAD+MASK+`in vec2 p;out vec4 o;uniform sampler2D sky,lamp;uniform vec2 asp,mv;uniform float glow,fin,both;uniform vec3 paper,sprigs,stripe;
float leaf(vec2 p,vec2 c,float a,float l){p-=c;float s=sin(a),k=cos(a);p=vec2(p.x*k+p.y*s,-p.x*s+p.y*k)/l;float w=.30*sqrt(max(0.,p.x))*(1.-p.x);return p.x<0.||p.x>1.?-.2:w-abs(p.y);}
// our own wallpaper: sprigs between fine stripes
float sprig(vec2 q){float f=-1.;float x=q.x-.03*sin(q.y*9.);f=max(f,(.009-abs(x))*step(abs(q.y+.06),.30)*4.);
 for(int i=0;i<4;i++){float y=-.28+float(i)*.115,g=i%2==0?1.:-1.;f=max(f,leaf(q,vec2(.03*sin(y*9.),y),1.5708-g*.95,.19-.02*float(i)));f=max(f,leaf(q,vec2(.03*sin(y*9.),y+.05),1.5708+g*.95,.16-.02*float(i)));}
 vec2 u=q-vec2(.02,.29);float a=atan(u.y,u.x),r=length(u);f=max(f,(.070+.022*cos(a*5.+.6)-r));f=min(f,max(-f,abs(r-.026)-.007)+step(.034,r)*2.);return f;}
void main(){vec2 uv=p/asp*.5+.5;vec3 lt=texture(lamp,uv).rgb;lt=lt*(.35+lt)*1.15;
 float m=side,F=9.,G=-9.;                                                    // m: 0 here, 1 there
 if(both>.5){F=front(p);float a=fwidth(F)+.004;m=smoothstep(-a,a,F);m=mix(m,1.-m,side);}if(fade>=0.)m=fade;
 if(crack>.003){G=rift(p);m=mix(m,1.-m,smoothstep(-.004,.004,G));}
 vec3 A=vec3(0.),B=A;vec2 g=p/.46;float row=floor(g.x);g.y+=mod(row,2.)*.5+.17;vec2 q=fract(g)-.5;float sp=sprig(q*vec2(1.,1.)),aa=fwidth(g.y)*1.2;
 float mot=smoothstep(-aa*.5,aa,sp),str=smoothstep(.030,.018,abs(abs(q.x)-.46)),pap=n(p*vec2(130.,60.))*.10+fbm(p*2.2)*.22;
 if(m<.999){vec3 al=mix(mix(paper,sprigs,mot*.85),stripe,str*.6)*(.80+pap);A=al*(vec3(.052,.036,.023)+lt)*(1.-.30*smoothstep(1.,2.3,length(p)));}
 if(m>.001){vec3 s=texture(sky,(uv-.5)*.94+.5-mv*.03).rgb;s*=s;
 // what's left of the paper over there: cold, torn, at the edges
 float te=fbm(p*2.1+20.)+.17*smoothstep(.75,2.,length(p))-.02*n(p*50.)-.25*smoothstep(1.,.75,length(p)),tm=smoothstep(.655,.665,te);
 vec3 ap=mix(vec3(.050,.070,.088),vec3(.020,.030,.040),mot)*(.55+pap*1.6);ap*=.5+.5*smoothstep(.40,.72,fbm(p*6.+3.));ap+=vec3(.16,.22,.26)*smoothstep(.014,.0,abs(te-.662))*.35+vec3(1.,.12,.06)*glow*.05;
 B=mix(s*(1.-.5*smoothstep(.60,.655,te)),ap,tm)+lt*(.22+.2*tm);}
 vec3 c=mix(A,B,m);
 vec3 hot=vec3(1.,.16,.05);float E=abs(F);if(both>.5)c+=fin*(hot*(exp(-E*19.)*.38+exp(-E*60.)*.9)+vec3(1.,.55,.3)*exp(-E*190.)*.9);
 float e2=abs(G);if(crack>.003)c+=min(1.,crack*3.)*(hot*(exp(-e2*11.)*.42+exp(-e2*70.)*.9)+vec3(1.,.6,.35)*exp(-e2*240.)*.8);
 c+=(h1(gl_FragCoord.xy)-.5)/170.;o=vec4(sqrt(max(c,0.)),1.);}`;
// wires here, vines there: one ribbon shaded as a round cord
const TV=`#version 300 es
in vec4 d;in vec4 e;in vec2 g;uniform vec2 asp,off,mv;out vec4 v;out vec4 w;out vec2 k,uv;void main(){v=vec4(d.w,e.xyz);w=vec4(d.z,e.w,0.,0.);k=g;vec2 P=(d.xy+off+mv*.022)/asp;uv=P*.5+.5;gl_Position=vec4(P,-d.z*.8,1.);}`;
const TF=HEAD+`in vec4 v;in vec4 w;in vec2 k,uv;out vec4 o;uniform sampler2D lamp;uniform float shade,T,flash;
void main(){float x=v.x,y=v.y,B=v.z,hot=v.w,z=sqrt(max(0.,1.-x*x)),aa=fwidth(x)*1.3,m=smoothstep(1.,1.-aa,abs(x))*w.y;if(m<.02)discard;
 if(shade>.5){o=vec4(0,0,0,m*.42*(1.-abs(x)*.6));return;}
 vec3 lt=texture(lamp,uv).rgb;lt=lt*(.35+lt)*1.15;
 float tw=sin(y*150.+x*2.2);vec3 A=vec3(.035,.085,.045)*(.55+.45*tw)*(.6+.8*z)+vec3(.10,.20,.11)*lt*(.5+z);A+=lt*.12*pow(z,8.);
 float b=n(vec2(y*34.,x*1.6+w.x*40.)),b2=n(vec2(y*11.+5.,x*3.+w.x*9.));vec2 N=k*x+vec2(b-.5,b2-.5)*.55;float up=dot(N,vec2(-.45,.80));
 float ash=smoothstep(.35,.9,up+b2*.5);vec3 V=mix(vec3(.018,.026,.036),vec3(.10,.135,.165),clamp(.35+up*.7,0.,1.)*(.45+.55*z))*(.65+.7*b);
 vec3 pale=mix(vec3(.17,.24,.30),vec3(.60,.74,.82),hot);V=mix(V,pale,ash*(.35+.45*hot));V+=vec3(.5,.7,.85)*pow(max(0.,1.-abs(x+.42)*3.),3.)*(.10+.30*hot)*b;
 float fur=pow(1.-abs(n(vec2(y*17.-w.x*8.,x*2.4+3.))*2.-1.),7.);V+=vec3(1.,.13,.05)*fur*hot*(.75+.35*sin(T*1.3-y*9.));V*=.62+.45*hot;V+=vec3(1.,.14,.08)*flash*(.03+.34*pow(abs(x),3.));V+=lt*.16*(.3+.7*z);
 o=vec4(sqrt(mix(A,V,B))*m,m);}`;
// a bulb: glass, cap and hot wire. The same shape, much larger and softer, is the light it throws on the wall
const BV=`#version 300 es
in vec2 q;in vec4 A;in vec4 B;in vec4 C;uniform vec2 asp,mv;uniform float spill;out vec2 u;out vec4 k;out vec4 w;out vec2 wp;
void main(){vec2 c=q*2.-1.;c.x=q.x*2.-1.;float s=spill>.5?spill*(.75+A.w*7.):A.w*2.6;float a=spill>.5?0.:A.z;vec2 v=c*s;vec2 P=A.xy+mv*.022+vec2(v.x*cos(a)+v.y*sin(a),-v.x*sin(a)+v.y*cos(a));if(spill<.5)P+=vec2(sin(a),cos(a))*A.w*.55;u=c*(spill>.5?1.:2.6);k=B;w=C;wp=P;gl_Position=vec4(P/asp,0.,1.);if((spill>.5?B.w+C.x:C.y+B.w)<.004)gl_Position=vec4(9.);}`;
const LF=`#version 300 es
precision highp float;in vec2 u;in vec4 k;in vec4 w;out vec4 o;void main(){float r=length(u);if(r>1.)discard;float g=pow(1.-r,2.)*(.45+.55*exp(-r*r*9.));vec3 c=(k.rgb*k.w*.30*(.25+.75*w.w)+vec3(1.,.07,.03)*w.x*.8)*g;o=vec4(c,1.);}`;
const BF=`#version 300 es
precision highp float;in vec2 u;in vec4 k;in vec4 w;out vec4 o;
void main(){float y=u.y,x=u.x,t=(y+.62)/1.62,pf=.60*pow(max(t,0.),.42)*pow(max(1.-t,0.),.58)*1.25;float aa=fwidth(x)*1.2;float gs=smoothstep(pf+aa,pf-aa,abs(x))*step(0.,t)*step(t,1.);
 float X=x/max(pf,.02),z=sqrt(max(0.,1.-X*X)),b=k.w;vec3 K=k.rgb;
 float cap=smoothstep(.25+aa,.25-aa,abs(x))*smoothstep(-1.12-aa,-1.12+aa,y)*smoothstep(-.50+aa,-.50-aa,y);
 vec3 off=K*(.10+.10*z)+.02;off=mix(off,vec3(.10,.13,.15),w.z*.75);
 vec3 lit=K*(.60+.75*z*z)+mix(K,vec3(1.,.93,.80),.72)*exp(-(x*x*26.+(y-.02)*(y-.02)*6.5))*1.5;
 vec3 c=mix(off,lit,min(1.,b));c+=vec3(.9)*exp(-((x+.17)*(x+.17)*160.+(y-.22)*(y-.22)*24.))*(.10+.30*b)*(1.-w.z*.7);
 vec3 cc=vec3(.03,.075,.04)*(1.+.8*(1.-abs(x)*4.))+K*b*.10*smoothstep(-1.1,-.5,y);cc=mix(cc,vec3(.05,.06,.07),w.z);cc*=.7+.3*step(.5,fract(y*7.));
 float r=length(u-vec2(0.,.1));vec3 h=K*(exp(-r*r*1.1)*.34+exp(-r*3.4)*.35)*b*w.w*smoothstep(2.5,1.4,r);
 float a=max(gs,cap)*w.y;vec3 col=mix(cc,c,gs)*a+h*(1.-a*.7);o=vec4(sqrt(col+1e-5)*step(.0004,a+b),a);}`;
// ash, everywhere and never landing
const AV=HEAD+`uniform vec2 asp,at,fg,mv;uniform float T,R,side,fade,px,fp,flash;out vec4 k;
float r(float a){return fract(sin(float(gl_VertexID)*12.9898+a*78.233)*43758.5453);}
void main(){float z=r(1.),big=step(.965,r(9.));vec2 v=vec2(.05*(r(2.)-.35),-.022-.05*r(3.))*(.5+z);vec2 p=vec2(r(4.),r(5.))*2.-1.;p=p*(asp+.15)+v*T+mv*(.01+.08*z+.12*big);p+=.06*vec2(sin(T*(.3+r(6.))+r(7.)*6.3),cos(T*(.25+r(8.)*.5)+r(6.)*6.3));p=mod(p+asp+.15,2.*(asp+.15))-asp-.15;
 vec2 d=p-fg;float l=length(d)+1e-3;p+=d/l*.22*exp(-l*l*9.)*fp;
 float m=smoothstep(-.12,.12,R-length(p-at));m=mix(m,1.-m,side);if(fade>=0.)m=fade;
 float tw=abs(cos(T*(.5+r(10.))+r(11.)*6.3));gl_PointSize=px*(big>.5?22.+22.*r(12.):(1.6+3.6*z*z)*(.55+.45*tw));k=vec4(mix(vec3(.50,.60,.68),vec3(1.,.5,.42),flash*.5),m*(big>.5?.10:.30+.6*z*tw));if(big>.5)k.rgb*=-1.;gl_Position=vec4(p/asp,0.,1.);}`;
const AF=`#version 300 es
precision highp float;in vec4 k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),big=step(k.r,0.),a=mix(smoothstep(1.,.3,r),smoothstep(1.,.55,r),big)*k.w;o=vec4(abs(k.rgb)*a,a);}`;
function prog(v,f){const P=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([k,s])=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.warn('Lights unavailable',gl.getShaderInfoLog(o));gl.attachShader(P,o);});
 ['q','A','B','C','d','e','g'].forEach((a,i)=>gl.bindAttribLocation(P,i,a));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))console.warn('Lights unavailable',gl.getProgramInfoLog(P));
 const u={};for(let i=0;i<gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);i++){const a=gl.getActiveUniform(P,i).name;u[a]=gl.getUniformLocation(P,a);}return{P,u};}
const pSky=prog(QV,SKY),pWall=prog(QV,WALL),pTube=prog(TV,TF),pBulb=prog(BV,BF),pLamp=prog(BV,LF),pAsh=prog(AV,AF);
const buf=()=>gl.createBuffer(),qB=buf(),sB=buf(),bB=buf(),tB=buf(),vq=gl.createVertexArray(),vb=gl.createVertexArray(),vt=gl.createVertexArray(),va=gl.createVertexArray();
const attr=(l,n,st,o,div)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,o);if(div)gl.vertexAttribDivisor(l,1);};
gl.bindVertexArray(vq);gl.bindBuffer(gl.ARRAY_BUFFER,qB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);attr(0,2,0,0);
const MB=420,bd=new Float32Array(MB*12);let NB=0;
gl.bindVertexArray(vb);gl.bindBuffer(gl.ARRAY_BUFFER,sB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);attr(0,2,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,bB);gl.bufferData(gl.ARRAY_BUFFER,bd.byteLength,gl.DYNAMIC_DRAW);[1,2,3].forEach((l,i)=>attr(l,4,48,i*16,1));
const MT=26000;let td=new Float32Array(MT*10),NT=0;
gl.bindVertexArray(vt);gl.bindBuffer(gl.ARRAY_BUFFER,tB);gl.bufferData(gl.ARRAY_BUFFER,td.byteLength,gl.DYNAMIC_DRAW);attr(4,4,40,0);attr(5,4,40,16);attr(6,2,40,32);
const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);[[10242,33071],[10243,33071],[10240,9729],[10241,9729]].forEach(([k,v])=>gl.texParameteri(gl.TEXTURE_2D,k,v));return t;},skyT=tex(),lampT=tex(),fS=gl.createFramebuffer(),fL=gl.createFramebuffer();

// ---- the figures, as single lines: bulbs sit along them and vines wind round them ----
const FIG=['M30 2C50 2 58 22 58 50S50 98 30 98S2 78 2 50S10 2 30 2','M13 22L35 4L35 98','M5 27C5 10 16 2 30 2C46 2 55 12 55 27C55 45 34 60 5 97L58 97','M6 14C12 6 20 2 30 2C45 2 53 12 53 25C53 40 42 47 25 47C44 47 57 56 57 72C57 88 46 98 29 98C17 98 8 92 3 82','M44 98L44 3L2 69L60 69','M53 3L14 3L9 46C15 39 22 36 31 36C47 36 57 48 57 66C57 86 46 98 29 98C17 98 8 92 3 83','M50 10C44 4 38 2 32 2C12 2 3 24 3 58C3 84 14 98 30 98C46 98 57 86 57 68C57 50 46 39 31 39C17 39 7 47 3 62','M3 3L57 3C40 30 28 60 24 98','M30 47C17 47 7 39 7 25C7 11 16 2 30 2C44 2 53 11 53 25C53 39 43 47 30 47C14 47 3 57 3 73C3 88 14 98 30 98C46 98 57 88 57 73C57 57 46 47 30 47','M10 90C16 96 22 98 28 98C48 98 57 76 57 42C57 16 46 2 30 2C14 2 3 14 3 32C3 50 14 61 29 61C43 61 53 53 57 38'];
const lines=FIG.map(d=>{const v=[],a=[];let x=0,y=0,cx=0,cy=0;for(const[,c,n]of d.matchAll(/([MLCS])([^MLCS]*)/g)){const q=n.trim().split(/[ ,]+/).map(Number);
 if(c==='M'||c==='L')for(let i=0;i<q.length;i+=2){v.push([q[i],q[i+1]]);x=cx=q[i];y=cy=q[i+1];}
 else for(let i=0;i<q.length;i+=c==='S'?4:6){const e=c==='S'?[2*x-cx,2*y-cy,...q.slice(i,i+4)]:q.slice(i,i+6);for(let k=1;k<=24;k++){const t=k/24,u=1-t,f=j=>u*u*u*(j?y:x)+3*u*u*t*e[j]+3*u*t*t*e[2+j]+t*t*t*e[4+j];v.push([f(0),f(1)]);}[cx,cy,x,y]=e.slice(2);}}
 const l=[0];for(let i=1;i<v.length;i++)l[i]=l[i-1]+hypot(v[i][0]-v[i-1][0],v[i][1]-v[i-1][1]);                              // evenly spaced points along it
 for(let i=0,j=1;i<=64;i++){const g=l[l.length-1]*i/64;while(j<v.length-1&&l[j]<g)j++;const f=(g-l[j-1])/(l[j]-l[j-1]||1);a.push([(v[j-1][0]+(v[j][0]-v[j-1][0])*f)/100,1-(v[j-1][1]+(v[j][1]-v[j-1][1])*f)/100]);}return a;});
let W=1,H=1,D=1,q=1,asp=[1,1],T=0,id=0,S={s:0,mx:-1e9,tilt:[0,0]};      // S: what the page says is going on
// a stroke: points with their length along, its bulbs, and how far it has grown
function stroke(pts,o){const s={pts,len:[0],id:id++,age:0,dead:-1,bulbs:[],...o};measure(s);const gap=o.gap,n=max(1,Math.round(s.L/gap));for(let i=0;i<=n;i++)if(!(o.open&&i===n))s.bulbs.push(bulb(i/n,o.size,o.time));return s;}
const bulb=(t,size,time)=>({t,size,time,h:random(),h2:random(),c:id++,v:0,a:0,va:0,x:0,y:0,g:0,out:-9});
function measure(s){const p=s.pts,l=s.len;l.length=1;for(let i=1;i<p.length;i++)l[i]=l[i-1]+hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);s.L=l[l.length-1];}
function along(s,t){const d=t*s.L,l=s.len;let i=1;while(i<l.length-1&&l[i]<d)i++;const f=(d-l[i-1])/(l[i]-l[i-1]||1),a=s.pts[i-1],b=s.pts[i],k=hypot(b[0]-a[0],b[1]-a[1])||1;return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,(b[0]-a[0])/k,(b[1]-a[1])/k];}
let time=[],deco=[],ring=null,roots=[],slots=[];
const hand=(a,L,b)=>{const p=[];for(let i=0;i<=12;i++){const r=b+(L-b)*i/12;p.push([sin(a)*r,cos(a)*r]);}return p;};
function layout(){const seen=!!ring;// wires hung across the top and bottom, and round the dial
 deco=[];const sw=(x0,y0,x1,y1,sag)=>{const p=[];for(let i=0;i<=26;i++){const t=i/26;p.push([x0+(x1-x0)*t,y0+(y1-y0)*t-sag*4*t*(1-t)]);}deco.push(stroke(p,{gap:.21,size:.050,hang:1,r:.0045,v:.020}));};
 const [ax,ay]=asp,tall=ay>ax;if(tall){const y=[ay-.10,ay-.50];sw(-ax-.1,y[0],.25,y[0]+.02,.20);sw(.25,y[0]+.02,ax+.1,y[0]-.08,.13);sw(-ax-.1,y[1]+.16,ax+.1,y[1]+.10,.22);sw(-ax-.1,-ay+.72,-.1,-ay+.60,.16);sw(-.1,-ay+.60,ax+.1,-ay+.74,.20);}
 else{sw(-ax-.1,ay-.15,-ax*.55,ay+.05,.22);sw(ax*.55,ay+.05,ax+.1,ay-.18,.22);sw(-ax-.1,-ay+.75,-1.02,-ay+.95,.2);sw(1.02,-ay+.95,ax+.1,-ay+.72,.2);}
 ringUp();if(seen)deco.concat(ring).forEach(s=>{s.age=9;});
 // vines that come in from the edges over there
 roots=[];const m=tall?13:15;for(let i=0;i<m;i++){const a=(i+.2+.6*hs(i+3))/m*2*PI,far=hypot(ax,ay)*1.05,x0=max(-ax-.06,min(ax+.06,sin(a)*far)),y0=max(-ay-.06,min(ay+.06,cos(a)*far)),b=a+(hs(i*7)-.5)*1.6,x1=sin(b)*.93,y1=cos(b)*.93,pts=[],w1=(hs(i+20)-.5)*1.1,tw=(hs(i+40)>.5?1:-1)*(.5+hs(i+50)*.9);
  for(let k=0;k<=40;k++){const t=k/40;let x,y;if(t<.72){const u=t/.72,q=u*u*(3-2*u),nx=-(y1-y0),ny=x1-x0,bw=sin(u*PI)*w1*.35+sin(u*PI*3+i)*.045;x=x0+(x1-x0)*q+nx*bw;y=y0+(y1-y0)*q+ny*bw;}else{const c=b+tw*(t-.72)/.28,r=.93+.045*sin((t-.72)*22+i);x=sin(c)*r;y=cos(c)*r;}pts.push([x,y]);}
  const s={pts,len:[0],id:id++,w:.020+.036*hs(i+9),f:hs(i)*6};measure(s);roots.push(s);}

 time=[];slots=[];shown='';}
// the dial: a wire with a bulb for each hour (Face markings) and sixty small ones that light as the seconds pass (Second hand)
let dial='';function ringUp(){dial=[S.marks,S.run].join();const was=ring;const p=[];for(let i=0;i<=120;i++){const a=i/120*2*PI,r=.90+.006*sin(a*30);p.push([sin(a)*r,cos(a)*r]);}ring=stroke(p,{gap:2*PI*.9/60,size:.024,out:1,open:1,r:.0040,v:.017});ring.bulbs.length=60;ring.bulbs.forEach((b,i)=>{b.t=i/60;b.i=i;b.size=i%5||!S.marks?.021:.046;});ring.bulbs=ring.bulbs.filter(b=>S.run||S.marks&&b.i%5===0);ring.on=S.marks||S.run;if(was)ring.age=was.age;}
let shown='';
function figures(){if(dial!==[S.marks,S.run].join())ringUp();const L=S.lines,mode=L?L.length:0,fine=L?S.weight<600:S.fine,kind=mode+(fine?'f':'b'),key=kind+(L?L.join():'');if(key===shown)return;const same=shown.startsWith(kind),k1=fine?.76:1,k2=fine?.86:1;shown=key;
 const kill=s=>{if(s.dead<0)s.dead=0;};
 if(!mode){time.forEach(kill);slots=[];time.push(stroke(hand(0,.52,.0),{gap:.098*k2,size:.060*k1,time:1,hand:'h',r:.006,v:.036*k1,n:5,amp:.044*k1}),stroke(hand(0,.80,0),{gap:.088*k2,size:.050*k1,time:1,hand:'m',r:.005,v:.029*k1,n:4,amp:.032*k1}));return;}
 const put=[];if(mode===1){const all=[...L[0]],wd=q=>q===':'?.05:q==='1'?.24:.33;let tot=all.reduce((p,q)=>p+wd(q)+.085,-.085),k=min(1.18,1.50/tot),x=-tot*k/2;const H=.56*k;all.forEach(q=>{put.push([q,x,-H/2,H]);x+=(wd(q)+.085)*k;});}
 else{[[L[0],.07],[L[1],-.69]].forEach(([s,y])=>{const wd=q=>q==='1'?.27:.38;let tot=[...s].reduce((p,q)=>p+wd(q)+.13,-.13),x=-tot/2;[...s].forEach(q=>{put.push([q,x,y,.62]);x+=wd(q)+.13;});});}
 const nx=[];put.forEach(([q,x,y,H])=>{const k=kind+q+x.toFixed(3)+y.toFixed(3),old=same&&slots.find(s=>s.k===k);if(old){nx.push(old);return;}const S={k,s:[]};
  if(q===':')for(const v of[.30,.70]){const s=stroke([[x+.03*H,y+H*v-.012],[x+.03*H,y+H*v+.012]],{gap:.1,size:.040*k1,time:1,r:.004,v:.026*k1,n:3,amp:.018*k1,open:1});S.s.push(s);}
  else{const l=lines[q],dx=q==='1'?-.10*H:0;S.s.push(stroke(l.map(p=>[x+dx+p[0]*H,y+p[1]*H]),{gap:(mode===1?.074:.084)*k2,size:(mode===1?.040:.046)*k1,time:1,r:.0045,v:(mode===1?.023:.028)*k1,n:3,amp:(mode===1?.020:.025)*k1}));}
  time.push(...S.s);nx.push(S);});
 slots.forEach(s=>{if(!nx.includes(s))s.s.forEach(kill);});if(!same)time.forEach(s=>{if(!nx.some(q=>q.s.includes(s)))kill(s);});slots=nx;}

// ---- crossing over ----
let side=0,X=null,R=-9,at=[0,0],night=0,storm=0,crack=0,flashV=0,fin=1,dip=null;const bolts=[{x:0,y:0,z:0,w:1,t:9},{x:0,y:0,z:0,w:2,t:9}];let nextB=2;
const calm=still,cross=(x,y)=>{if(X)return false;api.at=performance.now();X={t:0,from:side,far:hypot(asp[0]+abs(x),asp[1]+abs(y))};at=[x,y];return true;};
const R_=t=>{const u=max(0,t-(X.from?.25:1.25));return u<=0?-9:-.45+u*.42+u*u*.30;};
// how much of the other side is at a point (bulbs and vines use this; the wall adds a ragged edge)
const there=(x,y)=>{if(!X)return side;if(calm()){const f=ss(.5,2.5,X.t);return X.from?1-f:f;}const f=ss(-.18,.14,R-hypot(x-at[0],y-at[1]));return X.from?1-f:f;};
function home(b){if(!X)return side?0:1;const d=hypot(b.x-at[0],b.y-at[1]);if(!X.from)return X.t<d*.45+b.h*.55?1:0;return R-d>.12+b.h*1.1?1:0;}
let fg=[9,9],fp=0;
const push=(x,y,k)=>{const dx=x-fg[0],dy=y-fg[1],l=hypot(dx,dy)+1e-3,g=.11*fp*k*exp(-l*l*14);return[dx/(l+.07)*g,dy/(l+.07)*g];};
function cord(P,al0){// P: [x,y,z,radius,B,hot,along,alpha]
 const n=P.length;if(n<2||NT+n*2+4>MT)return;let first=NT>0;const put=(x,y,p,s,nx,ny)=>{const o=NT++*10;td[o]=x;td[o+1]=y;td[o+2]=p[2];td[o+3]=s;td[o+4]=p[6];td[o+5]=p[4];td[o+6]=p[5];td[o+7]=p[7];td[o+8]=nx;td[o+9]=ny;};
 for(let i=0;i<n;i++){const a=P[max(0,i-1)],b=P[min(n-1,i+1)],p=P[i];let dx=b[0]-a[0],dy=b[1]-a[1];const l=hypot(dx,dy)||1;dx/=l;dy/=l;const ax=p[0]-dy*p[3],ay=p[1]+dx*p[3],bx=p[0]+dy*p[3],by=p[1]-dx*p[3];
  if(first){const o=(NT-1)*10;td.copyWithin(NT*10,o,o+10);NT++;put(ax,ay,p,1,-dy,dx);first=false;}put(ax,ay,p,1,-dy,dx);put(bx,by,p,-1,-dy,dx);}}
function build(dt,C){NT=0;NB=0;ring.age+=dt;deco.forEach(s=>{s.age+=dt;});const slow=calm()?.25:1;
 const wire=(s,al)=>{const P=[];for(let i=0;i<s.pts.length;i++){const[x,y]=s.pts[i],B=there(x,y),w=B*.012*slow,q=push(x,y,B),gr=s.hang||s.out?B*(s.v*(.75+.5*hs(i*.37+s.id))):0;P.push([x+q[0]+w*sin(T*.6+i*.4+s.id),y+q[1]+w*cos(T*.5+i*.33),-.30,s.r*(1-B)+gr+.0004,B,0,s.len[i]+s.id,al*(s.time?1-B:1)]);}cord(P);};
 deco.forEach(s=>wire(s,1));if(ring.on)wire(ring,1);
 // the vines from the edges, growing in as the dark arrives
 for(const s of roots){const P=[];const n=s.pts.length;const grow=1;if(!X&&!side)continue;const m=grow*(n-1);for(let i=0;i<=min(n-1,floor(m)+1);i++){const t=i/(n-1),u=min(i,m)/(n-1),k=min(n-1,u*(n-1)),j=floor(k),f=k-j,a=s.pts[j],b=s.pts[min(n-1,j+1)],x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,B=there(x,y),w=.016*slow*sin(u*PI),q=push(x,y,B);
   P.push([x+q[0]+w*sin(T*.45+s.f+u*7),y+q[1]+w*cos(T*.38+s.f*2+u*6),-.5+.12*sin(u*20+s.f),s.w*(1-.72*u)*(1-ss(.86,1,u/grow))*(.86+.28*hs(i+s.id))*B+.0003,1,0,u*s.L*.7+s.id,B]);}cord(P);}
 for(const s of time){s.age+=dt;if(s.dead>=0)s.dead+=dt;if(s.hand){s.pts=hand(s.hand==='h'?S.ha:S.ma,s.hand==='h'?.52:.80,0);measure(s);}
  const gone=s.dead>=0,wa=(gone?1-ss(.8,2.4,s.dead):ss(0,.8,s.age));wire(s,wa);
  const mid=along(s,.5),B0=there(mid[0],mid[1]);if(B0>.01){const g=(gone?1-ss(0,2.6,s.dead):ss(.2,3.2,s.age))*B0,N=max(6,Math.round(s.L/.024));
   for(let k=0;k<s.n;k++){const P=[],ph=k/s.n*2*PI+s.id,fr=9+2.5*hs(k+s.id),rv=hs(k*3+s.id*.7)>.5&&!s.hand,over=.02+.05*hs(k*5+s.id),gk=g*(1-.12*hs(k+9));if(gk<.03)continue;const m=max(2,Math.round(N*gk));
    for(let i=0;i<=m;i++){const u=i/m*gk*(1+(gk>.85?over:0)),t=rv?1-u:u,[x,y,tx,ty]=along(s,max(0,min(1,t))),ex=max(0,t-1,-t)*s.L*(t<0?-1:1),d=t*s.L,w=sin(d*fr*2.4+ph+.35*sin(T*.5*slow+d*5)),z=cos(d*fr*2.4+ph),am=s.amp*(.75+.4*sin(d*13+k*2))*(s.hand==='h'?1:1),q=push(x,y,1),cu=max(0,u/gk-.93)*(k%2?1:-1)*.35;
     P.push([x-ty*(w*am+cu*s.L*.6)+tx*ex+q[0],y+tx*(w*am+cu*s.L*.6)+ty*ex+q[1],.12+z*.16,s.v*(.62+.5*hs(k*2+s.id+3))*(1-.75*ss(.70,1,u/gk))*(.88+.24*hs(i*1.3+k))+.0004,1,1,d*.9+k*3+s.id,min(1,B0*2)]);}
    cord(P);}
   // a few loose curls
   if(s.L>.2)for(let k=0;k<(s.hand?3:2);k++){const t0=.15+.7*hs(k*11+s.id),[x,y,tx,ty]=along(s,t0),sd=hs(k+s.id*3)>.5?1:-1,P=[],l=(.07+.08*hs(k+s.id*5))*ss(.4,1,g);if(l<.01)continue;let a=atan2(tx*sd,-ty*sd)+.5*sin(T*.5*slow+k),X_=x,Y_=y;for(let i=0;i<=10;i++){P.push([X_,Y_,.02,.0085*(1-i/10.5),1,.35,i*.02+k,B0]);X_+=cos(a)*l/10;Y_+=sin(a)*l/10;a+=sd*(.10+.045*i);}cord(P);}}}
 time=time.filter(s=>s.dead<3.2);
 // the bulbs
 const sec=S.s;const lamp=(s,b,i)=>{let[x,y,tx,ty]=along(s,b.t),a;if(b.i!==undefined){const q=b.i/60*2*PI;a=q+(b.i%5?0:.0);x=sin(q)*.905;y=cos(q)*.905;}else if(s.hang)a=PI+(b.h-.5)*.7;else a=atan2(tx,ty)+(b.h-.5)*.75;
  b.x=x;b.y=y;const B=there(x,y);let on=home(b),lvl=1;if(s.dead>=0)on*=s.dead<.15+b.h*1.5?1:0;else on*=s.age>.5+b.h*1.7?1:0;
  if(b.i!==undefined){const back=(sec-b.i+60)%60,run=back<1?ss(0,.25,back):exp(-(back-1)*.75);lvl=(S.run?run*1.05:0);if(S.marks&&b.i%5===0)lvl=.42+.75*lvl;if(S.spw>0){const q=S.hsp-.5-(b.i/5||12)*.45;lvl+=(b.i%5?0:1.1)*exp(-q*q*6);}}   // as the hour comes, twelve bulbs flare in turn
  else if(s.hang)lvl=.62+.12*sin(T*.7+b.h*20);else lvl=1.02+.05*sin(T*1.1+b.h*30)+.22*(S.pu||0);
  if(dip&&dip.h===floor(b.h2*7)&&!s.time)lvl*=dip.v;
  // put out by a drag; each comes back in its own time, with a flicker
  if(b.out>-1)b.out-=dt;if(b.out>0)on=0;
  let tg=on*lvl;const df=abs(tg-b.v);if(!calm()&&df>.35&&(X||s.dead>=0||s.age<4||b.out>-1&&b.out<=0))tg*=hs(floor(T*11)+b.c)>.42?1:.12;b.v+=(tg-b.v)*min(1,dt*(calm()?2.2:b.i%5?16:15));
  // over there the dead bulbs glimmer near your finger
  const dx=x-fg[0],dy=y-fg[1],gl_=fp*B*exp(-(dx*dx+dy*dy)*11)*(.6+.4*sin(T*9+b.h*40));b.g+=(gl_-b.g)*min(1,dt*7);
  b.va+=(-b.a*46-b.va*2.4)*dt+(calm()?0:.4*(random()-.5)*dt);b.a+=b.va*dt;
  const c=C[(b.i!==undefined?b.i/5|0||0:b.c)%C.length],br=b.v*(1-B)+b.g*1.1,al=(s.time?(1-B)*(s.dead>=0?1-ss(1.2,2.4,s.dead):ss(0,.6,s.age)):1);
  const heat=s.time?B*(s.dead>=0?1-ss(0,2.2,s.dead):ss(1,3.2,s.age))*(s.hand?.24:.16)*(1+.18*sin(T*.9+b.h*3)+.5*(S.pu||0)):0,q=push(x,y,B);
  if(NB<MB)bd.set([x+q[0],y+q[1],a+b.a,b.size*(s.time?1:1-.12*B),c[0],c[1],c[2],br,heat,al,B,s.time?(S.lines?.34:.62):1],NB++*12);};
 deco.forEach(s=>s.bulbs.forEach((b,i)=>lamp(s,b,i)));ring.bulbs.forEach((b,i)=>lamp(ring,b,i));time.forEach(s=>s.bulbs.forEach((b,i)=>lamp(s,b,i)));
 gl.bindBuffer(gl.ARRAY_BUFFER,bB);gl.bufferSubData(gl.ARRAY_BUFFER,0,bd,0,NB*12);gl.bindBuffer(gl.ARRAY_BUFFER,tB);gl.bufferSubData(gl.ARRAY_BUFFER,0,td,0,NT*10);}
// ---- what's happening ----
function strike(p){const b=bolts[bolts[0].t>bolts[1].t?0:1];b.t=0;b.p=p;b.x=(random()*2-1)*asp[0]*.8;b.y=asp[1]*(.25+.6*random());b.w=random()*90;}
function step(dt,s){S=s;T+=dt;if(!side&&!X&&T>2e4)T=0;figures();
 // the hour: the crack opens through the minute before, and heals through the one after
 crack=s.spw>0?ss(-56,-3,s.hsp)*(1-ss(5,54,s.hsp))*(calm()?1:1+.04*sin(T*2.2)):0;
 // midnight: over there from twelve seconds before to ten after, then home
 const mid=s.mx>=-12&&s.mx<10;storm=ss(-9,-2,s.mx)*(1-ss(6,12,s.mx));if(mid)night=1;
 if(night&&!X){if(mid){if(!side)cross(0,0);}else{if(side)cross(0,0);night=0;}}
 if(X){X.t+=dt;api.at=performance.now();R=calm()?-9:R_(X.t);fin=ss(-.4,0,R)*(1-ss(X.far-.1,X.far+.6,R));if(calm()?X.t>2.6:R>X.far+.75){side=1-X.from;X=null;R=-9;nextB=min(nextB,1);}}
 const B=X?1:side;nextB-=dt*(1+storm)*B;if(nextB<0){strike(.7+.5*random());nextB=4+6*random();}      // never more than one every two seconds
 flashV=0;for(const b of bolts){b.t+=dt;const t=b.t;b.z=(calm()?.45*ss(0,1.2,t)*(1-ss(1.2,3.4,t)):ss(0,.06,t)*exp(-t*3.2)+.75*ss(.34,.42,t)*exp(-max(0,t-.38)*2.1))*(b.p||0);if(b.z<.004)b.z=0;flashV=max(flashV,b.z);}
 if(B&&flashV>.05)api.at=performance.now();                                                            // lightning gets every frame
 if(!dip){if(random()<dt/14)dip={h:random()*7|0,t:0,v:1};}else{dip.t+=dt;dip.v=1-.75*ss(0,.25,dip.t)*(1-ss(.9,1.6,dip.t));if(dip.t>1.7)dip=null;}   // now and then a few bulbs dim, and come back
 if(performance.now()-held>80)fp=max(0,fp-dt*.7);gone+=dt;}
let held=-1e9,gone=0;
let sw,sh,lw,lh;
function draw(C,s){S=s;build(gone,C.bulbs);gone=0;const B=X?1:side,fade=calm()&&X?there(0,0):-1,mv=s.tilt;
 const set=(p,o={})=>{gl.useProgram(p.P);const V={asp,T,at,R,side:X?X.from:side,fade,crack,storm,flash:flashV,fin,both:X&&fade<0?1:0,glow:flashV,fg,fp,mv,px:D*q*min(W,H)/390,L1:[bolts[0].x,bolts[0].y,bolts[0].z,bolts[0].w],L2:[bolts[1].x,bolts[1].y,bolts[1].z,bolts[1].w],off:[0,0],shade:0,spill:0,paper:C.paper,sprigs:C.sprig,stripe:C.stripe,...o};for(const k in p.u){const l=p.u[k],v=V[k];if(k==='sky')gl.uniform1i(l,1);else if(k==='lamp')gl.uniform1i(l,0);else if(Array.isArray(v))gl['uniform'+v.length+'fv'](l,v);else if(v!==undefined)gl.uniform1f(l,v);}};
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);
 if(B||crack>.002){gl.bindFramebuffer(gl.FRAMEBUFFER,fS);gl.viewport(0,0,sw,sh);gl.bindVertexArray(vq);set(pSky);gl.drawArrays(gl.TRIANGLES,0,3);}
 gl.bindFramebuffer(gl.FRAMEBUFFER,fL);gl.viewport(0,0,lw,lh);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(vb);set(pLamp,{spill:.62});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,NB);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,lampT);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,skyT);
 gl.bindVertexArray(vq);set(pWall);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(vt);set(pTube,{shade:1,off:[.012-mv[0]*.022,-.020-mv[1]*.022]});gl.drawArrays(gl.TRIANGLE_STRIP,0,NT);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);set(pTube);gl.drawArrays(gl.TRIANGLE_STRIP,0,NT);gl.disable(gl.DEPTH_TEST);
 gl.bindVertexArray(vb);set(pBulb);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,NB);
 if(B){gl.bindVertexArray(va);set(pAsh);gl.drawArrays(gl.POINTS,0,Math.round(330*min(1.8,asp[0]*asp[1]/2.16)));}}
function size(){const k=D*q;cv.width=Math.round(W*k);cv.height=Math.round(H*k);sw=Math.ceil(cv.width/3);sh=Math.ceil(cv.height/3);lw=Math.ceil(cv.width/5);lh=Math.ceil(cv.height/5);
 [[skyT,fS,sw,sh],[lampT,fL,lw,lh]].forEach(([t,f,w,h])=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);});gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
// ---- touch ----
const place=(x,y)=>{const m=min(W,H)/2;return[(x-W/2)/m,(H/2-y)/m];};
function brush(x,y,vx,vy,x0,y0){fg=[x,y];fp=min(1,fp+.25);const lx=x-x0,ly=y-y0,l2=lx*lx+ly*ly||1;for(const s of[...deco,ring,...time])for(const b of s.bulbs){const u=max(0,min(1,((b.x-x0)*lx+(b.y-y0)*ly)/l2)),dx=b.x-x0-lx*u,dy=b.y-y0-ly*u,d2=dx*dx+dy*dy,g=exp(-d2*45);  // anywhere along the stretch, so a quick drag misses none
 if(d2<.036&&there(b.x,b.y)<.5)b.out=2.6+2.6*b.h;if(g>.02)b.va+=(vx*cos(b.a)-vy*sin(b.a))*g*2.2*(s.hang?-1:1);}}
const api={canvas:cv,at:-1e9,lost:false,step,draw,strike,
 resize(w,h,d){W=w;H=h;D=d;const m=min(W,H);asp=[W/m,H/m];size();layout();},
 ease(){if(q<.6)return false;q*=.8;size();return true;},                                                // a device that can't keep up: a softer picture
 cross(x,y){if(S.mx>=-60&&S.mx<14)return false;return cross(...place(x,y));},                            // one at a time, and not while midnight has the clock
 stir(x0,y0,x1,y1,t){const a=place(x0,y0),b=place(x1,y1),g=max(.008,t),v=i=>max(-4,min(4,(b[i]-a[i])/g));api.at=held=performance.now();brush(b[0],b[1],v(0),v(1),a[0],a[1]);},
 get side(){return side;},get crossing(){return X?X.t:-1;},get now(){return{crack,storm,flash:flashV,bulbs:NB,cords:NT};}};
cv.addEventListener('webglcontextlost',()=>{api.lost=true;});       // the page makes a new one
return api;};
