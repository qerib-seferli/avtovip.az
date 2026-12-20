(() => {
  'use strict';
  const db=window.avtoDb;if(!db)return;const sb=db.client,$=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
  let me=null,profile=null,currentTab='dashboard';
  const loaded=new Set(), dirty=new Set(), scrollPositions=new Map(), states=new Map();
  const pageSize=50, pageState=id=>{if(!states.has(id))states.set(id,{page:0,version:0,cache:new Map()});return states.get(id)};
  const safeTerm=v=>String(v||'').replace(/[%_,()"'\\]/g,' ').trim();
  function pager(id,length,error=false){
    const state=pageState(id),section=$('[data-tab="'+id+'"]');
    let bar=section.querySelector('.admin-pager');
    if(!bar){bar=document.createElement('div');bar.className='admin-pager';section.querySelector('.admin-table-wrap').after(bar)}
    const en=lang()==='en',labels=({az:['Əvvəlki','Növbəti','Səhifə'],en:['Previous','Next','Page'],ru:['Назад','Далее','Страница'],tr:['Önceki','Sonraki','Sayfa'],ka:['წინა','შემდეგი','გვერდი']})[lang()]||['Previous','Next','Page'];
    bar.innerHTML='<span>'+labels[2]+' '+(state.page+1)+' · '+(length?state.page*50+1:0)+'–'+(length?state.page*50+Math.min(length,50):0)+'</span><div><button type="button" class="btn btn-outline btn-sm" data-prev '+(!state.page||error?'disabled':'')+'><i class="fa-solid fa-chevron-left"></i> '+labels[0]+'</button><button type="button" class="btn btn-outline btn-sm" data-next '+(length<=50||error?'disabled':'')+'>'+labels[1]+' <i class="fa-solid fa-chevron-right"></i></button></div>';
    bar.querySelector('[data-prev]').onclick=()=>{state.page--;state.reuse=true;loadTab(id)};
    bar.querySelector('[data-next]').onclick=()=>{state.page++;state.reuse=true;loadTab(id)};
  }
  async function pageFetch(id,query,key=''){
    const st=pageState(id),version=++st.version,offset=st.page*pageSize,cacheKey=key+'|'+st.page;
    const reuse=st.reuse;st.reuse=false;
    if(!reuse)st.cache.clear();
    let result=reuse&&st.cache.get(cacheKey);
    if(!result){result=await query(offset);if(!result.error){if(version===st.version)st.cache.set(cacheKey,result);if(st.cache.size>8)st.cache.delete(st.cache.keys().next().value)}}
    if(version!==st.version)return {stale:true};
    pager(id,result.data?.length||0,!!result.error);
    return {...result,data:result.data?.slice(0,pageSize),version};
  }
  function resetPage(id){const st=pageState(id);st.page=0;st.version++;st.cache.clear();loadTab(id)}
  Object.assign(window,{avAdminPageFetch:pageFetch,avAdminResetPage:resetPage,avAdminSafeTerm:safeTerm,avAdminPageCurrent:(id,version)=>pageState(id).version===version});
  const listingPage=(status,tier,term,offset)=>sb.rpc('vg_admin_listing_page',{p_status:status,p_tier:tier,p_query:term||'',p_offset:offset});
  const listingChange=(id,payload)=>sb.rpc('vg_admin_listing_change',{p_id:id,p_status:payload.status??null,p_reason:payload.rejection_reason??null,p_description:payload.description??null}).then(r=>({...r,data:r.data?{id:r.data}:null}));

  const lang=()=>localStorage.getItem('avtovip-lang')||'az';
  const TXT={
    az:{dashboard:'İdarəetmə paneli',listings:'Elanlar',users:'İstifadəçilər',stories:'Hekayələr',payments:'Ödənişlər',reports:'Şikayətlər',refresh:'Yenilə',approve:'Təsdiq et',reject:'Rədd et',delete:'Sil',sold:'Satılıb',verify:'Mavi tik ver',unverify:'Mavi tiki sil',block:'Blokla',unblock:'Aç',free:'Pulsuz',vip:'VIP',premium:'Premium',moderation:'Təsdiq gözləyən',active:'Aktiv',pending:'Gözləyir',confirmed:'Təsdiqləndi',cancel:'Ləğv et',reason:'Səbəb',confirm:'Təsdiq',paymentOk:'Ödənişin daxil olduğunu yoxlamısınız? Xidməti aktiv edək?',deleteAd:'Elanı birdəfəlik silək?',deleteStory:'Hekayəni silək?',rejectReason:'Rədd səbəbini yazın:',userUpdated:'İstifadəçi yeniləndi.',paymentApproved:'Ödəniş təsdiqləndi və xidmət aktivləşdirildi.',paymentRejected:'Sorğu rədd edildi.',genericPayment:'Ödəniş sorğusu',blueTick:'Mavi tik',wallet:'Balans artırma',noResult:'Nəticə yoxdur.'},
    en:{dashboard:'Control center',listings:'Listings',users:'Users',stories:'Stories',payments:'Payments',reports:'Reports',refresh:'Refresh',approve:'Approve',reject:'Reject',delete:'Delete',sold:'Sold',verify:'Verify account',unverify:'Remove verification',block:'Block',unblock:'Unblock',free:'Free',vip:'VIP',premium:'Premium',moderation:'Moderation',active:'Active',pending:'Pending',confirmed:'Approved',cancel:'Cancel',reason:'Reason',confirm:'Confirm',paymentOk:'Have you verified the payment? Activate the service?',deleteAd:'Delete this listing permanently?',deleteStory:'Delete this story?',rejectReason:'Enter rejection reason:',userUpdated:'User updated.',paymentApproved:'Payment approved and service activated.',paymentRejected:'Request rejected.',genericPayment:'Payment request',blueTick:'Verified badge',wallet:'Balance top-up',noResult:'No results.'},
    ru:{dashboard:'Панель управления',listings:'Объявления',users:'Пользователи',stories:'Истории',payments:'Платежи',reports:'Жалобы',refresh:'Обновить',approve:'Подтвердить',reject:'Отклонить',delete:'Удалить',sold:'Продано',verify:'Дать синюю галочку',unverify:'Убрать галочку',block:'Заблокировать',unblock:'Разблокировать',free:'Бесплатный',vip:'VIP',premium:'Premium',moderation:'Модерация',active:'Активный',pending:'Ожидает',confirmed:'Подтверждено',cancel:'Отмена',reason:'Причина',confirm:'Подтвердить',paymentOk:'Вы проверили поступление платежа? Активировать услугу?',deleteAd:'Удалить объявление навсегда?',deleteStory:'Удалить историю?',rejectReason:'Причина отклонения:',userUpdated:'Пользователь обновлён.',paymentApproved:'Платёж подтверждён, услуга активирована.',paymentRejected:'Запрос отклонён.',genericPayment:'Платёжный запрос',blueTick:'Синяя галочка',wallet:'Пополнение баланса',noResult:'Нет результатов.'},
    tr:{dashboard:'Yönetim paneli',listings:'İlanlar',users:'Kullanıcılar',stories:'Hikâyeler',payments:'Ödemeler',reports:'Şikâyetler',refresh:'Yenile',approve:'Onayla',reject:'Reddet',delete:'Sil',sold:'Satıldı',verify:'Mavi tik ver',unverify:'Mavi tiki kaldır',block:'Engelle',unblock:'Engeli kaldır',free:'Ücretsiz',vip:'VIP',premium:'Premium',moderation:'Moderasyon',active:'Aktif',pending:'Bekliyor',confirmed:'Onaylandı',cancel:'İptal',reason:'Neden',confirm:'Onayla',paymentOk:'Ödemenin geldiğini kontrol ettiniz mi? Hizmet etkinleştirilsin mi?',deleteAd:'İlan kalıcı olarak silinsin mi?',deleteStory:'Hikâye silinsin mi?',rejectReason:'Red nedeni:',userUpdated:'Kullanıcı güncellendi.',paymentApproved:'Ödeme onaylandı ve hizmet etkinleştirildi.',paymentRejected:'İstek reddedildi.',genericPayment:'Ödeme isteği',blueTick:'Mavi tik',wallet:'Bakiye yükleme',noResult:'Sonuç yok.'},
    ka:{dashboard:'მართვის პანელი',listings:'განცხადებები',users:'მომხმარებლები',stories:'ისტორიები',payments:'გადახდები',reports:'საჩივრები',refresh:'განახლება',approve:'დადასტურება',reject:'უარყოფა',delete:'წაშლა',sold:'გაყიდულია',verify:'ლურჯი ნიშანი',unverify:'ნიშნის მოხსნა',block:'დაბლოკვა',unblock:'განბლოკვა',free:'უფასო',vip:'VIP',premium:'Premium',moderation:'მოდერაცია',active:'აქტიური',pending:'მოლოდინი',confirmed:'დადასტურებულია',cancel:'გაუქმება',reason:'მიზეზი',confirm:'დადასტურება',paymentOk:'გადახდა გადაამოწმეთ? სერვისი გააქტიურდეს?',deleteAd:'განცხადება სამუდამოდ წაიშალოს?',deleteStory:'ისტორია წაიშალოს?',rejectReason:'უარყოფის მიზეზი:',userUpdated:'მომხმარებელი განახლდა.',paymentApproved:'გადახდა დადასტურდა და სერვისი გააქტიურდა.',paymentRejected:'მოთხოვნა უარყოფილია.',genericPayment:'გადახდის მოთხოვნა',blueTick:'ლურჯი ნიშანი',wallet:'ბალანსის შევსება',noResult:'შედეგი არ არის.'}
  };
  const extraCopy={
    az:['Məkanlar','Paylaşımlar','Hamısı','Sadə','Media','Bağla','Redaktə et','Oxu / bax','Həll edildi','Silinmə təsdiqlənmədi.','Qeyd silindi. Media təmizlənməsi başa çatmadı.','Əlaqə qurulur','Real-time aktivdir','Real-time bağlantısı kəsilib','Mesajlar','Məzmun','Şikayəti bağla','Qəbul statusu','Aktiv ödənişli məkanlar','Qiyməti dəyiş'],
    en:['Places','Posts','All','Standard','Media','Close','Edit','Open','Resolved','Deletion could not be confirmed.','Record deleted. Media cleanup did not complete.','Connecting','Realtime connected','Realtime disconnected','Messages','Content','Resolve report','Review status','Active paid places','Edit price'],
    ru:['Места','Публикации','Все','Обычные','Медиа','Закрыть','Изменить','Открыть','Решено','Удаление не подтверждено.','Запись удалена. Очистка медиа не завершена.','Подключение','Realtime подключён','Realtime отключён','Сообщения','Контент','Закрыть жалобу','Статус проверки','Активные платные места','Изменить цену'],
    tr:['Mekânlar','Gönderiler','Tümü','Standart','Medya','Kapat','Düzenle','Aç','Çözüldü','Silme doğrulanamadı.','Kayıt silindi. Medya temizliği tamamlanmadı.','Bağlanıyor','Canlı bağlantı açık','Canlı bağlantı kesildi','Mesajlar','İçerik','Şikâyeti kapat','İnceleme durumu','Aktif ücretli mekânlar','Fiyatı değiştir'],
    ka:['ადგილები','პოსტები','ყველა','სტანდარტული','მედია','დახურვა','რედაქტირება','გახსნა','მოგვარებულია','წაშლა ვერ დადასტურდა.','ჩანაწერი წაიშალა. მედიის გასუფთავება ვერ დასრულდა.','დაკავშირება','რეალურ დროში კავშირი ჩართულია','რეალურ დროში კავშირი გაწყდა','შეტყობინებები','შიგთავსი','საჩივრის დახურვა','განხილვის სტატუსი','აქტიური ფასიანი ადგილები','ფასის შეცვლა']
  };
  const extraKeys=['places','posts','all','standard','media','close','edit','open','resolved','deleteUnconfirmed','mediaCleanupError','connecting','connected','disconnected','messages','content','resolve','reviewStatus','paidPlaces','editPrice'];
  const T=k=>(extraCopy[lang()]||extraCopy.en)[extraKeys.indexOf(k)]||(TXT[lang()]||TXT.en)[k]||k,esc=(v='')=>String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const locale=()=>({az:'az-AZ',ru:'ru-RU',tr:'tr-TR',ka:'ka-GE',en:'en-US'})[lang()]||'en-US',date=v=>v?new Intl.DateTimeFormat(locale(),{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(v)):'-',money=(v,c='AZN')=>{try{return new Intl.NumberFormat(locale(),{style:'currency',currency:c,maximumFractionDigits:2}).format(Number(v||0))}catch{return `${v} ${c}`} };
  function toast(msg,type='info'){let st=$('#toastStack');const n=document.createElement('div');n.className=`toast ${type}`;n.textContent=msg;st.append(n);setTimeout(()=>n.remove(),3200)}
  function dialog({title='',message='',input=false,value='',danger=false}={}){
    return new Promise(resolve=>{
      const root=$('#adminDialogRoot');if(root.querySelector('dialog')){resolve(null);return}
      const d=document.createElement('dialog');d.className='admin-dialog';d.setAttribute('aria-labelledby','vg-dialog-title');
      d.innerHTML=`<div class="vg-dialog-symbol ${danger?'danger':''}"><i class="fa-solid ${danger?'fa-triangle-exclamation':'fa-circle-question'}"></i></div><h3 id="vg-dialog-title">${esc(title||T('confirm'))}</h3><p>${esc(message)}</p>${input?input==='datetime-local'?`<input type="datetime-local" aria-label="${esc(message)}" value="${esc(value)}">`:`<textarea aria-label="${esc(message)}" rows="3">${esc(value)}</textarea>`:''}<div class="vg-dialog-actions"><button type="button" class="btn btn-outline" data-cancel>${T('cancel')}</button><button type="button" class="btn ${danger?'btn-danger':'btn-success'}" data-ok>${T('confirm')}</button></div>`;
      const focus=document.activeElement,field=d.querySelector('textarea,input');let result=null;
      d.querySelector('[data-cancel]').onclick=()=>d.close();
      d.querySelector('[data-ok]').onclick=()=>{if(field&&!field.reportValidity())return;result=input?field.value:true;d.close()};
      d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
      d.addEventListener('close',()=>{d.remove();focus?.focus?.();resolve(result)},{once:true});
      root.append(d);d.showModal();(field||d.querySelector('[data-cancel]')).focus();
    });
  }
  const editContent=async({table,id,field,value})=>{
    const next=await dialog({title:T('edit'),message:T('content'),input:true,value:value||''});
    if(next===null)return false;
    const valueToSave=table==='stories'?next.trim().slice(0,50):next.trim();
    const result=table==='elanlar'?await listingChange(id,{description:valueToSave}):await sb.from(table).update({[field]:valueToSave}).eq('id',id).select('id').maybeSingle();
    if(result.error||!result.data){toast(result.error?.message||T('noResult'),'error');return false}
    toast(T('confirmed'),'success');return true;
  };
  const localizedStatus=value=>{
    const keys={pending:'pending',approved:'active',active:'active',sold:'sold',rejected:'reject',resolved:'resolved',open:'open',suspended:'block'};
    return keys[value]?T(keys[value]):String(value||'—');
  };
  const NAV=[['dashboard','fa-chart-pie','dashboard'],['listings','fa-car','listings'],['users','fa-users','users'],['stories','fa-circle-play','stories'],['places','fa-location-dot','places'],['posts','fa-images','posts'],['payments','fa-credit-card','payments'],['reports','fa-flag','reports'],['languages','fa-language','languages'],['studio','fa-layer-group','VelozaGo Studio'],['logo','fa-icons','Loqo yoxlama']];
  function renderNav(){const h=NAV.map(([id,ic,key])=>`<button type="button" data-admin-tab="${id}" aria-pressed="${id===currentTab}" class="${id===currentTab?'active':''}"><i class="fa-solid ${ic}" aria-hidden="true"></i><span>${key==='languages'?'Dil idarəetməsi':key==='Loqo yoxlama'?({az:'Loqo yoxlama',en:'Logo review',ru:'Проверка логотипов',tr:'Logo kontrolü',ka:'ლოგოების შემოწმება'}[lang()]||key):T(key)}</span></button>`).join('');$('#adminNav').innerHTML=h;$('#adminMobileNav').innerHTML=h;$$('[data-admin-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.adminTab))}
  function showTab(id){if(id===currentTab&&loaded.has(id)&&!dirty.has(id))return;scrollPositions.set(currentTab,window.scrollY);currentTab=id;$$('.admin-tab').forEach(x=>x.classList.toggle('active',x.dataset.tab===id));renderNav();window.scrollTo(0,scrollPositions.get(id)||0);if(!loaded.has(id)||dirty.has(id))loadTab(id)}
  function translateStatic(){document.documentElement.lang=lang();
    const l=lang(),dict={
      en:{'İdarəetmə paneli':'Control center','VelozaGo real-time göstəriciləri':'VelozaGo real-time metrics','Son moderasiya növbəsi':'Latest moderation queue','Elanlar':'Listings','İstifadəçilər':'Users','Hekayələr':'Stories','Ödəniş sorğuları':'Payments','Şikayətlər':'Reports','Yenilə':'Refresh','Elan':'Listing','Qiymət':'Price','Satıcı':'Seller','Status':'Status','Tarix':'Date','Əməliyyat':'Action','İstifadəçi':'User','Telefon':'Phone','Rol / Paket':'Role / Plan','Etibar':'Trust','Media':'Media','Baxış':'Views','Bitmə':'Expires','Xidmət':'Service','Məbləğ':'Amount','Üsul':'Method','Səbəb':'Reason','Moderasiya':'Moderation','Aktiv':'Active','Rədd':'Rejected','Satılıb':'Sold','Hamısı':'All','Gözləyən':'Pending','Təsdiqlənən':'Approved'},
      ru:{'İdarəetmə paneli':'Панель управления','VelozaGo real-time göstəriciləri':'Показатели VelozaGo в реальном времени','Son moderasiya növbəsi':'Последняя очередь модерации','Elanlar':'Объявления','İstifadəçilər':'Пользователи','Hekayələr':'Истории','Ödəniş sorğuları':'Платежи','Şikayətlər':'Жалобы','Yenilə':'Обновить','Elan':'Объявление','Qiymət':'Цена','Satıcı':'Продавец','Status':'Статус','Tarix':'Дата','Əməliyyat':'Действие','İstifadəçi':'Пользователь','Telefon':'Телефон','Rol / Paket':'Роль / Тариф','Etibar':'Доверие','Media':'Медиа','Baxış':'Просмотры','Bitmə':'Истекает','Xidmət':'Услуга','Məbləğ':'Сумма','Üsul':'Способ','Səbəb':'Причина','Moderasiya':'Модерация','Aktiv':'Активные','Rədd':'Отклонено','Satılıb':'Продано','Hamısı':'Все','Gözləyən':'Ожидают','Təsdiqlənən':'Подтверждено'},
      tr:{'İdarəetmə paneli':'Yönetim paneli','VelozaGo real-time göstəriciləri':'VelozaGo anlık göstergeleri','Son moderasiya növbəsi':'Son moderasyon sırası','Elanlar':'İlanlar','İstifadəçilər':'Kullanıcılar','Hekayələr':'Hikâyeler','Ödəniş sorğuları':'Ödemeler','Şikayətlər':'Şikâyetler','Yenilə':'Yenile','Elan':'İlan','Qiymət':'Fiyat','Satıcı':'Satıcı','Status':'Durum','Tarix':'Tarih','Əməliyyat':'İşlem','İstifadəçi':'Kullanıcı','Telefon':'Telefon','Rol / Paket':'Rol / Paket','Etibar':'Güven','Media':'Medya','Baxış':'Görüntüleme','Bitmə':'Bitiş','Xidmət':'Hizmet','Məbləğ':'Tutar','Üsul':'Yöntem','Səbəb':'Neden','Moderasiya':'Moderasyon','Aktiv':'Aktif','Rədd':'Reddedildi','Satılıb':'Satıldı','Hamısı':'Tümü','Gözləyən':'Bekleyen','Təsdiqlənən':'Onaylandı'},
      ka:{'İdarəetmə paneli':'მართვის პანელი','VelozaGo real-time göstəriciləri':'VelozaGo რეალურ დროში','Son moderasiya növbəsi':'მოდერაციის ბოლო რიგი','Elanlar':'განცხადებები','İstifadəçilər':'მომხმარებლები','Hekayələr':'ისტორიები','Ödəniş sorğuları':'გადახდები','Şikayətlər':'საჩივრები','Yenilə':'განახლება','Elan':'განცხადება','Qiymət':'ფასი','Satıcı':'გამყიდველი','Status':'სტატუსი','Tarix':'თარიღი','Əməliyyat':'ქმედება','İstifadəçi':'მომხმარებელი','Telefon':'ტელეფონი','Rol / Paket':'როლი / პაკეტი','Etibar':'ნდობა','Media':'მედია','Baxış':'ნახვები','Bitmə':'დასრულება','Xidmət':'სერვისი','Məbləğ':'თანხა','Üsul':'მეთოდი','Səbəb':'მიზეზი','Moderasiya':'მოდერაცია','Aktiv':'აქტიური','Rədd':'უარყოფილი','Satılıb':'გაყიდულია','Hamısı':'ყველა','Gözləyən':'მოლოდინი','Təsdiqlənən':'დადასტურებული'}
    }[l]||{};
    const labels=['Admin panel','Marketplace idarəetməsi','Admin hesabı yoxlanılır...','Məkanlar','Bütün məkanlar, sahiblər, aylıq gəlir və ölkə qiymətləri.','Dayandırılıb','Bloklanıb','Müddəti bitib','Məkan','Sahib','Ölkə / şəhər','Aylıq','Ölkə qiymətləri','+ Ölkə qiyməti','Rol / Paket','Bitmə','Üsul'];
    const translated={
      en:['Admin panel','Marketplace management','Checking admin access…','Places','Places, owners, monthly prices and rates by country.','Paused','Suspended','Expired','Place','Owner','Country / city','Monthly','Country rates','+ Add rate','Role / plan','Expires','Method'],
      ru:['Панель администратора','Управление платформой','Проверка доступа…','Места','Места, владельцы, ежемесячные цены и тарифы по странам.','Приостановлено','Заблокировано','Истекло','Место','Владелец','Страна / город','В месяц','Тарифы по странам','+ Добавить тариф','Роль / тариф','Истекает','Способ'],
      tr:['Yönetici paneli','Platform yönetimi','Yönetici erişimi kontrol ediliyor…','Mekânlar','Mekânlar, sahipler, aylık fiyatlar ve ülke tarifeleri.','Duraklatıldı','Askıya alındı','Süresi doldu','Mekân','Sahip','Ülke / şehir','Aylık','Ülke tarifeleri','+ Tarife ekle','Rol / paket','Bitiş','Yöntem'],
      ka:['ადმინისტრატორის პანელი','პლატფორმის მართვა','მოწმდება ადმინისტრატორის წვდომა…','ადგილები','ადგილები, მფლობელები, თვიური ფასები და ქვეყნების ტარიფები.','შეჩერებულია','დაბლოკილია','ვადა ამოიწურა','ადგილი','მფლობელი','ქვეყანა / ქალაქი','თვიური','ქვეყნების ტარიფები','+ ტარიფის დამატება','როლი / პაკეტი','ვადა','მეთოდი']
    }[l];
    if(translated)labels.forEach((label,i)=>dict[label]=translated[i]);
    const walletOption=$('#paymentStatus option[value=wallet]');if(walletOption)walletOption.textContent=panelText(6);
    const siteLabel=$('#adminSiteLabel');
    if(siteLabel){siteLabel.textContent=({az:'Sayta bax',en:'View site',ru:'На сайт',tr:'Siteye git',ka:'საიტზე გადასვლა'})[l]||'View site';siteLabel.parentElement.setAttribute('aria-label',siteLabel.textContent)}
    const placeSearch=$('#placeAdminSearch');
    if(placeSearch)placeSearch.placeholder=({az:'Məkan, şəhər, ölkə…',en:'Place, city, country…',ru:'Место, город, страна…',tr:'Mekân, şehir, ülke…',ka:'ადგილი, ქალაქი, ქვეყანა…'})[l]||'';
    $$('h1,h2,h3,p,button,a,option,th,strong,small,#adminGate').forEach(el=>{if(el.children.length)return;const raw=el.dataset.adminOriginal||(el.dataset.adminOriginal=el.textContent.trim());if(el.dataset.adminKey)el.textContent=T(el.dataset.adminKey);else if(el.hasAttribute('data-refresh'))el.textContent=T('refresh');else el.textContent=dict[raw]||raw});
    $('#listingSearch')?.setAttribute('placeholder',l==='ru'?'Марка, модель, телефон, VIN...':l==='en'?'Make, model, phone, VIN...':l==='tr'?'Marka, model, telefon, VIN...':l==='ka'?'ბრენდი, მოდელი, ტელეფონი, VIN...':'Marka, model, telefon, VIN...');$('#userSearch')?.setAttribute('placeholder',l==='ru'?'Имя, email, телефон...':l==='en'?'Name, email, phone...':l==='tr'?'Ad, e-posta, telefon...':l==='ka'?'სახელი, ელფოსტა, ტელეფონი...':'Ad, email, telefon...')
  }
  const panelCopy={
    az:['Loqo','Qalereya','Məkana bax','Açıq','Elanı rədd et','Şikayət edən','Balans əməliyyatları','Təsdiqlənmiş','İstifadəçi','Diler','Admin','Ünvan','İş saatları'],
    en:['Logo','Gallery','View place','Open','Reject listing','Reporter','Wallet activity','Approved','User','Dealer','Admin','Address','Hours'],
    ru:['Логотип','Галерея','Открыть место','Открыта','Отклонить объявление','Автор жалобы','Операции по балансу','Подтверждено','Пользователь','Дилер','Администратор','Адрес','Часы работы'],
    tr:['Logo','Galeri','Mekânı gör','Açık','İlanı reddet','Şikâyet eden','Bakiye işlemleri','Onaylanan','Kullanıcı','Bayi','Yönetici','Adres','Çalışma saatleri'],
    ka:['ლოგო','გალერეა','ადგილის ნახვა','ღია','განცხადების უარყოფა','მომჩივანი','ბალანსის ოპერაციები','დადასტურებული','მომხმარებელი','დილერი','ადმინისტრატორი','მისამართი','სამუშაო საათები']
  };
  const panelText=index=>(panelCopy[lang()]||panelCopy.en)[index];
  const avatar=user=>`<img class="admin-person-avatar" src="${esc(user.avatar_url||'../assets/img/brand/icon-192.png')}" alt="" loading="lazy">`;
  async function usersById(ids){
    const unique=[...new Set(ids.filter(Boolean))], people=new Map();
    for(let index=0;index<unique.length;index+=80){
      const {data}=await sb.from('users').select('id,name,surname,email,avatar_url,is_verified,membership_tier,membership_expires_at,vg_verified_until,vg_dealer_verified,vg_seller_verified').in('id',unique.slice(index,index+80));
      (data||[]).forEach(user=>people.set(user.id,user));
    }
    return people;
  }
  function adminBadges(u={}){u=u||{};const tier=(!u.membership_expires_at||Date.parse(u.membership_expires_at)>Date.now())?u.membership_tier:'free';const img=(file,title)=>`<img class="admin-identity-badge" src="../assets/img/identity/${file}" title="${esc(title)}" alt="${esc(title)}">`;return (u.is_verified&&(!u.vg_verified_until||Date.parse(u.vg_verified_until)>Date.now())?img('mavi-tik-16x16.svg','Mavi tik'):'')+(tier==='vip'?img('vip-frame.webp','VIP'):tier==='premium'?img('premium-frame.webp','Premium'):tier==='dealer'?(u.vg_dealer_verified?img('velozago-verified-dealer.webp','Təsdiqlənmiş diler'):'<span class="admin-tier-label">Diler</span>'):'')+(u.vg_seller_verified&&u.is_verified?'<i class="fa-solid fa-circle-check admin-seller-check" title="Təsdiqlənmiş satıcı"></i>':'')}
  window.avAdminBadges=adminBadges;
  function profileLink(user={},id=user.id){
    const label=[user.name,user.surname].filter(Boolean).join(' ')||user.email||id||'—';
    return id?`<a class="admin-record-link admin-person" href="../user.html?id=${encodeURIComponent(id)}">${avatar(user)}<span><strong>${esc(label)}</strong>${adminBadges(user)} </span></a>`:esc(label);
  }
  const r2Private=/^https:\/\/avtovip-media-api\.seferovqerib09\.workers\.dev\/v1\/media\/[a-f0-9-]{36}$/i;
  const mediaButton=(url,video=false,poster='')=>{
    if(!url)return '—';
    const privateSource=r2Private.test(url);
    const still=/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(poster)?poster:'';
    const thumb=still?`<img src="${esc(still)}" alt="" loading="lazy">`:privateSource?`<span data-private-thumb="${esc(url)}"></span>`:video?`<video src="${esc(url)}#t=0.1" muted playsinline preload="metadata"></video>`:`<img src="${esc(url)}" alt="" loading="lazy">`;
    return `<button type="button" class="admin-media-button admin-media-round" data-preview-url="${esc(url)}" data-preview-video="${video?'1':'0'}" aria-label="${T('media')}">${thumb}${video?'<i class="fa-solid fa-play" aria-hidden="true"></i>':''}</button>`;
  };
  const thumbObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const node=entry.target;
      thumbObserver.unobserve(node);
      db.privateR2ObjectUrl(node.dataset.privateThumb).then(url=>{
        if(!node.isConnected){URL.revokeObjectURL(url);return}
        const video=node.parentElement.dataset.previewVideo==='1';
        const media=document.createElement(video?'video':'img');
        if(video){media.muted=true;media.playsInline=true}
        else media.alt='';
        media.addEventListener(video?'loadeddata':'load',()=>URL.revokeObjectURL(url),{once:true});
        media.addEventListener('error',()=>URL.revokeObjectURL(url),{once:true});
        media.src=video?url+'#t=0.1':url;
        node.replaceWith(media);
      }).catch(()=>{node.textContent='—'});
    }
  });
  const observeThumbs=root=>root.querySelectorAll('[data-private-thumb]').forEach(node=>thumbObserver.observe(node));
  async function openMedia(button){
    const raw=button.dataset.previewUrl;
    const url=new URL(raw,location.href);
    if(!['https:','http:'].includes(url.protocol))return;
    const preview=document.createElement('dialog');
    preview.className='admin-media-dialog panel';
    preview.innerHTML=`<form method="dialog"><button class="btn btn-outline btn-sm" aria-label="${T('close')}">×</button></form><p role="status">${T('connecting')}</p>`;
    document.body.append(preview);
    let objectUrl;
    preview.addEventListener('close',()=>{
      preview.remove();
      if(objectUrl)URL.revokeObjectURL(objectUrl);
    },{once:true});
    preview.showModal();
    try{
      if(r2Private.test(raw))objectUrl=await db.privateR2ObjectUrl(raw);
      if(!preview.open){if(objectUrl)URL.revokeObjectURL(objectUrl);return}
      const video=button.dataset.previewVideo==='1';
      const media=document.createElement(video?'video':'img');
      if(video){media.controls=true;media.playsInline=true;media.preload='metadata'}
      else media.alt=T('media');
      media.src=objectUrl||url.href;
      const status=preview.querySelector('[role="status"]');
      media.addEventListener('error',()=>{status.hidden=false;status.textContent=T('noResult')},{once:true});
      status.hidden=true;
      preview.append(media);
    }catch(error){preview.querySelector('[role="status"]').textContent=error.message}
  }
  function paintStatus(){
    const host=$('#dashboardHealth');
    if(!host)return;
    const state=document.body.dataset.realtime;
    host.innerHTML=`<div><span class="admin-health-dot" data-connected="${state==='on'}"></span><strong>${T(state==='on'?'connected':state==='retry'?'disconnected':'connecting')}</strong></div>`;
  }
  async function deleteContent({table,id,columns,bucket,urls,kind}){
    const {data,error}=table==='elanlar'?await sb.rpc('vg_admin_listing_delete',{p_id:id}):await sb.from(table).delete().eq('id',id).select(columns);
    if(error||!data?.length){toast(error?.message||T('deleteUnconfirmed'),'error');return false}
    try{await db.removeUrls(bucket,urls(data[0]),typeof kind==='function'?kind(data[0]):kind,id)}
    catch(error){toast(T('mediaCleanupError')+' '+error.message,'error');return true}
    toast(T('confirmed'),'success');
    return true;
  }
  Object.assign(window,{avAdminT:T,avAdminPanelText:panelText,avAdminObserveThumbs:observeThumbs,avAdminToast:toast,avAdminProfile:profileLink,avAdminMedia:mediaButton,avAdminDelete:deleteContent,avAdminEdit:editContent,avAdminStatus:localizedStatus});
  document.addEventListener('click',event=>{
    const preview=event.target.closest('[data-preview-url]');
    if(preview&&me)openMedia(preview).catch(error=>toast(error.message,'error'));
  });
  window.avAdminDialog=dialog;
  async function loadDashboard(){
    const [listingCounts,u,s,pay,rep,vip,premium,posts,msgs,verify,appeals]=await Promise.all([
      sb.rpc('vg_admin_listing_counts'),sb.from('users').select('*',{count:'exact',head:true}),sb.from('stories').select('id',{count:'exact',head:true}).eq('status','active').gt('expires_at',new Date().toISOString()),sb.from('payment_requests').select('*',{count:'exact',head:true}).eq('status','pending'),sb.from('listing_reports').select('*',{count:'exact',head:true}).eq('status','open'),sb.from('users').select('*',{count:'exact',head:true}).eq('membership_tier','vip'),sb.from('users').select('*',{count:'exact',head:true}).eq('membership_tier','premium'),sb.from('posts').select('*',{count:'exact',head:true}),sb.from('messages').select('*',{count:'exact',head:true}),sb.from('vg_service_orders').select('id',{count:'exact',head:true}).eq('service','verified').eq('status','pending'),sb.from('vg_block_appeals').select('id',{count:'exact',head:true}).eq('status','pending')
    ]);
    const metric=result=>result.error?'—':result.count??0;const counts=listingCounts.data||{},p={count:counts.pending,error:listingCounts.error},a={count:counts.approved,error:listingCounts.error},sold={count:counts.sold,error:listingCounts.error};
    const stats=[[metric(p),T('moderation'),'fa-hourglass-half','listings','pending'],[metric(a),T('active'),'fa-car-side','listings','approved'],[metric(sold),T('sold'),'fa-circle-check','listings','sold'],[metric(u),T('users'),'fa-users','users'],[metric(s),T('stories'),'fa-circle-play','stories'],[metric(pay),T('payments'),'fa-credit-card','payments'],[metric(rep),T('reports'),'fa-flag','reports'],[vip.error||premium.error?'—':vip.count+premium.count,'VIP / Premium','fa-crown','users'],[metric(posts),T('posts'),'fa-images','posts'],[metric(msgs),T('messages'),'fa-comments',''],[metric(verify),'Mavi tik müraciətləri','fa-circle-check','payments-verify'],[metric(appeals),'Blok müraciətləri','fa-envelope','users-appeals']];
    $('#adminStats').innerHTML=stats.map(([count,label,icon,tab,status])=>{const tag=tab?'button':'div';return `<${tag} ${tab?`type="button" data-stat-tab="${tab}" data-status="${status||''}"`:''} class="admin-stat panel">${tab==='payments-verify'?'<img class="vg-dashboard-verify" src="../assets/img/identity/mavi-tik-48x48.svg" alt="">':`<i class="fa-solid ${icon}" aria-hidden="true"></i>`}<div><strong>${count}</strong><span>${label}</span></div></${tag}>`}).join('');
    $$('[data-stat-tab]').forEach(button=>button.onclick=()=>{
      if(button.dataset.status){$('#listingStatusFilter').value=button.dataset.status;pageState('listings').page=0;dirty.add('listings')}
      if(button.dataset.statTab==='users-appeals'){showTab('users');setTimeout(()=>document.getElementById('vgAppeals')?.scrollIntoView({block:'start'}),300);return}if(button.dataset.statTab==='payments-verify'){showTab('payments');window.vgAdminPlans?.openVerification();return}showTab(button.dataset.statTab);
    });
    const [{data:pending},{data:users},{data:payments}]=await Promise.all([listingPage('pending','all','',0).then(r=>({...r,data:r.data?.slice(0,5)})),sb.from('users').select('id,name,surname,email,created_at,status,is_verified,avatar_url,membership_tier,membership_expires_at,vg_verified_until,vg_dealer_verified,vg_seller_verified').order('created_at',{ascending:false}).limit(5),sb.from('payment_requests').select('id,target_type,amount,currency,status,created_at').order('created_at',{ascending:false}).limit(5)]);
    $('#dashboardPending').innerHTML=(pending||[]).map(x=>`<div class="admin-activity"><a href="../elan.html?id=${x.id}" target="_blank"><strong>${esc(x.brand)} ${esc(x.model)}</strong> ${x.year||''}</a><span>${date(x.created_at)}</span></div>`).join('')||`<div class="muted">${T('noResult')}</div>`;
    $('#dashboardUsers').innerHTML=(users||[]).map(x=>`<div class="admin-activity"><div>${profileLink(x)}<small>${esc(localizedStatus(x.status||'active'))}</small></div><span>${date(x.created_at)}</span></div>`).join('')||`<div class="muted">${T('noResult')}</div>`;
    $('#dashboardPayments').innerHTML=(payments||[]).map(x=>`<div class="admin-activity"><div><strong>${esc(serviceLabel(x.target_type))}</strong><small>${money(x.amount,x.currency)}</small></div><span class="status-pill ${esc(x.status)}">${esc(localizedStatus(x.status))}</span></div>`).join('')||`<div class="muted">${T('noResult')}</div>`;
    paintStatus();
  }
  async function loadListings(){window.vgAdminPlans?.moderation();const status=$('#listingStatusFilter')?.value||'approved',search=$('#listingSearch')?.value.trim(),tier=$('#listingTierFilter').value;
    const {data,error,stale,version}=await pageFetch('listings',offset=>listingPage(status,tier,search,offset),JSON.stringify([status,tier,search]));if(stale)return;const body=$('#adminListings');if(error){body.innerHTML=`<tr><td colspan="6">${esc(error.message)}</td></tr>`;return}const sellers=await usersById((data||[]).map(row=>row.user_id));if(version!==pageState('listings').version)return;body.innerHTML=(data||[]).map(x=>`<tr><td><div class="admin-media-text">${mediaButton(x.image_urls?.[0])}<div><a target="_blank" href="../elan.html?id=${x.id}"><strong>${esc(x.brand)} ${esc(x.model)}</strong> ${x.year||''}</a><div class="tiny vg-tier-label ${x.is_premium?'premium':x.is_vip?'vip':''}">${esc(x.is_premium?'Premium':x.is_vip?'VIP':T('standard'))}${x.is_premium&&x.premium_until?' · '+date(x.premium_until):x.is_vip&&x.vip_until?' · '+date(x.vip_until):''}</div></div></div></td><td>${money(x.price,x.currency)}</td><td>${profileLink(sellers.get(x.user_id),x.user_id)}<div class="tiny muted">${esc(x.phone||'')}</div></td><td><span class="status-pill ${x.status}">${esc(localizedStatus(x.status))}</span></td><td>${date(x.created_at)}</td><td><div class="action-row">${x.status!=='approved'?`<button class="btn btn-success btn-sm" data-approve="${x.id}">${T('approve')}</button>`:''}${x.status!=='rejected'?`<button class="btn btn-outline btn-sm" data-reject="${x.id}">${T('reject')}</button>`:''}<button class="btn btn-outline btn-sm" data-edit-listing="${x.id}">${T('edit')}</button><button class="btn btn-danger btn-sm" data-delete="${x.id}">${T('delete')}</button></div></td></tr>`).join('')||`<tr><td colspan="6">${T('noResult')}</td></tr>`;observeThumbs(body);bindListingActions();
    const byId=new Map((data||[]).map(row=>[row.id,row]));
    $$('[data-edit-listing]',body).forEach(button=>button.onclick=async()=>{
      const row=byId.get(button.dataset.editListing);
      if(await editContent({table:'elanlar',id:row.id,field:'description',value:row.description}))loadListings();
    });
  }
  function bindListingActions(){$$('[data-approve]').forEach(b=>b.onclick=()=>listingUpdate(b.dataset.approve,{status:'approved',rejection_reason:''}));$$('[data-reject]').forEach(b=>b.onclick=async()=>{const reason=await dialog({title:T('reason'),message:T('rejectReason'),input:true,value:''});if(reason!==null)listingUpdate(b.dataset.reject,{status:'rejected',rejection_reason:reason})});$$('[data-delete]').forEach(b=>b.onclick=async()=>{if(!await dialog({message:T('deleteAd'),danger:true}))return;if(await deleteContent({table:'elanlar',id:b.dataset.delete,columns:'id,image_urls,video_url',bucket:'elan-images',urls:row=>[...(row.image_urls||[]),row.video_url],kind:'listing'}))loadListings()})}
  async function listingUpdate(id,payload){const {data,error}=await listingChange(id,payload);if(error||!data)toast(error?.message||T('noResult'),'error');else{toast(T('confirmed'),'success');loadListings();loadDashboard()}}
  async function loadAppeals(){const table=$('#adminUsers');if(!table)return;let host=$('#vgAppeals');if(!host){host=document.createElement('section');host.id='vgAppeals';host.className='panel panel-pad vg-appeals';table.closest('.admin-table-wrap').before(host)}const r=await sb.from('vg_block_appeals').select('*',{count:'exact'}).eq('status','pending').order('created_at',{ascending:false}).limit(50);if(r.error){host.textContent=r.error.message;return}const people=await usersById((r.data||[]).map(x=>x.user_id));host.innerHTML='<h3>Bloklanan hesabların müraciətləri ('+(r.count??r.data.length)+')</h3>'+((r.data||[]).map(x=>`<article class="vg-appeal-row">${profileLink(people.get(x.user_id),x.user_id)}<small>${date(x.created_at)}</small><p>${esc(x.body)}</p><div class="action-row"><button class="btn btn-success btn-sm" data-appeal="${x.id}" data-open="true">Blokdan çıxar</button><button class="btn btn-outline btn-sm" data-appeal="${x.id}" data-open="false">Rədd et</button></div></article>`).join('')||'<p class="muted">Yeni müraciət yoxdur.</p>');host.onclick=async e=>{const b=e.target.closest('[data-appeal]');if(!b||!await dialog({message:b.dataset.open==='true'?'Hesab blokdan çıxarılsın?':'Müraciət rədd edilsin?'}))return;b.disabled=true;const r=await sb.rpc('vg_review_block_appeal',{p_id:b.dataset.appeal,p_unblock:b.dataset.open==='true'});if(r.error){toast(r.error.message,'error');b.disabled=false}else{loadUsers();loadDashboard()}}}
  async function loadUsers(){loadAppeals();const search=safeTerm($('#userSearch')?.value);let q=sb.from('users').select('id,name,surname,email,phone,avatar_url,role,membership_tier,trust_score,status,is_verified,vg_dealer_verified,vg_seller_verified,membership_expires_at,vg_verified_until').order('created_at',{ascending:false}).order('id',{ascending:false});if(search)q=q.or(`name.ilike.%${search}%,surname.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`);const {data,error,stale}=await pageFetch('users',offset=>q.range(offset,offset+50),search);if(stale)return;const body=$('#adminUsers');if(error){body.innerHTML=`<tr><td colspan="6">${esc(error.message)}</td></tr>`;return}body.innerHTML=(data||[]).map(u=>`<tr><td><div class="admin-user-identity"><div>${profileLink(u)}<div class="tiny muted">${esc(u.email||'')}</div></div></div></td><td>${esc(u.phone||'-')}</td><td><div class="member-admin-controls"><select data-role-user="${u.id}" ${u.email?.toLowerCase()==='huseyn@avtovip.az'?'disabled':''}><option value="user" ${u.role==='user'?'selected':''}>${panelText(8)}</option><option value="admin" ${u.role==='admin'?'selected':''}>${panelText(10)}</option></select><select data-tier-user="${u.id}"><option value="free" ${u.membership_tier==='free'||!u.membership_tier?'selected':''}>${T('free')}</option><option value="vip" ${u.membership_tier==='vip'?'selected':''}>VIP</option><option value="premium" ${u.membership_tier==='premium'?'selected':''}>Premium</option><option value="dealer" ${u.membership_tier==='dealer'?'selected':''}>Diler</option></select></div></td><td><input class="search-input" style="width:68px" type="number" min="0" max="100" value="${u.trust_score??50}" data-trust-user="${u.id}"></td><td><span class="status-pill ${u.status==='active'?'approved':'rejected'}">${esc(u.status)}</span></td><td><div class="action-row"><button class="btn btn-outline btn-sm" data-verify-user="${u.id}" data-value="${!u.is_verified}">${u.is_verified?T('unverify'):T('verify')}</button>${u.membership_tier==='dealer'?`<button class="btn btn-outline btn-sm" data-dealer-verify="${u.id}" data-value="${!u.vg_dealer_verified}">${u.vg_dealer_verified?'Diler təsdiqini sil':'Dileri təsdiqlə'}</button>`:u.membership_tier==='premium'?`<button class="btn btn-outline btn-sm" data-seller-verify="${u.id}" data-value="${!u.vg_seller_verified}">${u.vg_seller_verified?'Satıcı təsdiqini sil':'Satıcını təsdiqlə'}</button>`:''}${u.email?.toLowerCase()!=='huseyn@avtovip.az'?`<button class="btn ${u.status==='active'?'btn-danger':'btn-success'} btn-sm" data-status-user="${u.id}" data-value="${u.status==='active'?'blocked':'active'}">${u.status==='active'?T('block'):T('unblock')}</button>`:''}</div></td></tr>`).join('')||`<tr><td colspan="6">${T('noResult')}</td></tr>`;bindUserActions()}
  function bindUserActions(){$$('[data-dealer-verify],[data-seller-verify]').forEach(b=>b.onclick=async()=>{const isDealer=!!b.dataset.dealerVerify,yes=b.dataset.value==='true';if(!await dialog({message:yes?'Sahibin şəxsiyyətini və '+(isDealer?'diler biznesini':'satıcı məlumatlarını')+' yoxladığınızı təsdiqləyin.':'Təsdiq ləğv edilsin?'}))return;userUpdate(b.dataset.dealerVerify||b.dataset.sellerVerify,{[isDealer?'vg_dealer_verified':'vg_seller_verified']:yes})});$$('[data-role-user]').forEach(s=>s.onchange=()=>userUpdate(s.dataset.roleUser,{role:s.value}));$$('[data-tier-user]').forEach(s=>s.onchange=()=>userUpdate(s.dataset.tierUser,{membership_tier:s.value,membership_expires_at:s.value==='free'?null:new Date(Date.now()+30*86400000).toISOString()}));$$('[data-trust-user]').forEach(i=>i.onchange=()=>userUpdate(i.dataset.trustUser,{trust_score:Math.max(0,Math.min(100,Number(i.value)||0))}));$$('[data-verify-user]').forEach(b=>b.onclick=()=>userUpdate(b.dataset.verifyUser,{is_verified:b.dataset.value==='true',verified_at:b.dataset.value==='true'?new Date().toISOString():null,vg_verified_until:null}));$$('[data-status-user]').forEach(b=>b.onclick=()=>userUpdate(b.dataset.statusUser,{status:b.dataset.value}))}
  async function userUpdate(id,payload){const {data,error}=await sb.from('users').update(payload).eq('id',id).select('id').maybeSingle();if(error||!data)toast(error?.message||T('noResult'),'error');else{toast(T('userUpdated'),'success');loadUsers()}}
  async function loadStories(){let q=sb.from('stories').select('*').order('created_at',{ascending:false}).order('id',{ascending:false});const term=safeTerm($('#storySearch')?.value);if(term)q=q.ilike('caption','%'+term+'%');const {data,error,stale,version}=await pageFetch('stories',o=>q.range(o,o+50),term);if(stale)return;const body=$('#adminStories');if(error){body.innerHTML=`<tr><td colspan="6">${esc(error.message)}</td></tr>`;return}const ids=[...new Set((data||[]).map(x=>x.user_id))],map={};if(ids.length){const {data:u}=await sb.from('users').select('id,name,surname,email,is_verified,avatar_url,membership_tier,membership_expires_at,vg_verified_until,vg_dealer_verified,vg_seller_verified').in('id',ids);(u||[]).forEach(x=>map[x.id]=x)}const posters=ids.length?await sb.from('story_posters').select('story_id,poster').in('story_id',(data||[]).map(row=>row.id)):{data:[]};
    if(version!==pageState('stories').version)return;const frames=new Map((posters.data||[]).map(row=>[row.story_id,row.poster]));body.innerHTML=(data||[]).map(x=>{const u=map[x.user_id]||{};return `<tr><td>${mediaButton(x.media_url,String(x.media_type).startsWith('video'),frames.get(x.id))}</td><td>${profileLink(u,x.user_id)}</td><td><span class="status-pill ${x.status}">${esc(localizedStatus(x.status))}</span></td><td>${x.view_count||0}</td><td>${date(x.expires_at)}</td><td><div class="action-row">${x.status!=='active'?`<button class="btn btn-success btn-sm" data-activate-story="${x.id}">24s</button>`:''}<button class="btn btn-outline btn-sm" data-edit-story="${x.id}">${T('edit')}</button><button class="btn btn-danger btn-sm" data-delete-story="${x.id}">${T('delete')}</button></div></td></tr>`}).join('')||`<tr><td colspan="6">${T('noResult')}</td></tr>`;observeThumbs(body);const rows=new Map((data||[]).map(row=>[row.id,row]));$$('[data-edit-story]',body).forEach(button=>button.onclick=async()=>{
    const row=rows.get(button.dataset.editStory);
    if(await editContent({table:'stories',id:row.id,field:'caption',value:row.caption}))loadStories();
  });$$('[data-activate-story]').forEach(b=>b.onclick=()=>activateStory(b.dataset.activateStory));$$('[data-delete-story]').forEach(b=>b.onclick=async()=>{if(!await dialog({message:T('deleteStory'),danger:true}))return;if(await deleteContent({table:'stories',id:b.dataset.deleteStory,columns:'id,media_url',bucket:'story-media',urls:row=>[row.media_url],kind:'story'}))loadStories()})}
  async function activateStory(id,paymentId=null){const {error}=await sb.rpc('activate_story',{p_story_id:id,p_payment_request_id:paymentId});if(error)toast(error.message,'error');else{toast(T('confirmed'),'success');loadStories();loadPayments();loadDashboard()}}
  const serviceLabel=t=>({story:T('stories'),listing_vip:'VIP '+T('listings'),listing_premium:'Premium '+T('listings'),wallet_topup:T('wallet'),account_verified:T('blueTick'),account_vip:'VIP',account_premium:'Premium'}[t]||t);
  async function loadWalletActivity(){
    const body=$('#adminPayments');
    const {data,error,stale,version}=await pageFetch('payments',o=>sb.from('wallet_transactions').select('*').order('created_at',{ascending:false}).order('id',{ascending:false}).range(o,o+50),'wallet');if(stale)return;
    if(error){body.innerHTML=`<tr><td colspan="6">${esc(error.message)}</td></tr>`;return}
    const people=await usersById((data||[]).map(row=>row.user_id));
    if($('#paymentStatus').value!=='wallet'||version!==pageState('payments').version)return;
    body.innerHTML=(data||[]).map(row=>`<tr><td>${esc(row.description||panelText(6))}<div class="tiny muted">${date(row.created_at)}</div></td><td>${profileLink(people.get(row.user_id),row.user_id)}</td><td class="admin-money">${row.kind==='credit'?'+':row.kind==='debit'?'−':''}${row.currency?money(row.amount,row.currency)+' '+esc(row.currency):esc(row.amount)}</td><td>${T('wallet')}</td><td>—</td><td>—</td></tr>`).join('')||`<tr><td colspan="6">${T('noResult')}</td></tr>`;
  }
  async function loadPayments(){window.vgAdminPlans?.load();const status=$('#paymentStatus')?.value||'approved';if(status==='wallet')return loadWalletActivity();let q=sb.from('payment_requests').select('*').order('created_at',{ascending:false}).order('id',{ascending:false});if(status!=='all')q=q.eq('status',status);const {data,error,stale,version}=await pageFetch('payments',o=>q.range(o,o+50),status);if(stale)return;const body=$('#adminPayments');if(error){body.innerHTML=`<tr><td colspan="6">${esc(error.message)}</td></tr>`;return}const ids=[...new Set((data||[]).map(x=>x.user_id))],map={};if(ids.length){const {data:u}=await sb.from('users').select('id,name,surname,email,phone,is_verified,avatar_url,membership_tier,membership_expires_at,vg_verified_until,vg_dealer_verified,vg_seller_verified').in('id',ids);(u||[]).forEach(x=>map[x.id]=x)}if($('#paymentStatus').value!==status||version!==pageState('payments').version)return;body.innerHTML=(data||[]).map(r=>{const u=map[r.user_id]||{};return `<tr><td><strong>${esc(serviceLabel(r.target_type))}</strong><div class="muted tiny">${date(r.approved_at||r.created_at)}</div></td><td>${profileLink(u,r.user_id)}</td><td><strong class="admin-money">${r.currency?money(r.amount,r.currency):esc(r.amount)} ${esc(r.currency||'')}</strong></td><td>${esc(r.payment_method||r.method||T('genericPayment'))}</td><td><span class="status-pill ${r.status}">${esc(r.status==='approved'?panelText(7):localizedStatus(r.status))}</span></td><td>${r.status==='pending'?`<div class="action-row"><button class="btn btn-success btn-sm" data-pay-approve="${r.id}" data-type="${r.target_type}" data-target="${r.target_id||''}">${T('approve')}</button><button class="btn btn-outline btn-sm" data-pay-reject="${r.id}">${T('reject')}</button></div>`:''}</td></tr>`}).join('')||`<tr><td colspan="6">${T('noResult')}</td></tr>`;$$('[data-pay-approve]').forEach(b=>b.onclick=()=>approvePayment(b));$$('[data-pay-reject]').forEach(b=>b.onclick=()=>rejectPayment(b.dataset.payReject))}
  async function approvePayment(b){if(!await dialog({message:T('paymentOk')}))return;let error=null;if(b.dataset.type==='story')({error}=await sb.rpc('activate_story',{p_story_id:b.dataset.target,p_payment_request_id:b.dataset.payApprove}));else if(['listing_vip','listing_premium'].includes(b.dataset.type))({error}=await sb.rpc('activate_listing_promotion',{p_request_id:b.dataset.payApprove}));else if(b.dataset.type==='wallet_topup')({error}=await sb.rpc('approve_wallet_topup',{p_request_id:b.dataset.payApprove}));else if(['account_verified','account_vip','account_premium'].includes(b.dataset.type))({error}=await sb.rpc('apply_account_service',{p_request_id:b.dataset.payApprove}));else({error}=await sb.from('payment_requests').update({status:'approved',approved_by:me.id,approved_at:new Date().toISOString()}).eq('id',b.dataset.payApprove));if(error)toast(error.message,'error');else{toast(T('paymentApproved'),'success');loadPayments();loadDashboard()}}
  async function rejectPayment(id){const note=await dialog({title:T('reason'),message:T('rejectReason'),input:true});if(note===null)return;const {error}=await sb.from('payment_requests').update({status:'rejected',admin_note:note}).eq('id',id);if(error)toast(error.message,'error');else{toast(T('paymentRejected'),'success');loadPayments()}}
  async function loadReports(){const term=safeTerm($('#reportSearch')?.value);let q=sb.from('listing_reports').select('id,listing_id,reporter_id,reason,status,created_at').order('created_at',{ascending:false}).order('id',{ascending:false});if(term)q=q.ilike('reason','%'+term+'%');const {data,error,stale,version}=await pageFetch('reports',o=>q.range(o,o+50),term);if(stale)return;const body=$('#adminReports');if(error){body.innerHTML=`<tr><td colspan="5">${esc(error.message)}</td></tr>`;return}const [people,ads]=await Promise.all([
    usersById((data||[]).map(row=>row.reporter_id)),
    (data||[]).some(row=>row.listing_id)?sb.rpc('vg_admin_listing_titles',{p_ids:[...new Set(data.map(row=>row.listing_id).filter(Boolean))]}):{data:[]}
   ]);if(version!==pageState('reports').version)return;const byId=new Map((ads.data||[]).map(row=>[row.id,[row.brand,row.model].filter(Boolean).join(' ')]));body.innerHTML=(data||[]).map(r=>`<tr><td><a target="_blank" href="../elan.html?id=${r.listing_id}">${esc(byId.get(r.listing_id)||String(r.listing_id||'—').slice(0,8))}</a></td><td>${esc(r.reason)}${r.reporter_id?`<div class="tiny muted">${panelText(5)}</div>${profileLink(people.get(r.reporter_id),r.reporter_id)}`:''}</td><td>${esc(r.status==='open'?panelText(3):localizedStatus(r.status))}</td><td>${date(r.created_at)}</td><td>${r.status==='open'?`<div class="action-row"><button class="btn btn-success btn-sm" data-resolve="${r.id}">${T('resolve')}</button>${r.listing_id?`<button class="btn btn-outline btn-sm" data-report-reject="${r.id}" data-listing="${r.listing_id}">${panelText(4)}</button>`: ''}</div>`:''}</td></tr>`).join('')||`<tr><td colspan="5">${T('noResult')}</td></tr>`;$$('[data-resolve]').forEach(b=>b.onclick=async()=>{if(!await dialog({title:T('resolve'),message:T('confirm')}))return;const {data,error}=await sb.from('listing_reports').update({status:'resolved',resolved_at:new Date().toISOString()}).eq('id',b.dataset.resolve).eq('status','open').select('id').maybeSingle();if(error||!data)toast(error?.message||T('noResult'),'error');else{toast(T('confirmed'),'success');loadReports()}});
    $$('[data-report-reject]').forEach(button=>button.onclick=async()=>{
      const reason=await dialog({title:T('reject'),message:T('rejectReason'),input:true});
      if(reason===null)return;
      const listing=await listingChange(button.dataset.listing,{status:'rejected',rejection_reason:reason.trim()});
      if(listing.error||!listing.data){toast(listing.error?.message||T('noResult'),'error');return}
      const report=await sb.from('listing_reports').update({status:'resolved',resolved_at:new Date().toISOString()}).eq('id',button.dataset.reportReject).eq('status','open').select('id').maybeSingle();
      if(report.error||!report.data){toast(report.error?.message||T('noResult'),'error');return}
      toast(T('confirmed'),'success');loadReports();
    });
  }
  async function loadPosts(){
    const body=$('#adminPosts');
    body.setAttribute('aria-busy','true');
    const term=safeTerm($('#postSearch')?.value);let q=sb.from('posts').select('id,user_id,caption,is_reel,media_urls,media_types,created_at').order('created_at',{ascending:false}).order('id',{ascending:false});if(term)q=q.ilike('caption','%'+term+'%');const kind=$('#postKind')?.value||'all';if(kind!=='all')q=q.eq('is_reel',kind==='reel');const {data,error,stale,version}=await pageFetch('posts',o=>q.range(o,o+50),term+'|'+kind);if(stale)return;
    body.removeAttribute('aria-busy');
    if(error){body.innerHTML=`<tr><td colspan="4">${esc(error.message)}</td></tr>`;return}
    const ids=[...new Set((data||[]).map(row=>row.user_id).filter(Boolean))];
    const owners=ids.length?await sb.from('users').select('id,name,surname,is_verified,avatar_url,membership_tier,membership_expires_at,vg_verified_until,vg_dealer_verified,vg_seller_verified').in('id',ids):{data:[]};
    if(version!==pageState('posts').version)return;const people=new Map((owners.data||[]).map(user=>[user.id,user]));
    body.innerHTML=(data||[]).map(row=>`<tr><td><div class="admin-media-text">${mediaButton(row.media_urls?.[0],String(row.media_types?.[0]).startsWith('video'))}<a class="admin-caption" href="../${row.is_reel?'reels':'lent'}.html#post=${encodeURIComponent(row.id)}">${esc(row.caption||(row.is_reel?'Reels':T('posts')))}</a></div></td><td>${profileLink(people.get(row.user_id),row.user_id)}</td><td>${date(row.created_at)}</td><td><div class="action-row"><button class="btn btn-outline btn-sm" data-post-edit="${row.id}">${T('edit')}</button><button class="btn btn-danger btn-sm" data-post-delete="${row.id}">${T('delete')}</button></div></td></tr>`).join('')||`<tr><td colspan="4">${T('noResult')}</td></tr>`;
    observeThumbs(body);
    body.onclick=async event=>{
      const edit=event.target.closest('[data-post-edit]'),remove=event.target.closest('[data-post-delete]');
      if(edit){
        const row=data.find(item=>item.id===edit.dataset.postEdit);
        const caption=await dialog({title:T('edit'),message:T('content'),input:true,value:row.caption||''});
        if(caption===null)return;
        const saved=await sb.from('posts').update({caption:caption.trim()}).eq('id',row.id).select('id');
        if(saved.error||!saved.data?.length)toast(saved.error?.message||T('noResult'),'error');
        else loadPosts();
      }
      if(remove&&await dialog({title:T('delete'),message:T('confirm'),danger:true})){
        if(await deleteContent({table:'posts',id:remove.dataset.postDelete,columns:'id,media_urls,is_reel',bucket:'social-media',urls:row=>row.media_urls||[],kind:row=>row.is_reel?'reel':'post'}))loadPosts();
      }
    };
  }
  async function loadTab(id){
    dirty.delete(id);loaded.add(id);
    try{if(id==='studio')return await window.avStudio?.load();if(id==='languages')return await window.loadLanguages();if(id==='logo'){const frame=$('#adminLogoFrame');if(!frame.src||frame.getAttribute('src')==='about:blank')frame.src='../logo-yoxlama-8f3c.html';return}
    return await ({dashboard:loadDashboard,listings:loadListings,users:loadUsers,stories:loadStories,places:()=>window.avAdminPlaces?.load?.(),posts:loadPosts,payments:loadPayments,reports:loadReports}[id])()
    }catch(e){dirty.add(id);toast(e.message,'error')}
  }
  function debounce(fn,ms){let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms)}}

  let adminRealtime=null,adminRealtimeTimer=0,adminRealtimeRetry=0;
  function startAdminRealtime(){
    if(!me)return;
    const previous=adminRealtime;adminRealtime=null;
    if(previous)sb.removeChannel(previous).catch(()=>{});
    const changes=new Set();const refresh=event=>{const target=({elanlar:'listings',users:'users',stories:'stories',payment_requests:'payments',vg_service_orders:'payments',vg_block_appeals:'users',places:'places',listing_reports:'reports',posts:'posts'})[event.table];if(target){dirty.add(target);pageState(target).cache.clear();changes.add(target)}dirty.add('dashboard');changes.add('dashboard');clearTimeout(adminRealtimeTimer);adminRealtimeTimer=setTimeout(()=>{if(changes.has(currentTab)&&!document.querySelector('.admin-dialog[open]'))loadTab(currentTab);changes.clear()},900)};
    const channel=sb.channel(`admin-live-dashboard-${Date.now()}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'elanlar'},refresh)
      .on('postgres_changes',{event:'*',schema:'public',table:'users'},refresh)
      .on('postgres_changes',{event:'*',schema:'public',table:'stories'},refresh)
      .on('postgres_changes',{event:'*',schema:'public',table:'payment_requests'},refresh)
      .on('postgres_changes',{event:'*',schema:'public',table:'vg_service_orders'},refresh)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'vg_block_appeals'},refresh)
      .on('postgres_changes',{event:'*',schema:'public',table:'places'},refresh)
      .on('postgres_changes',{event:'*',schema:'public',table:'listing_reports'},refresh)
      .on('postgres_changes',{event:'*',schema:'public',table:'messages'},refresh)
      .on('postgres_changes',{event:'*',schema:'public',table:'posts'},refresh)
      ;
    adminRealtime=channel;
    channel.subscribe(status=>{if(adminRealtime!==channel)return;if(status==='SUBSCRIBED'){document.body.dataset.realtime='on';paintStatus();clearTimeout(adminRealtimeRetry)}if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){console.warn('[AvtoVIP admin realtime]',status);document.body.dataset.realtime='retry';paintStatus();clearTimeout(adminRealtimeRetry);adminRealtimeRetry=setTimeout(startAdminRealtime,2500)}});
  }
  window.addEventListener('online',startAdminRealtime);document.addEventListener('visibilitychange',()=>{if(!document.hidden)startAdminRealtime()});
  window.addEventListener('pagehide',()=>{clearTimeout(adminRealtimeRetry);clearTimeout(adminRealtimeTimer);const channel=adminRealtime;adminRealtime=null;if(channel)sb.removeChannel(channel).catch(()=>{})});
  async function boot(){const auth=await db.requireAdmin();if(!auth)return;const access=await sb.rpc('is_admin');if(access.error||access.data!==true){location.replace('../index.html');return}me=auth.user;profile=auth.profile;sb.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(session?.user?.id&&session.user.id!==me.id)){states.clear();loaded.clear();location.replace('../login.html')}});$('#adminGate').hidden=true;$('#adminContent').hidden=false;const ls=$('#adminLang');if(ls){ls.value=lang();ls.onchange=()=>{localStorage.setItem('avtovip-lang',ls.value);renderNav();translateStatic();loaded.clear();loadTab(currentTab)}}renderNav();translateStatic();$('#adminLogout').onclick=async()=>{await sb.auth.signOut();location.href='../login.html'};document.documentElement.dataset.theme=localStorage.getItem('avtovip-theme')||'light';$('#adminTheme').onclick=()=>{const n=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=n;localStorage.setItem('avtovip-theme',n)};$$('[data-refresh]').forEach(b=>b.onclick=()=>currentTab==='places'?window.avAdminPlaces?.refresh?.():loadTab(currentTab));$('#listingStatusFilter').onchange=()=>resetPage('listings');$('#listingTierFilter').onchange=()=>resetPage('listings');$('#paymentStatus').onchange=()=>resetPage('payments');$('#postKind').onchange=()=>resetPage('posts');for(const [selector,id] of [['#listingSearch','listings'],['#userSearch','users'],['#postSearch','posts'],['#storySearch','stories'],['#reportSearch','reports']]){const input=$(selector);const refresh=debounce(()=>resetPage(id),320);input.addEventListener('input',()=>{pageState(id).version++;refresh()});input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();refresh()}})}startAdminRealtime();await loadTab('dashboard')}
  document.addEventListener('DOMContentLoaded',()=>{
    const formatTable=table=>{
      const labels=[...table.querySelectorAll('thead th')].map(th=>th.textContent.trim());
      table.querySelectorAll('tbody tr').forEach(row=>Array.from(row.cells).forEach((cell,i)=>{
        if(cell.colSpan===1)cell.dataset.label=labels[i]||'';
      }));
    };
    document.querySelectorAll('.admin-table').forEach(table=>{
      const observer=new MutationObserver(()=>formatTable(table));
      observer.observe(table,{childList:true,subtree:true,characterData:true});
      formatTable(table);
    });
    boot().catch(error=>toast(error.message,'error'));
  });
})();
