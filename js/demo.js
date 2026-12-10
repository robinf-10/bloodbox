/* Démonstration : jeu de rôle d'un prélèvement, de la prescription à la réception au laboratoire.
   Une seule source d'état (S) alimente l'écran de la boîte, la 3D, le poste soignant et la consigne.
   Conforme au cahier des charges fonctionnel final : socle de recharge, guidage 3D à l'écran, zone thermique régulée (Peltier),
   3 sondes de température, détection d'un tube qui fuit par le poids. Ces fonctions sont conçues, à valider. */
import {drawScreen,CAP} from './screen.js';
const BB=window.BB,gsap=window.gsap,$=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const d=s=>reduce.matches?0:s;
let paused=false;
const wait=ms=>new Promise(r=>{let acc=0,last=performance.now();(function tick(){const now=performance.now();if(!paused)acc+=now-last;last=now;acc>=ms?r():setTimeout(tick,60)})()});
const tw=(target,vars)=>new Promise(r=>{if(!gsap){Object.assign(target,vars);r();return}gsap.to(target,{...vars,duration:d(vars.duration??.8),onComplete:r})});

/* ---------- scénario fictif : 5 tubes, le 5e va en zone thermique (exemple à valider) ---------- */
const RX=[{k:'cit',cap:'cit',v:2.7,ml:2.7,prio:1,row:0,col:3,slot:0},{k:'sst',cap:'sst',v:5,ml:3.9,row:1,col:3,slot:1},{k:'hep',cap:'hep',v:4,ml:4.0,prio:1,row:2,col:3,slot:2},{k:'edta',cap:'edta',v:3,ml:2.9,row:3,col:3,slot:3},{k:'amm',cap:'edta',v:2,ml:2.0,row:3,col:2,slot:17,cold:1}];
const TARE={cit:5.42,sst:5.79,hep:5.65,edta:5.51},LABEL_G=.15,THR=.85;
let S,busy=false,box=null,flat=false,V=null,held=null;
function fresh(mode,lab){return{phase:'intro',mode,lab:!!lab,i:0,clock:600,tubes:RX.map(r=>({...r,st:'p',m:null})),choice:null,redo:false,after:null,miss:false,nos:false,session:false,log:[],notes:[],bx:'prep',w:null,scr:null,lab2:false,
  temp:{t:[600],ext:[21.4],comp:[20.0],zone:[4.0]},leak:false}}
const hhmm=c=>String(Math.floor(c/60)).padStart(2,'0')+':'+String(c%60).padStart(2,'0');
const L=()=>BB.T[BB.lang];
const tube=k=>L().tubes[k];
const pct=(m,v)=>Math.round(m/v*100);
const tid=i=>`T-0207-0${i+1}`;
const tare=t=>TARE[t.cap]+LABEL_G;
function tick(m){S.clock+=m}
function temp(ext,comp,zone){S.temp.t.push(S.clock);S.temp.ext.push(ext);S.temp.comp.push(comp);S.temp.zone.push(zone)}
function log(fn,me=false){S.log.unshift({time:hhmm(S.clock),fn,me});renderPost()}
function note(k,fn){const n={time:hhmm(S.clock),k,fn};S.notes.unshift(n);toast(n);if(grid.dataset.tab!=='post')$('tabDot').hidden=false;renderPost()}

/* ---------- 3D (chargée à part : si le CDN ou WebGL manque, la démo continue en 2D) ---------- */
const VIEWS={over:[[7.2,5.6,9.0],[0,.8,0]],screen:[[0,7.0,2.6],[0,1.7,-.5]],pad:[[2.6,5.6,5.4],[.2,1.6,.5]],rack:[[-5.6,6.0,6.8],[-1.2,.85,.1]],guide:[[1.8,5.0,5.0],[0,1.65,.75]],tray:[[5.2,5.6,6.4],[1.2,.75,.2]],cold:[[3.6,6.2,3.0],[1.53,.7,-.75]],wide:[[9,7,11],[0,.7,0]]};
const ctx2d=$('scr2d').getContext('2d');
const flatBox={flaps:[{open:0},{open:0}],setScreen(v){drawScreen(ctx2d,v)},setRing(){},setSlot(){},clearSlots(){},setDock(){},start(){}};
async function init3d(){
  try{
    const m=await import('./box3d.js');if(!m.webglOK())throw new Error('webgl');
    V=m.V;
    box=m.createBox($('gl'),{lite:innerWidth<900,offset:(w,h)=>w>900?[-w*.14,h*.1]:[0,h*.04]});
    const [p,t]=VIEWS.over;box.view.pos.set(...p);box.view.tgt.set(...t);box.view.zoom=(innerWidth>900?1.3:1)*(innerHeight<760?1.18:1);
    box.setDock(true);box.onFrame(labels);box.start();
    $('gl').addEventListener('click',onPick);$('gl').addEventListener('pointermove',onHover);
  }catch(e){flat=true;box=flatBox;$('gl').hidden=true;$('scr2d').hidden=false;$('fail').hidden=false;$('scene').classList.add('flat')}
  renderScreen();
}
function cam(k,dur=1.3){if(flat||!box.view)return;const[p,t]=VIEWS[k];gsap.to(box.view.pos,{x:p[0],y:p[1],z:p[2],duration:d(dur),ease:'power2.inOut'});gsap.to(box.view.tgt,{x:t[0],y:t[1],z:t[2],duration:d(dur),ease:'power2.inOut'})}
function rackTube(i){if(flat)return null;const t=S.tubes[i];return S.redo&&i===1?box.rackT[1][2]:box.rackT[t.row][t.col]}

/* repère unique ancré dans la 3D */
const co=document.createElement('div');co.className='co';co.innerHTML='<span></span>';$('cos').appendChild(co);
function anchor(){if(flat)return null;const ph=S.phase,i=S.i,l=L();
  if(ph==='badge'||ph==='validate')return{p:V(.62,1.8,.62),t:ph==='badge'?l.bdA:l.vaA};
  if(ph==='take'){const tb=rackTube(i);return tb?{p:tb.position.clone().add(V(.12,.95,0)),t:`${l.tkH(i+1)} · ${tube(S.tubes[i].k)[2]}`}:null}
  if(ph==='print')return{p:V(-.02,1.8,.5),t:l.prA};
  if(ph==='guide')return{p:V(.66,1.86,1.12),t:l.gdA,c:'g'};
  if(ph==='dock')return{p:V(2.3,.15,1.2),t:l.dkA,c:'g'};
  if(ph==='drop'){const s=box.slots[S.tubes[i].slot];return{p:V(s.x+.12,1.25,s.z),t:l.drA(i+1),c:S.tubes[i].cold?'c':'g'}}
  return null}
function labels(){const a=anchor();co.style.opacity=a?1:0;if(!a)return;const q=box.project(a.p);co.className='co '+(a.c||'');co.firstChild.textContent=a.t;
  const w=$('gl').clientWidth,ow=co.offsetWidth;let x=q.x-5;const fl=x+ow>w-12;co.style.flexDirection=fl?'row-reverse':'row';if(fl)x=x-ow+10;co.style.transform=`translate(${Math.max(8,x).toFixed(1)}px,${q.y.toFixed(1)}px) translateY(-50%)`}
function expected(p){if(!p||busy||S.mode==='guide')return false;const ph=S.phase;
  return(p.kind==='pad'&&(ph==='badge'||ph==='validate'))||(p.kind==='rack'&&ph==='take'&&rackTube(S.i)===box.rackT[p.r][p.c])||(p.kind==='guide'&&ph==='guide')||(p.kind==='slot'&&ph==='drop'&&p.j===S.tubes[S.i].slot)||(p.kind==='slot'&&ph==='patients')}
function onHover(e){$('gl').classList.toggle('can-pick',expected(box.pick(e.clientX,e.clientY)))}
function onPick(e){const p=box.pick(e.clientX,e.clientY);if(!expected(p))return;if(S.phase==='patients'){noSession();return}({badge:doBadge,validate:doValidate,take:doTake,guide:doGuide,drop:doDrop})[S.phase]()}

/* ---------- écran de la boîte ---------- */
function renderScreen(){if(!box)return;const l=L(),s=l.scr,ph=S.phase,base={clock:hhmm(S.clock),batt:(['intro','context','dock'].includes(S.phase)?100:['courier','leak','lab'].includes(S.phase)?94:97)+(BB.lang==='fr'?' %':'%'),ward:s.ward,L:{start:s.start,orderT:s.orderT,prio:s.prio,redo:s.redo,enough:s.enough,tour:s.tour,touch:s.touch},patient:{name:'DURAND Marie',meta:s.meta,dr:'Dr Lefèvre'}};
  const cTl=BB.fmt(S.temp.zone.at(-1));let v;
  if(S.scr==='badge')v={...base,mode:'badge',badge:{t:s.badgeOk,s1:s.nurse,s2:s.opening}};
  else if(S.scr==='sent')v={...base,mode:'sent',badge:{t:s.sent,s1:s.sentS(hhmm(S.dep??S.clock)),s2:s.sentS2}};
  else if(ph==='dock')v={...base,mode:'notice',notice:{tone:'ok',title:s.dkT,lines:s.dkL}};
  else if(ph==='patients')v={...base,mode:'patients',list:[{name:s.pat1[0],sub:s.pat1[1],cur:1},{name:s.pat2[0],sub:s.pat2[1]}]};
  else if(ph==='nosession')v={...base,mode:'notice',notice:{tone:'warn',title:s.nsT,lines:s.nsL}};
  else if(ph==='identity'||S.scr==='idok')v={...base,mode:'identity',done:S.scr==='idok',id:{k:s.idK,last:'DURAND',first:'Marie',rows:S.lab?s.idRowsLab:s.idRows,cta:s.idCta}};
  else if(ph==='guide'||(ph==='print'&&S.scr==='printed'))v={...base,mode:'notice',notice:{tone:'ok',banner:true,title:s.lbT,lines:s.lbL,label:s.lb(S.i+1,tid(S.i),hhmm(S.clock))}};
  else if(ph==='take'||ph==='drop'){const t=S.tubes[S.i],n=S.i+1,tk=ph==='take',tb=tube(t.k),redo=S.redo&&S.i===1;
    const dots=tk?[]:S.tubes.filter(x=>x.st!=='p'&&x!==t).map(x=>({r:Math.floor(x.slot/5),c:x.slot%5,col:x.st==='low'?'#ff9f0a':'#30d158'}));
    if(tk)for(let r=0;r<5;r++)for(let c=0;c<4;c++){const used=S.tubes.some((x,i)=>i<S.i&&x.row===r&&x.col===c)||(redo&&r===1&&c===3);if(!used&&!(r===t.row&&c===(redo?2:t.col)))dots.push({r,c,col:CAP[['cit','sst','hep','edta','flu'][r]]})}
    v={...base,mode:'where',where:{side:tk?'L':'R',rows:tk?5:4,cols:tk?4:5,target:tk?[t.row,redo?2:t.col]:[Math.floor(t.slot/5),t.slot%5],dots,thermoRow:tk?null:3,thermoT:s.zoneL(cTl),n,cap:CAP[t.cap],label:`${s.tubeN(n)} · ${tb[0]}`,lblL:s.lblL,lblR:s.lblR},footer:{t:tk?s.fTake(n):t.cold?s.fZone(n,t.slot+1):s.fDrop(n,t.slot+1),tone:'panel'}}}
  else if(ph==='leak')v={...base,mode:'notice',notice:{tone:'warn',title:s.lkT,lines:s.lkL}};
  else if(ph==='intro'||ph==='context'||ph==='badge')v={...base,mode:'idle'};
  else if(ph==='alert'||S.scr==='decided'){const t=S.tubes[1],g=t.m*1.06;v={...base,mode:'alert',alert:{title:s.lowT,sub:s.lowS,ml:t.m,v:t.v,thr:THR,thrL:s.thr,meas:s.meas(BB.fmt(t.m),t.v,pct(t.m,t.v)),det:s.det(BB.fmt(g+tare(t),2),BB.fmt(tare(t),2),BB.fmt(g,2)),decided:S.scr==='decided'?'ok':null,by:s.by(hhmm(S.clock))}}}
  else if(ph==='missing'){const t=S.tubes.find(x=>x.st==='p');v={...base,mode:'missing',missing:{title:s.ms(tube(t.k)[2]),sub:`${tube(t.k)[0]} · ${tube(t.k)[1]}`,cta:s.msCta,cap:CAP[t.cap]}}}
  else{const n=S.i+1,act=['take','sampling','print','guide','drop'].includes(ph);
    v={...base,mode:'list',rows:S.tubes.map((t,i)=>({cap:t.cap,cold:t.cold,name:tube(t.k)[0],exams:tube(t.k)[1],prio:t.prio,st:act&&i===S.i?'c':t.st==='p'?'p':t.st==='v'?'v':'d',ml:t.m!=null&&t.st!=='low'?BB.fmt(t.m)+' mL':''})),
     footer:ph==='validate'?{t:s.fDone,tone:'red'}:['wait','courier','lab'].includes(ph)?{t:s.fReady,tone:'ok'}:ph==='drop'?{t:s.fDrop(n),tone:'panel'}:act?{t:s.fTake(n),tone:'panel'}:{t:s.fBadge,tone:'red'}}}
  box.setScreen(v)}

/* ---------- poste soignant ---------- */
const grid=document.querySelector('.grid');
function spark(){const T=S.temp,w=300,h=80,n=T.t.length,x=i=>n<2?w/2:6+i*(w-12)/(n-1),y=v=>h-4-(v/32)*(h-8);
  const line=(a,c)=>`<polyline fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" points="${a.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')}"/>`;
  return`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="spark" aria-hidden="true"><rect x="0" y="${y(5)}" width="${w}" height="${y(0)-y(5)}" fill="#e3ecfa"/><rect x="0" y="${y(25)}" width="${w}" height="${y(15)-y(25)}" fill="#eef5ea"/>${line(T.ext,'#8e98a6')}${line(T.comp,'#2f8f4e')}${line(T.zone,'#1f5fa8')}</svg>`}
function renderPost(){const l=L();$('clk').textContent=hhmm(S.clock);
  $('chip').className='chip '+S.bx;$('chip').textContent=l.st[S.bx];$('loc').textContent=l.loc[S.bx];
  const rx=S.phase!=='intro',act=['take','sampling','print','guide','drop'].includes(S.phase);
  $('tbody').innerHTML=rx?`<tr class="grp"><td colspan="5">DURAND Marie · ${BB.esc(l.scr.meta)}</td></tr>`+S.tubes.map((t,i)=>{const cur=act&&i===S.i,k=cur&&t.st==='p'?'c':t.leak?'leak':t.st;
    return`<tr class="${cur?'cur':''}"><td><b>${i+1}</b></td><td><span class="tb" style="--c:${CAP[t.cap]}"></span>${BB.esc(tube(t.k)[0])}${t.prio?` <span class="chip prio">${BB.esc(l.scr.prio)}</span>`:''}<div class="small">${BB.esc(tube(t.k)[1])}</div></td><td class="n">${BB.fmt(t.v)} mL</td><td class="n">${t.m==null?'—':BB.fmt(t.m)+' mL'}</td><td><span class="chip ${k==='leak'?'low':k}">${BB.esc(l.rs[k])}</span></td></tr>`}).join(''):'<tr><td colspan="5" class="small">—</td></tr>';
  if(S.w){const w=S.w,r=w.m/w.v,tr=w.tare;$('wv').textContent=`${BB.fmt(w.m)} mL / ${BB.fmt(w.v)} mL · ${pct(w.m,w.v)} %`;$('wbar').style.width=Math.min(100,r*100)+'%';$('wbar').style.background=r>=THR?'#1a7f37':'#e08600';
    $('wd').textContent=`${l.tubes[w.k][0]} · ${l.scr.det(BB.fmt(w.m*1.06+tr,2),BB.fmt(tr,2),BB.fmt(w.m*1.06,2))} · ${BB.lang==='fr'?'tare':'tare'} = ${BB.fmt(tr-LABEL_G,2)} g + ${BB.lang==='fr'?'étiquette':'label'} ${BB.fmt(LABEL_G,2)} g`}
  else{$('wv').textContent='—';$('wbar').style.width=0;$('wd').textContent=l.wEmpty}
  const T=S.temp,k=(c,lab,v)=>`<div class="tp"><i style="background:${c}"></i><span>${BB.esc(lab)}</span><b class="num">${BB.fmt(v)} °C</b></div>`;
  $('temps').innerHTML=`<div class="tps">${k('#1f5fa8',l.tZone,T.zone.at(-1))}${k('#2f8f4e',l.tComp,T.comp.at(-1))}${k('#8e98a6',l.tExt,T.ext.at(-1))}</div>${spark()}<p class="small">${BB.esc(l.tRange)}</p>`;
  $('nl').innerHTML=S.notes.map(n=>`<div class="nt ${n.k}"><time>${n.time}</time>${BB.esc(n.fn(l))}</div>`).join('')||`<div class="small">${BB.esc(l.noNotif)}</div>`;
  $('log').innerHTML=S.log.map(e=>`<div class="${e.me?'me':''}"><time>${e.time}</time><span>${BB.esc(e.fn(l))}</span></div>`).join('')||'<div class="small">—</div>';
  $('route').hidden=!(S.bx==='move'||S.bx==='done');
  const rs=$('route').children;l.route.forEach((t,i)=>rs[i].textContent=t);
  $('ptLab').disabled=!S.lab2;
  $('labBody').innerHTML=S.lab2?`<div class="row"><b>BB-07</b><span class="chip done">${BB.esc(l.st.done)}</span><span class="small">${hhmm(S.clock)}</span></div><table><tbody>${S.tubes.map(t=>`<tr><td><span class="tb" style="--c:${CAP[t.cap]}"></span>${BB.esc(tube(t.k)[0])}</td><td class="n">${BB.fmt(t.m)} mL</td></tr>${t.st==='v'?`<tr><td colspan="2" class="small"><b>${BB.esc(l.lbNote)}</b></td></tr>`:''}${t.cold?`<tr><td colspan="2" class="small"><b>${BB.esc(l.lbCold)}</b></td></tr>`:''}${t.leak?`<tr><td colspan="2" class="small"><b>${BB.esc(l.lbLeak)}</b></td></tr>`:''}`).join('')}</tbody></table>`:`<p class="small">${BB.esc(l.labWait)}</p>`}
function toast(n){const el=document.createElement('div');el.className='toast '+n.k;el.innerHTML=`<i></i><div><b>BloodBox · ${n.time}</b>${BB.esc(n.fn(L()))}</div>`;$('toasts').prepend(el);setTimeout(()=>{el.style.transition='opacity .4s';el.style.opacity=0;setTimeout(()=>el.remove(),450)},4200)}

/* ---------- consigne ---------- */
const STEP={intro:'context',context:'context',dock:'prep',badge:'prep',patients:'prep',nosession:'prep',identity:'prep',take:'draw',sampling:'draw',print:'draw',guide:'draw',drop:'draw',alert:'draw',missing:'draw',validate:'check',wait:'send',courier:'send',leak:'send',lab:'lab',bilan:'bilan'};
const ORDER=['context','prep','draw','check','send','lab','bilan'];
function renderSteps(){const k=STEP[S.phase],n=ORDER.indexOf(k);[...$('steps').children].forEach((li,i)=>{li.classList.toggle('on',i===n);li.classList.toggle('done',i<n);if(i===n)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current')})}
function renderMission(){const l=L(),ph=S.phase,i=S.i,n=i+1,t=S.tubes[i],el=$('mission');
  const sw=x=>`<p><span class="tube" style="--c:${CAP[x.cap]}"></span><b>${BB.esc(tube(x.k)[0])}</b> · ${BB.esc(tube(x.k)[1])}</p>`;
  const B=(k,label,cls='')=>`<button class="btn ${cls}" data-act="${k}" ${S.mode==='guide'||S.auto?'disabled':''}>${BB.esc(label)}</button>`;
  const val=`<span class="st" data-s="validate"><i></i>${BB.esc(l.lblNote)}</span>`;
  let h='',tone='';
  if(ph==='context')h=`<h2>${l.cxH}</h2><p>${l.cxP}</p><p class="k">${l.cxP2}</p><div class="acts">${B('toDock',l.cxA)}</div><p class="k hint">${l.scrollHint}</p>`;
  else if(ph==='dock'){tone='ok';h=`<h2>${l.dkH}</h2><p>${l.dkP}</p><p class="k">${l.dkK}</p><div class="acts">${B('lift',l.dkA)}</div>`}
  else if(ph==='badge')h=`<h2>${l.bdH}</h2><p>${l.bdP}</p><div class="acts">${B('badge',l.bdA)}</div>`;
  else if(ph==='patients')h=`<h2>${l.ptH}</h2><p>${l.ptP}</p><div class="acts">${B('patient',l.ptA)}${B('skip',l.ptSkip,'ghost')}</div>`;
  else if(ph==='nosession'){tone='amber';h=`<h2>${l.nsH}</h2><p>${l.nsP}</p><div class="acts">${B('open',l.nsA,'amber')}</div>`}
  else if(ph==='identity')h=`<h2>${l.idH}</h2><p class="idbox"><b>DURAND Marie</b> · ${S.lab?'12/03/1952 · '+(BB.lang==='fr'?'dossier':'record')+' 12048213':'12/03/1952 · '+(BB.lang==='fr'?'Cardiologie · ch. 12':'Cardiology · room 12')}</p><p class="k">${l.idP}</p><div class="acts">${B('idok',l.idA)}</div>`;
  else if(ph==='take'){
    const head=S.redo&&i===1?`<h2>${l.rdH}</h2><p>${l.rdP}</p>`:i===0?`<h2>${l.opH}</h2><p class="k">${l.opP}</p>`:S.after==='ok'&&i===2?`<h2>${l.okH}</h2><p class="k">${l.okP}</p>`:`<h2>${l.tkH(n)}</h2>${S.lab?'':`<p class="k">${l.tkAuto}</p>`}`;
    h=head+sw(t)+`<div class="acts">${B('take',S.redo&&i===1?l.rdA:l.tkA(n))}${i===4?B('close',l.close,'ghost'):''}</div>`}
  else if(ph==='sampling')h=`<h2>${l.sampling}</h2>${sw(t)}<div class="prog"><i id="prog"></i></div>`;
  else if(ph==='print')h=`<h2>${l.prH}</h2>${sw(t)}<p class="k">${l.prP}</p>${val}<div class="acts">${B('print',l.prA)}</div>`;
  else if(ph==='guide')h=`<h2>${l.gdH}</h2>${sw(t)}<p class="k">${l.gdP}</p>${val}<div class="acts">${B('guide',l.gdA)}</div>`;
  else if(ph==='drop'){if(t.cold){tone='cold';h=`<h2>${l.cdH}</h2>${sw(t)}<p class="k">${l.cdP}</p>`}else h=`<h2>${l.drH}</h2>${sw(t)}<p class="k">${l.drP}</p>`;h+=`<div class="acts">${B('drop',l.drA(n))}</div>`}
  else if(ph==='alert'){tone='amber';const x=S.tubes[1];h=`<h2>${l.alH}</h2><p>${l.alP(BB.fmt(x.m),x.v,pct(x.m,x.v))}</p><p class="k">${l.alK}</p><div class="acts">${B('redo',l.redo,'ghost')}${B('ok',l.enough,'ghost')}</div><p class="k">${l.alN}</p>`}
  else if(ph==='missing'){tone='amber';const x=S.tubes.find(y=>y.st==='p');h=`<h2>${l.msH(tube(x.k)[2])}</h2><p>${l.msP(tube(x.k)[0],tube(x.k)[1])}</p><div class="acts">${B('back',l.msA,'amber')}</div>`}
  else if(ph==='validate')h=`<h2>${l.vaH}</h2><p>${l.vaP}</p><div class="acts">${B('validate',l.vaA)}</div>`;
  else if(ph==='wait'){tone='amber';h=`<h2>${l.waH}</h2><p>${l.waP}</p><div class="acts">${B('courier',l.waA)}</div>`}
  else if(ph==='courier'){tone='ok';h=`<h2>${l.coH}</h2><p>${l.coP}</p>`}
  else if(ph==='leak'){tone='amber';h=`<h2>${l.lkH}</h2><p>${l.lkP}</p><p class="k">${l.lkK}</p><div class="acts">${B('flap',l.lkA,'amber')}</div>`}
  else if(ph==='lab'){tone='ok';h=`<h2>${l.lbH}</h2><p>${l.lbP}</p><div class="acts">${B('bilan',l.lbA)}</div>`}
  el.className='mission '+tone;el.innerHTML=h;el.hidden=!h;
  if(gsap&&h&&!reduce.matches)gsap.from(el.children,{y:14,opacity:0,duration:.45,stagger:.06,ease:'power3.out',clearProps:'all'})}
function renderAll(){renderSteps();renderMission();renderPost();renderScreen()}
function go(ph){S.phase=ph;renderAll();const a=document.activeElement;if(S.mode!=='guide'&&(a===document.body||a?.closest?.('#mission'))){const b=$('mission').querySelector('button');if(b)b.focus({preventScroll:true})}}
$('mission').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  if(busy){const retry=()=>busy?setTimeout(retry,120):(b.isConnected&&b.click());setTimeout(retry,120);return}
  ({toDock,lift:doLift,badge:doBadge,patient:openSession,skip:noSession,open:()=>{cam('screen',1);go('patients')},idok:doIdentity,take:doTake,print:doPrint,guide:doGuide,close:doClose,drop:doDrop,redo:()=>decide('redo'),ok:()=>decide('ok'),back:()=>{cam('rack');go('take')},validate:doValidate,courier:doCourier,flap:doFlap,bilan:showBilan})[b.dataset.act]()});

/* ---------- actions (les mêmes pour le visiteur et la lecture guidée) ---------- */
const once=fn=>async(...a)=>{if(busy)return;busy=true;try{await fn(...a)}finally{busy=false;if(box&&!flat)$('gl').classList.remove('can-pick')}};
function begin(mode,lab){S=fresh(mode,lab);$('intro').hidden=true;setInert(false);selectPTab('post');$('bilan').hidden=true;held=null;paused=false;
  if(!flat&&box.rackT){box.rackT.forEach(r=>r.forEach(t=>{t.visible=true;t.position.copy(t.userData.home);t.rotation.set(0,0,0);t.setFill(0);t.setLabel(false);t.userData.guide=false}));box.printed.visible=false;box.clearSlots();box.flaps.forEach(f=>f.open=0);box.setRing('idle');box.setDock(true);cam('over',.01)}
  tick(1);log(l=>l.lg.rx);note('i',l=>l.nt.rx);go('context');
  $('pause').hidden=mode!=='guide';$('mission').focus({preventScroll:true})}
function toDock(){tick(1);log(l=>l.lg.dock);cam('wide');go('dock')}
const doLift=once(async()=>{if(!flat){box.setDock(false);const y={v:.16};await tw(y,{v:.6,duration:.45,ease:'power2.out',onUpdate(){box.body.position.y=y.v}});await tw(y,{v:0,duration:.5,ease:'power2.in',onUpdate(){box.body.position.y=y.v}})}
  log(l=>l.lg.lift,true);toBadge()});
function toBadge(){if(!flat)box.setRing('pulse');cam('pad');go('badge')}
const doBadge=once(async()=>{tick(2);box.setRing('ok');S.scr='badge';S.bx='open';renderScreen();log(l=>l.lg.badge,true);await wait(1300);
  S.scr=null;box.setRing('idle');cam('screen',1.2);go('patients')});
function noSession(){if(busy)return;S.nos=true;log(l=>l.lg.nos);note('w',l=>l.ns2?l.ns2:l.nsH);go('nosession')}
function openSession(){if(busy)return;go('identity')}
const doIdentity=once(async()=>{tick(1);S.session=true;S.scr='idok';renderScreen();log(l=>l.lg.sess);log(l=>l.lg.idok,true);await wait(900);S.scr=null;
  if(S.lab&&!flat)S.tubes.forEach((t,i)=>{const tb=rackTube(i);if(tb)tb.setLabel(true)});
  cam('rack',1.4);await tw(box.flaps[0],{open:1,duration:1.1,ease:'power2.inOut'});S.i=0;guideTube();go('take')});
function guideTube(){if(flat)return;box.rackT.forEach(r=>r.forEach(t=>t.userData.guide=false));const tb=rackTube(S.i);if(tb)tb.userData.guide=true}
const doTake=once(async()=>{const i=S.i,t=S.tubes[i];go('sampling');
  const tb=rackTube(i);if(tb){tb.userData.guide=false;held=tb;await tw(tb.position,{y:1.9,duration:.5,ease:'power2.out'});await tw(tb.position,{x:-1.2,y:3.0,z:3.6,duration:.6,ease:'power2.in'});tb.visible=false}
  const pg=$('prog');if(pg&&gsap)gsap.to(pg,{scaleX:1,duration:d(1.4),ease:'none'});await wait(1500);
  tick(1);log(l=>l.lg.take(i+1,l.tt[t.k]),true);
  if(tb)tb.setFill(Math.min(1,(S.redo&&i===1?5:t.ml)/t.v));
  const auto=i>0&&S.mode!=='guide';if(auto)S.auto=true;
  if(S.lab){if(tb)tb.setLabel(true);toDrop()}else{cam('guide');go('print')}
  if(auto)setTimeout(autoTube,0)});
/* tubes 2 à 5 : étiquette, guide et dépôt s'enchaînent seuls (le tube 1 montre chaque geste) */
async function autoTube(){if(S.phase==='print'){await wait(400);await doPrint()}if(S.phase==='guide')await doGuide();S.auto=false;if(S.phase==='drop'){await wait(300);await doDrop()}}
const doPrint=once(async()=>{const i=S.i;S.scr='printed';renderScreen();
  if(!flat){const P=box.printed,o=box.slotOut;P.position.copy(o);P.visible=true;await tw(P.position,{z:o.z+.3,duration:.9,ease:'power1.out'})}
  log(l=>l.lg.print(i+1,tid(i)));S.scr=null;go('guide')});
const doGuide=once(async()=>{if(!flat&&held){const tb=held,g=box.guidePos,P=box.printed;
    tb.rotation.set(0,0,-Math.PI/2);tb.position.set(g.x,g.y+.9,g.z);tb.visible=true;await tw(tb.position,{y:g.y,duration:.45,ease:'power2.out'});
    gsap.to(P.position,{x:g.x+.4,y:g.y+.02,z:g.z,duration:d(.35)});await wait(350);P.visible=false;
    await tw(tb.rotation,{x:Math.PI*2,duration:.9,ease:'power1.inOut'});tb.setLabel(true);tb.rotation.x=0}
  toDrop()});
function toDrop(){const t=S.tubes[S.i];if(!flat){box.setSlot(t.slot,'guide');cam(t.cold?'cold':'tray')}
  if(box.flaps[1].open<1)tw(box.flaps[1],{open:1,duration:1,ease:'power2.inOut'});go('drop')}
const doDrop=once(async()=>{if(!S.session){noSession();return}
  const i=S.i,t=S.tubes[i],redo=S.redo&&i===1,m=redo?5.0:t.ml;
  if(held){const tb=held,s=box.slotPos(t.slot);tb.rotation.set(0,0,0);tb.position.set(s.x,2.0,s.z);tb.visible=true;await tw(tb.position,{y:s.y,duration:.55,ease:'power2.in'});held=null}
  t.m=m;S.w={k:t.k,m,v:t.v,tare:tare(t)};t.st=redo?'r':m/t.v>=THR?'d':'low';
  log(l=>l.lg.drop(i+1,l.tt[t.k],BB.fmt(m),t.v,pct(m,t.v)));
  box.setSlot(t.slot,t.st==='low'?'amber':'ok');
  if(t.cold){tick(1);temp(21.6,20.4,4.1);log(l=>l.lg.cold(BB.fmt(4.1)));note('o',l=>l.nt.cold)}
  if(t.st==='low'){log(l=>l.lg.low);note('w',l=>l.nt.low);cam('screen',1.2);go('alert');return}
  if(redo)S.redo=false;
  S.after=null;await wait(700);next()});
function next(){if(S.i<4){S.i++;guideTube();if(!flat)cam('rack');go('take')}else{if(!flat){box.rackT.forEach(r=>r.forEach(t=>t.userData.guide=false));cam('over');box.setRing('pulse')}go('validate')}}
const decide=once(async c=>{tick(1);S.choice=c;const t=S.tubes[1];
  if(c==='ok'){t.st='v';box.setSlot(1,'ok');log(l=>l.lg.ok,true);note('o',l=>l.nt.ok);S.scr='decided';renderScreen();await wait(1800);S.scr=null;S.after='ok';next()}
  else{log(l=>l.lg.redo,true);note('i',l=>l.nt.redo);tick(3);S.redo=true;t.m=null;t.st='p';S.w=null;box.setSlot(1,'off');
    const old=!flat&&box.rackT[1][3];if(old){await tw(old.position,{y:2.0,duration:.5,ease:'power2.out'});old.visible=false}
    cam('rack');guideTube();go('take')}});
function doClose(){if(busy)return;const x=S.tubes.find(y=>y.st==='p');if(!x){go('validate');return}S.miss=true;log(l=>l.lg.miss(tube(x.k)[2]));note('w',l=>l.nt.miss(tube(x.k)[2]));cam('screen',1);go('missing')}
const doValidate=once(async()=>{tick(1);box.setRing('ok');log(l=>l.lg.valid,true);log(l=>l.lg.close);S.session=false;note('o',l=>l.nt.valid);S.bx='ready';
  await Promise.all([tw(box.flaps[0],{open:0,duration:1.1,ease:'power2.inOut'}),tw(box.flaps[1],{open:0,duration:1.1,ease:'power2.inOut'})]);
  box.setRing('idle');cam('over',1.6);go('wait');
  const c={v:S.clock};await tw(c,{v:S.clock+8,duration:1.4,ease:'power1.inOut',onUpdate(){S.clock=Math.round(c.v);$('clk').textContent=hhmm(S.clock)}});S.clock=Math.round(c.v);
  temp(21.8,20.6,4.0);log(l=>l.lg.remind);note('w',l=>l.nt.remind);renderAll()});
const doCourier=once(async()=>{tick(3);box.setRing('ok');S.scr='sent';S.dep=S.clock;S.bx='move';log(l=>l.lg.courier);go('courier');await wait(1600);
  tick(2);temp(27.5,21.0,4.0);tick(2);temp(29.0,21.3,4.1);log(l=>l.lg.hot);
  tick(1);const t4=S.tubes[3];t4.leak=true;S.leak=true;if(!flat)box.setSlot(t4.slot,'amber');box.setRing('idle');log(l=>l.lg.leak);note('w',l=>l.nt.leak);S.scr=null;cam('tray',1.2);go('leak')});
const doFlap=once(async()=>{log(l=>l.lg.report,true);note('i',l=>l.nt.report);tick(2);temp(28.4,21.2,4.0);S.scr='sent';cam('over',1.2);go('courier');
  const dot=$('routeDot');if(gsap){gsap.set(dot,{left:0});gsap.to(dot,{left:'calc(100% - 14px)',duration:d(3),ease:'power1.inOut'})}
  await wait(3200);tick(6);temp(22.0,20.8,4.0);S.scr=null;S.bx='done';S.lab2=true;box.setRing('idle');log(l=>l.lg.lab);note('o',l=>l.nt.lab);go('lab');
  if(innerWidth>900)selectPTab('lab')});
function showBilan(){S.phase='bilan';renderSteps();const l=L(),b=$('bilan');
  const dec=S.choice==='redo'?l.biRedo:l.biOk;
  b.innerHTML=`<h1>${l.biH}</h1>
  <div class="you"><div class="dec"><h2>${l.biYou}</h2><p>${dec}</p><p>${l.biBoth}${S.miss?' '+l.biMiss:''}</p></div>
  <div><h2>${l.biBox}</h2><ul>${l.biDid.filter((x,i)=>!(S.lab&&i===1)).map(x=>`<li>${x}</li>`).join('')}<li>${l.biCold}</li><li>${l.biLeak}</li>${S.lab?`<li>${l.biLabM}</li>`:''}</ul></div></div>
  <div class="tl"><h2>${l.biLog}</h2><ol>${[...S.log].reverse().map(e=>`<li class="${e.me?'me':''}"><time class="num">${e.time}</time><span>${BB.esc(e.fn(l))}</span></li>`).join('')}</ol></div>
  <div class="sts"><div><span class="st" data-s="demo"><i></i>${l.biInDemo}</span><p>${l.biInDemoL}</p></div><div><span class="st" data-s="validate"><i></i>${l.biVal}</span><p>${l.biValL}</p></div><div><span class="st" data-s="paper"><i></i>${l.biPaper}</span><p>${l.biPaperL}</p></div></div>
  <p class="warn">${l.biWarn}</p>
  <div class="acts"><button class="btn" data-b="again">${l.again}</button><button class="btn ghost" data-b="other">${l.other}</button><a class="btn ghost" href="index.html#conception">${l.how}</a></div>`;
  b.hidden=false;b.scrollTop=0;b.focus({preventScroll:true});$('pause').hidden=true;
  if(gsap&&!reduce.matches)gsap.from(b.querySelectorAll('h1,.you>*,.tl li,.sts>*,.warn,.acts'),{y:24,opacity:0,duration:.6,stagger:.03,ease:'power3.out',clearProps:'all'})}
$('bilan').addEventListener('click',e=>{const k=e.target.closest('[data-b]')?.dataset.b;if(!k)return;$('subs').hidden=true;begin('play',S.lab)});

/* ---------- lecture guidée (vidéo) ---------- */
function nar(k){const el=$('subs');el.hidden=false;el.textContent=L().nar[k]}
async function guide(choice,lab){begin('guide',lab);
  nar('context');await wait(4200);toDock();nar('dock');await wait(3200);await doLift();nar('badge');await wait(2000);await doBadge();
  nar('session');await wait(2200);openSession();await wait(2600);await doIdentity();
  for(let k=0;k<30&&S.phase!=='validate';k++){
    if(S.phase==='take'){nar('take');await wait(900);await doTake();await wait(500)}
    if(S.phase==='print'){nar('print');await wait(700);await doPrint();await wait(500)}
    if(S.phase==='guide'){await doGuide();await wait(500)}
    if(S.phase==='drop'){if(S.tubes[S.i].cold){nar('cold');await wait(1800)}else nar('drop');await doDrop()}
    if(S.phase==='alert'){nar('alert');await wait(5200);await decide(choice);nar(choice);await wait(2600)}
    await wait(400)}
  nar('validate');await wait(1600);await doValidate();nar('wait');await wait(3000);await doCourier();nar('leak');await wait(4200);
  doFlap();nar('courier');while(S.phase!=='lab')await wait(300);
  nar('lab');await wait(4200);showBilan();nar('bilan');await wait(5000);$('subs').hidden=true}
$('pause').addEventListener('click',togglePause);
/* faire défiler sur la vue de la boîte = action principale de l'étape (jamais un choix du soignant) */
let wAcc=0,wLast=0;
$('scene').addEventListener('wheel',e=>{const m=e.target.closest?.('.mission');if(m&&m.scrollHeight>m.clientHeight+2)return;
  e.preventDefault();if(!S||S.mode==='guide'||busy||S.auto||['alert','patients','bilan'].includes(S.phase))return;
  const now=performance.now();if(now-wLast<900)return;wAcc=e.deltaY>0?wAcc+e.deltaY:0;if(wAcc<60)return;wAcc=0;wLast=now;
  const b=$('mission').querySelector('.acts button:not(.ghost):not([disabled])');if(b)b.click()},{passive:false});
addEventListener('keydown',e=>{if(e.code==='Space'&&S?.mode==='guide'&&S.phase!=='bilan'){e.preventDefault();togglePause()}});
function togglePause(){paused=!paused;paused?gsap.globalTimeline.pause():gsap.globalTimeline.resume();$('pause').textContent=L()[paused?'resume':'pause']}

/* ---------- onglets ---------- */
function selectTab(k){grid.dataset.tab=k;$('tabBox').setAttribute('aria-selected',k!=='post');$('tabPost').setAttribute('aria-selected',k==='post');if(k==='post')$('tabDot').hidden=true;if(box&&box.size)requestAnimationFrame(()=>box.size())}
$('tabBox').addEventListener('click',()=>selectTab('box'));$('tabPost').addEventListener('click',()=>selectTab('post'));
function selectPTab(k){$('ptPost').setAttribute('aria-selected',k!=='lab');$('ptLab').setAttribute('aria-selected',k==='lab');$('pPost').hidden=k==='lab';$('pLab').hidden=k!=='lab'}
$('ptPost').addEventListener('click',()=>selectPTab('post'));$('ptLab').addEventListener('click',()=>selectPTab('lab'));

/* ---------- démarrage ---------- */
S=fresh('play');
BB.on(()=>{renderAll();if(S.phase==='bilan')showBilan();$('pause').textContent=L()[paused?'resume':'pause']});
BB.apply();
function setInert(on){document.querySelectorAll('body>header,body>.tabs,body>main,body>footer').forEach(el=>{el.inert=on})}
if(!$('intro').hidden)setInert(true);
document.querySelector('.skip')?.addEventListener('click',e=>{if(!$('intro').hidden){e.preventDefault();$('bPlay').focus()}});
const ready=init3d();
const labOn=()=>$('labMode').checked;
$('bPlay').addEventListener('click',async()=>{await ready;begin('play',labOn())});
$('bGuide').addEventListener('click',async()=>{await ready;guide(document.querySelector('input[name=gc]:checked').value,labOn())});
const q=new URLSearchParams(location.search);
if(q.get('lang')==='en'||q.get('lang')==='fr')BB.apply(q.get('lang'));
if(q.get('guide'))ready.then(()=>guide(q.get('choix')==='redo'?'redo':'ok',q.get('mode')==='labo'));else $('bPlay').focus();
document.fonts?.ready.then(()=>renderScreen());
