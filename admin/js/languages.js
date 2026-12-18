(()=>{
  const root=document.querySelector('[data-tab="languages"]');
  const read=async code=>{
    const r=await fetch('../assets/i18n/'+code+'.json',{cache:'no-cache'});
    if(!r.ok)throw Error(String(r.status));
    return r.json();
  };
  function add(parent,tag,text){
    const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
  }
  function download(parent,name,data,label=name){
    const b=add(parent,'button',label);b.type='button';b.className='btn btn-outline btn-sm';
    b.onclick=()=>{
      const a=document.createElement('a');a.download=name;
      a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    }
  }
  const tokens=s=>(s.match(/\{[\w]+\}/g)||[]).sort().join();
  let loading=false,done=false;
  window.loadLanguages=async()=>{
    if(loading||done)return;
    loading=true;root.replaceChildren();
    const status=add(root,'h2','Lüğətlər yoxlanılır…');
    try{
      const [az,list]=await Promise.all([read('az'),read('published')]);
      const keys=Object.keys(az);
      const controls=add(root,'div','');
      download(controls,'az.json',az);
      add(root,'p','Saylar açarları və dəyişənləri yoxlayır. Tərcümənin keyfiyyətini ayrıca nəzərdən keçirin.');
      const label=add(root,'label','Mətn dəyişikliklərini tapmaq üçün əvvəlki az.json faylını seçin ');
      const input=add(label,'input','');input.type='file';input.accept='.json';
      const changes=add(root,'div','');
      const box=add(root,'div','');box.style.overflowX='auto';
      const table=add(box,'table','');table.style.width='100%';
      const header=table.insertRow();
      for(const h of ['Dil','Açar var','Çatışmır','Dəyişən xətası','JSON'])add(header,'th',h);
      const pending=['zh-Hans','zh-Hant','ja','hi','mr','te','pa','jv','bal','prs','yo','am','wo','mg'].filter(k=>!list.includes(k));
      if(pending.length)add(root,'p','Hələ aktivləşdirilməyən dillər — '+pending.join(', '));
      const queue=list.slice();
      let count=0;
      async function check(){
        while(queue.length){
          const code=queue.shift();if(!/^[a-zA-Z-]+$/.test(code))continue;
          const tr=table.insertRow();
          let name=code;try{name=new Intl.DisplayNames('az',{type:'language'}).of(code)}catch{}
          add(tr,'td',name+' ('+code+')');
          try{
            const data=code==='az'?az:await read(code);
            if(!data||typeof data!=='object'||Array.isArray(data))throw Error();
            const missing=keys.filter(k=>typeof data[k]!=='string'||!data[k].trim()||/^(undefined|null)$/.test(data[k]));
            const bad=keys.filter(k=>!missing.includes(k)&&tokens(data[k])!==tokens(az[k]));
            for(const n of [keys.length-missing.length,missing.length,bad.length])add(tr,'td',n);
            const cell=add(tr,'td','');download(cell,code+'.json',data);
            if(missing.length+bad.length)download(cell,code+'-missing.json',Object.fromEntries([...missing,...bad].map(k=>[k,az[k]])),'Əskik mətnlər');
          }catch{add(tr,'td','Fayl oxunmadı').colSpan=4}
          status.textContent='Dil idarəetməsi · '+(++count)+' / '+list.length+' dil · '+keys.length+' mətn';
        }
      }
      input.onchange=async()=>{
        changes.replaceChildren();if(!input.files.length)return;
        try{
          const old=JSON.parse(await input.files[0].text());
          if(!old||typeof old!=='object'||Array.isArray(old))throw Error();
          const diff=keys.filter(k=>old[k]!==az[k]);
          add(changes,'span',diff.length+' yeni və ya dəyişmiş mətn · '+Object.keys(old).filter(k=>!(k in az)).length+' silinmiş açar ');
          if(diff.length)download(changes,'az-changes.json',Object.fromEntries(diff.map(k=>[k,az[k]])))
        }catch{changes.textContent='JSON faylını yoxlayın.'}
      };
      await Promise.all(Array.from({length:4},check));done=true;
      const retry=add(controls,'button','Yenilə');retry.className='btn btn-outline';retry.onclick=()=>{done=false;window.loadLanguages()};
    }catch{status.textContent='Lüğət siyahısı yüklənmədi. Bölməni yenidən açın.'}
    finally{loading=false}
  }
})();
