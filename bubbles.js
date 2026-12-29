// ---- New Year (study): bubbles in the liquid ----
// The last minute: the markings let go of the ring one a second, each as a bubble. The last ten seconds: small bubbles gather
// into the numbers, inside one big bubble that swells until midnight; inside it are already the new year's colours. At 12:00
// it pops and they flood out. Then Auld Lang Syne: the verse and chorus have 56 notes, and each one's bubble rises and leaves
// a marking behind; the last chord brings 12, 3, 6 and 9, which makes the ring's 60. x is seconds from midnight throughout.
const NY_FROM=-63,NY_TO=62;
const NY_SONG=(()=>{const G=392,A=440,C=523.25,D=587.33,E=659.26,g=783.99,a=880,B=.577,T0=5.2;   // B: a beat, T0: the first note
 const l1=[[C,1.5],[C,.5],[C,1],[E,1],[D,1.5],[C,.5],[D,1],[E,1],[C,1.5],[C,.5],[E,1],[g,1],[a,3]],         // Should auld acquaintance…
  l2=[[a,1],[g,1.5],[E,.5],[E,1],[C,1],[D,1.5],[C,.5],[D,1],[E,1],[C,1.5],[A,.5],[A,1],[G,1],[C,3]],        // …and never brought to mind
  c1=[[a,1],[g,1.5],[E,.5],[E,1],[C,1],[D,1.5],[C,.5],[D,1],[a,1],[g,1.5],[E,.5],[E,1],[g,1],[a,3]],        // For auld lang syne
  end=l2.slice(0,-1).concat([[C,4]]);
 let b=0;const notes=[[G,1],...l1,...l2,...c1,...end].map(([f,n],i)=>{const o={f,n:n*B,x:T0+b*B,i};b+=n;return o;});
 // the chords, by half bar, from the first full bar
 const CH={C:[130.81,329.63,392],G:[98,293.66,392],F:[87.31,349.23,440],Am:[110,329.63,440],C7:[130.81,329.63,466.16]};
 const bars='C C|G G|C C7|F F|C Am|G G|F G|C C|C Am|G G|C C7|F F|C Am|G G|F G|C C'.split('|').map(s=>s.split(' '));
 const chords=bars.flatMap((p,i)=>p.map((c,j)=>({c:CH[c],x:T0+B+(i*4+j*2)*B})));
 const last=notes[notes.length-1].x;
 return{notes,chords,B,nums:[1,1.5,2,2.5].map((n,q)=>({x:last+n*B,q,f:[1046.5,1318.5,1568,2093][q]})),end:last+3.4*B};})();
const NY_DOTS=[...Array(60).keys()].filter(i=>i%15);          // the 56 markings, clockwise from one minute past
const nyRnd=(()=>{let s=20270101;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();
const nyMix=(a,b,t)=>a+(b-a)*t,nyC=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),nySm=(a,b,x)=>{const t=nyC((x-a)/(b-a));return t*t*(3-2*t);};

function makeBubbles(gl,FONT='"Space Grotesk",system-ui,sans-serif'){
 const VS=`attribute vec2 k;attribute vec4 b;attribute vec4 q;uniform vec2 r;varying vec2 v,c;varying vec4 z;varying float rad,sd;
 void main(){v=k*1.45;c=b.xy;rad=b.z;sd=b.w;z=q;gl_Position=vec4((b.xy+v*b.z)/r*2.-1.,0.,1.);}`;
 const FS=`precision highp float;varying vec2 v,c;varying vec4 z;varying float rad,sd;uniform vec2 r;uniform sampler2D liq,clk,cmap;uniform float mode,T,dark;uniform vec3 core,base;
 vec3 under(vec2 px,float hands){vec2 q=clamp(px/r,.002,.998);vec3 b=texture2D(liq,q).rgb;vec4 m=texture2D(clk,q+texture2D(cmap,q).xy)*hands;
  return mode<.5?b*(1.-m.a)+b*m.rgb:mode<1.5?b+m.rgb-b*m.rgb:b*(1.-m.a)+m.rgb;}
 void main(){float ink=z.x,pop=z.y,al=z.z,big=z.w,a=atan(v.y,v.x);
  float wob=big>.5?1.+.012*(sin(2.*a+T*2.1)+.6*sin(3.*a-T*1.7)+.4*sin(5.*a+T*3.)):1.+.035*sin(2.*a+sd*6.+T*5.);
  float d=length(v)/wob,px=1.3/rad;
  if(big>1.5){d=length(v)/1.45;gl_FragColor=vec4(base,al*pow(max(0.,1.-d*d),2.));return;}   // a soft glow of the background behind a figure
  if(pop>0.){                                                  // popped: a thin ring that breaks into drops
   float R=1.+.32*pop,w=(big>.5?.022:.09)*(1.-pop)+px,br=big>.5?smoothstep(-.3,.5,sin(a*9.+2.*sin(a*4.+1.))+sin(a*31.+3.*sin(a*7.))*.6+1.2-pop*3.):smoothstep(-.2,.5,sin(a*7.+sd*9.)+.9-pop*2.2);
   float g=(1.-smoothstep(w*.5,w,abs(d-R)))*br*(1.-pop)*al;gl_FragColor=vec4(mix(vec3(1.),core,ink*.8+(1.-dark)*(1.-ink)*.25),g*(big>.5?.5:.85));return;}
  float in_=1.-smoothstep(1.-px,1.+px*.5,d);if(in_<=0.)discard;
  float e=min(d,1.),up=dot(v,vec2(-.6,.8));
  vec2 o=big>.5?v*(.80+.20*e*e*e):v*(1.-2.1*e*e);             // the big one magnifies; a small one turns what is behind it over near its rim
  vec3 l=under(c+o*rad,1.-big);
  float rim=smoothstep(.70,1.,e),lum=dot(l,vec3(.3,.59,.11));
  vec3 s=l*(1.-rim*(big>.5?.30:.42)*(1.-.35*dark))+vec3(.05,.055,.06)*(1.-rim);
  if(big>.5)s=mix(s,base,.34*(1.-smoothstep(.35,.95,e)));      // misted inside, so the number reads
  s=mix(s,mix(core,l,.12)*(1.+.25*up*e),ink*.96);              // the clock's own bubbles are the colour of its hands
  float arc=exp(-pow((e-.86)/.055,2.))*smoothstep(.35,.95,up/max(e,.01)),low=exp(-pow((e-.84)/.09,2.))*smoothstep(.4,1.,-up/max(e,.01));
  float spot=big>.5?0.:1.-smoothstep(.10,.24,length((v-vec2(-.36,.42))*vec2(1.,1.25)));
  s+=ink*(1.-dark)*rim*smoothstep(-.3,.9,up)*.35*(base-s);
  s+=vec3(1.)*(arc*(big>.5?.75:.55)+low*.28+spot*.85*(1.-.35*ink));
  if(big>.5){float irid=exp(-pow((e-.95)/.05,2.));s+=irid*.22*(.5+.5*cos(vec3(0.,2.1,4.2)+a*2.+T*.8));}
  gl_FragColor=vec4(s,in_*al);}`;
 const sh2=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o;};
 const P=gl.createProgram();gl.attachShader(P,sh2(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh2(gl.FRAGMENT_SHADER,FS));['k','b','q'].forEach((n,i)=>gl.bindAttribLocation(P,i,n));gl.linkProgram(P);
 const u={};['r','liq','clk','cmap','mode','T','dark','core','base'].forEach(n=>u[n]=gl.getUniformLocation(P,n));
 const MAX=1100,F=10,data=new Float32Array(MAX*6*F),buf=gl.createBuffer(),CORN=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];

 // a figure as bubbles: circles packed into its shape, the biggest that fit first (x, y and r in figure heights, y down)
 const packs={};
 function pack(txt){if(packs[txt])return packs[txt];const S=200,m=document.createElement('canvas'),o=m.getContext('2d',{willReadFrequently:true}),font=`700 ${S}px ${FONT}`,L=txt.split('/');   // '20/27': two lines
  o.font=font;const w=Math.ceil(Math.max(...L.map(l=>o.measureText(l).width)))+40,h=S*(.14+.86*L.length);m.width=w;m.height=h;o.font=font;o.textAlign='center';o.textBaseline='alphabetic';o.lineJoin='round';o.lineWidth=S*.045;
  L.forEach((l,i)=>{const y=S*(.86+.86*i);o.strokeText(l,w/2,y);o.fillText(l,w/2,y);});   // a little bolder, for bigger bubbles
  return packs[txt]=fill(o,w,h,1).map(c=>({x:(c.X-w/2)/S,y:(c.Y-S*(.51+.43*(L.length-1)))/S,r:c.R/S}));}
 // the time itself, from the clock's own figures, in screen pixels from the centre, so the bubbles lie exactly where it is drawn
 function packTime(){const k=E.num,key='#'+k.key;if(packs[key])return packs[key];const m=k.mask;
  return packs[key]=fill(m.getContext('2d'),m.width,m.height,E.R*k.D*.8/200).map(c=>({x:(c.X-m.width/2)/k.D,y:(c.Y-k.cy)/k.D,r:c.R/k.D,px:1}));}
 function fill(o,w,h,z){const a=o.getImageData(0,0,w,h).data,D=new Float32Array(w*h),out=[];
  for(let i=0;i<w*h;i++)D[i]=a[i*4+3]>128?1e4:0;                                 // how far each point is from the edge
  const q=Math.SQRT2;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;D[i]=Math.min(D[i],D[i-1]+1,D[i-w]+1,D[i-w-1]+q,D[i-w+1]+q);}
  for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){const i=y*w+x;D[i]=Math.min(D[i],D[i+1]+1,D[i+w]+1,D[i+w+1]+q,D[i+w-1]+q);}
  const ins=[];for(let i=0;i<w*h;i++)if(D[i]>2.5*z)ins.push(i);if(!ins.length)return out;
  for(const l of[18,16,14,12,10,8,6,4.5,3.4])for(let n=0,lv=l*z;n<(l>6?1600:2600);n++){const i=ins[Math.floor(nyRnd()*ins.length)],x=i%w,y=(i/w)|0,r=Math.min(D[i]+.8,lv);
   if(r<lv*.92)continue;let ok=1;for(const c of out)if(Math.hypot(c.X-x,c.Y-y)<(c.R+r)*.96){ok=0;break;}if(ok)out.push({X:x,Y:y,R:r});}
  return out;}

 const B=[];let fig='',X=-1e9,T=0,flick=0,done={},hit=()=>{},E={};
 const add=o=>{if(B.length<MAX-60)B.push(Object.assign({x:0,y:0,vx:0,vy:0,r:4,to:4,s:nyRnd(),ink:0,inkTo:0,st:'free',pop:0,al:1,age:0,life:1e9,sp:1},o));return B[B.length-1];};
 const popIt=b=>{if(!b.pop)b.pop=.001;};
 const dotAt=i=>{const a=i*Math.PI/30;if(E.ring){const q=E.ring(i);return[E.cx+q[0],E.cy+q[1]];}return[E.cx+Math.sin(a)*E.R,E.cy-Math.cos(a)*E.R];};   // round the dial, or round the time in figures
 const bigR=x=>x<-10.6||x>0?0:E.R*(nySm(-10.6,-9.7,x)*.66+.30*Math.pow(nyC((x+10)/10),1.4)+.022*Math.exp(-((x%1+1)%1)*5)*(x>-9.9?1:0));
 // the bubbles of a figure: those already holding one move over to the next; spares drift off, and any missing come up from around
 const size=x=>x<0?bigR(x)*(fig.length>1?1.22:1.55):E.R*(fig.includes('/')?.98:.70)*(1+.012*Math.sin((x-NY_SONG.notes[0].x)/NY_SONG.B*Math.PI));
 const spot=(p,fs)=>p.px?[E.cx+p.x,E.cy+p.y]:[E.cx+p.x*fs,E.cy+p.y*fs];
 function show(txt,from){fig=txt;const fs=size(X),t=txt?(txt==='#'?packTime():pack(txt)).slice().sort((a,b)=>b.r-a.r):[],held=B.filter(b=>b.st==='held'&&!b.pop);
  for(const p of t){let best=null,bd=1e9;for(const b of held){if(b.taken)continue;const q=spot(p,fs),d=(b.x-q[0])**2+(b.y-q[1])**2;if(d<bd){bd=d;best=b;}}
   if(best){best.taken=1;best.p=p;}else if(!from){const q=spot(p,fs);add({x:q[0],y:q[1],r:p.r*.5,st:'held',ink:1,inkTo:1,p}).taken=1;}else{const a=nyRnd()*6.28,d=from*(.55+.5*nyRnd());const b=add({x:E.cx+Math.cos(a)*d,y:E.cy+Math.sin(a)*d*.8+E.R*.2,r:.5,st:'held',ink:.2,inkTo:1,p});b.taken=1;}}
  for(const b of held)if(!b.taken){if(nyRnd()<.35)popIt(b);else free(b);}
  for(const b of B)delete b.taken;}
 function free(b,out=0){b.st='free';b.inkTo=0;b.sp=.7+nyRnd()*.6;b.to=Math.max(b.r,2.2);b.life=b.age+1.6+nyRnd()*4;if(out){const a=Math.atan2(b.y-E.cy,b.x-E.cx)+(nyRnd()-.5)*.7,v=out*(.4+nyRnd());b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;}}
 // the fizz: strings of small bubbles from a few points, as in a glass, and loose ones between them
 const strings=[...Array(9)].map(()=>({u:nyRnd(),v:nyRnd(),n:nyRnd()*.5,gap:.11+nyRnd()*.2,r:1.6+nyRnd()*2.2}));
 let loose=0;
 const fizz=x=>x<-60?0:x<-10?.04+.42*Math.pow((x+60)/50,1.6):x<0?.5+.4*(x+10)/10:x<4?2.6-1.7*x/4:x<NY_SONG.end?.62:.62*(1-nySm(NY_SONG.end,NY_TO-3,x));
 function reset(){B.length=0;fig='';done={};flick=0;}
 const once=(k,at,x,f)=>{if(x>=at&&!done[k]){done[k]=1;if(x-at<.6)f();}};   // joined part-way: what has gone by stays gone by

 function step(x,dt,env){E=env;const YR=E.stacked?String(E.year).replace(/^(..)/,'$1/'):String(E.year);T+=dt;if(x<X-.5||x>X+3){reset();}X=x;const R=E.R,k=E.calm?.4:1,m=Math.min(E.W,E.H);
  // the last minute: marking i lets go at -60+i (12's own, last, at midnight)
  const fg=!!E.ring,END=NY_SONG.end;
  for(let i=1;i<(fg?48:60);i++)once('d'+i,-60+i,x,()=>{const[px,py]=dotAt(i),n=i%15||fg?1:7;for(let j=0;j<n;j++){const w=n>1?.8:1;
    add({x:nyMix(E.cx,px,w)+(n>1?(nyRnd()-.5)*R*.12:0),y:nyMix(E.cy,py,w)+(n>1?(nyRnd()-.5)*R*.12:0),r:R*.014,to:R*(n>1?.02+.02*nyRnd():i%5?.034:.046),ink:1,vy:-6,sp:.75,hold:.35});}});
  // work the figures out ahead of time, one at a time, so that nothing stutters when they're needed
  for(let i=1;i<=10;i++)once('p'+i,-60+i*2.5,x,()=>pack(String(i)));once('py',-33,x,()=>pack(YR));if(fg){once('pt',-30.5,x,packTime);once('pt2',3.7,x,packTime);}
  // with the time in figures: just before the last ten seconds the figures come apart into bubbles, and the markings still there join them
  if(fg)once('apart',-12.3,x,()=>{X=x;show('#',0);for(const i of[0,...Array(12).keys()].map((v,j)=>j?47+j:0)){const[px,py]=dotAt(i);add({x:px,y:py,r:R*.02,st:'held',ink:1,inkTo:1,p:{x:px-E.cx,y:py-E.cy,r:R*(i%5?.03:.045),px:1}});}});
  if(fg)for(let i=0;i<60;i++)once('z'+i,END+4.2+i*.045,x,()=>{const[px,py]=dotAt(i);add({x:px,y:py,r:R*.018,to:R*(i%5?.028:.04),ink:1,vy:-6,sp:.8,hold:.3});});
  // the last ten seconds
  const want=x>=-10.7&&x<0?String(Math.max(1,Math.min(10,Math.ceil(-x-.14)))):x>=1.1&&x<NY_SONG.notes[55].x+.1?YR:fg&&(x>=-12.3&&x<-10.7||x>=NY_SONG.notes[55].x+.1&&x<END+3.1)?'#':'';
  if(want!==fig){if(want)show(want,want==='#'&&x<0?0:x<0?bigR(x)*.8:R*1.5);else{for(const b of B)if(b.st==='held'){b.go=x+nyRnd()*1.1;}fig='';}}
  // midnight: the big bubble pops
  once('pop',0,x,()=>{const r0=R*.96;add({x:E.cx,y:E.cy,r:r0,to:r0,big:1,pop:.001});for(const b of B)if(b.st==='held')free(b,E.calm?120:560);fig='';
   const n=Math.round(330*k);for(let i=0;i<n;i++){const a=i/n*6.283+nyRnd()*.1,v=(E.calm?160:420)+nyRnd()*(E.calm?100:760),q=r0*(.93+.12*nyRnd());
    add({x:E.cx+Math.cos(a)*q,y:E.cy+Math.sin(a)*q,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:3+nyRnd()*4,to:2+Math.pow(nyRnd(),3)*m*.04,sp:.7+nyRnd()*.7,life:1.2+nyRnd()*5});}
   if(E.push)for(let j=0;j<16;j++){const a=j/16*6.283,c=Math.cos(a),s=Math.sin(a),l=E.calm?10:26;for(let q=0;q<3;q++)E.push(E.cx+c*(r0*.7+q*l),E.cy+s*(r0*.7+q*l),E.cx+c*(r0*.7+q*l+l),E.cy+s*(r0*.7+q*l+l));}});
  // the tune: each note's bubble sets off early, and is at its place on the ring as the note sounds
  const UP=2.4;for(const n of NY_SONG.notes)once('n'+n.i,n.x-UP,x,()=>{const[px,py]=dotAt(NY_DOTS[n.i]);add({st:'note',n:n.x,px,py,w:(nyRnd()-.5)*R*.5,ink:.75,inkTo:1,r:1,to:R*(NY_DOTS[n.i]%5?.045:.058)*(n.n>1?1.35:1)});});
  for(const n of NY_SONG.nums)once('q'+n.q,n.x-UP,x,()=>{const a=n.q*Math.PI/2;const[qx,qy]=fg?dotAt(n.q*15):[E.cx+Math.sin(a)*R*.8,E.cy-Math.cos(a)*R*.8];add({st:'note',n:n.x,px:qx,py:qy,w:(nyRnd()-.5)*R*.5,ink:.75,inkTo:1,r:1,to:R*(fg?.085:.115)});});
  // new fizz
  const f=fizz(x)*k,wide=E.W/390;
  for(const s of strings){s.n-=dt*f*1.5;if(f>.05&&s.n<=0){s.n=s.gap*(.8+.4*nyRnd());add({x:E.W*(.04+.92*s.u)+(nyRnd()-.5)*2,y:E.H*(s.v<.55?1.02:.55+.45*s.v),r:.6,to:s.r*(1+.4*nyRnd()),sp:.95,life:2+nyRnd()*7,str:1});if(nyRnd()<.012){s.u=nyRnd();s.v=nyRnd();}}}
  loose+=dt*f*17*Math.min(2,wide);while(loose>1){loose--;add({x:nyRnd()*E.W,y:nyRnd()<.7?E.H+14:E.H*(.5+.5*nyRnd()),r:.6,to:2+Math.pow(nyRnd(),4)*m*.045,sp:.7+nyRnd()*.6,life:1.5+nyRnd()*7});}
  // everything moves
  const fs=size(x);
  for(let i=B.length-1;i>=0;i--){const b=B[i];b.age+=dt;
   if(b.pop){b.pop+=dt/(b.big?.34:.2);if(b.pop>=1)B.splice(i,1);continue;}
   b.ink+=(b.inkTo-b.ink)*Math.min(1,dt*(b.st==='held'?6:1.3));
   if(b.st==='held'){if(b.go&&x>b.go){free(b);continue;}
    const w=b.p.px?R*.003:fs*.006,q=spot(b.p,fs),tx=q[0]+Math.sin(T*1.9+b.s*40)*w,ty=q[1]+Math.cos(T*2.3+b.s*60)*w,K=x<0?330*(.7+.8*b.s):26*(.5+b.s),c=1.75*Math.sqrt(K),m=Math.ceil(dt/.012),h=dt/m;
    for(let j=0;j<m;j++){b.vx+=((tx-b.x)*K-b.vx*c)*h;b.vy+=((ty-b.y)*K-b.vy*c)*h;b.x+=b.vx*h;b.y+=b.vy*h;}b.r+=(b.p.r*(b.p.px?1:fs)*1.04-b.r)*Math.min(1,dt*9);continue;}
   if(b.st==='note'){const p=nyC(1-(b.n-x)/UP),e=1-Math.pow(1-p,1.7);b.x=b.px+b.w*(1-e)+Math.sin(T*4+b.s*9)*5*(1-p);b.y=nyMix(E.H+20,b.py,e);b.r=b.to*nySm(0,.6,p);
    if(x>=b.n){popIt(b);for(let j=0;j<4;j++)add({x:b.x,y:b.y,vx:(nyRnd()-.5)*130,vy:(nyRnd()-.5)*130,r:1,to:1.4+nyRnd()*2,life:.5+nyRnd()});}continue;}
   b.r+=(b.to-b.r)*Math.min(1,dt*(b.hold?4:2.2));
   const up=-(34+30*Math.sqrt(b.r))*b.sp*(E.H/844)*(b.hold&&b.age<b.hold?.15:1),dr=Math.min(1,dt*(b.age<1?2.6:2));   // bigger ones rise faster
   b.vx+=(Math.sin(T*(3.2+b.s*2.5)+b.s*50)*(b.str?7:15)-b.vx)*dr;b.vy+=(up-b.vy)*dr;b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(b.y<-30||b.x<-60||b.x>E.W+60)B.splice(i,1);else if(b.age>b.life)popIt(b);}
  // and the fizz carries the liquid up with it, a little
  flick+=dt*f;if(E.push&&!E.calm&&flick>.22&&B.length){flick=0;const b=B[Math.floor(nyRnd()*B.length)];if(b.st==='free'&&b.r>3)E.push(b.x,b.y,b.x,b.y-9);}}

 // a finger: loose bubbles pop, and those holding a figure are pushed aside and come back
 function touch(x,y,q,dx=0,dy=0){let n=0;for(const b of B){if(b.pop||b.big)continue;const d=Math.hypot(b.x-x,b.y-y);if(d>q+b.r)continue;
   if(b.st==='held'){const l=Math.max(d,4);b.vx+=(b.x-x)/l*260+dx*6;b.vy+=(b.y-y)/l*260+dy*6;}else if(b.st==='free'){popIt(b);if(n++<4)hit(b.r,b.x/E.W*2-1);}}}
 function draw(x,D,W,H,core,base,dark,mode){const br=bigR(x);
  const quads=[];if(br>1)quads.push({x:E.cx,y:E.cy,r:br,s:0,ink:0,pop:0,al:1,big:1});if(x>0)for(const b of B)if(b.st==='held'&&!b.p.px&&b.p.r>.045)quads.push({x:b.x,y:b.y,r:E.R*.17,s:0,ink:0,pop:0,al:.20*b.ink,big:2});
  for(const b of B)if(b.ink<.5&&b.st==='free')quads.push(b);for(const b of B)if(!(b.ink<.5&&b.st==='free'))quads.push(b);
  let v=0;for(const b of quads.slice(0,MAX))for(const c of CORN){const o=v++*F;data[o]=c[0];data[o+1]=c[1];data[o+2]=b.x*D;data[o+3]=(H-b.y)*D;data[o+4]=Math.max(.01,b.r*D);data[o+5]=b.s;data[o+6]=b.ink;data[o+7]=b.pop;data[o+8]=b.al;data[o+9]=b.big||0;}
  if(!v)return;gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,v*F),gl.DYNAMIC_DRAW);
  [[0,2,0],[1,4,2],[2,4,6]].forEach(([l,c,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,c,gl.FLOAT,false,F*4,o*4);});
  gl.uniform2f(u.r,W*D,H*D);gl.uniform1i(u.liq,5);gl.uniform1i(u.clk,6);gl.uniform1i(u.cmap,7);gl.uniform1f(u.mode,mode);gl.uniform1f(u.T,T);gl.uniform1f(u.dark,dark?1:0);gl.uniform3f(u.core,...core);gl.uniform3f(u.base,...base);
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,v);
  gl.disable(gl.BLEND);gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(2);}
 // how much of the clock is there: marking i (12, 3, 6 and 9 with their numerals), and the hands
 const back={};NY_SONG.notes.forEach(n=>back[NY_DOTS[n.i]]=n.x);NY_SONG.nums.forEach(n=>back[n.q*15]=n.x);
 const grow=t=>t<=0?0:1+.9*Math.exp(-t*6)*Math.sin(Math.min(t*14,3.14));
 return{step,draw,touch,reset,bigR,pack,count:()=>B.length,time:()=>T,onhit(f){hit=f;},
  mark:(i,x)=>x<0?(x<(E.ring?Math.min(i?i-60:0,-12.3):i?i-60:0)?1:0):E.ring&&x>NY_SONG.end+4.2+i*.045?0:grow(x-back[i]),
  hands:x=>E.ring?(x<0?1-nySm(-12.3,-11.4,x):nySm(NY_SONG.end+1.3,NY_SONG.end+3,x)):x<0?1-nySm(-13.5,-10.8,x):nySm(NY_SONG.end+.6,NY_SONG.end+3.4,x)};}

// ---- its sounds: all made here, all bubbles. A bubble's note starts low and slides up as it closes, then rings briefly ----
const NYSND=(()=>{let ctx=null,out=null,timer=0,at=0,xNow=null,noise=null,wet=null,hiss=null;
 const rig=c=>{const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.release.value=.2;const m=c.createGain();m.gain.value=.82;m.connect(comp);comp.connect(c.destination);
  noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ir=c.createBuffer(2,c.sampleRate*.45,c.sampleRate);for(let ch=0;ch<2;ch++){const q=ir.getChannelData(ch);let y=0;for(let i=0;i<q.length;i++){y+=((Math.random()*2-1)-y)*.35;q[i]=y*Math.pow(1-i/q.length,3);}}   // a small, warm room
  const cv=c.createConvolver();cv.buffer=ir;const w=c.createGain();w.gain.value=.16;wet=c.createGain();wet.connect(cv);cv.connect(w);w.connect(m);
  hiss=c.createGain();hiss.gain.value=0;const n=c.createBufferSource();n.buffer=noise;n.loop=true;const hp=c.createBiquadFilter();hp.type='bandpass';hp.frequency.value=6200;hp.Q.value=.6;n.connect(hp);hp.connect(hiss);hiss.connect(m);n.start();return m;};
 const to=(c,o,p)=>{const g=c.createGain();if(c.createStereoPanner){const s=c.createStereoPanner();s.pan.value=nyC(p||0,-.8,.8);g.connect(s);s.connect(o);s.connect(wet);}else{g.connect(o);g.connect(wet);}return g;};
 const tone=(c,o,t,f,d,g,{from=.55,slide=.045,type='sine',at=.005}={})=>{const s=c.createOscillator(),a=c.createGain();s.type=type;s.frequency.setValueAtTime(f*from,t);s.frequency.exponentialRampToValueAtTime(f,t+slide);
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+at);a.gain.setTargetAtTime(0,t+at+d*.12,d*.3);s.connect(a);a.connect(o);s.start(t);s.stop(t+d*2.2+.1);};
 const puff=(c,o,t,f,d,g,q=1)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(b);b.connect(a);a.connect(o);s.start(t,(f*7.3+t*3)%1.5);s.stop(t+d+.02);};
 const V={
  bloop(c,o,t,e){const g=to(c,o,e.p);tone(c,g,t,e.f,e.d,e.g);tone(c,g,t,e.f*2,e.d*.45,e.g*.22,{from:.7});tone(c,g,t+.004,e.f*3.01,e.d*.16,e.g*.10,{from:.8});puff(c,g,t,2600,.012,e.g*.5);},
  blub(c,o,t,e){const g=to(c,o,e.p);tone(c,g,t,e.f,e.d,e.g,{from:.5,slide:.08,at:.012});tone(c,g,t,e.f*2,e.d*.8,e.g*.45,{from:.5,slide:.08,at:.012});},
  tiny(c,o,t,e){tone(c,to(c,o,e.p),t,e.f*1.7,.03,e.g,{from:.6,slide:.035,at:.002});},
  pad(c,o,t,e){const l=c.createBiquadFilter(),a=c.createGain();l.type='lowpass';l.frequency.value=900;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(e.g,t+.25);a.gain.setValueAtTime(e.g,t+e.d-.1);a.gain.linearRampToValueAtTime(0,t+e.d+.35);l.connect(a);a.connect(o);
   for(const f of e.f)for(const k of[.997,1.003]){const s=c.createOscillator();s.type='triangle';s.frequency.value=f*k;s.connect(l);s.start(t);s.stop(t+e.d+.4);}},
  hiss(c,o,t,e){hiss.gain.setTargetAtTime(e.g,t,e.d);},
  swell(c,o,t,e){const s=c.createOscillator(),a=c.createGain();s.type='sine';s.frequency.setValueAtTime(110,t);s.frequency.exponentialRampToValueAtTime(392,t+e.d);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(e.g,t+e.d*.96);a.gain.linearRampToValueAtTime(0,t+e.d);
   const v=c.createOscillator(),vg=c.createGain();v.frequency.setValueAtTime(3,t);v.frequency.linearRampToValueAtTime(9,t+e.d);vg.gain.value=9;v.connect(vg);vg.connect(s.frequency);v.start(t);v.stop(t+e.d);s.connect(a);a.connect(o);s.start(t);s.stop(t+e.d+.02);},
  cork(c,o,t,e){const g=to(c,o,0);tone(c,g,t,170,.16,.85,{from:5,slide:.035,at:.001});tone(c,g,t,520,.07,.5,{from:.4,slide:.03,at:.001});puff(c,g,t,1500,.05,1.1,.7);puff(c,g,t+.02,4200,1.3,.30,.4);puff(c,g,t+.05,8000,2.6,.16,.5);}};
 // the whole evening's list, in seconds from midnight
 const list=(()=>{const L=[],add=(x,v,o)=>L.push(Object.assign({x,v},o)),pen=[2093,1760,1568,1318.5,1174.7,1046.5,880,784,659.3,587.3,523.3];
  for(let i=1;i<50;i++){const a=i*Math.PI/30;if(i%15)add(-60+i,'bloop',{f:pen[Math.floor(i/50*pen.length)],d:.16,g:i%5?.10:.15,p:Math.sin(a)*.6});
   else[1046.5,784,587.3][i/15-1]&&[1,1.5].forEach((m,j)=>add(-60+i+j*.09,'bloop',{f:[1046.5,784,587.3][i/15-1]*m,d:.4,g:.2,p:Math.sin(a)*.6}));}
  [784,698.5,659.3,587.3,523.3,493.9,440,392,349.2,329.6].forEach((f,i)=>{const x=-10+i,g=.30+.016*i;add(x,'bloop',{f,d:.5,g,p:0});add(x,'blub',{f:f/4,d:.35,g:g*.8,p:0});for(let j=0;j<4+i;j++)add(x+.03+nyRnd()*.4,'tiny',{f:900+nyRnd()*2200,g:.05,p:nyRnd()*1.6-.8});});
  add(-4,'swell',{d:3.98,g:.10});add(0,'cork',{});
  [261.6,392,523.3,659.3,784,1046.5,1318.5,1568].forEach((f,i)=>add(.10+i*.075,'bloop',{f,d:.9,g:.20,p:i/8-.4}));add(.1,'pad',{f:[130.8,261.6,329.6,392],d:3.6,g:.05});
  const S=NY_SONG,half=S.notes.findIndex(n=>n.i===28);
  for(const n of S.notes){const p=Math.sin(NY_DOTS[n.i]*Math.PI/30)*.45;add(n.x,'bloop',{f:n.f,d:Math.max(.34,Math.min(1.5,n.n*.85)),g:.40,p});if(n.i>=half)add(n.x+.012,'bloop',{f:n.f*2,d:.3,g:.10,p:-p});}   // the chorus an octave brighter
  S.chords.forEach((c,i)=>{const lst=i===S.chords.length-1;if(lst)return;add(c.x,'blub',{f:c.c[0],d:.5,g:.24,p:-.1});add(c.x+S.B,'bloop',{f:c.c[1],d:.26,g:.085,p:.35});add(c.x+S.B*1.02,'bloop',{f:c.c[2],d:.26,g:.075,p:-.35});add(c.x,'pad',{f:c.c.map((f,j)=>j?f/1:f*2),d:S.B*2,g:.030});});
  S.nums.forEach(n=>{add(n.x,'bloop',{f:n.f,d:1.1,g:.22,p:[0,.5,0,-.5][n.q]});});
  // the fizz: a hiss, and hundreds of tiny ones
  const lv=x=>x<-60?0:x<0?Math.pow((x+60)/60,2):x<5?1.6-.9*x/5:x<S.end?.5:.5*Math.max(0,1-(x-S.end)/14);
  for(let x=-60;x<60;x+=.5)if(x<-.5||x>.4)add(x,'hiss',{g:.011*lv(x),d:.4});add(60,'hiss',{g:0,d:.5});
  for(let x=-58;x<59;x+=.03/Math.max(.05,lv(x))*(.5+nyRnd()*1.6))add(x,'tiny',{f:1100+Math.pow(nyRnd(),1.5)*3600,g:(x>0&&x<5?.05:.028)*(.4+nyRnd()),p:nyRnd()*1.6-.8});
  return L.sort((a,b)=>a.x-b.x);})();
 function tick(){if(!ctx||xNow===null||ctx.state!=='running')return;const x=xNow(),lat=ctx.outputLatency||0;if(x<at-1||x>at+4){at=x;}   // jumped
  while(iAt(x+.25)){}
 }
 let idx=0;function iAt(lim){while(idx<list.length&&list[idx].x<at)idx++;const e=list[idx];if(!e||e.x>lim)return false;const x=xNow(),late=e.x-x;at=e.x;idx++;
  if(late>-.08)V[e.v](ctx,out,Math.max(ctx.currentTime+.002,ctx.currentTime+late-(ctx.outputLatency||0)),e);return true;}
 return{list,get state(){return ctx?ctx.state:'none';},
  // from inside a tap: iPhone only lets sound start there. 'playback' plays even with the ring switch on silent
  unlock(){try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();out=rig(ctx);}return ctx.resume();},
  start(f){xNow=f;at=f()-.02;idx=0;clearInterval(timer);timer=setInterval(tick,60);tick();},
  stop(){clearInterval(timer);xNow=null;if(ctx){const t=ctx.currentTime;hiss.gain.cancelScheduledValues(t);hiss.gain.setTargetAtTime(0,t,.1);}},
  mute(on){if(out)out.gain.setTargetAtTime(on?0:.82,ctx.currentTime,.03);},
  hit(r,p){if(ctx&&ctx.state==='running'){const g=to(ctx,out,p),t=ctx.currentTime+.002,k=1.3-Math.min(.7,r/22);tone(ctx,g,t,920*k,.05,.34,{from:.33,slide:.022,at:.001});tone(ctx,g,t,95,.06,.2,{from:1,at:.002});}},   // a finger's pop: soft and low
  async render(a,b,sr=44100){const c=new OfflineAudioContext(2,(b-a)*sr,sr),o=rig(c);for(const e of list)if(e.x>=a&&e.x<b)V[e.v](c,o,e.x-a,e);return c.startRendering();}};})();
