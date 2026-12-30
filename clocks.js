// Choosing a clock (1.40.0): a material, then its face, its colour and its motion. The centre opens Clocks: My clocks (up to six, each saved whole),
// then the three materials. A material opens the maker, with only what it has; the clock stays in view above it and wears each change at once.
// index.html draws the clock, from STYLE and palId (the colours in OWN when palId is 'own'); everything about choosing is here.
// Kept in lc.clocks: {on: id or null, list: [{id, name, look, pic}], mats: {liquid: {look, pic}, …}}. mats is each material as it was left.
// A look: {pal, own, style}. 24-hour time, On the hour, Midnight and New Year's sound belong to the person, not to a clock.
{
const MAX=6,KEEP=['clock','hands','face','secs','nums','dot','cut','para','deep','touch'];
const M={liquid:{name:'Liquid',line:'Colours that swirl and flow',secs:'',marks:'',touch:'Tap for a tidal wave. Drag to stir.',para:'The clock floats over the liquid as you tilt',deep:'Glossy paint that catches the light',hour:'The liquid turns as each hour begins',mid:'All the colour is drawn into a knot, then let go',ny:'Bubbles count down to midnight',nys:'Bells play Auld Lang Syne'},
 sand:{name:'Sand',line:'Loose grains that settle into patterns',secs:'A trail of sand runs round the clock',marks:'Small heaps for the minutes',touch:'Tap for a hammer blow. Drag to push the sand.',para:'The heaps lean and the light swings as you tilt',deep:'Taller heaps, longer shadows, more glints',hour:'The pattern turns as each hour begins',mid:'Every grain gathers into one heap',ny:'Heaps of sand count down to midnight',nys:'Gongs play Auld Lang Syne'},
 stars:{name:'Starlight',line:'A clock of light in deep space',secs:'A comet runs round the clock',marks:'Points of light round the edge',touch:'Tap to jump to hyperspace. Drag to look around.',para:'You look around the sky as you tilt',hour:'The stars wheel as each hour begins',mid:'A dark world drifts in, and cracks at twelve',ny:'Stars count down inside a dark world',nys:'An orchestra plays Auld Lang Syne'}};
const $=id=>document.getElementById(id),root=document.documentElement,copy=o=>JSON.parse(JSON.stringify(o)),cur=()=>palOf(palId);
const look=()=>({pal:palId,own:OWN?copy(OWN):null,style:{mat:STYLE.mat,...Object.fromEntries(KEEP.map(k=>[k,STYLE[k]]))}}),same=(a,b)=>JSON.stringify([a.pal,a.pal==='own'&&a.own,a.style])===JSON.stringify([b.pal,b.pal==='own'&&b.own,b.style]);
const fresh=m=>({pal:FIRST[m],own:null,style:{mat:m,clock:'hands',hands:'bold',face:m==='liquid'?'plain':'marks',secs:m==='liquid'?'off':'on',nums:'bold',dot:'on',cut:'off',para:'off',deep:'off',touch:'on'}});
const real=x=>!!x&&!!x.look&&!!x.look.style&&!!M[x.look.style.mat]&&(x.look.pal!=='own'||!!x.look.own&&!!x.look.own.base);
let F=null;try{const f=JSON.parse(store.get('lc.clocks')||'null');if(f&&Array.isArray(f.list))F={on:f.on||null,list:f.list.filter(c=>real(c)&&c.id).slice(0,MAX),mats:Object.fromEntries(Object.entries(f.mats||{}).filter(([m,x])=>real(x)&&x.look.style.mat===m))};}catch(e){}
if(F)for(const x of[...F.list,...Object.values(F.mats)])x.look.style.touch=x.look.style.touch||'on';   // looks from before Touch had a switch (1.40.1)
const save=()=>store.set('lc.clocks',JSON.stringify(F)),find=id=>F.list.find(c=>c.id===id),newId=()=>crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random();
const matOf=m=>F.mats[m]||(F.mats[m]={look:fresh(m),pic:null});
// the first time: each material as it was left, and a saved clock for each palette made before, in the materials it was used in (while there's
// room). What's showing stays as it is, and the old storage (lc.mine, lc.custom) is left alone
function moveIn(){F={on:null,list:[],mats:{}};const K=STYLE.kept||{},now=look(),mid=/^mine[123]$/,L=[];
 const was=(m,pal)=>{const l=m===STYLE.mat?copy(now):{pal:(K[m]||{}).pal,own:null,style:{...now.style,secs:'on',face:'marks',para:'off',deep:'off',dot:'on',...Object.fromEntries(Object.entries(K[m]||{}).filter(([k])=>k!=='pal'&&k in now.style)),mat:m}};
  if(pal)l.pal=pal;if(mid.test(l.pal)){l.own={...palOf(l.pal)};delete l.own.name;l.pal='own';}else if(!PRESETS[l.pal])l.pal=FIRST[m];return l;};
 for(const m in M)if(m===STYLE.mat||K[m])F.mats[m]={look:was(m),pic:null};
 mine.forEach((p,i)=>{if(!p)return;const id='mine'+(i+1),used=[STYLE.mat,...Object.keys(M)].filter((m,j,a)=>a.indexOf(m)===j&&(m===STYLE.mat?palId:(K[m]||{}).pal)===id);if(!used.length)used.push('liquid');
  used.forEach((m,j)=>L.push({j,showing:m===STYLE.mat&&palId===id,c:{id:newId(),name:(mineName(i)+(j?', '+M[m].name:'')).slice(0,24),look:was(m,id),pic:null}}));});
 L.sort((a,b)=>a.j-b.j);F.list=L.slice(0,MAX).map(x=>x.c);const w=L.find(x=>x.showing);if(w)F.on=w.c.id;save();}

const toHsl=h=>{const[r,g,b]=hex(h),a=Math.max(r,g,b),i=Math.min(r,g,b),d=a-i,l=(a+i)/2;return[d?(a===r?((g-b)/d+6)%6:a===g?(b-r)/d+2:(r-g)/d+4)*60:0,d?d/(1-Math.abs(2*l-1)):0,l];};
const fromHsl=(h,s,l)=>{const f=n=>{const k=(n+h/30)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1));};return toHex([f(0),f(8),f(4)]);};
const val=k=>fieldVal(cur(),k),of=m=>Object.values(PRESETS).filter(p=>(p.sand?'sand':p.star?'stars':'liquid')===m);
function parts(){const m=STYLE.mat,d=digital(),t=d?'Digits':'Hands',on=d?STYLE.dot!=='off':STYLE.secs==='on',P=[];
 if(m==='stars'){if(d)P.push(['time','Digits',['gh']]);else P.push(['hour','Hour',['gh']],['minute','Minute',['gm']]);if(on)P.push(['secs','Seconds',['gs']]);P.push(['back','Sky',['c1','c2']]);}
 else{const cut=m==='liquid'&&STYLE.cut==='on';if(!cut)P.push(['time',t,['hands']]);if(on&&!cut&&(m==='sand'?!d||STYLE.dot==='on':!d))P.push(['secs','Seconds',['highlight']]);
  if(m==='sand')P.push(['back','Sand',['c1','c2','accent','s1']],['base','Plate',['base']]);else P.push(['back','Liquid',['c1','c2','accent']],['flecks','Flecks',['s1','s2','s3']],['base','Background',['base']]);}
 return P.map(([id,name,keys])=>({id,name,keys}));}
const LIGHTS=['#ffa21f','#ff2a32','#ff3fb4','#b44dff','#3f9dff','#38e8ff','#38ff7a','#fff1d6'];
// what goes well there: whole blends for the parts made of several colours
function ideas(p){const m=STYLE.mat,ks=p.keys,dark=lum(hex(cur().base))<.4;
 if(ks.length>1)return of(m).map(q=>ks.map(k=>q[k]));
 if(m==='stars')return LIGHTS.map(x=>[x]);
 if(p.id==='base')return[...new Set([...of(m).map(q=>q.base),...(m==='sand'?['#1b1030','#0d2a1c','#e9e4da']:['#101a2e','#fde8e4','#dff1e8'])])].map(x=>[x]);
 if(p.id==='secs')return['#ff1a94','#e0242f','#ff7a2e','#f2c84b','#16b3a3','#3f9dff','#8c5cff',dark?'#ffffff':'#14171c'].map(x=>[x]);
 return(dark?['#ffffff','#fff1d2','#ffd584','#ffb59e','#ffb0d8','#cbb8ff','#9fe6ff','#a8f0c8']:['#14171c','#4a1a24','#7a4a7e','#6e2a44','#2a3f7e','#14595a','#5c432c','#a3214f']).map(x=>[x]);}
function mineNow(){if(palId==='own')return;const p=cur();OWN=copy(p);if(p.blades)[OWN.gh,OWN.gm]=p.blades;delete OWN.blades;delete OWN.sand;delete OWN.name;palId='own';}
function put(k,v){mineNow();OWN[k]=v;if(k==='c1')delete OWN.deep;if(k==='hands')delete OWN.wisp;if(k==='c1'||k==='c2')delete OWN.star;}
function wearLook(l){OWN=l.own?copy(l.own):null;Object.assign(STYLE,l.style);palId=l.pal==='own'&&OWN?'own':PRESETS[l.pal]?l.pal:FIRST[STYLE.mat];applyPalette();applyStyle();if(cantDraw){if(!EMBED)tell(cantDraw);cantDraw='';}}
function wear(id){const c=find(id);if(!c)return;F.on=id;save();wearLook(c.look);}
// a copy of what the clock shows. The sand's and the stars' canvas is only there in the moment it's drawn, and reads as plain black when a frame
// is skipped (the calm clock skips every other one), so ask for a frame now, and never take a black one
const black=(cv,at=[0,0,cv.width,cv.height])=>{const y=document.createElement('canvas');y.width=y.height=32;const q=y.getContext('2d',{willReadFrequently:true});q.drawImage(cv,...at,0,0,32,32);return!q.getImageData(0,0,32,32).data.some((v,i)=>i%4<3&&v>2);};
function shot(size,fn,tries=40){lastDraw=-1e9;requestAnimationFrame(()=>{const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),m=Math.min(W,H),w=m*D,sx=(W*D-w)/2,sy=(H*D-w)/2,at=[sx,sy,w,w,0,0,size,size];c.width=c.height=size;
 x.fillStyle=PAL.base;x.fillRect(0,0,size,size);const cv=sandOn()?SAND.canvas:starsOn()?STARS.canvas:bg,k=cv.width/(W*D);
 try{if(black(cv)){if(tries)shot(size,fn,tries-1);return;}}catch(e){return;}
 x.drawImage(cv,sx*k,sy*k,w*k,w*k,0,0,size,size);if(cv===bg&&ck.style.visibility!=='hidden'){x.globalCompositeOperation={multiply:'multiply',screen:'screen'}[getComputedStyle(ck).mixBlendMode]||'source-over';x.drawImage(ck,...at);}
 fn(c,x);});}

// the picture of a saved clock, or of a material as it was left; dropped if something else is showing by the time it's drawn
let picT=0;function snap(wait=0){const l=look(),id=ed?ed.base:F.on;if(EMBED||ed&&ed.base&&!same(l,ed.was)||showing||nyWas!==null)return;clearTimeout(picT);picT=setTimeout(()=>{if(!same(l,look())||showing||nyWas!==null)return;shot(320,c=>{if(!same(l,look()))return;const t=id?find(id):matOf(l.style.mat);if(!t||!same(t.look,l))return;t.pic=c.toDataURL('image/jpeg',.8);const q=matOf(l.style.mat);if(same(q.look,l))q.pic=t.pic;save();if(listed()&&!editing)list();});},wait);}

// pictures saved black before that was put right (1.40.0): drawn from the clock's colours instead, until it's next worn and gets a real one
for(const t of F&&!EMBED?[...F.list,...Object.values(F.mats)]:[])if(t.pic){const i=new Image(),was=t.pic;i.onload=()=>{if(t.pic!==was||!black(i,[0,0,i.naturalWidth,i.naturalHeight]))return;t.pic=null;save();if(listed()&&!editing)list();};i.src=was;}

let sayT=0;function tell(t,undo,ms){const b=$('ykSay');b.hidden=false;b.firstChild.textContent=t;const u=b.lastChild;u.hidden=!undo;u.onclick=()=>{b.hidden=true;undo();};clearTimeout(sayT);sayT=setTimeout(()=>{b.hidden=true;},ms||(undo?7000:3200));}

// ---- the maker ----
let ed=null;                                            // {base: the saved clock being changed, or null for a material; was; undo; step; sub; part; one}
const FACES=[['hands','Hands','<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="20" cy="20" r="17" stroke-width="1.6" stroke-dasharray=".1 3.45"/><path d="M20 20 13 13M20 20 27 9" stroke-width="2.6"/></svg>'],['digits','Digits','<em>10:24</em>'],['stacked','Stacked','<em>10<br>24</em>']];
function make(o){closePanel();if(o.base){wear(o.base);}else{F.on=null;wearLook(matOf(o.mat).look);save();}
 ed={base:o.base||null,was:look(),undo:[],step:'face',mix:false,sub:{col:'pal',move:'day'},part:parts()[0].id,one:null,at:0};
 root.classList.add('making');$('ykMake').hidden=false;draw();setTimeout(()=>$('ykTitle').focus({preventScroll:true}),60);}
function hold(solo){const n=performance.now();if(solo||n-ed.at>700||!ed.undo.length)ed.undo.push(look());ed.at=solo?0:n;if(ed.undo.length>60)ed.undo.shift();}
const dirty=()=>!!ed&&!!ed.base&&!same(look(),ed.was);
function after(){if(!ed.base){const t=matOf(STYLE.mat);t.look=look();save();}draw();snap(sandOn()?3200:1200);}
function leave(to){if(!ed)return;if(dirty())return ask('leave',to);quit(to);}
function quit(to){stopShow();snap(sandOn()?3500:200);ed=null;root.classList.remove('making','free');root.style.removeProperty('--up');root.style.removeProperty('--side');$('ykMake').hidden=true;$('ykRing').innerHTML='';if(to==='list')openPanel();else hub.focus({preventScroll:true});}
function restyle(l){wearLook(l);after();}
function surprise(){hold(true);const m=STYLE.mat,L=of(m),q=L[Math.floor(Math.random()*L.length)],t=30+Math.random()*300,turn=h=>{const[a,s,l]=toHsl(h);return fromHsl((a+t)%360,s,l);};
 for(const k of['base','c1','c2','accent','highlight','hands','s1','s2','s3'])put(k,turn(q[k]));
 if(m==='stars'){const a=Math.random()*360,b=a+[0,0,35,150,180,210][Math.floor(Math.random()*6)];OWN.gh=fromHsl(a,1,.58);OWN.gm=fromHsl(b%360,1,.58);OWN.gs=fromHsl((b+40)%360,1,.75);}
 else{const dark=lum(hex(OWN.base))<.4;let[h,s,l]=toHsl(OWN.hands);for(let i=0;i<20&&Math.abs(lum(hex(OWN.hands))-lum(hex(OWN.base)))<.38;i++){l=dark?Math.min(.97,l+.05):Math.max(.05,l-.05);OWN.hands=fromHsl(h,s,l);}}
 applyPalette();after();}
const part=()=>{const P=parts();return P.find(p=>p.id===ed.part)||P[0];},keysNow=()=>{const p=part();return ed.one&&p.keys.includes(ed.one)?[ed.one]:p.keys;};
const fill=v=>v.length>1?`linear-gradient(135deg,${v.map((c,i)=>`${c} ${i*100/v.length}% ${(i+1)*100/v.length}%`).join(',')})`:v[0];
const seg2=(label,small,k,opts)=>`<div class="flL"><span>${label}${small?`<small>${small}</small>`:''}</span><div class="ykG" role="group" aria-label="${label}">${opts.map(([v,t])=>`<button type="button" data-set="${k}" data-v="${v}" aria-pressed="${STYLE[k]===v}">${t}</button>`).join('')}</div></div>`;
const sw=(k,on,name)=>`<button type="button" class="flS" role="switch" data-tog="${k}" aria-checked="${STYLE[k]===on}" aria-label="${name}"><i></i></button>`;
const line=(name,small,...c)=>`<div class="flL"><span>${name}${small?`<small>${small}</small>`:''}</span>${c.join('')}</div>`;
const see=(k,n)=>`<button type="button" class="flB" data-see="${k}" aria-label="${showing===k?'Stop':'See'} ${n}">${showing===k?'Stop':'See it'}</button>`;
const subs=(g,a)=>`<div class="ykG flSub" role="group">${a.map(([v,t])=>`<button type="button" data-sub="${g}" data-v="${v}" aria-pressed="${ed.sub[g]===v}">${t}</button>`).join('')}</div>`;
// a saved clock's or a material's picture; one that hasn't got one yet is as it came, or drawn from its colours
const thumb=t=>{const l=t.look,m=l.style.mat,src=t.pic||(same(l,fresh(m))?`pictures/${m}.jpg`:'');return src?`<img src="${src}" alt="">`:mini(palLook(l),m);};
const STEP={
 mat:()=>`<div class="flM">${Object.keys(M).map(m=>`<button type="button" class="ykP${m===STYLE.mat?' on':''}" data-mat="${m}" aria-pressed="${m===STYLE.mat}">${thumb(matOf(m))}<b>${M[m].name}</b></button>`).join('')}</div>`
  +(same(look(),fresh(STYLE.mat))?'<p class="flN">Each one remembers how you left it, until you save it.</p>':`<button type="button" class="flT" data-reset="1">Put ${M[STYLE.mat].name} back to how it came</button>`),
 face:()=>`<div class="flF" role="group" aria-label="Clock face">${FACES.map(([v,t,i])=>`<button type="button" data-set="clock" data-v="${v}" aria-pressed="${STYLE.clock===v}"><span aria-hidden="true">${i}</span>${t}</button>`).join('')}</div>`
  +'<div class="flRows">'+seg2('Weight','',digital()?'nums':'hands',[['bold','Bold'],['fine','Fine']])
  +(digital()?seg2('Seconds',{on:'A dot travels round the time',dots:'One dot brightens each second'}[STYLE.dot]||'Not shown','dot',[['off','Off'],['on','Glide'],['dots','Dots']])
   :line('Second hand',M[STYLE.mat].secs,sw('secs','on','Second hand'))+line('Markings',M[STYLE.mat].marks,sw('face','marks','Markings')))
  +(STYLE.mat==='liquid'?line('Cut-out','The liquid shows only inside the clock',sw('cut','on','Cut-out')):'')+'</div>',
 col:()=>ed.sub.col==='pal'?`<h3>Palettes</h3><div class="flC" role="group" aria-label="Palettes">${(OWN?[['own',{...OWN,name:'Yours'}]]:[]).concat(Object.entries(PRESETS).filter(([id,p])=>id===palId||(p.sand?'sand':p.star?'stars':'liquid')===STYLE.mat)).map(([id,p])=>`<button type="button" data-pal="${id}" aria-pressed="${palId===id}">${mini(p)}${esc(p.name)}</button>`).join('')}<button type="button" data-luck="1"><i class="luck">?</i>Surprise me</button></div>
  <h3>Change one part <small>here, or tap it on the clock</small></h3><div class="flD">${parts().map(q=>`<button type="button" data-part="${q.id}"><i style="background:${fill(q.keys.map(val))}"></i>${q.name}</button>`).join('')}</div>`
  :ed.mix?'<div id="ykOnes" role="group" aria-label="One colour of it"></div><div class="ykR"><label for="ykHue">Colour</label><input type="range" id="ykHue" min="0" max="359"><label for="ykLit">Dark to light</label><input type="range" id="ykLit" min="3" max="98"></div>'
  :'<div id="ykIdeas" role="group" aria-label="Colours that suit it"></div>',
 move:()=>{const m=M[STYLE.mat];return subs('move',[['day','Touch and depth'],['mom','Moments']])+(ed.sub.move==='day'?line('Touch',STYLE.touch==='on'?m.touch+' Try it now, on the clock.':'The centre still opens Clocks',sw('touch','on','Touch'))+line('Parallax',STYLE.para==='on'&&depthNote()||m.para,sw('para','on','Parallax'))+(m.deep?line('Deep',STYLE.deep==='on'&&depthNote()||m.deep,sw('deep','on','Deep')):'')
  :line('On the hour',m.hour,see('hour','the hour'),sw('hours','spin','On the hour'))+line('Midnight',m.mid,see('mid','midnight'),sw('mid','on','Midnight'))+line('New Year',m.ny,see('ny','New Year'))+line('Sound',STYLE.nys==='on'?'On New Year’s Eve, open the clock and touch it once':m.nys,sw('nys','on','New Year sound')).replace('flL','flL sub'));}};
// a palette as a small clock: its ground, its swirls and its hands
function mini(p,m=STYLE.mat){const [a,b]=m==='stars'?(p.blades||[p.gh||p.highlight,p.gm||p.highlight]):[p.hands,p.hands],g=m==='sand'?`repeating-radial-gradient(circle at 50% 50%,${p.base} 0 4px,${p.c1} 5px 6.5px,${p.base} 8px 11px,${p.c2} 12px 13.5px,${p.base} 15px 16px)`
  :m==='stars'?`radial-gradient(circle at 25% 30%,${p.c1},transparent 60%),radial-gradient(circle at 80% 75%,${p.c2},transparent 60%),${p.base}`
  :`radial-gradient(circle at 18% 22%,${p.c1} 0 26%,transparent 44%),radial-gradient(circle at 85% 30%,${p.c2} 0 20%,transparent 40%),radial-gradient(circle at 70% 88%,${p.accent} 0 24%,transparent 44%),${p.base}`;
 return`<i style="background:${g}"><svg viewBox="0 0 40 40" fill="none" stroke-linecap="round" stroke-width="3.4"${m==='stars'?` style="filter:drop-shadow(0 0 2px ${a})"`:''}><path stroke="${a}" d="M20 20V11"/><path stroke="${b}" d="M20 20 31 25"/></svg></i>`;}
let drawn='';
function draw(){if(!ed)return;const c=ed.base&&find(ed.base),free=ed.step==='move',b=$('flBody');root.classList.toggle('free',free);
 $('flName').innerHTML=c?`<b>${esc(c.name)}</b>${dirty()?'<small>Changed</small>':''}`:`<b>${M[STYLE.mat].name}</b>`;$('ykSave').disabled=!!c&&!dirty();
 $('ykMake').querySelectorAll('[data-step]').forEach(x=>{x.setAttribute('aria-pressed',x.dataset.step===ed.step);x.hidden=ed.step==='col'&&ed.sub.col==='own';});$('flUp').hidden=$('flPart').hidden=!(ed.step==='col'&&ed.sub.col==='own');$('flPart').textContent=part().name;$('ykUndo').disabled=!ed.undo.length;
 const own=ed.step==='col'&&ed.sub.col==='own',key=ed.step+ed.sub.col+ed.sub.move+!!ed.mix,a=document.activeElement,fa=a&&b.contains(a)?[...a.attributes].filter(x=>x.name.startsWith('data-')&&x.name!=='data-drag').map(x=>`[${x.name}="${x.value}"]`).join(''):'';
 if(!own||drawn!==key){const row=b.querySelector('.flC'),sx=drawn===key&&row?row.scrollLeft:0,sy=drawn===key?b.scrollTop:0;b.innerHTML=STEP[ed.step]();b.scrollTop=sy;const r=b.querySelector('.flC');if(r){if(drawn===key)r.scrollLeft=sx;else{const on=r.querySelector('[aria-pressed=true]');if(on)r.scrollLeft=on.offsetLeft-r.clientWidth/2+30;}}
  if(own&&ed.mix){slide($('ykHue'),(v,from)=>{const t=v-from[0][1][0];for(const[k,[h,s,l]]of from)put(k,fromHsl(((h+t)%360+360)%360,from.length>1?s:s<.2?.8:s,from.length>1?l:Math.max(.12,Math.min(.9,l))));});
   slide($('ykLit'),(v,from)=>{const t=v/100-from[0][1][2];for(const[k,[h,s,l]]of from)put(k,fromHsl(h,s,Math.max(.03,Math.min(.98,l+t))));});}}
 drawn=key;if(own)drawOwn();if(fa){const f=b.querySelector(fa);if(f&&f!==document.activeElement)f.focus({preventScroll:true});}
 lift();}
function drawOwn(){const p=part();ed.part=p.id;const ks=keysNow();
 if(!ed.mix){const now=p.keys.map(val).join(),I=ideas(p),on=I.some(v=>v.join()===now);
  $('ykIdeas').innerHTML=I.map((v,i)=>`<button type="button" data-idea="${i}" aria-pressed="${v.join()===now}" aria-label="${p.name}, ${v.length>1?'blend':'colour'} ${i+1}" style="background:${fill(v)}"></button>`).join('')+`<button type="button" class="mix" data-mix="1" aria-pressed="${!on}" aria-label="Mix a colour"><i style="background:${fill(p.keys.map(val))}"></i></button>`;return;}
 $('ykOnes').hidden=p.keys.length<2;$('ykOnes').innerHTML=p.keys.length<2?'':`<button type="button" data-one="" aria-pressed="${!ed.one}">All</button>`+p.keys.map((k,i)=>`<button type="button" data-one="${k}" aria-pressed="${ed.one===k}" aria-label="Only colour ${i+1} of ${p.name}"><i style="background:${val(k)}"></i></button>`).join('');
 const now=ks.map(val),[h,s,l]=toHsl(now[0]),H=$('ykHue'),B=$('ykLit');if(!H.dataset.drag)H.value=Math.round(h);if(!B.dataset.drag)B.value=Math.round(l*100);const hh=+H.value;
 H.style.setProperty('--c',fromHsl(hh,1,.5));B.style.setProperty('--c',now[0]);B.style.setProperty('--g',`linear-gradient(90deg,#000,${fromHsl(hh,Math.max(s,.15),.5)},#fff)`);}
function lift(){if(!ed)return;const s=$('ykSheet').getBoundingClientRect(),r=Math.min(innerWidth,innerHeight)*.48,side=s.height>innerHeight*.9&&s.left>40;
 root.style.setProperty('--side',side?-(innerWidth-s.left)/2+'px':'0px');root.style.setProperty('--up',side?'0px':-Math.max(0,Math.min(innerHeight/2-(64+s.top)/2,innerHeight/2+r+8-s.top))+'px');}
addEventListener('resize',()=>setTimeout(lift,60));
function slide(el,fn){let from=null;el.addEventListener('input',()=>{if(!from){hold(true);from=keysNow().map(k=>[k,toHsl(val(k))]);}el.dataset.drag=1;fn(+el.value,from);applyPalette();after();});
 el.addEventListener('change',()=>{from=null;delete el.dataset.drag;draw();});}

function where(x,y){const u=Math.min(W,H)/2,cs=getComputedStyle(root),ox=parseFloat(cs.getPropertyValue('--side'))||0,oy=parseFloat(cs.getPropertyValue('--up'))||0;return[(x-ox-W/2)/u,-(y-oy-H/2)/u,24/u,x-ox,y-oy];}
const seg=(x,y,a,r)=>{const s=Math.sin(a),c=Math.cos(a),t=Math.max(0,Math.min(r,x*s+y*c));return Math.hypot(x-s*t,y-c*t);};
function touch(cx0,cy0){const[x,y,near,px,py]=where(cx0,cy0),S=state(),P=parts(),has=id=>P.some(p=>p.id===id),star=starsOn(),hit=[];
 if(digital()){const st=STYLE.clock==='stacked';if(Math.abs(x)<(st?.66:.82)&&Math.abs(y)<(st?.7:.24))return choose('time');}
 else{const a=seg(x,y,S.ha,star?.5:.52),b=seg(x,y,S.ma,star?.76:.8);if(a<near)hit.push([a,star?'hour':'time']);if(b<near)hit.push([b-.001,star?'minute':'time']);}
 if(has('secs')){const s=!digital()&&!star&&!sandOn()?seg(x,y,S.sa,.83):Math.hypot(x-Math.sin(S.sa)*.91,y-Math.cos(S.sa)*.91);if(s<near*(star||sandOn()?1.6:.6))hit.push([s,'secs']);}
 if(hit.length)return choose(hit.sort((a,b)=>a[0]-b[0])[0][1]);
 if(star)return choose('back');
 // in the liquid and the sand: the part whose colour is the closest to what was touched
 const m=Math.min(W,H),X=Math.round((px-(W-m)/2)/m*200),Y=Math.round((py-(H-m)/2)/m*200),bk=P.filter(p=>['back','flecks','base'].includes(p.id));
 if(X<2||Y<2||X>197||Y>197)return choose(ed.part==='back'?'base':'back');
 shot(200,(c,q)=>{if(!ed)return;const d=q.getImageData(X-1,Y-1,3,3).data,v=[0,1,2].map(i=>{let s=0;for(let j=0;j<9;j++)s+=d[j*4+i];return s/9/255;});let best=[9,'back'];
  for(const p of bk)for(const k of p.keys){const w=hex(val(k)),e=Math.hypot(...w.map((z,i)=>z-v[i]))*(p.id==='flecks'?1.15:1);if(e<best[0])best=[e,p.id];}
  choose(best[1]);});}
function choose(id){if(!ed)return;if(ed.step!=='col'||ed.sub.col!=='own')ed.mix=false;ed.part=id;ed.one=null;ed.step='col';ed.sub.col='own';draw();mark();$('flUp').focus({preventScroll:true});}
function up(){const p=ed.part,m=ed.mix;ed.one=null;if(m)ed.mix=false;else ed.sub.col='pal';draw();const f=$('flBody').querySelector(m?'[data-mix]':`[data-part=${p}]`);if(f)f.focus({preventScroll:true});}
let markT=0;function mark(){const g=$('ykRing'),u=Math.min(W,H)/2,S=state(),st=STYLE.clock==='stacked',star=starsOn(),id=ed.part,o=[];g.setAttribute('viewBox',`${-W/2} ${-H/2} ${W} ${H}`);
 const bar=(a,r,w)=>o.push(`<rect x="${-w}" y="${-r*u-w}" width="${2*w}" height="${r*u+2*w}" rx="${w}" transform="rotate(${a*180/Math.PI})"/>`);
 if(id==='hour'||id==='time'&&!digital())bar(S.ha,star?.5:.52,16);if(id==='minute'||id==='time'&&!digital())bar(S.ma,star?.76:.8,16);
 if(id==='time'&&digital()){const a=(st?.64:.8)*u,b=(st?.68:.22)*u;o.push(`<rect x="${-a}" y="${-b}" width="${2*a}" height="${2*b}" rx="22"/>`);}
 if(id==='secs')o.push(`<circle cx="${Math.sin(S.sa)*u*.91}" cy="${-Math.cos(S.sa)*u*.91}" r="20"/>`);
 g.innerHTML=o.join('');g.classList.remove('go');void g.getBoundingClientRect();g.classList.add('go');clearTimeout(markT);markT=setTimeout(()=>{g.innerHTML='';},1700);}

// ---- seeing a moment now: the clock goes to just before it, then comes back ----
let showing=null,showT=0,showWas=0;
function stopShow(){if(!showing)return;clearTimeout(showT);showing=null;const w=showWas;nyFade(()=>{off=w;window.NY_TRYING=false;});if(ed)draw();}
// New Year takes the controls away; when it ends, or the centre is touched, they come back where they were
let back=null;function comeBack(){const b=back;back=null;if(!b||ed||nyWas!==null||pn.classList.contains('open')||document.getElementById('ob').classList.contains('open'))return;if(b.o.base&&!find(b.o.base))return;$('ykSay').hidden=true;make(b.o);ed.undo=b.undo;ed.step='move';ed.sub.move='mom';draw();}
function show(k){if(showing===k)return stopShow();if(nyDip)return;if(k==='ny'){if(dirty())return tell('Save your changes first, then see New Year.');if(showing){clearTimeout(showT);showing=null;off=showWas;window.NY_TRYING=false;}const on=nyWas!==null;if(!on)back={o:ed.base?{base:ed.base}:{mat:STYLE.mat},undo:ed.undo};quit();nyStart();if(nyDip&&!on)tell((STYLE.nys==='on'?'New Year plays for two minutes.':'Sound is off, so New Year plays silently.')+' Touch the centre to stop.',null,6000);return;}
 if(!showing)showWas=off;clearTimeout(showT);showing=k;const d=new Date(Date.now()+showWas),lead=k==='hour'?14:16;
 if(k==='hour'){d.setHours(d.getHours()+1,0,0,0);if(d.getHours()===0)d.setHours(1);}else{d.setHours(24,0,0,0);if(!d.getMonth()&&d.getDate()===1)d.setDate(2);}
 nyFade(()=>{window.NY_TRYING=true;off=+d-lead*1000-Date.now();});showT=setTimeout(stopShow,(k==='hour'?38:42)*1000);draw();}

// ---- a question over the clock: a name, what to do with changes, or which to replace ----
let askTo=null;
function ask(kind,to){askTo=to||null;const c=ed.base&&find(ed.base),B=(d,t,k='')=>`<button type="button" data-ask="${d}" class="${k}">${t}</button>`;let n=1;while(F.list.some(x=>x.name===M[STYLE.mat].name+' '+n))n++;
 $('flAsk').querySelector('div').innerHTML=kind==='name'?`<h3 id="flAskH" tabindex="-1">Save to My clocks</h3><label>Name<input type="text" id="flIn" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${M[STYLE.mat].name} ${n}"></label>${B('new','Save','go')}${B('close','Not now')}`
  :kind==='full'?`<h3 id="flAskH" tabindex="-1">My clocks is full</h3><p>It holds six. Pick one to replace.</p><div class="flX">${F.list.map(x=>`<button type="button" class="ykP" data-over="${x.id}">${thumb(x)}<b>${esc(x.name)}</b></button>`).join('')}</div>${B('close','Not now')}`
  :`<h3 id="flAskH" tabindex="-1">${kind==='leave'?'Keep your changes?':'Save your changes'}</h3>${B('update','Update '+esc(c.name),'go')}${B('asnew','Save as a new clock')}${kind==='leave'?B('drop','Leave '+esc(c.name)+' as it was'):''}${B('close','Keep changing it')}`;
 $('flAsk').hidden=false;$('flAsk').querySelector('h3').focus({preventScroll:true});}
const unask=()=>{$('flAsk').hidden=true;};
const palLook=l=>l.pal==='own'?l.own:PRESETS[l.pal]||PRESETS.marquis;
// a material remembers a look until it's saved; then it starts afresh, so that "Start a new one" does
function renew(){for(const m in F.mats)if(F.list.some(c=>same(c.look,F.mats[m].look)))delete F.mats[m];}
function keep(id,name){let c=find(id);if(!c){c={id:newId(),name};F.list.push(c);}c.look=look();c.pic=null;if(name)c.name=name;F.on=ed.base=c.id;ed.was=look();renew();save();const to=askTo;unask();quit(to);return c;}

// ---- Clocks ----
let editing=false;
function list(){const n=F.list.length,L=$('flList'),y=$('pbody').scrollTop,mat=F.on?null:STYLE.mat;$('ykList').classList.toggle('few',!n);
 L.innerHTML=(n?`<div class="flH"><h3>My clocks</h3><button type="button" data-edit="1">${editing?'Done':'Edit'}</button></div><div class="flG${editing?' ed':''}">${F.list.map(c=>editing?`<div class="ykT"><div class="ykP">${thumb(c)}</div><button type="button" class="ykX" data-del="${c.id}" aria-label="Delete ${esc(c.name)}">×</button><input type="text" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" data-name="${c.id}" aria-label="Name" value="${esc(c.name)}"></div>`
  :`<button type="button" class="ykT ykP${F.on===c.id?' on':''}" data-wear="${c.id}"${F.on===c.id?' aria-current="true"':''}>${thumb(c)}<b>${esc(c.name)}</b><small>${F.on===c.id?'Showing. Tap to change':M[c.look.style.mat].name}</small></button>`).join('')}</div>`:'')
  +(editing?'':`<div class="flH"><h3>${n?'Start a new one':'Choose a material'}</h3></div><div class="flMats">${Object.keys(M).map(m=>`<button type="button" class="ykP${m===mat?' on':''}" data-mat="${m}">${thumb(matOf(m))}<span class="t"><b>${M[m].name}</b><small>${n?m===mat?'Showing':'':m===mat?M[m].line+'. Showing now':M[m].line}</small></span></button>`).join('')}</div>`);
 $('pbody').scrollTop=y;}
const listed=()=>pn.classList.contains('open')&&pn.classList.contains('clk');
function shown(clk){editing=false;if(clk)list();}
// deleting the one that shows puts its material on, as it was left: that may be a clock nobody has saved, so it's never written over
function del(id){const i=F.list.findIndex(c=>c.id===id);if(i<0)return;const[c]=F.list.splice(i,1),on=F.on;if(on===id){F.on=null;wearLook(matOf(c.look.style.mat).look);}save();if(!F.list.length)editing=false;list();tClk.focus({preventScroll:true});
 tell(c.name+' deleted.',()=>{F.list.splice(i,0,c);if(on===id&&!F.on&&!ed){F.on=id;wearLook(c.look);}save();if(listed())list();});}

document.body.insertAdjacentHTML('beforeend',`<svg id="ykRing" aria-hidden="true"></svg>
<div id="ykMake" role="dialog" aria-labelledby="ykTitle" hidden><h2 id="ykTitle" tabindex="-1">Make a clock</h2>
<div id="ykTop"><button type="button" id="flBack" aria-label="Back to Clocks"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5 8 12l6.5 7"/></svg></button><div id="flName" role="status"></div><button type="button" id="ykSave">Save</button><button type="button" id="flDone">Done</button></div>
<div id="ykSheet"><div id="ykIn"><div class="ykTabs"><button type="button" id="flUp" aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5 8 12l6.5 7"/></svg></button><b id="flPart"></b><button type="button" data-step="mat">Material</button><button type="button" data-step="face">Face</button><button type="button" data-step="col">Colour</button><button type="button" data-step="move">Motion</button><span></span><button type="button" id="ykUndo" aria-label="Undo"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11H9"/></svg></button></div><div id="flBody"></div></div></div></div>
<div id="flAsk" role="dialog" aria-modal="true" aria-labelledby="flAskH" hidden><div></div></div>
<div id="ykSay" role="status" hidden><span></span><button type="button">Undo</button></div>`);

$('ykMake').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!ed)return;const d=b.dataset;
 if(b.id==='flUp')up();else if(d.mix){ed.mix=true;draw();}else if(d.step){ed.step=d.step;ed.sub.col='pal';ed.mix=false;$('ykRing').innerHTML='';draw();}else if(d.sub){ed.sub[d.sub]=d.v;draw();}
 else if(d.mat){if(d.mat===STYLE.mat)return;stopShow();hold(true);wearLook(matOf(d.mat).look);after();}
 else if(d.reset){const l=look();hold(true);restyle(fresh(STYLE.mat));tell(M[STYLE.mat].name+' is back to how it came.',()=>{if(ed)restyle(l);});}
 else if(d.pal){hold(true);palId=d.pal;applyPalette();after();}
 else if(d.part)choose(d.part);
 else if(d.idea){hold(true);ed.one=null;const p=part(),v=ideas(p)[+d.idea];p.keys.forEach((k,i)=>put(k,v[i]));applyPalette();after();}
 else if('one' in d){ed.one=d.one||null;draw();}else if(d.luck)surprise();
 else if(d.set){if(STYLE[d.set]===d.v)return;hold(true);STYLE[d.set]=d.v;applyStyle();applyPalette();after();}
 else if(d.tog){const k=d.tog,on={face:'marks',hours:'spin'}[k]||'on';if(KEEP.includes(k))hold(true);setOption(k,STYLE[k]===on?k==='face'?'plain':'off':on);after();}
 else if(d.see)show(d.see);
 else if(b.id==='flBack')leave('list');else if(b.id==='flDone')leave();
 else if(b.id==='ykSave'){if(ed.base)ask('save');else ask(F.list.length>=MAX?'full':'name');}
 else if(b.id==='ykUndo'){const l=ed.undo.pop();if(l)restyle(l);}});
$('flAsk').addEventListener('click',e=>{if(e.target===$('flAsk'))return unask();const b=e.target.closest('button');if(!b||!ed)return;const k=b.dataset.ask,to=askTo;
 if(b.dataset.over){const i=F.list.findIndex(c=>c.id===b.dataset.over),old=F.list[i];let n=1;while(F.list.some(x=>x.name===M[STYLE.mat].name+' '+n))n++;F.list[i]={id:newId(),name:M[STYLE.mat].name+' '+n};const c=F.list[i];keep(c.id);tell(`${c.name} saved in place of ${old.name}.`,()=>{F.list[F.list.indexOf(c)]=old;const m=c.look.style.mat;if(!F.mats[m]||same(F.mats[m].look,fresh(m)))F.mats[m]={look:copy(c.look),pic:c.pic};if(F.on===c.id){F.on=null;if(!ed)wearLook(matOf(m).look);}save();if(listed())list();});}
 else if(k==='new'){const c=keep(null,$('flIn').value.trim().slice(0,24)||$('flIn').defaultValue);tell(c.name+' is in My clocks.');}
 else if(k==='update'){const c=find(ed.base),old=copy(c);keep(ed.base);tell(c.name+' updated.',()=>{Object.assign(c,old);save();if(F.on===c.id&&!ed)wearLook(c.look);if(listed())list();});}
 else if(k==='asnew'){ed.base&&(askTo=to);ask(F.list.length>=MAX?'full':'name',to);}
 else if(k==='drop'){unask();wearLook(ed.was);quit(to);}
 else unask();});
$('flAsk').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='flIn'){e.preventDefault();$('flAsk').querySelector('.go').click();}});
$('ykList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.wear){if(d.wear===F.on)make({base:d.wear});else{wear(d.wear);closePanel();const c=find(d.wear);if(!c.pic)snap(sandOn()?3500:1500);}}else if(d.mat)make({mat:d.mat});else if(d.del)del(d.del);
 else if(d.edit){editing=!editing;list();}});
$('ykList').addEventListener('change',e=>{const c=find(e.target.dataset.name);if(!c)return;c.name=e.target.value.trim().slice(0,24)||c.name;e.target.value=c.name;save();});
// a tap on the clock while it's being changed picks the part under it; under Motion the clock takes touches as it always does
let down=null;addEventListener('pointerdown',e=>{down=ed&&ed.step!=='move'&&e.isPrimary&&!e.target.closest('#ykTop,#ykSheet,#ykSay,#flAsk')?[e.clientX,e.clientY]:null;});
addEventListener('pointerup',e=>{const d=down;down=null;if(d&&ed&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<12)touch(e.clientX,e.clientY);});
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('flAsk').hidden)unask();else if(ed)leave();else return;e.stopImmediatePropagation();},true);
addEventListener('click',e=>{if(e.target===hub&&nyWas!==null){e.stopImmediatePropagation();nyStop();}},true);
if(!F){if(EMBED)F={on:null,list:[],mats:{}};else moveIn();}
renew();
if(F.on&&find(F.on))wearLook(find(F.on).look);else{F.on=null;const t=matOf(STYLE.mat),l=look();if(!same(t.look,l)){t.look=l;t.pic=null;}if(cantDraw&&!EMBED)tell(cantDraw);cantDraw='';}
snap(6000);
window.YK={refresh:draw,comeBack,shown,listed,shot,wearLook,look,fresh,make,touch,parts,MAX,get F(){return F;},get ed(){return ed;},get showing(){return showing;},M};
}
