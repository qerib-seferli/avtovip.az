// Yeni dil üçün kodu, yerli adı, ölkə kodunu və istiqaməti qeyd edin.
window.VG = (() => {
  const languages = {
    az:['Azərbaycanca','AZ'], en:['English','GB'], ru:['Русский','RU'],
    tr:['Türkçe','TR'], ka:['ქართული','GE'], ar:['العربية','SA','rtl']
  };
  const codes=Object.keys(languages);
  const root=document.documentElement;
  const reset=location.pathname.endsWith('/reset-password.html');
  let requested=reset && new URLSearchParams(location.search).get('lang');
  const saved=localStorage.getItem('avtovip-lang');
  let code=codes.includes(requested)?requested:codes.includes(saved)?saved:'az';
  if(saved!==code)localStorage.setItem('avtovip-lang',code);
  const direction=l=>languages[l][2]||'ltr';
  function set(l){
    code=l; root.lang=l; root.dataset.lang=l; root.dir=direction(l);
  }
  set(code);
  const base=new URL('.',document.currentScript.src);
  const packs=new Map();
  function load(l){
    if(!packs.has(l))packs.set(l,fetch(new URL(l+'.json?v=20',base)).then(r=>{
      if(!r.ok)throw Error('i18n '+r.status);
      return r.json();
    }).catch(e=>{packs.delete(l);throw e}));
    return packs.get(l);
  }
  let pack={},previous=new Map(),version=0;
  const t=k=>Object.hasOwn(pack,k)?pack[k]:k;
  async function change(l){
    if(!codes.includes(l))return false;
    const id=++version;
    try{
      const next=await load(l);
      if(id!==version)return false;
      previous=new Map(Object.entries(pack).map(([k,v])=>[v,k]));
      pack=next;set(l);localStorage.setItem('avtovip-lang',l);
      return true;
    }catch(e){console.warn(e);return false}
  }
  const ready=change(code);
  window.addEventListener('avtovip:language',()=>document.querySelectorAll('.av-native-select').forEach(s=>s.dispatchEvent(new Event('avtovip:select-sync'))));
  function options(select){
    if(!select)return;
    select.replaceChildren(...codes.map(l=>{
      const opt=new Option(languages[l][0],l);opt.lang=l;opt.dir=direction(l);return opt;
    }));
    select.value=code;select.dataset.noStaticI18n='';
  }
  const skip='script,style,textarea,svg,[contenteditable=true],[data-no-static-i18n],.lang-picker-menu,.vg-language,.bubble p,.conversation-copy,.av-feed-caption-text,.av-comment-author,.av-post-comment p,.av-social-author-copy,.profile-name,.story-caption,.story-comment p,.seller-name-text,.listing-title,.detail-title,.chat-peer-link strong,.friendly-file-name,.notification-row strong,.profile-bio,.listing-description,.brand-name,.pf-own-post-caption,.comment-name-text,.profile-name-label';
  const source=new WeakMap();
  function translate(n){
    const el=n.parentElement;
    if(!el||!n.data.trim()||el.closest(skip))return;
    const raw=n.data.trim(), old=source.get(n);
    const key=old?.value===raw?old.key:previous.get(raw)||raw;
    if(!Object.hasOwn(pack,key))return;
    const value=t(key);source.set(n,{key,value});
    if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.value;
    if(value!==raw)n.data=n.data.replace(raw,()=>value);
  }
  function attributes(el){
    if(el.closest(skip))return;
    for(const attr of ['placeholder','title','aria-label']){
      const value=el.getAttribute(attr);if(!value)continue;
      const text=t(previous.get(value)||value);
      if(value!==text)el.setAttribute(attr,text);
    }
  }
  function apply(node=document.body){
    if(!node)return;
    if(node.nodeType===3)return translate(node);
    if(node.nodeType!==1||node.closest(skip))return;
    const w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    while(w.nextNode())translate(w.currentNode);
    attributes(node);node.querySelectorAll('[placeholder],[title],[aria-label]').forEach(attributes);
  }
  function observe(){
    new MutationObserver(ms=>{
      for(const m of ms){
        if(m.type==='attributes')attributes(m.target);
        else if(m.type==='characterData')translate(m.target);
        else for(const n of m.addedNodes)if(n.isConnected)apply(n);
      }
    }).observe(document.body,{subtree:true,childList:true,characterData:true,attributeFilter:['placeholder','aria-label','title']});
  }
  function choices(host,select){
    host.replaceChildren(...codes.map(l=>{
      const b=document.createElement('button');b.type='button';b.dataset.lang=l;
      b.className='lang-choice'+(l===select.value?' active':'');
      b.setAttribute('role','option');b.setAttribute('aria-selected',String(l===select.value));
      const img=new Image();img.alt='';img.className='lang-flag-img';img.src='assets/img/flags/'+l+'.svg';
      const name=document.createElement('bdi');name.lang=l;name.textContent=languages[l][0];
      b.append(img,name);return b;
    }));
  }
  function rail(button){
    const select=document.querySelector('#langSelect');
    if(!select)return;
    const dialog=document.createElement('dialog');dialog.className='vg-language';
    dialog.setAttribute('aria-label',t('Dil'));choices(dialog,select);
    dialog.onclick=e=>{
      const b=e.target.closest('[data-lang]');
      if(b){select.value=b.dataset.lang;select.dispatchEvent(new Event('change',{bubbles:true}))}
      if(b||e.target===dialog)dialog.close();
    };
    dialog.onclose=()=>{dialog.remove();button.focus()};
    document.body.append(dialog);dialog.showModal();dialog.querySelector('.active')?.focus();
  }
  function countryFlag(code,cls='vg-country'){
    const iso=String(code||'').toUpperCase();
    if(!/^[A-Z]{2}$/.test(iso))return '';
    return `<svg class="${cls}" width="24" height="16" role="img" aria-label="${iso}"><use href="assets/img/flags/countries.svg#${iso}"/></svg>`;
  }
  return {countryFlag,languages,codes,options,choices,t,change,ready,observe,apply,rail,get code(){return code}};
})();
