// Yeni dil üçün kodu, yerli adı, ölkə kodunu və istiqaməti qeyd edin.
window.VG = (() => {
  const languages = {
 "en": [
  "English",
  "GB"
 ],
 "es": [
  "Español",
  "ES"
 ],
 "fr": [
  "Français",
  "FR"
 ],
 "ar": [
  "العربية",
  "SA",
  "rtl"
 ],
 "pt": [
  "Português",
  "PT"
 ],
 "ru": [
  "Русский",
  "RU"
 ],
 "zh-Hans": [
  "简体中文",
  "CN"
 ],
 "zh-Hant": [
  "繁體中文",
  "TW"
 ],
 "de": [
  "Deutsch",
  "DE"
 ],
 "it": [
  "Italiano",
  "IT"
 ],
 "nl": [
  "Nederlands",
  "NL"
 ],
 "uk": [
  "Українська",
  "UA"
 ],
 "be": [
  "Беларуская",
  "BY"
 ],
 "pl": [
  "Polski",
  "PL"
 ],
 "ro": [
  "Română",
  "RO"
 ],
 "el": [
  "Ελληνικά",
  "GR"
 ],
 "cs": [
  "Čeština",
  "CZ"
 ],
 "sk": [
  "Slovenčina",
  "SK"
 ],
 "hu": [
  "Magyar",
  "HU"
 ],
 "bg": [
  "Български",
  "BG"
 ],
 "sr": [
  "Српски",
  "RS"
 ],
 "hr": [
  "Hrvatski",
  "HR"
 ],
 "bs": [
  "Bosanski",
  "BA"
 ],
 "sl": [
  "Slovenščina",
  "SI"
 ],
 "mk": [
  "Македонски",
  "MK"
 ],
 "sq": [
  "Shqip",
  "AL"
 ],
 "lt": [
  "Lietuvių",
  "LT"
 ],
 "lv": [
  "Latviešu",
  "LV"
 ],
 "et": [
  "Eesti",
  "EE"
 ],
 "sv": [
  "Svenska",
  "SE"
 ],
 "no": [
  "Norsk",
  "NO"
 ],
 "fi": [
  "Suomi",
  "FI"
 ],
 "da": [
  "Dansk",
  "DK"
 ],
 "is": [
  "Íslenska",
  "IS"
 ],
 "ga": [
  "Gaeilge",
  "IE"
 ],
 "cy": [
  "Cymraeg",
  "GB"
 ],
 "gd": [
  "Gàidhlig",
  "GB"
 ],
 "ca": [
  "Català",
  "ES"
 ],
 "eu": [
  "Euskara",
  "ES"
 ],
 "gl": [
  "Galego",
  "ES"
 ],
 "mt": [
  "Malti",
  "MT"
 ],
 "lb": [
  "Lëtzebuergesch",
  "LU"
 ],
 "tt": [
  "Татарча",
  "RU"
 ],
 "az": [
  "Azərbaycanca",
  "AZ"
 ],
 "tr": [
  "Türkçe",
  "TR"
 ],
 "ka": [
  "ქართული",
  "GE"
 ],
 "kk": [
  "Қазақша",
  "KZ"
 ],
 "uz": [
  "O‘zbekcha",
  "UZ"
 ],
 "tk": [
  "Türkmençe",
  "TM"
 ],
 "ky": [
  "Кыргызча",
  "KG"
 ],
 "tg": [
  "Тоҷикӣ",
  "TJ"
 ],
 "mn": [
  "Монгол",
  "MN"
 ],
 "ug": [
  "ئۇيغۇرچە",
  "CN",
  "rtl"
 ],
 "fa": [
  "فارسی",
  "IR",
  "rtl"
 ],
 "ps": [
  "پښتو",
  "AF",
  "rtl"
 ],
 "he": [
  "עברית",
  "IL",
  "rtl"
 ],
 "ku": [
  "Kurdî",
  "IQ"
 ],
 "hi": [
  "हिन्दी",
  "IN"
 ],
 "ur": [
  "اردو",
  "PK",
  "rtl"
 ],
 "bn": [
  "বাংলা",
  "BD"
 ],
 "pa": [
  "ਪੰਜਾਬੀ",
  "IN"
 ],
 "mr": [
  "मराठी",
  "IN"
 ],
 "te": [
  "తెలుగు",
  "IN"
 ],
 "ta": [
  "தமிழ்",
  "IN"
 ],
 "gu": [
  "ગુજરાતી",
  "IN"
 ],
 "kn": [
  "ಕನ್ನಡ",
  "IN"
 ],
 "ml": [
  "മലയാളം",
  "IN"
 ],
 "or": [
  "ଓଡ଼ିଆ",
  "IN"
 ],
 "as": [
  "অসমীয়া",
  "IN"
 ],
 "sd": [
  "سنڌي",
  "PK",
  "rtl"
 ],
 "ne": [
  "नेपाली",
  "NP"
 ],
 "si": [
  "සිංහල",
  "LK"
 ],
 "dv": [
  "ދިވެހި",
  "MV",
  "rtl"
 ],
 "dz": [
  "རྫོང་ཁ",
  "BT"
 ],
 "ja": [
  "日本語",
  "JP"
 ],
 "ko": [
  "한국어",
  "KR"
 ],
 "vi": [
  "Tiếng Việt",
  "VN"
 ],
 "id": [
  "Bahasa Indonesia",
  "ID"
 ],
 "ms": [
  "Bahasa Melayu",
  "MY"
 ],
 "th": [
  "ไทย",
  "TH"
 ],
 "tl": [
  "Tagalog",
  "PH"
 ],
 "my": [
  "မြန်မာဘာသာ",
  "MM"
 ],
 "km": [
  "ខ្មែរ",
  "KH"
 ],
 "lo": [
  "ລາວ",
  "LA"
 ],
 "sw": [
  "Kiswahili",
  "KE"
 ],
 "am": [
  "አማርኛ",
  "ET"
 ],
 "so": [
  "Soomaali",
  "SO"
 ],
 "om": [
  "Afaan Oromoo",
  "ET"
 ],
 "mg": [
  "Malagasy",
  "MG"
 ],
 "yo": [
  "Yorùbá",
  "NG"
 ],
 "ig": [
  "Igbo",
  "NG"
 ],
 "ha": [
  "Hausa",
  "NG"
 ],
 "zu": [
  "isiZulu",
  "ZA"
 ],
 "xh": [
  "isiXhosa",
  "ZA"
 ],
 "af": [
  "Afrikaans",
  "ZA"
 ],
 "rw": [
  "Ikinyarwanda",
  "RW"
 ],
 "sm": [
  "Gagana Samoa",
  "WS"
 ],
 "mi": [
  "Te reo Māori",
  "NZ"
 ],
 "fj": [
  "Na Vosa Vakaviti",
  "FJ"
 ],
 "ht": [
  "Kreyòl ayisyen",
  "HT"
 ]
};
  const codes=Object.keys(languages);
  const root=document.documentElement;
  const reset=location.pathname.endsWith('/reset-password.html');
  let requested=reset && new URLSearchParams(location.search).get('lang');
  const saved=localStorage.getItem('avtovip-lang');
  let code=codes.includes(requested)?requested:codes.includes(saved)?saved:'az';
  
  const direction=l=>languages[l][2]||'ltr';
  function set(l){
    code=l; root.lang=l; root.dataset.lang=l; root.dir=direction(l);
  }
  set(code);
  const base=new URL('.',document.currentScript.src);
  const packs=new Map();
  const basic=['az','en','tr','ru','ka','ar'];
  let aliases=new Map();
  async function dictionary(l){
    if(basic.includes(l)){
      const r=await fetch(new URL(l+'.json?v=21',base));
      if(!r.ok)throw Error('dictionary');
      return r.json();
    }
    const en=await load('en'),keys=Object.keys(en),out={};
    aliases=new Map(Object.entries(en).map(([a,b])=>[b,a]));
    if(await fetch(new URL('published.json',base),{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(list=>list.includes(l)).catch(()=>false)){
      try{
        const r=await fetch(new URL(l+'.json?v=21',base));
        if(r.ok){const d=await r.json();if(keys.every(k=>typeof d[k]==='string'&&d[k]))return d}
      }catch{}
    }
    const bar=document.createElement('output'),total=Math.ceil(keys.length/32);
    bar.className='vg-loading';bar.dataset.noStaticI18n='';bar.textContent=languages[l][0]+' …';
    (document.body||root).append(bar);
    let done=0,index=0,stop=false;
    async function next(){
      while(!stop&&index<total){
        const i=index++,key='vg21:'+l+':'+i;
        let values=JSON.parse(localStorage.getItem(key)||'null');
        if(!values){
          const r=await fetch('/vg-i18n/ui?lang='+l+'&i='+i,{signal:AbortSignal.timeout(65000)});
          if(!r.ok)throw Error('translation '+r.status);
          values=await r.json();
        }
        if(!Array.isArray(values)||values.length!==Math.min(32,keys.length-i*32)||!values.every(v=>typeof v==='string'&&v.trim()))throw Error('incomplete');
        try{localStorage.setItem(key,JSON.stringify(values))}catch{}
        values.forEach((v,j)=>out[keys[i*32+j]]=v);
        bar.textContent=languages[l][0]+' '+(++done)+' / '+total;
      }
    }
    try{await Promise.all([next(),next()]);return out}
    finally{stop=true;bar.remove()}
  }
  function load(l){
    if(!packs.has(l))packs.set(l,dictionary(l).catch(e=>{packs.delete(l);throw e}));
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
    }catch(e){
      if(id!==version)return false;
      console.warn(e);
      if(!Object.keys(pack).length&&l!=='en')await change('en');
      const warning=document.createElement('output');warning.className='vg-loading';warning.textContent=languages[l][0]+' · '+t('Yenidən cəhd et');
      (document.body||root).append(warning);setTimeout(()=>warning.remove(),4500);
      return false
    }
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
  const content='[data-vg-copy],.place-desc-text,.story-caption,.pf-story-caption,.story-comment p,.av-feed-caption-text>span:first-child,.av-reel-caption>span:first-child,.av-post-comment p,.pf-own-post-caption';
  const skip=content+','+'script,style,textarea,svg,[contenteditable=true],[data-no-static-i18n],.lang-picker-menu,.vg-language,.bubble p,.conversation-copy,.av-feed-caption-text,.av-comment-author,.av-post-comment p,.av-social-author-copy,.profile-name,.story-caption,.story-comment p,.seller-name-text,.listing-title,.detail-title,.chat-peer-link strong,.friendly-file-name,.notification-row strong,.profile-bio,.listing-description,.brand-name,.pf-own-post-caption,.comment-name-text,.profile-name-label';
  const source=new WeakMap();
  function translate(n){
    const el=n.parentElement;
    if(!el||!n.data.trim()||el.closest(skip))return;
    const raw=n.data.trim(), old=source.get(n);
    const key=old?.value===raw?old.key:previous.get(raw)||aliases.get(raw)||raw;
    if(!Object.hasOwn(pack,key))return;
    const value=t(key);source.set(n,{key,value});
    if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.value;
    if(value!==raw)n.data=n.data.replace(raw,()=>value);
  }
  function attributes(el){
    if(el.closest(skip.replace('textarea,','')))return;
    for(const attr of ['placeholder','title','aria-label']){
      const value=el.getAttribute(attr);if(!value)continue;
      const text=t(previous.get(value)||aliases.get(value)||value);
      if(value!==text)el.setAttribute(attr,text);
    }
  }
  function apply(node=document.body){
    if(!node)return;
    if(node.nodeType===3)return translate(node);
    if(node.nodeType!==1)return;
    if(node.matches('textarea'))return attributes(node);
    if(node.closest(skip))return;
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
    const select=document.querySelector('#langSelect,#language,#settingsLang');
    if(!select)return;
    const dialog=document.createElement('dialog');dialog.className='vg-language';
    dialog.setAttribute('aria-label',t('Dil'));
    const bar=document.createElement('header'),search=document.createElement('input'),x=document.createElement('button'),grid=document.createElement('section');
    search.type='search';search.placeholder='⌕  '+t('Dil');search.setAttribute('aria-label',t('Dil'));x.type='button';x.textContent='×';x.onclick=()=>dialog.close();
    bar.append(search,x);dialog.append(bar,grid);choices(grid,select);
    const regions=[10,43,53,74,84,96,100],labels=['Global','Europe','Caucasus · Central Asia','West · South Asia','East · SE Asia','Africa','Oceania · Americas'];
    const filters=document.createElement('nav');bar.after(filters);
    let group=-1;
    function filter(){
      const q=search.value.trim().toLowerCase();
      [...grid.children].forEach((el,i)=>{
        const key=codes[i];
        let terms=[key,...languages[key]];
        for(const locale of ['en','az',code])try{terms.push(new Intl.DisplayNames(locale,{type:'language'}).of(key))}catch{}
        el.hidden=!(group<0||regions.findIndex(r=>i<r)===group)||!terms.join(' ').toLowerCase().includes(q);
      });
      grid.scrollTop=0;
    }
    ['100',...labels].forEach((label,i)=>{
      const f=document.createElement('button');const localGroups={az:['Hamısı','Qlobal','Avropa','Qafqaz · Mərkəzi Asiya','Yaxın Şərq · Cənubi Asiya','Şərqi · CŞ Asiya','Afrika','Okeaniya · Amerika'],ka:['ყველა','მსოფლიო','ევროპა','კავკასია · ცენტრალური აზია','დას. და სამხრ. აზია','აღმ. აზია','აფრიკა','ოკეანია · ამერიკა'],tr:['Tümü','Küresel','Avrupa','Kafkasya · Orta Asya','Batı · Güney Asya','Doğu Asya','Afrika','Okyanusya · Amerika'],ru:['Все','Мир','Европа','Кавказ · Центральная Азия','Западная · Южная Азия','Восточная Азия','Африка','Океания · Америка'],ar:['الكل','عالمي','أوروبا','القوقاز وآسيا الوسطى','غرب وجنوب آسيا','شرق آسيا','أفريقيا','أوقيانوسيا والأمريكتان']};
      f.textContent=localGroups[code]?.[i]||t(label);f.type='button';f.classList.toggle('current',!i);
      f.onclick=()=>{group=i-1;filters.querySelector('.current')?.classList.remove('current');f.classList.add('current');filter()};filters.append(f);
    });
    search.oninput=filter;
    search.onkeydown=e=>{if(e.key==='Enter')grid.querySelector('button:not([hidden])')?.click()};
    dialog.onclick=e=>{
      const b=e.target.closest('button[data-lang]');
      if(b){
        const target=b.dataset.lang;
        const commit=()=>{select.value=target;select.dispatchEvent(new Event('change',{bubbles:true}))};
        if(select.id==='langSelect')commit();
        else change(target).then(ok=>{if(ok)commit()});
      }
      if(b||e.target===dialog)dialog.close();
    };
    dialog.onclose=()=>{dialog.remove();button.focus()};
    document.body.append(dialog);dialog.showModal();grid.scrollTop=0;
  }
  function countryFlag(code,cls='vg-country'){
    const iso=String(code||'').toUpperCase();
    if(!/^[A-Z]{2}$/.test(iso))return '';
    return `<svg class="${cls}" width="24" height="16" role="img" aria-label="${iso}"><use href="assets/img/flags/countries.svg#${iso}"/></svg>`;
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('.lang-picker-btn,#langMenu summary,.av-select:has(#settingsLang) .av-select-btn');
    if(b){e.preventDefault();e.stopImmediatePropagation();rail(b)}
  },true);
  const seen=new WeakMap(),cache=new Map();
  function attach(el){
    if(!el.isConnected||el.closest('[contenteditable=true],.bubble')||!el.textContent.trim()||el.matches('.is-empty')||seen.get(el)?.isConnected)return;
    const button=document.createElement('button'),box=document.createElement('span');
    button.type='button';button.className='vg-tr';button.dataset.noStaticI18n='';
    box.className='vg-result';box.hidden=true;box.dir='auto';box.dataset.noStaticI18n='';box.setAttribute('aria-live','polite');
    const reset=()=>{button.textContent='文⇄ '+t('Tərcümə et');box.hidden=true};
    reset();seen.set(el,button);const anchor=el.closest('a,button')||el;
    anchor.after(button,box);
    const read=()=>el.textContent.trim();
    new MutationObserver(reset).observe(el,{subtree:true,childList:true,characterData:true});
    button.onclick=async e=>{
      e.stopPropagation();e.preventDefault();
      if(!box.hidden){reset();return}
      const lang=code,text=read(),key=lang+'\n'+text;
      button.disabled=true;button.textContent='…';
      try{
        if(!cache.has(key)){
          const session=(await window.avtoDb.client.auth.getSession()).data.session;
          if(!session){button.textContent=t('Giriş et');return}
          const results=[];
          for(let left=text;left;){
            let n=Math.min(left.length,3900);
            if(n<left.length){const cut=left.lastIndexOf(' ',n);if(cut>2000)n=cut;else if(/[\uD800-\uDBFF]/.test(left[n-1]))n--}
            const r=await fetch('/vg-i18n/text?lang='+lang,{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({text:left.slice(0,n)}),signal:AbortSignal.timeout(65000)});
            if(!r.ok)throw Error();
            const v=(await r.json()).translation;if(!v||typeof v!=='string')throw Error();
            results.push(v);left=left.slice(n);
          }
          if(cache.size>=100)cache.delete(cache.keys().next().value);
          cache.set(key,results.join(' '));
        }
        if(code!==lang||text!==read()||!el.isConnected){reset();return}
        box.textContent=cache.get(key);box.lang=lang;box.hidden=false;button.textContent=t('Orijinalı göstər');
        el.closest('.av-reel-caption,.av-feed-caption')?.classList.add('expanded');
      }catch{button.textContent='↻ '+t('Yenidən cəhd et')}
      finally{button.disabled=false}
    };
  }
  function scan(n){
    if(n.nodeType!==1)return;
    if(n.matches(content))attach(n);
    n.querySelectorAll(content).forEach(attach);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    scan(document.body);
    new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.isConnected)scan(n)}).observe(document.body,{subtree:true,childList:true});
  });
  window.addEventListener('avtovip:language',()=>{
    document.querySelectorAll('.vg-result').forEach(b=>b.hidden=true);
    document.querySelectorAll('.vg-tr').forEach(b=>b.textContent='文⇄ '+t('Tərcümə et'));
  });
  return {countryFlag,languages,codes,options,choices,t,change,ready,observe,apply,rail,get code(){return code}};
})();
