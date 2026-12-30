// Your clocks (1.40.0): up to six whole clocks a person makes and names (material, hands or digits, options and colours), and the
// sheet that changes one on the clock itself. Tap a part of the clock, or its name, then pick a colour; the clock stays in view.
// index.html keeps the colours being worn in OWN (palId 'own'); everything else is here. Kept in lc.clocks: {on: id, list: [clock]}
// A clock: {id, name, pal, style, pic}. 24-hour time, On the hour and New Year sound belong to the person, not to a clock.
{
const MAX=6,KEEP=['mat','clock','hands','face','secs','nums','dot','cut','para','deep'],MAT={liquid:'Liquid',sand:'Sand',stars:'Starlight'};
const $=id=>document.getElementById(id),root=document.documentElement,copy=o=>JSON.parse(JSON.stringify(o));
const pickStyle=()=>Object.fromEntries(KEEP.map(k=>[k,STYLE[k]]));
let C={on:null,list:[]};try{const c=JSON.parse(store.get('lc.clocks')||'null');if(c&&Array.isArray(c.list))C={on:c.on||null,list:c.list.filter(x=>x&&x.id&&x.pal&&x.pal.base&&x.style).slice(0,MAX)};}catch(e){}
const save=()=>store.set('lc.clocks',JSON.stringify(C)),find=id=>C.list.find(c=>c.id===id),worn=()=>palId==='own'&&find(C.on)||null;
const newId=()=>crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random();

// the first time: a clock for each palette made before, in the material it was used in (in each of them, while there's room). What's showing stays as it is
function moveIn(){const L=[],K=STYLE.kept||{},base={secs:'on',face:'marks',para:'off',deep:'off',dot:'on'};let on=null;
 const look=m=>m===STYLE.mat?pickStyle():{...pickStyle(),...base,...Object.fromEntries(Object.entries(K[m]||{}).filter(([k])=>k in base)),mat:m};
 mine.forEach((p,i)=>{if(!p)return;const id='mine'+(i+1),used=[STYLE.mat,...Object.keys(MAT)].filter((m,j,a)=>a.indexOf(m)===j&&(m===STYLE.mat?palId===id:(K[m]||{}).pal===id));if(!used.length)used.push('liquid');
  used.forEach((m,j)=>{const pal={...p};delete pal.name;L.push({j,showing:palId===id&&m===STYLE.mat,c:{id:newId(),name:(mineName(i)+(j?', '+MAT[m]:'')).slice(0,24),pal,style:look(m)}});});});
 L.sort((a,b)=>a.j-b.j);C={on:null,list:L.slice(0,MAX).map(x=>x.c)};const w=L.find(x=>x.showing);if(w&&C.list.includes(w.c))on=w.c;
 for(const m in K)if(mineIdx(K[m].pal)>=0)K[m].pal=FIRST[m];
 if(mineIdx(palId)>=0){OWN={...palOf(palId)};delete OWN.name;palId='own';C.on=on&&on.id;applyPalette();applyStyle();}save();}
if(!EMBED&&!store.get('lc.clocks'))moveIn();

// ---- colours ----
const toHsl=h=>{const[r,g,b]=hex(h),a=Math.max(r,g,b),i=Math.min(r,g,b),d=a-i,l=(a+i)/2;return[d?(a===r?((g-b)/d+6)%6:a===g?(b-r)/d+2:(r-g)/d+4)*60:0,d?d/(1-Math.abs(2*l-1)):0,l];};
const fromHsl=(h,s,l)=>{const f=n=>{const k=(n+h/30)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1));};return toHex([f(0),f(8),f(4)]);};
const val=k=>fieldVal(OWN,k),of=m=>Object.values(PRESETS).filter(p=>(p.sand?'sand':p.star?'stars':'liquid')===m);
// the parts of the clock that's showing, and the colours each is made of
function parts(){const m=STYLE.mat,d=digital(),t=d?'Digits':'Hands',on=d?STYLE.dot!=='off':STYLE.secs==='on',P=[];
 if(m==='stars'){if(d)P.push(['time','Digits',['gh']]);else P.push(['hour','Hour',['gh']],['minute','Minute',['gm']]);if(on)P.push(['secs','Seconds',['gs']]);P.push(['back','Sky',['c1','c2']]);}
 else{const cut=m==='liquid'&&STYLE.cut==='on';if(!cut)P.push(['time',t,['hands']]);if(on&&!cut&&(m==='sand'?!d||STYLE.dot==='on':!d))P.push(['secs','Seconds',['highlight']]);
  if(m==='sand')P.push(['back','Sand',['c1','c2','accent','s1']],['base','Plate',['base']]);else P.push(['back','Liquid',['c1','c2','accent']],['flecks','Flecks',['s1','s2','s3']],['base','Background',['base']]);}
 return P.map(([id,name,keys])=>({id,name,keys}));}
const LIGHTS=['#ffa21f','#ff2a32','#ff3fb4','#b44dff','#3f9dff','#38e8ff','#38ff7a','#fff1d6'];
// what goes well there: whole blends for the parts made of several colours
function ideas(p){const m=STYLE.mat,ks=p.keys,dark=lum(hex(OWN.base))<.4;
 if(ks.length>1)return of(m).map(q=>ks.map(k=>q[k]));
 if(m==='stars')return LIGHTS.map(x=>[x]);
 if(p.id==='base')return[...new Set([...of(m).map(q=>q.base),...(m==='sand'?['#1b1030','#0d2a1c','#e9e4da']:['#101a2e','#fde8e4','#dff1e8'])])].map(x=>[x]);
 if(p.id==='secs')return['#ff1a94','#e0242f','#ff7a2e','#f2c84b','#16b3a3','#3f9dff','#8c5cff',dark?'#ffffff':'#14171c'].map(x=>[x]);
 return(dark?['#ffffff','#fff1d2','#ffd584','#ffb59e','#ffb0d8','#cbb8ff','#9fe6ff','#a8f0c8']:['#14171c','#4a1a24','#7a4a7e','#6e2a44','#2a3f7e','#14595a','#5c432c','#a3214f']).map(x=>[x]);}
function put(k,v){OWN[k]=v;if(k==='c1')delete OWN.deep;if(k==='hands')delete OWN.wisp;if(k==='c1'||k==='c2')delete OWN.star;}

// ---- wearing a clock ----
function wearLook(pal,style){OWN=copy(pal);Object.assign(STYLE,style);palId='own';applyPalette();applyStyle();}
function wear(id){const c=find(id);if(!c)return;C.on=id;save();wearLook(c.pal,c.style);if(!c.pic)picture(u=>{c.pic=u;save();});rows();}
// a picture of what's showing, for the list. A canvas can only be read in the same moment it was drawn, so this waits for the next drawing
function shot(size,fn,tries=40){requestAnimationFrame(()=>{const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),m=Math.min(W,H),w=m*D,sx=(W*D-w)/2,sy=(H*D-w)/2,at=[sx,sy,w,w,0,0,size,size];c.width=c.height=size;
 x.fillStyle=OWN?OWN.base:'#000';x.fillRect(0,0,size,size);const cv=sandOn()?SAND.canvas:starsOn()?STARS.canvas:bg,k=cv.width/(W*D);
 try{const y=document.createElement('canvas');y.width=y.height=4;const q=y.getContext('2d');q.drawImage(cv,cv.width*.3,cv.height*.3,cv.width*.4,cv.height*.4,0,0,4,4);if(!q.getImageData(0,0,4,4).data.some((v,i)=>i%4===3&&v)){if(tries)shot(size,fn,tries-1);return;}}catch(e){return;}
 x.drawImage(cv,sx*k,sy*k,w*k,w*k,0,0,size,size);if(cv===bg&&ck.style.visibility!=='hidden'){x.globalCompositeOperation={multiply:'multiply',screen:'screen'}[getComputedStyle(ck).mixBlendMode]||'source-over';x.drawImage(ck,...at);}
 fn(c,x);});}
const picture=(fn,wait=1400)=>setTimeout(()=>shot(320,c=>fn(c.toDataURL('image/jpeg',.8))),wait);

// ---- a word at the bottom, with a way back ----
let sayT=0;function tell(t,undo){const b=$('ykSay');b.hidden=false;b.firstChild.textContent=t;const u=b.lastChild;u.hidden=!undo;u.onclick=()=>{b.hidden=true;undo();};clearTimeout(sayT);sayT=setTimeout(()=>{b.hidden=true;},undo?7000:3200);}

// ---- changing a clock ----
let ed=null;                                            // {id, name, was, undo, part, one, tab}: one is the colour picked out of a part that has several
const snap=()=>({pal:copy(OWN),style:pickStyle()});
function change(id){const c=id&&find(id);if(!c&&C.list.length>=MAX){openList();tell(FULL);return;}
 const was={palId,own:OWN&&copy(OWN),style:copy(STYLE),on:C.on};if(c&&(C.on!==id||palId!=='own')){C.on=id;wearLook(c.pal,c.style);}
 if(palId!=='own'){const p=palOf(palId),L=PAL.stars;OWN=copy(p);if(p.blades)[OWN.gh,OWN.gm]=p.blades;delete OWN.blades;delete OWN.sand;delete OWN.name;palId='own';}
 if(!c)C.on=null;let n=1;while(C.list.some(x=>x.name===MAT[STYLE.mat]+' '+n))n++;
 ed={id:c?c.id:null,name:c?c.name:MAT[STYLE.mat]+' '+n,was,undo:[],part:parts()[0].id,one:null,tab:'col',at:0};
 closePanel();closeList(true);root.classList.add('making');$('ykMake').hidden=false;$('ykName').value=ed.name;applyPalette();applyStyle();draw();mark();setTimeout(()=>$('ykTitle').focus({preventScroll:true}),60);}
function hold(){const n=performance.now();if(n-ed.at>700||!ed.undo.length)ed.undo.push(snap());ed.at=n;if(ed.undo.length>60)ed.undo.shift();}
function done(){root.classList.remove('making');root.style.removeProperty('--up');root.style.removeProperty('--side');$('ykMake').hidden=true;$('ykRing').innerHTML='';ed=null;rows();hub.focus({preventScroll:true});}
function putBack(w){OWN=w.own;for(const k in STYLE)delete STYLE[k];Object.assign(STYLE,copy(w.style));palId=w.palId;C.on=w.on;applyPalette();applyStyle();}
function cancel(){if(!ed)return;const e=ed,mine=snap(),changed=e.undo.length>0;putBack(e.was);done();
 if(changed)tell('Changes dropped.',()=>{const w=e.was;wearLook(mine.pal,mine.style);C.on=e.id;change0(e,w);});}
function change0(e,was){ed={...e,was};root.classList.add('making');$('ykMake').hidden=false;$('ykName').value=ed.name;draw();}
function keep(){const name=$('ykName').value.trim().slice(0,24)||ed.name,id=ed.id||newId();let c=find(id);if(!c){c={id};C.list.push(c);}
 Object.assign(c,{name,...snap()});C.on=id;applyPalette();save();done();tell('Saved as '+name+'.');picture(u=>{c.pic=u;save();},900);}
function set(keys,vals){keys.forEach((k,i)=>put(k,vals[i]));applyPalette();draw();}
function surprise(){hold();const m=STYLE.mat,L=of(m),q=L[Math.floor(Math.random()*L.length)],t=30+Math.random()*300,turn=h=>{const[a,s,l]=toHsl(h);return fromHsl((a+t)%360,s,l);};
 for(const k of['base','c1','c2','accent','highlight','hands','s1','s2','s3'])put(k,turn(q[k]));
 if(m==='stars'){const a=Math.random()*360,b=a+[0,0,35,150,180,210][Math.floor(Math.random()*6)];OWN.gh=fromHsl(a,1,.58);OWN.gm=fromHsl(b%360,1,.58);OWN.gs=fromHsl((b+40)%360,1,.75);}
 else{const dark=lum(hex(OWN.base))<.4;let[h,s,l]=toHsl(OWN.hands);for(let i=0;i<20&&Math.abs(lum(hex(OWN.hands))-lum(hex(OWN.base)))<.38;i++){l=dark?Math.min(.97,l+.05):Math.max(.05,l-.05);OWN.hands=fromHsl(h,s,l);}}
 applyPalette();draw();}

const part=()=>{const P=parts();return P.find(p=>p.id===ed.part)||P[0];},keysNow=()=>{const p=part();return ed.one&&p.keys.includes(ed.one)?[ed.one]:p.keys;};
const fill=v=>v.length>1?`linear-gradient(135deg,${v.map((c,i)=>`${c} ${i*100/v.length}% ${(i+1)*100/v.length}%`).join(',')})`:v[0];
function draw(){if(!ed)return;const P=parts(),p=part();ed.part=p.id;const ks=keysNow(),now=ks.map(val),[h,s,l]=toHsl(now[0]);
 $('ykMake').querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===ed.tab));$('ykCol').hidden=ed.tab!=='col';$('ykKind').hidden=ed.tab!=='kind';
 const keepF=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset:{},f=keepF.part?`[data-part=${keepF.part}]`:keepF.idea?`[data-idea="${keepF.idea}"]`:keepF.one?`[data-one=${keepF.one}]`:null;
 $('ykParts').innerHTML=P.map(q=>`<button type="button" data-part="${q.id}" aria-pressed="${q.id===p.id}"><i style="background:${fill(q.keys.map(val))}"></i>${q.name}</button>`).join('');
 const I=ideas({...p}),same=v=>v.join()===p.keys.map(val).join();
 $('ykIdeas').innerHTML=I.map((v,i)=>`<button type="button" data-idea="${i}" aria-pressed="${ks.length===1&&p.keys.length>1?false:same(v)}" aria-label="${p.name}, ${v.length>1?'blend':'colour'} ${i+1}" style="background:${fill(v)}"></button>`).join('');
 $('ykOnes').hidden=p.keys.length<2;$('ykOnes').innerHTML=p.keys.length<2?'':p.keys.map((k,i)=>`<button type="button" data-one="${k}" aria-pressed="${ed.one===k}" aria-label="Only colour ${i+1} of ${p.name}"><i style="background:${val(k)}"></i></button>`).join('');
 const H=$('ykHue'),B=$('ykLit');if(!H.dataset.drag)H.value=Math.round(h);if(!B.dataset.drag)B.value=Math.round(l*100);const hh=+H.value;
 H.style.setProperty('--c',fromHsl(hh,1,.5));B.style.setProperty('--c',now[0]);B.style.setProperty('--g',`linear-gradient(90deg,#000,${fromHsl(hh,Math.max(s,.15),.5)},#fff)`);
 $('ykUndo').disabled=!ed.undo.length;$('ykKind').querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',STYLE[b.dataset.set]===b.dataset.v));
 if(f){const b=$('ykMake').querySelector(f);if(b)b.focus({preventScroll:true});}
 lift();}
// the clock moves up (or aside, on a phone held sideways) so that the sheet never covers it
function lift(){if(!ed)return;const s=$('ykSheet').getBoundingClientRect(),r=Math.min(innerWidth,innerHeight)*.48,side=s.height>innerHeight*.9&&s.left>40;
 root.style.setProperty('--side',side?-(innerWidth-s.left)/2+'px':'0px');root.style.setProperty('--up',side?'0px':-Math.max(0,Math.min(innerHeight/2-(64+s.top)/2,innerHeight/2+r+8-s.top))+'px');}
addEventListener('resize',()=>setTimeout(lift,60));
function slide(el,fn){let from=null;el.addEventListener('input',()=>{if(!from){hold();from=keysNow().map(k=>[k,toHsl(val(k))]);}el.dataset.drag=1;fn(+el.value,from);applyPalette();draw();});
 el.addEventListener('change',()=>{from=null;delete el.dataset.drag;draw();});}

// ---- which part is under the finger ----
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
function choose(id){if(!ed)return;ed.part=id;ed.one=null;ed.tab='col';draw();mark();const b=$('ykParts').querySelector('[aria-pressed=true]');if(b)b.scrollIntoView({inline:'center',block:'nearest',behavior:CALM.matches?'auto':'smooth'});}
// a dashed line round the part just chosen, for a moment
let markT=0;function mark(){const g=$('ykRing'),u=Math.min(W,H)/2,S=state(),st=STYLE.clock==='stacked',star=starsOn(),id=ed.part,o=[];g.setAttribute('viewBox',`${-W/2} ${-H/2} ${W} ${H}`);
 const bar=(a,r,w)=>o.push(`<rect x="${-w}" y="${-r*u-w}" width="${2*w}" height="${r*u+2*w}" rx="${w}" transform="rotate(${a*180/Math.PI})"/>`);
 if(id==='hour'||id==='time'&&!digital())bar(S.ha,star?.5:.52,16);if(id==='minute'||id==='time'&&!digital())bar(S.ma,star?.76:.8,16);
 if(id==='time'&&digital()){const a=(st?.64:.8)*u,b=(st?.68:.22)*u;o.push(`<rect x="${-a}" y="${-b}" width="${2*a}" height="${2*b}" rx="22"/>`);}
 if(id==='secs')o.push(`<circle cx="${Math.sin(S.sa)*u*.91}" cy="${-Math.cos(S.sa)*u*.91}" r="20"/>`);
 g.innerHTML=o.join('');g.classList.remove('go');void g.getBoundingClientRect();g.classList.add('go');clearTimeout(markT);markT=setTimeout(()=>{g.innerHTML='';},1700);}

// ---- the list ----
const FULL='Six saved. Delete one to make room.';let editing=false;
const esc2=t=>esc(t),face=c=>c.pic?`<img src="${c.pic}" alt="">`:`<i style="background:${chip(c.pal)}"></i>`;
function list(){const n=C.list.length,on=worn();$('ykEdit').hidden=!n;$('ykEdit').textContent=editing?'Done':'Edit';$('ykDone').hidden=editing;$('ykFull').hidden=n<MAX;$('ykFull').textContent=FULL;
 $('ykGrid').innerHTML=C.list.map(c=>editing?`<div class="ykT"><button type="button" class="ykP" data-change="${c.id}" aria-label="Change ${esc2(c.name)}">${face(c)}<span>Change</span></button><button type="button" class="ykX" data-del="${c.id}" aria-label="Delete ${esc2(c.name)}">×</button><input type="text" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" data-name="${c.id}" aria-label="Name" value="${esc2(c.name)}"></div>`
  :`<button type="button" class="ykT ykP${on===c?' on':''}" data-wear="${c.id}"${on===c?' aria-current="true"':''}>${face(c)}<b>${esc2(c.name)}</b><small>${MAT[c.style.mat]||''}</small></button>`).join('')
  +(n<MAX&&!editing?`<button type="button" class="ykT ykP ykN" data-new="1"><i>+</i><b>Make your own</b><small>Starts from what’s showing</small></button>`:'');}
function openList(){closePanel();editing=false;list();$('ykList').hidden=false;root.classList.add('listing');setTimeout(()=>$('ykH').focus({preventScroll:true}),60);}
function closeList(quiet){if($('ykList').hidden)return;$('ykList').hidden=true;root.classList.remove('listing');rows();if(!quiet)hub.focus({preventScroll:true});}
function del(id){const i=C.list.findIndex(c=>c.id===id);if(i<0)return;const[c]=C.list.splice(i,1),on=C.on;if(on===id)C.on=null;save();if(!C.list.length)editing=false;list();$('ykH').focus({preventScroll:true});
 tell(c.name+' deleted.',()=>{C.list.splice(i,0,c);C.on=on;save();list();rows();});}
function rows(){const n=C.list.length,w=worn();$('ykRow').querySelector('small').textContent=n?`${n} of ${MAX} saved`+(w?`. Showing ${w.name}`:''):'Save whole clocks and switch between them';
 $('ykNow').querySelector('.l').firstChild.textContent=w?'Change '+w.name:'Make this clock your own';}

document.body.insertAdjacentHTML('beforeend',`<svg id="ykRing" aria-hidden="true"></svg>
<div id="ykMake" role="dialog" aria-labelledby="ykTitle" hidden><h2 id="ykTitle" tabindex="-1">Change this clock</h2>
<div id="ykTop"><button type="button" id="ykCancel">Cancel</button><input type="text" id="ykName" aria-label="Name of this clock" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"><button type="button" id="ykSave">Save</button></div>
<div id="ykSheet"><div id="ykIn"><div class="ykTabs"><button type="button" data-tab="col">Colours</button><button type="button" data-tab="kind">Clock</button><span></span><button type="button" id="ykUndo">Undo</button><button type="button" id="ykLuck">Surprise me</button></div>
<div id="ykCol"><div id="ykParts" role="group" aria-label="Part of the clock"></div><div id="ykIdeas" role="group" aria-label="Colours that suit it"></div>
<div class="ykS"><div id="ykOnes" role="group" aria-label="One colour of it"></div><div class="ykR"><input type="range" id="ykHue" min="0" max="359" aria-label="Colour"><input type="range" id="ykLit" min="3" max="98" aria-label="Dark to light"></div></div></div>
<div id="ykKind"><div class="ykG" role="group" aria-label="Made of"><button type="button" data-set="mat" data-v="liquid">Liquid</button><button type="button" data-set="mat" data-v="sand">Sand</button><button type="button" data-set="mat" data-v="stars">Starlight</button></div>
<div class="ykG" role="group" aria-label="Clock"><button type="button" data-set="clock" data-v="hands">Hands</button><button type="button" data-set="clock" data-v="digits">Digits</button><button type="button" data-set="clock" data-v="stacked">Stacked</button></div></div></div></div></div>
<div id="ykList" role="dialog" aria-labelledby="ykH" hidden><div><header><h2 id="ykH" tabindex="-1">Your clocks</h2><button type="button" id="ykEdit">Edit</button><button type="button" id="ykDone">Done</button></header><p id="ykFull" hidden></p><div id="ykGrid"></div></div></div>
<div id="ykSay" role="status" hidden><span></span><button type="button">Undo</button></div>`);

const sheet=$('ykMake');
sheet.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!ed)return;const d=b.dataset;
 if(d.part){choose(d.part);}
 else if(d.idea){hold();ed.at=0;ed.one=null;const p=part();set(p.keys,ideas(p)[+d.idea]);}
 else if(d.one){ed.one=ed.one===d.one?null:d.one;draw();}
 else if(d.tab){ed.tab=d.tab;draw();}
 else if(d.set){if(STYLE[d.set]===d.v)return;hold();ed.at=0;STYLE[d.set]=d.v;applyStyle();applyPalette();draw();}
 else if(b.id==='ykCancel')cancel();else if(b.id==='ykSave')keep();
 else if(b.id==='ykUndo'){const s=ed.undo.pop();if(s){ed.at=0;wearLook(s.pal,s.style);draw();}}
 else if(b.id==='ykLuck'){surprise();ed.at=0;}});
slide($('ykHue'),(v,from)=>{const t=v-from[0][1][0];for(const[k,[h,s,l]]of from)put(k,fromHsl(((h+t)%360+360)%360,from.length>1?s:s<.2?.8:s,from.length>1?l:Math.max(.12,Math.min(.9,l))));});
slide($('ykLit'),(v,from)=>{const t=v/100-from[0][1][2];for(const[k,[h,s,l]]of from)put(k,fromHsl(h,s,Math.max(.03,Math.min(.98,l+t))));});
$('ykName').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur();});
$('ykList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.wear){wear(d.wear);closeList();}else if(d.new)change(null);else if(d.change)change(d.change);else if(d.del)del(d.del);
 else if(b.id==='ykEdit'){editing=!editing;list();}else if(b.id==='ykDone')closeList();});
$('ykList').addEventListener('change',e=>{const c=find(e.target.dataset.name);if(!c)return;c.name=e.target.value.trim().slice(0,24)||c.name;e.target.value=c.name;save();});
$('ykRow').addEventListener('click',openList);$('ykNow').addEventListener('click',()=>{const w=worn();change(w?w.id:null);});
// a tap on the clock while it's being changed picks the part under it
let down=null;addEventListener('pointerdown',e=>{down=ed&&e.isPrimary&&!e.target.closest('#ykTop,#ykSheet,#ykSay')?[e.clientX,e.clientY]:null;});
addEventListener('pointerup',e=>{const d=down;down=null;if(d&&ed&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<12)touch(e.clientX,e.clientY);});
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(ed){e.stopImmediatePropagation();cancel();}else if(!$('ykList').hidden){e.stopImmediatePropagation();closeList();}},true);
// options changed in Settings belong to the clock that's showing, as with a watch face; another material or palette takes it off
stEl.addEventListener('click',e=>{const w=worn();if(w&&e.target.closest('.seg[data-k],[role=switch],.tile')){w.style=pickStyle();save();picture(u=>{w.pic=u;save();});}rows();});
ps.addEventListener('click',rows);rows();
if(worn()&&!worn().pic)picture(u=>{const c=worn();if(c&&!c.pic){c.pic=u;save();}},4000);
window.YK={shot,wearLook,get list(){return C.list;},get ed(){return ed;},openList,change,touch,parts,MAX};
}
