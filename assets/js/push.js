/* VG41 — cihazın icazəsi, hesab və dil ilə bağlı Web Push. */
(()=>{
'use strict';
const db=window.avtoDb?.client;if(!db)return;
const origin=location.origin, stateCache='vg-push-state-v1', stateURL=origin+'/__vg_push_state__';
const ownerKey='vg-push-owner', deviceKey='vg-push-device', regKey='vg-push-registration';
const t=k=>window.VG?.t?.(k)||k;
const locale=()=>localStorage.getItem('avtovip-lang')||window.VG?.code||document.documentElement.lang||'az';
const support=()=>isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window&&'caches'in window;
const slotCurrent=()=>!window.avSlots||window.avSlots.slot===(/^avtovip-auth(-[a-f0-9]{32})?$/.test(localStorage.avActive||'')?localStorage.avActive:'avtovip-auth');
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const getDevice=()=>{let id=localStorage.getItem(deviceKey);if(!id){id=crypto.randomUUID();localStorage.setItem(deviceKey,id)}return id};
const call=async(name,args={})=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);try{const {data,error}=await db.rpc(name,args).abortSignal(controller.signal);if(error)throw error;return data}finally{clearTimeout(timer)}};
let settingsReady=false;
let user=null,flight=null,rerun=false,epoch=0,busy=false,active=false,problem='',count=0,hasCount=false,reg;
async function worker(){
 if(reg?.active)return reg;
 await navigator.serviceWorker.register('/service-worker.js',{scope:'/',updateViaCache:'none'});
 reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Service Worker timeout')),15000))]);
 return reg;
}
async function state(value){
 if(!('caches'in window))return;
 const c=await caches.open(stateCache);
 if(value)await c.put(stateURL,new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));
 else await c.delete(stateURL);
}
async function appBadge(n){
 try{if(n>0)await navigator.setAppBadge?.(n);else await navigator.clearAppBadge?.()}catch{}
}
async function closeVGNotifications(){
 try{const r=await navigator.serviceWorker.getRegistration('/');for(const n of await r?.getNotifications?.()||[])if(n.tag.startsWith('vg-'))n.close()}catch{}
}
function readMode(uid){try{return JSON.parse(localStorage.getItem('vg-sounds:'+uid)||'{}')?.mode|| (localStorage.getItem('avtovip-sounds')==='off'?'silent':'sound')}catch{return 'sound'}}
function b64(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))}
function sameKey(a,b){return a&&b&&a.byteLength===b.byteLength&&new Uint8Array(a).every((x,i)=>x===b[i])}
async function sync(){
 if(!support()||!user||!slotCurrent()||localStorage.getItem(ownerKey)!==user||Notification.permission!=='granted')return;
 if(flight){rerun=true;return flight}
 const id=user,gen=epoch;
 flight=(async()=>{
  const c=await call('vg_push_config');if(!c?.enabled||!c.public_key)throw Error('Push unavailable');
  const r=await worker();if(gen!==epoch||user!==id||!slotCurrent())return;
  let sub=await r.pushManager.getSubscription();
  const key=b64(c.public_key);
  if(sub&&!sameKey(sub.options.applicationServerKey,key)){await sub.unsubscribe();sub=null}
  if(!sub)sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  if(gen!==epoch||user!==id||!slotCurrent()){await sub.unsubscribe().catch(()=>{});return}
  const j=sub.toJSON();
  const sid=await call('vg_push_register',{p_device:getDevice(),p_endpoint:j.endpoint,p_p256dh:j.keys?.p256dh,p_auth:j.keys?.auth,p_lang:locale(),p_silent:readMode(id)!=='sound'});
  if(gen!==epoch||user!==id||!slotCurrent())return;
  localStorage.setItem(regKey,sid);active=true;problem='';
  if(!hasCount){try{const old=await (await (await caches.open(stateCache)).match(stateURL))?.json();if(old?.uid===id&&old?.sid===sid)count=Number(old.count)||0}catch{}}
  await state({uid:id,sid,count,badgeAt:Date.now()});await appBadge(count);
 })().catch(e=>{active=false;problem='Alınmadı. Yenidən cəhd et';console.warn('[VG push] registration',e.code||e.name)}).finally(()=>{flight=null;render();if(rerun){rerun=false;void sync()}});
 return flight;
}
async function deactivate({remote=true}={}){
 epoch++;rerun=false;active=false;problem='';localStorage.removeItem(ownerKey);localStorage.removeItem(regKey);
 await state(null).catch(()=>{});await appBadge(0);await closeVGNotifications();
 // Qeydiyyat davam edirsə yekunlaşmasını gözlə, sonra serverdə ləğv et.
 if(flight)await flight.catch(()=>{});
 await state(null).catch(()=>{});await appBadge(0);
 if(remote&&user&&localStorage.getItem(deviceKey))try{await call('vg_push_unregister',{p_device:getDevice()})}catch(e){console.warn('[VG push] unregister',e.code||e.name)}
 try{const r=await navigator.serviceWorker?.getRegistration('/');const sub=await r?.pushManager?.getSubscription();if(sub)await sub.unsubscribe()}catch{}
 render();
}
async function beforeSignOut(){if(localStorage.getItem(ownerKey)||localStorage.getItem(regKey))await deactivate()}
async function enable(){
 if(busy)return;
 if(!user){location.href='/login.html?next=ayarlar.html';return}
 if(!support()||isIOS()&&!standalone()){problem='Brauzer quraşdırma pəncərəsini təqdim etmirsə, menyudan “Tətbiqi quraşdır / Ana ekrana əlavə et” seçin.';render();return}
 busy=true;problem='';render();
 try{
  // İcazə tələbini birbaşa istifadəçi klikində başlat.
  const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
  if(permission!=='granted'){problem='Alınmadı. Yenidən cəhd et';return}
  localStorage.setItem(ownerKey,user);await sync();
 }catch{problem='Alınmadı. Yenidən cəhd et'}finally{busy=false;render()}
}
async function disable(){if(busy)return;busy=true;render();try{await deactivate()}finally{busy=false;render()}}
let testFeedbackTimer;
async function test(){
 if(!active||busy)return;clearTimeout(testFeedbackTimer);busy=true;problem='';render();
 try{await call('vg_push_test',{p_device:getDevice()});problem='Göndərilib';testFeedbackTimer=setTimeout(()=>{if(problem==='Göndərilib'){problem='';render()}},1800)}catch{problem='Alınmadı. Yenidən cəhd et'}finally{busy=false;render()}
}
function isActive(){return Boolean(active&&user&&slotCurrent()&&support()&&Notification.permission==='granted'&&localStorage.getItem(ownerKey)===user)}
function renderIndicator(){
 const enabled=isActive(),label=t('Bildirişlər')+' · '+t(enabled?'Aktiv':'Aktiv deyil');
 for(const el of document.querySelectorAll('[data-vg-push-indicator]')){
  el.classList.toggle('is-active',enabled);el.classList.toggle('is-inactive',!enabled);
  el.title=label;el.setAttribute('aria-label',label);
  el.querySelector('i').className='fa-solid '+(enabled?'fa-bell':'fa-bell-slash');
 }
}
function render(){
 renderIndicator();const host=document.getElementById('vgPushSettings');if(!host)return;if(!settingsReady){host.dataset.vg45Pending='1';return}delete host.dataset.vg45Pending;
 const enabled=isActive(),requested=Boolean(user&&localStorage.getItem(ownerKey)===user);
 if(!host.firstElementChild){
  host.dataset.noStaticI18n='1';
  const mode=document.createElement('button');mode.type='button';mode.className='btn btn-outline btn-sm';mode.dataset.vgPushMode='';host.append(mode);
  const testButton=document.createElement('button');testButton.type='button';testButton.className='btn btn-outline btn-sm';testButton.dataset.vgPushTest='';testButton.onclick=test;host.append(testButton);
 }
 const b=host.querySelector('[data-vg-push-mode]'),modeLabel=t(enabled||requested?'Dayandır':'Aktiv et');
 b.innerHTML='<i class="fa-solid '+(enabled?'fa-bell':'fa-bell-slash')+'" aria-hidden="true"></i>';
 b.title=modeLabel;b.setAttribute('aria-label',modeLabel);b.disabled=busy;b.onclick=enabled||requested?disable:enable;b.setAttribute('aria-pressed',String(enabled));b.classList.toggle('is-active',enabled);b.classList.toggle('is-inactive',!enabled);
 const tb=host.querySelector('[data-vg-push-test]'),sent=problem==='Göndərilib';
 tb.innerHTML='<i class="fa-solid '+(sent?'fa-check':'fa-paper-plane')+'" aria-hidden="true"></i>';
 tb.title=t(sent?'Göndərilib':'Göndər');tb.setAttribute('aria-label',tb.title);tb.hidden=!enabled;tb.disabled=busy;tb.classList.toggle('is-sent',sent);
 const status=document.getElementById('vgPushStatus');
 if(status){
  let message=problem&& !sent?problem:'';
  if(!support()||isIOS()&&!standalone())message='Brauzer quraşdırma pəncərəsini təqdim etmirsə, menyudan “Tətbiqi quraşdır / Ana ekrana əlavə et” seçin.';
  if(support()&&Notification.permission==='denied')message=t('Alınmadı. Yenidən cəhd et')+' · '+t('Tənzimləmələr');
  status.textContent=message?t(message):'';status.hidden=!message;
 }
}
async function setCount(n,uid){
 if(user&&uid!==user||!slotCurrent())return;
 count=Math.max(0,Math.trunc(Number(n)||0));hasCount=true;
 if(localStorage.getItem(ownerKey)!==uid||!localStorage.getItem(regKey))return;
 try{await state({uid,sid:localStorage.getItem(regKey),count,badgeAt:Date.now()});await appBadge(count)}catch{}
}
async function checkSession(session){
 const old=user;user=session?.user?.id||null;if(old!==user)settingsReady=false;
 if(!slotCurrent())return;
 if(old&&old!==user){epoch++;count=0;hasCount=false}
 if(localStorage.getItem(ownerKey)&&localStorage.getItem(ownerKey)!==user){
  // Başqa hesabın push məlumatları bu cihazda qalmasın.
  await deactivate({remote:false});settingsReady=true;render();return;
 }
 if(user&&support()&&localStorage.getItem(ownerKey)===user){
  if(Notification.permission==='granted')await sync();else await deactivate();
 }
 settingsReady=true;render();
}
async function handleClick(){
 const url=new URL(location.href),note=url.searchParams.get('vgPush');
 if(!note||!user||!slotCurrent())return;
 if(/^[a-zA-Z0-9_-]{1,120}$/.test(note)){
  const r=await db.from('notifications').update({is_read:true}).eq('user_id',user).eq('id',note);
  if(!r.error){url.searchParams.delete('vgPush');history.replaceState(history.state,'',url);document.dispatchEvent(new Event('avtovip:refresh-bell'))}
 }
}
// Bildiriş tiplərini vahid qaydada təsnif et. Naməlum DB tipi təhlükəsiz ümumi mətn göstərir.
// VG41-R2: canlı notifications sxemi: entity_id, metadata və data.
// Tarixi bildirişlərdə ID URL-də və ya JSONB-də ola bilər.
function vgPushNormalize(input) {
  const n={...input}, meta=n.metadata&&typeof n.metadata==='object'?n.metadata:{}, data=n.data&&typeof n.data==='object'?n.data:{};
  const valid=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(v)?v:'';
  const pick=(...xs)=>xs.map(valid).find(Boolean)||'';
  const entity=String(n.entity_type||'').toLowerCase();
  let route;
  try{const u=new URL(String(n.url||''),'https://velozago.com/');if(u.origin==='https://velozago.com')route=u}catch{}
  const query=route?.searchParams, hash=new URLSearchParams(route?.hash.slice(1)||'');
  n.listing_id=pick(n.listing_id,meta.listing_id,data.listing_id,entity==='listing'?n.entity_id:null,route?.pathname==='/elan.html'?query?.get('id'):null);
  n.story_id=pick(n.story_id,meta.story_id,data.story_id,entity==='story'?n.entity_id:null,query?.get('story'));
  n.post_id=pick(n.post_id,meta.post_id,data.post_id,entity==='post'||entity==='reel'?n.entity_id:null,
    route?.pathname==='/lent.html'||route?.pathname==='/reels.html'?hash.get('post'):null);
  n.place_id=pick(n.place_id,meta.place_id,data.place_id,entity==='place'?n.entity_id:null);
  n.comment_id=pick(n.comment_id,meta.comment_id,data.comment_id);
  if(n.story_id)n.entity_type='story';
  else if(n.post_id)n.entity_type=entity==='reel'||route?.pathname==='/reels.html'?'reel':'post';
  else if(n.listing_id&&!/hekayə|story/i.test(String(n.title||'')))n.entity_type='listing';
  return n;
}
function vgPushKind(n) {
  n=vgPushNormalize(n);
  const type=String(n.type||'').toLowerCase().replace(/[- ]/g,'_');
  const context=[n.entity_type,n.target_type,n.title,n.url].map(x=>String(x||'').toLowerCase()).join(' ');
  let entity=n.entity_type==='story'||n.story_id||/story|hekayə|#stories/.test(type+' '+context)?'story':
    n.entity_type==='reel'||/reel/.test(type+' '+context)?'reel':n.entity_type==='post'||n.post_id||/post|feed|lent|paylaşım/.test(type+' '+context)?'post':
    n.place_id||/place|məkan/.test(type+' '+context)?'place':n.listing_id||/listing|elan/.test(type+' '+context)?'listing':'';
  if(/message|(^|_)dm($|_)|chat/.test(type))return ['message',entity];
  if(/unfollow|unlike|removed|deleted/.test(type))return ['general',entity];
  if(/follow/.test(type))return ['follow',entity];
  if(/price.*(drop|decrease|down)|price_drop/.test(type))return ['price_down','listing'];
  if(/price.*(rise|increase|up)/.test(type))return ['price_up','listing'];
  if(/price/.test(type))return ['price','listing'];
  if(/comment|reply/.test(type))return ['comment',entity];
  if(/like|reaction/.test(type))return ['like',entity];
  if(/share/.test(type))return ['share',entity];
  if(/save|favorit|bookmark/.test(type))return ['save',entity];
  if(/mention|tagged/.test(type))return ['mention',entity];
  if(/payment|wallet|balance|subscription|premium|vip|verification/.test(type))return [/approved|success|accepted|paid|verified/.test(type)?'approved':/reject|declin|fail/.test(type)?'rejected':'payment', 'payment'];
  if(/approv|accept/.test(type))return ['approved',entity];
  if(/reject|declin/.test(type))return ['rejected',entity];
  if(/offer|buyer|order/.test(type))return ['offer',entity];
  return ['general',entity];
}
const vgPushExtra={"az":["paylaşımınızı bəyəndi.","paylaşımınıza şərh yazdı.","paylaşımınızı paylaşdı.","paylaşımınızı yadda saxladı.","sizi qeyd etdi."],"en":["liked your post.","commented on your post.","shared your post.","saved your post.","mentioned you."],"ru":["оценил(а) вашу публикацию.","прокомментировал(а) вашу публикацию.","поделился(ась) вашей публикацией.","сохранил(а) вашу публикацию.","упомянул(а) вас."],"tr":["paylaşımınızı beğendi.","paylaşımınıza yorum yaptı.","paylaşımınızı paylaştı.","paylaşımınızı kaydetti.","sizi etiketledi."],"ka":["მოიწონა თქვენი პოსტი.","დააკომენტარა თქვენი პოსტი.","გააზიარა თქვენი პოსტი.","შეინახა თქვენი პოსტი.","თქვენ მოგნიშნათ."],"ar":["أعجب بمنشورك.","علّق على منشورك.","شارك منشورك.","حفظ منشورك.","أشار إليك."],"de":["hat Ihren Beitrag mit „Gefällt mir“ markiert.","hat Ihren Beitrag kommentiert.","hat Ihren Beitrag geteilt.","hat Ihren Beitrag gespeichert.","hat Sie erwähnt."],"fr":["a aimé votre publication.","a commenté votre publication.","a partagé votre publication.","a enregistré votre publication.","vous a mentionné."],"es":["ha indicado que le gusta tu publicación.","ha comentado tu publicación.","ha compartido tu publicación.","ha guardado tu publicación.","te ha mencionado."],"it":["ha messo Mi piace al tuo post.","ha commentato il tuo post.","ha condiviso il tuo post.","ha salvato il tuo post.","ti ha menzionato."],"pt":["gostou da tua publicação.","comentou a tua publicação.","partilhou a tua publicação.","guardou a tua publicação.","mencionou-te."],"zh-Hans":["赞了你的帖子。","评论了你的帖子。","分享了你的帖子。","收藏了你的帖子。","提到了你。"],"zh-Hant":["對你的貼文按了讚。","留言了你的貼文。","分享了你的貼文。","收藏了你的貼文。","提到了你。"],"ja":["あなたの投稿に「いいね」しました。","あなたの投稿にコメントしました。","あなたの投稿をシェアしました。","あなたの投稿を保存しました。","あなたにメンションしました。"],"ko":["회원님의 게시물을 좋아합니다.","회원님의 게시물에 댓글을 남겼습니다.","회원님의 게시물을 공유했습니다.","회원님의 게시물을 저장했습니다.","회원님을 언급했습니다."],"uk":["вподобав(-ла) вашу публікацію.","прокоментував(-ла) вашу публікацію.","поділився(-лася) вашою публікацією.","зберіг(-ла) вашу публікацію.","згадав(-ла) вас."],"fa":["پست شما را پسندید.","برای پست شما نظر نوشت.","پست شما را به اشتراک گذاشت.","پست شما را ذخیره کرد.","به شما اشاره کرد."],"hi":["ने आपकी पोस्ट पसंद की।","ने आपकी पोस्ट पर टिप्पणी की।","ने आपकी पोस्ट साझा की।","ने आपकी पोस्ट सहेजी।","ने आपका उल्लेख किया।"],"id":["menyukai postingan Anda.","mengomentari postingan Anda.","membagikan postingan Anda.","menyimpan postingan Anda.","menyebut Anda."],"nl":["vindt je bericht leuk.","heeft op je bericht gereageerd.","heeft je bericht gedeeld.","heeft je bericht opgeslagen.","heeft je genoemd."],"pl":["polubił(a) Twój post.","skomentował(a) Twój post.","udostępnił(a) Twój post.","zapisał(a) Twój post.","wspomniał(a) o Tobie."],"vi":["đã thích bài viết của bạn.","đã bình luận về bài viết của bạn.","đã chia sẻ bài viết của bạn.","đã lưu bài viết của bạn.","đã nhắc đến bạn."],"th":["ถูกใจโพสต์ของคุณ","แสดงความคิดเห็นในโพสต์ของคุณ","แชร์โพสต์ของคุณ","บันทึกโพสต์ของคุณ","กล่าวถึงคุณ"]};
function vgPushText(n,t,locale) {
  const [kind,entity]=vgPushKind(n), fields={story:'Hekayə',reel:'Reels',post:'Lent',place:'Məkan',listing:'Elan',payment:'Ödəniş'};
  const topic=fields[entity]?t(fields[entity]):'';
  const join=(...v)=>v.filter(Boolean).join(' · ');
  if(kind==='message'){const c=Number(n.group_count||1);return t('sizə yeni mesaj göndərdi.')+(c>1?' ('+c+')':'')}
  if(kind==='follow')return t('sizi izləməyə başladı.');
  if(kind==='like'&&entity==='story')return t('hekayənizi bəyəndi.');
  if(kind==='comment'&&entity==='story')return t('hekayənizə şərh yazdı.');
  if(kind==='like'&&entity==='listing')return t('elanınızı bəyəndi.');
  if(kind==='comment'&&entity==='listing')return t('elanınıza şərh yazdı.');
  const extra=vgPushExtra[locale];
  if(kind==='mention'&&extra)return extra[4];
  if((entity==='post'||entity==='reel')&&extra&&['like','comment','share','save'].includes(kind))return (entity==='reel'?topic+' · ':'')+extra[['like','comment','share','save'].indexOf(kind)];
  if(kind==='like'||kind==='comment'||kind==='share'||kind==='save')return join(topic,t({like:'Bəyənənlər',comment:'Şərh',share:'Paylaşanlar',save:'Yadda saxlayanlar'}[kind]));
  if(kind==='mention')return join(topic,t('Bildirişlər'));
  if(kind==='price_down'||kind==='price_up'||kind==='price'){
    const prices=n.data&&typeof n.data==='object'?n.data:{};
    const old=prices.old_price,newPrice=prices.new_price;
    let amounts='';
    if(old!==null&&old!==undefined&&newPrice!==null&&newPrice!==undefined&&Number.isFinite(Number(old))&&Number.isFinite(Number(newPrice))){
      try{const f=new Intl.NumberFormat(locale,{maximumFractionDigits:2});amounts=f.format(Number(old))+' → '+f.format(Number(newPrice))}catch{amounts=String(old)+' → '+String(newPrice)}
    }
    return join(topic,t('Qiymət')+(kind==='price_down'?' ↓':kind==='price_up'?' ↑':''),amounts);
  }
  if(kind==='approved'||kind==='rejected')return join(topic,t(kind==='approved'?'Təsdiqlənib':'Rədd edilib'));
  if(kind==='payment')return t('Ödəniş sorğusu');
  if(kind==='offer')return t('Elan / Təklif');
  return join(topic,t('Bildirişlər'));
}
function vgPushRoute(n,origin) {
  n=vgPushNormalize(n);
  const [kind,entity]=vgPushKind(n);
  const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(v)?encodeURIComponent(v):'';
  const actor=id(n.actor_id),listing=id(n.listing_id),story=id(n.story_id),post=id(n.post_id),place=id(n.place_id);
  const allowed=new Set(['','index.html','elan.html','user.html','profile.html','lent.html','reels.html','mesajlar.html','sevimliler.html','ayarlar.html','places.html','odenisler.html','yayim-icaze.html']);
  let u=null;
  try {const parsed=new URL(String(n.url||''),origin+'/');if(n.url&&String(n.url).length<1200&&parsed.origin===origin&&allowed.has(parsed.pathname.slice(1))&&!parsed.username&&!parsed.password)u=parsed;} catch {}
  // Mövcud açılan səhifələrin parametrlərinə uyğunlaşdır.
  if(kind==='message'&&actor)u=new URL('mesajlar.html?with='+actor+(listing?'&listing='+listing:''),origin+'/');
  else if(kind==='follow'&&actor)u=new URL('user.html?id='+actor,origin+'/');
  else if(entity==='story'&&story)u=new URL('index.html?story='+story+'#stories',origin+'/');
  else if((entity==='post'||entity==='reel')&&post)u=new URL((entity==='reel'?'reels.html':'lent.html')+'#post='+post+(kind==='comment'?'&comments=1':''),origin+'/');
  else if(entity==='listing'&&listing)u=new URL('elan.html?id='+listing,origin+'/');
  else if(!u&&entity==='place'&&place)u=new URL('places.html?osm='+place,origin+'/');
  else if(!u&&entity==='payment')u=new URL('profile.html#payments',origin+'/');
  else if(!u&&entity==='story')u=new URL('profile.html#stories',origin+'/');
  if(!u)u=new URL('index.html?vgBell=1',origin+'/');
  return u;
}
// Eyni hadisənin köhnə iki producer qeydi fərqli body/metadata daşıya bilər.
// Yeni şərhlərin comment_id-si ayrıca saxlanılır; tarixçədəki sətirlər silinmir.
function vgPushGroupRows(notes,messages){
  const counts=new Map(),groups=new Map(),older=[];
  for(const m of messages||[])counts.set(m.sender_id,(counts.get(m.sender_id)||0)+1);
  for(const input of notes){
    const n=vgPushNormalize(input);
    if(n.is_read)continue;
    const [kind,entity]=vgPushKind(n),chat=kind==='message',actor=n.actor_id;
    if(chat&&messages&&actor&&!counts.has(actor))continue;
    const target=entity==='story'?n.story_id:entity==='post'||entity==='reel'?n.post_id:entity==='listing'?n.listing_id:entity==='place'?n.place_id:'';
    const key=JSON.stringify(chat||kind==='follow'?[kind,actor]:['like','comment','share','save'].includes(kind)&&target?
      [kind,entity,actor,target,kind==='comment'?n.comment_id||'legacy':'']:
      ['note',n.id]);
    const last=groups.get(key),time=Date.parse(n.created_at);
    if(last&&(chat||kind==='follow'||Math.abs(time-Date.parse(last.created_at))<2500)){
      last.ids.push(n.id);continue;
    }
    if(last)older.push(last);
    groups.set(key,{...n,ids:[n.id],group_count:chat?(counts.get(actor)||n.group_count||1):n.group_count});
  }
  return [...groups.values(),...older].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
}
window.VGPush={normalize:vgPushNormalize,groupRows:vgPushGroupRows,setCount,beforeSignOut,refresh:sync,renderIndicator,isActive,kind:vgPushKind,text:n=>vgPushKind(n)[0]==='general'&&(n.body||n.title)?t(n.body||n.title):vgPushText(n,t,locale()),route:n=>vgPushRoute(n,origin).href};
async function boot(){
 await window.VG?.ready;
 if(location.hash==='#vgPushSettings'){const box=document.getElementById('vgPushSettings');if(box?.closest('details'))box.closest('details').open=true;}
 const s=await db.auth.getSession();await checkSession(s.data?.session);await handleClick();render();
 if(new URL(location.href).searchParams.get('vgBell')==='1'){
  const timer=setInterval(()=>{const btn=document.getElementById('notificationBtn');if(btn){clearInterval(timer);const u=new URL(location.href);u.searchParams.delete('vgBell');history.replaceState(history.state,'',u);btn.click()}},200);setTimeout(()=>clearInterval(timer),6000)
 }
 db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='INITIAL_SESSION')setTimeout(()=>checkSession(session).catch(console.warn),0)});
}
window.addEventListener('avtovip:language',()=>{render();void sync()});
window.addEventListener('vg-push-sound-change',()=>void sync());
window.addEventListener('online',()=>void sync());
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();if(support()&&localStorage.getItem(ownerKey)===user&&Notification.permission!=='granted')void deactivate();else void sync();document.dispatchEvent(new Event('avtovip:refresh-bell'))}});
window.addEventListener('storage',e=>{if(e.key==='avtovip-lang'||(user&&e.key==='vg-sounds:'+user))void sync();if(e.key===ownerKey||e.key===regKey){if(localStorage.getItem(ownerKey)!==user)active=false;render();void sync()}});
navigator.serviceWorker?.addEventListener('message',e=>{
 const p=e.data;
 if(p?.type==='vg-push-refresh'){document.dispatchEvent(new Event('avtovip:refresh-bell'))}
 else if(p?.type==='vg-push-resubscribe')void sync();
 else if(p?.type==='vg-push-sound'&&e.ports?.[0]){
  const port=e.ports[0];
  // Yalnız cari hesab, qeydiyyat və görünən fokuslu pəncərə səs ötürməsini qəbul edir.
  const ok=Boolean(user&&p.uid===user&&slotCurrent()&&localStorage.getItem(ownerKey)===user&&localStorage.getItem(regKey)===p.sid&&!document.hidden&&document.hasFocus()&&Date.now()<p.deadline);
  Promise.resolve((async()=>{if(!ok)return false;if(String(p.tag||'').startsWith('vg-dm-')&&await window.VG43Chat?.muted(user,String(p.tag).slice(6)))return true;return window.AvtoVIPSounds?.incoming?.({tag:p.tag,id:p.id,source:'push',uid:user,deadline:p.deadline})})()).then(handled=>port.postMessage(Boolean(handled)),()=>port.postMessage(false)).finally(()=>port.close());
 }
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>void boot());else void boot();
})();
