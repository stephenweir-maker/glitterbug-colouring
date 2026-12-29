// Screens, saving, the lock and sounds.
const $ = id => document.getElementById(id);
const ico = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  home:'<path d="M3 11.500L12 4l9 7.500M6 10v10h12V10M10 20v-5h4v5"/>', back:'<path d="M15 5l-7 7 7 7"/>', undo:'<path d="M8 5L3.500 9.500 8 14M4 9.500h10a5.500 5.500 0 010 11H9"/>',
  fresh:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9 14h6"/>', save:'<path d="M12 4v11M7 10.500l5 5 5-5M4 20h16"/>',
  lines:'<path d="M12 21C5 16 3 12.500 3 9a4.600 4.600 0 019-1.500A4.600 4.600 0 0121 9c0 3.500-2 7-9 12z"/><path stroke-width="3.600" d="M8 11h7M9.500 15h4"/>',
  menu:'<path stroke-width="3.200" d="M5 7h14M5 12h14M5 17h14"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 018 0v3"/>', open:'<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V7.500a4 4 0 017.600-1.700"/>',
  pics:'<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M3 16l5-5 4 4 3-3 6 5"/><circle cx="16" cy="9.500" r="1.300"/>', bin:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  on:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>', mute:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', plus:'<path d="M12 5v14M5 12h14"/>' };

/* ---- the books ---- */
const CATS = [
  {id:'animals',  n:'Animals',             c:'#ff9a3d', p:PAGES.animals},
  {id:'bugs',     n:'Bugs',                c:'#8fd14a', p:PAGES.bugs},
  {id:'flowers',  n:'Flowers',             c:'#ff8fc0', p:PAGES.flowers},
  {id:'magic',    n:'Make believe',        c:'#a98bf5', p:PAGES.magic},
  {id:'pets',     n:'Cats & dogs',         c:'#5cc3f7', p:PAGES.pets},
  {id:'fairies',  n:'Fairies & mermaids',  c:'#2fcdb8', p:PAGES.fairies},
  {id:'shapes',   n:'Shapes',              c:'#ff6b5e', p:PAGES.shapes},
  {id:'dinos',    n:'Dinosaurs',           c:'#4fbf73', p:PAGES.dinos},
  {id:'go',       n:'Things that go',      c:'#4a90f0', p:PAGES.go},
  {id:'treats',   n:'Yummy treats',        c:'#ffb3a1', p:PAGES.treats},
  {id:'blank',    n:'Blank paper',         c:'#d9b8f7', p:['#ffffff','#fff3d1','#ffd9e8','#cfeaff','#d2f5dc','#e6d8ff','#d9b48a','#211c33']},
  {id:'own',      n:'My own pages',        c:'#f0dfc0', p:[]} ];
const catOf = id => CATS.find(c=>c.id===id);
const src = (cat,p) => `pages/${cat}_${p}.png`;

/* ---- saving on this device ---- */
const store = (() => {
  const mem = new Map(); let db = null;
  const ready = new Promise(res => { let t=setTimeout(()=>res(),2500);
    try{ const r=indexedDB.open('glitterbug',1); r.onupgradeneeded=()=>r.result.createObjectStore('art',{keyPath:'id'}); r.onsuccess=()=>{db=r.result;clearTimeout(t);res()}; r.onerror=()=>{clearTimeout(t);res()}; }catch{ clearTimeout(t); res(); } });
  const run = (mode,f) => new Promise((ok,no)=>{ const t=db.transaction('art',mode), r=f(t.objectStore('art')); t.oncomplete=()=>ok(r.result); t.onerror=t.onabort=()=>no(t.error); });
  return {
    async all(){ await ready; let a=[]; if(db) try{ a=await run('readonly',s=>s.getAll()); }catch{} for(const [k,v] of mem){ a=a.filter(r=>r.id!==k); a.push(v); } return a.sort((x,y)=>y.t-x.t); },
    async get(id){ await ready; if(mem.has(id)) return mem.get(id); if(db) try{ return await run('readonly',s=>s.get(id)); }catch{} },
    async put(r){ await ready; if(db) try{ await run('readwrite',s=>s.put(r)); mem.delete(r.id); return true; }catch{} mem.set(r.id,r); return false; },
    async del(id){ await ready; mem.delete(id); if(db) try{ await run('readwrite',s=>s.delete(id)); }catch{} } };
})();
const pref = { get(k,d){ try{ const v=localStorage.getItem('gb_'+k); return v===null?d:JSON.parse(v); }catch{ return d; } }, set(k,v){ try{ localStorage.setItem('gb_'+k,JSON.stringify(v)); }catch{} } };

/* ---- sounds, made in code and kept soft ---- */
const snd = (() => {
  let ac, scr, gn, flt, on = pref.get('sound',true);
  const wake = () => { if(!on) return; if(!ac){ try{ ac=new (window.AudioContext||webkitAudioContext)(); }catch{ return; }
      const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate), d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
      scr=ac.createBufferSource(); scr.buffer=b; scr.loop=true; flt=ac.createBiquadFilter(); flt.type='bandpass'; gn=ac.createGain(); gn.gain.value=0; scr.connect(flt).connect(gn).connect(ac.destination); scr.start(); }
    if(ac.state!=='running') ac.resume().catch(()=>{}); };
  addEventListener('pointerdown',wake,true);
  document.addEventListener('visibilitychange',()=>{ if(ac) document.hidden?ac.suspend().catch(()=>{}):on&&ac.resume().catch(()=>{}); });
  const tone = (f,t=0,d=.14,v=.06,type='sine') => { if(!ac||!on) return; const o=ac.createOscillator(), g=ac.createGain(), s=ac.currentTime+t; o.type=type; o.frequency.setValueAtTime(f,s); g.gain.setValueAtTime(0,s); g.gain.linearRampToValueAtTime(v,s+.008); g.gain.exponentialRampToValueAtTime(.0001,s+d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s+d+.02); };
  const F={pencil:[4200,1.2,.05],crayon:[1500,.8,.06],marker:[2600,5,.05],glitter:[5200,2,.03],eraser:[800,.8,.07]}; let chime=0;
  return { get on(){return on}, toggle(){ on=!on; pref.set('sound',on); if(!on&&gn) gn.gain.value=0; wake(); },
    pop:i=>tone(420+(i||0)*22,0,.12,.07,'triangle'), page:()=>[523,659,784].forEach((f,i)=>tone(f,i*.07,.2,.05)), done:()=>[659,784,1047,1319].forEach((f,i)=>tone(f,i*.08,.28,.05)),
    scratch(sp,tool){ if(!gn||!on) return; const [f,q,v]=F[tool], t=ac.currentTime; flt.frequency.setTargetAtTime(f*(.85+Math.min(sp,60)/200),t,.02); flt.Q.value=q; gn.gain.cancelScheduledValues(t); gn.gain.setTargetAtTime(Math.min(1,sp/34)*v,t,.015); gn.gain.setTargetAtTime(0,t+.07,.03);
      if(tool==='glitter'&&performance.now()-chime>130){ chime=performance.now(); tone([1568,1760,2093,2349,2637][Math.random()*5|0],0,.3,.014); } } };
})();

/* ---- moving between screens ---- */
let screen='home', cat=null, cur=null, locked=pref.get('locked',false), fromGallery=false, urls=[];
const show = s => { screen=s; for(const n of ['home','picker','studio']) $(n).hidden=n!==s; document.documentElement.classList.toggle('locked',locked); };
const theme = c => document.documentElement.style.setProperty('--desk',c);
const free = () => { urls.forEach(URL.revokeObjectURL); urls=[]; };
const el = (t,o={}) => Object.assign(document.createElement(t),o);

function buildHome(){
  $('cats').replaceChildren(...CATS.map((c,i)=>{ const b=el('button',{className:'cat'}); b.style.setProperty('--c',c.c); const pic=el('i'); pic.style.backgroundImage=`url(covers/${c.id}.png)`; b.append(pic,el('b',{textContent:c.n})); b.onclick=()=>{ snd.pop(i); openCat(c.id); }; return b; }));
}
function sheet(opts){ const b=el('button',{className:'sheet',ariaLabel:opts.label}); if(opts.paper) b.style.background=opts.paper; if(opts.img){ const im=el('img',{alt:'',loading:'lazy',draggable:false,src:opts.img}); b.append(im); } b.onclick=opts.go; return b; }
const nice = p => p.replace(/_/g,' ');

async function openCat(id){
  cat=id; fromGallery=false; const c=catOf(id); theme(c.c); $('pickTitle').textContent=c.n; $('sheets').replaceChildren(); show('picker'); $('sheets').scrollTop=0;
  const done=new Map((await store.all()).map(r=>[r.id,r])); if(cat!==id||screen!=='picker') return; free();
  $('pickNote').hidden=id!=='own'; $('pickNote').textContent='Tap Add a page, then choose a colouring sheet or line drawing saved on this device. Clear black lines on white paper work best.';
  let list;
  if(id==='blank') list=c.p.map(p=>sheet({label:'New blank page',paper:p,go:()=>openPage({id:'blank~'+Date.now(),cat:'blank',paper:p})}));
  else if(id==='own'){
    const add=el('button',{className:'sheet add',innerHTML:ico(I.plus)}); add.append(el('span',{textContent:'Add a page'})); add.onclick=()=>$('file').click();
    list=[add,...[...done.values()].filter(r=>r.id.startsWith('own~')&&r.line&&!r.id.includes('#')).map(r=>slot(r))];
  } else list=c.p.map(p=>{ const k=id+'/'+p, r=done.get(k); return sheet({label:nice(p),img:r?.thumb||src(id,p),go:()=>openPage({id:k,cat:id,src:src(id,p)})}); });
  $('sheets').replaceChildren(...list);
}
function slot(r){
  const d=el('div',{className:'slot'}); d.append(sheet({label:'Saved picture',img:r.thumb,go:()=>openPage(r)}));
  const b=el('button',{className:'round bin',ariaLabel:'Delete this picture',innerHTML:ico(I.bin)}); b.onclick=()=>gate('Delete this picture?',async()=>{ await store.del(r.id); toast('Deleted'); fromGallery?openGallery():openCat('own'); }); d.append(b); return d;
}
async function openGallery(){
  fromGallery=true; cat=null; theme('#ff8fc0'); $('pickTitle').textContent='My gallery'; $('pickNote').hidden=true; $('sheets').replaceChildren(); show('picker');
  const all=(await store.all()).filter(r=>r.paint); if(!fromGallery||screen!=='picker') return;
  $('sheets').replaceChildren(...(all.length?all.map(slot):[el('p',{className:'empty',textContent:'Your pictures will hang here after you colour one.'})]));
}

/* ---- colouring ---- */
async function bitmap(b){ const u=URL.createObjectURL(b); try{ const im=new Image(); im.src=u; await im.decode(); return im; } finally{ setTimeout(()=>URL.revokeObjectURL(u),4000); } }
let opening=false;
async function openPage(r){
  if(opening) return; opening=true;
  try{
    const rec=await store.get(r.id)||r; let line=null;
    if(rec.line) line=await bitmap(rec.line);
    else if(rec.src){ const f=await fetch(rec.src); if(!f.ok) throw 0; line=await bitmap(await f.blob()); }
    const art=rec.paint?await bitmap(rec.paint):null;
    cur={id:rec.id,cat:rec.cat,src:rec.src,line:rec.line,paper:rec.paper}; theme(catOf(rec.cat).c);
    show('studio'); fillTray(true); Brush.load(line,art,rec.pts,rec.paper,rec.area); fly(); fill(); $('bUndo').classList.add('off'); $('bLines').hidden=!line;
    changed=false; pref.set('page',{id:rec.id,cat:rec.cat,src:rec.src,paper:rec.paper}); snd.page();
  }catch{ toast('That page didn’t load. Check the internet and try again.'); if(screen==='studio') show('home'); }
  finally{ opening=false; }
}
let changed=false, timer=0, saving=Promise.resolve();
function keep(){
  clearTimeout(timer); if(!changed||!cur) return saving; changed=false;
  const c=cur, pts=Brush.points(), area=Brush.area(), thumb=Brush.flat(480).toDataURL('image/jpeg',.82), blob=Brush.paintBlob();
  return saving=saving.then(async()=>{ const ok=await store.put({...c,paint:await blob,pts,area,thumb,t:Date.now()}); if(!ok&&!keep.told){ keep.told=true; toast('This device won’t save pictures, so they’ll go when the app closes.'); } });
}
Brush.st.onChange=()=>{ changed=true; $('bUndo').classList.toggle('off',!Brush.canUndo()); clearTimeout(timer); timer=setTimeout(keep,1200); };
let calm=0;
Brush.st.onStart=()=>{ clearTimeout(timer); clearTimeout(calm); fly(); $('studio').classList.add('drawing'); };
Brush.st.onEnd=()=>{ clearTimeout(calm); calm=setTimeout(()=>$('studio').classList.remove('drawing'),900); };
/* the two small buttons: menu and pens. Opening one closes the other; drawing closes both. */
function fly(id){ for(const n of ['bar','pens']){ const o=n===id&&!$(n).classList.contains('open'); $(n).classList.toggle('open',o); $(n).firstElementChild.setAttribute('aria-expanded',o); } }
/* hide the browser bars where that works well. On iPad a downward stroke would close full screen, so it's left alone there. */
const apple=/iP(ad|hone)|Macintosh/.test(navigator.userAgent);
function fill(){ if(!apple&&!document.fullscreenElement) try{ document.documentElement.requestFullscreen?.()?.catch(()=>{}); }catch{} }
$('bMenu').onclick=()=>{ snd.pop(3); fly('bar'); }; $('bPen').onclick=()=>{ snd.pop(3); fly('pens'); };
Brush.st.onMove=d=>snd.scratch(d,Brush.st.tool);
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ Brush.settle(); keep(); } }); addEventListener('pagehide',()=>{ Brush.settle(); keep(); });

async function leave(){ if(locked) return; Brush.settle(); await keep(); cur=null; pref.set('page',null); snd.pop(2); fromGallery?openGallery():cat?openCat(cat):(theme('#ffc92b'),show('home')); }
$('bHome').onclick=leave;
$('bUndo').onclick=()=>{ if(Brush.canUndo()){ snd.pop(4); Brush.undo(); } };
$('bClear').onclick=()=>ask('Start this page again?','The picture you have now stays safe in the gallery.','Start again',async()=>{
  Brush.settle(); await keep(); const r=await store.get(cur.id); if(r?.paint&&r.pts){ await store.put({...r,id:r.id+'#'+Date.now()}); }
  Brush.clear(); snd.page(); });

/* tools, tips and the tray */
const picked = Object.assign({pencil:'#1f7fe8',crayon:'#e8202a',marker:'#ff8a1f',glitter:'rainbow'},pref.get('picked',{}));
const NAMES={pencil:'Pencils',crayon:'Crayons',marker:'Markers',glitter:'Glitter pens',eraser:'Rubber'}; let trayTool='';
function drawTools(){ $('bPen').innerHTML=utensil(Brush.st.tool,picked[Brush.st.tool]).replace('0 0 220 54','0 -6 100 66').replace('slice','meet').replace('xMinYMid','xMidYMid');
  $('tools').replaceChildren(...Object.keys(NAMES).map((t,i)=>{ const b=el('button',{ariaLabel:NAMES[t],innerHTML:utensil(t,picked[t]).replace('0 0 220 54','-4 -3 118 60').replace('slice','meet').replace('xMinYMid','xMidYMid')}); b.className=t===Brush.st.tool?'on':''; b.setAttribute('aria-pressed',t===Brush.st.tool); b.onclick=()=>{ snd.pop(i*3); setTool(t); fly(); }; return b; }));
}
function setTool(t){ Brush.settle(); Brush.st.tool=t; if(t!=='eraser'){ Brush.st.colour=picked[t]; } pref.set('tool',t); drawTools(); fillTray(); }
function fillTray(force){
  const t=Brush.st.tool==='eraser'?(trayTool||'crayon'):Brush.st.tool, tray=$('tray');
  if(t!==trayTool||!tray.children.length){ trayTool=t;
    tray.innerHTML=coloursFor(t).map(([n,c])=>`<button aria-label="${n}" data-c="${c}">${utensil(t,c)}</button>`).join('');
    [...tray.children].forEach((b,i)=>b.onclick=()=>{ Brush.settle(); picked[t]=b.dataset.c; pref.set('picked',picked); snd.pop(i%12); setTool(t); }); force=true; }
  for(const b of tray.children){ const on=Brush.st.tool!=='eraser'&&b.dataset.c===picked[t]; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on);
    if(on&&force){ const up=getComputedStyle(tray).display==='flex'; tray.scrollTop=up?0:b.offsetTop-tray.clientHeight/2; tray.scrollLeft=up?b.offsetLeft-tray.clientWidth/2:0; } }
}
function drawSizes(){ $('sizes').replaceChildren(...[[18,'Small'],[42,'Medium'],[96,'Big']].map(([s,n],i)=>{ const b=el('button',{ariaLabel:n+' tip',className:Brush.st.size===s?'on':''}), d=el('i'); d.style.width=d.style.height=[12,22,38][i]+'px'; b.append(d); b.onclick=()=>{ Brush.settle(); Brush.st.size=s; pref.set('size',s); snd.pop(i*4); drawSizes(); fly(); }; return b; })); }
function drawLines(){ const o=Brush.st.inLines; $('bLines').classList.toggle('on',o); $('bLines').setAttribute('aria-pressed',o);  }
$('bLines').onclick=()=>{ Brush.st.inLines=!Brush.st.inLines; pref.set('stayIn',Brush.st.inLines); drawLines(); snd.pop(6); toast(Brush.st.inLines?'Colour stays inside the lines':'Colour goes anywhere'); };

/* save a copy to the device's photos or files */
(async()=>{ try{ const d=window.claude?.use?await window.claude.use('downloads'):{ async save({filename,data}){       // installed version: share sheet, or a plain download
    const f=new File([data],filename,{type:'image/png'}); if(navigator.canShare?.({files:[f]})) return navigator.share({files:[f]});
    const u=URL.createObjectURL(data), a=el('a',{href:u,download:filename}); document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),9000); } }; if(!d) return; $('bSave').hidden=false;
  $('bSave').onclick=()=>{ Brush.settle(); Brush.flat(W).toBlob(async b=>{ try{ await d.save({filename:'glitterbug-picture.png',data:b}); snd.done(); toast('Picture saved'); }catch{ toast('The picture wasn’t saved.'); } },'image/png'); }; }catch{} })();

/* add your own page: turn a photo or picture into clean black lines */
$('file').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return;
  try{ const im=await bitmap(f), line=toLines(im), blob=await new Promise(r=>line.toBlob(r,'image/png'));
    const t=mk(480,360), x=g2(t); x.fillStyle='#fff'; x.fillRect(0,0,480,360); x.imageSmoothingQuality='high'; x.drawImage(line,0,0,480,360);
    const r={id:'own~'+Date.now(),cat:'own',line:blob,thumb:t.toDataURL('image/jpeg',.85),t:Date.now()}; await store.put(r); cat='own'; openPage(r);
  }catch{ toast('That picture couldn’t be opened. Try a photo or a screenshot of it.'); } };
function toLines(im){
  const c=mk(W,H), x=c.getContext('2d',{willReadFrequently:true}), k=Math.min(W/im.naturalWidth,H/im.naturalHeight), w=im.naturalWidth*k, h=im.naturalHeight*k;
  x.fillStyle='#fff'; x.fillRect(0,0,W,H); x.imageSmoothingQuality='high'; x.drawImage(im,(W-w)/2,(H-h)/2,w,h);
  const id=x.getImageData(0,0,W,H), d=id.data, S=32, gw=W/S, gh=Math.ceil(H/S), ref=new Float32Array(gw*gh);
  const lum=i=>d[i]*.3+d[i+1]*.59+d[i+2]*.11;
  for(let y=0;y<H;y+=2) for(let X=0;X<W;X+=2){ const g=(y/S|0)*gw+(X/S|0), l=lum((y*W+X)*4); if(l>ref[g]) ref[g]=l; }
  const m=mk(gw,gh), mx=g2(m), mi=mx.createImageData(gw,gh);          // how bright the paper is, so shadows in a photo vanish
  for(let y=0;y<gh;y++) for(let X=0;X<gw;X++){ let v=0; for(let j=-1;j<2;j++) for(let i=-1;i<2;i++){ const a=Math.min(gw-1,Math.max(0,X+i)), b=Math.min(gh-1,Math.max(0,y+j)); v=Math.max(v,ref[b*gw+a]); } const o=(y*gw+X)*4; mi.data[o]=mi.data[o+1]=mi.data[o+2]=v; mi.data[o+3]=255; }
  mx.putImageData(mi,0,0); const big=mk(W,H), bx=big.getContext('2d',{willReadFrequently:true}); bx.drawImage(m,0,0,W,gh*S); const r=bx.getImageData(0,0,W,H).data;
  for(let i=0;i<d.length;i+=4){ const q=lum(i)/Math.max(60,r[i]), a=Math.min(1,Math.max(0,(.80-q)/.32)); d[i]=d[i+1]=d[i+2]=20; d[i+3]=a*255; }
  x.putImageData(id,0,0); return c;
}

/* ---- pop-ups and the grown-up lock ---- */
let tt; function toast(s){ $('toast').textContent=s; $('toast').classList.add('show'); clearTimeout(tt); tt=setTimeout(()=>$('toast').classList.remove('show'),2600); }
const shut = () => { $('veil').hidden=true; $('card').replaceChildren(); };
function card(title,...kids){ $('card').replaceChildren(el('h2',{textContent:title}),...kids); $('veil').hidden=false; }
const btn = (t,f,go) => el('button',{textContent:t,className:go?'go':'',onclick:f});
const row = (...b) => { const r=el('div',{className:'row'}); r.append(...b); return r; };
function ask(title,text,yes,f){ card(title,el('p',{textContent:text}),row(btn('Go back',shut),btn(yes,()=>{ shut(); f(); },true))); }
function gate(title,f){
  const a=6+Math.random()*4|0, b=5+Math.random()*5|0; let v=''; const out=el('output'), keys=el('div',{className:'keys'});
  for(const k of ['1','2','3','4','5','6','7','8','9','⌫','0','OK']) keys.append(el('button',{textContent:k,onclick(){ if(k==='⌫') v=v.slice(0,-1); else if(k!=='OK') v=(v+k).slice(0,3); else if(+v===a+b&&v){ shut(); f(); return; } else { v=''; out.textContent='Try again'; return; } out.textContent=v; }}));
  card(title,el('p',{textContent:`Grown-ups: what is ${a} + ${b}?`}),out,keys,row(btn('Go back',shut)));
}
const HELP = () => { const u=el('ul'); for(const s of ['iPad: Settings, Accessibility, Guided Access, turn it on. Then in this app press the top button (or Home button) three times and tap Start.','Android: Settings, search for “pin app”, turn it on. Then open recent apps, tap this app’s icon and choose Pin.']) u.append(el('li',{textContent:s})); return u; };
function setLock(on){ locked=on; pref.set('locked',on); document.documentElement.classList.toggle('locked',on); $('bLock').innerHTML=ico(on?I.lock:I.open); $('bLock').setAttribute('aria-label',on?'Unlock, for grown-ups':'Lock');
  try{ if(on){ fill(); fly(); history.pushState(null,''); } }catch{} }
$('bLock').onclick=()=>{ if(locked) return gate('Unlock',()=>{ setLock(false); toast('Unlocked'); });
  const go=()=>{ shut(); setLock(true); snd.done(); toast('Locked. To unlock, open the menu and tap the lock.'); };
  if(pref.get('lockTold',false)) return go();
  card('Lock this page',el('p',{textContent:'Hides every button that leaves the page. To also stop the Home button and swipes, use the lock built into the tablet:'}),HELP(),row(btn('Not now',shut),btn('Lock',()=>{ pref.set('lockTold',true); go(); },true))); };
addEventListener('popstate',()=>{ if(locked) try{ history.pushState(null,''); }catch{} });
addEventListener('beforeunload',e=>{ if(locked) e.preventDefault(); });
$('veil').onclick=e=>{ if(e.target===$('veil')) shut(); };

/* a small hand mashing the screen should never zoom, select or open a menu */
for(const n of ['contextmenu','gesturestart','dblclick','dragstart','selectstart']) document.addEventListener(n,e=>e.preventDefault());
document.addEventListener('touchmove',e=>{ if(e.touches.length>1||e.target.closest?.('#paper')) e.preventDefault(); },{passive:false});

/* ---- start ---- */
$('bPickBack').innerHTML=ico(I.back); $('bPickBack').onclick=()=>{ snd.pop(1); fromGallery=false; cat=null; theme('#ffc92b'); show('home'); };
$('bGallery').innerHTML=ico(I.pics)+'<span>My gallery</span>'; $('bGallery').onclick=()=>{ snd.pop(5); openGallery(); };
const drawSound=()=>$('bSound').innerHTML=ico(snd.on?I.on:I.mute); $('bSound').onclick=()=>{ snd.toggle(); drawSound(); snd.pop(5); }; drawSound();
$('bMenu').innerHTML=ico(I.menu); $('bHome').innerHTML=ico(I.home); $('bUndo').innerHTML=ico(I.undo); $('bClear').innerHTML=ico(I.fresh); $('bSave').innerHTML=ico(I.save); $('bLines').innerHTML=ico(I.lines);
Brush.st.size=pref.get('size',42); if(![18,42,96].includes(Brush.st.size)) Brush.st.size=42; Brush.st.inLines=pref.get('stayIn',false);
Brush.st.tool=pref.get('tool','crayon'); if(Brush.st.tool in picked) Brush.st.colour=picked[Brush.st.tool];
buildHome(); drawTools(); drawSizes(); drawLines(); $('bLock').innerHTML=ico(locked?I.lock:I.open);
{ const p=pref.get('page',null); show('home'); if(p&&p.cat&&catOf(p.cat)){ cat=p.cat; openPage(p); } else if(locked) setLock(false); }
addEventListener('resize',()=>{ if(screen==='studio') setTimeout(()=>{ Brush.layout(); fillTray(true); },150); });
try{ navigator.storage?.persist?.().catch(()=>{}); }catch{}
