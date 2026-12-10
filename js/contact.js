/* BloodBox · formulaire de contact commun (vitrine et page entreprise).
   Il vérifie et récapitule la demande, sans rien envoyer ni conserver : projet étudiant, pas d'adresse réelle.
   Textes dans js/text-site.js (clés ctc*, f*). */
(function(){
const BB=window.BB,$=id=>document.getElementById(id),L=()=>BB.T[BB.lang],E=BB.esc;
if(!$('ctForm'))return;
const Q=new URLSearchParams(location.search),qn=+Q.get('n')||0;
let ctSubj='demo';
function contactOpts(){const l=L(),f=$('ctForm'),keep={};[...f.elements].forEach(el=>{if(el.name)keep[el.name]=el.type==='checkbox'?el.checked:el.value});
  $('fSubjOpts').innerHTML=l.fSubjOpts.map(([v,t])=>`<label class="chip-r"><input type="radio" name="subj" value="${v}" ${v===ctSubj?'checked':''}><span>${E(t)}</span></label>`).join('');
  const opts=(id,arr)=>$(id).innerHTML=arr.map((t,i)=>`<option value="${i}">${E(t)}</option>`).join('');
  opts('fRoleSel',l.fRoleOpts);opts('fTypeSel',l.fTypeOpts);opts('fBoxSel',l.fBoxOpts);
  [...f.elements].forEach(el=>{if(el.name in keep&&el.name!=='subj'){if(el.type==='checkbox')el.checked=keep[el.name];else el.value=keep[el.name]}});
  if(!$('ctDone').hidden)showDone()}
$('fSubjOpts').addEventListener('change',e=>{if(e.target.name==='subj')ctSubj=e.target.value});
let ctData=null;
$('ctForm').addEventListener('submit',e=>{e.preventDefault();const l=L(),f=e.target,v=n=>f.elements[n].value.trim(),bad=[];
  const set=(n,ok)=>{f.elements[n].setAttribute('aria-invalid',!ok);if(!ok)bad.push(n)};
  set('name',v('name').length>1);set('org',v('org').length>1);set('mail',/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('mail')));set('ok',f.elements.ok.checked);
  if(bad.length){$('ctErr').textContent=bad.map(n=>l.fErr[n]).join(' ');f.elements[bad[0]].focus();return}
  $('ctErr').textContent='';
  ctData={subj:ctSubj,name:v('name'),role:+v('role'),org:v('org'),type:+v('type'),boxes:+v('boxes'),mail:v('mail'),msg:v('msg')};showDone()});
function showDone(){if(!ctData)return;const l=L(),d=ctData,sj=l.fSubjOpts.find(x=>x[0]===d.subj)[1];
  const rows=[sj,d.name,l.fRoleOpts[d.role],d.org,l.fTypeOpts[d.type],l.fBoxOpts[d.boxes],d.mail,d.msg||'—'];
  $('ctDone').innerHTML=`<span class="ok-i" aria-hidden="true">✓</span><h3>${E(l.fDoneH(d.name))}</h3><p>${E(l.fDoneP)}</p><dl>${rows.map((r,i)=>`<div><dt>${E(l.fRecap[i])}</dt><dd>${E(r)}</dd></div>`).join('')}</dl><p class="small">${E(l.fDoneNote)}</p><button class="btn ghost" type="button" id="ctAgain">${E(l.fAgain)}</button>`;
  $('ctForm').hidden=true;$('ctDone').hidden=false;$('ctDone').focus({preventScroll:true})}
$('ctDone').addEventListener('click',e=>{if(e.target.id!=='ctAgain')return;ctData=null;$('ctForm').reset();ctSubj='demo';contactOpts();$('ctDone').hidden=true;$('ctForm').hidden=false;$('ctForm').elements.name.focus()});

if(['demo','devis','pilote','autre'].includes(Q.get('subj')))ctSubj=Q.get('subj');
let prefilled=false;
BB.on(()=>{contactOpts();if(!prefilled&&qn){prefilled=true;$('fBoxSel').value=String(qn>=30?4:qn>=16?3:qn>=6?2:1);const ti={chu:0,ch:1,cli:2,proxi:3,labo:4}[Q.get('type')];if(ti!=null)$('fTypeSel').value=String(ti);const m=$('ctForm').elements.msg;if(!m.value)m.value=(BB.lang==='fr'?`Simulation : ${qn} boîtes.`:`Simulation: ${qn} boxes.`)}const w=$('ctWhy');if(w)w.innerHTML=L().ctWhy.map(x=>`<li>${E(x)}</li>`).join('')});
})();
