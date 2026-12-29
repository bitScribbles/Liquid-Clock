// Sand (1.23.0): the clock drawn in moving sand, as an alternative to the liquid. index.html decides when it runs and
// what it shows; this file only knows about grains. It has its own canvas and WebGL 2 context.
//
// Every grain is a real particle: a vertex shader moves it (transform feedback) and another draws it. The plate "sounds a
// note", a pattern of plane waves and rings, and the grains are shaken towards the lines where the plate is still, as sand
// is on a Chladni plate. The time is grains too: each has a place in the hands or figures and walks back to it. How deep
// the sand lies is added up on a coarse height map, which gives the light, the shadows and how heaps slide.
// Lengths are in clock radii (1 = the hands' minute ring), y up. ext is half the screen.
window.makeSand=function(calm){
const c=document.createElement('canvas');c.id='sand';
const gl=c.getContext('webgl2',{antialias:false,alpha:false});if(!gl)return null;
const F16=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');
const NMAX=260000,N0=170000,A0=390*844;              // grains: 170,000 on a phone's screen, more (and larger) on bigger ones
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec2 ext;uniform float nn,ringOn,runOn,ny,dots;uniform uvec2 mks;   // ny: New Year is playing; mks: which of the 60 markings are there then
uint hs(uint x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
float rn(uint i,uint k){return float(hs(i*1664525u+k*1013904223u))/4294967295.;}   // a grain's own random numbers
// what a grain is for: 0 the plate, 1 the hands or figures, 2 the ring, 3 the seconds. Unused ring or seconds join the plate.
int mark(uint i){float n=floor(rn(i,2u)*84.);return int(n>=60.?floor((n-60.)/2.)*5.:n);}
bool lit(uint i){int m=mark(i);return((m<30?mks.x>>uint(m):mks.y>>uint(m-30))&1u)==1u;}   // dots: with figures, a heap for each second, those lit are pale
int role(){float f=float(gl_VertexID)/nn;if(ny>.5&&f>=.95&&f<.99){int m=mark(uint(gl_VertexID));return((m<30?mks.x>>uint(m):mks.y>>uint(m-30))&1u)==1u?2:0;}if(dots>.5&&(f>=.97&&f<.99||f>=.82&&f<.845))return 2;return f<.87?0:f<.97?1:f<.99?(ringOn>.5?2:0):(runOn>.5?3:0);}
float lag(uint i){return rn(i,33u)<.3?.07*rn(i,3u):min(-log(1.-.995*rn(i,3u))*.24,1.3);}   // how far behind the seconds' head a grain runs: a third in its heap, many close up, ever fewer behind
`;
// A strike (1.28.0), as a hammer on an anvil: from the point tapped, lava runs out to the edges, then draws back to it, and
// the sand settles into a new note behind it. stk: where, seconds since, how far the furthest corner is (0: no strike).
const OUT=1.4,HOLD=.4,BACK=3.2,STRIKE=OUT+HOLD+BACK;
const LAVA=`uniform vec4 stk;
float lavaR(){float t=stk.z;if(t<${OUT}){float x=1.-t/${OUT};return stk.w*(1.-x*x);}float x=clamp((t-${OUT+HOLD})/${BACK},0.,1.);return stk.w*(1.-x*x*(3.-2.*x));}   // how far the lava reaches now
float lavaD(vec2 p){vec2 q=p-stk.xy;float d=length(q),a=atan(q.y,q.x+1e-5);return d*(1.+.07*sin(3.*a+1.)+.05*sin(7.*a+4.*d)+.03*sin(13.*a-5.*d));}   // its edge is ragged
`;
const SIM=COMMON+LAVA+`in vec4 s;out vec4 o;
uniform vec3 kik;uniform float dt,jit,ord,ha,ma,sa,dig,wid;uniform uint fr;
uniform vec4 m0,m1;                     // the note: folds, wave number, share of plain rings, turn; and the one a strike leaves
uniform vec2 spin;                      // on the hour: seconds from the hour, how strongly
uniform vec4 gath;                      // midnight: how drawn in (0-1), how strongly, turn, held still
uniform vec4 fing;uniform vec2 ebx;uniform sampler2D hgt,pts,edg;
float seg(vec2 p,float a,float t,float len,out vec2 dir){vec2 d=vec2(sin(a),cos(a));vec2 q=p-d*clamp(dot(p,d),-t,len);float l=max(length(q),1e-4);dir=q/l;return l;}
float ramp(float d){return d<=0.?0.:d<3.?d*d/6.:d-1.5;}
float twist(float r,float t){float rr=min(r/1.04,1.),th=spin.y*.075*(1.-.45*rr)*ramp(60.-60.*rr+min(t,0.));   // as the liquid's spin: out from the
 if(t>0.){float e=clamp((t-35.*(1.-rr))/25.,0.,1.);th*=1.-e*e*(3.-2.*e);}return th;}                          // centre before the hour, back in after
void main(){uint id=uint(gl_VertexID);int ro=role();
 vec2 p=s.xy,v=vec2(0);float a=rn(id,1u),b=rn(id,2u),e=rn(id,3u),r=max(length(p),1e-3),shake=.12/sqrt(max(dt,.004)),rad=ny>.5?1.10:dig>.5?1.12:1.06;
 vec4 md=m0;float od=ord,jt=jit,hit=0.;vec2 away=vec2(0);
 if(stk.w>0.){float R=lavaR(),d=lavaD(p);bool back=stk.z>${OUT};away=(p-stk.xy)/max(length(p-stk.xy),1e-3);
  hit=(d-R)/.16;hit=exp(-hit*hit)*(back?-1.1*smoothstep(0.,.35,stk.z-${OUT}):3.8);   // the front throws the sand out, then drags it a little way back
  if(d<R){jt+=.9;od*=.25;}else if(back){md=m1;od+=.9;}}                       // in the lava it churns; behind it, the new note
 float ang=6.2831853*rn(id,fr*7u+11u);vec2 rd=vec2(cos(ang),sin(ang))*sqrt(rn(id,fr*7u+12u));
 if(ro==0){
  vec2 l=p;float th=0.,tr=0.;
  if(spin.y>0.){th=twist(r,spin.x);tr=(twist(r+.01,spin.x)-th)/.01;float cs=cos(th),sn=sin(th);l=mat2(cs,-sn,sn,cs)*p;   // the note, turned
   v+=vec2(-p.y,p.x)*(twist(r,spin.x+.1)-th)/.1;}
  float ps=0.;vec2 g=vec2(0);
  for(int j=0;j<8;j++){if(float(j)>=md.x)break;float t=6.2831853*float(j)/md.x+md.w;vec2 k=vec2(cos(t),sin(t))*md.y;float h=dot(k,l);ps+=cos(h);g-=sin(h)*k;}
  ps/=sqrt(md.x);g/=sqrt(md.x);ps=mix(ps,1.2*cos(md.y*r),md.z);g=mix(g,-1.2*sin(md.y*r)*md.y*l/r,md.z);
  if(spin.y>0.){float cs=cos(th),sn=sin(th),dq=dot(g,vec2(-l.y,l.x));g=mat2(cs,sn,-sn,cs)*g-p/r*tr*dq;}
  vec4 fg=dig>.5?texture(edg,p/ebx*.5+.5):vec4(9,0,0,0);          // the figures: how far their outline is, and which way is out
  if(dig>.5){float x=clamp((.17-fg.x)/.15,0.,1.),k=x*x*(3.-2.*x),q=(fg.x-.035)*md.y*.8;   // the note bends to them: a still line runs round
   g=mix(g,fg.yz*md.y*.8,k)-fg.yz*(q-ps)*6.*x*(1.-x)/.15;ps=mix(ps,q,k);}                // the outline, and the pattern's own lines run into it
  float c0=(rn(id,8u)+rn(id,9u)-1.)*(rn(id,10u)<.07?1.5:.42),pc=ps-c0;   // each grain rests at its own small distance from the still line
  vec2 w=-od*pc*g/(md.y*(.16+pc*pc))*(.5+e);
  float wl=length(w);w*=min(1.,1.4/max(wl,1e-4));
  w+=rd*jt*min(1.,.12+abs(ps))*shake;
  float mg=rn(id,14u)*rn(id,15u);                                  // a clear margin round the hands or figures, and round the ring
  if(dig<.5){vec2 d1,d2;float x=seg(p,ha,.12,.6,d1)-.05-.07*wid-.1*mg,y=seg(p,ma,.14,.95,d2)-.05-.05*wid-.1*mg,z=r-.12-.12*wid-.1*mg;
   w+=d1*clamp(-x*22.,0.,1.5)+d2*clamp(-y*22.,0.,1.5)+p/r*clamp(-z*22.,0.,1.5);}
  else w+=fg.yz*clamp((.05*mg-fg.x)*22.,0.,1.5);
  if(ringOn+runOn>.5){float rb=r-rad,wk=0.;
   if(runOn>.5){float bh=mod(sa-atan(p.x,p.y)+.05,6.2831853);wk=smoothstep(0.,.12,bh)*exp(-bh*2.6)*exp(-rb*rb*70.)*(1.-gath.y);}
   w+=p/r*(rb<0.?-1.:1.)*clamp((.045+.03*mg-abs(rb))*22.,0.,1.1)*(1.-wk);
   w=mix(w,(vec2(p.y,-p.x)*.10-p*rb*(3.+4.*a))/r+rd*shake*.5,wk*step(b,.55));}   // the seconds draw the sand beside them in behind, and it wanders back after
  if(gath.y>0.){vec2 h=vec2(rn(id,41u),rn(id,42u))*2.-1.;float f=max(abs(h.x),abs(h.y));   // midnight: every grain is drawn, turning, to its place in one heap
   vec2 hm=mix(h*ext,normalize(h)*f*1.7,smoothstep(0.,.35,gath.x));   // (the screen's shape first becomes a disc)
   float hl=max(length(hm),1e-3),R=mix(hl,.52*sqrt(e)*(.35+.65*f),gath.x),q=atan(hm.y,hm.x);
   q+=gath.z*(1.-.45*f)+gath.x*(1.-gath.x)*1.3*sin(3.*q+7.*f);           // in three trailing arms on the way
   vec2 tg=vec2(cos(q),sin(q))*R-p;float L=length(tg);w=mix(w,tg*min(1.8,3./max(L,1e-3)),gath.y);}
  v+=w;
  vec2 q=p/ext*.5+.5,px=1./vec2(textureSize(hgt,0));               // too steep, and it slides down
  vec2 gh=vec2(texture(hgt,q+vec2(px.x,0)).x-texture(hgt,q-vec2(px.x,0)).x,texture(hgt,q+vec2(0,px.y)).x-texture(hgt,q-vec2(0,px.y)).x);
  v-=gh*smoothstep(1.6,4.,texture(hgt,q).x)*.05*(1.-gath.y);
  v*=1.-gath.w;
 }else{vec2 tg;float w=a+rn(id,4u)-1.;
  if(ro==1){
   if(dig>.5)tg=texelFetch(pts,ivec2(int(id)%256,(int(id)/256)%64),0).xy+(vec2(a,b)-.5)*.008;
   else{bool hr=b<.47;float t=hr?ha:ma,L=hr?.6:.95,l=mix(hr?-.1:-.13,L,e),u=clamp(l/L,0.,1.),wd=wid*(hr?.062:.046)*(1.-.35*u*u);
    if(rn(id,5u)<.09){float q=6.2831853*a;tg=vec2(cos(q),sin(q))*sqrt(e)*(.03+.045*wid);}
    else tg=vec2(sin(t),cos(t))*l+vec2(cos(t),-sin(t))*w*wd*(rn(id,31u)<.12?1.7:1.);}}
  else if(ro==2){float n=floor(b*84.),t=n,rr=.014,q=6.2831853*a;if(n>=60.){t=floor((n-60.)/2.)*5.;rr=.03;}   // a little pile a minute, bigger every five
   float k=dig>.5?6.2831853*b:t*.10471976;if(ny+dots>.5)k=t*.10471976;tg=vec2(sin(k),cos(k))*rad+vec2(cos(q),sin(q))*sqrt(e)*(ny>.5?rr*(rr>.02?1.15:1.4):dots>.5?rr*(rr>.02?1.:1.2)*(lit(id)?1.:.8):dig>.5?.013:rr*(.6+.4*wid));}
  else{float bk=lag(id),k=sa-bk,q=6.2831853*a,sp=(.023+.034*bk)*sqrt(-log(1.-.99*b))*(rn(id,31u)<.15?2.2:1.);   // the seconds: a loose little heap that runs round, its trail
   tg=vec2(sin(k),cos(k))*(rad+.05*min(bk,.6)*sin(k*7.+2.*sin(k*3.)))+vec2(cos(q),sin(q))*sp;}                   // wandering, thinning and spreading until it's lost in the sand
  vec2 d=tg-p;v=d*(ro==3?mix(8.,2.,min(1.,lag(id)*1.6)):1.6+3.*rn(id,6u))+vec2(-d.y,d.x)*1.2*smoothstep(.05,.5,length(d))+rd*(jit*.10+.004)*shake;}
 if(ny>.5){if(ro==1||ro==2)v*=kik.y;v+=(p/r*(.55+.9*b)*kik.z+rd*1.1)*kik.x*(ro==2?.12:ro==1?1.:.75*exp(-r*.8*kik.z));}   // the beat: a blow from under the plate throws the sand up and out, then it hurries to its next place
 v+=away*hit*(ro==0?.55+.9*b:.35+.3*b);
 vec2 fd=p-fing.xy;v+=fing.zw*exp(-dot(fd,fd)*32.);
 vec2 vel=mix(s.zw,v,1.-exp(-dt*9.));
 if(ro==0)vel*=1.-gath.w;
 p+=vel*dt;vec2 lim=ext+.06;p=clamp(p,-2.*lim,2.*lim);
 if(abs(p.x)>lim.x){p.x=sign(p.x)*2.*lim.x-p.x;vel.x=-vel.x;}if(abs(p.y)>lim.y){p.y=sign(p.y)*2.*lim.y-p.y;vel.y=-vel.y;}
 o=vec4(p,vel);}`;
const NOF=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(0);}`;
const SPV=COMMON+`in vec4 s;void main(){gl_Position=vec4(s.xy/ext,0,1);gl_PointSize=2.;}`;
const SPF=`#version 300 es
precision highp float;uniform float amt;out vec4 o;void main(){o=vec4(amt);}`;
const QV=`#version 300 es
in vec4 s;out vec2 uv;void main(){uv=s.xy*.5+.5;gl_Position=vec4(s.xy,0,1);}`;
const BLF=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D hgt;uniform vec2 d;out vec4 o;
void main(){o=texture(hgt,uv)*.3334+(texture(hgt,uv+d)+texture(hgt,uv-d))*.2222+(texture(hgt,uv+2.*d)+texture(hgt,uv-2.*d))*.1111;}`;   // even weights in three: a blur that never turns a ripple upside down (until 1.30.1 it did, and ridges grew ribs on big screens)
const PLF=`#version 300 es
precision highp float;in vec2 uv;uniform vec2 ext;uniform sampler2D hgt;uniform vec3 plate;${LAVA}uniform float lite,deep;uniform vec2 tl;out vec4 o;   // lite: a dark plate, lit from the top left; tl: the tilt, which moves the light
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=(uv*2.-1.)*ext,l=(vec2(-.030,.036)+tl*.034)*(1.+.9*deep)/ext*.5,m=p-vec2(-.5,.9)-tl*.7;float sd=0.;
 for(int i=1;i<=8;i++)sd+=texture(hgt,uv+l*float(i)*.25).x*(.55-.05*float(i))*.923;   // shadows of the heaps
 vec3 c=plate*(1.+lite*((1.5+1.*deep)*exp(-dot(m,m)*.35)-.25+.25*deep))*(1.+(h(gl_FragCoord.xy*.01)-.5)*mix(.03,.22,lite));
 c*=1.-min(.62+.16*deep,sd*(.2+.06*deep))*mix(.55+.2*deep,1.,lite);
 if(stk.w>0.){float R=lavaR(),d=lavaD(p),in_=smoothstep(.02,-.05,d-R);vec2 q=p*4.2,u=q+1.5*vec2(vn(q*.8+stk.z*.6),vn(q*.8+7.-stk.z*.5));
  float r1=max(0.,1.-abs(2.*vn(u)-1.)),r2=max(0.,1.-abs(2.*vn(u*2.3+3.)-1.)),heat=max(.7*pow(r1,5.)+.55*pow(r2,6.)*r1+.16*r1,0.);   // a dark skin, split by bright cracks,
  heat+=.8*exp(-max(R-d,0.)/.22)+.35*exp(-dot(p-stk.xy,p-stk.xy)*1.6);                                      // hottest at its edge and where the hammer fell
  vec3 lv=vec3(.10,.012,.004)+vec3(1.05,.20,.02)*smoothstep(.02,.55,heat)+vec3(.1,.50,.06)*smoothstep(.35,1.,heat)+vec3(0.,.2,.4)*smoothstep(.9,1.5,heat);
  c=mix(c,lv*(1.-min(.45,sd*.12)),in_);
  float gw=exp(-max(d-R,0.)/.16)*(1.-in_)*.55*smoothstep(0.,.25,R);c=lite>.5?c+vec3(1.,.32,.05)*gw:mix(c,vec3(1.,.45,.12),gw);      // its glow on the plate ahead
  c+=vec3(1.,.9,.7)*exp(-dot(p-stk.xy,p-stk.xy)*7.)*exp(-stk.z*7.);}                // the blow
 o=vec4(c,1);}`;
const GRV=COMMON+LAVA+`in vec4 s;uniform sampler2D hgt;uniform float size,lite,deep,para;uniform vec2 tl;uniform vec3 g0,g1,g2,g3,gh,gs;out vec3 col;
void main(){uint id=uint(gl_VertexID);int ro=role();vec2 p=s.xy,q=p/ext*.5+.5,px=1.3/vec2(textureSize(hgt,0));
 vec2 gr=vec2(texture(hgt,q+vec2(px.x,0)).x-texture(hgt,q-vec2(px.x,0)).x,texture(hgt,q+vec2(0,px.y)).x-texture(hgt,q-vec2(0,px.y)).x);
 vec2 fac=vec2(rn(id,21u),rn(id,22u))-.5;                          // every grain faces its own way
 vec3 n=normalize(vec3(-gr*(.75+.75*deep)+fac*.75,1.)),L=normalize(vec3(vec2(-.62,.68)+tl*.75,.55-.12*deep));
 float df=max(dot(n,L),0.),sp=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.),24.);
 float z=fract(.5+.5*sin(p.x*1.9+sin(p.y*1.3)*1.4)*.8+.55*(rn(id,23u)-.5)+p.y*.17);   // colours lie in drifts
 vec3 pl=z<.42?g0:z<.68?g1:z<.88?g2:g3,c=ro==3?mix(mix(gs,gh,.15*lite),pl,smoothstep(-.12,.12,lag(id)*1.5+.02-rn(id,24u)*.8)):ro==2&&dots>.5&&!lit(id)?pl*.8:ro>0?mix(gh,g0,.25*rn(id,24u)*lite):pl;
 c*=mix(.72+.42*df,mix(.20,ro>0?.2:.08,deep)+(1.25+.35*deep)*df,lite)*(.8+.4*rn(id,25u))*(ro>0?1.12:1.);
 float gl=step(.7-.2*deep,rn(id,26u));c+=sp*gl*mix(.12,.55,lite)*(1.+1.6*deep)*vec3(1.,.93,.78);      // a few glint
 float hh=texture(hgt,q).x;
 if(deep>.5){float sh=0.;vec2 l=(vec2(-.030,.036)+tl*.034)*1.6/ext*.5;                 // Deep: a heap's shadow falls on the sand behind it too
  for(int i=1;i<=4;i++)sh=max(sh,texture(hgt,q+l*float(i)*.35).x-hh-.12*float(i));c*=1.-min(.6,sh*.45)*(ro>0?.5:1.);}
 if(stk.w>0.){float R=lavaR(),d=lavaD(p),in_=smoothstep(.02,-.05,d-R),em=stk.z>${OUT}?exp(-max(d-R,0.)/.3)*smoothstep(0.,.2,R):0.,e=rn(id,29u);   // grains glow in it, and for a moment after
  vec3 hot=mix(vec3(.55,.09,.01),vec3(1.,.72,.25),e*e);c=ro==0?mix(c,hot,max(in_*.85,em*.75*e)):mix(c,vec3(1.,.96,.84)*(.8+.3*df),in_*mix(.9,.6,lite));}   // the time turns white-hot, so it's always clear
 p+=tl*para*(ro>0?.055:.014*min(hh,2.5));                          // Parallax: higher sand shifts further, and the time furthest
 col=c;gl_Position=vec4(p/ext,0,1);gl_PointSize=size*(.85+.75*rn(id,27u)*rn(id,28u)+(ro>0&&ro<3?.12:0.)+.5*deep*gl*smoothstep(.35,.8,sp));}`;
const GRF=`#version 300 es
precision highp float;in vec3 col;out vec4 o;void main(){o=vec4(col,1);}`;
function prog(vs,fs,tf){const p=gl.createProgram();
 for(const[t,x]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(t);gl.shaderSource(s,x);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'sand shader');gl.attachShader(p,s);}
 gl.bindAttribLocation(p,0,'s');if(tf)gl.transformFeedbackVaryings(p,['o'],gl.SEPARATE_ATTRIBS);gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'sand program');
 const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n);}return{p,u};}
const sim=prog(SIM,NOF,1),spl=prog(SPV,SPF),blur=prog(QV,BLF),plate=prog(QV,PLF),grain=prog(GRV,GRF);
const vao=(b,n)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,n,gl.FLOAT,false,0,0);return v;};
const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const quad=vao(qb,2);
const B=[0,1].map(()=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,NMAX*16,gl.DYNAMIC_COPY);return{b,v:vao(b,4)};});
const tfo=gl.createTransformFeedback(),pT=gl.createTexture(),eT=gl.createTexture();
let ext=[1,1],N=N0,gsz=1,q=1,hw=1,hh=1,T=[],seed=null,age=0,fr=1,D=1,area=A0,fing=[0,0,0,0],stk=[0,0,0,0],bump=0,settle=9,busy=false,R=1,W=1,H=1;
function param(f){for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);}
function target(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 if(F16)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,hw,hh,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,hw,hh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 param(gl.LINEAR);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return{t,f};}
function count(){N=Math.round(Math.max(110000,Math.min(NMAX,N0*area/A0))*q);gsz=Math.max(.8,Math.sqrt(area/A0*N0/N));}   // fewer grains are larger, so the heaps look as full
// ---- the figures: a place for each grain. When the time changes, grains already standing in the new figures stay put ----
let laid='',inOld=null,old=null,aOld=0,ebx=[1,1];
function figures(lines,weight){const big=lines.length===1&&lines[0].length<3,key=lines.join('|')+weight;if(key===laid)return;const fresh=!laid;laid=key;
 const st=lines.length>1,box=st||big?[.8,.8]:[1.18,.52],w=Math.round(box[0]*600),h=Math.round(box[1]*600),k=document.createElement('canvas');k.width=w;k.height=h;
 const x=k.getContext('2d',{willReadFrequently:true}),font=f=>x.font=`${weight} ${f}px "Space Grotesk",-apple-system,system-ui,sans-serif`;
 let fs=big?500:st?262:236;font(fs);const tw=Math.max(...lines.map(l=>x.measureText(l).width)),mx=w*(big?.96:st?.8:.84);if(tw>mx)font(fs*=mx/tw);
 x.textAlign='center';x.fillStyle='#fff';lines.forEach((l,i)=>x.fillText(l,w/2,st?h/2+(i?fs*.78:-fs*.08):h/2+fs*.355));
 const im=x.getImageData(0,0,w,h).data,M=256*64,In=new Uint8Array(w*h),all=[],add=[],same=inOld&&inOld.length===In.length&&!fresh;
 for(let i=0;i<w*h;i++)if(im[i*4+3]>128){In[i]=1;all.push(i);if(!same||!inOld[i])add.push(i);}
 const px=new Int32Array(M),keep=same?Math.min(1,aOld/all.length):0,move=[];
 for(let i=0;i<M;i++){if(same&&In[old[i]]&&Math.random()<keep)px[i]=old[i];else move.push(i);}
 let need=Math.round(M*add.length/all.length);for(const i of move){const s=need-->0&&add.length?add:all;px[i]=s[Math.random()*s.length|0];}
 inOld=In;old=px;aOld=all.length;
 const a=new Float32Array(M*4);for(let i=0;i<M;i++){a[i*4]=((px[i]%w)/w*2-1)*box[0];a[i*4+1]=(1-(px[i]/w|0)/h*2)*box[1];}
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,pT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,256,64,0,gl.RGBA,gl.FLOAT,a);param(gl.NEAREST);
 outline(In,w,h,box);}
// The plate's sand comes right up to the figures and follows their outline. This is the way out from each point near them:
// the distance to an outline drawn just outside the figures, with the holes (0, 4, 6, 8, 9) and the narrow gaps filled in.
function outline(In,w,h,box){const S=4,P=18,u=300/S,W2=Math.ceil(w/S)+2*P,H2=Math.ceil(h/S)+2*P,n=W2*H2,FAR=1e4,GAP=.04*u;
 const dist=on=>{const X=new Float32Array(n),Y=new Float32Array(n);   // to the nearest marked cell, in two sweeps
  for(let i=0;i<n;i++)if(!on(i))X[i]=Y[i]=FAR;
  const see=(i,x,y,dx,dy)=>{if(x+dx<0||x+dx>=W2||y+dy<0||y+dy>=H2)return;const j=i+dy*W2+dx,a=X[j]+dx,b=Y[j]+dy;if(a*a+b*b<X[i]*X[i]+Y[i]*Y[i]){X[i]=a;Y[i]=b;}};
  for(const d of[-1,1])for(let q=0;q<H2;q++){const y=d<0?q:H2-1-q;
   for(let k=0;k<W2;k++){const x=d<0?k:W2-1-k,i=y*W2+x;see(i,x,y,d,0);see(i,x,y,0,d);see(i,x,y,-1,d);see(i,x,y,1,d);}
   for(let k=0;k<W2;k++){const x=d<0?W2-1-k:k;see(y*W2+x,x,y,-d,0);}}
  return X.map((a,i)=>Math.hypot(a,Y[i]));};
 const fig=new Uint8Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(In[y*w+x])fig[((y/S|0)+P)*W2+(x/S|0)+P]=1;
 const near=dist(i=>fig[i]),out=new Uint8Array(n),go=[0];out[0]=1;     // everything reachable from the corner is outside
 while(go.length){const i=go.pop(),x=i%W2;for(const j of[x?i-1:-1,x<W2-1?i+1:-1,i-W2,i+W2])if(j>=0&&j<n&&!out[j]&&near[j]>GAP){out[j]=1;go.push(j);}}
 const o=dist(i=>!out[i]),q=dist(i=>out[i]),F=o.map((a,i)=>(a-q[i])/u),a=new Float32Array(n*4),at=(x,y)=>F[Math.max(0,Math.min(H2-1,y))*W2+Math.max(0,Math.min(W2-1,x))];
 for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){const i=(H2-1-y)*W2+x,gx=at(x+2,y)-at(x-2,y),gy=at(x,y-2)-at(x,y+2),l=Math.max(Math.hypot(gx,gy),1e-3);a.set([F[y*W2+x],gx/l,gy/l,0],i*4);}
 ebx=[W2*S/600,H2*S/600];gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,eT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W2,H2,0,gl.RGBA,gl.FLOAT,a);param(gl.LINEAR);gl.activeTexture(gl.TEXTURE1);}
// ---- the note each minute plays: folds, wave number, share of plain rings ----
const NOTES=[[6,13,.38],[5,14,.45],[8,14,.3],[7,12,.42],[4,12,.5],[6,16,.55],[5,12,.3],[8,16,.45]];
const note=i=>NOTES[((i%8)+8)%8];
const api={canvas:c,at:-1e9,lost:false,
 get grains(){return N;},get quality(){return q;},
 resize(w,h,d){W=Math.max(1,w);H=Math.max(1,h);D=d;c.width=W*D;c.height=H*D;R=Math.min(W,H)*.42;ext=[W/2/R,H/2/R];hw=Math.ceil(W/2.5);hh=Math.ceil(H/2.5);area=W*H;count();
  gl.activeTexture(gl.TEXTURE0);T.forEach(x=>{gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f);});T=[target(),target()];
  if(!seed||Math.abs(seed[0]-ext[0])+Math.abs(seed[1]-ext[1])>.3){seed=ext;age=0;   // new, or turned on its side: spread the sand evenly
   const a=new Float32Array(NMAX*4);for(let i=0;i<NMAX;i++){a[i*4]=(Math.random()*2-1)*ext[0];a[i*4+1]=(Math.random()*2-1)*ext[1];}
   gl.bindBuffer(gl.ARRAY_BUFFER,B[0].b);gl.bufferSubData(gl.ARRAY_BUFFER,0,a);}},
 // too slow on this device: fewer, larger grains
 ease(){if(q<=.4)return false;q*=.7;count();return true;},
 stir(x0,y0,x1,y1,dt){const k=1.3/R/Math.max(.008,dt),cl=v=>Math.max(-6,Math.min(6,v));fing=[(x1-W/2)/R,(H/2-y1)/R,cl((x1-x0)*k),cl((y0-y1)*k)];api.at=performance.now();},
 // a blow at x, y on the screen. One at a time, and not while midnight has the sand; with reduce motion only the note changes
 strike(x,y){if(stk[3]||busy)return false;api.at=performance.now();if(calm()){bump++;settle=0;return true;}
  const a=(x-W/2)/R,b=(H/2-y)/R;stk=[a,b,0,Math.hypot(Math.abs(a)+ext[0],Math.abs(b)+ext[1])*1.2];return true;},
 get struck(){return stk[3]?stk[2]:-1;},
 // S: ha, ma, sa (hand angles), s (seconds), min (minutes, for the note), lines (figures, or null for hands), weight,
 // fine, ring, run, tap (0-1, just touched), hsp and spw (the spin), g (midnight: drawn in, strength, turn, held)
 step(dt,S){age+=dt;dt=Math.min(.05,Math.max(.004,dt));busy=S.g[1]>0;settle+=dt;
  if(stk[3]){stk[2]+=dt;api.at=performance.now();if(stk[2]>=STRIKE||busy){stk=[0,0,0,0];bump++;settle=0;}}
  const rise=Math.pow(Math.max(0,(S.s-52)/8),2),k=calm()?.3:1,held=S.g[3];
  const jit=(.10+1.5*rise+1.3*Math.exp(-S.s/1.6)+1.2*S.tap)*k*(1-held),
   ord=(.16+.55*Math.exp(-S.s/9)+.5*S.tap+.6*Math.exp(-age/4)+.9*Math.exp(-settle/2)+(S.spw>0?.5:0))*(1-.75*rise*(S.spw>0?0:1));
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(S.lines)figures(S.lines,S.weight);
  gl.useProgram(sim.p);const u=sim.u,n=S.ny?S.ny.note:note(S.min+bump),n1=S.ny?S.ny.note:note(S.min+bump+1),f=(l,v)=>gl.uniform1f(u[l],v);
  gl.uniform2fv(u.ext,ext);f('nn',N);f('ringOn',S.ring?1:0);f('runOn',S.run?1:0);const Q=S.ny?null:S.dots;f('dots',Q?1:0);f('dt',dt);f('jit',jit);f('ord',ord);f('ha',S.ha);f('ma',S.ma);f('sa',S.sa);f('dig',S.lines?1:0);f('wid',S.fine?.5:1);const Y=S.ny;f('ny',Y?1:0);{const M=Y?Y.m:Q||[0,0];gl.uniform2ui(u.mks,M[0],M[1]);}gl.uniform3f(u.kik,Y?Y.kick:0,Y?Y.snap:1,Y?Y.out:0);
  if(Y){f('jit',Y.jit*k);f('ord',Y.ord);}
  gl.uniform1ui(u.fr,fr++);gl.uniform4f(u.m0,n[0],n[1],n[2],Math.PI/2);gl.uniform4f(u.m1,n1[0],n1[1],n1[2],Math.PI/2);gl.uniform4fv(u.stk,stk);gl.uniform2f(u.spin,S.hsp,S.spw);gl.uniform4fv(u.gath,S.g);gl.uniform4fv(u.fing,fing);gl.uniform2fv(u.ebx,ebx);
  gl.uniform1i(u.hgt,0);gl.uniform1i(u.pts,1);gl.uniform1i(u.edg,2);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,pT);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,T[0].t);
  gl.bindVertexArray(B[0].v);gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,tfo);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,B[1].b);
  gl.enable(gl.RASTERIZER_DISCARD);gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,N);gl.endTransformFeedback();gl.disable(gl.RASTERIZER_DISCARD);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null);B.reverse();
  fing[2]*=Math.exp(-dt*10);fing[3]*=Math.exp(-dt*10);
  // how deep the sand lies: each grain adds a little, then a soft blur
  gl.viewport(0,0,hw,hh);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,T[0].f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(spl.p);gl.uniform2fv(spl.u.ext,ext);gl.uniform1f(spl.u.amt,.045*area/A0*N0/N);gl.bindVertexArray(B[0].v);gl.drawArrays(gl.POINTS,0,N);gl.disable(gl.BLEND);
  gl.useProgram(blur.p);gl.uniform1i(blur.u.hgt,0);gl.bindVertexArray(quad);
  for(let i=0;i<2;i++){gl.bindFramebuffer(gl.FRAMEBUFFER,T[1-i].f);gl.bindTexture(gl.TEXTURE_2D,T[i].t);gl.uniform2f(blur.u.d,i?0:1/hw,i?1/hh:0);gl.drawArrays(gl.TRIANGLES,0,3);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);},
 // S also has: tilt (-1 to 1, right and up), para, deep
 // P: plate, grains [4], hand, sec (rgb 0-1), dark
 draw(P,S){const lite=P.dark?1:0;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,c.width,c.height);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,T[0].t);
  gl.useProgram(plate.p);gl.uniform2fv(plate.u.ext,ext);gl.uniform1i(plate.u.hgt,0);gl.uniform3fv(plate.u.plate,P.plate);gl.uniform1f(plate.u.lite,lite);gl.uniform1f(plate.u.deep,S.deep?1:0);gl.uniform2fv(plate.u.tl,S.tilt);gl.uniform4fv(plate.u.stk,stk);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(grain.p);const u=grain.u;gl.uniform2fv(u.ext,ext);gl.uniform1i(u.hgt,0);gl.uniform1f(u.nn,N);gl.uniform1f(u.ringOn,S.ring?1:0);gl.uniform1f(u.runOn,S.run?1:0);gl.uniform1f(u.ny,S.ny?1:0);{const Q=S.ny?null:S.dots,M=S.ny?S.ny.m:Q||[0,0];gl.uniform1f(u.dots,Q?1:0);gl.uniform2ui(u.mks,M[0],M[1]);}
  gl.uniform1f(u.size,D*gsz);gl.uniform1f(u.lite,lite);gl.uniform1f(u.deep,S.deep?1:0);gl.uniform1f(u.para,S.para?1:0);gl.uniform2fv(u.tl,S.tilt);gl.uniform4fv(u.stk,stk);P.grains.forEach((x,i)=>gl.uniform3fv(u['g'+i],x));gl.uniform3fv(u.gh,P.hand);gl.uniform3fv(u.gs,P.sec);
  gl.bindVertexArray(B[0].v);gl.drawArrays(gl.POINTS,0,N);},
 // for the checks: where the grains are, x and y in turn
 places(){gl.bindBuffer(gl.ARRAY_BUFFER,B[0].b);const a=new Float32Array(N*4),o=new Float32Array(N*2);gl.getBufferSubData(gl.ARRAY_BUFFER,0,a);gl.bindBuffer(gl.ARRAY_BUFFER,null);
  for(let i=0;i<N;i++){o[i*2]=a[i*4];o[i*2+1]=a[i*4+1];}return o;}};
c.addEventListener('webglcontextlost',()=>{api.lost=true;});       // the page makes a new one
return api;};
