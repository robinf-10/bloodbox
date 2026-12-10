/* BloodBox · bilinguisme commun aux deux pages.
   Les fichiers text-*.js ajoutent leurs textes via BB.add({fr:{…},en:{…}}).
   data-t="clé" → textContent ; data-th="clé" → innerHTML (textes à nous, jamais saisis) ;
   data-ta="attribut:clé;attribut:clé" → attributs (aria-label, alt, title…). */
(function(){
  const T={fr:{},en:{}};
  let lang='fr';
  try{const s=localStorage.getItem('bb-lang');if(s==='fr'||s==='en')lang=s}catch(e){}
  const subs=[];
  const BB=window.BB={
    T,
    get lang(){return lang},
    t(k){const v=T[lang][k];return v===undefined?(T.fr[k]??k):v},
    add(d){Object.assign(T.fr,d.fr);Object.assign(T.en,d.en)},
    on(fn){subs.push(fn)},
    fmt(v,d=1){const s=Number(v).toFixed(d);return lang==='fr'?s.replace('.',','):s},
    esc(v){return String(v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))},
    apply(l){
      if(l)lang=l;
      try{localStorage.setItem('bb-lang',lang)}catch(e){}
      document.documentElement.lang=lang;
      document.querySelectorAll('[data-t]').forEach(el=>{const v=T[lang][el.dataset.t];if(typeof v==='string')el.textContent=v});
      document.querySelectorAll('[data-th]').forEach(el=>{const v=T[lang][el.dataset.th];if(typeof v==='string')el.innerHTML=v});
      document.querySelectorAll('[data-ta]').forEach(el=>el.dataset.ta.split(';').forEach(p=>{const[a,k]=p.split(':');const v=T[lang][k];if(typeof v==='string')el.setAttribute(a,v)}));
      document.querySelectorAll('.lang button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===lang));
      if(T[lang].title)document.title=T[lang].title;
      subs.forEach(fn=>fn(lang));
    }
  };
  document.addEventListener('click',e=>{const b=e.target.closest('.lang button');if(b&&b.dataset.l!==lang)BB.apply(b.dataset.l)});
})();
