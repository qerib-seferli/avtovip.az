/* AvtoVİP Professional UI v20 — progressive UX layer; preserves marketplace contracts. */
(()=>{'use strict';
 // İstifadəçi xəbərdarlıqları: brauzer pəncərəsi deyil, VelozaGo dialoqu.
 window.VGNotice=(message,{confirm=false,kind='info',title=''}={})=>new Promise(resolve=>{
   const translate=v=>window.VG?.t?.(v)||v;
   const d=document.createElement('dialog');d.className='vg-notice-dialog vg-notice-'+(confirm?'confirm':kind);
   const symbol=confirm?'fa-circle-question':kind==='error'?'fa-circle-exclamation':kind==='success'?'fa-circle-check':'fa-circle-info';
   d.innerHTML='<i class="fa-solid '+symbol+' vg-notice-symbol" aria-hidden="true"></i><h3></h3><p></p><div class="vg-notice-actions">'+(confirm?'<button type="button" class="btn btn-outline" data-no></button>':'')+'<button type="button" class="btn" data-yes></button></div>';
   d.querySelector('h3').textContent=translate(title||(confirm?'Təsdiq':kind==='error'?'Xəta':kind==='success'?'Uğurlu':'Məlumat'));
   d.setAttribute('aria-label',d.querySelector('h3').textContent);d.querySelector('p').textContent=translate(String(message||''));d.querySelector('[data-yes]').textContent=translate(confirm?'Təsdiq et':'Bağla');
   const no=d.querySelector('[data-no]');if(no){no.textContent=translate('Ləğv et');no.onclick=()=>d.close('no');no.autofocus=true}else d.querySelector('[data-yes]').autofocus=true;
   d.querySelector('[data-yes]').onclick=()=>d.close('yes');
   d.addEventListener('close',()=>{const yes=d.returnValue==='yes';d.remove();resolve(yes)},{once:true});
   document.body.append(d);d.showModal();
 });

 const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
 const sb=window.avtoDb?.client; const page=document.body?.dataset.page||'';
 const lang=()=>localStorage.getItem('avtovip-lang')||'az';
 const T={
  az:{all:'Hamısı',unread:'Oxunmamış',buyers:'Alıcılar',sellers:'Satıcılar',searchMsg:'Mesajlarda axtar...',popular:'Populyar markalar',recent:'Son axtarışlar',categories:'Kateqoriyalar',settings:'Tənzimləmələr',saved:'Saxlanılanlar',history:'Tarixçə',payments:'Ödənişlər',services:'Xidmətlər',profileInfo:'Profil məlumatları',ads:'Elan',likes:'Bəyənilən',google:'Google ilə davam et',or:'və ya'},
  en:{all:'All',unread:'Unread',buyers:'Buyers',sellers:'Sellers',searchMsg:'Search messages...',popular:'Popular makes',recent:'Recent searches',categories:'Categories',settings:'Settings',saved:'Saved',history:'History',payments:'Payments',services:'Services',profileInfo:'Profile information',ads:'Listings',likes:'Liked',google:'Continue with Google',or:'or'},
  ru:{all:'Все',unread:'Непрочитанные',buyers:'Покупатели',sellers:'Продавцы',searchMsg:'Поиск сообщений...',popular:'Популярные марки',recent:'Недавние запросы',categories:'Категории',settings:'Настройки',saved:'Сохранённые',history:'История',payments:'Платежи',services:'Услуги',profileInfo:'Данные профиля',ads:'Объявления',likes:'Понравившиеся',google:'Продолжить с Google',or:'или'},
  tr:{all:'Tümü',unread:'Okunmamış',buyers:'Alıcılar',sellers:'Satıcılar',searchMsg:'Mesajlarda ara...',popular:'Popüler markalar',recent:'Son aramalar',categories:'Kategoriler',settings:'Ayarlar',saved:'Kaydedilenler',history:'Geçmiş',payments:'Ödemeler',services:'Hizmetler',profileInfo:'Profil bilgileri',ads:'İlan',likes:'Beğenilenler',google:'Google ile devam et',or:'veya'},
  ka:{all:'ყველა',unread:'წაუკითხავი',buyers:'მყიდველები',sellers:'გამყიდველები',searchMsg:'შეტყობინებებში ძებნა...',popular:'პოპულარული ბრენდები',recent:'ბოლო ძიებები',categories:'კატეგორიები',settings:'პარამეტრები',saved:'შენახული',history:'ისტორია',payments:'გადახდები',services:'სერვისები',profileInfo:'პროფილის ინფორმაცია',ads:'განცხადებები',likes:'მოწონებული',google:'Google-ით გაგრძელება',or:'ან'}
 }; const t=k=>(T[lang()]||T.az)[k]||k;
 // VG42: bütün daxil olan bildirişlər üçün bir hesab seçimi; Lent/Reels reaksiyası ayrıdır.
 const toneLimits={free:1,vip:3,premium:5,dealer:10};
 const oldTone={free:1,vip:2,premium:4,dealer:6};
 const toneFile=n=>'notification-'+String(n).padStart(2,'0')+'.mp3';
 const reactionFile='reaction.mp3';
 const soundText=v=>String(window.VG?.t?.(v)||v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let soundUser='',soundTier='free',soundPrefs={},soundAudio=null,soundContext=null,previewNode=null;
 let tierExpiry=Infinity,profileRevision=0,profileReady=false;
 const soundKey=()=> 'vg-sounds:'+soundUser;
 const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
 const modeOk=m=>['silent','vibration','sound'].includes(m);
 function readSoundPrefs(){
   let old={};try{old=JSON.parse(localStorage.getItem(soundKey())||'{}')||{}}catch{}
   const tone=Number(old.tone);
   soundPrefs={mode:modeOk(old.mode)?old.mode:(localStorage.getItem('avtovip-sounds')==='off'?'silent':'sound'),
     tone:Number.isInteger(tone)&&tone>=1&&tone<=10?tone:(own(oldTone,old.notification)?oldTone[old.notification]:1),
     reaction:old.reaction==='silent'?'silent':'sound'};
 }
 const soundMode=()=>soundPrefs.mode||'sound';
 const effectiveLimit=()=>Date.now()<tierExpiry?(toneLimits[soundTier]||1):1;
 // Aşağı paketdə standart səslənir, əvvəlki seçim yaddaşdan silinmir.
 const effectiveTone=()=>soundPrefs.tone<=effectiveLimit()?soundPrefs.tone:1;
 function saveSoundPrefs({syncMode=false}={}){
   localStorage.setItem(soundKey(),JSON.stringify(soundPrefs));
   if(syncMode)window.dispatchEvent(new Event('vg-push-sound-change'));
 }
 const audioURL=file=>new URL('assets/sounds/'+file,document.baseURI).href+'?av=vg42';
 const buffers=new Map();
 function audioBuffer(file){
   if(!soundContext)return Promise.reject(Error('Audio unavailable'));
   if(!buffers.has(file)){
     const promise=fetch(audioURL(file)).then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()}).then(b=>soundContext.decodeAudioData(b)).catch(e=>{buffers.delete(file);throw e});
     buffers.set(file,promise);
   }
   return buffers.get(file);
 }
 function primeSound(){
   try{
     const C=window.AudioContext||window.webkitAudioContext;
     if(!C)return;
     if(!soundContext)soundContext=new C();
     if(soundContext.state!=='running')void soundContext.resume().catch(()=>{});
     void audioBuffer(toneFile(effectiveTone())).catch(()=>{});
     void audioBuffer(reactionFile).catch(()=>{});
   }catch{}
 }
 // iOS/Android brauzerinin səs icazəsini ilk real istifadəçi toxunuşunda aç.
 for(const ev of ['pointerdown','touchend','keydown','click'])document.addEventListener(ev,primeSound,{passive:true,capture:true});
 async function playFile(file,{preview=false,deadline=Date.now()+1200,guard=()=>true}={}){
   try{
     if(preview){try{previewNode?.stop()}catch{}soundAudio?.pause()}
     if(soundContext?.state==='running'){
       const remaining=Math.max(0,deadline-Date.now());
       let timer;
       const buffer=await Promise.race([audioBuffer(file),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),remaining)})]).finally(()=>clearTimeout(timer));
       if(!buffer||Date.now()>deadline||!guard())return false;
       if(soundContext.state==='running'){
         const source=soundContext.createBufferSource(),gain=soundContext.createGain();
         source.buffer=buffer;gain.gain.value=.52;source.connect(gain);gain.connect(soundContext.destination);
         if(preview)previewNode=source;
         source.start();return true;
       }
     }
     if(Date.now()>deadline||!guard())return false;
     // Web Audio mövcud deyilsə, brauzerin HTMLAudio icazəsi ilə ehtiyat.
     const audio=new Audio(audioURL(file));audio.volume=.52;if(preview)soundAudio=audio;
     let timer;const result=await Promise.race([audio.play().then(()=>true,()=>false),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),Math.max(0,deadline-Date.now()))})]).finally(()=>clearTimeout(timer));
     if(!result||!guard()||Date.now()>deadline){audio.pause();return false}
     return true;
   }catch{return false}
 }
 const focused=()=>!document.hidden&&(!document.hasFocus||document.hasFocus());
 const currentSlot=()=>!window.avSlots||window.avSlots.slot===(/^avtovip-auth(-[a-f0-9]{32})?$/.test(localStorage.avActive||'')?localStorage.avActive:'avtovip-auth');
 async function sound(kind='notification',preview=false,deadline=Date.now()+1200){
   // Yalnız Lent/Reels-də öz bəyənmə reaksiyasının ayrıca səsi var.
   if(kind==='like'||kind==='story')return true;
   const uid=soundUser,guard=()=>uid===soundUser&&currentSlot()&&(preview||focused());
   if(kind==='reel'){
     if(soundPrefs.reaction==='silent')return true;
     return playFile(reactionFile,{preview,deadline,guard});
   }
   if(!preview){
     if(!guard())return false;
     if(soundMode()==='silent')return true;
     if(soundMode()==='vibration'){try{navigator.vibrate?.(45)}catch{}return true}
   }
   return playFile(toneFile(effectiveTone()),{preview,deadline,guard});
 }
 // Realtime və sistem bildirişləri birlikdə gəldikdə eyni hadisə iki dəfə səslənməsin.
 const recent=new Map();
 function soundTag(n){
   const row=window.VGPush?.normalize(n)||n,[kind]=window.VGPush?.kind(row)||[''];
   const target=row.story_id||row.post_id||row.listing_id||row.comment_id;
   return kind==='message'?'vg-dm-'+String(row.actor_id||row.id):kind==='follow'?'vg-follow-'+String(row.actor_id||row.id):
     target&&row.actor_id&&['like','comment','share','save'].includes(kind)?'vg-'+kind+'-'+row.actor_id+'-'+target:'vg-note-'+row.id;
 }
 function incoming({tag,id='',source='realtime',deadline=Date.now()+1200,uid=soundUser}={}){
   if(!uid||uid!==soundUser||!focused()||!currentSlot())return Promise.resolve(false);
   const now=Date.now();for(const [k,v] of recent)if(now-v.at>12000)recent.delete(k);
   const key=tag||id;if(!key)return sound('notification',false,deadline);
   const previous=recent.get(key);
   if(previous&&((id&&(previous.id===id||previous.pushId===id))||(!previous.paired&&previous.source!==source))){
     if(previous.source!==source){previous.paired=true;if(source==='push'&&id)previous.pushId=id}
     return previous.promise.then(ok=>ok||((source==='push'&&Date.now()<deadline)?sound('notification',false,deadline):false));
   }
   const promise=sound('notification',false,deadline);
   recent.set(key,{id,source,at:now,promise});return promise;
 }
 function renderSoundSettings(){
   const host=$('#vgSoundSettings');if(!host)return;const modeHost=$('#vgSoundModes');if(!profileReady){host.dataset.vg45Pending='1';if(modeHost)modeHost.dataset.vg45Pending='1';return}delete host.dataset.vg45Pending;if(modeHost)delete modeHost.dataset.vg45Pending;
   host.dataset.noStaticI18n='1';host.className='vg-sound-settings vg-sound-'+soundTier;document.body.dataset.vgTier=soundTier;
   const modes=$('#vgSoundModes');
   if(modes){
     modes.dataset.noStaticI18n='1';modes.className='vg-sound-modes vg-sound-'+soundTier;modes.setAttribute('role','group');modes.setAttribute('aria-label',window.VG?.t?.('Səs rejimi')||'Səs rejimi');
     modes.innerHTML=[['silent','bell-slash','Səssiz'],['vibration','mobile-screen-button','Vibrasiya'],['sound','volume-high','Səs']].map(([m,i,l])=>'<button type="button" data-sound-mode="'+m+'" title="'+soundText(l)+'" aria-label="'+soundText(l)+'" aria-pressed="'+(soundMode()===m)+'" class="btn btn-outline btn-sm '+(soundMode()===m?'active':'')+'"><i class="fa-solid fa-'+i+'" aria-hidden="true"></i></button>').join('');
     modes.onclick=e=>{const b=e.target.closest('[data-sound-mode]');if(!b)return;soundPrefs.mode=b.dataset.soundMode;saveSoundPrefs({syncMode:true});renderSoundSettings();if(soundPrefs.mode==='vibration')try{navigator.vibrate?.(45)}catch{}};
   }
   const preview=k=>'<button type="button" class="btn btn-outline btn-sm" data-sound-preview="'+k+'" aria-label="'+soundText('Dinlə')+'" title="'+soundText('Dinlə')+'"><i class="fa-solid fa-play" aria-hidden="true"></i></button>';
   const count=effectiveLimit();let number;try{number=new Intl.NumberFormat(lang(),{useGrouping:false})}catch{number=new Intl.NumberFormat('az',{useGrouping:false})}
   const options=Array.from({length:count},(_,i)=>'<option value="'+(i+1)+'" '+(effectiveTone()===i+1?'selected':'')+'>'+soundText('Səs')+' '+number.format(i+1)+'</option>').join('');
   host.innerHTML='<div class="vg-sound-row"><span><i class="fa-solid fa-bell" aria-hidden="true"></i> '+soundText('Bildiriş')+'</span><select aria-label="'+soundText('Bildiriş')+'" data-sound-kind="tone" '+(count===1||!profileReady?'disabled':'')+'>'+options+'</select>'+preview('notification')+'</div>'+
    '<div class="vg-sound-row"><span><i class="fa-solid fa-clapperboard" aria-hidden="true"></i> '+soundText('Reels / Lent')+'</span><select aria-label="'+soundText('Reels / Lent')+'" data-sound-kind="reaction"><option value="silent" '+(soundPrefs.reaction==='silent'?'selected':'')+'>'+soundText('Səssiz')+'</option><option value="sound" '+(soundPrefs.reaction!=='silent'?'selected':'')+'>'+soundText('Səs')+'</option></select>'+preview('reel')+'</div>'+
    '<p class="muted small">'+soundText('Səs və vibrasiya cihazın və brauzerin icazəsindən asılıdır.')+'</p>';
   const reactionPreview=host.querySelector('[data-sound-preview="reel"]');reactionPreview.disabled=soundPrefs.reaction==='silent';
   host.onclick=async e=>{const b=e.target.closest('[data-sound-preview]');if(!b||b.disabled)return;const ok=await sound(b.dataset.soundPreview,true);if(!ok)window.VGNotice('Səs brauzer tərəfindən bloklanıb.',{kind:'error'})};
   host.onchange=e=>{const k=e.target.dataset.soundKind;if(k==='tone'){const n=Number(e.target.value);if(n>=1&&n<=effectiveLimit()){soundPrefs.tone=n;saveSoundPrefs();if(soundContext)void audioBuffer(toneFile(n)).catch(()=>{})}}
     if(k==='reaction'){soundPrefs.reaction=e.target.value==='silent'?'silent':'sound';saveSoundPrefs();reactionPreview.disabled=soundPrefs.reaction==='silent'}};
 }
 async function setupSoundAccount(id){
   const revision=++profileRevision;
   if(soundUser!==id){soundUser=id;soundTier='free';tierExpiry=Infinity;profileReady=false;recent.clear();readSoundPrefs();renderSoundSettings()}
   if(!id){profileReady=true;renderSoundSettings();return}
   try{
     const u=await window.avtoDb.getProfile(id);
     if(revision!==profileRevision)return;
     if(u){const exp=u.membership_expires_at?Date.parse(u.membership_expires_at):Infinity;
       soundTier=own(toneLimits,u.membership_tier)&&exp>Date.now()?u.membership_tier:'free';tierExpiry=soundTier==='free'?Infinity:exp;profileReady=true}
   }catch{}
   if(revision===profileRevision){if(!profileReady&&$('#vgSoundSettings')){const host=$('#vgSoundSettings');delete host.dataset.vg45Pending;host.textContent=window.VG?.t?.('Alınmadı. Yenidən cəhd et')||'Alınmadı. Yenidən cəhd et'}else renderSoundSettings();if(soundContext)void audioBuffer(toneFile(effectiveTone())).catch(()=>{})}
 }
 readSoundPrefs();renderSoundSettings();
 window.VG?.ready?.then(renderSoundSettings);
 addEventListener('avtovip:language',renderSoundSettings);
 addEventListener('storage',e=>{if(e.key===soundKey()){readSoundPrefs();renderSoundSettings()}});
 window.AvtoVIPSounds={play:sound,incoming};
 function explore(){ /* v24: extra category/popular shortcut block intentionally removed. */ }
 function messages(){const host=$('#avMessageToolsHost'),searchHost=$('#avMessageSearchHost'),list=$('#conversationList');if(!list||!host||host.dataset.ready==='1')return;host.dataset.ready='1';host.className='av-message-tools';host.innerHTML=`<button class="active" data-message-filter="all">${t('all')}</button><button data-message-filter="unread">${t('unread')}</button><button data-message-filter="buyers">${t('buyers')}</button><button data-message-filter="sellers">${t('sellers')}</button>`;window.__avMessageFilter=window.__avMessageFilter||'all';host.addEventListener('click',e=>{const b=e.target.closest('[data-message-filter]');if(!b)return;window.__avMessageFilter=b.dataset.messageFilter;host.querySelectorAll('[data-message-filter]').forEach(x=>x.classList.toggle('active',x===b));window.__avApplyMessageSearch?.()});searchHost.className='explore-search av-message-search';searchHost.innerHTML=`<i class="fa-solid fa-magnifying-glass"></i><input id="avMessageSearch" type="text" inputmode="search" autocomplete="off" placeholder="${t('searchMsg')}"><button id="avMessageSearchClear" class="av-message-search-clear" type="button" aria-label="Təmizlə" hidden><i class="fa-solid fa-xmark"></i></button>`;const input=searchHost.querySelector('input'),clear=searchHost.querySelector('#avMessageSearchClear');const apply=()=>{window.__avMessageSearchQuery=input.value||'';clear.hidden=!input.value;window.__avApplyMessageSearch?.()};input.addEventListener('input',apply);clear.addEventListener('click',()=>{input.value='';apply();input.focus({preventScroll:true})});
 if(window.visualViewport&&!window.__avMessageViewportReady){window.__avMessageViewportReady=true;const syncViewport=()=>{const vv=window.visualViewport;document.documentElement.style.setProperty('--av-visual-height',`${Math.round(vv.height)}px`);const keyboardOpen=(window.innerHeight-vv.height)>120;document.documentElement.classList.toggle('av-keyboard-open',keyboardOpen);if(keyboardOpen&&document.activeElement?.matches?.('#chatInput,#avMessageSearch'))setTimeout(()=>document.activeElement?.scrollIntoView?.({block:'nearest',behavior:'smooth'}),30)};window.visualViewport.addEventListener('resize',syncViewport,{passive:true});window.visualViewport.addEventListener('scroll',syncViewport,{passive:true});window.addEventListener('orientationchange',()=>setTimeout(syncViewport,100),{passive:true});syncViewport()}
 document.addEventListener('focusin',e=>{if(e.target?.matches?.('#chatInput,#avMessageSearch'))setTimeout(()=>e.target.scrollIntoView({block:'nearest',behavior:'smooth'}),180)});}
 async function profile(){if($('.profile-final-shell'))return;const head=$('.profile-head');if(!head||$('.av-profile-actions'))return;const stats=document.createElement('div');stats.className='av-profile-stats';stats.innerHTML=`<div><b id="avFollowers">0</b><span>Takipçi</span></div><div><b id="avFollowing">0</b><span>Takip</span></div><div><b id="avListings">0</b><span>${t('ads')}</span></div><div><b id="avLikes">0</b><span>${t('likes')}</span></div>`;head.append(stats);const actions=document.createElement('div');actions.className='av-profile-actions';actions.innerHTML=`<button data-open-profile><i class="fa-regular fa-user"></i><span>${t('profileInfo')}</span></button><a href="ayarlar.html"><i class="fa-solid fa-gear"></i><span>${t('settings')}</span></a><a href="sevimliler.html"><i class="fa-regular fa-heart"></i><span>${t('saved')}</span></a><a href="odenisler.html"><i class="fa-regular fa-clock"></i><span>${t('history')}</span></a>`;head.after(actions);actions.querySelector('[data-open-profile]').onclick=()=>$('#profileInfoToggle')?.click();try{const cur=await window.avtoDb.current();if(cur.profile?.role==='admin'&&!actions.querySelector('[data-admin-panel]')){const admin=document.createElement('a');admin.href='admin/index.html';admin.dataset.adminPanel='1';admin.className='av-admin-panel-entry';admin.innerHTML='<i class="fa-solid fa-shield-halved"></i><span>Admin panel</span>';actions.append(admin);actions.classList.add('has-admin')}const {data:{session}}=await sb.auth.getSession();const id=session?.user?.id;if(!id)return;const [a,b,c,d]=await Promise.all([sb.from('user_follows').select('*',{count:'exact',head:true}).eq('following_id',id),sb.from('user_follows').select('*',{count:'exact',head:true}).eq('follower_id',id),sb.from('elanlar').select('*',{count:'exact',head:true}).eq('user_id',id),sb.from('listing_likes').select('*',{count:'exact',head:true}).eq('user_id',id)]);$('#avFollowers').textContent=a.count||0;$('#avFollowing').textContent=b.count||0;$('#avListings').textContent=c.count||0;$('#avLikes').textContent=d.count||0}catch{}}
 function createSteps(){
   const form=$('#listingForm');if(!form||$('.av-stepbar'))return;
   const sections=Array.from(form.querySelectorAll('.form-section')).slice(1);
   const groups=[
     {label:'Əsas məlumatlar',section:sections[0],required:['brand','model']},
     {label:'Məkan',section:sections[1],required:['country_code','city']},
     {label:'Qiymət / İl',section:sections[2],required:['price','currency','year','condition']},
     {label:'Texniki',section:sections[3],required:['mileage'],watch:['engine_volume','engine_power','fuel','transmission','drivetrain','body_type','color','seats','owners_count','market_origin','vin']},
     {label:'Əlavə şərtlər',section:sections[4],checks:['is_credit','is_barter','has_accident','is_painted']},
     {label:'Təchizat',section:sections[5],checks:['equipment']},
     {label:'Şəkillər',section:sections[6],images:true},
     {label:'Satıcı / Açıqlama',section:form.elements.namedItem('phone')?.closest('.form-section'),required:['phone'],watch:['whatsapp_phone','description']}
   ];
   const bar=document.createElement('div');bar.className='av-stepbar av-stepbar-live';
   bar.innerHTML=groups.map((g,i)=>`<button type="button" class="av-step-chip is-empty" data-step="${i}"><b>${i+1}</b><span>${g.label}</span></button>`).join('');
   const titleRow=form.previousElementSibling;let clearBtn=null;const listingParams=new URLSearchParams(location.search);const isEditMode=listingParams.has('edit')||listingParams.get('studio')==='1';
   const openDraftClearDialog=()=>{let modal=$('#avDraftClearModal');if(!modal){modal=document.createElement('div');modal.id='avDraftClearModal';modal.className='av-confirm-modal';modal.innerHTML=`<div class="av-confirm-card" role="dialog" aria-modal="true" aria-labelledby="avDraftClearTitle"><div class="av-confirm-icon"><i class="fa-solid fa-broom"></i></div><div class="av-confirm-copy"><strong id="avDraftClearTitle">Yadda qalan məlumatlar təmizlənsin?</strong><span>Yeni elan üçün yadda saxlanmış köhnə məlumatlar silinəcək. Mövcud elanlarınıza toxunulmayacaq.</span></div><div class="av-confirm-actions"><button type="button" class="av-confirm-cancel">Ləğv et</button><button type="button" class="av-confirm-ok"><i class="fa-solid fa-broom"></i> Təmizlə</button></div></div>`;document.body.append(modal);const close=()=>modal.classList.remove('show');modal.addEventListener('click',e=>{if(e.target===modal||e.target.closest('.av-confirm-cancel'))close();if(e.target.closest('.av-confirm-ok')){localStorage.removeItem((window.avSlots?.draft||'avtovip-listing-draft-v2'));form.dataset.avSkipDraftRestore='1';location.href='elan-ver.html?fresh=1'}});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('show'))close()})}requestAnimationFrame(()=>modal.classList.add('show'))};
   if(titleRow){titleRow.classList.add('av-listing-form-title-row');if(!isEditMode){clearBtn=document.createElement('button');clearBtn.type='button';clearBtn.className='av-clear-listing-draft';clearBtn.innerHTML='<i class="fa-solid fa-broom"></i><span>Təmizlə</span>';clearBtn.title='Yadda qalan köhnə elan məlumatlarını təmizlə';titleRow.append(clearBtn);clearBtn.addEventListener('click',openDraftClearDialog)}}
   form.before(bar);
   const hasValue=name=>{const nodes=[...form.querySelectorAll(`[name="${name}"]`)];if(!nodes.length)return false;return nodes.some(el=>!el.disabled&&(el.type==='checkbox'||el.type==='radio'?el.checked:String(el.value??'').trim()!==''))};
   const statusFor=g=>{
     if (g.section?.querySelector('#listingVehicleSpecs') && form.dataset.vehicleCategory && form.dataset.vehicleCategory !== 'car') {
       return [...g.section.querySelectorAll('#listingVehicleSpecs input,#listingVehicleSpecs select')].some(el=>!el.disabled&&el.value!=='')?'complete':'empty';
     }
     if(g.images){const n=$$('#imagePreview .upload-tile',form).length||$('#listingImages',form)?.files?.length||0;return n>=3?'complete':n>0?'partial':'empty'}
     const required=g.required||[], watched=[...required,...(g.watch||[])], checks=g.checks||[];
     if(checks.length){const any=[...g.section?.querySelectorAll('input[type=checkbox]')||[]].some(el=>!el.disabled&&el.checked);return any?'complete':'empty'}
     const any=watched.some(hasValue), allRequired=required.length?required.every(hasValue):any;
     return allRequired?'complete':any?'partial':'empty';
   };
   const update=()=>groups.forEach((g,i)=>{const chip=bar.querySelector(`[data-step="${i}"]`),st=statusFor(g);if(!chip)return;chip.hidden=!!g.section?.hidden;chip.classList.remove('is-complete','is-partial','is-empty');chip.classList.add(`is-${st}`);chip.dataset.state=st;chip.title=st==='complete'?'Tamamlandı':st==='partial'?'Yarımçıqdır':'Doldurulmayıb'});
   bar.addEventListener('click',e=>{const chip=e.target.closest('[data-step]');if(!chip)return;groups[Number(chip.dataset.step)]?.section?.scrollIntoView({behavior:'smooth',block:'start'})});
   form.addEventListener('input',update);form.addEventListener('change',update);
   const preview=$('#imagePreview',form);if(preview)new MutationObserver(update).observe(preview,{childList:true,subtree:true});
   update();setTimeout(update,180);setTimeout(update,700);
 }
 function oauth(){
   const tabs=$('.auth-tabs');if(!tabs||tabs.hidden||$('#googleAuthBtn'))return;
   const box=document.createElement('div');box.className='av-oauth';
   const labels={
    ar:['المتابعة باستخدام {p}','استخدم بريدك الإلكتروني للمتابعة.','تعذر تسجيل الدخول. حاول مجددًا.'],
    az:['{p} ilə davam et','Bu giriş üsulu hazırda aktiv deyil. E-poçtla davam edin.','Giriş alınmadı. Yenidən cəhd edin.'],
    en:['Continue with {p}','This option is unavailable. Continue with email.','Sign-in failed. Please retry.'],
    ru:['Продолжить с {p}','Этот способ недоступен. Войдите по почте.','Не удалось войти. Повторите попытку.'],
    tr:['{p} ile devam et','Bu yöntem etkin değil. E-posta ile devam edin.','Giriş başarısız. Tekrar deneyin.'],
    ka:['გაგრძელება {p}-ით','ეს მეთოდი მიუწვდომელია. გამოიყენეთ ელფოსტა.','შესვლა ვერ მოხერხდა. სცადეთ ხელახლა.']
   };
   const copy=()=>labels[lang()]||labels.en;
   box.innerHTML=`<button id="googleAuthBtn" type="button" class="btn"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.61 20H42V20H24v8h11.3A12 12 0 1 1 32 15l5.7-5.7A20 20 0 1 0 44 24c0-1.37-.14-2.7-.39-4z"/><path fill="#EA4335" d="M6.3 14.69l6.57 4.82A12 12 0 0 1 32 15l5.7-5.7A20 20 0 0 0 6.3 14.69"/><path fill="#34A853" d="M24 44c5.16 0 9.85-1.96 13.4-5.17l-6.19-5.24A12 12 0 0 1 12.86 28.5l-6.52 5.03A20 20 0 0 0 24 44"/><path fill="#4285F4" d="M43.61 20H24v8h11.3a12 12 0 0 1-4.09 5.59l6.19 5.24A20 20 0 0 0 44 24c0-1.37-.14-2.7-.39-4"/></svg><span></span></button>`;
   tabs.after(box);
   const render=()=>{box.querySelector('#googleAuthBtn span').textContent=copy()[0].replace('{p}','Google')};
   render();window.addEventListener('avtovip:language',render);
   const status=$('#authStatus');status.setAttribute('role','status');
   if(new URLSearchParams(location.hash.slice(1)).has('error')||new URLSearchParams(location.search).has('error'))status.textContent=copy()[2];
   box.onclick=async e=>{
     const btn=e.target.closest('button');if(!btn||btn.disabled)return;
     const provider='google';
     for(const b of box.children)b.disabled=true;
     status.textContent='';
     try{
       if(!await window.avtoDb.providerEnabled(provider)){status.textContent=copy()[1];return}
       sessionStorage.setItem('avtovip-oauth-next',new URLSearchParams(location.search).get('next')||'profile.html');
       const options={redirectTo:new URL('login.html?oauth=1',location.href).href};
       if(provider==='google')options.queryParams={prompt:'select_account'};
       const {error}=await sb.auth.signInWithOAuth({provider,options});
       if(error)throw error;
     }catch{status.textContent=copy()[2]}
     finally{for(const b of box.children)b.disabled=false}
   };
 }

 let soundChannel=null,soundChannelId='';
 function watchSounds(id){
   if(soundChannelId===id&&soundChannel)return;
   if(soundChannel){void sb.removeChannel(soundChannel).catch(()=>{});soundChannel=null}
   soundChannelId=id;void setupSoundAccount(id);
   if(!id)return;
   soundChannel=sb.channel(`av-sound-${id}-${Date.now()}`)
     .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:`receiver_id=eq.${id}`},({new:m})=>{
       void (async()=>{if(!await window.VG43Chat?.muted(id,m.sender_id))await incoming({tag:'vg-dm-'+String(m.sender_id||m.id),id:'message-'+m.id,uid:id})})();
     })
     .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:`user_id=eq.${id}`},({new:n})=>{
       if(n.type==='message'||n.actor_id===id||n.is_read)return;
       void incoming({tag:soundTag(n),id:String(n.id),uid:id});
     })
     .on('postgres_changes',{event:'UPDATE',schema:'public',table:'users',filter:`id=eq.${id}`},({new:u})=>{const exp=u.membership_expires_at?Date.parse(u.membership_expires_at):Infinity;const tier=own(toneLimits,u.membership_tier)&&exp>Date.now()?u.membership_tier:'free';if(tier!==soundTier||(tier!=='free'&&exp!==tierExpiry))void setupSoundAccount(id)})
     .subscribe();
 }
 function realtimeSounds(){
   if(!sb)return;
   sb.auth.getSession().then(({data})=>watchSounds(data.session?.user?.id||''));
   sb.auth.onAuthStateChange((event,session)=>{
     if(['SIGNED_IN','SIGNED_OUT','INITIAL_SESSION','USER_UPDATED'].includes(event))setTimeout(()=>watchSounds(session?.user?.id||''),0);
   });
   document.addEventListener('visibilitychange',()=>{if(!document.hidden&&soundUser)void setupSoundAccount(soundUser)});
   addEventListener('pageshow',e=>{if(e.persisted)sb.auth.getSession().then(({data})=>watchSounds(data.session?.user?.id||''))});
   addEventListener('pagehide',()=>{if(soundChannel)void sb.removeChannel(soundChannel).catch(()=>{});soundChannel=null});
 }
 function syncMobileHeaderActions(){
   const a=$('.header-actions');if(!a)return;
   const mobile=matchMedia('(max-width:900px)').matches;
   if(!mobile){
     $$('.av-mobile-social-cross,#avSocialShortcut',a).forEach(x=>x.remove());
     return;
   }

   /* PWA/mobile top bar has one deterministic layout. Theme stays in Settings. */
   const theme=$('#themeBtn');if(theme){theme.hidden=true;theme.style.setProperty('display','none','important');theme.setAttribute('aria-hidden','true')}
   const langHost=a.querySelector('.header-control,.lang-picker-host');if(langHost){langHost.style.setProperty('display','none','important');langHost.setAttribute('aria-hidden','true')}

   /* Old implementations could leave a Reel/Lent shortcut behind. Remove all of them first. */
   $$('.av-mobile-social-cross',a).forEach(x=>x.remove());
   if(page==='feed')$('#avSocialShortcut',a)?.remove();

   /* Mobile/PWA order is fixed: Lent → Favorites → Notifications → Profile.
      Lent does not duplicate itself on the Lent page; Reels stays only in bottom navigation. */
   if(page!=='feed'&&!$('#avSocialShortcut',a)){
     const lent=document.createElement('a');lent.id='avSocialShortcut';lent.className='icon-btn';lent.href='lent.html';
     lent.setAttribute('aria-label','Lent');lent.title='Lent';lent.innerHTML='<i class="fa-solid fa-bolt"></i>';
     a.prepend(lent);vgLabel();
   }

   const lent=$('#avSocialShortcut'),fav=$('#headerFavorites'),notif=$('#notificationBtn'),account=$('#accountBtn');
   [[lent,10],[fav,20],[notif,30],[account,40]].forEach(([el,n])=>{if(el)el.style.setProperty('order',String(n),'important')});
   /* Any obsolete/duplicate Reels shortcut in the header must remain absent. */
   $$('.header-actions a[href="reels.html"],.header-actions [aria-label="Reels"]',document).forEach(x=>x.remove());
 }
 function socialShortcut(){syncMobileHeaderActions()}
 function mobileSocialCross(){syncMobileHeaderActions()}
 function mobileNavReels(){
   const nav=$('.bottom-nav');if(!nav)return;const profileLink=nav.querySelector('a[data-av-original-href],a[data-nav="profile"],a[href="profile.html"]');if(!profileLink)return;
   const mobile=matchMedia('(max-width:800px)').matches;
   if(mobile){if(profileLink.dataset.nav==="reels")return;if(!profileLink.dataset.avOriginalHref){profileLink.dataset.avOriginalHref=profileLink.getAttribute('href')||'profile.html';profileLink.dataset.avOriginalHtml=profileLink.innerHTML}profileLink.href='reels.html';profileLink.dataset.nav='reels';profileLink.innerHTML='<i class="fa-solid fa-clapperboard"></i><span>Reels</span>';profileLink.classList.toggle('active',page==='reels')}
   else if(profileLink.dataset.avOriginalHref){profileLink.href=profileLink.dataset.avOriginalHref;profileLink.dataset.nav='profile';profileLink.innerHTML=profileLink.dataset.avOriginalHtml||'<i class="fa-regular fa-user"></i><span>Profil</span>';profileLink.classList.toggle('active',page==='profile')}
 }
 function vgLabel(){
 const label=window.VG?.t?.('Lent')||'Lent';
 if(page==='feed'||page==='reels')document.title=(page==='feed'?label:'Reels')+' — VelozaGo';
 document.querySelectorAll('a[href="lent.html"]').forEach(a=>{
 a.title=label;a.setAttribute('aria-label',label);
 const span=a.querySelector('span');if(span&&span.textContent!==label)span.textContent=label
 });
 const b=document.querySelector('b');if(page==='create-post'&&b?.textContent==='Lent')b.textContent=label
 }
 addEventListener('avtovip:language',()=>requestAnimationFrame(vgLabel));
 function desktopSocialRail(){if(!matchMedia('(min-width:901px)').matches)return;const nav=$('.bottom-nav');if(!nav||nav.querySelector('[data-av-social-rail]'))return;const ref=nav.querySelector('a[href="mesajlar.html"]');const box=document.createElement('div');box.dataset.avSocialRail='1';box.className='av-social-rail-links';box.innerHTML='<a href="lent.html" class="'+(page==='feed'?'active':'')+'" aria-label="Lent"><i class="fa-solid fa-bolt"></i><span>Lent</span></a><a href="reels.html" class="'+(page==='reels'?'active':'')+'" aria-label="Reels"><i class="fa-solid fa-clapperboard"></i><span>Reels</span></a>';if(ref)ref.before(box);else nav.append(box)}
 function boot(){mobileNavReels();desktopSocialRail();vgLabel();syncMobileHeaderActions();setTimeout(syncMobileHeaderActions,60);setTimeout(syncMobileHeaderActions,260);if(page==='explore')explore();if(page==='messages')messages();if(page==='profile')profile();if(page==='create-listing')createSteps();if(page==='auth')oauth();realtimeSounds()}
 addEventListener('avtovip:language',()=>{ /* app.js + social.js own the full dynamic translation cycle */ });
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();addEventListener('resize',()=>{clearTimeout(window.__avNavResize);window.__avNavResize=setTimeout(()=>{mobileNavReels();syncMobileHeaderActions()},120)},{passive:true});
 addEventListener('load',vgLabel);
 /* Do not observe our own header rebuilds. On iOS WebKit the previous
    observer + remove/reinsert shortcut formed a continuous DOM mutation loop,
    starving taps while the page still scrolled smoothly. The header is already
    synchronized at boot and on resize. */
})();

/* AvtoVIP UI hotfix v23 — removes the recursive DOM observer that could freeze browser/PWA. */
(()=>{'use strict';
 const $=(s,p=document)=>p.querySelector(s);
 const lang=()=>localStorage.getItem('avtovip-lang')||'az';
 const TX={
  az:{settings:'Tənzimləmələr',theme:'Tema',language:'Dil',followers:'Takipçi',following:'Takip',ads:'Elanlar',likes:'Bəyənilən',pull:'Yeniləmək üçün burax'},
  en:{settings:'Settings',theme:'Theme',language:'Language',followers:'Followers',following:'Following',ads:'Listings',likes:'Liked',pull:'Release to refresh'},
  ru:{settings:'Настройки',theme:'Тема',language:'Язык',followers:'Подписчики',following:'Подписки',ads:'Объявления',likes:'Понравившиеся',pull:'Отпустите для обновления'},
  tr:{settings:'Ayarlar',theme:'Tema',language:'Dil',followers:'Takipçiler',following:'Takip',ads:'İlanlar',likes:'Beğenilenler',pull:'Yenilemek için bırak'},
  ka:{settings:'პარამეტრები',theme:'თემა',language:'ენა',followers:'გამომწერები',following:'გამოწერები',ads:'განცხადებები',likes:'მოწონებული',pull:'გასაახლებლად გაუშვით'}
 };
 const t=k=>(TX[lang()]||TX.az)[k]||k;
 const setText=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value};
 function localizeInjected(){
   const railFlag=$('[data-av-rail-flag]'); if(railFlag){railFlag.src=`assets/img/flags/${lang()}.svg`;railFlag.alt=lang().toUpperCase();}
   const spans=document.querySelectorAll('.av-profile-stats span');
   ['followers','following','ads','likes'].forEach((k,i)=>setText(spans[i],t(k)));
   document.querySelectorAll('[data-av-rail-label]').forEach(x=>setText(x,t(x.dataset.avRailLabel)));
   setText($('.av-pull-indicator'),t('pull'));
 }
 function rail(){
   if(!matchMedia('(min-width:901px)').matches)return;
   const nav=$('.bottom-nav'); if(!nav||$('.av-desktop-rail-tools'))return;
   const tools=document.createElement('div'); tools.className='av-desktop-rail-tools';
   tools.innerHTML=`<a class="av-rail-action" href="ayarlar.html"><i class="fa-solid fa-gear"></i><span data-av-rail-label="settings">${t('settings')}</span></a><button class="av-rail-action" type="button" data-av-lang><img class="av-rail-flag" data-av-rail-flag src="assets/img/flags/${lang()}.svg" alt=""><span data-av-rail-label="language">${t('language')}</span></button><button class="av-rail-action" type="button" data-av-theme><i class="fa-solid fa-circle-half-stroke"></i><span data-av-rail-label="theme">${t('theme')}</span></button>`;
   nav.append(tools);
   tools.querySelector('[data-av-theme]').addEventListener('click',()=>$('#themeBtn')?.click());
   tools.querySelector('[data-av-lang]').addEventListener('click',e=>VG.rail(e.currentTarget));
 }
 function pullRefresh(){
   /* Native one-finger scrolling only. Custom pull-to-refresh is intentionally disabled:
      it was competing with Android/PWA vertical gestures and reloading the page. */
   document.querySelector('.av-pull-indicator')?.remove();
 }
 function boot(){rail();pullRefresh();localizeInjected();setTimeout(localizeInjected,250);addEventListener('avtovip:language',()=>requestAnimationFrame(localizeInjected));}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* AvtoVIP v60 — native touch scrolling is intentionally left to the browser.
   Nested rails/panels contain their own overscroll via CSS, so page scrolling stays fluid
   and Android/Chrome pull-to-refresh remains available only from the page top. */
