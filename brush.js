// The drawing engine. A picture is always 1472 x 1104. The canvas (CW x CH) grows past it so colour can
// cover the whole screen; OX,OY is where the picture's corner sits on that canvas.
const W = 1472, H = 1104;
let CW = W, CH = H, HW = W/2, HH = H/2, OX = 0, OY = 0;
const mk = (w,h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const g2 = c => c.getContext('2d');

const Brush = (() => {
  const paint = document.getElementById('paint'), live = document.getElementById('live'),
        lineC = document.getElementById('line'), twC = document.getElementById('twinkle'), paper = document.getElementById('paper');
  const raw = mk(W,H), fleck = mk(W,H), tmp = mk(W,H);
  const P = g2(paint), L = g2(live), R = g2(raw), F = g2(fleck), T = g2(tmp), N = g2(lineC), K = g2(twC);

  /* ---- paper grain: gaps sit in the same place on the page, like real wax on paper ---- */
  function grain(size, lo, hi, cut, soft, streak){
    const n = 256, c = mk(n,n), x = g2(c), im = x.createImageData(n,n);
    const oct = (s,sx) => { const w=Math.max(2,Math.round(n/s/sx)), h=Math.round(n/s), a=Float32Array.from({length:w*h},Math.random);
      return (i,j) => { const u=i/n*w, v=j/n*h, a0=u|0, b0=v|0, f=u-a0, k=v-b0, a1=(a0+1)%w, b1=(b0+1)%h;
        return (a[b0*w+a0]*(1-f)+a[b0*w+a1]*f)*(1-k)+(a[b1*w+a0]*(1-f)+a[b1*w+a1]*f)*k; }; };
    const A = oct(size,streak), B = oct(size/2,streak), C = oct(size*5,1);
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){
      const v = A(i,j)*.5 + B(i,j)*.38 + C(i,j)*.12;
      const k = Math.min(1,Math.max(0,(v-cut)/soft));
      im.data[(j*n+i)*4+3] = 255*(lo+(hi-lo)*k*k*(3-2*k));
    }
    x.putImageData(im,0,0); return c;
  }
  const GR = { crayon: L.createPattern(grain(5,.10,.95,.30,.24,1),'repeat'), pencil: L.createPattern(grain(3,.10,.66,.28,.34,1),'repeat') };
  const TOOLS = { pencil:{w:.55,a:1,back:1}, crayon:{w:1,a:1,back:1}, marker:{w:.9,a:.9}, glitter:{w:.85,a:.78}, eraser:{w:1.7} };

  let labels = null, looked = false, lineImg = null, ink = null, masks = new Map(), pts = [], undo = [];
  const st = { tool:'crayon', colour:'#e8202a', size:30, inLines:false, onChange(){}, onStart(){}, onMove(){}, onEnd(){} };
  const active = new Map(); let dirty = null, hue = 0, penAt = -1e9;

  /* ---- find every closed shape in the picture so colour can stay inside it ---- */
  function findShapes(){
    looked = true; labels = null; masks.clear();
    const s = mk(HW,HH), x = s.getContext('2d',{willReadFrequently:true}); x.drawImage(lineC,0,0,HW,HH);
    const d = x.getImageData(0,0,HW,HH).data, n = HW*HH, lab = new Int32Array(n), q = new Int32Array(n);
    let any = false; for(let i=0;i<n;i++) if(d[i*4+3]>105){ lab[i] = -1; any = true; }
    if(!any) return;
    let id = 0;
    for(let i=0;i<n;i++) if(lab[i]===0){
      let h=0,t=0; q[t++]=i; lab[i]=++id;
      while(h<t){ const p=q[h++], c=p%HW;
        if(c>0&&lab[p-1]===0){lab[p-1]=id;q[t++]=p-1} if(c<HW-1&&lab[p+1]===0){lab[p+1]=id;q[t++]=p+1}
        if(p>=HW&&lab[p-HW]===0){lab[p-HW]=id;q[t++]=p-HW} if(p<n-HW&&lab[p+HW]===0){lab[p+HW]=id;q[t++]=p+HW} }
      if(t<70) for(let k=0;k<t;k++) lab[q[k]]=-1;
    }
    let h=0,t=0; for(let i=0;i<n;i++) if(lab[i]>0) q[t++]=i;      // grow each shape under its outline
    while(h<t){ const p=q[h++], c=p%HW, l=lab[p];
      if(c>0&&lab[p-1]===-1){lab[p-1]=l;q[t++]=p-1} if(c<HW-1&&lab[p+1]===-1){lab[p+1]=l;q[t++]=p+1}
      if(p>=HW&&lab[p-HW]===-1){lab[p-HW]=l;q[t++]=p-HW} if(p<n-HW&&lab[p+HW]===-1){lab[p+HW]=l;q[t++]=p+HW} }
    labels = lab;
  }
  const shapeAt = (x,y) => { if(!looked) findShapes(); return labels ? labels[Math.min(HH-1,Math.max(0,y>>1))*HW+Math.min(HW-1,Math.max(0,x>>1))] : 0; };
  function maskFor(l){
    if(masks.has(l)) return masks.get(l);
    const c = mk(HW,HH), x = g2(c), im = x.createImageData(HW,HH), u = new Uint32Array(im.data.buffer);
    for(let i=0;i<u.length;i++) if(labels[i]===l) u[i]=0xff000000;
    x.putImageData(im,0,0);
    if(masks.size>7) masks.delete(masks.keys().next().value);
    masks.set(l,c); return c;
  }

  /* ---- strokes ---- */
  const grow = (b,c) => b ? [Math.min(b[0],c[0]),Math.min(b[1],c[1]),Math.max(b[2],c[2]),Math.max(b[3],c[3])] : c;
  const clip = (x,b,f) => { x.save(); x.beginPath(); x.rect(b[0],b[1],b[2]-b[0],b[3]-b[1]); x.clip(); f(); x.restore(); };
  const part = (x,src,b) => x.drawImage(src,b[0],b[1],b[2]-b[0],b[3]-b[1],b[0],b[1],b[2]-b[0],b[3]-b[1]);

  function segment(p,x,y,press){
    const t = TOOLS[st.tool], mx=(p.x+x)/2, my=(p.y+y)/2;
    let w = st.size*t.w*press; if(st.tool==='crayon') w *= .94+Math.random()*.12;
    p.w += (w-p.w)*.4; w = p.w;
    const m = w/2+3, xs=[p.mx,p.x,mx], ys=[p.my,p.y,my];
    const b = [Math.max(0,Math.floor((Math.min(...xs)-m)/2)*2),Math.max(0,Math.floor((Math.min(...ys)-m)/2)*2),Math.min(CW,Math.ceil((Math.max(...xs)+m)/2)*2),Math.min(CH,Math.ceil((Math.max(...ys)+m)/2)*2)];
    const dx=mx-p.mx, dy=my-p.my, len=Math.hypot(dx,dy);
    if(b[2]>b[0]&&b[3]>b[1]){
      hue = (hue+len*.35)%360;
      clip(T,b,()=>{
        T.clearRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);
        T.strokeStyle = st.colour==='rainbow' ? `hsl(${hue} 95% 58%)` : st.colour; T.lineWidth=w; T.lineCap=T.lineJoin='round';
        T.beginPath(); T.moveTo(p.mx,p.my); T.quadraticCurveTo(p.x,p.y,mx+.01,my); T.stroke();
        if(p.mask){ T.globalCompositeOperation='destination-in'; T.drawImage(p.mask,b[0]/2,b[1]/2,(b[2]-b[0])/2,(b[3]-b[1])/2,b[0],b[1],b[2]-b[0],b[3]-b[1]); }
      });
      if(st.tool==='eraser'){ P.save(); P.globalCompositeOperation='destination-out'; part(P,tmp,b); P.restore(); pts = pts.filter(q=>Math.hypot(q[0]-mx,q[1]-my)>w/2 || (p.lab&&shapeAt(q[0],q[1])!==p.lab)); }
      else { part(R,tmp,b); if(st.tool==='glitter') flecks(p,mx,my,w,len); }
      p.box = grow(p.box,b); dirty = grow(dirty,b);
    }
    // turning back over the same spot lays down another coat, as wax and pencil do
    if(t.back && len>1.5){ const dot=(dx*p.dx+dy*p.dy); p.dx=p.dx*.6+dx*.4; p.dy=p.dy*.6+dy*.4; if(dot<0&&p.run>st.size*1.2&&active.size===1){ p.turn=true; p.dx=dx; p.dy=dy; p.run=0; } p.run+=len; }
    p.mx=mx; p.my=my; p.x=x; p.y=y;
  }
  function flecks(p,mx,my,w,len){
    let n = (len+2)*w*.016+Math.random(); const c = st.colour==='rainbow' ? null : st.colour;
    for(;n>=1;n--){
      const k=Math.random(), a=Math.random()*6.283, r=Math.sqrt(Math.random())*w*.47;
      const x=p.mx+(mx-p.mx)*k+Math.cos(a)*r, y=p.my+(my-p.my)*k+Math.sin(a)*r;
      if(p.lab && shapeAt(x,y)!==p.lab) continue;
      const z=Math.random(), s=2+Math.random()*4.5;
      F.fillStyle = z<.34 ? '#fff' : !c ? `hsl(${Math.random()*360} 100% ${60+Math.random()*25}%)` : z<.62 ? lite(c,.6) : z<.8 ? dark(c,.3) : `hsl(${Math.random()*360} 95% 80%)`;
      F.globalAlpha = .6+Math.random()*.4; F.save(); F.translate(x,y); F.rotate(a); F.fillRect(-s/2,-s/2,s,s*(.5+Math.random()*.5)); F.restore();
      if(Math.random()<.10){ const q=[Math.round(x),Math.round(y)]; if(pts.length<2600) pts.push(q); else pts[Math.random()*pts.length|0]=q; }
    }
    F.globalAlpha=1;
  }
  function compose(b){
    if(!b||st.tool==='eraser') return;
    clip(L,b,()=>{
      L.clearRect(b[0],b[1],b[2]-b[0],b[3]-b[1]); L.globalAlpha=TOOLS[st.tool].a; part(L,raw,b); L.globalAlpha=1;
      if(GR[st.tool]){ L.globalCompositeOperation='destination-in'; L.fillStyle=GR[st.tool]; L.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]); L.globalCompositeOperation='source-over'; }
      if(st.tool==='glitter') part(L,fleck,b);
    });
  }
  let whole = null;
  function flush(){ if(dirty){ compose(dirty); whole=grow(whole,dirty); dirty=null; } }
  function commit(){ flush(); if(whole&&st.tool!=='eraser'){ part(P,live,whole); for(const x of [L,R,F]) x.clearRect(whole[0],whole[1],whole[2]-whole[0],whole[3]-whole[1]); } whole=null; }

  const room = () => Math.max(3,Math.min(8,Math.floor(26e6/(CW*CH))));      // fewer undo steps on very big canvases
  const copy = () => { while(undo.length>=room()) undo.shift(); const c = mk(CW,CH); g2(c).drawImage(paint,0,0); return {c,pts:pts.slice(),ox:OX,oy:OY}; };

  /* ---- fit: make the drawing as big as the screen allows, with paper all the way to the edges ---- */
  function findInk(){
    ink=[0,0,W,H]; if(!lineImg) return;
    const w=368,h=276,c=mk(w,h),x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(lineImg,0,0,w,h);
    const d=x.getImageData(0,0,w,h).data; let a=w,b=h,e=0,f=0;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++) if(d[(j*w+i)*4+3]>70){ if(i<a)a=i; if(i>e)e=i; if(j<b)b=j; if(j>f)f=j; }
    if(e>a&&f>b) ink=[a*4,b*4,(e+1)*4,(f+1)*4];
  }
  function resize(x0,y0,x1,y1){       // canvas now covers x0..x1, y0..y1 in picture space
    const old = paint.width&&mk(paint.width,paint.height), dx=-x0-OX, dy=-y0-OY; if(old) g2(old).drawImage(paint,0,0);
    CW=x1-x0; CH=y1-y0; HW=CW/2; HH=CH/2; OX=-x0; OY=-y0;
    for(const c of [paint,live,lineC,raw,fleck,tmp]){ c.width=CW; c.height=CH; } twC.width=HW; twC.height=HH;
    if(old) P.drawImage(old,dx,dy); if(lineImg) N.drawImage(lineImg,OX,OY,W,H);
    pts=pts.map(q=>[q[0]+dx,q[1]+dy]); sp=[]; looked=false; labels=null; masks.clear();
  }
  function layout(){
    const pw=paper.clientWidth, ph=paper.clientHeight; if(!pw||!ph||!ink) return; settle();
    const t=document.getElementById('tray').getBoundingClientRect(), up=t.width>t.height, aw=up?pw:pw-t.width, ah=up?ph-t.height:ph;
    const pad=lineImg?Math.min(aw,ah)*.025:0, s=Math.min((aw-pad*2)/(ink[2]-ink[0]),(ah-pad*2)/(ink[3]-ink[1]));
    const vx=(ink[0]+ink[2])/2-aw/2/s, vy=(ink[1]+ink[3])/2-ah/2/s, dn=v=>Math.floor(v/2)*2, up2=v=>Math.ceil(v/2)*2;
    const x0=Math.min(-OX,dn(vx)), y0=Math.min(-OY,dn(vy)), x1=Math.max(CW-OX,up2(vx+pw/s)), y1=Math.max(CH-OY,up2(vy+ph/s));
    if(x0!==-OX||y0!==-OY||x1!==CW-OX||y1!==CH-OY) resize(x0,y0,x1,y1);
    for(const c of [paint,live,lineC,twC]) Object.assign(c.style,{left:(x0-vx)*s+'px',top:(y0-vy)*s+'px',width:CW*s+'px',height:CH*s+'px'});
  }
  const at = e => { const r=paint.getBoundingClientRect(); return [(e.clientX-r.left)/r.width*CW,(e.clientY-r.top)/r.height*CH]; };
  const press = e => e.pointerType==='pen'&&e.pressure ? .55+e.pressure*.9 : 1;

  paper.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(e.pointerType==='mouse'&&e.button) return;
    if(e.pointerType==='pen') penAt=e.timeStamp;
    else if(e.pointerType==='touch'&&(e.timeStamp-penAt<900||active.size>3||(active.size&&Math.max(e.width,e.height)>70))) return;   // resting palm
    if(!active.size){ undo.push(copy()); st.onStart(); }
    const [x,y]=at(e), lab = st.inLines ? shapeAt(x,y) : 0;
    const p={x,y,mx:x,my:y,w:st.size*TOOLS[st.tool].w*press(e),dx:0,dy:0,run:0,lab,mask:lab>0?maskFor(lab):null};
    active.set(e.pointerId,p); try{ paper.setPointerCapture(e.pointerId); }catch{}
    segment(p,x+.1,y+.1,press(e)); flush();
  });
  paper.addEventListener('pointermove',e=>{
    const p=active.get(e.pointerId); if(!p) return; e.preventDefault();
    if(e.pointerType==='pen') penAt=e.timeStamp;
    const list = e.getCoalescedEvents?.() || []; const ox=p.x, oy=p.y;
    for(const c of list.length?list:[e]){ const [x,y]=at(c); if(Math.hypot(x-p.x,y-p.y)<2.2) continue; segment(p,x,y,press(c)); if(p.turn){ p.turn=false; commit(); } }
    flush(); st.onMove(Math.hypot(p.x-ox,p.y-oy));
  });
  const end = e => { const p=active.get(e.pointerId); if(!p) return; segment(p,p.x,p.y,1); active.delete(e.pointerId); if(!active.size){ commit(); st.onEnd(); st.onChange(); } else flush(); };
  for(const n of ['pointerup','pointercancel','lostpointercapture']) paper.addEventListener(n,end);
  const settle = () => { if(active.size){ active.clear(); commit(); st.onEnd(); } };

  /* ---- glitter that really twinkles ---- */
  const still = matchMedia('(prefers-reduced-motion:reduce)'); let sp=[], last=0;
  function twinkle(t){
    requestAnimationFrame(twinkle);
    if(document.hidden||t-last<33||(!pts.length&&!sp.length)||paper.offsetParent===null||still.matches) return; last=t;
    K.clearRect(0,0,HW,HH);
    const want=Math.min(46,4+pts.length/18);
    if(pts.length) for(let i=0;i<3&&sp.length<want;i++){ const q=pts[Math.random()*pts.length|0]; sp.push({x:q[0]/2,y:q[1]/2,t,d:380+Math.random()*620,s:3+Math.random()*6}); }
    sp=sp.filter(s=>t-s.t<s.d); K.fillStyle='#fff'; K.shadowColor='#ffe9a8'; K.shadowBlur=5;
    for(const s of sp){ const k=Math.sin((t-s.t)/s.d*Math.PI), r=s.s*k, q=r*.16; K.globalAlpha=k; K.beginPath();
      K.moveTo(s.x,s.y-r); K.quadraticCurveTo(s.x+q,s.y-q,s.x+r,s.y); K.quadraticCurveTo(s.x+q,s.y+q,s.x,s.y+r); K.quadraticCurveTo(s.x-q,s.y+q,s.x-r,s.y); K.quadraticCurveTo(s.x-q,s.y-q,s.x,s.y-r); K.fill(); }
    K.globalAlpha=1;
  }
  requestAnimationFrame(twinkle);

  return { st, settle, layout,
    load(line,paintImg,points,colour,area){        // area: the part of picture space an earlier save covered
      settle(); undo=[]; pts=[]; lineImg=null; const o=area||[0,0,W,H]; paint.width=0; resize(...o);
      lineImg=line; if(line) N.drawImage(line,OX,OY,W,H); if(paintImg) P.drawImage(paintImg,0,0);
      pts=(points||[]).map(q=>[q[0]+OX,q[1]+OY]); paper.style.background=colour||'#fff'; findInk(); layout();
    },
    canUndo:()=>undo.length>0,
    undo(){ settle(); const u=undo.pop(); if(!u) return; const dx=OX-u.ox, dy=OY-u.oy; P.clearRect(0,0,CW,CH); P.drawImage(u.c,dx,dy); pts=u.pts.map(q=>[q[0]+dx,q[1]+dy]); sp=[]; K.clearRect(0,0,HW,HH); st.onChange(); },
    clear(){ settle(); undo.push(copy()); P.clearRect(0,0,CW,CH); pts=[]; sp=[]; K.clearRect(0,0,HW,HH); st.onChange(); },
    points:()=>pts.map(q=>[q[0]-OX,q[1]-OY]), area:()=>[-OX,-OY,CW-OX,CH-OY],
    flat(w){ const c=mk(w,Math.round(w*.75)), x=g2(c), k=w/W; x.fillStyle=paper.style.background||'#fff'; x.fillRect(0,0,c.width,c.height); x.imageSmoothingQuality='high'; for(const i of [paint,lineC]) x.drawImage(i,-OX*k,-OY*k,CW*k,CH*k); return c; },
    paintBlob:()=>new Promise(r=>paint.toBlob(r,'image/png')),
  };
})();
