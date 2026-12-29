// Nudges (1.26.0): your own words at a time you pick, once, every day or on chosen days.
//
// A web page can't ring by itself once it's closed, so Float, bitScribbles' small server, sends a push at the time
// (its docs/reminders-v1.md), and sw.js writes the notification from the words kept here. Float gets a number, the time
// and the days of each reminder, the push address and the time zone; never the words. If the clock is on display, the
// words also appear on it until touched; that part needs no server and no permission.
//
// People see "Nudges", the studio's name for these. The code and Float say "reminders": Float's own "nudges" are the
// single daily kind that Clear Tracker and Notelets use.
//
// Loaded after index.html's own script, and uses its store, STYLE, off, detected() and installed().
(()=>{if(EMBED)return;   // a guest in another page has no nudges
const FLOAT='https://sync.bitscribbles.com',MAX=20,MIN=60e3,DAY=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const box=document.getElementById('rmBody'),say=document.getElementById('say'),two=n=>String(n).padStart(2,'0');
// list: {id 0-19, words, time 'HH:MM', rep 'once'|'daily'|'days', days [1 Monday … 7], date (a once's day), on, since}
// token: Float's, for this phone's list; next: when Float will send each; dirty: Float hasn't had the latest yet
let R={list:[],token:null,next:{},zone:null,dirty:false};
try{const s=JSON.parse(store.get('lc.reminders')||'null');if(s&&Array.isArray(s.list))R={...R,...s};}catch(e){}

// ---- when ----
const zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone;
const ymd=d=>`${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`;
const onDay=(day,time)=>{const[h,m]=time.split(':').map(Number),d=new Date(day);d.setHours(h,m,0,0);return d.getTime();};
function onceDay(time){const now=Date.now(),t=new Date();if(onDay(t,time)<=now)t.setDate(t.getDate()+1);return ymd(t);}
const onceAt=r=>{const[y,m,d]=r.date.split('-').map(Number);return onDay(new Date(y,m-1,d),r.time);};
// Float's own answer first: after a flight it may differ from this phone's clock
const rangAt=r=>R.next[r.id]??onceAt(r),past=(r,by=0)=>r.rep==='once'&&rangAt(r)+by<=Date.now();
const live=r=>r.on&&!past(r);
const clockTime=t=>{const[h,m]=t.split(':').map(Number);return new Date(2026,0,1,h,m).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit',hourCycle:STYLE.h24==='on'?'h23':'h12'});};
function when(r){
 if(r.rep==='daily'||r.days.length===7&&r.rep==='days')return 'Every day';
 if(r.rep==='once')return !live(r)?'Once':r.date===ymd(new Date())?'Once, today':'Once, tomorrow';
 if(r.days.join()==='1,2,3,4,5')return 'Weekdays';if(r.days.join()==='6,7')return 'Weekends';
 const n=r.days.map(d=>DAY[d-1]+'s');return n.length<2?n[0]:n.slice(0,-1).join(', ')+' and '+n[n.length-1];}

// ---- kept on this phone; a copy where the service worker can read it ----
function keep(){
 store.set('lc.reminders',JSON.stringify(R));
 if(!window.caches)return Promise.resolve();
 const words={};for(const r of R.list)words[r.id]={words:r.words,time:clockTime(r.time)};
 return caches.open('lc-reminders').then(c=>c.put('list',new Response(JSON.stringify({token:R.token,words})))).catch(()=>{});}
/** What the service worker heard from Float while the page was closed. */
async function heard(){
 try{const c=await caches.open('lc-reminders'),r=await c.match('next');if(!r)return;
  const h=await r.json();await c.delete('next');if(h.token===R.token)took(h.next,h.zone);}catch(e){}}
/** When Float says each is due. A once it no longer lists has gone: after a flight west its time comes round again, so note it as past. */
function took(next,z){
 for(const r of R.list)if(r.on&&r.rep==='once'&&!(r.id in next)&&r.id in R.next)next[r.id]=Math.min(R.next[r.id],Date.now());
 R.next=next;R.zone=z;}

// ---- Float ----
function support(){                                   // iPhone and iPad: only from the Home Screen
 const os=detected().os;if((os==='iphone'||os==='ipad')&&!installed())return 'home';
 return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window?'ok':'none';}
const allowed=()=>support()==='ok'&&Notification.permission==='granted';
let problem='';
class Trouble extends Error{}
async function call(method,path,body,token){
 let r;try{r=await fetch(FLOAT+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
  body:body?JSON.stringify(body):undefined,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15e3)});}
 catch(e){throw new Trouble('offline');}
 if(r.ok||r.status===404)return r;
 throw new Trouble(r.status===429?'slow':'server');}
const worker=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Trouble('server')),1e4))]);
async function subscribe(fresh){
 const w=await worker(),old=await w.pushManager.getSubscription();
 if(old&&!fresh)return old;if(old)await old.unsubscribe();
 const k=await call('GET','/v1/nudges/key');if(!k.ok)throw new Trouble('server');
 const s=atob((await k.json()).publicKey.replace(/-/g,'+').replace(/_/g,'/'));
 return w.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(s,c=>c.charCodeAt(0))});}
const wire=r=>({id:r.id,time:r.time,...(r.rep==='once'?{on:r.date}:r.rep==='days'?{days:r.days}:{})});
/** Tells Float the list as it stands. One at a time; whatever changed meanwhile goes in the next. */
let line=Promise.resolve();
const sync=()=>line=line.then(async()=>{
 await heard();
 // A once goes from the list half an hour after its time: sooner, and one still on its way would be called off
 for(const r of R.list)if(r.on&&past(r,30*MIN))r.on=false;
 const send=R.list.filter(r=>r.on),token=R.token,sent=JSON.stringify(send);
 try{
  if(!send.length||!allowed()){
   if(token){await call('DELETE','/v1/reminders',null,token);R.token=null;R.next={};
    await worker().then(w=>w.pushManager.getSubscription()).then(s=>s&&s.unsubscribe()).catch(()=>{});}
  }else{
   const z=zone(),list=send.map(wire);let r=null;
   if(token){r=await call('PUT','/v1/reminders',{subscription:(await subscribe()).toJSON(),zone:z,reminders:list},token);
    if(r.status===404){R.token=null;R.next={};r=null;}}
   if(!r&&send.some(live)){r=await call('POST','/v1/reminders',{subscription:(await subscribe(!!token)).toJSON(),zone:z,reminders:list});
    if(!r.ok)throw new Trouble('server');}
   if(r){const a=await r.json();if(a.token)R.token=a.token;
    took(a.next,z);}}
  R.dirty=JSON.stringify(R.list.filter(r=>r.on))!==sent;problem='';
 }catch(e){R.dirty=true;problem=e instanceof Trouble?e.message:'server';}
 await keep();note();rows();});
let syncedAt=0;
function maybeSync(){if(document.visibilityState!=='visible'||!R.list.length&&!R.token)return;
 if(R.dirty||R.zone!==zone()||Date.now()-syncedAt>10*MIN){syncedAt=Date.now();sync();}}

// ---- Settings ----
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(props))k in e&&k!=='list'?e[k]=v:e.setAttribute(k,v);e.append(...kids);return e;};
const phone=()=>({iphone:'iPhone',ipad:'iPad',android:'phone'})[detected().os]||'computer';
let form=null,listEl=null,noteEl=null;
function note(){if(!noteEl)return;
 const s=support(),any=R.list.some(live);
 noteEl.textContent=s==='none'?"This browser can't show notifications, so nudges appear only on the clock, while it's open."
  :Notification.permission==='denied'?`Notifications are off for Liquid Clock on this ${phone()}, so nudges appear only on the clock, while it's open. You can allow them in the ${phone()}'s settings.`
  :any&&problem==='offline'?"Saved here, but the server that sends your nudges couldn't be reached. Until it is, they appear only on the clock, while it's open. The clock keeps trying."
  :any&&problem?"Saved here, but the server that sends your nudges isn't answering properly. Until it does, they appear only on the clock, while it's open. The clock keeps trying."
  :`A nudge is a reminder in your own words. It arrives as a notification with your ${phone()}'s usual sound, even when the clock is closed. Silent mode or a Focus can quiet it, so don't rely on it to wake you.`;}
function rows(){if(!listEl)return;
 const f=document.activeElement&&listEl.contains(document.activeElement)?document.activeElement.dataset.f:null;
 listEl.replaceChildren(...[...R.list].sort((a,b)=>a.time<b.time?-1:a.time>b.time?1:a.id-b.id).map(r=>{
  const open=el('button',{type:'button',className:'remE'},el('span',{className:'tm',textContent:clockTime(r.time)}),el('span',{className:'l'},r.words,el('small',{textContent:when(r)})));
  open.dataset.f='e'+r.id;open.addEventListener('click',()=>edit(r));
  const sw=el('button',{type:'button',className:'remS',role:'switch','aria-checked':String(live(r)),'aria-label':`${r.words}, ${clockTime(r.time)}`},el('span',{className:'sw','aria-hidden':'true'}));
  sw.dataset.f='s'+r.id;sw.addEventListener('click',()=>{if(live(r))turnOff(r);else turnOn(r);changed();});
  return el('li',{className:'rem'},open,sw);}));
 if(f)listEl.querySelector(`[data-f="${f}"]`)?.focus({preventScroll:true});}
function turnOn(r){r.on=true;r.since=Date.now();if(r.rep==='once')r.date=onceDay(r.time);delete R.next[r.id];ask();}
function turnOff(r){r.on=false;delete R.next[r.id];}
let asked=null;
function ask(){                                       // the question comes only from a tap, so ask before anything else
 if(support()==='ok'&&Notification.permission==='default')asked=Promise.resolve(Notification.requestPermission()).catch(()=>{});}
function changed(){R.dirty=true;keep();note();rows();const a=asked;asked=null;syncedAt=Date.now();return Promise.resolve(a).then(sync);}
function show(focus){form=null;
 if(support()==='home'){listEl=noteEl=null;
  const how=el('button',{type:'button',className:'rmBtn',textContent:'How to install'});how.addEventListener('click',()=>{closePanel();openWelcome(2,hub);});
  box.replaceChildren(el('p',{className:'note',textContent:`Nudges are reminders in your own words. They work once Liquid Clock is on your Home Screen: your ${phone()} only lets it send them from there.`}),how);return;}
 listEl=el('ul',{className:'rems'});noteEl=el('p',{className:'note',role:'status'});
 const add=el('button',{type:'button',className:'rmBtn',id:'rmAdd',textContent:'Add a nudge'});add.addEventListener('click',()=>edit(null));
 box.replaceChildren(listEl,...(R.list.length<MAX?[add]:[]),noteEl);rows();note();
 if(focus)(listEl.querySelector(`[data-f="${focus}"]`)||add).focus({preventScroll:true});}
function edit(r){
 listEl=noteEl=null;const soon=new Date(Date.now()+60*MIN);
 form={rep:r?r.rep:'once',days:r?[...r.days]:[]};
 const words=el('input',{type:'text',id:'rmWords',maxLength:80,autocomplete:'off',value:r?r.words:''}),time=el('input',{type:'time',id:'rmTime',value:r?r.time:two(soon.getHours())+':00'});
 const err=el('p',{className:'rmErr',id:'rmErr',role:'alert'});
 const reps=[['once','Once'],['daily','Daily'],['days','Days']].map(([v,l])=>{const b=el('button',{type:'button',textContent:l});b.dataset.r=v;b.addEventListener('click',()=>{form.rep=v;paint();});return b;});
 const days=DAY.map((n,i)=>{const b=el('button',{type:'button',textContent:n[0],'aria-label':n});b.addEventListener('click',()=>{const d=i+1;form.days=form.days.includes(d)?form.days.filter(x=>x!==d):[...form.days,d].sort();paint();});return b;});
 const dayBox=el('div',{className:'days',role:'group','aria-label':'Days'},...days);
 function paint(){reps.forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===form.rep));days.forEach((b,i)=>b.setAttribute('aria-pressed',form.days.includes(i+1)));dayBox.hidden=form.rep!=='days';err.textContent='';}
 const f=el('form',{className:'rmForm',noValidate:true,'aria-label':r?'Change nudge':'New nudge'},
  el('label',{},'What should it say?',words),el('label',{},'Time',time),
  el('div',{className:'seg',role:'group','aria-label':'Repeat'},el('span',{textContent:'Repeat'}),el('div',{},...reps)),dayBox,err,
  el('p',{className:'note',textContent:`The words stay on this ${phone()}. Our server only knows when to send it.`}));
 const acts=el('div',{className:'rmActs'});
 if(r){const del=el('button',{type:'button',className:'rmDel',textContent:'Remove'});del.addEventListener('click',()=>{R.list=R.list.filter(x=>x!==r);delete R.next[r.id];show('add');changed();});acts.append(del);}
 const cancel=el('button',{type:'button',className:'rmGhost',textContent:'Cancel'});cancel.addEventListener('click',()=>show(r?'e'+r.id:'add'));
 acts.append(cancel,el('button',{type:'submit',className:'rmBtn',textContent:'Save'}));f.append(acts);
 f.addEventListener('submit',e=>{e.preventDefault();
  const w=words.value.trim(),bad=!w?['Write a few words for it to say.',words]:!/^\d\d:\d\d/.test(time.value)?['Pick a time.',time]:form.rep==='days'&&!form.days.length?['Pick at least one day.',days[0]]:null;
  if(bad){err.textContent=bad[0];bad[1].focus();return;}
  const x=r||{id:[...Array(MAX).keys()].find(i=>!R.list.some(q=>q.id===i))};if(!r)R.list.push(x);
  const same=r&&r.on&&live(r)&&r.time===time.value.slice(0,5)&&r.rep===form.rep&&r.days.join()===form.days.join();
  Object.assign(x,{words:w,time:time.value.slice(0,5),rep:form.rep,days:form.days});
  if(same)ask();else turnOn(x);                       // only new words: its time stands
  show('e'+x.id);changed();});
 paint();box.replaceChildren(f);words.focus({preventScroll:true});f.scrollIntoView({block:'nearest'});}

// ---- on the clock ----
let last=Date.now()+off-30*MIN;const up=new Map();    // opened from the notification, say: the last half hour still counts
function tick(){
 if(window.NY_TRYING)return;                          // New Year is being tried: the clock isn't showing the real time
 const now=Date.now()+off,cleared=+store.get('lc.remCleared')||0;last=Math.max(last,now-720*MIN);   // asleep a long time: not days of them
 for(const r of R.list){if(!r.on)continue;
  for(const back of [1,0]){const d=new Date(now);d.setDate(d.getDate()-back);
   if(r.rep==='once'?r.date!==ymd(d):r.rep==='days'&&!r.days.includes((d.getDay()+6)%7+1))continue;
   const m=onDay(d,r.time);
   if(m<=now&&m>last&&m>cleared&&m>r.since+off)up.set(r.id,{words:r.words,at:m,time:clockTime(r.time)});}}
 last=now;paintSay();}
let shown='';
function paintSay(){const k=JSON.stringify([...up]);if(k===shown)return;shown=k;
 say.replaceChildren(...[...up].sort((a,b)=>b[1].at-a[1].at).map(([id,u])=>{
  const b=el('button',{type:'button'},u.words,el('small',{textContent:`${u.time} · touch to clear`}));
  b.addEventListener('click',()=>{up.delete(id);if(!up.size)store.set('lc.remCleared',String(Date.now()+off));paintSay();quiet(id);});return b;}));}
/** Cleared on the clock: its notification can go too. */
async function quiet(id){try{const w=await navigator.serviceWorker.getRegistration();for(const n of await w.getNotifications())if(n.tag.startsWith(`lc-reminder-${id}-`))n.close();}catch(e){}}

show();tick();setInterval(tick,1000);
addEventListener('load',()=>setTimeout(maybeSync,1500));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){tick();if(!form)show();maybeSync();}});
addEventListener('online',maybeSync);setInterval(()=>{if(!form)rows();maybeSync();},10*MIN);
window.REM={get state(){return R;},sync:()=>sync(),idle:()=>line,tick,refresh(){if(!form){rows();note();}keep();}};
})();
