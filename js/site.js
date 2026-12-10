/* Vitrine BloodBox : contenu bilingue, scènes au scroll (GSAP ScrollTrigger), 3D explicative (three.js), balance interactive.
   Le contenu existe sans animation ; les scènes épinglées ne s'activent qu'au-dessus de 900 px et sans « réduire les animations ». */
import {CAP} from './screen.js';
const BB=window.BB,gsap=window.gsap,ST=window.ScrollTrigger,$=id=>document.getElementById(id),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const L=()=>BB.T[BB.lang],E=BB.esc;
if(gsap&&ST)gsap.registerPlugin(ST);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const PCT=()=>BB.lang==='fr'?' %':'%';
const stTag=s=>{const k={demo:'sDemo',paper:'sPaper',validate:'sVal',future:'sFut'}[s];return`<span class="st" data-s="${s}"><i></i>${E(L()[k])}</span>`};

/* ---------- écran de la boîte, vues fictives de la vitrine ---------- */
const SCR={fr:{ward:'Cardiologie · 3e',start:'Badgez pour commencer',orderT:'Ordre de prélèvement · priorités du médecin',prio:'Prioritaire',meta:'74 ans · Ch. 12 · fictif',redo:'Repiquer',enough:'Volume suffisant',
  rows:[['cit','Citrate 2,7 mL','TP, TCA',1],['sst','Sérum gel 5 mL','Bilan lipidique',0],['hep','Héparine Li 4 mL','Ionogramme, troponine',1],['edta','EDTA 3 mL','NFS',0],['edta','EDTA 2 mL','Ammoniémie · 0–5 °C',0,1]],
  take:n=>`Prenez le tube ${n}`,ready:'Prête à l\'envoi · Badge du coursier',lowT:'Vérifiez le tube or',lowS:'Tube 2 · Sérum gel 5 mL',thr:'Seuil labo 85 %',meas:'3,9 mL sur 5 · 78 %',det:'Pesée 10,07 g − tare 5,94 g = 4,13 g ÷ 1,06',
  idK:'Identité à vérifier',idRows:[['Née le','12/03/1952'],['Service','Cardiologie'],['Chambre','12']],idCta:'Identité vérifiée',
  lbT:'Étiquette imprimée',lbL:['Posez-la avec le guide'],lb:['DURAND Marie · FICTIF','Née le 12/03/1952 · IPP 12048213','T-0207-02 · 08/12 10:05'],
  cdT:'Tube 5 · en zone thermique',cdL:['Zone thermique 4,0 °C · consigne 0–5 °C']},
 en:{ward:'Cardiology · 3rd',start:'Scan badge to start',orderT:'Order of draw · doctor\'s priorities',prio:'Priority',meta:'74 y · Room 12 · fictitious',redo:'Redraw',enough:'Volume is enough',
  rows:[['cit','Citrate 2.7 mL','PT, aPTT',1],['sst','Serum gel 5 mL','Lipid panel',0],['hep','Li heparin 4 mL','Electrolytes, troponin',1],['edta','EDTA 3 mL','CBC',0],['edta','EDTA 2 mL','Ammonia · 0–5 °C',0,1]],
  take:n=>`Take tube ${n}`,ready:'Ready to send · Courier badge',lowT:'Check the gold tube',lowS:'Tube 2 · Serum gel 5 mL',thr:'Lab threshold 85%',meas:'3.9 of 5 mL · 78%',det:'Weight 10.07 g − tare 5.94 g = 4.13 g ÷ 1.06',
  idK:'Identity to check',idRows:[['Born','12/03/1952'],['Ward','Cardiology'],['Room','12']],idCta:'Identity checked',
  lbT:'Label printed',lbL:['Apply it with the guide'],lb:['DURAND Marie · FICTITIOUS','Born 12/03/1952 · ID 12048213','T-0207-02 · 08/12 10:05'],
  cdT:'Tube 5 · into the thermal zone',cdL:['Thermal zone 4.0 °C · setpoint 0–5 °C']}};
function screenView(kind,st=[]){const s=SCR[BB.lang],base={clock:'10:05',ward:s.ward,L:{start:s.start,orderT:s.orderT,prio:s.prio,redo:s.redo,enough:s.enough},patient:{name:'DURAND Marie',meta:s.meta,dr:'Dr Lefèvre'}};
  if(kind==='idle')return{...base,clock:'10:00',mode:'idle'};
  if(kind==='alert')return{...base,mode:'alert',alert:{title:s.lowT,sub:s.lowS,ml:3.9,v:5,thr:.85,thrL:s.thr,meas:s.meas,det:s.det,decided:null}};
  if(kind==='identity')return{...base,clock:'10:03',mode:'identity',done:true,id:{k:s.idK,last:'DURAND',first:'Marie',rows:s.idRows,cta:s.idCta}};
  if(kind==='label')return{...base,mode:'notice',notice:{tone:'ok',banner:true,title:s.lbT,lines:s.lbL,label:s.lb}};
  if(kind==='cold')return{...base,clock:'10:08',mode:'notice',notice:{tone:'cold',banner:true,title:s.cdT,lines:s.cdL}};
  return{...base,mode:'list',rows:s.rows.map(([cap,name,exams,prio,cold],i)=>({cap,name,exams,prio,cold,st:st[i]||'p',ml:''})),footer:kind==='ready'?{t:s.ready,tone:'ok'}:{t:s.take(Math.max(1,st.indexOf('c')+1)),tone:'panel'}}}

/* ---------- listes bilingues ---------- */
const TYPES=['cit','sst','hep','edta','flu'],TARE={cit:5.42,sst:5.79,hep:5.65,edta:5.51,flu:5.47},LABEL_G=.15;
const IMGS=['render-hero','render-explode','render-open','render-label','render-tray','render-cold','render-plan'];
let sType='sst',sMassV=null,swTab=0,v1=null;
function renderLists(){const l=L(),a=l.app;
  $('stats').innerHTML=l.stats.map(([n,p,u])=>`<div class="stat"><b class="num">${E(n)}<small>${PCT()}</small></b><p>${E(p)}</p><a class="link" href="${u}" target="_blank" rel="noopener">${E(l.src)}</a></div>`).join('');
  $('stops').innerHTML=l.stops.map(([h,p,s],i)=>`<li class="stop" data-i="${i}"><img src="assets/${IMGS[i]}.png" alt="${E(l.imgs[i])}" loading="lazy" width="1600" height="1000"><div><h3>${E(h)}</h3><p>${E(p)}</p>${stTag(s)}</div></li>`).join('');
  $('pdDots').innerHTML='<i></i>'.repeat(l.stops.length);
  $('sTypes').innerHTML=TYPES.map(t=>`<label style="--c:${CAP[t]}"><input type="radio" name="st" value="${t}" ${t===sType?'checked':''}><i></i>${E(l.tubeN[t][0])}</label>`).join('');
  $('flTrack').innerHTML=l.fl.map(([t,h,d,tt])=>`<li class="fl-st"><time class="num">${t}</time><h3>${E(h)}</h3><p class="d" data-l="${E(l.laneD)}">${E(d)}</p><p class="t" data-l="${E(l.laneT)}">${E(tt)}</p></li>`).join('');
  $('swHead').innerHTML=`<b>BloodBox</b><span>${E(a.svc)}</span><span class="sp">${E(a.user)}</span><span class="num">10:06</span>`;
  $('swTabs').innerHTML=l.swT.map((t,i)=>`<button role="tab" id="swTab${i}" aria-controls="swP${i}" aria-selected="${i===swTab}">${E(t)}</button>`).join('');
  $('swP0').innerHTML=`<div class="arow"><b>BB-07</b><span class="chip prep">${E(a.prep)}</span><span class="sm">${E(a.room)}</span></div><table><tbody>${a.rows.map(([c,n,m,k,s],i)=>`<tr class="${i===2?'cur':''}"><td><span class="tb" style="--c:${CAP[c]}"></span>${E(n)}</td><td class="n">${E(m)}</td><td><span class="chip ${k}">${E(s)}</span></td></tr>`).join('')}</tbody></table>${a.n.map(([k,t,x])=>`<div class="nt ${k}"><b>${t}</b>${E(x)}</div>`).join('')}`;
  $('swP1').innerHTML=`<div class="arow"><b>${E(a.rcT)}</b><span class="sm">${E(a.lab)}</span></div><table><tbody>${a.rc.map(([n,t,k,s])=>`<tr><td>${E(n)}</td><td class="n">${t}</td><td><span class="chip ${k}">${E(s)}</span></td></tr>`).join('')}</tbody></table><div class="nt"><b>${E(a.labNote[0])}</b>${E(a.labNote[1])}</div>`;
  $('kpis').innerHTML=l.kpi.map(([k,v])=>`<div><b class="num">${E(v)}</b><span>${E(k)}</span></div>`).join('');
  $('inc0').textContent=l.inc[0];$('inc1').textContent=l.inc[1];
  $('cdList').innerHTML=l.cd.map(([s,b,p])=>`<li><b>${E(b)}</b><span>${E(p)}</span>${stTag(s)}</li>`).join('');
  $('process').innerHTML=l.steps.map(([b,d])=>`<li class="${d?'':'todo'}"><b>${E(b)}</b><span>${E(d?l.done:l.todo)}</span></li>`).join('');
  $('lcList').innerHTML=l.lc.map(([b,s])=>`<li><b>${E(b)}</b>${stTag(s)}</li>`).join('');
  $('enFacts').innerHTML=l.enFacts.map(([b,d])=>`<li><b>${E(b)}</b><span>${E(d)}</span></li>`).join('');
  $('ofList').innerHTML=l.ofList.map(([n,sz,pr,u,a,b2])=>`<article class="of"><h3>${E(n)}</h3><p class="sz">${E(sz)}</p><p class="pr"><b class="num">${E(pr)}</b><span>${E(u)}</span></p><ul><li>${E(a)}</li><li>${E(b2)}</li></ul></article>`).join('');
  $('bkRows').innerHTML=l.bkRows.map(([a,b2,c],i,arr)=>`<tr class="${i===arr.length-1?'tot':''}"><th scope="row">${E(a)}</th><td>${E(b2)}</td><td>${E(c)}</td></tr>`).join('');
  $('team').innerHTML=l.team.map(([a2,b])=>`<div><dt>${E(a2)}</dt><dd>${E(b)}</dd></div>`).join('');
  $('road').innerHTML=l.road.map(([b,n])=>`<li class="${n}"><span>${E(b)}</span>${n?`<em>${E(l.now)}</em>`:''}</li>`).join('');
  selectSw(swTab);balance();v1Render();splitReveal()}

/* ---------- logiciel : onglets ---------- */
function selectSw(i){swTab=i;[0,1,2].forEach(k=>{$('swP'+k).hidden=k!==i;const b=$('swTab'+k);if(b){b.setAttribute('aria-selected',k===i);b.tabIndex=k===i?0:-1}})}
$('swTabs').addEventListener('click',e=>{const b=e.target.closest('[role=tab]');if(b)selectSw(+b.id.slice(5))});
$('swTabs').addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const n=(swTab+(e.key==='ArrowRight'?1:2))%3;selectSw(n);$('swTab'+n).focus()});

/* ---------- balance : volume = (masse − tare) ÷ 1,06 ; la tare comprend l'étiquette ---------- */
function balance(fromInput){const l=L(),t=sType,v=l.tubeN[t][2],tare=TARE[t]+LABEL_G,r=$('sMass');
  r.min=tare.toFixed(2);r.max=(tare+v*1.06*1.08).toFixed(2);
  if(sMassV==null||!fromInput&&(sMassV<+r.min||sMassV>+r.max))sMassV=tare+(t==='sst'?4.13:v*1.06*.97);
  r.value=sMassV;const m=+r.value,net=Math.max(0,m-tare),ml=net/1.06,ratio=ml/v,ok=ratio>=.85;
  $('oMass').textContent=BB.fmt(m,2)+' g';$('oTare').textContent=BB.fmt(tare,2)+' g';$('oNet').textContent=BB.fmt(net,2)+' g';
  $('oVol').textContent=`${BB.fmt(ml)} / ${BB.fmt(v)} mL · ${Math.round(ratio*100)}${PCT()}`;
  r.setAttribute('aria-valuetext',`${BB.fmt(m,2)} g, ${BB.fmt(ml)} mL`);
  $('sBlood').setAttribute('height',Math.min(1.1,ratio)*200);$('sBlood').setAttribute('y',290-Math.min(1.1,ratio)*200);
  $('sThrLine').setAttribute('y',290-.85*200-2);$('sCap').setAttribute('fill',CAP[t]);
  const msg=$('sMsg');msg.classList.toggle('low',!ok);msg.textContent=(ok?l.bOk:l.bLow(l.tubeN[t][1]))+(t==='cit'?' '+l.bCit:'')}
$('sMass').addEventListener('input',e=>{sMassV=+e.target.value;balance(true)});
$('sTypes').addEventListener('change',e=>{sType=e.target.value;sMassV=null;balance()});

/* ---------- valeurs ---------- */
function v1Render(){const l=L();$('v1Log').textContent=v1?l.v1Log[v1]:l.v1Wait;$$('[data-v1]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v1===v1))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-v1]');if(b){v1=b.dataset.v1;v1Render();if(gsap&&!reduce.matches)gsap.fromTo('#v1Log',{y:8,opacity:0},{y:0,opacity:1,duration:.35,ease:'power3.out'})}});
let v2tl=null;
function v2Play(){const bad=$$('#v2 .bad')[0],good=$$('#v2 .good')[0];if(!gsap||reduce.matches||!bad)return;
  v2tl?.kill();v2tl=gsap.timeline().set(bad,{opacity:1,textDecorationColor:'transparent'}).set(good,{opacity:0,y:24,filter:'blur(6px)'})
   .to(bad,{opacity:.55,textDecorationColor:'#ff6b72',duration:.5,ease:'power2.in'},'+=.9')
   .to(good,{opacity:1,y:0,filter:'blur(0px)',duration:.8,ease:'power3.out'},'-=.1')}
$('v2Re').addEventListener('click',v2Play);

/* ---------- texte révélé mot à mot (skill scroll-scrubbed-word-reveal) ---------- */
let revealST=null;
function splitReveal(){const h=$('prH');if(!h)return;const txt=h.textContent;h.setAttribute('aria-label',txt);
  h.innerHTML=txt.split(/(\s+)/).map(w=>/\s+/.test(w)?w:`<span class="w" aria-hidden="true">${E(w)}</span>`).join('');
  if(revealST)revealST.vars.onUpdate(revealST)}

/* ---------- 3D ---------- */
let M=null;
async function load3d(){if(M!==null)return M;try{const m=await import('./box3d.js');M=m.webglOK()?m:false}catch(e){M=false}return M}
async function hero(){const sec=$('hero');intro(true);
  if(!(await load3d()))return
  let b;try{b=M.createBox($('heroGl'),{lite:innerWidth<900,shadow:.18,offset:(w,h)=>[0,h*.02]})}catch(e){return}
  sec.classList.add('live');b.view.zoom=innerWidth<700?1.5:1.08;
  b.setScreen(screenView('idle'));b.setRing('pulse');b.start();
  if(reduce.matches){b.view.pos.set(7.2,5.0,9.4);b.view.tgt.set(0,.7,0);return}
  b.view.pos.set(4.4,10,13);b.view.tgt.set(0,.7,0);
  gsap.timeline({delay:.2}).to(b.view.pos,{x:7.2,y:5.0,z:9.4,duration:2.4,ease:'power3.out'})
    .call(()=>{b.setRing('ok');b.setScreen(screenView('identity'))},null,2.1)
    .call(()=>{b.setRing('idle');b.setScreen(screenView('list',['d','c']))},null,3.4);
  /* au défilement, la boîte pivote doucement, comme sur une page produit */
  if(ST)gsap.to(b.view.pos,{x:-2.4,y:6.6,z:10.8,ease:'none',scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:1}});
  BB.on(()=>b.setScreen(screenView('list',['d','c'])))}
function intro(anim){if(!gsap||!anim||reduce.matches)return;
  gsap.from(['.hero h1','.hero .lead','.hero .acts>*'],{y:28,opacity:0,filter:'blur(8px)',duration:1,stagger:.1,ease:'power3.out',delay:.1,clearProps:'filter'})}

let pb=null;
async function product(){if(!(await load3d()))return null;if(pb)return pb;
  try{pb=M.createBox($('pdGl'),{offset:(w,h)=>[-w*.16,-h*.03]})}catch(e){M=false;return null}
  const b=pb,V=M.V,TOP=M.TOP,G=b.G;b.view.zoom=1.2;
  const cos=$('pdCos'),mk=(k,c='')=>{const d=document.createElement('div');d.className='co '+c;d.innerHTML='<span></span>';d.dataset.k=k;cos.appendChild(d);return d};
  const LB={coTop:mk('coTop'),coRack:mk('coRack'),coTray:mk('coTray'),coShell:mk('coShell'),coPrint:mk('coPrint'),coGuide:mk('coGuide'),coLow:mk('coLow','w'),coCold:mk('coCold','c')};
  const tl=gsap.timeline({paused:true,defaults:{ease:'power2.inOut'}});
  const camTo=(p,t,at,dur=.5)=>{tl.to(b.view.pos,{x:p[0],y:p[1],z:p[2],duration:dur},at);tl.to(b.view.tgt,{x:t[0],y:t[1],z:t[2],duration:dur},at)};
  b.view.pos.set(1.5,6.9,5.0);b.view.tgt.set(0,1.6,.2);tl.set({},{},7);
  camTo([9.2,8,11],[0,1.7,0],1,.6);const ex={k:0};tl.to(ex,{k:1,duration:.6,onUpdate:()=>b.explode(ex.k)},1.05);
  tl.to(ex,{k:0,duration:.35,onUpdate:()=>b.explode(ex.k)},2);camTo([-5.4,5.8,6.6],[-1.2,.85,.1],2);tl.to(b.flaps[0],{open:1,duration:.45},2.25);
  const A=b.rackT[1][3],B=b.rackT[3][2],gp=b.guidePos,so=b.slotOut,s1=b.slotPos(1),s10=b.slotPos(17),P=b.printed;
  A.setFill(.78);B.setFill(.9);
  camTo([2.1,5,5.2],[0,1.7,.85],3);
  tl.to(A.position,{x:gp.x,y:gp.y,z:gp.z,duration:.3},3.1);tl.to(A.rotation,{z:-Math.PI/2,duration:.3},3.1);
  tl.fromTo(P.position,{z:so.z},{z:so.z+.3,duration:.2,immediateRender:false},3.4);
  tl.to(A.rotation,{x:Math.PI*2,duration:.3},3.62);
  camTo([5,5.4,6.2],[1.2,.75,.2],4,.45);tl.to(b.flaps[1],{open:1,duration:.3},4.0);
  tl.to(A.rotation,{z:0,duration:.25},4.3);tl.to(A.position,{x:s1.x,y:2,z:s1.z,duration:.25},4.3).to(A.position,{y:s1.y,duration:.15,ease:'power2.in'},4.55);
  camTo([3.6,6.2,3],[1.53,.7,-.75],5);
  tl.to(B.position,{x:s10.x,y:2,z:s10.z,duration:.3},5.2).to(B.position,{y:s10.y,duration:.15,ease:'power2.in'},5.5);
  tl.to([b.flaps[0],b.flaps[1]],{open:0,duration:.4},6.05);camTo([10,7.6,12],[0,.7,0],6);
  let last='',lastStop=-1;const state={t:0};
  b.onFrame(()=>{const t=state.t,s=Math.max(0,Math.min(6,Math.floor(t+.02)));
    const scr=t>=6?'ready':t>=5.1?'cold':t>=4.7?'alert':t>=3.35?'label':t>=3?'identity':'take';
    if(scr!==last){last=scr;b.setScreen(scr==='ready'?screenView('ready',['d','v','p','p','d']):scr==='take'?screenView('list',['c']):screenView(scr))}
    b.setRing(t<1||(t>=2.9&&t<3.1)?'pulse':'idle');
    P.visible=t>=3.38&&t<3.64;A.setLabel(t>=3.72);B.setLabel(t>=5.15);
    b.setSlot(1,t>=4.7?'amber':t>=4.2?'guide':'off');b.setSlot(17,t>=5.65?'ok':t>=5.1?'guide':'off');
    b.rackT.forEach((r,ri)=>r.forEach((tb,c)=>tb.userData.guide=t>=2.4&&t<3&&c===3&&ri<4));
    const show={coTop:t<.95||(t>1.4&&t<2),coRack:t>1.4&&t<2,coTray:t>1.4&&t<2,coShell:t>1.4&&t<2,coPrint:t>3.32&&t<3.66,coGuide:t>3.6&&t<3.98,coLow:t>4.72&&t<5,coCold:t>5.66&&t<6};
    const PT={coTop:V(.62,TOP+G.top.position.y,.62),coRack:V(-1.1,1.3+G.rack.position.y,-1.0),coTray:V(2.1,.7+G.tray.position.y,-.9),coShell:V(2.4,.8,1.3),coPrint:V(so.x+.28,TOP+.02,so.z),coGuide:V(.66,TOP+.12,1.12),coLow:V(s1.x+.12,1.3,s1.z),coCold:V(s10.x+.12,1.3,s10.z)};
    const w=$('pdGl').clientWidth;
    for(const k in LB){const el=LB[k];el.style.opacity=show[k]?1:0;if(!show[k])continue;const q=b.project(PT[k]);let x=q.x-5;const ow=el.offsetWidth,fl=x+ow>w-12;el.style.flexDirection=fl?'row-reverse':'row';if(fl)x=x-ow+10;el.style.transform=`translate(${Math.max(8,x).toFixed(1)}px,${q.y.toFixed(1)}px) translateY(-50%)`}
    if(s!==lastStop){lastStop=s;$$('#stops .stop').forEach((el,i)=>i===s?gsap.to(el,{autoAlpha:1,y:0,filter:'blur(0px)',duration:.45,delay:.12,ease:'power3.out',overwrite:true}):gsap.to(el,{autoAlpha:0,y:i<s?-20:20,filter:'blur(6px)',duration:.15,overwrite:true}));
      $$('#pdDots i').forEach((d,i)=>d.classList.toggle('on',i===s));gsap.to('#si',{autoAlpha:s===6?1:0,duration:.4})}});
  const labelText=()=>$$('#pdCos .co').forEach(el=>el.firstChild.textContent=L().co[el.dataset.k]);
  BB.on(()=>{last='';lastStop=-1;labelText()});labelText();
  pb.tl=tl;pb.state=state;return pb}

/* ---------- scènes au scroll ---------- */
function glSync(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}
function scenes(){if(!gsap||!ST)return;
  const mm=gsap.matchMedia();
  mm.add({big:'(min-width: 901px)',motion:'(prefers-reduced-motion: no-preference)'},ctx=>{const {big,motion}=ctx.conditions;const allItems=[];
    if(!motion)return;
    /* texte révélé mot à mot */
    revealST=ScrollTrigger.create({trigger:'#prH',start:'top 85%',end:'top 30%',scrub:true,onUpdate(self){const ws=$$('#prH .w'),n=ws.length;ws.forEach((w,i)=>w.style.setProperty('--p',Math.min(1,Math.max(0,self.progress*n*1.15-i))))}});
    revealST.vars.onUpdate(revealST);
    /* entrées : montée douce avec flou, une fois (jetons du skill cinematic-scroll-storytelling) */
    $$('main>section:not(.hero)').forEach(sec=>{const items=$$('.head>*,.lead.c,.problem .link,.stat,.s-tile,.tile,.v-more,.cta .wrap>*,.stops .stop,.of,.kfig>div,.bz-card,.basket,.co-grid>*,.ct-grid>*',sec).filter(el=>!el.closest('.product.live'));if(!items.length)return;
      gsap.set(items,{y:36,opacity:0,filter:'blur(6px)'});allItems.push(...items);
      ScrollTrigger.batch(items,{start:'top 90%',once:true,onEnter:els=>gsap.to(els,{y:0,opacity:1,filter:'blur(0px)',duration:1,stagger:.08,ease:'power3.out',overwrite:true,clearProps:'transform,opacity,filter'})})});
    ScrollTrigger.create({trigger:'#v2',start:'top 75%',once:true,onEnter:v2Play});
    if(!big)return;
    /* produit : épinglage créé tout de suite (ordre des ScrollTrigger), la 3D arrive ensuite */
    const prodSec=$('produit');let prodST=null;
    if(glSync()){prodSec.classList.add('live');
      prodST=ScrollTrigger.create({trigger:'#pdStage',start:'top top',end:'+=650%',pin:true,scrub:1,onUpdate(self){if(pb?.tl){pb.tl.progress(self.progress);pb.state.t=pb.tl.time()}}});
      product().then(b=>{if(!b){prodSec.classList.remove('live');$('pdFail').hidden=false;prodST?.kill();prodST=null;ScrollTrigger.refresh();return}b.size();b.start();b.tl.progress(prodST?.progress||0);b.state.t=b.tl.time()})}
    /* parcours : défilement horizontal, les jetons restent fixes */
    const flow=$('parcours');flow.classList.add('live');
    const track=$('flTrack'),dist=()=>track.scrollWidth-innerWidth*.5;
    gsap.to(track,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'#flPin',start:'top top',end:()=>'+='+dist(),pin:true,scrub:1,invalidateOnRefresh:true,onUpdate(){const tx=innerWidth*.34+10;$$('#flTrack .fl-st').forEach(st=>st.classList.toggle('on',st.getBoundingClientRect().left<=tx))}}});
    return()=>{gsap.set(allItems,{clearProps:'transform,opacity,filter'});flow.classList.remove('live');prodSec.classList.remove('live');prodST?.kill();pb?.stop();$$('#stops .stop').forEach(el=>el.removeAttribute('style'))}});
}

/* ---------- démarrage ---------- */
BB.on(()=>{renderLists();if(ST)requestAnimationFrame(()=>ST.refresh())});
BB.apply();
hero();scenes();
document.fonts?.ready.then(()=>{if(ST)ST.refresh();if(location.hash)document.querySelector(location.hash)?.scrollIntoView()});
