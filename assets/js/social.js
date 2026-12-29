/* AvtoVIP — social / notifications / explore / draft persistence layer */
(() => {
  'use strict';
  const db=window.avtoDb;if(!db)return;const sb=db.client;
  const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
  const LANGS={
    az:{flag:'🇦🇿',flagUrl:'assets/img/flags/az.svg',code:'AZ',favorites:'Sevimlilər',notifications:'Bildirişlər',explore:'Kəşfet',follow:'Takip et',following:'Takip edilir',followers:'Takipçilər',followingCount:'Takip etdikləri',block:'Blokla',unblock:'Blokdan çıxar',message:'Mesaj',call:'Zəng et',save:'Yadda saxla',share:'Paylaş',comments:'Şərhlər',comment:'Şərh yaz...',noComments:'Hələ şərh yoxdur.',noNotifications:'Yeni bildiriş yoxdur.',noExplore:'Hazırda göstəriləcək elan yoxdur.',ads:'elan',model:'Model',city:'Şəhər',example:'Məsələn',generation:'Məs: G30 / XV70',trim:'Məs: XSE / AMG',origin:'ABŞ / Koreya / Rəsmi diler...',district:'Rayon, bölgə...',saved:'Seçimlər yadda saxlanıldı.',draft:'Formadakı məlumatlar bu cihazda avtomatik saxlanılır.',like:'Bəyən',profile:'Profil',user:'İstifadəçi',followNotif:'Sizi takip etməyə başladı.',likeNotif:'Elanınızı bəyəndi.',commentNotif:'Elanınıza şərh yazdı.',markAll:'Hamısını oxunmuş et',blockedUsers:'Bloklananlar',exploreSubtitle:'Sizin üçün seçilən elanlar və profillər.',explorePlaceholder:'Marka, model, insan adı...',users:'İstifadəçilər',listings:'Elanlar',noSearch:'Nəticə tapılmadı.',favoriteEmpty:'Sevimli elanınız yoxdur.',clear:'Təmizlə',blockedCount:'Bloklananlar',profileInfo:'Profil məlumatları',search:'Axtar',messageBlocked:'Bu istifadəçi ilə mesajlaşma mümkün deyil.',notFound:'İstifadəçi tapılmadı.',close:'Bağla'},
    en:{flag:'🇬🇧',flagUrl:'assets/img/flags/en.svg',code:'EN',favorites:'Favorites',notifications:'Notifications',explore:'Explore',follow:'Follow',following:'Following',followers:'Followers',followingCount:'Following',block:'Block',unblock:'Unblock',message:'Message',call:'Call',save:'Save',share:'Share',comments:'Comments',comment:'Write a comment...',noComments:'No comments yet.',noNotifications:'No new notifications.',noExplore:'No listings to show right now.',ads:'ads',model:'Model',city:'City',example:'Example',generation:'e.g. G30 / XV70',trim:'e.g. XSE / AMG',origin:'USA / Korea / Official dealer...',district:'District, county...',saved:'Selections saved.',draft:'Form data is automatically saved on this device.',like:'Like',profile:'Profile',user:'User',followNotif:'started following you.',likeNotif:'liked your listing.',commentNotif:'commented on your listing.',markAll:'Mark all read',blockedUsers:'Blocked users',exploreSubtitle:'Listings and profiles selected for you.',explorePlaceholder:'Make, model, person name...',users:'People',listings:'Listings',noSearch:'No results found.',favoriteEmpty:'You have no favorite listings.',clear:'Clear',blockedCount:'Blocked',profileInfo:'Profile information',search:'Search',messageBlocked:'Messaging with this user is unavailable.',notFound:'User not found.',close:'Close'},
    ru:{flag:'🇷🇺',flagUrl:'assets/img/flags/ru.svg',code:'RU',favorites:'Избранное',notifications:'Уведомления',explore:'Обзор',follow:'Подписаться',following:'Вы подписаны',followers:'Подписчики',followingCount:'Подписки',block:'Заблокировать',unblock:'Разблокировать',message:'Сообщение',call:'Позвонить',save:'Сохранить',share:'Поделиться',comments:'Комментарии',comment:'Написать комментарий...',noComments:'Комментариев пока нет.',noNotifications:'Новых уведомлений нет.',noExplore:'Сейчас нет объявлений для показа.',ads:'объявл.',model:'Модель',city:'Город',example:'Например',generation:'Напр.: G30 / XV70',trim:'Напр.: XSE / AMG',origin:'США / Корея / Официальный дилер...',district:'Район, округ...',saved:'Выбор сохранён.',draft:'Данные формы автоматически сохраняются на этом устройстве.',like:'Нравится',profile:'Профиль',user:'Пользователь',followNotif:'подписался(ась) на вас.',likeNotif:'оценил(а) ваше объявление.',commentNotif:'оставил(а) комментарий к объявлению.',markAll:'Отметить всё прочитанным',blockedUsers:'Заблокированные',exploreSubtitle:'Подобранные для вас объявления и профили.',explorePlaceholder:'Марка, модель, имя пользователя...',users:'Пользователи',listings:'Объявления',noSearch:'Ничего не найдено.',favoriteEmpty:'У вас нет избранных объявлений.',clear:'Очистить',blockedCount:'Заблокированные',profileInfo:'Данные профиля',search:'Поиск',messageBlocked:'Обмен сообщениями с этим пользователем недоступен.',notFound:'Пользователь не найден.',close:'Закрыть'},
    tr:{flag:'🇹🇷',flagUrl:'assets/img/flags/tr.svg',code:'TR',favorites:'Favoriler',notifications:'Bildirimler',explore:'Keşfet',follow:'Takip et',following:'Takip ediliyor',followers:'Takipçiler',followingCount:'Takip edilenler',block:'Engelle',unblock:'Engeli kaldır',message:'Mesaj',call:'Ara',save:'Kaydet',share:'Paylaş',comments:'Yorumlar',comment:'Yorum yaz...',noComments:'Henüz yorum yok.',noNotifications:'Yeni bildirim yok.',noExplore:'Şu anda gösterilecek ilan yok.',ads:'ilan',model:'Model',city:'Şehir',example:'Örnek',generation:'Örn: G30 / XV70',trim:'Örn: XSE / AMG',origin:'ABD / Kore / Resmî bayi...',district:'İlçe, bölge...',saved:'Seçimler kaydedildi.',draft:'Form bilgileri bu cihazda otomatik kaydedilir.',like:'Beğen',profile:'Profil',user:'Kullanıcı',followNotif:'sizi takip etmeye başladı.',likeNotif:'ilanınızı beğendi.',commentNotif:'ilanınıza yorum yaptı.',markAll:'Tümünü okundu yap',blockedUsers:'Engellenenler',exploreSubtitle:'Sizin için seçilen ilanlar ve profiller.',explorePlaceholder:'Marka, model, kişi adı...',users:'Kullanıcılar',listings:'İlanlar',noSearch:'Sonuç bulunamadı.',favoriteEmpty:'Favori ilanınız yok.',clear:'Temizle',blockedCount:'Engellenenler',profileInfo:'Profil bilgileri',search:'Ara',messageBlocked:'Bu kullanıcıyla mesajlaşma kullanılamıyor.',notFound:'Kullanıcı bulunamadı.',close:'Kapat'},
    ka:{flag:'🇬🇪',flagUrl:'assets/img/flags/ka.svg',code:'KA',favorites:'რჩეულები',notifications:'შეტყობინებები',explore:'აღმოაჩინე',follow:'გამოწერა',following:'გამოწერილი',followers:'გამომწერები',followingCount:'გამოწერები',block:'დაბლოკვა',unblock:'განბლოკვა',message:'შეტყობინება',call:'დარეკვა',save:'შენახვა',share:'გაზიარება',comments:'კომენტარები',comment:'დაწერეთ კომენტარი...',noComments:'კომენტარები ჯერ არ არის.',noNotifications:'ახალი შეტყობინება არ არის.',noExplore:'ამჟამად საჩვენებელი განცხადება არ არის.',ads:'განცხ.',model:'მოდელი',city:'ქალაქი',example:'მაგალითად',generation:'მაგ: G30 / XV70',trim:'მაგ: XSE / AMG',origin:'აშშ / კორეა / ოფიციალური დილერი...',district:'რაიონი, ოლქი...',saved:'არჩევანი შენახულია.',draft:'ფორმის მონაცემები ავტომატურად ინახება ამ მოწყობილობაზე.',like:'მოწონება',profile:'პროფილი',user:'მომხმარებელი',followNotif:'გამოგიწერათ.',likeNotif:'მოიწონა თქვენი განცხადება.',commentNotif:'დააკომენტარა თქვენი განცხადება.',markAll:'ყველას წაკითხულად მონიშვნა',blockedUsers:'დაბლოკილები',exploreSubtitle:'თქვენთვის შერჩეული განცხადებები და პროფილები.',explorePlaceholder:'ბრენდი, მოდელი, მომხმარებლის სახელი...',users:'მომხმარებლები',listings:'განცხადებები',noSearch:'შედეგი ვერ მოიძებნა.',favoriteEmpty:'რჩეული განცხადებები არ გაქვთ.',clear:'გასუფთავება',blockedCount:'დაბლოკილები',profileInfo:'პროფილის ინფორმაცია',search:'ძებნა',messageBlocked:'ამ მომხმარებელთან მიმოწერა მიუწვდომელია.',notFound:'მომხმარებელი ვერ მოიძებნა.',close:'დახურვა'}
  };
  const languageNames=Object.fromEntries(VG.all.map(k=>[k,VG.languages[k][0]]));
  for(const code of VG.all)if(!LANGS[code])LANGS[code]=Object.fromEntries(Object.entries(LANGS.az).map(([k,v])=>[k,k==='code'?code.toUpperCase():k==='flagUrl'?'assets/img/flags/'+code+'.svg':k==='flag'?String.fromCodePoint(...VG.languages[code][1].split('').map(c=>127397+c.charCodeAt(0))):VG.t(v)]));
  const lang=()=>localStorage.getItem('avtovip-lang')||'az'; const L=()=>Object.fromEntries(Object.entries(LANGS.az).map(([k,v])=>[k,['flag','code','flagUrl'].includes(k)?LANGS[lang()]?.[k]:VG.t(v)]));
  const esc=s=>String(s??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const money=(n,c='AZN')=>{try{return new Intl.NumberFormat(lang()==='ka'?'ka-GE':lang()==='ru'?'ru-RU':lang()==='tr'?'tr-TR':lang()==='en'?'en-US':lang()==='ar'?'ar-SA':VG.code,{style:'currency',currency:c,maximumFractionDigits:0}).format(Number(n||0))}catch{return `${n} ${c}`}};
  const fmtDate=v=>{try{const d=new Date(v);if(!Number.isFinite(d.getTime()))return'';return new Intl.DateTimeFormat(lang()==='ru'?'ru-RU':lang()==='tr'?'tr-TR':lang()==='en'?'en-GB':lang()==='ka'?'ka-GE':lang()==='ar'?'ar-SA':VG.code,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(d)}catch{return''}};
  let me=null, profile=null;
  let exploreFollowing=new Set();

  async function auth(){const x=await db.current();me=x.user;profile=x.profile;return x}

  function buildLanguagePicker(){
    const sel=$('#langSelect');if(!sel||sel.dataset.custom==='1')return;sel.dataset.custom='1';
    const host=sel.closest('.header-control')||sel.parentElement;host.querySelector('i.fa-language')?.remove();host.classList.add('lang-picker-host');sel.hidden=true;
    const button=document.createElement('button');button.type='button';button.className='lang-picker-btn';button.setAttribute('aria-haspopup','listbox');
    const menu=document.createElement('div');menu.className='lang-picker-menu';menu.hidden=true;menu.setAttribute('role','listbox');
    const close=()=>{menu.hidden=true;document.documentElement.classList.remove('popover-open')};
    const render=()=>{const l=LANGS[sel.value]||LANGS.en;button.innerHTML=`<img class="lang-flag-img" src="${l.flagUrl}" alt=""><i class="fa-solid fa-chevron-down"></i>`;button.setAttribute('aria-label',languageNames[sel.value]||l.code);};
    const position=()=>{const r=button.getBoundingClientRect(),w=Math.min(202,innerWidth-16);menu.style.position='fixed';menu.style.width=`${w}px`;menu.style.top=`${Math.min(innerHeight-menu.offsetHeight-8,r.bottom+6)}px`;menu.style.left=`${Math.max(8,Math.min(innerWidth-w-8,r.right-w))}px`;menu.style.right='auto'};
    sel.addEventListener('vg-refresh',render);render();host.append(button,menu);sel.addEventListener('change',()=>{render();close()});button.onclick=e=>{e.stopPropagation();const opening=menu.hidden;document.querySelectorAll('.lang-picker-menu').forEach(x=>x.hidden=true);if(opening){menu.hidden=false;document.documentElement.classList.add('popover-open');requestAnimationFrame(position)}else close()};
    menu.onclick=e=>{const b=e.target.closest('[data-lang]');if(!b)return;sel.value=b.dataset.lang;close();sel.dispatchEvent(new Event('change',{bubbles:true}))};
    addEventListener('resize',()=>{if(!menu.hidden)position()},{passive:true});document.addEventListener('click',e=>{if(!host.contains(e.target))close()});
  }
  function injectHeaderActions(){
    const actions=$('.header-actions');if(!actions)return;if($('#headerFavorites')&&$('#notificationBtn')){$('#notificationBtn').onclick=toggleNotifications;return;}
    const langHost=$('.header-control');
    const fav=document.createElement('a');fav.id='headerFavorites';fav.className='icon-btn header-mini-action';fav.href='sevimliler.html';fav.title=L().favorites;fav.innerHTML='<i class="fa-regular fa-heart"></i>';
    const notif=document.createElement('button');notif.type='button';notif.id='notificationBtn';notif.className='icon-btn header-mini-action';notif.title=L().notifications;notif.innerHTML='<i class="fa-regular fa-bell"></i><b id="notificationBadge" class="header-badge" hidden></b>';
    if(langHost){langHost.insertAdjacentElement('afterend',fav);fav.insertAdjacentElement('afterend',notif)}else actions.prepend(fav,notif);
    notif.onclick=toggleNotifications;
  }

  function replaceBottomFavorites(){
    const nav=$('.bottom-nav');if(!nav)return;const old=nav.querySelector('[data-nav="favorites"]');if(!old)return;old.href='explore.html';old.dataset.nav='explore';old.innerHTML=`<i class="fa-regular fa-compass"></i><span>${L().explore}</span>`;
  }

  function localizeExtras(){
    document.documentElement.lang=lang();
    $('#headerFavorites')?.setAttribute('title',L().favorites);$('#notificationBtn')?.setAttribute('title',L().notifications);
    const explore=$('.bottom-nav [data-nav="explore"] span');if(explore)explore.textContent=L().explore;
    const pairs=[['#filterModel','model'],['#filterCity','city'],['#filterCityAdvanced','city'],['#city','city'],['#exploreSearch','explorePlaceholder']];pairs.forEach(([q,k])=>{const e=$(q);if(e)e.placeholder=L()[k]});
    const fields=[['filterGeneration','generation'],['filterTrim','trim'],['filterMarketOrigin','origin'],['filterDistrict','district']];fields.forEach(([id,k])=>{const e=$('#'+id)||document.querySelector(`[name="${id.replace('filter','').replace(/^./,x=>x.toLowerCase())}"]`);if(e)e.placeholder=L()[k]});
    $$('input[placeholder],textarea[placeholder]').forEach(e=>{let x=e.placeholder;x=x.replace(/^Məs:\s*/i,lang()==='ru'?'Напр.: ':lang()==='en'?'e.g. ':lang()==='tr'?'Örn: ':lang()==='ka'?'მაგ: ':'Məs: ');e.placeholder=x});
    ['#resultCount'].forEach(q=>{const e=$(q);if(e){const n=(e.textContent.match(/\d+/)||['0'])[0];e.textContent=`${n} ${L().ads}`}});
    const sub=$('#exploreSubtitle');if(sub)sub.textContent=L().exploreSubtitle;const clear=$('#exploreSearchClear');if(clear)clear.title=L().clear;
    if(document.body.dataset.page==='favorites'){const empty=$('.empty-state');if(empty&&!/yüklən|loading|загруз|yüklen|იტვირთ/.test(empty.textContent.toLowerCase()))empty.textContent=L().favoriteEmpty}
  }
  function groupBell(notes,messages){
    if(window.VGPush?.groupRows)return window.VGPush.groupRows(notes,messages);
    const counts=new Map(),groups=new Map();
    for(const m of messages||[])counts.set(m.sender_id,(counts.get(m.sender_id)||0)+1);
    for(const n of notes){
      if(n.is_read)continue;
      const chat=n.type==='message',actor=n.actor_id;
      if(chat&&messages&&actor&&!counts.has(actor))continue;
      const key=JSON.stringify([n.type,actor,chat||n.type==='follow'?'':[
        n.listing_id,n.story_id,n.post_id,n.comment_id,n.url,n.title,n.type==='listing_like'?'':n.body
      ]]);
      const last=groups.get(key),time=Date.parse(n.created_at);
      if(last&&(chat||n.type==='follow'||Math.abs(time-Date.parse(last.created_at))<2500)){
        last.ids.push(n.id);continue;
      }
      groups.set(key,{...n,ids:[n.id],group_count:chat?(counts.get(actor)||1):n.group_count});
      if(last)groups.set('older:'+last.id,last);
    }
    return [...groups.values()].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
  }
  let bellVersion=0,bellTimer;
  function refreshBell(){
    clearTimeout(bellTimer);
    bellTimer=setTimeout(()=>{
      const pop=$('#notificationPopover');
      if(pop){pop.remove();toggleNotifications()}else updateNotificationBadge().catch(err=>console.warn('[bell]',err));
    },140);
  }
  document.addEventListener('avtovip:refresh-bell',refreshBell);
  window.addEventListener('pageshow',e=>{if(e.persisted)refreshBell()});
  async function updateNotificationBadge(){
    if(!me)return [];
    const version=++bellVersion,notes=[];
    for(let offset=0;;offset+=500){
      const {data,error}=await sb.from('notifications').select('*').eq('user_id',me.id).eq('is_read',false)
        .order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+499);
      if(error)throw error;
      notes.push(...data);
      if(data.length<500)break;
    }
    let messages=null;
    if(notes.some(n=>n.type==='message')){
      messages=[];
      for(let offset=0;;offset+=500){
        const {data,error}=await sb.from('av_inbox').select('sender_id').eq('receiver_id',me.id)
          .eq('is_read',false).is('deleted_at',null).order('id').range(offset,offset+499);
        if(error){messages=null;break}
        messages.push(...data);
        if(data.length<500)break;
      }
    }
    const rows=groupBell(notes,messages),badge=$('#notificationBadge');
    if(version===bellVersion){if(badge){badge.textContent=rows.length>99?'99+':String(rows.length);badge.hidden=!rows.length}void window.VGPush?.setCount(rows.length,me.id)}
    return rows;
  }
  async function markBell(ids){
    for(let i=0;i<ids.length;i+=80){
      const {error}=await sb.from('notifications').update({is_read:true}).eq('user_id',me.id).in('id',ids.slice(i,i+80));
      if(error)throw error;
    }
    refreshBell();
  }
  function notificationText(n){
    return window.VGPush?.text(n)||VG.t(n.body||n.title||'Bildirişlər');
  }
  async function toggleNotifications(){
    document.querySelectorAll('.lang-picker-menu').forEach(x=>x.hidden=true);document.documentElement.classList.remove('popover-open');
    let pop=$('#notificationPopover');if(pop){pop.remove();document.documentElement.classList.remove('popover-open');return}pop=document.createElement('div');pop.id='notificationPopover';pop.className='notification-popover';pop.innerHTML=`<div class="notification-head"><span class="vg-notification-heading"><a class="vg-push-indicator is-inactive" href="ayarlar.html#vgPushSettings" data-vg-push-indicator title="${esc(VG.t('Bildirişlər'))}" aria-label="${esc(VG.t('Bildirişlər'))}"><i class="fa-solid fa-bell-slash" aria-hidden="true"></i></a><strong>${L().notifications}</strong></span><button type="button" id="markAllRead">${L().markAll}</button></div><div class="notification-list"><div class="muted small">...</div></div>`;document.body.append(pop);window.VGPush?.renderIndicator();document.documentElement.classList.add('popover-open');
    const btn=$('#notificationBtn'),r=btn.getBoundingClientRect(),margin=8,width=Math.min(380,innerWidth-margin*2);pop.style.width=`${width}px`;pop.style.top=`${Math.min(innerHeight-120,r.bottom+8)}px`;pop.style.left=`${Math.max(margin,Math.min(innerWidth-width-margin,r.right-width))}px`;
    const root=pop.querySelector('.notification-list');if(!me){root.innerHTML=`<div class="empty-notice">${L().noNotifications}</div>`;return}
    let rows;
    try{rows=await updateNotificationBadge()}catch(error){root.textContent=error.message;return}
    // Köhnə bildirişlərdə post_id var, lakin Reels tipi yoxdur: düzgün açılış üçün yoxla.
    const posts=[...new Set(rows.filter(n=>n.post_id&&window.VGPush?.kind(n)[1]==='post').map(n=>n.post_id))];
    for(let i=0;i<posts.length;i+=80){const {data:r}=await sb.from('posts').select('id,is_reel').in('id',posts.slice(i,i+80));const reels=new Set((r||[]).filter(p=>p.is_reel).map(p=>p.id));for(const n of rows)if(reels.has(n.post_id))n.entity_type='reel'}
    const ids=[...new Set(rows.map(x=>x.actor_id).filter(Boolean))],actors={};if(ids.length){const {data:u}=await sb.from('av_people').select('id,name,surname,avatar_url,membership_tier,is_verified').in('id',ids);(u||[]).forEach(x=>actors[x.id]=x)}
    const followers=rows.filter(n=>n.type==='follow'&&n.actor_id&&n.actor_id!==me.id).map(n=>n.actor_id);
    const known=new Set();
    if(followers.length){
      const {data}=await sb.from('user_follows').select('following_id').eq('follower_id',me.id).in('following_id',followers);
      for(const f of data||[])known.add(f.following_id);
    }
    const back={az:'Qarşılıqlı izlə',en:'Follow back',ru:'Подписаться в ответ',tr:'Geri takip et',ka:'საპასუხო გამოწერა'}[lang()]||'Follow back';
    root.innerHTML=rows.length?rows.map((n,index)=>{const a=actors[n.actor_id]||{},name=[a.name,a.surname].filter(Boolean).join(' ')||(n.actor_id?L().user:'VelozaGo'),tier=String(a.membership_tier||'free').toLowerCase(),tierMark=tier==='vip'?'<i class="fa-solid fa-crown avatar-crown"></i>':tier==='premium'?'<i class="fa-solid fa-gem avatar-gem"></i>':'';return `<div style="display:flex;align-items:center"><a data-bell-row="${index}" style="flex:1" class="notification-row ${n.is_read?'':'unread'}" href="${esc(window.VGPush?.route(n)||n.url||'#')}"><span class="notification-avatar-shell avatar-shell ${tier}${avatarVerifiedClass(a?.is_verified)}"><img class="notification-avatar" src="${esc(a.avatar_url||'assets/img/brand/icon-192.png')}" alt="">${tierMark}</span><div><p><span class="notification-person"><strong class="notification-person-label">${esc(name)}</strong>${verifiedIcon(a)}</span> ${esc(notificationText(n))}</p><small>${new Date(n.created_at).toLocaleString()}</small></div></a>${n.type==='follow'&&followers.includes(n.actor_id)&&!known.has(n.actor_id)?`<button type="button" class="btn btn-sm notify-back" data-back="${index}">${back}</button>`:''}</div>`}).join(''):`<div class="empty-notice">${L().noNotifications}</div>`;
    root.onclick=async e=>{
      const button=e.target.closest('[data-back]'),link=e.target.closest('[data-bell-row]');
      if(!link&&!button)return;
      e.preventDefault();e.stopPropagation();
      const n=rows[button?.dataset.back??link.dataset.bellRow];
      if(button){
        if(button.disabled)return;
        button.disabled=true;
        const {error}=await sb.from('user_follows').insert({follower_id:me.id,following_id:n.actor_id});
        if(error&&error.code!=='23505'){button.disabled=false;button.title=error.message;return}
        button.textContent=L().following;
      }
      try{await markBell(n.ids)}catch(err){console.warn(err)}
      if(link&&link.origin===location.origin&&['https:','http:'].includes(link.protocol))location.assign(link.href);
    };
    pop.querySelector('#markAllRead').onclick=async()=>{
      const {error}=await sb.from('notifications').update({is_read:true}).eq('user_id',me.id).eq('is_read',false);
      if(error){root.textContent=error.message;return}
      pop.remove();document.documentElement.classList.remove('popover-open');refreshBell();
    };
    setTimeout(()=>document.addEventListener('click',function close(e){if(!pop.isConnected){document.removeEventListener('click',close,true);return}if(!pop.contains(e.target)&&!btn.contains(e.target)){pop.remove();document.documentElement.classList.remove('popover-open');document.removeEventListener('click',close,true)}},true),0);
  }
  function setupDraftPersistence(){
    const page=document.body.dataset.page;
    if(page==='home')persistFields('avtovip-filter-draft-v2',['filterBrand','filterModel','filterModelManual','filterPriceMin','filterPriceMax','filterCurrency','filterYearMin','filterYearMax','filterCondition','filterMileageMin','filterMileageMax','filterEngineMin','filterEngineMax','filterPowerMin','filterPowerMax','filterFuel','filterTransmission','filterDrivetrain','filterBody','filterColor','filterSeatsMin','filterSeatsMax','filterOwnersMax','filterGeneration','filterTrim','filterMarketOrigin','filterVin','filterCredit','filterBarter','filterDamage','filterPainted','sortListings','vipOnly'],true);
    if(page==='create-listing'&&new URLSearchParams(location.search).get('studio')!=='1')persistForm('listingForm',(window.avSlots?.draft||'avtovip-listing-draft-v2'));
  }
  function persistFields(key,ids,trigger=false){
    let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
    let restored=false,restoring=false;
    const restore=async()=>{
      if(restored)return;restored=true;restoring=true;
      try{
        for(const id of ids){
          if(['filterModel','filterModelManual'].includes(id))continue;
          const e=document.getElementById(id);
          if(!e||e.disabled||saved[id]===undefined)continue;
          if(e.type==='checkbox')e.checked=!!saved[id];
          else if(e.tagName==='BUTTON')e.dataset.on=saved[id];
          else if([...e.options||[]].some(o=>o.value===saved[id])||e.tagName!=='SELECT')e.value=saved[id];
          if(e.tagName==='SELECT')e.dispatchEvent(new Event('avtovip:select-sync'));
        }
        if(trigger){
          const brand=document.getElementById('filterBrand'),model=document.getElementById('filterModel');
          brand?.dispatchEvent(new Event('change',{bubbles:true}));
          const make=brand?.value;
          await brand?.avModelsReady;
          if(make&&brand.value===make&&!model?.disabled&&saved.filterModel){
            const other='__avtovip_other_model__';
            const listed=[...model.options].some(o=>o.value===saved.filterModel);
            model.value=listed?saved.filterModel:other;
            model.dispatchEvent(new Event('change',{bubbles:true}));
            const manual=document.getElementById('filterModelManual');
            if(manual&&!manual.disabled)manual.value=saved.filterModel===other?(saved.filterModelManual||''):saved.filterModel;
          }
        }
      }finally{restoring=false}
    };
    if(document.getElementById('filterPanel')?.dataset.searchReady==='1')restore();
    else document.addEventListener('avtovip:category-filters-ready',restore,{once:true});
    const save=()=>{if(restoring)return;const x={};for(const id of ids){const e=document.getElementById(id);if(!e)continue;x[id]=e.type==='checkbox'?e.checked:e.tagName==='BUTTON'?e.dataset.on:e.value}localStorage.setItem(key,JSON.stringify(x))};document.addEventListener('input',e=>{if(ids.includes(e.target.id))save()});document.addEventListener('change',e=>{if(ids.includes(e.target.id))save()});
    $('#resetFilters')?.addEventListener('click',()=>localStorage.removeItem(key));
  }
  function persistForm(id,key){
    const form=document.getElementById(id);if(!form)return;const urlParams=new URLSearchParams(location.search),isEdit=urlParams.has('edit'),fresh=urlParams.get('fresh')==='1';if(fresh){localStorage.removeItem(key);history.replaceState(null,'',location.pathname)}if(isEdit){form.dataset.avDraftMode='edit';return}let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
    let restoring = true;
    const restore = async () => {
      if (form.dataset.avSkipDraftRestore === '1') { restoring = false; return; }
      const set = (name,value) => {
        const control=form.elements.namedItem(name);
        if (!control || value == null || (control.tagName==='SELECT' && ![...control.options].some(option=>option.value===value))) return;
        control.value=value;control.dispatchEvent(new Event('change',{bubbles:true}));
      };
      set('vehicle_category',saved.vehicle_category);
      set('country_code',form.dataset.profileCountry||saved.country_code);
      await form.elements.namedItem('country_code')?.avLocationReady;
      if(!form.dataset.profileCountry || saved.country_code===form.dataset.profileCountry)set('state_name',saved.state_name);
      set('vehicle_type',saved.vehicle_type==='Kem per'?'Kemper':saved.vehicle_type);
      set('brand',saved.brand);
      for(const [name,value] of Object.entries(saved)){
        if(['vehicle_category','country_code','state_name','vehicle_type','brand'].includes(name))continue;
        if(form.dataset.profileCountry && saved.country_code!==form.dataset.profileCountry && ['city','district','currency'].includes(name))continue;
        const nodes=[...form.querySelectorAll(`[name="${CSS.escape(name)}"]`)].filter(node=>!node.disabled);
        if(!nodes.length)continue;
        if(nodes[0].type==='checkbox')nodes.forEach(node=>node.checked=Array.isArray(value)?value.includes(node.value):!!value);
        else if(nodes[0].type!=='file')set(name,value);
      }
      if(saved.vehicle_spec_operating_hours==null) {
        const hours=form.elements.namedItem('vehicle_spec_operating_hours');
        if(hours&&!hours.disabled&&saved.operating_hours!=null) hours.value=saved.operating_hours;
      }
      form.dispatchEvent(new Event('input',{bubbles:true}));
      restoring=false;
    };
    if(form.dataset.avListingReady==='1')restore();
    else form.addEventListener('avtovip:listing-ready',restore,{once:true});
    const save=()=>{
      if (restoring) return;
      const out={};
      for(const control of form.elements){
        if(!control.name||control.disabled||control.type==='file')continue;
        if(control.type==='checkbox'){
          out[control.name] ||= [];
          if(control.checked)out[control.name].push(control.value);
        }else out[control.name]=control.value;
      }
      localStorage.setItem(key,JSON.stringify(out));
    };
    form.addEventListener('input',save);form.addEventListener('change',save);
    const note=document.createElement('div');note.className='draft-note';note.innerHTML=`<i class="fa-solid fa-cloud-arrow-down"></i> ${L().draft}`;form.prepend(note);
  }

  function normalizeSearchTerm(v){return String(v||'').trim().replace(/[(),%]/g,' ').replace(/\s+/g,' ').slice(0,80)}
  function foldSearch(v){return normalizeSearchTerm(v).toLocaleLowerCase('az').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ə/g,'e').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ğ/g,'g').replace(/ş/g,'s').replace(/ç/g,'c')}
  const identity=window.AvtoVIPIdentity||{}; const avatarVerifiedClass=u=>identity.avatarVerifiedClass?identity.avatarVerifiedClass(!!u):((u)?' is-verified':''); function verifiedIcon(u,size=16){return u?.is_verified?(identity.verifiedBadge?identity.verifiedBadge(size):'<span class="av-user-verified" title="Təsdiqlənmiş hesab" aria-label="Təsdiqlənmiş hesab"><img src="assets/img/identity/mavi-tik-16x16.svg" alt="" aria-hidden="true"></span>'):''}
  function userResultCard(u){const name=[u.name,u.surname].filter(Boolean).join(' ')||L().user;return `<a class="explore-user-result" href="user.html?id=${u.id}"><img src="${esc(u.avatar_url||'assets/img/brand/icon-192.png')}" alt=""><div><strong><span>${esc(name)}</span>${verifiedIcon(u)}</strong><span>${esc([u.city,u.address].filter(Boolean).join(' · '))}</span></div><i class="fa-solid fa-chevron-right"></i></a>`}
  function listingSearchCard(x){const media=x.image_urls?.[0]||'assets/img/brand/icon-512.png';return `<a class="explore-listing-result" href="elan.html?id=${x.id}"><img src="${esc(media)}" alt=""><div><strong>${esc(x.brand||'')} ${esc(x.model||'')}</strong><span>${esc([x.year,x.city,x.state_name].filter(Boolean).join(' · '))}</span><b>${money(x.price,x.currency)}</b></div></a>`}
  function initExploreSearch(){
    const input=$('#exploreSearch'),out=$('#exploreSearchResults'),feed=$('#exploreFeed'),clear=$('#exploreSearchClear');if(!input||!out)return;
    let timer=0,seq=0;
    const reset=()=>{input.value='';clear.hidden=true;out.hidden=true;out.innerHTML='';feed.hidden=false};
    clear.onclick=reset;
    if(out.dataset.actionsBound!=='1'){out.dataset.actionsBound='1';out.addEventListener('click',exploreAction)}
    input.addEventListener('input',()=>{
      clear.hidden=!input.value;clearTimeout(timer);const q=normalizeSearchTerm(input.value);
      if(q.length<2){out.hidden=true;out.innerHTML='';feed.hidden=false;return}
      timer=setTimeout(async()=>{
        const current=++seq;feed.hidden=true;out.hidden=false;out.innerHTML='<div class="explore-search-loading"><i class="fa-solid fa-spinner fa-spin"></i></div>';
        const like=`%${q}%`,qFold=foldSearch(q);
        const usersRes=await sb.from('av_people').select('id,name,surname,avatar_url,whatsapp_phone,phone,trust_score,membership_tier,is_verified,city,address,can_dm').limit(500);
        if(current!==seq)return;
        const matchedUsers=(usersRes.data||[]).filter(u=>foldSearch([u.name,u.surname].filter(Boolean).join(' ')).includes(qFold)).slice(0,24);
        const userIds=matchedUsers.map(u=>u.id);
        const fields='id,user_id,brand,model,generation,trim,year,city,state_name,district,country_code,price,currency,image_urls,is_vip,is_premium,vehicle_category,vehicle_specs,mileage,engine_volume,fuel,transmission,description,body_type,color,market_origin,vin,created_at';
        const listingQuery=sb.from('av_cards').select(fields).eq('status','approved').or(`brand.ilike.${like},model.ilike.${like},generation.ilike.${like},trim.ilike.${like},city.ilike.${like},state_name.ilike.${like},district.ilike.${like},description.ilike.${like},body_type.ilike.${like},fuel.ilike.${like},transmission.ilike.${like},color.ilike.${like},market_origin.ilike.${like},vin.ilike.${like}`).order('is_premium',{ascending:false}).order('is_vip',{ascending:false}).limit(48);
        const tasks=[listingQuery];
        if(/^\d{4}$/.test(q))tasks.push(sb.from('av_cards').select(fields).eq('status','approved').eq('year',Number(q)).order('is_premium',{ascending:false}).order('is_vip',{ascending:false}).limit(48));
        if(userIds.length)tasks.push(sb.from('av_cards').select(fields).eq('status','approved').in('user_id',userIds).order('is_premium',{ascending:false}).order('is_vip',{ascending:false}).limit(48));
        const results=await Promise.all(tasks);if(current!==seq)return;
        const merged=new Map();for(const r of results)for(const x of (r.data||[]))merged.set(x.id,x);
        let list=[...merged.values()];
        const uids=[...new Set(list.map(x=>x.user_id).filter(Boolean))],profiles={};
        for(const u of matchedUsers)profiles[u.id]=u;
        if(uids.some(id=>!profiles[id])){const {data:p}=await sb.from('av_people').select('id,name,surname,avatar_url,whatsapp_phone,phone,trust_score,membership_tier,is_verified,city,address,can_dm').in('id',uids);(p||[]).forEach(x=>profiles[x.id]=x)}
        const ids=list.map(x=>x.id);let likes=[],comments=[];
        let saved=[];
        if(ids.length){const [lr,cr,sr]=await Promise.all([sb.from('listing_likes').select('listing_id,user_id').in('listing_id',ids),sb.from('listing_comments').select('listing_id,id').in('listing_id',ids),me?sb.from('favorites').select('listing_id').eq('user_id',me.id).in('listing_id',ids):{}]);likes=lr.data||[];comments=cr.data||[];saved=sr.data||[]}
        if(current!==seq)return;
        const mySaves=new Set(saved.map(x=>x.listing_id));const myLikes=new Set(likes.filter(x=>x.user_id===me?.id).map(x=>x.listing_id));
        const people=matchedUsers.length?`<div class="explore-user-results">${matchedUsers.map(userResultCard).join('')}</div>`:'';
        const cards=list.length?`<div class="explore-feed explore-search-feed">${list.map(x=>exploreCard(x,profiles[x.user_id]||{},likes.filter(y=>y.listing_id===x.id).length,comments.filter(y=>y.listing_id===x.id).length,myLikes.has(x.id),mySaves.has(x.id))).join('')}</div>`:'';
        out.innerHTML=(people||cards)?`${people}${cards}`:`<div class="empty-state">${L().noSearch}</div>`;
        initExploreSlides(out);
      },180)
    });
  }
  window.avtoOpenListingComments=openComments;
  async function initExplore(){
    const feed=$('#exploreFeed');if(!feed)return;await auth();let offset=0,busy=false,done=false;const limit=16;let blocked=new Set();
    // Kəşfet hər yeni girişdə qlobaldır; profilin ölkəsi dəyişmir.
    let exploreCountry='',filterGeneration=0;
    /* Country selector exists in HTML immediately, before async auth/data loading. */
    const countrySelect=document.getElementById('exploreCountrySelect');
    try{const countries=await window.AvtoVIPInternational?.countries?.(localStorage.getItem('avtovip-lang')||'az')||[];
      for(const c of countries){let o=[...countrySelect.options].find(x=>x.value===c.iso2);if(!o){o=document.createElement('option');o.value=c.iso2;countrySelect.append(o)}o.textContent=(c.emoji||'')+' '+(c.displayName||c.name||c.iso2)}
    }catch(e){console.warn('[AvtoVIP explore countries]',e)}
    countrySelect.value='';countrySelect.dispatchEvent(new Event('avtovip:select-sync'));
    window.addEventListener('pageshow',e=>{if(e.persisted&&countrySelect.value){countrySelect.value='';countrySelect.dispatchEvent(new Event('change',{bubbles:true}));countrySelect.dispatchEvent(new Event('avtovip:select-sync'))}});
    countrySelect.addEventListener('avtovip:select-sync',()=>{countrySelect.closest('.av-select')?.querySelector('.av-select-btn')?.setAttribute('title',countrySelect.selectedOptions[0]?.textContent.trim()||'')});

    countrySelect.addEventListener('change',()=>{exploreCountry=countrySelect.value;filterGeneration++;busy=false;offset=0;done=false;feed.innerHTML='';more()});if(me){const [blocksRes,followsRes]=await Promise.all([sb.from('user_blocks').select('blocked_id').eq('blocker_id',me.id),sb.from('user_follows').select('following_id').eq('follower_id',me.id)]);blocked=new Set((blocksRes.data||[]).map(x=>x.blocked_id));exploreFollowing=new Set((followsRes.data||[]).map(x=>x.following_id))}else exploreFollowing=new Set();initExploreSearch();
    async function more(){if(busy||done)return;const generation=filterGeneration;busy=true;$('#exploreLoader').hidden=false;let q=sb.from('av_listings').select('*').eq('status','approved').order('is_premium',{ascending:false}).order('is_vip',{ascending:false}).order('created_at',{ascending:false});if(exploreCountry)q=q.eq('country_code',exploreCountry);q=q.range(offset,offset+limit-1);const {data,error}=await q;if(generation!==filterGeneration)return;if(error){$('#exploreLoader').hidden=true;feed.insertAdjacentHTML('beforeend',`<div class="empty-state">${esc(error.message)}</div>`);busy=false;return}offset+=limit;if((data||[]).length<limit)done=true;const rows=(data||[]).filter(x=>!blocked.has(x.user_id));rows.sort((a,b)=>(b.is_premium-a.is_premium)||(b.is_vip-a.is_vip)||(Math.random()-.5));const ids=rows.map(x=>x.id),uids=[...new Set(rows.map(x=>x.user_id))];let profiles={},likes=[],comments=[],saved=[];if(uids.length){const {data:p}=await sb.from('av_people').select('id,name,surname,avatar_url,whatsapp_phone,phone,trust_score,membership_tier,is_verified,city,address,can_dm').in('id',uids);(p||[]).forEach(x=>profiles[x.id]=x)}if(ids.length){const [lr,cr,sr]=await Promise.all([sb.from('listing_likes').select('listing_id,user_id').in('listing_id',ids),sb.from('listing_comments').select('listing_id,id').in('listing_id',ids),me?sb.from('favorites').select('listing_id').eq('user_id',me.id).in('listing_id',ids):{}]);likes=lr.data||[];comments=cr.data||[];saved=sr.data||[]}
      if(generation!==filterGeneration)return;
      const mySaves=new Set(saved.map(row=>row.listing_id));const myLikes=new Set(likes.filter(x=>x.user_id===me?.id).map(x=>x.listing_id));feed.querySelectorAll(':scope > .empty-state').forEach(x=>x.remove());feed.insertAdjacentHTML('beforeend',rows.map(x=>exploreCard(x,profiles[x.user_id]||{},likes.filter(y=>y.listing_id===x.id).length,comments.filter(y=>y.listing_id===x.id).length,myLikes.has(x.id),mySaves.has(x.id))).join(''));initExploreSlides(feed);$('#exploreLoader').hidden=true;busy=false;if(!rows.length&&done&&!feed.children.length)feed.innerHTML=`<div class="empty-state">${L().noExplore}</div>`}
    const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting))more()},{rootMargin:'500px'});io.observe($('#exploreSentinel'));feed.addEventListener('click',exploreAction);await more();
  }
  function exploreCard(x,p,likes,comments,liked,saved){
    const callNumber=String(p.phone||x.phone||'').replace(/\D/g,'');const wa=String(p.whatsapp_phone||x.whatsapp_phone||'').replace(/\D/g,'');
    const images=(Array.isArray(x.image_urls)?x.image_urls:[]).filter(Boolean);
    const media=images[0]||'assets/img/brand/icon-512.png';
    const imgData=encodeURIComponent(JSON.stringify(images.slice(0,15)));
    const vehicle = window.AvtoVIPInternational;
    const meta=vehicle?.SPEC_FIELDS[x.vehicle_category]?vehicle.specialistCardMeta(x,lang()):[x.year,x.mileage?`${Number(x.mileage).toLocaleString()} km`:'',x.engine_volume?`${x.engine_volume} L`:'',x.fuel_type||x.fuel||'',x.transmission||''].filter(Boolean);
    const score=Math.max(0,Math.min(100,Number(p.trust_score??50)));const stars=Math.max(0,Math.min(5,Math.round(score/10)/2));
    const tier=String(p.membership_tier||'free').toLowerCase();
    const tierIcon=tier==='vip'?'<i class="fa-solid fa-crown explore-tier-mark vip" aria-label="VIP"></i>':tier==='premium'?'<i class="fa-solid fa-gem explore-tier-mark premium" aria-label="Premium"></i>':'';
    const trustStars=Array.from({length:5},(_,i)=>`<i class="fa-solid ${stars-i===.5?'fa-star-half-stroke':'fa-star'} ${i<stars?'earned':''}"></i>`).join('');
    const canFollow=!!x.user_id&&x.user_id!==me?.id;const isFollowing=canFollow&&exploreFollowing.has(x.user_id);
    return `<article class="explore-card" data-id="${x.id}">
      <div class="explore-seller"><a href="user.html?id=${x.user_id}"><span class="explore-avatar-shell ${tier}${avatarVerifiedClass(p?.is_verified)}"><img src="${esc(p.avatar_url||'assets/img/brand/icon-192.png')}" alt="">${tierIcon}</span><span class="explore-seller-name"><strong>${esc([p.name,p.surname].filter(Boolean).join(' ')||L().user)}</strong>${verifiedIcon(p)}</span></a><span class="explore-trust-stars" aria-label="Etibar ${score}/100">${trustStars}</span></div>
      <a class="explore-media" href="elan.html?id=${x.id}" data-images="${esc(imgData)}"><img loading="lazy" decoding="async" src="${esc(media)}" alt="${esc((x.brand||'')+' '+(x.model||''))}">${window.AvtoVIPIdentity?.listingPromotion?.(x)||''}</a>
      <div class="explore-actions"><button data-like="${x.id}" class="explore-like ${liked?'active':''}" aria-label="Bəyən"><i class="fa-${liked?'solid':'regular'} fa-heart"></i><b>${likes}</b></button><button data-comments="${x.id}" aria-label="Şərhlər"><i class="fa-regular fa-comment"></i><b>${comments}</b></button><button data-share="${x.id}" aria-label="Paylaş"><i class="fa-solid fa-share-nodes"></i></button><button data-save="${x.id}" class="${saved?'active':''}" aria-pressed="${saved}" aria-label="${esc(L().saved||L().favorites)}"><i class="fa-${saved?'solid':'regular'} fa-bookmark"></i></button>${wa?`<a class="explore-whatsapp" target="_blank" rel="noopener" href="https://wa.me/${wa}" aria-label="WhatsApp" title="WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>`:''}${callNumber?`<a class="explore-call" href="tel:+${callNumber}" aria-label="${L().call}" title="${L().call}"><i class="fa-solid fa-phone"></i></a>`:''}${x.user_id&&p.can_dm?`<a class="explore-message" href="mesajlar.html?with=${encodeURIComponent(x.user_id)}&listing=${encodeURIComponent(x.id)}" aria-label="${L().message}" title="${L().message}"><i class="fa-regular fa-comment-dots"></i></a>`:''}${canFollow?`<button class="explore-follow ${isFollowing?'active':''}" data-follow="${x.user_id}" type="button" aria-label="${isFollowing?L().following:L().follow}" title="${isFollowing?L().following:L().follow}"><i class="fa-solid ${isFollowing?'fa-user-check':'fa-user-plus'}"></i></button>`:''}</div>
      <div class="explore-copy"><a href="elan.html?id=${x.id}" class="explore-title"><strong>${esc(x.brand||'')} ${esc(x.model||'')}</strong></a><b>${money(x.price,x.currency)}</b>${meta.length?`<div class="explore-meta">${meta.map(v=>`<span>${esc(v)}</span>`).join('')}</div>`:''}</div>
    </article>`
  }
  function exploreHash(v){let h=0;for(const c of String(v||''))h=((h<<5)-h+c.charCodeAt(0))|0;return Math.abs(h)}
  function initExploreSlides(root){
    root.querySelectorAll('.explore-media[data-images]:not([data-slides-ready])').forEach(box=>{
      box.dataset.slidesReady='1';let images=[];try{images=JSON.parse(decodeURIComponent(box.dataset.images||''))}catch{}
      if(!Array.isArray(images)||images.length<2)return;
      const img=box.querySelector('img');if(!img)return;let i=0,busy=false;
      const hash=exploreHash(box.closest('.explore-card')?.dataset.id);const delay=2050+(hash%951);const initial=450+(hash%1250);
      const next=()=>{if(busy||!box.isConnected||document.hidden)return;busy=true;const ni=(i+1)%images.length;const preload=new Image();preload.onload=()=>{img.classList.add('is-changing');setTimeout(()=>{img.src=images[ni];i=ni;requestAnimationFrame(()=>img.classList.remove('is-changing'));busy=false},150)};preload.onerror=()=>{i=ni;busy=false};preload.src=images[ni]};
      const begin=()=>{if(!box.isConnected)return;box._avSlideTimer=setInterval(next,delay)};
      box._avSlideStart=setTimeout(begin,initial);
    });
  }
  async function exploreAction(e){const like=e.target.closest('[data-like]'),com=e.target.closest('[data-comments]'),share=e.target.closest('[data-share]'),save=e.target.closest('[data-save]'),follow=e.target.closest('[data-follow]');if(follow){e.preventDefault();e.stopPropagation();if(!me){location.href='login.html?next=explore.html';return}const id=follow.dataset.follow;if(!id||id===me.id)return;const active=exploreFollowing.has(id);follow.disabled=true;const {error}=active?await sb.from('user_follows').delete().eq('follower_id',me.id).eq('following_id',id):await sb.from('user_follows').insert({follower_id:me.id,following_id:id});if(!error){if(active)exploreFollowing.delete(id);else exploreFollowing.add(id);document.querySelectorAll(`[data-follow="${CSS.escape(id)}"]`).forEach(btn=>{btn.classList.toggle('active',!active);const icon=btn.querySelector('i');if(icon)icon.className=`fa-solid ${active?'fa-user-plus':'fa-user-check'}`;const label=btn.querySelector('span');if(label)label.textContent=active?L().follow:L().following})}follow.disabled=false;return}if(like){if(!me)return location.href='login.html?next=explore.html';const id=like.dataset.like,active=like.classList.contains('active');const {error}=active?await sb.from('listing_likes').delete().eq('user_id',me.id).eq('listing_id',id):await sb.from('listing_likes').insert({user_id:me.id,listing_id:id});if(!error){if(!active)window.AvtoVIPSounds?.play('like');like.classList.toggle('active',!active);like.querySelector('i').className=`fa-${active?'regular':'solid'} fa-heart`;const b=like.querySelector('b');b.textContent=Math.max(0,Number(b.textContent)+(active?-1:1))}}if(com)openComments(com.dataset.comments);if(share){const url=new URL(`elan.html?id=${share.dataset.share}`,location.href).href;try{if(navigator.share)await navigator.share({url});else await navigator.clipboard.writeText(url)}catch{}}if(save){if(!me)return location.href='login.html?next=explore.html';const id=save.dataset.save;const active=save.classList.contains('active');if(save.disabled)return;save.disabled=true;try{const {error}=active?await sb.from('favorites').delete().eq('user_id',me.id).eq('listing_id',id):await sb.from('favorites').insert({user_id:me.id,listing_id:id});if(error)throw error;document.querySelectorAll(`[data-save="${CSS.escape(id)}"]`).forEach(button=>{
    button.classList.toggle('active',!active);
    button.setAttribute('aria-pressed',String(!active));
    button.querySelector('i').className=`fa-${active?'regular':'solid'} fa-bookmark`;
  })}catch(error){console.warn('[AvtoVIP explore save]',error)}finally{save.disabled=false}}}
  const exploreCommentCopy={
    az:['Redaktə et','Sil','Şərhi redaktə et','Bu şərh silinsin?','Yadda saxla','Ləğv et','Şərhi dəyişmək alınmadı.','Bağla','Şərhi yazın'],
    en:['Edit','Delete','Edit comment','Delete this comment?','Save','Cancel','Could not change the comment.','Close','Enter your comment'],
    ru:['Редактировать','Удалить','Редактировать комментарий','Удалить этот комментарий?','Сохранить','Отмена','Не удалось изменить комментарий.','Закрыть','Введите комментарий'],
    tr:['Düzenle','Sil','Yorumu düzenle','Bu yorum silinsin mi?','Kaydet','İptal','Yorum değiştirilemedi.','Kapat','Yorumunuzu yazın'],
    ka:['რედაქტირება','წაშლა','კომენტარის რედაქტირება','წაიშალოს ეს კომენტარი?','შენახვა','გაუქმება','კომენტარის შეცვლა ვერ მოხერხდა.','დახურვა','შეიყვანეთ კომენტარი']
  };
  async function openComments(id){
    const ownerId=me?.id;
    const [editLabel,deleteLabel,editTitle,deleteTitle,saveLabel,cancelLabel,failedLabel,closeLabel,editInputLabel]=exploreCommentCopy[lang()]||exploreCommentCopy.az;
    let m=$('#commentsModal');if(m)m.remove();
    m=document.createElement('div');m.id='commentsModal';m.className='av-post-comments-modal explore-post-comments';
    m.innerHTML=`<div class="av-post-comments-card explore-comments-card"><header><strong>${L().comments}</strong><button type="button" class="modal-close" aria-label="${esc(closeLabel)}">×</button></header><div class="av-post-comments-list comments-list"></div>${me?`<div class="av-explore-emoji-panel" hidden></div><form class="av-post-comments-form explore-comment-form" novalidate><div class="explore-comment-compose"><button class="av-comment-emoji explore-comment-emoji-btn" type="button" aria-label="İfadələr"><i class="fa-regular fa-face-smile"></i></button><input maxlength="500" autocomplete="off" enterkeyhint="send" placeholder="${L().comment}"></div><button type="submit" class="explore-comment-send" aria-label="Göndər"><i class="fa-solid fa-paper-plane"></i></button></form>`:''}</div>`;
    document.body.append(m);document.documentElement.classList.add('modal-open','av-comments-open');
    m.addEventListener('touchmove',e=>{if(!e.target.closest('.av-post-comments-card'))e.preventDefault();e.stopPropagation()},{passive:false});
    m.addEventListener('wheel',e=>{if(e.target.closest('.av-post-comments-card'))e.stopPropagation()},{passive:true});
    let fitKeyboard=()=>{},historyOwned=false,closed=false;
    const cleanup=()=>{if(closed)return;closed=true;window.visualViewport?.removeEventListener('resize',fitKeyboard);window.visualViewport?.removeEventListener('scroll',fitKeyboard);window.removeEventListener('popstate',onPop);m.remove();document.documentElement.classList.remove('modal-open','av-comments-open')};
    const onPop=()=>cleanup();
    try{history.pushState({avExploreComments:true},'',location.href);historyOwned=true;window.addEventListener('popstate',onPop,{once:true})}catch{}
    const close=()=>{if(closed)return;if(historyOwned){historyOwned=false;history.back()}else cleanup()};
    m.querySelector('.modal-close').onclick=e=>{e.preventDefault();e.stopPropagation();close()};
    m.onclick=e=>{if(e.target===m){e.preventDefault();close()}};
    const list=m.querySelector('.comments-list');
    async function load(){const {data}=await sb.from('listing_comments').select('*').eq('listing_id',id).order('created_at',{ascending:true}).limit(100);const u=[...new Set((data||[]).map(x=>x.user_id))];let ps={};if(u.length){const {data:p}=await sb.from('av_people').select('id,name,surname,avatar_url,membership_tier,is_verified').in('id',u);(p||[]).forEach(x=>ps[x.id]=x)}list.innerHTML=(data||[]).length?(data||[]).map(c=>{const p=ps[c.user_id]||{},tier=p.membership_tier||'free',tierIcon=tier==='vip'?'<i class="fa-solid fa-crown comment-avatar-crown"></i>':tier==='premium'?'<i class="fa-solid fa-gem comment-avatar-gem"></i>':'';return `<div class="comment-row av-post-comment" data-explore-comment-id="${esc(c.id)}"><a class="comment-avatar-shell ${tier}${avatarVerifiedClass(p?.is_verified)}" href="user.html?id=${c.user_id}"><img src="${esc(p.avatar_url||'assets/img/brand/icon-192.png')}" alt="">${tierIcon}</a><div class="comment-main"><div class="comment-meta"><a href="user.html?id=${c.user_id}"><strong><span class="comment-name-text">${esc([p.name,p.surname].filter(Boolean).join(' ')||L().user)}</span>${verifiedIcon(p)}</strong></a><time>${esc(fmtDate(c.created_at))}</time></div><p>${esc(c.body)}</p>${ownerId===c.user_id?`<div class="av-post-comment-actions"><button type="button" data-explore-comment-action="edit">${esc(editLabel)}</button><button type="button" data-explore-comment-action="delete">${esc(deleteLabel)}</button></div>`:''}</div></div>`}).join(''):`<div class="empty-notice">${L().noComments}</div>`}
    list.addEventListener('click',event=>{
      const button=event.target.closest('[data-explore-comment-action]');
      if(!button||!ownerId||me?.id!==ownerId||m.querySelector('dialog[open]'))return;
      const row=button.closest('[data-explore-comment-id]');
      if(!row)return;
      const editing=button.dataset.exploreCommentAction==='edit';
      const dialog=document.createElement('dialog');
      dialog.className='av-comment-dialog-card explore-comment-dialog';
      dialog.setAttribute('aria-labelledby','exploreCommentTitle');
      dialog.innerHTML=`<strong id="exploreCommentTitle">${esc(editing?editTitle:deleteTitle)}</strong>
        ${editing?`<textarea maxlength="500" aria-label="${esc(editInputLabel)}"></textarea>`:''}
        <p role="alert" hidden></p><div><button type="button" data-cancel>${esc(cancelLabel)}</button>
        <button type="button" class="primary">${esc(editing?saveLabel:deleteLabel)}</button></div>`;
      const input=dialog.querySelector('textarea');
      if(input){const text=row.querySelector('p');input.value=text.dataset.vgOriginalComment??text.textContent;}
      const confirm=dialog.querySelector('.primary');
      const status=dialog.querySelector('[role="alert"]');
      dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
      dialog.addEventListener('close',()=>dialog.remove(),{once:true});
      confirm.onclick=async()=>{
        const body=input?.value.trim();
        if(editing&&!body){input.focus();return}
        confirm.disabled=true;
        try{
          const table=sb.from('listing_comments');
          const {data,error}=await (editing?table.update({body}):table.delete())
            .eq('id',row.dataset.exploreCommentId).eq('listing_id',id).eq('user_id',ownerId).select('id').maybeSingle();
          if(error||!data)throw error||new Error(failedLabel);
          if(!editing){
            const counter=document.querySelector(`[data-comments="${CSS.escape(String(id))}"] b`);
            if(counter)counter.textContent=String(Math.max(0,(Number(counter.textContent)||0)-1));
          }
          if(!closed){
            dialog.close();
            await load();
          }
        }catch{
          status.textContent=failedLabel;
          status.hidden=false;
        }finally{confirm.disabled=false}
      };
      m.append(dialog);
      dialog.showModal();
    });
    await load();
    const form=m.querySelector('.explore-comment-form'),input=form?.querySelector('input');
    window.avCommentEmoji?.(m.querySelector('.av-explore-emoji-panel'),m.querySelector('.explore-comment-emoji-btn'),input);
    form?.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();if(!me)return;const body=input.value.trim();if(!body)return;const send=form.querySelector('.explore-comment-send');send.disabled=true;const {error}=await sb.from('listing_comments').insert({listing_id:id,user_id:me.id,body});send.disabled=false;if(!error){input.value='';const counter=document.querySelector(`[data-comments="${CSS.escape(String(id))}"] b`);if(counter)counter.textContent=String((Number(counter.textContent)||0)+1);await load();list.scrollTop=list.scrollHeight}});
    fitKeyboard=()=>{const vv=window.visualViewport;if(!vv||!matchMedia('(max-width:800px)').matches)return;const keyboardOpen=(window.innerHeight-vv.height)>120;m.classList.toggle('keyboard-open',keyboardOpen);m.style.position='fixed';m.style.left='0';m.style.right='0';m.style.top=`${Math.round(vv.offsetTop)}px`;m.style.height=`${Math.round(vv.height)}px`;m.style.bottom='auto';const card=m.querySelector('.explore-comments-card');if(card){const h=Math.max(250,Math.floor(vv.height-(keyboardOpen?6:18)));card.style.maxHeight=`${h}px`;card.style.height=keyboardOpen?`${h}px`:''}};
    window.visualViewport?.addEventListener('resize',fitKeyboard);window.visualViewport?.addEventListener('scroll',fitKeyboard);
    input?.addEventListener('focus',()=>{requestAnimationFrame(fitKeyboard);setTimeout(fitKeyboard,80)});input?.addEventListener('blur',()=>{m.classList.remove('keyboard-open');const card=m.querySelector('.explore-comments-card');if(card){card.style.removeProperty('height');card.style.removeProperty('max-height')}});
  }
    async function saveBlur(){
      try{
        const url=(await window.avtoDb.getProfile(me.id))?.avatar_url;if(!url)return;
        const img=new Image();img.crossOrigin='anonymous';img.src=url;
        await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(reject,1500))]);
        const c=document.createElement('canvas');c.width=c.height=6;c.getContext('2d').drawImage(img,0,0,6,6);
        await sb.rpc('av_save_blur',{thumb:c.toDataURL(),source_url:url})
      }catch{}
    }
  window.avPrivacyBlur=saveBlur;
  async function initPublicUser(){
    const root=$('#publicProfile');if(!root)return;delete root.dataset.vgTier;await auth();
    const id=new URLSearchParams(location.search).get('id');
    if(!id)return root.innerHTML=`<div class="empty-state">${L().notFound}</div>`;
    if(me?.id===id){location.replace('profile.html');return}
    if(!root.dataset.restoreBound){
      root.dataset.restoreBound='1';
      window.addEventListener('pageshow',e=>{if(e.persisted){root.replaceChildren();location.reload()}});
    }
    const countsJob=Promise.resolve(sb.rpc('av_counts',{target:id}));const {data:u,error}=await sb.from('av_people').select('*').eq('id',id).maybeSingle();
    if(error||!u)return root.innerHTML=`<div class="empty-state">${L().notFound}</div>`;
    let following=false,blockedByMe=false,blockedMe=false;
    if(me){
      const [f,b1,b2]=await Promise.all([
        sb.from('user_follows').select('following_id').eq('follower_id',me.id).eq('following_id',id).maybeSingle(),
        sb.from('user_blocks').select('blocked_id').eq('blocker_id',me.id).eq('blocked_id',id).maybeSingle(),
        sb.from('user_blocks').select('blocker_id').eq('blocker_id',id).eq('blocked_id',me.id).maybeSingle()
      ]);following=!!f.data;blockedByMe=!!b1.data;blockedMe=!!b2.data;
    }
    const blocked=blockedByMe||blockedMe||u.blocked,restricted=blocked||u.restricted;
    const counts=blocked?null:(await countsJob).data;
    const followers=counts?.fans??'–',followingN=counts?.following??'–';
    const msg=({az:['Bu hesab gizlidir','Paylaşımları yalnız bir-birini izləyən istifadəçilər görə bilər.','Əməliyyat alınmadı'],en:['This account is private','Only mutual followers can see posts.','Action failed'],ru:['Закрытый аккаунт','Публикации видны только взаимным подписчикам.','Ошибка'],tr:['Bu hesap gizli','Paylaşımları yalnızca karşılıklı takipçiler görebilir.','İşlem başarısız'],ka:['დახურული ანგარიში','პოსტებს მხოლოდ ორმხრივი მიმდევრები ხედავენ.','შეცდომა']})[lang()]||['Bu hesab gizlidir','Paylaşımları yalnız bir-birini izləyən istifadəçilər görə bilər.','Əməliyyat alınmadı'].map(VG.t);
    async function changeBlock(){
      if(!blockedByMe)await saveBlur();
      const r=blockedByMe?await sb.from('user_blocks').delete().eq('blocker_id',me.id).eq('blocked_id',id).select('blocked_id'):await sb.from('user_blocks').insert({blocker_id:me.id,blocked_id:id}).select('blocked_id');
      if(r.error||!r.data?.length)return window.VGNotice(msg[2],{kind:'error'});location.reload()
    }
    async function toggleFollow(){
      const btn=$('#followBtn');if(!btn||btn.disabled)return;btn.disabled=true;
      try{const r=following?await sb.from('user_follows').delete().eq('follower_id',me.id).eq('following_id',id):await sb.from('user_follows').insert({follower_id:me.id,following_id:id});
      if(r.error)return window.VGNotice(msg[2],{kind:'error'});await initPublicUser() }catch{await window.VGNotice(msg[2],{kind:'error'})}finally{btn.disabled=false}
    }
    if(restricted){
      const avatar=blocked?(u.blur_thumb||'assets/img/brand/icon-192.png'):(u.avatar_url||'assets/img/brand/icon-192.png');
      root.innerHTML=`<section class="panel panel-pad avLocked" style="text-align:center;padding:26px 12px">
      <span style="display:inline-block;overflow:hidden;border-radius:50%;width:94px;height:94px"><img width="94" height="94" style="object-fit:cover;${blocked?'filter:blur(8px);transform:scale(1.2)':''}" alt="" src="${esc(avatar)}"></span>
      <h1 style="overflow-wrap:anywhere">${esc([u.name,u.surname].filter(Boolean).join(' ')||L().user)}</h1>
      ${blocked?'':`<div class="avLockedStats"><span><b>${followers}</b> ${L().followers}</span><span><b>${followingN}</b> ${L().followingCount}</span></div><h3 style="margin-top:24px"><i class="fa-solid fa-lock"></i> ${msg[0]}</h3><p class="muted">${msg[1]}</p>`}
      ${me&&!blocked?`<button class="btn" id="followBtn">${following?L().following:L().follow}</button> `:''}
      ${me&&(!blocked||blockedByMe)?`<button class="btn btn-outline" id="blockBtn">${blockedByMe?L().unblock:L().block}</button>`:''}</section>`;
      if($('#followBtn'))$('#followBtn').onclick=toggleFollow;
      if($('#blockBtn'))$('#blockBtn').onclick=changeBlock;
      return
    }
    const flag=u.country_code&&u.country_code.toUpperCase()!=='AM'?String.fromCodePoint(...u.country_code.toUpperCase().split('').map(c=>127397+c.charCodeAt())):'';
    const extra=restricted?{}:await window.VGPlans?.extras(id)||{};
    const tier=u.membership_tier==='dealer'?'<span class="member-badge dealer">'+esc(VG.t('Diler')).toUpperCase()+'</span>':u.membership_tier==='premium'?'<span class="member-badge premium">PREMIUM</span>':u.membership_tier==='vip'?'<span class="member-badge vip">VIP</span>':'';
    const score=Math.max(0,Math.min(100,Math.round(Number(u.trust_score??50)))),stars=Math.max(0,Math.min(5,Math.round(score/10)/2));
    const trustTone=score>=80?'#37d38a':score>=60?'#e2b83c':score>=40?'#ff9f43':'#ef4d56';
    const trust=`<div class="public-trust"><span class="public-trust-circle" style="--score:${score};--trust:${trustTone}"><b>${score}%</b></span><span class="public-trust-copy"><strong>${VG.t('Etibar göstəricisi')}</strong><span>${score}/100</span><span class="public-trust-stars">${Array.from({length:5},(_,i)=>`<i class="fa-solid ${stars-i===.5?'fa-star-half-stroke':'fa-star'} ${i<stars?'earned':''}"></i>`).join('')}</span></span>${['vip','premium'].includes(u.membership_tier)?window.VGPlans?.icon(u.membership_tier,'vg-head-icon')||'':''}</div>`;
    const phone=String(u.phone||''),wa=String(u.whatsapp_phone||'').replace(/\D/g,'');
    const identityHtml=`<button class="public-avatar-btn avatar-shell ${u.membership_tier||'free'}${u.is_verified?' is-verified':''}"><img src="${esc(u.avatar_url||'assets/img/brand/icon-192.png')}" alt=""></button>`;
    root.dataset.vgTier=['vip','premium','dealer'].includes(u.membership_tier)?u.membership_tier:'free';
    const bioText=String(u.bio||'').trim();
    const locationParts = [u.state_name, u.city, u.address].map(value => String(value || '').trim()).filter(Boolean);
    const locationHtml = locationParts.length
      ? `<p class="muted public-location"><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span>${esc(locationParts.join(' · '))}</span></p>`
      : '';
    const nameHtml=`<div class="grow public-profile-copy"><div class="public-name-row"><h1><span class="public-name-label">${esc([u.name,u.surname].filter(Boolean).join(' ')||L().user)}</span>${flag?`<span class="profile-country-wave" aria-label="${esc(u.country_code||'')}" title="${esc(u.country_code||'')}">${esc(flag)}</span>`:''}</h1></div><div class="profile-stats"><span><b id="followerCount">${followers}</b>${L().followers}</span><span><b>${followingN}</b>${L().followingCount}</span></div>${trust}${restricted?'':`${bioText?`<div class="public-bio-wrap"><p class="public-bio">${esc(bioText)}</p><button type="button" class="public-bio-more" hidden>Davamına bax</button></div>`:''}${locationHtml}`}</div>`;
    let actionHtml='';
    if(me){
      if(!restricted)actionHtml+=`<button class="btn btn-sm fixed-action" id="followBtn">${following?L().following:L().follow}</button>`;
      actionHtml+=`<button class="btn btn-outline btn-sm danger-block-btn fixed-action" id="blockBtn"><i class="fa-solid fa-user-slash"></i> ${blockedByMe?L().unblock:L().block}</button>`;
    }
    if(!restricted){
      const call=phone?`<a class="btn btn-sm public-call" href="tel:${esc(phone)}"><i class="fa-solid fa-phone"></i> Zəng</a>`:'<button class="btn btn-outline btn-sm" disabled><i class="fa-solid fa-phone"></i> Zəng</button>';
      const wat=wa?`<a class="btn btn-sm public-wa" target="_blank" rel="noopener" href="https://wa.me/${wa}"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>`:'<button class="btn btn-outline btn-sm" disabled>WhatsApp</button>';
      actionHtml+=`<div class="public-contact-actions">${phone?call:""}${wa?wat:""}${u.can_dm?`<a class="btn btn-sm public-message" id="publicMessageBtn" href="mesajlar.html?with=${id}"><i class="fa-regular fa-comment"></i>${L().message}</a>`:""}</div>`;
    }
    const actions=`<div class="public-profile-actions">${actionHtml}</div>`;
    const publicCopy=({
      az:['Elanlar','Lent','Hələ elan yoxdur.','Hələ lent paylaşımı yoxdur.','Hələ Reels videosu yoxdur.','Təhlükəsiz alış','Ödəniş etməzdən əvvəl nəqliyyat vasitəsini və ya texnikanı, eləcə də sənədlərini yerində yoxlayın. Şübhəli hallarda platformadakı şikayət funksiyasından istifadə edin.'],
      en:['Listings','Feed','No listings yet.','No feed posts yet.','No Reels yet.','Safe purchase','Before paying, inspect the vehicle or equipment and its documents in person. Use the platform’s report feature if anything looks suspicious.'],
      ru:['Объявления','Лента','Объявлений пока нет.','Публикаций пока нет.','Роликов пока нет.','Безопасная покупка','Перед оплатой осмотрите транспорт или технику и проверьте документы на месте. В подозрительных случаях отправьте жалобу через платформу.'],
      tr:['İlanlar','Akış','Henüz ilan yok.','Henüz akış gönderisi yok.','Henüz Reels videosu yok.','Güvenli alışveriş','Ödeme yapmadan önce aracı veya ekipmanı ve belgelerini yerinde kontrol edin. Şüpheli durumlarda platformun şikâyet özelliğini kullanın.'],
      ka:['განცხადებები','ლენტი','განცხადებები ჯერ არ არის.','პოსტები ჯერ არ არის.','Reels ვიდეოები ჯერ არ არის.','უსაფრთხო შეძენა','გადახდამდე ადგილზე შეამოწმეთ სატრანსპორტო საშუალება ან ტექნიკა და მისი დოკუმენტები. საეჭვო შემთხვევაში გამოიყენეთ პლატფორმის საჩივრის ფუნქცია.']
    })[lang()]||['Elanlar','Lent','Hələ elan yoxdur.','Hələ lent paylaşımı yoxdur.','Hələ Reels videosu yoxdur.','Təhlükəsiz alış','Ödəniş etməzdən əvvəl nəqliyyat vasitəsini və ya texnikanı, eləcə də sənədlərini yerində yoxlayın. Şübhəli hallarda platformadakı şikayət funksiyasından istifadə edin.'].map(VG.t);
    const content=restricted?'':`<section class="panel panel-pad public-content-panel"><div class="public-content-tabs"><button class="active" data-public-tab="ads">${publicCopy[0]}</button><button data-public-tab="feed">${publicCopy[1]}</button><button data-public-tab="reels">Reels</button></div><div id="vgPublicFilters" data-public-pane="ads"></div><div id="publicListings" class="listing-grid" data-public-pane="ads"></div><div id="publicFeed" class="public-social-grid" data-public-pane="feed" hidden></div><div id="publicReels" class="public-social-grid" data-public-pane="reels" hidden></div></section><section class="panel panel-pad public-safe-buy"><div class="section-head"><h3>${publicCopy[5]}</h3></div><p class="muted small">${publicCopy[6]}</p></section>`;
    root.innerHTML=`<section class="public-profile-head panel ${u.membership_tier||'free'}"><div class="public-profile-map" aria-hidden="true"><div id="publicProfileMapCanvas"></div><span class="public-map-label">${esc([u.state_name,u.city].filter(Boolean).join(' · '))}</span></div>${tier}<div class="public-profile-main">${identityHtml}${nameHtml}</div>${actions}</section>${restricted?"":window.VGPlans?.identityExtras(u,extra)||""}${content}`;
    const bioEl=root.querySelector('.public-bio'),bioMore=root.querySelector('.public-bio-more');
    if(bioEl&&bioMore){requestAnimationFrame(()=>{const clipped=bioEl.scrollHeight>bioEl.clientHeight+2;if(clipped)bioMore.hidden=false});bioMore.onclick=()=>{const expanded=bioEl.classList.toggle('expanded');bioMore.textContent=VG.t(expanded?'Gizlət':'Davamına bax')};const measure=()=>{if(!bioEl.classList.contains('expanded'))bioMore.hidden=bioEl.scrollHeight<=bioEl.clientHeight+2};new MutationObserver(measure).observe(bioEl,{childList:true,characterData:true,subtree:true})}
    void (async()=>{try{
      const node=$('#publicProfileMapCanvas');
      if(!u.country_code)node?.parentElement.remove();
      if(node&&u.country_code){
        const waitLeaflet=async()=>{for(let i=0;i<30&&!window.L;i++)await new Promise(r=>setTimeout(r,50));return window.L};
        const Leaflet=await waitLeaflet();
        if(Leaflet){
          const resolved=await window.AvtoVIPInternational.profileLocation(u.country_code,u.city,u.state_name,document.documentElement.lang||'az'),pos=resolved.pos;if(!node.isConnected)return;
          const map=Leaflet.map(node,{zoomControl:false,attributionControl:false,dragging:false,scrollWheelZoom:false,doubleClickZoom:false,boxZoom:false,keyboard:false,touchZoom:false,zoomSnap:.25,fadeAnimation:false,markerZoomAnimation:false});
          Leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,updateWhenIdle:true,keepBuffer:1}).addTo(map);
          map.setView([pos[0],pos[1]],pos[2],{animate:false});
          const pinIcon=Leaflet.divIcon({className:'public-location-pin-wrap',html:'<span class="public-location-pin"><i></i></span>',iconSize:[22,30],iconAnchor:[11,28]});
          if(resolved.resolved)Leaflet.marker([pos[0],pos[1]],{icon:pinIcon,interactive:false,keyboard:false}).addTo(map);
          const positionPin=()=>{if(!node.isConnected)return;map.invalidateSize(false);map.setView([pos[0],pos[1]],pos[2],{animate:false});if(!resolved.resolved)return;const w=node.clientWidth||0,h=node.clientHeight||0;if(!w||!h)return;const mobile=matchMedia('(max-width:700px)').matches,target=Leaflet.point(w*(mobile?.78:.68),h*(mobile?.50:.48)),current=map.latLngToContainerPoint([pos[0],pos[1]]),dx=current.x-target.x,dy=current.y-target.y;if(Math.abs(dx)>.5||Math.abs(dy)>.5)map.panBy([dx,dy],{animate:false})};
          requestAnimationFrame(()=>requestAnimationFrame(positionPin));
          setTimeout(positionPin,140);
          setTimeout(positionPin,420);
          node.dataset.mapReady='1';
        }
      }
    }catch(e){console.warn('[public-profile-map]',e?.message||e)}})();
    root.querySelector('.public-avatar-btn').onclick=()=>avatarViewer(u.avatar_url||'assets/img/brand/icon-192.png');
    $('#followBtn')?.addEventListener('click',toggleFollow);
    $('#blockBtn')?.addEventListener('click',changeBlock);
    if(!restricted){
      const [lr,pr]=await Promise.all([
        sb.from('av_cards').select('*').eq('user_id',id).in('status',['approved','sold']).order('created_at',{ascending:false}).limit(60),
        sb.from('posts').select('*').eq('user_id',id).order('created_at',{ascending:false}).limit(60)
      ]);
      const list=lr.data||[],posts=pr.data||[];
      const publicListings=$('#publicListings');
      publicListings.addEventListener('click',event=>{const card=event.target.closest('.mini-listing.is-sold');if(!card)return;event.preventDefault();window.VGPlans?.showSoldNotice?.()});
      const renderPublicListings=list=>{publicListings.innerHTML=list.length?list.map(x=>`<${x.status==='sold'?'button type="button"':'a'} class="mini-listing ${x.status==='sold'?'is-sold':''}" ${x.status==='sold'?'':'href="elan.html?id='+encodeURIComponent(x.id)+'"'}><div class="mini-listing-media"><img loading="lazy" decoding="async" src="${esc(x.image_urls?.[0]||'assets/img/brand/icon-512.png')}" alt="">${window.VG43ListingBadges?.(x)||""}${window.VGPlans?.listingTag(x,x.id===extra.pin)||''}${String(x.status)==='sold'?window.VGPlans?.soldStamp?.()||'':''}</div><div class="mini-listing-copy"><strong>${esc(x.brand)} ${esc(x.model)}</strong><span>${money(x.price,x.currency)}</span><time><i class="fa-regular fa-calendar"></i>${fmtDate(x.published_at||x.created_at)}</time></div></${x.status==='sold'?'button':'a'}>`).join(''):`<div class="empty-state">${publicCopy[2]}</div>`;
      };let filterSeq=0;
      async function renderFiltered(category=''){const seq=++filterSeq;let q=sb.from('av_cards').select('*').eq('user_id',id).in('status',['approved','sold']);if(category)q=q.eq('vehicle_category',category);const r=await q.order('created_at',{ascending:false}).limit(60);if(seq!==filterSeq)return;let rows=r.data||[];if(extra.pin){let pr=sb.from('av_cards').select('*').eq('id',extra.pin).eq('user_id',id).eq('status','approved');if(category)pr=pr.eq('vehicle_category',category);const pin=(await pr.maybeSingle()).data;if(seq!==filterSeq)return;if(pin)rows=[pin,...rows.filter(x=>x.id!==pin.id)]}renderPublicListings(rows)}
      renderPublicListings(list);if(extra.pin)await renderFiltered();if(u.membership_tier==='dealer'&&window.VGPlans)VGPlans.filters($('#vgPublicFilters'),renderFiltered);
      const card=p=>{const url=p.media_urls?.[0]||'assets/img/brand/icon-512.png',isVideo=String(p.media_types?.[0]||'').startsWith('video'),href=`${p.is_reel?'reels.html':'lent.html'}#post=${encodeURIComponent(p.id)}&from=profile`,views=Number(p.view_count??p.views_count??p.views??0);return `<a class="public-social-card" data-cover-id="${esc(p.id)}" href="${href}">${isVideo?`<video data-src="${esc(url)}" muted playsinline preload="none"></video>`:`<img src="${esc(url)}" loading="lazy" decoding="async" alt="">`}<span class="public-social-view"><i class="fa-regular fa-eye"></i><b>${views}</b></span><span class="public-social-kind"><i class="fa-solid ${p.is_reel?'fa-clapperboard':'fa-layer-group'}"></i></span></a>`};
      $('#publicFeed').innerHTML=posts.filter(p=>!p.is_reel).map(card).join('')||`<div class="empty-state">${publicCopy[3]}</div>`;
      $('#publicReels').innerHTML=posts.filter(p=>p.is_reel).map(card).join('')||`<div class="empty-state">${publicCopy[4]}</div>`;
      // Safari does not reliably paint the first frame of a paused video without a seek.
      // Load only the visible tab's thumbnails to avoid excessive mobile network/CPU work.
      const showPublicVideoFrame=v=>{
        if(!v.isConnected||v.closest('[data-public-pane]')?.hidden||v.dataset.avFrameReady)return;
        observer?.unobserve(v);v.dataset.avFrameReady='1';
        const src=v.dataset.src,id=v.closest('[data-cover-id]')?.dataset.coverId,poster=window.VGReelPosters?.get(id,src);
        if(poster){v.poster=poster;return}
        v.preload='metadata';v.setAttribute('webkit-playsinline','');
        v.addEventListener('loadedmetadata',()=>{try{if(v.seekable.length)v.currentTime=Math.min(.12,Math.max(.01,(v.duration||1)-.02))}catch{}},{once:true});
        v.src=src;v.load();
      };
      const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting)showPublicVideoFrame(entry.target)},{rootMargin:'150px'}):null;
      const preparePublicVideoFrames=()=>{
        const visible=[...root.querySelectorAll('.public-social-card video')].filter(v=>!v.closest('[data-public-pane]')?.hidden&&!v.dataset.avFrameReady&&!v.dataset.avFramePending);
        if(!visible.length)return;
        visible.forEach(v=>v.dataset.avFramePending='1');
        const rows=visible.map(v=>({id:v.closest('[data-cover-id]').dataset.coverId,media_urls:[v.dataset.src]}));
        const job=window.VGReelPosters?.hydrate(rows);
        Promise.race([Promise.resolve(job).catch(()=>{}),new Promise(r=>setTimeout(r,500))]).finally(()=>visible.forEach(v=>{
          delete v.dataset.avFramePending;
          if(v.isConnected&&!v.closest('[data-public-pane]')?.hidden){if(observer)observer.observe(v);else showPublicVideoFrame(v)}
        }));
      };
      preparePublicVideoFrames();
      const tabs=[...root.querySelectorAll('[data-public-tab]')];
      const selectTab=button=>{
        tabs.forEach(tab=>{
          tab.classList.toggle('active',tab===button);
          tab.setAttribute('aria-pressed',String(tab===button));
        });
        root.querySelectorAll('[data-public-pane]').forEach(pane=>pane.hidden=pane.dataset.publicPane!==button.dataset.publicTab);
        preparePublicVideoFrames();
      };
      tabs.forEach(tab=>tab.onclick=()=>selectTab(tab));
      selectTab(tabs[0]);
      const swipe=root.querySelector('.public-content-panel');
      let start;
      swipe.addEventListener('touchstart',event=>{start=event.touches.length===1&&!event.target.closest('.vg-category-filters')?event.touches[0]:null},{passive:true});
      swipe.addEventListener('touchcancel',()=>{start=null},{passive:true});
      swipe.addEventListener('touchend',event=>{
        const origin=start;
        start=null;
        const end=event.changedTouches[0];
        if(!origin||!end)return;
        const dx=end.clientX-origin.clientX,dy=end.clientY-origin.clientY;
        if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy)*1.6)return;
        const next=tabs[tabs.findIndex(tab=>tab.classList.contains('active'))+(dx<0?1:-1)];
        if(next){if(event.cancelable)event.preventDefault();selectTab(next)}
      },{passive:false});

    }
  }
  function avatarViewer(url){const d=document.createElement('div');d.className='avatar-viewer';d.innerHTML=`<button aria-label="${esc(L().close)}">×</button><img src="${esc(url)}" alt="">`;document.body.append(d);document.documentElement.classList.add('modal-open');const close=()=>{d.remove();document.documentElement.classList.remove('modal-open')};d.onclick=e=>{if(e.target===d||e.target.tagName==='BUTTON')close()}}


  async function injectOwnSocialProfile(){
    if(document.body.dataset.page!=='profile'||!me||document.querySelector('.profile-final-shell'))return;const head=$('.profile-head');if(!head||$('#ownSocialStats'))return;
    const [{count:followers},{count:following},{count:blockedCount}]=await Promise.all([sb.from('user_follows').select('*',{count:'exact',head:true}).eq('following_id',me.id),sb.from('user_follows').select('*',{count:'exact',head:true}).eq('follower_id',me.id),sb.from('user_blocks').select('*',{count:'exact',head:true}).eq('blocker_id',me.id)]);
    const stats=document.createElement('div');stats.id='ownSocialStats';stats.className='profile-stats own-social-stats';stats.innerHTML=`<a href="#" data-show-social="followers"><b>${followers||0}</b>${L().followers}</a><a href="#" data-show-social="following"><b>${following||0}</b>${L().followingCount}</a><a href="#" class="blocked-users-link" data-show-social="blocked"><i class="fa-solid fa-user-slash"></i><b>${blockedCount||0}</b><span>${L().blockedUsers}</span></a>`;head.querySelector('.profile-name')?.append(stats);stats.onclick=e=>{const a=e.target.closest('[data-show-social]');if(a){e.preventDefault();openSocialList(a.dataset.showSocial)}};
  }
  async function openSocialList(kind){
    const modal=document.createElement('div');modal.className='social-modal';const title=kind==='followers'?L().followers:kind==='following'?L().followingCount:L().blockedUsers;modal.innerHTML=`<div class="social-modal-card"><div class="social-modal-head"><strong>${title}</strong><button class="modal-close">×</button></div><div class="comments-list"><div class="empty-notice">...</div></div></div>`;document.body.append(modal);document.documentElement.classList.add('modal-open');modal.querySelector('.modal-close').onclick=()=>{modal.remove();document.documentElement.classList.remove('modal-open')};let ids=[];if(kind==='followers'){const {data}=await sb.from('user_follows').select('follower_id').eq('following_id',me.id).order('created_at',{ascending:false});ids=(data||[]).map(x=>x.follower_id)}else if(kind==='following'){const {data}=await sb.from('user_follows').select('following_id').eq('follower_id',me.id).order('created_at',{ascending:false});ids=(data||[]).map(x=>x.following_id)}else{const {data}=await sb.from('user_blocks').select('blocked_id').eq('blocker_id',me.id).order('created_at',{ascending:false});ids=(data||[]).map(x=>x.blocked_id)}const root=modal.querySelector('.comments-list');if(!ids.length){root.innerHTML=`<div class="empty-notice">—</div>`;return}const {data:users}=await sb.from('av_people').select('id,name,surname,avatar_url,membership_tier,is_verified').in('id',ids);const map={};(users||[]).forEach(u=>map[u.id]=u);root.innerHTML=ids.map(id=>{const u=map[id]||{};return `<div class="social-person-row"><a href="user.html?id=${id}"><img src="${esc(u.avatar_url||'assets/img/brand/icon-192.png')}"><strong>${esc([u.name,u.surname].filter(Boolean).join(' ')||L().user)}</strong></a>${kind==='blocked'?`<button class="btn btn-outline btn-sm" data-unblock="${id}">${L().unblock}</button>`:''}</div>`}).join('');root.onclick=async e=>{const b=e.target.closest('[data-unblock]');if(!b)return;await sb.from('user_blocks').delete().eq('blocker_id',me.id).eq('blocked_id',b.dataset.unblock);b.closest('.social-person-row').remove()};
  }

  function setupCustomSelects(){
    const skip=s=>s.id==='langSelect'||['color','filterColor'].includes(s.id)||s.classList.contains('native-color-select')||s.dataset.customSelect==='off';
    const closeAll=()=>document.querySelectorAll('.av-select-menu').forEach(m=>m.remove());
    function enhance(sel){
      if(!sel||skip(sel)||sel.dataset.avSelect==='1')return;sel.dataset.avSelect='1';sel.classList.add('av-native-select');
      const wrap=document.createElement('div');wrap.className='av-select';sel.parentNode.insertBefore(wrap,sel);wrap.appendChild(sel);
      const btn=document.createElement('button');btn.type='button';btn.className='av-select-btn';btn.innerHTML='<span></span><i class="fa-solid fa-chevron-down"></i>';wrap.appendChild(btn);
      const isCountry=()=>/country/i.test(sel.id||'')||/country/i.test(sel.name||'');
      const flagFor=v=>{v=String(v||'').trim().toUpperCase();if(!/^[A-Z]{2}$/.test(v))return '';try{return String.fromCodePoint(...[...v].map(c=>127397+c.charCodeAt(0)))}catch{return ''}};
      const optionText=o=>{const raw=o?.textContent?.trim()||'';if(!isCountry()||!o?.value)return raw;const f=flagFor(o.value);return f&& !raw.startsWith(f)?`${f} ${raw}`:raw};
      const registration=sel.id==='regCountry',language=sel.id==='settingsLang';
      function countryLabel(target,o){
        target.textContent=optionText(o);
        if(language&&VG.codes.includes(o?.value)){
          const img=new Image();img.alt='';img.className='vg-option-flag';img.src='assets/img/flags/'+o.value+'.svg';
          target.dataset.noStaticI18n='';target.replaceChildren(img,document.createTextNode(o.textContent));return;
        }
        if(!isCountry()||!o?.value)return;
        if(!/^[A-Z]{2}$/.test(o.value))return;
        const ns='http://www.w3.org/2000/svg';
        const img=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
        img.setAttribute('width','21');img.setAttribute('height','14');img.setAttribute('aria-hidden','true');img.style.flex='none';
        use.setAttribute('href','assets/img/flags/countries.svg#'+o.value);
        img.append(use);
        img.classList.add('vg-country');
        const name=window.AvtoVIPInternational.countryName(o.value,VG.code,o.textContent);
        if(sel.id==='exploreCountrySelect'){const nameEl=document.createElement('span');nameEl.className='vg-explore-country-name';nameEl.textContent=name;target.replaceChildren(img,nameEl);target.title=name;}else target.replaceChildren(img,document.createTextNode(name));
      }
      if(registration){
        sel.tabIndex=-1;btn.setAttribute('aria-haspopup','listbox');
        sel.addEventListener('invalid',e=>{e.preventDefault();btn.focus();btn.setAttribute('aria-invalid','true');btn.click()});
      }
      const sync=()=>{const o=sel.selectedOptions?.[0];countryLabel(btn.querySelector('span'),o);
        if(registration){btn.setAttribute('aria-label',sel.labels?.[0]?.textContent+' '+optionText(o));if(sel.value)btn.removeAttribute('aria-invalid')}btn.disabled=sel.disabled;if(sel.disabled)btn.setAttribute('aria-disabled','true');else btn.removeAttribute('aria-disabled');};sync();
      const open=()=>{closeAll();if(btn.disabled)return;const r=btn.getBoundingClientRect(), menu=document.createElement('div');menu.className='av-select-menu'+(sel.id==='exploreCountrySelect'?' vg-explore-country-menu':'');menu.setAttribute('role','listbox');const width=Math.min(Math.max(r.width,sel.id==='exploreCountrySelect'?245:180),innerWidth-16);
      const gap=5,edge=8,below=Math.max(0,innerHeight-r.bottom-gap-edge),above=Math.max(0,r.top-gap-edge);
      menu.style.left=`${Math.max(edge,Math.min(innerWidth-width-edge,r.left))}px`;
      menu.style.width=`${width}px`;menu.style.visibility='hidden';menu.style.top='0px';menu.style.maxHeight='320px';
      menu.innerHTML=[...sel.options].map((o,i)=>`<button type="button" class="av-select-option ${o.selected?'active':''}" data-i="${i}" ${o.disabled?'disabled':''}>${esc(optionText(o))}</button>`).join('');
      document.body.append(menu);
      if(registration||language||isCountry()){
        menu.classList.add('registration-options');
        const buttons=[...menu.children];
        buttons.forEach((b,i)=>{countryLabel(b,sel.options[i]);b.setAttribute('role','option');b.setAttribute('aria-selected',String(sel.options[i].selected))});
        menu.onkeydown=e=>{
          if(e.key==='Escape'){menu.remove();btn.focus();return}
          if(!['ArrowDown','ArrowUp'].includes(e.key))return;
          e.preventDefault();buttons[(buttons.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();
        };
      }
      // Measure the rendered menu before choosing its edge: short lists must
      // sit next to the triggering control just like scrollable lists.
      const naturalHeight=menu.getBoundingClientRect().height;
      const useAbove=naturalHeight>below&&(naturalHeight<=above||above>below);
      const h=Math.min(320,useAbove?above:below);
      menu.style.maxHeight=`${h}px`;
      const height=menu.getBoundingClientRect().height;
      menu.style.top=`${useAbove?r.top-gap-height:r.bottom+gap}px`;
      menu.style.visibility='';
      if(registration||language||isCountry()){
        const buttons=[...menu.children];
        buttons[sel.selectedIndex]?.focus({preventScroll:true});
        if(buttons[sel.selectedIndex])menu.scrollTop=Math.max(0,buttons[sel.selectedIndex].offsetTop-height/2);
      }
      menu.onclick=e=>{const x=e.target.closest('[data-i]');if(!x)return;sel.selectedIndex=Number(x.dataset.i);sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));sync();menu.remove();if(registration)btn.focus()};setTimeout(()=>document.addEventListener('pointerdown',function closer(e){if(!menu.isConnected){document.removeEventListener('pointerdown',closer,true);return}if(!menu.contains(e.target)&&e.target!==btn){menu.remove();document.removeEventListener('pointerdown',closer,true)}},true),0)};
      btn.onclick=open;sel.addEventListener('avtovip:select-sync',sync);sel.addEventListener('change',sync);new MutationObserver(sync).observe(sel,{childList:true,subtree:true,attributes:true,characterData:true});
    }
    document.querySelectorAll('select').forEach(enhance);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.matches?.('select'))enhance(n);n.querySelectorAll?.('select').forEach(enhance)}))).observe(document.body,{childList:true,subtree:true});
  }

  function setupProfileInfoCollapse(){if(document.body.dataset.page!=='profile'||document.querySelector('.profile-final-shell'))return;const panel=$('#profileInfoPanel'),body=$('#profileInfoBody'),btn=$('#profileInfoToggle');if(!panel||!body||!btn)return;let open=false;const set=v=>{open=!!v;body.hidden=!open;btn.setAttribute('aria-expanded',String(open));btn.innerHTML=`<i class="fa-solid fa-chevron-${open?'up':'down'}"></i>`;panel.classList.toggle('collapsed',!open)};set(open);btn.onclick=()=>set(!open);}
  async function boot(){await VG.ready;buildLanguagePicker();injectHeaderActions();replaceBottomFavorites();localizeExtras();const storyPage=document.body.dataset.page==='create-story';if(storyPage)setupCustomSelects();await auth();if(!storyPage)setupCustomSelects();setupDraftPersistence();refreshBell();injectOwnSocialProfile();setupProfileInfoCollapse();if(document.body.dataset.page==='explore')initExplore();if(document.body.dataset.page==='public-user')initPublicUser();window.addEventListener('avtovip:language',()=>{localizeExtras();const i=$('#exploreSearch');if(i)i.placeholder=L().explorePlaceholder;const sub=$('#exploreSubtitle');if(sub)sub.textContent=L().exploreSubtitle;const title=$('[data-social-title]');if(title)title.textContent=L().explore;const feed=$('#exploreFeed');if(feed&&!feed.querySelector('.explore-card'))feed.innerHTML=`<div class="empty-state">${L().noExplore}</div>`;const favEmpty=$('#favoritesGrid .empty-state');if(favEmpty)favEmpty.textContent=L().favoriteEmpty;const stats=$('#ownSocialStats');if(stats){const links=stats.querySelectorAll('[data-show-social]');if(links[0])links[0].lastChild.textContent=L().followers;if(links[1])links[1].lastChild.textContent=L().followingCount;const sp=links[2]?.querySelector('span');if(sp)sp.textContent=L().blockedUsers}});if(me){const notifChannel=sb.channel(`notif-live-${me.id}`).on('postgres_changes',{event:'*',schema:'public',table:'notifications',filter:`user_id=eq.${me.id}`},event=>{
    if(document.body.dataset.page==='messages'&&event.eventType==='INSERT'){
      document.dispatchEvent(new CustomEvent('avtovip:chat-notification',{detail:event.new}));
    }
    refreshBell();}).subscribe(status=>{if(status==='SUBSCRIBED')document.body.dataset.notificationsRealtime='on';if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')console.warn('[AvtoVIP realtime] notifications',status)});if(document.body.dataset.page==='messages'){
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBell()});
  }
  window.addEventListener('pagehide',event=>{if(!event.persisted)sb.removeChannel(notifChannel).catch(()=>{})})}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
