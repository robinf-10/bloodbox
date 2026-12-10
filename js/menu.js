/* Bouton « Menu » de la barre sous 1180 px : ouvre et ferme la liste des sections. */
(function(){const bar=document.querySelector('.bar'),nav=bar&&bar.querySelector('nav');if(!nav)return;
 const b=document.createElement('button');b.className='menu-b';b.type='button';b.setAttribute('aria-expanded','false');nav.id=nav.id||'secnav';b.setAttribute('aria-controls',nav.id);
 b.textContent='☰';b.setAttribute('aria-label','Menu');nav.after(b);
 const set=on=>{nav.classList.toggle('open',on);b.setAttribute('aria-expanded',on)};
 b.addEventListener('click',()=>set(!nav.classList.contains('open')));
 nav.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){set(false);b.focus()}});
 addEventListener('resize',()=>{if(innerWidth>1180)set(false)})})();
