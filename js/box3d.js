/* BloodBox · prototype 3D (vitrine, démo, explorateur de conception), d'après le cahier des charges fonctionnel final (BB-CDCF-BE 1.0).
   Échelle : 1 unité = 10 cm. Format 48 × 28 × 18 cm. Rack de 20 tubes vides, plateau de pesée de 20 emplacements
   dont 5 en zone thermique réglable (Peltier + caloducs vers la paroi arrière en aluminium, sans ventilateur).
   Chaque maillage porte userData.part : l'explorateur s'en sert pour isoler, éclater et passer en vue radio. */
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {drawScreen,CAP} from './screen.js';

export const W=4.8,D=2.8,H=1.5,FT=.2,Y0=H+.025,TOP=Y0+FT,HX=1.53,HW=1.42,HD=2.5,PADZ=.62,PADX=.4,SLOTX=-.3,SLOTZ=.5,GUIDEZ=1.12,SCRZ=-.55;
export const COLD=[15,16,17,18,19];/* zone thermique : rangée du fond du plateau de pesée */
export const TYPES=['cit','sst','hep','edta','flu'];
export const ROWZ=[1.0,.5,0,-.5,-1.0];
export const COLX=[-.45,-.15,.15,.45].map(v=>-HX+v);
export const SX=[-.54,-.27,0,.27,.54].map(v=>HX+v),SZ=[.95,.45,-.05,-.85];
const RACKY=.9,TUBEY=.55,TRAYY=.45;
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export {THREE};

export function webglOK(){try{const c=document.createElement('canvas');return !!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl')))}catch(e){return false}}

export function createBox(canvas,opt={}){
  const lite=!!opt.lite;
  const R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:!!opt.capture});
  R.setPixelRatio(Math.min(devicePixelRatio,lite?1.5:2));R.toneMapping=THREE.ACESFilmicToneMapping;R.outputColorSpace=THREE.SRGBColorSpace;
  R.shadowMap.enabled=!lite;R.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(),pm=new THREE.PMREMGenerator(R);const envT=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environment=envT;scene.environmentIntensity=.85;
  const cam=new THREE.PerspectiveCamera(30,1,.1,100);
  const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(4,9,6);key.castShadow=!lite;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-5,right:5,top:6,bottom:-5,near:1,far:30});key.shadow.bias=-.0005;key.shadow.normalBias=.02;scene.add(key);
  const rim=new THREE.DirectionalLight(0xdfe6ff,1.4);rim.position.set(-6,5,-7);scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff,0x202024,.25));
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:opt.shadow??.45}));ground.rotation.x=-Math.PI/2;ground.position.y=-.04;ground.receiveShadow=true;scene.add(ground);

  const M={shell:new THREE.MeshPhysicalMaterial({color:0xf3f4f6,roughness:.34,clearcoat:.4,clearcoatRoughness:.3}),
   inner:new THREE.MeshPhysicalMaterial({color:0xe1e3e7,roughness:.6}),
   red:new THREE.MeshStandardMaterial({color:0xda0209,roughness:.45}),
   dark:new THREE.MeshStandardMaterial({color:0x2a2c31,roughness:.75}),
   black:new THREE.MeshPhysicalMaterial({color:0x08090b,roughness:.06,clearcoat:1,clearcoatRoughness:.04}),
   metal:new THREE.MeshStandardMaterial({color:0xc4c7cd,metalness:1,roughness:.28}),
   alu:new THREE.MeshStandardMaterial({color:0xe4e6ea,metalness:.85,roughness:.38}),
   copper:new THREE.MeshStandardMaterial({color:0xc07a4a,metalness:1,roughness:.3}),
   rack:new THREE.MeshPhysicalMaterial({color:0xd3d6dc,roughness:.55,clearcoat:.2}),
   tray:new THREE.MeshStandardMaterial({color:0x33363c,roughness:.5}),
   insul:new THREE.MeshStandardMaterial({color:0xb9c7d8,roughness:.8}),
   pcb:new THREE.MeshStandardMaterial({color:0x14532d,roughness:.6}),
   batt:new THREE.MeshStandardMaterial({color:0x001b4b,roughness:.5}),
   pad:new THREE.MeshStandardMaterial({color:0xf7f7f2,roughness:.95}),
   gold:new THREE.MeshStandardMaterial({color:0xd4a64a,metalness:1,roughness:.3}),
   glass:new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.03,transparent:true,opacity:.22,clearcoat:1,depthWrite:false,side:THREE.DoubleSide}),
   blood:new THREE.MeshPhysicalMaterial({color:0x5a0713,roughness:.2,clearcoat:.9}),
   hit:new THREE.MeshBasicMaterial({visible:false})};
  const root=new THREE.Group();scene.add(root);
  const body=new THREE.Group();root.add(body);
  const G={shell:new THREE.Group(),top:new THREE.Group(),rack:new THREE.Group(),tray:new THREE.Group(),core:new THREE.Group(),thermo:new THREE.Group(),dock:new THREE.Group()};
  ['shell','top','rack','tray','core','thermo'].forEach(k=>body.add(G[k]));root.add(G.dock);
  let PART='shell';
  function add(g,m,x,y,z,p=G.shell,cast=true){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast&&!lite;o.receiveShadow=true;if(m!==M.hit)o.userData.part=PART;p.add(o);return o}
  function rshape(w,d,r,cx=0,cy=0,P=THREE.Shape){const[a,b,c,e]=Array.isArray(r)?r:[r,r,r,r],s=new P(),x0=cx-w/2,y0=cy-d/2,x1=cx+w/2,y1=cy+d/2;
   s.moveTo(x0+a,y0);s.lineTo(x1-b,y0);s.absarc(x1-b,y0+b,b,-Math.PI/2,0);s.lineTo(x1,y1-c);s.absarc(x1-c,y1-c,c,0,Math.PI/2);s.lineTo(x0+e,y1);s.absarc(x0+e,y1-e,e,Math.PI/2,Math.PI);s.lineTo(x0,y0+a);s.absarc(x0+a,y0+a,a,Math.PI,1.5*Math.PI);return s}
  function ext(shape,depth,bev){const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:!!bev,bevelThickness:bev||0,bevelSize:bev||0,bevelSegments:3,curveSegments:18});g.rotateX(-Math.PI/2);return g}
  function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
  const FNT='"Montserrat", system-ui, sans-serif';
  const tag=(txt,w,h,bg,fg)=>canvasTex(w,h,(x)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.font=`700 ${Math.round(h*.46)}px ${FNT}`;x.fillStyle=fg;x.textAlign='center';x.fillText(txt,w/2,h*.66)});

  /* coque isotherme double paroi : deux compartiments et une colonne centrale étanche */
  PART='shell';
  const bs=rshape(W,D,.24);bs.holes.push(rshape(HW,HD,.1,-HX,0,THREE.Path),rshape(HW,HD,.1,HX,0,THREE.Path));
  add(ext(bs,H-.04,.02),M.shell,0,.02,0);
  add(new RoundedBoxGeometry(W-.1,.06,D-.1,2,.025),M.inner,0,.03,0);
  const gs=rshape(W-.02,D-.02,.23);gs.holes.push(rshape(HW+.04,HD+.04,.11,-HX,0,THREE.Path),rshape(HW+.04,HD+.04,.11,HX,0,THREE.Path));
  add(ext(gs,.025),M.red,0,H,0,G.shell,false);/* joint continu */
  [[-2.1,-1.1],[2.1,-1.1],[-2.1,1.1],[2.1,1.1]].forEach(([x,z])=>add(new THREE.CylinderGeometry(.09,.09,.04,24),M.dark,x,-.02,z));
  /* face avant : le symbole de la charte, le numéro de boîte */
  const logoT=new THREE.TextureLoader().load((opt.assets||'assets/')+'box-mark.png');logoT.colorSpace=THREE.SRGBColorSpace;logoT.anisotropy=8;
  add(new THREE.PlaneGeometry(.56,.56),new THREE.MeshStandardMaterial({map:logoT,transparent:true,roughness:.5}),0,.78,D/2+.024,G.shell,false);
  const num=canvasTex(256,64,(x)=>{x.font=`600 40px ${FNT}`;x.fillStyle='#8a8d94';x.fillText('BB-07',10,46)});
  add(new THREE.PlaneGeometry(.4,.1),new THREE.MeshStandardMaterial({map:num,transparent:true,roughness:.5}),1.45,.82,D/2+.024,G.shell,false);
  /* voyant d'état en façade + buzzer */
  PART='led';
  const fledM=new THREE.MeshStandardMaterial({color:0x111111,emissive:0x30d158,emissiveIntensity:1.6});
  add(new RoundedBoxGeometry(.22,.035,.01,2,.012),fledM,2.05,1.25,D/2+.022,G.shell,false);
  [0,1,2].forEach(i=>add(new THREE.CylinderGeometry(.012,.012,.01,12),M.dark,1.95+i*.05,1.13,D/2+.02,G.shell,false).rotation.x=Math.PI/2);
  /* ouverture de secours à clé */
  PART='locks';
  const key1=add(new THREE.CylinderGeometry(.05,.05,.03,32),M.metal,-1.9,1.18,D/2+.02,G.shell,false);key1.rotation.x=Math.PI/2;
  add(new THREE.BoxGeometry(.012,.05,.012),M.dark,-1.9,1.18,D/2+.036,G.shell,false);
  /* poignées latérales */
  PART='handles';
  [-1,1].forEach(s=>{add(new RoundedBoxGeometry(.02,.34,1.25,2,.01),M.inner,s*(W/2+.004),1.1,0,G.shell,false);add(new RoundedBoxGeometry(.07,.07,1.0,3,.03),M.dark,s*(W/2+.07),1.15,0);[-.48,.48].forEach(z=>add(new RoundedBoxGeometry(.08,.07,.07,2,.02),M.dark,s*(W/2+.035),1.15,z))});
  /* paroi arrière en aluminium lisse, affleurante et en retrait des bords : radiateur intégré, sans ailette ni ouverture */
  PART='radiator';
  add(new RoundedBoxGeometry(W-.7,H-.42,.03,3,.012),M.alu,0,H/2+.06,-D/2-.006,G.shell);
  /* sonde extérieure */
  PART='sensors';
  add(new THREE.CylinderGeometry(.02,.02,.02,16),M.dark,-2.05,1.25,D/2+.02,G.shell,false).rotation.x=Math.PI/2;
  /* sonde du compartiment des tubes remplis */
  add(new RoundedBoxGeometry(.1,.07,.035,2,.01),M.dark,HX+.5,1.15,HD/2-.01,G.shell);

  /* plateau central fixe : écran 7 pouces + lecteur de badge + imprimante + guide en V */
  PART='deck';
  add(new RoundedBoxGeometry(1.52,FT,D+.04,4,.05),M.shell,0,Y0+FT/2,0,G.top);
  PART='screen';
  add(new RoundedBoxGeometry(1.22,.02,1.44,2,.008),M.black,0,TOP+.004,SCRZ,G.top);
  const SC=document.createElement('canvas');SC.width=720;SC.height=868;const X=SC.getContext('2d');
  const stex=new THREE.CanvasTexture(SC);stex.colorSpace=THREE.SRGBColorSpace;stex.anisotropy=R.capabilities.getMaxAnisotropy();
  const sg=new THREE.PlaneGeometry(1.1,1.326);sg.rotateX(-Math.PI/2);
  const scrMesh=add(sg,new THREE.MeshStandardMaterial({map:stex,emissive:0xffffff,emissiveMap:stex,emissiveIntensity:.85,roughness:.12,metalness:0}),0,TOP+.0145,SCRZ,G.top,false);
  PART='nfc';
  add(new THREE.CylinderGeometry(.2,.2,.012,64),M.black,PADX,TOP+.004,PADZ,G.top);
  const nfc=canvasTex(256,256,(x)=>{x.strokeStyle='#d7dae0';x.lineWidth=10;x.lineCap='round';for(let i=0;i<3;i++){x.beginPath();x.arc(96,128,34+i*30,-.85,.85);x.stroke()}x.fillStyle='#d7dae0';x.beginPath();x.arc(96,128,12,0,7);x.fill()});
  const ng=new THREE.CircleGeometry(.13,48);ng.rotateX(-Math.PI/2);add(ng,new THREE.MeshStandardMaterial({map:nfc,transparent:true,roughness:.3}),PADX,TOP+.0105,PADZ,G.top,false);
  const ringM=new THREE.MeshStandardMaterial({color:0x111111,emissive:0xffffff,emissiveIntensity:.5});
  const ring=add(new THREE.TorusGeometry(.212,.01,12,96),ringM,PADX,TOP+.009,PADZ,G.top,false);ring.rotation.x=Math.PI/2;
  const padHit=add(new THREE.CylinderGeometry(.27,.27,.08,24),M.hit,PADX,TOP+.03,PADZ,G.top,false);padHit.userData.pick={kind:'pad'};
  /* imprimante thermique : fente à l'avant du plateau, trappe du rouleau */
  PART='printer';
  add(new RoundedBoxGeometry(.5,.03,.07,2,.012),M.black,SLOTX,TOP+.003,SLOTZ,G.top,false);
  add(new RoundedBoxGeometry(.44,.012,.02,1,.004),new THREE.MeshStandardMaterial({color:0x000000,roughness:.9}),SLOTX,TOP+.018,SLOTZ+.005,G.top,false);
  add(new RoundedBoxGeometry(.5,.006,.3,2,.003),M.inner,SLOTX,TOP+.003,SLOTZ+.24,G.top,false);/* trappe */
  /* guide de pose en V, le long du bord avant */
  PART='guide';
  const vM=new THREE.MeshPhysicalMaterial({color:0xd5d9df,roughness:.45,clearcoat:.3});
  [-1,1].forEach(k=>{const v=add(new RoundedBoxGeometry(1.26,.02,.13,2,.008),vM,0,TOP+.035,GUIDEZ+k*.05,G.top);v.rotation.x=k*.62});
  [-1,1].forEach(k=>add(new RoundedBoxGeometry(.02,.1,.2,2,.008),vM,k*.64,TOP+.04,GUIDEZ,G.top));
  const guideHit=add(new THREE.BoxGeometry(1.3,.2,.3),M.hit,0,TOP+.08,GUIDEZ,G.top,false);guideHit.userData.pick={kind:'guide'};
  /* étiquette imprimée (fictive) */
  const labelPrint=canvasTex(512,192,(x,w,h)=>{x.fillStyle='#fbfbf8';x.fillRect(0,0,w,h);x.fillStyle='#16181c';x.font=`700 30px ${FNT}`;x.fillText('DURAND Marie · FICTIF',18,40);x.font=`500 22px ${FNT}`;x.fillText('12/03/1952 · IPP 12048213',18,72);x.fillText('T-0207-02 · 09/12 10:05',18,100);let px=18,k=7;while(px<490){k=(k*73+19)%97;const bw=2+k%5;if(k%3)x.fillRect(px,118,bw,62);px+=bw+2+(k%4)}});
  const lpG=new THREE.PlaneGeometry(.42,.16);lpG.rotateX(-Math.PI/2);
  const printed=add(lpG,new THREE.MeshStandardMaterial({map:labelPrint,roughness:.8,side:THREE.DoubleSide}),SLOTX,TOP+.02,SLOTZ,G.top,false);printed.visible=false;printed.userData.part='printer';

  /* volets isolés : charnières extérieures, ouverture ~110° ; serrure électronique + capteur d'ouverture par volet */
  const WF=W/2+.02-.775,flaps=[];
  [-1,1].forEach(s=>{PART='flaps';const piv=new THREE.Group();piv.position.set(s*(W/2+.02),Y0,0);G.top.add(piv);
   const sh=rshape(WF-.03,D+.01,s<0?[.25,.04,.04,.25]:[.04,.25,.25,.04]);add(ext(sh,FT-.04,.02),M.shell,-s*WF/2,.02,0,piv);
   add(new RoundedBoxGeometry(WF-.2,.02,D-.25,2,.008),M.insul,-s*WF/2,.005,0,piv,false);/* isolant sous le volet */
   [-.8,.8].forEach(z=>{const h=add(new THREE.CylinderGeometry(.03,.03,.46,20),M.metal,s*.008,.02,z,piv);h.rotation.x=Math.PI/2});
   PART='locks';add(new RoundedBoxGeometry(.06,.08,.22,2,.01),M.dark,s*.79,Y0+.06,0,G.top);
   flaps.push({piv,s,open:0})});

  /* colonne centrale étanche : batterie remplaçable, électronique, module d'impression */
  PART='battery';
  add(new RoundedBoxGeometry(.95,.3,1.0,3,.03),M.batt,0,.3,-.55,G.core);
  add(new THREE.PlaneGeometry(.5,.1),new THREE.MeshStandardMaterial({map:tag('Li-ion · 150 Wh',256,52,'#001b4b','#ffffff'),roughness:.6}),0,.3,-.04,G.core,false);
  PART='electronics';
  add(new RoundedBoxGeometry(1.2,.03,1.3,1,.01),M.pcb,0,.82,-.3,G.core);
  [[-.3,-.6,.3],[.25,-.5,.22],[-.1,-.05,.16],[.35,.05,.12]].forEach(([x,z,s])=>add(new RoundedBoxGeometry(s,.04,s,1,.01),M.black,x,.855,z,G.core));
  add(new RoundedBoxGeometry(.06,.02,.06,1,.005),M.gold,.45,.85,-.8,G.core);/* accéléromètre */
  PART='printer';
  add(new RoundedBoxGeometry(.62,.32,.42,3,.03),M.dark,SLOTX,1.25,SLOTZ+.12,G.core);
  const roll=add(new THREE.CylinderGeometry(.13,.13,.48,32),M.pad,SLOTX,1.25,SLOTZ+.4,G.core);roll.rotation.z=Math.PI/2;

  /* tubes */
  function tubeGeo(r,len){const p=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI/2;p.push(new THREE.Vector2(Math.sin(a)*r,r-Math.cos(a)*r))}p.push(new THREE.Vector2(r,len));return new THREE.LatheGeometry(p,36)}
  const GL=tubeGeo(.066,.68);
  const CAPH=Object.fromEntries(Object.entries(CAP).map(([k,v])=>[k,new THREE.Color(v)]));
  const labelPlain=canvasTex(256,128,(x,w,h)=>{x.fillStyle='#f6f6f3';x.fillRect(0,0,w,h);x.fillStyle='#c9ccd2';for(let i=0;i<5;i++)x.fillRect(24,26+i*16,120-i*14,6)});
  const labelBar=canvasTex(512,256,(x,w,h)=>{x.fillStyle='#fbfbf8';x.fillRect(0,0,w,h);x.fillStyle='#16181c';x.font=`700 30px ${FNT}`;x.fillText('DURAND MARIE',24,46);x.font=`500 24px ${FNT}`;x.fillText('FICTIF · 12048213',24,80);let px=24,k=7;while(px<470){k=(k*73+19)%97;const bw=2+k%5;if(k%3)x.fillRect(px,100,bw,110);px+=bw+2+(k%4)}});
  const LP=new THREE.MeshStandardMaterial({map:labelPlain,roughness:.85}),LB=new THREE.MeshStandardMaterial({map:labelBar,roughness:.85});
  const LG=new THREE.CylinderGeometry(.068,.068,.42,36,1,true,1.73,4.4);
  function makeTube(type,fill=0,lab=false){const g=new THREE.Group();
   add(GL,M.glass,0,0,0,g,false);
   const bl=add(tubeGeo(.058,.55),M.blood,0,.004,0,g,false);bl.scale.y=Math.max(.001,(.05+.5*fill)/.55);bl.visible=fill>0;
   const lm=add(LG,lab?LB:LP,0,.33,0,g,false);
   const cm=new THREE.MeshPhysicalMaterial({color:CAPH[type],roughness:.42,clearcoat:.3,emissive:CAPH[type],emissiveIntensity:0});
   add(new THREE.CylinderGeometry(.086,.086,.16,40),cm,0,.73,0,g);add(new THREE.CylinderGeometry(.074,.086,.035,40),cm,0,.825,0,g);
   g.userData={type,cap:cm,blood:bl,label:lm,guide:false};
   g.setFill=f=>{bl.visible=f>0;bl.scale.y=Math.max(.001,(.05+.5*f)/.55)};
   g.setLabel=on=>{lm.material=on?LB:LP};
   return g}

  /* rack amovible des tubes vides : 20 tubes 13 × 75 mm, 5 rangées par couleur dans l'ordre de prélèvement, une LED par emplacement */
  PART='rack';
  add(new RoundedBoxGeometry(1.3,.6,2.38,3,.04),M.rack,-HX,RACKY-.3,0,G.rack);
  const holeG=new THREE.RingGeometry(.07,.096,36);holeG.rotateX(-Math.PI/2);
  const rackT=[];
  TYPES.forEach((t,r)=>{rackT[r]=[];COLX.forEach((x,c)=>{add(holeG,M.dark,x,RACKY+.002,ROWZ[r],G.rack,false);const tb=makeTube(t,0,false);tb.position.set(x,TUBEY,ROWZ[r]);tb.userData.home=V(x,TUBEY,ROWZ[r]);G.rack.add(tb);
   const hit=add(new THREE.CylinderGeometry(.12,.12,.7,12),M.hit,x,TUBEY+.45,ROWZ[r],G.rack,false);hit.userData.pick={kind:'rack',r,c};rackT[r][c]=tb})});

  /* sous le plateau : 20 cellules de pesée (4 circuits de 5) et bac absorbant non pesé */
  PART='cells';
  SZ.forEach(z=>SX.forEach(x=>add(new RoundedBoxGeometry(.18,.06,.07,1,.01),M.alu,x,.2,z,G.shell)));
  SZ.forEach(z=>add(new RoundedBoxGeometry(1.25,.015,.04,1,.005),M.copper,HX,.16,z-.12,G.shell,false));
  PART='absorbent';
  add(new RoundedBoxGeometry(1.34,.03,1.5,2,.01),M.pad,HX,.1,.45,G.shell,false);
  /* plateau de pesée amovible : 20 manchons, une LED par emplacement */
  PART='tray';
  add(new RoundedBoxGeometry(1.34,.08,2.38,3,.03),M.tray,HX,TRAYY-.04,0,G.tray);
  /* zone thermique : logement isolé des 5 emplacements du fond, régulé de 0 à 37 °C */
  PART='thermal';
  add(new RoundedBoxGeometry(1.36,.6,.08,2,.02),M.insul,HX,TRAYY+.3,-.45,G.tray);
  add(new RoundedBoxGeometry(1.36,.6,.06,2,.02),M.insul,HX,TRAYY+.3,-1.2,G.tray);
  [-1,1].forEach(s=>add(new RoundedBoxGeometry(.06,.6,.8,2,.02),M.insul,HX+s*.68,TRAYY+.3,-.83,G.tray));
  add(new THREE.PlaneGeometry(.66,.11),new THREE.MeshStandardMaterial({map:tag('ZONE THERMIQUE',384,64,'#e6ebf1','#2c4766'),roughness:.6}),HX,TRAYY+.5,-1.165,G.tray,false);
  const sensorM=new THREE.MeshStandardMaterial({color:0x111111,emissive:0x30d158,emissiveIntensity:1.2});
  PART='sensors';
  add(new RoundedBoxGeometry(.12,.08,.04,2,.01),M.dark,HX+.48,TRAYY+.5,-1.15,G.tray);add(new THREE.SphereGeometry(.012,12,8),sensorM,HX+.51,TRAYY+.5,-1.125,G.tray,false);
  const slots=[];
  PART='tray';
  const sleeveG=new THREE.CylinderGeometry(.1,.1,.26,36,1,true),ledG=new THREE.TorusGeometry(.104,.01,10,64);
  SZ.forEach((z,r)=>SX.forEach(x=>{add(sleeveG,M.dark,x,TRAYY+.13,z,G.tray);const lm=new THREE.MeshStandardMaterial({color:0x111111,emissive:0xffffff,emissiveIntensity:.25});const l=add(ledG,lm,x,TRAYY+.265,z,G.tray,false);l.rotation.x=Math.PI/2;
   const j=slots.length;const hit=add(new THREE.CylinderGeometry(.16,.16,.8,12),M.hit,x,TRAYY+.4,z,G.tray,false);hit.userData.pick={kind:'slot',j};slots.push({x,z,lm,mode:'off',thermo:r===3})}));

  /* régulation : 2 modules Peltier pour la zone thermique (redondance), 1 pour le compartiment ; caloducs vers la paroi arrière */
  PART='peltier';
  [[HX-.3,-.83],[HX+.3,-.83],[HX,.45]].forEach(([x,z])=>{add(new RoundedBoxGeometry(.3,.04,.3,1,.008),new THREE.MeshStandardMaterial({color:0xf2f2f2,roughness:.7}),x,.28,z,G.thermo);add(new RoundedBoxGeometry(.32,.02,.32,1,.005),M.alu,x,.25,z,G.thermo,false)});
  PART='heatpipes';
  const pipe=(pts)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',.05);add(new THREE.TubeGeometry(c,40,.025,10),M.copper,0,0,0,G.thermo,false)};
  [-.3,.3].forEach(dx=>pipe([[HX+dx,.25,-.83],[HX+dx,.22,-1.15],[HX+dx*.8,.4,-1.3],[HX+dx*1.3,1.1,-1.33]]));
  pipe([[HX,.25,.45],[HX+.1,.22,-.3],[HX+.55,.22,-1.1],[HX+.5,.5,-1.32],[HX+.6,1.1,-1.33]]);
  [-.9,-.3,.3,.9].forEach(x=>add(new THREE.BoxGeometry(.03,.9,.012),M.copper,x,.75,-1.33,G.thermo,false));
  add(new RoundedBoxGeometry(3.6,1.0,.015,1,.005),new THREE.MeshStandardMaterial({color:0xd59a6e,metalness:.8,roughness:.4,transparent:true,opacity:.5}),0,.78,-1.355,G.thermo,false);/* chambre à vapeur */

  /* socle de recharge (pièces communes avec la station multi-boîtes) : contacts étanches, voyant */
  PART='dock';
  const DH=.2;
  add(new RoundedBoxGeometry(W+.3,DH,D+.3,4,.08),new THREE.MeshPhysicalMaterial({color:0xe9ebef,roughness:.4,clearcoat:.3}),0,DH/2-.04,0,G.dock);
  add(new RoundedBoxGeometry(W-.1,.03,D-.1,2,.01),M.inner,0,DH-.035,0,G.dock,false);
  [-1.2,1.2].forEach(x=>add(new RoundedBoxGeometry(.3,.012,.12,1,.004),M.gold,x,DH-.015,-.6,G.dock,false));
  const dockLed=new THREE.MeshStandardMaterial({color:0x111111,emissive:0x30d158,emissiveIntensity:1.4});
  add(new RoundedBoxGeometry(.5,.025,.01,1,.01),dockLed,0,DH/2-.03,D/2+.152,G.dock,false);
  G.dock.visible=false;

  /* états lumineux, animés dans la boucle */
  const COL={ok:new THREE.Color(0x30d158),am:new THREE.Color(0xff9f0a),wh:new THREE.Color(0xffffff),bl:new THREE.Color(0x5aa9ff)};
  let ringMode='idle';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function lights(time){const pulse=reduce.matches?.7:.5+.5*Math.sin(time/260);
   slots.forEach(s=>{const m=s.mode,e=s.lm;
    if(m==='ok'){e.emissive.copy(COL.ok);e.emissiveIntensity=1.6}
    else if(m==='amber'){e.emissive.copy(COL.am);e.emissiveIntensity=.8+1.4*pulse}
    else if(m==='guide'){e.emissive.copy(COL.wh);e.emissiveIntensity=.5+1.6*pulse}
    else if(s.thermo){e.emissive.copy(COL.bl);e.emissiveIntensity=.35}
    else{e.emissive.copy(COL.wh);e.emissiveIntensity=.22}});
   rackT.forEach(r=>r.forEach(t=>{t.userData.cap.emissiveIntensity=t.userData.guide?.25+.45*pulse:0}));
   if(ringMode==='ok'){ringM.emissive.copy(COL.ok);ringM.emissiveIntensity=1.8}
   else if(ringMode==='pulse'){ringM.emissive.copy(COL.wh);ringM.emissiveIntensity=.6+1.4*pulse}
   else{ringM.emissive.copy(COL.wh);ringM.emissiveIntensity=.45}}

  /* vue radio : chaque maillage garde son matériau ; on lui substitue un verre bleuté et ses arêtes */
  const XR={on:false,sel:null,
   ghost:new THREE.MeshBasicMaterial({color:0x6fa8ff,transparent:true,opacity:.07,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false}),
   solid:new THREE.MeshBasicMaterial({color:0xff3b44,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}),
   line:new THREE.LineBasicMaterial({color:0x9cc8ff,transparent:true,opacity:.5,depthWrite:false,toneMapped:false}),
   lineSel:new THREE.LineBasicMaterial({color:0xff5a62,transparent:true,opacity:.95,depthTest:false,depthWrite:false,toneMapped:false})};
  function meshes(){const a=[];root.traverse(o=>{if(o.isMesh&&o.userData.part&&o.material!==M.hit)a.push(o)});return a}
  function edges(o){if(!o.userData.edges){const e=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,30),XR.line);e.raycast=()=>{};e.visible=false;o.add(e);o.userData.edges=e}return o.userData.edges}
  function applyXray(){const bg=XR.on;scene.environment=bg?null:envT;ground.visible=!bg;
   meshes().forEach(o=>{if(!o.userData.mat0){o.userData.mat0=o.material;o.userData.cast0=o.castShadow}const sel=XR.sel&&o.userData.part===XR.sel;
    o.material=bg?(sel?XR.solid:XR.ghost):o.userData.mat0;o.castShadow=!bg&&o.userData.cast0;
    const show=bg||sel;if(show||o.userData.edges){const e=edges(o);e.visible=show;e.material=sel?XR.lineSel:XR.line;e.renderOrder=sel?10:1}})}

  /* caméra, taille, boucle */
  const view={pos:V(7.2,5.6,9),tgt:V(0,.75,0)},cp=new THREE.Vector3();
  let offset=opt.offset||(()=>[0,0]);
  function size(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;R.setSize(w,h,false);cam.aspect=w/h;const[ox,oy]=offset(w,h);cam.setViewOffset(w,h,ox,oy,w,h);cam.updateProjectionMatrix()}
  const ro=new ResizeObserver(size);ro.observe(canvas);size();
  const frameFns=[];let vis=true,running=false,raf=0;
  new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis&&running&&!raf)raf=requestAnimationFrame(loop)},{rootMargin:'120px'}).observe(canvas);
  function render(time=performance.now()){
   lights(time);
   if(api.controls)api.controls.update();
   else{const f=cam.aspect<1?Math.min(2.1,.95/cam.aspect):cam.aspect<1.25?1.18:1;
    cp.copy(view.pos).sub(view.tgt).multiplyScalar(f*(view.zoom||1)).add(view.tgt);cam.position.copy(cp);cam.lookAt(view.tgt)}
   flaps.forEach(fl=>fl.piv.rotation.z=-fl.s*fl.open*1.95);
   R.render(scene,cam);frameFns.forEach(fn=>fn(time))}
  function loop(t){raf=0;if(!running||!vis)return;render(t);raf=requestAnimationFrame(loop)}

  /* vue éclatée : 0 = assemblée, 1 = éclatée */
  const EX={top:[0,2.6,0],rack:[-.5,1.5,0],tray:[.5,1.5,0],core:[0,1.35,0],thermo:[0,.55,-.9]};
  function explode(k){for(const g in EX){const[x,y,z]=EX[g];G[g].position.set(x*k,y*k,z*k)}}

  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),tmp=new THREE.Vector3(),bb=new THREE.Box3();
  function cast(cx,cy){const r=canvas.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);return ray.intersectObjects(root.children,true)}
  const api={THREE,R,scene,cam,root,body,G,M,view,flaps,rackT,slots,makeTube,controls:null,
   setScreen(v){drawScreen(X,v);stex.needsUpdate=true},
   screenCanvas:SC,screenMesh:scrMesh,
   setRing(m){ringMode=m},
   setSlot(j,m){if(slots[j])slots[j].mode=m},
   clearSlots(){slots.forEach(s=>s.mode='off')},
   setOffset(fn){offset=fn;size()},
   setDock(on){G.dock.visible=on;body.position.y=on?.16:0},
   setXray(on){XR.on=on;applyXray()},
   highlight(part){XR.sel=part;applyXray()},
   explode,
   partBox(part,target=new THREE.Box3()){target.makeEmpty();root.updateMatrixWorld(true);meshes().forEach(o=>{if(o.userData.part===part&&o.visible&&o.parent.visible!==false){bb.setFromObject(o);target.union(bb)}});return target},
   size,render,
   start(){if(!running){running=true;if(!raf)raf=requestAnimationFrame(loop)}},
   stop(){running=false},
   onFrame(fn){frameFns.push(fn)},
   project(p){tmp.copy(p).project(cam);return{x:(tmp.x+1)/2*canvas.clientWidth,y:(1-tmp.y)/2*canvas.clientHeight,front:tmp.z<1}},
   pick(cx,cy){const hits=cast(cx,cy).filter(h=>h.object.userData.pick);return hits.length?hits[0].object.userData.pick:null},
   pickPart(cx,cy){const h=cast(cx,cy).find(h=>h.object.userData.part&&h.object.visible);return h?h.object.userData.part:null},
   slotPos(j,y=TRAYY){return V(slots[j].x,y,slots[j].z)},
   rackPos(r,c){return rackT[r][c].userData.home.clone()},
   printed,guidePos:V(-.42,TOP+.085,GUIDEZ),slotOut:V(SLOTX,TOP+.02,SLOTZ),coldSensor:sensorM
  };
  api.setScreen({mode:'idle',clock:'10:00',L:{start:''}});
  return api;
}
