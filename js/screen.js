/* Écran tactile de la boîte, dessiné en canvas 2D (720 × 868).
   Sert de texture à la 3D et s'affiche tel quel quand WebGL manque.
   v = {mode, clock, ward, L, patient, rows, footer, badge, alert, missing} : toutes les chaînes arrivent déjà traduites. */
export const CAP={cit:'#7fb2e5',sst:'#e8b400',hep:'#3f9e5f',edta:'#8a5cc2',flu:'#9a9a9e'};
const F='"Montserrat", system-ui, sans-serif';
const C={bg:'#0b0d12',panel:'#151924',cur:'#1f2738',row:'#11141b',mut:'#8b90a0',ok:'#30d158',am:'#ff9f0a',red:'#da0209'};

export function drawScreen(X,v){
  const tx=(s,x,y,sz,col,w=500,al='left')=>{X.font=`${w} ${sz}px ${F}`;X.fillStyle=col;X.textAlign=al;X.fillText(s,x,y)};
  const box=(x,y,w,h,r,f,st,lw=3)=>{X.beginPath();X.roundRect(x,y,w,h,r);if(f){X.fillStyle=f;X.fill()}if(st){X.strokeStyle=st;X.lineWidth=lw;X.stroke()}};
  const check=(cx,cy,s,col='#fff',lw=8)=>{X.strokeStyle=col;X.lineWidth=lw;X.lineCap='round';X.lineJoin='round';X.beginPath();X.moveTo(cx-s,cy);X.lineTo(cx-s*.3,cy+s*.7);X.lineTo(cx+s,cy-s*.7);X.stroke()};
  const drop=(cx,cy,s)=>{X.beginPath();X.moveTo(cx,cy-s);X.bezierCurveTo(cx+s*.2,cy-s*.5,cx+s*.75,cy-s*.05,cx+s*.75,cy+s*.35);X.arc(cx,cy+s*.35,s*.75,0,Math.PI);X.bezierCurveTo(cx-s*.75,cy-s*.05,cx-s*.2,cy-s*.5,cx,cy-s);X.fill()};
  const fit=(s,max,sz,w)=>{X.font=`${w} ${sz}px ${F}`;while(X.measureText(s).width>max&&sz>14){sz--;X.font=`${w} ${sz}px ${F}`}return sz};
  const L=v.L||{};
  X.fillStyle=C.bg;X.fillRect(0,0,720,868);
  tx(v.box||'BB-07',36,62,32,'#fff',800);tx(v.ward||'',160,62,23,C.mut,500);tx(v.clock||'',684,62,26,'#fff',600,'right');
  X.fillStyle='#1e2230';X.fillRect(0,92,720,2);
  const banner=()=>{const p=v.patient;if(!p)return;box(28,112,664,104,18,C.panel);tx(p.name,52,158,32,'#fff',700);tx(p.meta,52,196,22,C.mut);tx(p.dr||'',668,158,22,C.mut,500,'right')};
  if(v.batt){X.font=`600 22px ${F}`;const tw=X.measureText(v.batt).width,bx=572-tw-52,by=42;box(bx,by,40,22,5,null,'#8b90a0',2);box(bx+4,by+4,32*Math.min(1,(parseInt(v.batt)||0)/100),14,2,C.ok);tx(v.batt,572,62,22,C.mut,600,'right')}
  const m=v.mode;
  if(m==='idle'){
    X.fillStyle=C.red;drop(360,320,78);tx('BLOODBOX',360,486,56,'#fff',800,'center');tx('SMART BLOOD MANAGEMENT',360,520,17,C.mut,500,'center');tx(L.start||'',360,600,28,'#c7cad3',500,'center');tx('↓',360,800,48,C.red,700,'center');
  }else if(m==='badge'||m==='sent'){
    const b=v.badge||{};box(268,250,184,184,92,C.ok);check(360,342,44,'#fff',16);
    tx(b.t||'',360,524,fit(b.t||'',640,42,700),'#fff',700,'center');tx(b.s1||'',360,576,fit(b.s1||'',640,28,500),'#c7cad3',500,'center');tx(b.s2||'',360,632,fit(b.s2||'',640,24,500),C.mut,500,'center');
  }else if(m==='alert'){
    banner();const a=v.alert,by=a.decided==='ok',col=by?C.ok:C.am,r=a.ml/a.v;
    box(28,236,664,600,24,by?'#0f1f14':'#22190b',col,3);
    box(56,264,64,64,32,col);if(by)check(88,296,15,'#fff',7);else tx('!',88,312,44,'#000',800,'center');
    tx(a.title,140,294,fit(a.title,530,29,700),'#fff',700);tx(a.sub,140,330,23,'#d9ccb5');
    box(60,380,600,28,14,'#3a2e1c');box(60,380,Math.max(28,600*Math.min(1,r)),28,14,col);
    X.fillStyle='#fff';X.fillRect(60+600*a.thr-2,368,4,52);tx(a.thrL,Math.min(560,60+600*a.thr),450,20,'#d9ccb5',500,'center');
    tx(a.meas,60,520,fit(a.meas,600,40,800),col,800);tx(a.det,60,560,fit(a.det,600,20,500),'#a99d88');
    box(56,610,294,100,20,null,by?'#ffffff33':C.am,3);tx(L.redo,203,672,fit(L.redo,260,28,700),by?'#ffffff66':C.am,700,'center');
    box(370,610,294,100,20,col);const e=(by?'✓ ':'')+L.enough;tx(e,517,672,fit(e,270,27,800),by?'#fff':'#000',800,'center');
    if(by)tx(a.by||'',360,782,fit(a.by||'',620,21,500),'#c9f2d4',500,'center');
  }else if(m==='missing'){
    banner();const s=v.missing;box(28,236,664,600,24,'#1d1a10',C.am,3);
    box(296,290,128,128,64,s.cap||C.am);tx('?',360,378,72,'#000',800,'center');
    tx(s.title,360,500,fit(s.title,600,38,700),'#fff',700,'center');tx(s.sub,360,548,fit(s.sub,600,26,500),'#d9ccb5',500,'center');
    box(120,640,480,100,20,C.am);tx(s.cta,360,702,fit(s.cta,440,27,800),'#000',800,'center');
  }else if(m==='notice'){
    /* message plein écran : boîte sur son socle, étiquette imprimée, zone thermique, séance non ouverte, tube qui fuit */
    const n=v.notice,col=n.tone==='warn'?C.am:n.tone==='cold'?'#8fb4dc':C.ok;
    if(v.patient&&n.banner)banner();
    const y0=n.banner?250:150;
    box(28,y0,664,818-y0,24,n.tone==='warn'?'#22190b':n.tone==='cold'?'#0f1724':'#0f1f14',col,3);
    box(296,y0+40,128,128,64,col);
    if(n.tone==='warn')tx('!',360,y0+128,72,'#000',800,'center');else if(n.tone==='cold'){tx('°C',360,y0+122,48,'#0b0d12',800,'center')}else check(360,y0+104,30,'#fff',12);
    tx(n.title,360,y0+232,fit(n.title,620,34,700),'#fff',700,'center');
    (n.lines||[]).forEach((l,i)=>tx(l,360,y0+282+i*38,fit(l,620,24,500),'#c7cad3',500,'center'));
    if(n.label){const lx=110,ly=y0+282+(n.lines||[]).length*38+10;box(lx,ly,500,190,10,'#fbfbf8');
      n.label.forEach((l,i)=>tx(l,lx+20,ly+36+i*30,fit(l,460,i?20:24,i?500:700),'#16181c',i?500:700));
      X.fillStyle='#16181c';let px=lx+20,k=7;while(px<lx+480){k=(k*73+19)%97;const bw=2+k%5;if(k%3)X.fillRect(px,ly+130,bw,46);px+=bw+2+(k%4)}}
    if(n.cta){box(120,738,480,70,18,col);tx(n.cta,360,783,fit(n.cta,440,26,800),'#000',800,'center')}
  }else if(m==='where'){
    /* guidage 3D à l'écran : le compartiment ouvert en perspective, l'emplacement à utiliser mis en évidence (FP1.5) */
    banner();const w=v.where,R=w.rows,K=w.cols,sk=w.side==='L'?70:-70;
    box(108,244,22,40,6,'#3a3f4d');box(104,236,30,16,5,w.cap||'#fff');tx(w.label,150,272,fit(w.label,530,28,700),'#fff',700);
    const P=(u,d)=>{const s=1-.34*d;return[360+(u-.5)*560*s+sk*d,700-d*300]};
    const quad=(u0,d0,u1,d1,f,st)=>{X.beginPath();[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].forEach(([u,d],i)=>{const[x,y]=P(u,d);i?X.lineTo(x,y):X.moveTo(x,y)});X.closePath();if(f){X.fillStyle=f;X.fill()}if(st){X.strokeStyle=st;X.lineWidth=3;X.stroke()}};
    quad(-.04,-.06,1.04,1.06,'#151924','#2a3040');
    if(w.thermoRow!=null){quad(-.02,(w.thermoRow)/R+.01,1.02,(w.thermoRow+1)/R+.03,'#12223a','#5aa9ff');tx(w.thermoT||'',684,724,20,'#8fc2ff',600,'right')}
    const cell=(r,c)=>{const u=(c+.5)/K,d=(r+.5)/R,[x,y]=P(u,d),rr=230/K*(1-.34*d);return[x,y,rr]};
    for(let r=0;r<R;r++)for(let c=0;c<K;c++){const[x,y,rr]=cell(r,c);X.beginPath();X.ellipse(x,y,rr*.62,rr*.3,0,0,7);X.strokeStyle='#3a4050';X.lineWidth=3;X.stroke()}
    (w.dots||[]).forEach(o=>{const[x,y,rr]=cell(o.r,o.c);X.beginPath();X.ellipse(x,y,rr*.5,rr*.24,0,0,7);X.fillStyle=o.col;X.fill()});
    if(w.target){const[r,c]=w.target,[x,y,rr]=cell(r,c);X.beginPath();X.ellipse(x,y,rr*.8,rr*.4,0,0,7);X.strokeStyle='#fff';X.lineWidth=7;X.stroke();
      X.beginPath();X.ellipse(x,y,rr*.5,rr*.24,0,0,7);X.fillStyle=w.cap||'#fff';X.fill();
      const bl=120-70*(r+.5)/R;X.fillStyle='#ffffff55';X.fillRect(x-2,y-bl,4,bl-16);box(x-40,y-bl-56,80,58,29,'#fff');tx(String(w.n),x,y-bl-16,32,'#000',800,'center')}
    tx(w.side==='L'?w.lblL:w.lblR,36,724,20,C.mut,600);
    const f=v.footer;if(f){box(28,746,664,86,22,f.tone==='ok'?'#1d6b34':C.panel);tx(f.t,360,800,fit(f.t,620,28,700),'#fff',700,'center')}
  }else if(m==='patients'){
    tx(L.tour||'',36,150,24,C.mut,600);
    (v.list||[]).forEach((p,i)=>{const y=176+i*150,cur=p.cur;box(28,y,664,132,20,cur?C.cur:C.row,cur?'#ffffff66':null,2);
      tx(p.name,60,y+58,fit(p.name,560,34,700),'#fff',700);tx(p.sub,60,y+100,fit(p.sub,560,23,500),C.mut);tx('›',660,y+80,46,cur?'#fff':C.mut,500,'right')});
    if(L.touch)tx(L.touch,360,800,26,C.mut,500,'center');
  }else if(m==='identity'){
    const id=v.id;box(28,140,664,690,24,C.panel);
    tx(id.k,60,200,22,C.mut,600);tx(id.last,60,272,fit(id.last,600,60,800),'#fff',800);tx(id.first,60,334,fit(id.first,600,44,600),'#fff',600);
    id.rows.forEach(([k,val],i)=>{tx(k,60,410+i*62,21,C.mut,500);tx(val,660,410+i*62,fit(val,380,26,700),'#fff',700,'right')});
    box(60,700,600,100,20,v.done?'#1d6b34':C.ok);tx((v.done?'✓ ':'')+id.cta,360,762,fit(id.cta,560,30,800),v.done?'#fff':'#000',800,'center');
  }else{
    banner();
    tx(L.orderT||'',36,256,22,C.mut,600);
    const RH=(v.rows||[]).length>4?88:106,RB=RH-12;
    (v.rows||[]).slice(0,5).forEach((rw,i)=>{const y=274+i*RH,s=rw.st,cur=s==='c';
      box(28,y,664,RB,16,cur?C.cur:C.row,cur?'#ffffff44':null,2);
      const cx=72,cy=y+RB/2;
      if(s==='p'){box(cx-22,cy-22,44,44,22,null,'#4a5063',3);tx(String(i+1),cx,cy+9,24,C.mut,700,'center')}
      else if(cur){box(cx-22,cy-22,44,44,22,'#fff');tx(String(i+1),cx,cy+9,24,'#000',800,'center')}
      else{box(cx-22,cy-22,44,44,22,C.ok);check(cx,cy,11,'#fff',6)}
      box(112,y+RB/2-27,20,54,7,rw.cold?'#5a7da6':'#3a3f4d');box(108,y+RB/2-33,28,17,5,CAP[rw.cap]);
      tx(rw.name,154,y+RB/2-3,fit(rw.name,330,27,700),'#fff',700);tx(rw.exams,154,y+RB/2+29,fit(rw.exams,330,21,500),rw.cold?'#8fb4dc':C.mut);
      if(rw.ml)tx(rw.ml,668,y+RB/2+29,22,C.ok,600,'right');
      if(rw.prio){X.font=`700 19px ${F}`;const w=X.measureText(L.prio).width+24;box(668-w,y+12,w,32,16,'#e0203c33');tx(L.prio,668-12,y+35,19,'#ff6b7f',700,'right')}});
    const f=v.footer;if(f){box(28,722,664,110,22,f.tone==='red'?C.red:f.tone==='ok'?'#1d6b34':C.panel);tx(f.t,360,790,fit(f.t,620,28,700),'#fff',700,'center')}
  }
}
