/* Page « L'entreprise » : à propos, équipe, valeurs, produit, contact. Contenu bilingue rendu ici ; le formulaire est dans contact.js. */
(function(){
const BB=window.BB,gsap=window.gsap,ST=window.ScrollTrigger,$=id=>document.getElementById(id),E=BB.esc,L=()=>BB.T[BB.lang];
/* équipe : document du groupe 19 (photo, nom, parcours du master ILIS) */
const TEAM=[['amel-ouatah','Amel Ouatah','CTS'],['imanie-goloko','Imanie Goloko','HBRC'],['sariaka-raveloalijaona','Sariaka Anita Raveloalijaona','ERGONOMIE'],['robin-foex','Robin Foex','MIAS'],
 ['anais-gapenne','Anaïs Gapenne','MES'],['annabelle-dujardin','Annabelle Dujardin','MES'],['fatimatou-gadiaga','Fatimatou Bintou M. A. Gadiaga','EBA'],['asma-el-yazidi','Asma El Yazidi','HB'],
 ['abdenour-semmane','Abdenour Semmane','HB'],['massinissa-haddad','Massinissa Haddad','QEST'],['tankpinou-kitoyi','Tankpinou Kitoyi','QEST']];
function render(){const l=L();
 $('eAbout').innerHTML=l.eAboutP.map(p=>`<p>${E(p)}</p>`).join('');
 $('eFacts').innerHTML=l.eFacts.map(([b,d])=>`<li><b>${E(b)}</b><span>${E(d)}</span></li>`).join('');
 $('people').innerHTML=TEAM.map(([f,n,p])=>`<li><img src="assets/team/${f}.jpg" alt="${E(n)}" width="400" height="400"><b>${E(n)}</b><span class="prog">${E(p)}</span><span class="role">${E(l.progs[p])}</span></li>`).join('');
 $('vgrid').innerHTML=l.vals.map(([h,d],i)=>`<li><span class="vn num">${String(i+1).padStart(2,'0')}</span><h3>${E(h)}</h3><p>${E(d)}</p></li>`).join('');
 $('eProdL').innerHTML=l.eProdL.map(x=>`<li>${E(x)}</li>`).join('')}
BB.on(render);BB.apply();
/* entrées douces, une fois, seulement sans « réduire les animations » */
if(gsap&&ST&&!matchMedia('(prefers-reduced-motion: reduce)').matches){gsap.registerPlugin(ST);
 gsap.from(['.e-hero-txt>*','.e-group'],{y:28,opacity:0,duration:.9,stagger:.08,ease:'power3.out',clearProps:'all'});
 /* masqués dès le départ, puis révélés une seule fois : sinon l'élément visible disparaît au seuil et réapparaît (effet de doublon) */
 const sel='.e-about-grid>*,.people li,.vgrid li,.e-prod-grid>*,.ct-grid>*,.head>*';
 gsap.set(sel,{y:30,opacity:0});
 ST.batch(sel,{start:'top 90%',once:true,onEnter:els=>gsap.to(els,{y:0,opacity:1,duration:.8,stagger:.06,ease:'power3.out',overwrite:true,clearProps:'transform,opacity'})});
 document.fonts?.ready.then(()=>{ST.refresh();if(location.hash)document.querySelector(location.hash)?.scrollIntoView()})}
})();
