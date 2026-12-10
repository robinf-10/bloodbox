/* Maquette du logiciel d'établissement : deux profils (cadre logistique, infirmière), données fictives.
   Graphiques en SVG : une série par graphique (jamais deux axes), infobulle au survol, vue tableau. */
(function(){
const BB=window.BB,$=id=>document.getElementById(id),E=BB.esc,L=()=>BB.T[BB.lang];
const SVC={fr:['Cardiologie','Pneumologie','Urgences','Gériatrie','Médecine interne'],en:['Cardiology','Respiratory','Emergency','Geriatrics','Internal medicine']};
/* parc fictif de 15 boîtes : [id, service, état, batterie %, zone °C, soignant, synchro] */
const BOX=[['BB-01',0,'dock',100,4.0,'—','10:12'],['BB-02',0,'tour',81,4.1,'S. Roux','10:12'],['BB-03',2,'tour',18,4.2,'K. Diallo','10:11'],['BB-04',1,'dock',64,4.0,'—','10:12'],['BB-05',3,'lab',72,4.1,'—','10:09'],
 ['BB-06',4,'tour',77,4.0,'M. Petit','10:12'],['BB-07',0,'move',94,4.1,'L. Martin','10:12'],['BB-08',2,'tour',59,3.9,'A. Benali','10:12'],['BB-09',1,'dock',100,4.0,'—','10:12'],['BB-10',3,'maint',0,null,'—','09:40'],
 ['BB-11',1,'ready',88,4.1,'C. Laurent','10:12'],['BB-12',0,'dock',100,4.0,'L. Martin','10:12'],['BB-13',4,'tour',70,4.2,'P. Morel','10:12'],['BB-14',2,'dock',97,4.0,'—','10:12'],['BB-15',3,'tour',83,4.0,'N. Faure','10:12']];
const MT=[3920,4180,4410,4290,4560,4470,4020,3710,4380,4650,4812,4590],MR=[2.7,2.5,2.8,2.6,2.7,2.9,2.6,2.8,2.5,2.7,2.6,2.8];/* 2028, fictif */
const YT=[[2027,4910],[2028,52010],[2029,98600]],YR=[[2027,2.8],[2028,2.7],[2029,2.7]];
const ICON={tour:'↻',dock:'⚡',ready:'●',move:'→',lab:'✓',maint:'⚠'};
const S={role:'e',view:0,svc:-1,per:0,table:false};
const pc=()=>BB.lang==='fr'?'\u202f%':'%',fmt=v=>new Intl.NumberFormat(BB.lang==='fr'?'fr-FR':'en-GB').format(v),dec=v=>BB.fmt(v,1);
function chip(s){const l=L();return`<span class="sc ${s}"><i aria-hidden="true">${ICON[s]}</i>${E(l.st[s])}</span>`}
function bars(vals,labels,title,sub,unit,isLine){/* une série : barres (volume) ou ligne (taux) */
 const nice=v=>{const p=10**Math.floor(Math.log10(v)),m=v/p;return(m<=1?1:m<=2?2:m<=4?4:m<=5?5:10)*p};/* graduations rondes */
 const w=560,h=200,pl=44,pb=26,pt=10,max=nice(Math.max(...vals)*1.08),min=0,n=vals.length,bw=(w-pl-8)/n;
 const y=v=>pt+(h-pt-pb)*(1-(v-min)/(max-min)),ticks=[0,.5,1].map(k=>min+(max-min)*k);
 const grid=ticks.map(t=>`<line x1="${pl}" x2="${w-4}" y1="${y(t)}" y2="${y(t)}" class="gl"/><text x="${pl-8}" y="${y(t)+4}" class="ax" text-anchor="end">${isLine?dec(t):fmt(Math.round(t))}</text>`).join('');
 const xl=labels.map((t,i)=>`<text x="${pl+bw*i+bw/2}" y="${h-8}" class="ax" text-anchor="middle">${E(t)}</text>`).join('');
 let marks='';
 if(isLine){const pts=vals.map((v,i)=>`${pl+bw*i+bw/2},${y(v)}`).join(' ');marks=`<polyline points="${pts}" class="ln"/>`+vals.map((v,i)=>`<circle cx="${pl+bw*i+bw/2}" cy="${y(v)}" r="4.5" class="pt"/>`).join('')}
 else marks=vals.map((v,i)=>{const x=pl+bw*i+bw*.2,ww=bw*.6,yy=y(v),hh=y(0)-yy;return`<path class="br" d="M${x},${y(0)} V${yy+4} q0,-4 4,-4 h${ww-8} q4,0 4,4 V${y(0)} Z"/>`}).join('');
 const hits=vals.map((v,i)=>`<rect class="hit" x="${pl+bw*i}" y="${pt}" width="${bw}" height="${h-pt-pb}" data-tip="${E(labels[i])} · ${isLine?dec(v)+pc():fmt(v)+' '+unit}" tabindex="0"/>`).join('');
 return`<figure class="ch"><figcaption><b>${E(title)}</b><span>${E(sub)}</span></figcaption><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${E(title)}">${grid}${marks}${xl}${hits}</svg></figure>`}
function pane(){const l=L(),p=$('pane');let h='';
 if(S.role==='s'){/* vue soignante : seulement ses boîtes */
  const mine=BOX.filter(b=>b[5]==='L. Martin');
  h=`<h2>${E(l.myH)}</h2><p class="pp">${E(l.myP)}</p><div class="mine">${mine.map(b=>`<article class="mb"><div class="mbh"><b>${b[0]}</b>${chip(b[2])}</div><p class="small">${E(SVC[BB.lang][b[1]])} · ${E(l.thBatt)} ${b[3]}${pc()} · ${E(l.thZone)} ${b[4]==null?'—':dec(b[4])+' °C'}</p>
   ${b[2]==='move'?`<p class="mbt"><b>${E(l.myTour)}</b> · ${chip('move')}</p><p class="small">DURAND Marie (${E(l.fictP)}) · 5 ${E(l.myTubes.toLowerCase())}</p>`:`<p class="mbt"><b>${E(l.myNext)}</b></p><p class="small">BENALI Karim (${E(l.fictP)}) · 4 ${E(l.myTubes.toLowerCase())}</p><a class="btn sm" href="demo.html">${E(l.myOpen)}</a>`}</article>`).join('')}</div>
   <p class="small"><a class="link" href="demo.html">${E(l.myDemo)}</a></p>`}
 else if(S.view===0){/* vue d'ensemble */
  const c={boxes:BOX.filter(b=>b[2]!=='maint').length,tour:BOX.filter(b=>b[2]==='tour').length,dock:BOX.filter(b=>b[2]==='dock').length,alerts:l.alerts.length};
  h=`<h2>${E(l.navE[0])}</h2><div class="kp">${l.kpi.map(([t,k])=>`<div><b class="num">${c[k]}</b><span>${E(t)}</span></div>`).join('')}${l.kpiM.map(([t,v])=>`<div><b class="num">${E(v)}</b><span>${E(t)}</span></div>`).join('')}</div>
   <h3>${E(l.alertsH)}</h3><div class="al">${l.alerts.map(([k,t,d])=>`<div class="a ${k}"><i aria-hidden="true">${k==='w'?'!':'i'}</i><b>${E(t)}</b><span>${E(d)}</span></div>`).join('')}</div>`}
 else if(S.view===1){/* parc */
  const rows=BOX.filter(b=>S.svc<0||b[1]===S.svc);
  h=`<div class="ph"><h2>${E(l.navE[1])}</h2><select id="svcF" aria-label="${E(l.thSvc)}"><option value="-1">${E(l.filterAll)}</option>${SVC[BB.lang].map((s,i)=>`<option value="${i}" ${i===S.svc?'selected':''}>${E(s)}</option>`).join('')}</select></div>
   <div class="tw"><table class="num"><thead><tr><th>${E(l.thBox)}</th><th>${E(l.thSvc)}</th><th>${E(l.thState)}</th><th>${E(l.thBatt)}</th><th>${E(l.thZone)}</th><th>${E(l.thWho)}</th><th>${E(l.thSync)}</th></tr></thead><tbody>${rows.map(b=>`<tr><td><b>${b[0]}</b></td><td>${E(SVC[BB.lang][b[1]])}</td><td>${chip(b[2])}</td><td><span class="bt ${b[3]<20?'low':''}"><i style="width:${b[3]}%"></i></span>${b[3]}${pc()}</td><td>${b[4]==null?'—':dec(b[4])+' °C'}</td><td>${E(b[5])}</td><td>${b[6]}</td></tr>`).join('')}</tbody></table></div>`}
 else{/* statistiques */
  const m=S.per===0,lab=m?l.months:YT.map(r=>String(r[0])),t=m?MT:YT.map(r=>r[1]),r=m?MR:YR.map(x=>x[1]);
  h=`<div class="ph"><h2>${E(l.statsH)}</h2><div class="seg" role="radiogroup" aria-label="${E(l.statsH)}">${l.per.map((p2,i)=>`<button role="radio" aria-checked="${i===S.per}" tabindex="${i===S.per?0:-1}" data-per="${i}">${E(p2)}</button>`).join('')}</div><button class="link btnlink" id="tblT">${E(S.table?l.chartV:l.tableV)}</button></div>`+
   (S.table?`<div class="tw"><table class="num"><thead><tr><th>${E(l.thPer)}</th><th>${E(l.thTubes)}</th><th>${E(l.thRej)}</th></tr></thead><tbody>${lab.map((x,i)=>`<tr><td>${E(x)}</td><td>${fmt(t[i])}</td><td>${dec(r[i])}</td></tr>`).join('')}</tbody></table></div>`
    :`<div class="chs">${bars(t,lab,l.chT,m?l.chTn:l.chTy,BB.lang==='fr'?'tubes':'tubes',false)}${bars(r,lab,l.chR,m?l.chRn:l.chRy,'%',true)}</div>`)+`<p class="small">${E(l.statNote)}</p>`}
 p.innerHTML=h}
function side(){const l=L();$('siteName').textContent=l.site;
 $('role').innerHTML=`<option value="e" ${S.role==='e'?'selected':''}>${E(l.roleE)}</option><option value="s" ${S.role==='s'?'selected':''}>${E(l.roleS)}</option>`;
 const items=S.role==='e'?l.navE:l.navS;$('snav').innerHTML=items.map((t,i)=>`<button aria-current="${i===S.view||S.role==='s'?'page':'false'}" data-v="${i}">${E(t)}</button>`).join('')}
function arch(){const l=L();$('devp').innerHTML=l.dev.map(([w,d])=>`<li><b>${E(w)}</b><span>${E(d)}</span></li>`).join('');$('modes').innerHTML=l.modes.map(([h,d],i)=>`<article class="md ${i?'':'on'}"><b>${E(h)}</b><p>${E(d)}</p></article>`).join('');$('arch').innerHTML=l.arch.map(([h,d])=>`<li><b>${E(h)}</b><span>${E(d)}</span></li>`).join('');$('roles').innerHTML=l.roles.map(([a,b])=>`<div><dt>${E(a)}</dt><dd>${E(b)}</dd></div>`).join('')}
function all(){side();pane();arch()}
$('role').addEventListener('change',e=>{S.role=e.target.value;S.view=0;all()});
$('snav').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;S.view=+b.dataset.v;side();pane();$('pane').focus({preventScroll:true})});
$('pane').addEventListener('change',e=>{if(e.target.id==='svcF'){S.svc=+e.target.value;pane();$('svcF').focus()}});
$('pane').addEventListener('click',e=>{const p=e.target.closest('[data-per]');if(p){S.per=+p.dataset.per;pane();document.querySelector('.seg [aria-checked=true]').focus()}if(e.target.id==='tblT'){S.table=!S.table;pane();$('tblT').focus()}});
$('pane').addEventListener('keydown',e=>{const p=e.target.closest('[data-per]');if(!p||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();S.per=1-S.per;pane();document.querySelector('.seg [aria-checked=true]').focus()});
/* infobulle des graphiques (souris et clavier) */
const tip=$('tip'),app=$('app');
function showTip(el){const r=el.getBoundingClientRect(),a=app.getBoundingClientRect();tip.textContent=el.dataset.tip;tip.hidden=false;tip.style.left=(r.left-a.left+r.width/2)+'px';tip.style.top=(r.top-a.top-8)+'px';el.classList.add('on')}
function hideTip(el){tip.hidden=true;el&&el.classList.remove('on')}
app.addEventListener('mouseover',e=>{const h=e.target.closest('.hit');if(h)showTip(h)});app.addEventListener('mouseout',e=>{const h=e.target.closest('.hit');if(h)hideTip(h)});
app.addEventListener('focusin',e=>{const h=e.target.closest('.hit');if(h)showTip(h)});app.addEventListener('focusout',e=>{const h=e.target.closest('.hit');if(h)hideTip(h)});
BB.on(all);BB.apply();
})();
