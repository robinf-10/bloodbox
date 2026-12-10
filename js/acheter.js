/* Configurateur BloodBox (façon page d'achat d'apple.com). Prix : hypothèses du business plan 2027–2029.
   Contrôle : 15 boîtes en achat donnent 99 600 € la 1re année et 124 800 € sur 36 mois, 15 en location 125 400 € (chiffres du BP). */
(function(){
const BB=window.BB,$=id=>document.getElementById(id),E=BB.esc,L=()=>BB.T[BB.lang];
const PRESET={chu:['achat',30],ch:['achat',15],cli:['achat',10],proxi:['location',3],labo:['achat',5]};
const S={type:'ch',form:'achat',n:15,rech:'socle',pilot:false,host:'ndl'};
const unit=n=>n>=30?4500:n>=10?5000:5500,SUB=60,LOC=200,LIC=150,INT=12000,DRAWS=12,HDS=90,ONPREM=3000;/* hébergement : hypothèses à valider */
function price(s){const box=s.form==='achat'?unit(s.n):0,host=s.host==='ndl'?HDS:0,init=(s.form==='achat'?box*s.n+INT:INT)+(s.host==='site'?ONPREM:0),month=(s.form==='achat'?SUB:LOC)*s.n+LIC+host,
  pilot=s.pilot?month*6*.5:0,y1=init+12*month-pilot,t36=init+36*month-pilot;return{box,init,month,pilot,y1,t36,perBox:t36/36/s.n,perDraw:t36/(s.n*DRAWS*365*3)}}
const ok=(a,b)=>Math.abs(a-b)<.5;
/* sans hébergement (host:'none'), les montants doivent retrouver le business plan */
console.assert(ok(price({form:'achat',n:15,pilot:false,host:'none'}).y1,99600)&&ok(price({form:'achat',n:15,pilot:false,host:'none'}).t36,124800)&&ok(price({form:'location',n:15,pilot:false,host:'none'}).t36,125400),'BloodBox : prix différents du business plan');
const eur=(v,d=0)=>new Intl.NumberFormat(BB.lang==='fr'?'fr-FR':'en-GB',{style:'currency',currency:'EUR',maximumFractionDigits:d,minimumFractionDigits:d}).format(v);
function opt(id,items,cur,key){$(id).innerHTML=items.map(([v,h,p,x])=>`<button class="op" role="radio" aria-checked="${v===cur}" tabindex="${v===cur?0:-1}" data-k="${key}" data-v="${v}"><b>${E(h)}</b>${p?`<span>${E(p)}</span>`:''}${x?`<em class="num">${E(x)}</em>`:''}</button>`).join('')}
function render(){const l=L(),p=price(S);
 opt('optType',Object.entries(l.types).map(([k,[h,p2]])=>[k,h,p2]),S.type,'type');
 opt('optForm',[['achat',l.fAchat,l.fAchatP,`${eur(unit(S.n))} ${l.perBox}`],['location',l.fLoc,l.fLocP,`${eur(LOC)} ${l.perMonth}`]],S.form,'form');
 opt('optHost',[['ndl',l.hNdl,l.hNdlP,`+ ${eur(HDS)} / ${BB.lang==='fr'?'mois':'month'}`],['site',l.hSite,l.hSiteP,`+ ${eur(ONPREM)} ${l.once}`]],S.host,'host');
 opt('optRech',[['socle',l.rSocle,l.rSocleP],['station',l.rStation,l.rStationP]],S.rech,'rech');
 opt('optPilot',[['0',l.pOff],['1',l.pOn]],S.pilot?'1':'0','pilot');
 $('qVal').textContent=l.boxes(S.n);$('qRange').value=S.n;$('qMinus').disabled=S.n<=1;$('qPlus').disabled=S.n>=120;
 $('visN').textContent='× '+S.n;$('visMode').textContent=S.form==='achat'?l.fAchat:l.fLoc;
 $('incL').innerHTML=l.incL.map(x=>`<li>${E(x)}</li>`).join('');$('labNote').hidden=S.type!=='labo';
 const rows=[];if(S.form==='achat')rows.push([l.lines.boxes(S.n,eur(p.box)),eur(p.box*S.n)]);rows.push([l.lines.integ,eur(INT)]);
 rows.push([S.form==='achat'?l.lines.sub(S.n):l.lines.loc(S.n),eur((S.form==='achat'?SUB:LOC)*S.n)+' / '+(BB.lang==='fr'?'mois':'month')]);rows.push([l.lines.lic,eur(LIC)+' / '+(BB.lang==='fr'?'mois':'month')]);rows.push(S.host==='ndl'?[l.lines.hds,eur(HDS)+' / '+(BB.lang==='fr'?'mois':'month')]:[l.lines.onprem,eur(ONPREM)]);
 if(S.pilot)rows.push([l.lines.pilot,'− '+eur(p.pilot)]);if(S.rech==='station')rows.push([l.lines.station,'—']);
 $('sumLines').innerHTML=rows.map(([a,b])=>`<tr><th scope="row">${E(a)}</th><td>${E(b)}</td></tr>`).join('');
 $('sumK').innerHTML=[[l.sInit,eur(p.init)],[l.sMonth,eur(p.month)],[l.sY1,eur(p.y1)],[l.s36,eur(p.t36)],[l.sBox,eur(p.perBox)],[l.sDraw,eur(p.perDraw,2)]].map(([a,b])=>`<div><dt>${E(a)}</dt><dd>${E(b)}</dd></div>`).join('');
 $('bbY1').textContent=`${eur(p.y1)} ${l.ht}`;$('bbM').textContent=`${l.sY1} · ${eur(p.month)} / ${BB.lang==='fr'?'mois':'month'}`;
 $('bbQuote').href=`produit.html?subj=devis&n=${S.n}&type=${S.type}&host=${S.host}#contact`}
document.addEventListener('click',e=>{const b=e.target.closest('.op');if(!b)return;const k=b.dataset.k,v=b.dataset.v;
 if(k==='type'){S.type=v;[S.form,S.n]=PRESET[v]}else if(k==='pilot')S.pilot=v==='1';else S[k]=v;render();
 document.querySelector(`.op[data-k="${k}"][data-v="${v}"]`)?.focus({preventScroll:true})});
/* flèches du clavier dans chaque groupe de choix, comme des boutons radio */
document.addEventListener('keydown',e=>{const b=e.target.closest?.('.op');if(!b||!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key))return;e.preventDefault();
 const sib=[...b.parentElement.children],i=sib.indexOf(b),n=sib[(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:sib.length-1))%sib.length];n.click()});
const setN=n=>{S.n=Math.max(1,Math.min(120,n));render()};
$('qMinus').onclick=()=>setN(S.n-1);$('qPlus').onclick=()=>setN(S.n+1);$('qRange').oninput=e=>setN(+e.target.value);
BB.on(render);BB.apply();
})();
