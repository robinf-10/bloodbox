/* Explorateur de conception : la boîte en 3D, qu'on tourne (OrbitControls), qu'on ouvre d'un clic,
   qu'on passe en vue radio ou en vue éclatée, et dont chaque élément se détaille (niveaux du cahier des charges final).
   Sans WebGL : rendus fixes + liste complète des éléments. */
const BB=window.BB,gsap=window.gsap,$=id=>document.getElementById(id),E=BB.esc;
const L=()=>BB.T[BB.lang];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const d=s=>reduce.matches?0:s;

/* id, groupe, statut, intérieur (visible en radio ou éclaté), dans un compartiment (ouvrir), direction de caméra préférée */
const PARTS=[
 ['screen','fp1','demo',0,0,[.2,1.6,.9]],['nfc','fp1','demo',0,0,[.5,1.4,1]],['printer','fp1','validate',0,0,[-.4,1.3,1]],['guide','fp1','validate',0,0,[.2,.9,1]],
 ['flaps','fp1','demo',0,0,[1,.8,1]],['locks','fp1','paper',0,0,[-.5,.6,1]],['rack','fp1','demo',0,1,[-.8,1.1,.8]],['tray','fp1','demo',0,1,[.8,1.1,.8]],
 ['cells','fp1','paper',1,0,[.7,.7,1]],['led','fp1','paper',0,0,[.4,.3,1]],
 ['thermal','fp2','validate',0,1,[.6,1.2,.5]],['peltier','fp2','validate',1,0,[.7,.8,-.6]],['heatpipes','fp2','validate',1,0,[.5,.6,-1]],['radiator','fp2','validate',0,0,[-.3,.35,-1]],
 ['sensors','fp2','demo',0,1,[.5,.8,1]],['absorbent','fp2','validate',1,0,[.8,.8,.8]],
 ['shell','core','paper',0,0,[1,.6,1]],['deck','core','demo',0,0,[.3,1.2,1]],['battery','core','paper',1,0,[-.4,.8,1]],['electronics','core','paper',1,0,[.4,1,1]],
 ['handles','core','paper',0,0,[1,.35,.3]],['dock','core','paper',0,0,[.6,.35,1]]
].map(([id,g,s,inner,inside,dir],i)=>({id,g,s,inner:!!inner,inside:!!inside,dir,n:i+1}));
const BYID=Object.fromEntries(PARTS.map(p=>[p.id,p]));
const S={open:false,xray:false,ex:0,dock:false,sel:null};
let box=null,M=null,ctl=null,flat=false;
const stTag=s=>{const k={demo:'sDemo',paper:'sPaper',validate:'sVal',future:'sFut'}[s];return`<span class="st" data-s="${s}"><i></i>${E(L()[k])}</span>`};

/* ---------- panneau ---------- */
function renderPanel(){const l=L(),el=$('parts');
  if(!S.sel){
    el.innerHTML=`<p class="lead">${E(l.lead)}</p><p class="dims">${E(l.dims)}</p>`+
     l.groups.map(([g,name])=>`<h2>${E(name)}</h2><ol class="plist">${PARTS.filter(p=>p.g===g).map(p=>`<li><button data-p="${p.id}"><b class="num">${p.n}</b><span>${E(l.parts[p.id][0])}</span>${stTag(p.s)}</button></li>`).join('')}</ol>`).join('')+
     `<p class="small">${E(l.note)}</p>`;
  }else{const p=BYID[S.sel],[name,what,need,refs]=l.parts[p.id],i=PARTS.indexOf(p);
    el.innerHTML=`<button class="link back" data-nav="all">${E(l.all)}</button>
     <div class="det"><div class="dh"><b class="num">${p.n}</b><h2>${E(name)}</h2></div>${stTag(p.s)}
     <h3>${E(l.doLbl)}</h3><p>${E(what)}</p>
     <h3>${E(l.needLbl)}</h3><ul>${need.map(x=>`<li>${E(x)}</li>`).join('')}</ul>
     <p class="refs"><span>${E(l.refLbl)}</span>${refs.map(r=>`<i>${E(r)}</i>`).join('')}</p>
     ${p.inner&&!flat?`<p class="small">${E(l.innerNote)}</p>`:''}</div>
     <div class="pn"><button class="btn ghost sm" data-nav="${PARTS[(i+PARTS.length-1)%PARTS.length].id}">← ${E(l.prev)}</button><button class="btn ghost sm" data-nav="${PARTS[(i+1)%PARTS.length].id}">${E(l.next)} →</button></div>
     <p class="small">${E(l.note)}</p>`;
    if(gsap&&!reduce.matches)gsap.from(el.querySelectorAll('.det>*'),{y:12,opacity:0,duration:.4,stagger:.04,ease:'power3.out',clearProps:'all'})}
  el.scrollTop=0}
$('parts').addEventListener('click',e=>{const b=e.target.closest('[data-p],[data-nav]');if(!b)return;const k=b.dataset.p||b.dataset.nav;select(k==='all'?null:k,true)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&S.sel)select(null,true)});

/* ---------- commandes ---------- */
function renderTools(){const l=L();$('tOpen').textContent=S.open?l.tClose:l.tOpen;$('tOpen').setAttribute('aria-pressed',S.open);
  $('tXray').setAttribute('aria-pressed',S.xray);$('tExplode').setAttribute('aria-pressed',S.ex>0);$('tDock').setAttribute('aria-pressed',S.dock);
  $('stage').classList.toggle('xray',S.xray);$('stage').classList.toggle('ex',S.ex>0);$('hint').textContent=flat?'':matchMedia('(pointer: coarse)').matches?l.hintTouch:l.hint}
function setOpen(on){S.open=on;renderTools();if(!box)return;box.flaps.forEach(f=>gsap.to(f,{open:on?1:0,duration:d(1),ease:'power2.inOut'}))}
function setXray(on){S.xray=on;renderTools();if(box)box.setXray(on)}
function setExplode(on){S.ex=on?1:0;renderTools();if(!box)return Promise.resolve();const o={k:on?0:1};
  if(on&&S.dock)setDock(false);
  return new Promise(r=>gsap.to(o,{k:on?1:0,duration:d(1.1),ease:'power3.inOut',onUpdate(){box.explode(o.k)},onComplete:r}))}
function setDock(on){S.dock=on;renderTools();if(!box)return;if(on&&S.ex)setExplode(false);
  if(on){box.setDock(true);const y=box.body.position.y;gsap.fromTo(box.body.position,{y:y+1.2},{y,duration:d(.9),ease:'power3.out'})}else box.setDock(false)}
$('tOpen').onclick=()=>setOpen(!S.open);
$('tXray').onclick=()=>setXray(!S.xray);
$('tExplode').onclick=async()=>{await setExplode(!S.ex);if(S.sel)fly(BYID[S.sel])};
$('tDock').onclick=()=>setDock(!S.dock);
$('tReset').onclick=()=>{select(null);home()};

/* ---------- sélection d'un élément ---------- */
async function select(id,fromPanel){S.sel=id;renderPanel();marks();$('stage').classList.toggle('sel',!!id);
  if(fromPanel&&id&&!flat&&matchMedia('(max-width: 900px)').matches)$('stage').scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'start'});
  if(fromPanel)$('parts').focus({preventScroll:true});
  if(!box)return;box.highlight(id);if(!id)return;const p=BYID[id];
  if(p.id==='dock'&&!S.dock)setDock(true);
  if(p.inside&&!S.open&&!S.ex)setOpen(true);
  if(p.inner&&!S.xray&&!S.ex)setXray(true);
  if(p.id!=='dock'&&S.dock&&p.inner)setDock(false);
  fly(p)}
function fly(p){const T=M.THREE,b=box.partBox(p.id);if(b.isEmpty())return;
  const sz=b.getSize(new T.Vector3()).length(),a=anchors&&anchors[p.id];
  /* viser le repère de la pièce (une pièce répartie, comme les sondes, a un centre de boîte vide) */
  const c=a?a.par.localToWorld(a.local.clone()):b.getCenter(new T.Vector3());
  const dir=new T.Vector3(...p.dir).normalize(),dist=Math.min(18,Math.max(7,sz*2.2+5.5));
  const to=c.clone().addScaledVector(dir,dist*Math.max(1,far()*.85));
  gsap.to(ctl.target,{x:c.x,y:c.y,z:c.z,duration:d(1.2),ease:'power3.inOut'});
  gsap.to(box.cam.position,{x:to.x,y:to.y,z:to.z,duration:d(1.2),ease:'power3.inOut'})}
function home(){if(!box)return;gsap.to(ctl.target,{x:0,y:.8,z:0,duration:d(1),ease:'power3.inOut'});const k=far();gsap.to(box.cam.position,{x:8.4*k,y:6.2*k,z:10.2*k,duration:d(1),ease:'power3.inOut'})}
const far=()=>{const c=$('gl'),a=c.clientWidth/Math.max(1,c.clientHeight);return a<1?Math.min(1.9,1.05/a):a<1.3?1.2:1};

/* ---------- repères numérotés, projetés sur la 3D ---------- */
const MK={};let anchors=null;
function buildAnchors(){const T=M.THREE;anchors={};
  box.explode(0);box.root.updateMatrixWorld(true);
  const groups={};box.root.traverse(o=>{if(o.isMesh&&o.userData.part&&o.visible){(groups[o.userData.part]??=[]).push(o)}});
  for(const id in groups){const ms=groups[id],big=ms.reduce((a,o)=>{const v=new T.Box3().setFromObject(o).getSize(new T.Vector3()).length();return v>a.v?{o,v}:a},{o:ms[0],v:-1}).o;
    const par=big.parent,bx=new T.Box3();ms.filter(o=>o.parent===par).forEach(o=>bx.union(new T.Box3().setFromObject(o)));
    anchors[id]={par,local:par.worldToLocal(bx.getCenter(new T.Vector3()))}}
  /* pièces symétriques ou réparties : repère placé à la main (repère du groupe, boîte assemblée) */
  const ANCH={shell:['shell',-.9,.45,1.42],handles:['shell',-2.47,1.15,.3],locks:['shell',-1.9,1.18,1.42],sensors:['shell',-2.05,1.25,1.42],led:['shell',2.05,1.25,1.42],
   radiator:['shell',.6,.8,-1.42],cells:['shell',M.HX+.27,.2,.45],printer:['top',M.SLOTX,M.TOP,M.SLOTZ],deck:['top',-.55,M.TOP-.05,1.3],heatpipes:['thermo',M.HX-.3,.9,-1.33]};
  for(const id in ANCH){const[g,x,y,z]=ANCH[id];anchors[id]={par:box.G[g],local:new T.Vector3(x,y,z)}}
  const wrap=$('marks');PARTS.forEach(p=>{const b=document.createElement('button');b.className='mk';b.dataset.p=p.id;b.innerHTML=`<b class="num">${p.n}</b><span></span>`;wrap.appendChild(b);MK[p.id]=b});
  wrap.addEventListener('click',e=>{const b=e.target.closest('.mk');if(b)select(b.dataset.p)})}
function markText(){for(const id in MK){MK[id].lastChild.textContent=L().parts[id][0];MK[id].setAttribute('aria-label',`${BYID[id].n}. ${L().parts[id][0]}`)}}
const wv=()=>new M.THREE.Vector3();let tmpV=null;
/* repère masqué si une autre pièce le cache (testé toutes les 8 images) ; en vue radio, seulement les pièces intérieures et la pièce choisie */
let occ={},fr=0;function hiddenBehind(id,pt){const T=M.THREE,cam=box.cam.position,dir=pt.clone().sub(cam),d=dir.length();
  const rc=new T.Raycaster(cam.clone(),dir.normalize(),0,d-.12);const hit=rc.intersectObjects(box.root.children,true).find(h=>h.object.visible&&h.object.userData.part&&!h.object.isLineSegments);
  return !!hit&&hit.object.userData.part!==id}
function marks(){if(!anchors)return;tmpV??=wv();const w=$('gl').clientWidth,h=$('gl').clientHeight,check=(fr++%8)===0;
  for(const p of PARTS){const el=MK[p.id],a=anchors[p.id];
    const on=a&&(p.id==='dock'?S.dock:true)&&(!p.inner||S.xray||S.ex)&&(!p.inside||S.open||S.xray||S.ex)&&!(p.id==='deck'&&!S.ex&&S.sel!=='deck')&&(!S.xray||p.inner||S.sel===p.id);
    if(!on){el.hidden=true;continue}
    tmpV.copy(a.local);a.par.localToWorld(tmpV);const q=box.project(tmpV);
    if(check)occ[p.id]=!S.xray&&S.sel!==p.id&&hiddenBehind(p.id,tmpV);
    el.hidden=occ[p.id]||!(q.front&&q.x>8&&q.x<w-8&&q.y>8&&q.y<h-8);
    el.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;el.classList.toggle('on',S.sel===p.id)}}

/* ---------- 3D ---------- */
async function init(){
  try{M=await import('./box3d.js');if(!M.webglOK())throw new Error('webgl');
    const {OrbitControls}=await import('three/addons/controls/OrbitControls.js');
    box=M.createBox($('gl'),{lite:innerWidth<700,shadow:.3});
    box.setScreen({mode:'idle',clock:'10:00',ward:'',L:{start:BB.lang==='fr'?'Badgez pour commencer':'Scan badge to start'}});
    ctl=new OrbitControls(box.cam,$('gl'));ctl.enableDamping=!reduce.matches;ctl.dampingFactor=.08;ctl.minDistance=3.2;ctl.maxDistance=24;ctl.maxPolarAngle=Math.PI*.49;ctl.screenSpacePanning=true;
    const k=far();box.cam.position.set(8.4*k,6.2*k,10.2*k);ctl.target.set(0,.8,0);box.controls=ctl;
    buildAnchors();markText();box.onFrame(marks);box.start();
    /* un clic (pas un glissé) ouvre la boîte, puis choisit l'élément touché */
    let down=null;const cv=$('gl');
    cv.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
    cv.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;down=null;
      const part=box.pickPart(e.clientX,e.clientY);
      if(!part){if(S.sel)select(null);return}
      if(!S.open&&!S.ex&&!S.xray&&(part==='flaps'||part==='shell'||part==='locks'||part==='handles')){setOpen(true);return}
      select(part)});
    cv.addEventListener('pointermove',e=>{if(e.buttons)return;cv.style.cursor=box.pickPart(e.clientX,e.clientY)?'pointer':'grab'});
  }catch(e){console.warn(e);flat=true;$('gl').hidden=true;$('tools').hidden=true;$('poster').hidden=false;$('stage').classList.add('flat');$('hint').textContent='';renderPanel()}
}

BB.on(()=>{renderPanel();renderTools();if(anchors)markText()});
BB.apply();
init();
