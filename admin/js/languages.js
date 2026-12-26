(()=>{
  const root=document.querySelector('[data-tab="languages"]');
  let overlay={};
  const readRaw=async code=>{
    const r=await fetch('../assets/i18n/'+code+'.json',{cache:'no-cache'});
    if(!r.ok)throw Error(String(r.status));
    return r.json();
  };
  const read=async code=>{
    const raw=await readRaw(code);
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return raw;
    // Eyni qayda core.js-də də tətbiq olunur: istifadəçinin tam faylı üstün tutulur.
    const clean=Object.fromEntries(Object.entries(raw).filter(([k,v])=>typeof v==='string'&&v.trim()&&!["undefined","null"].includes(v)&&!["__proto__","constructor","prototype"].includes(k)));
    return Object.assign({},overlay[code],clean);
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
  root.classList.add('lg26');
  window.loadLanguages=async()=>{
    if(loading||done)return;
    loading=true;
    root.innerHTML=`
    <div class="ltop"><h2>Dil idarəetməsi</h2><button class="btn btn-outline" disabled><i class="fa-solid fa-rotate"></i> Yenilə</button></div>
    <div class="lstats" aria-live="polite"></div>
    <div class="lguide">
      <div><strong>Tərcümə üçün hansı faylları göndərim?</strong>
      <p>Əvvəlcə az.json faylını, sonra aşağıdan istədiyiniz dilin tam faylını endirin. Hər ikisini birlikdə göndərin. Məsələn, Koreya dili üçün az.json və ko.json lazımdır.</p></div>
      <div class="lget"></div>
      <details class="lnew"><summary>Son yeniləmədə toplanan mətnlər</summary><div class="lnew-body"></div></details>
      <details class="ldraft"><summary>Əskik dillər üçün tərcümə layihəsi</summary>
      <p>Mövcud VelozaGo tərcümə xidmətindən seçdiyiniz dil üçün ən çox 5 sorğu göndərilir. Nəticə yalnız brauzerdə layihə kimi hazırlanır; saytın dil faylı avtomatik dəyişmir. Xidmətin limiti və tərcümənin keyfiyyəti nəzərə alınmalıdır.</p>
      <div class="lget"><select aria-label="Tərcümə dili" data-draft-lang></select><button type="button" class="btn btn-outline" data-draft-run>Əskikləri tərcümə et</button><button type="button" class="btn btn-outline" data-draft-save disabled>JSON layihəsini endir</button></div>
      <p data-draft-status role="status"></p></details>
      <details><summary>Göstəricilər və fayllar nə üçündür?</summary>
      <p><b>Mövcud</b> — Azərbaycan dili lüğətindəki mətnlərdən neçəsinin qarşılığı var. Faiz yalnız doluluğu göstərir. Əlavə UI lüğəti də hesablanır; mövcud dil faylındakı tərcümələr qorunur. Tərcümənin mənasını ayrıca yoxlayın.</p>
      <p><b>Çatışmır</b> — faylda olmayan və ya boş qalan mətnlər. <b>Dəyişən xətası</b> — məsələn, “Şəkil {0}” mətnindəki {0} tərcümədə itib və ya dəyişib.</p>
      <p><b>Əskiklər</b> yalnız çatışmayan və dəyişən xətası olan mətnləri Azərbaycan dilində endirir. Bu faylla tam dil faylını əvəz etməyin.</p>
      <p>Hazır tərcüməni GitHub-da assets/i18n/ qovluğunda uyğun faylla əvəz edin. Sayt yeniləndikdən sonra “Yenilə” düyməsini basın.</p></details>
      <details><summary>Əvvəlki az.json ilə müqayisə et</summary>
      <p>Yeni funksiyadan əvvəl saxladığınız az.json faylını seçin. Eyni faylı seçsəniz, fərq sıfır olacaq. Müqayisə brauzerdə aparılır və saytdakı faylları dəyişmir.</p>
      <input type="file" accept=".json" hidden><button class="btn btn-outline">Əvvəlki faylı seç</button><div class="ldiff" role="status"></div></details>
    </div>
    <div class="llist">
      <div class="ltools"><input type="search" placeholder="Dil adı və ya kodu ilə axtar" aria-label="Dil axtar"><select aria-label="Vəziyyət"><option>Hamısı</option><option>Çatışmayan mətnlər</option><option>Dəyişən xətaları</option><option>Tam dolu</option><option>Oxunmayan fayllar</option></select><span></span></div>
      <div class="lrow lhead"><span>Dil</span><span>Mövcud</span><span>Çatışmır</span><span>Dəyişən xətası</span><span>Faylları endir</span></div>
      <div class="lbody"></div>
    </div><details class="lplan"><summary></summary><p></p></details>`;
    const q=s=>root.querySelector(s),retry=q('.ltop button'),input=q('[type=file]'),changes=q('.ldiff');
    retry.onclick=()=>{done=false;window.loadLanguages()};
    input.nextElementSibling.onclick=()=>{input.value='';input.click()};
    try{
      overlay=await readRaw('ui-vg39');
      if(!overlay?.az||!overlay?.en)throw Error('UI dictionary');
      const [az,list,release]=await Promise.all([read('az'),read('published'),read('az-vg39-changes').catch(()=>null)]);
      const keys=Object.keys(az),N=keys.length,queue=list.slice(),rows=[];
      download(q('.lget'),'az.json',az,'↓  az.json');
      if(release){const recent=Object.fromEntries(Object.keys(release).filter(k=>Object.hasOwn(az,k)).map(k=>[k,az[k]]));const block=q('.lnew-body');q('.lnew summary').textContent='Son yeniləmə (VG39) · '+Object.keys(recent).length+' yeni mətn';download(block,'az-vg39-changes.json',recent,'Yeni mətnləri endir');const listEl=add(block,'ul','');listEl.style.cssText='max-height:210px;overflow:auto;padding-inline-start:20px';Object.keys(recent).forEach(k=>add(listEl,'li',k))}else q('.lnew-body').textContent='Son yeniləmə siyahısı oxunmadı.';
      const search=q('[type=search]'),filter=q('.ltools select');
      const names=new Intl.DisplayNames('az',{type:'language'});
      const name=c=>({ko:'Koreya',zh:'Çin',prs:'Dəri',bal:'Bəluc', 'zh-Hans':'Çin (sadələşdirilmiş)','zh-Hant':'Çin (ənənəvi)'})[c]||names.of(c);
      const pending=['zh-Hans','zh-Hant','ja','hi','mr','te','pa','jv','bal','prs','yo','am','wo','mg'].filter(k=>!list.includes(k));
      q('.lplan summary').textContent='Aktivləşdirilməyən dillər ('+pending.length+')';
      q('.lplan p').textContent=pending.map(k=>name(k)+' ('+k+')').join(' · ');q('.lplan').hidden=!pending.length;
      // Mövcud autentifikasiyalı tərcümə xidmətindən yalnız administratorun klikindən sonra istifadə.
      const target=q('[data-draft-lang]'),run=q('[data-draft-run]'),save=q('[data-draft-save]'),status=q('[data-draft-status]'),drafts=new Map();
      target.replaceChildren(...list.filter(c=>c!=='az').map(c=>new Option(name(c)+' ('+c+')',c)));
      function draftState(){const d=drafts.get(target.value);save.disabled=!d;status.textContent=d?'Layihədə '+Object.keys(d).length+' mətn var. Yüklədiyiniz layihəni yoxlamadan yayımlamayın.':''}
      target.onchange=draftState;
      save.onclick=()=>{const d=drafts.get(target.value);if(!d)return;const a=document.createElement('a');a.download=target.value+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)+'\n'],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
      run.onclick=async()=>{
        const code=target.value;if(!code||!confirm('Mövcud tərcümə xidmətinə ən çox 5 sorğu göndərilsin? Bu sorğular xidmət limitindən istifadə edə bilər.'))return;
        run.disabled=target.disabled=save.disabled=true;let added=0;
        try{
          let d=drafts.get(code); if(!d){d={...await read(code)};drafts.set(code,d)}
          const session=(await window.avtoDb.client.auth.getSession()).data.session;if(!session)throw Error('Əvvəlcə hesabınıza daxil olun.');
          const missing=keys.filter(k=>typeof d[k]!=='string'||!d[k].trim()||tokens(d[k])!==tokens(az[k]));
          if(!missing.length){status.textContent='Bu layihədə əskik mətn yoxdur.';return}
          let pos=0;
          for(let request=0;request<5&&pos<missing.length;request++){
            const batch=[];let length=0;
            while(pos<missing.length&&batch.length<70){
              const key=missing[pos],text=az[key].replace(/\s+/g,' ').trim(),line='⟦'+String(batch.length).padStart(5,'0')+'⟧ '+text;
              if(batch.length&&length+line.length>2800)break;
              if(line.length>3800){pos++;continue}
              batch.push({key,line});length+=line.length+1;pos++;
            }
            if(!batch.length)continue;
            status.textContent='Sorğu '+(request+1)+' / 5 · '+added+' mətn hazırdır…';
            const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),22000);
            try{
              const res=await fetch('/vg-i18n/text?lang='+encodeURIComponent(code),{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({text:batch.map(x=>x.line).join('\n')}),signal:controller.signal});
              if(!res.ok)throw Error('Tərcümə xidməti: HTTP '+res.status);
              const result=(await res.json()).translation;if(typeof result!=='string')throw Error('Tərcümə cavabı oxunmadı.');
              const parts=[...result.matchAll(/⟦(\d{5})⟧\s*([\s\S]*?)(?=⟦\d{5}⟧|$)/g)];
              const ids=parts.map(m=>Number(m[1]));if(parts.length!==batch.length||new Set(ids).size!==batch.length||ids.some((id,i)=>id!==i))throw Error('Tərcümə xidməti mətn ayırıcılarını qoruyub saxlamadı. JSON faylı dəyişdirilmədi.');
              for(const [index,m] of parts.entries()){
                const key=batch[index].key,value=m[2].trim();if(!value||value===az[key]||tokens(value)!==tokens(az[key]))continue;
                d[key]=value;added++;
              }
            }finally{clearTimeout(timer)}
          }
          status.textContent=added+' mətn layihəyə əlavə edildi. Hələ '+keys.filter(k=>typeof d[k]!=='string'||!d[k].trim()||tokens(d[k])!==tokens(az[k])).length+' mətn yoxlanmalı və ya tərcümə edilməlidir.';
        }catch(err){status.textContent=(err.message||'Xidmət əlçatan deyil.')+' · Bu dəfə əlavə edilən: '+added}
        finally{run.disabled=target.disabled=false;save.disabled=!drafts.has(code)}
      };
      const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ı','i').replaceAll('ə','e');
      function render(){
        const only=filter.selectedIndex,term=normalize(search.value.trim());
        let visible=0;
        for(const r of rows){
          r.el.hidden=!normalize(r.title).includes(term)||![true,r.m,r.b,r.ok,r.error][only];
          if(!r.el.hidden)visible++;
        }
        q('.ltools span').textContent=visible+' dil';
        q('.lbody').classList.toggle('lempty',!visible&&rows.length===list.length);
        q('.lstats').innerHTML=[['Yoxlanılan dillər',rows.length+' / '+list.length],['Əsas mətnlər',N],['Tam dolu',rows.filter(r=>r.ok).length],['Yoxlama tələb edir',rows.filter(r=>!r.ok).length]].map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('');
      }
      search.oninput=filter.onchange=render;render();
      async function check(){
        while(queue.length){
          const code=queue.shift();
          if(!/^[a-zA-Z-]+$/.test(code))continue;
          const el=add(q('.lbody'),'div','');el.className='lrow';el.hidden=true;
          const r={el,title:name(code)+' '+code};
          const lang=add(el,'div','');lang.className='lname';
          const flag=add(lang,'img','');flag.src='../assets/img/flags/'+code+'.svg';flag.alt='';
          const txt=add(lang,'div','');add(txt,'strong',name(code));add(txt,'small',code);
          try{
            const data=code==='az'?az:await read(code);
            if(!data||typeof data!=='object'||Array.isArray(data))throw Error();
            const missing=new Set(keys.filter(k=>typeof data[k]!=='string'||!data[k].trim()||/^(undefined|null)$/.test(data[k].trim())));
            const bad=keys.filter(k=>!missing.has(k)&&tokens(data[k])!==tokens(az[k]));
            r.m=missing.size;r.b=bad.length;r.ok=!r.m&&!r.b;
            const meter=add(el,'div','');meter.className='lmeter';
            add(meter,'span',(N-r.m)+' · '+Math.floor(100*(N-r.m)/N)+'%');
            const bar=add(meter,'progress','');bar.max=N;bar.value=N-r.m;bar.setAttribute('aria-label','Mövcud mətnlər');
            if(r.ok)el.classList.add('lcomplete');
            for(const [label,n] of [['Çatışmır',r.m],['Dəyişən xətası',r.b]]){
              const cell=add(el,'div','');cell.className='lnum';add(cell,'small',label);add(cell,'b',n).className=n?'lwarn':'';
            }
            const cell=add(el,'div','');cell.className='lfiles';download(cell,code+'.json',data);
            if(!r.ok)download(cell,code+'-missing.json',Object.fromEntries([...missing,...bad].map(k=>[k,az[k]])),'Əskiklər');
          }catch{r.error=true;add(el,'div','Fayl oxunmadı. Yenidən yoxlayın.').className='lerror'}
          rows.push(r);render();
        }
      }
      input.onchange=async()=>{
        changes.replaceChildren();if(!input.files.length)return;
        try{
          const old=JSON.parse(await input.files[0].text());
          if(!old||typeof old!=='object'||Array.isArray(old)||!keys.some(k=>Object.hasOwn(old,k))||Object.values(old).some(v=>typeof v!=='string'))throw Error();
          const diff=keys.filter(k=>old[k]!==az[k]);
          add(changes,'span',diff.length+' yeni və ya dəyişmiş mətn · '+Object.keys(old).filter(k=>!(k in az)).length+' silinmiş açar ');
          if(diff.length)download(changes,'az-changes.json',Object.fromEntries(diff.map(k=>[k,az[k]])));else add(changes,'p','Seçilən fayl cari az.json ilə eynidir. Son yeniləmədə əlavə olunan açarlar yuxarıdakı bölmədədir.')
        }catch{changes.textContent='JSON faylını yoxlayın.'}
      };
      await Promise.all(Array.from({length:4},check));done=true;
    }catch{q('.lstats').textContent='Lüğətləri oxumaq mümkün olmadı. “Yenilə” düyməsini basın.'}
    finally{loading=false;retry.disabled=false}
  }
})();
