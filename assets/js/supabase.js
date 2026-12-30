/* AvtoVİP.az — Supabase bağlantısı. Anon key front-end üçün public açardır.
   SERVICE_ROLE və digər gizli açarlar heç vaxt bu fayla yazılmamalıdır. */
(() => {
  'use strict';

  const SUPABASE_URL = 'https://pihmvkhbeydfzfzjhjeb.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBpaG12a2hiZXlkZnpmempoamViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY5MDQ4MTUsImV4cCI6MjEwMjQ4MDgxNX0.y4ktB7ZTPhknoNkOo928ky3D-EWCYUSiUAiQ9lrRH7U';
  const ADMIN_EMAIL = 'huseyn@avtovip.az';

  if (!window.supabase?.createClient) {
    console.error('Supabase JS kitabxanası yüklənməyib.');
    return;
  }

  const base='avtovip-auth',valid=k=>/^avtovip-auth(-[a-f0-9]{32})?$/.test(k);
  const active=()=>valid(localStorage.avActive)?localStorage.avActive:base;
  const slot=active();
  async function switchTo(key,path='profile.html'){
    if(!valid(key))return;
    await window.VGPush?.beforeSignOut?.();
    localStorage.removeItem('avtovip-account-cache');
    localStorage.avActive=key;location.replace(path)
  }
  function syncSlot(){if(active()!==slot)location.replace('profile.html')}
  addEventListener('storage',syncSlot);addEventListener('pageshow',syncSlot);
  window.avSlots={slot,draft:"avtovip-listing-draft-v2"+(slot===base?"":":"+slot),switchTo,keys:()=>Object.keys(localStorage).filter(valid),
    open:key=>valid(key)&&window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{storageKey:key,detectSessionInUrl:false,autoRefreshToken:false,persistSession:true}})};
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: slot
    },
    realtime: { params: { eventsPerSecond: 10 } }
  });

  // Cihaz abunəliyi hesabdan çıxmazdan əvvəl ləğv edilir.
  const rawSignOut=client.auth.signOut.bind(client.auth);
  client.auth.signOut=async (...args)=>{try{await window.VGPush?.beforeSignOut?.()}catch{}return rawSignOut(...args)};

  let pendingUser;
  function getUser() {
    if (!pendingUser) {
      pendingUser = client.auth.getSession()
        .then(({data}) => data?.session?.user || null)
        .finally(() => { pendingUser = null; });
    }
    return pendingUser;
  }

  const pendingProfiles = new Map();
  function getProfile(id) {
    if (!id) return Promise.resolve(null);
    if (!pendingProfiles.has(id)) {
      const request = Promise.resolve(client.from('users').select('*').eq('id', id).maybeSingle())
        .then(({data, error}) => {
          if (error) console.warn('Profil oxunmadı:', error.message);
          return data || null;
        }).finally(() => {
          if (pendingProfiles.get(id) === request) pendingProfiles.delete(id);
        });
      pendingProfiles.set(id, request);
    }
    return pendingProfiles.get(id);
  }

  // Admin bloklaması: realtime + görünən səhifədə ehtiyat status yoxlaması.
  // Əsas icazə serverdəki VG27 SQL triggerlərindədir.
  let observedUser=null, blocked=false, accountChannel=null, statusFlight=null, statusAt=0, blockDialog=null;
  const blockWords={
    az:['Hesabınız bloklanıb','Hesabınızın fəaliyyəti VelozaGo tərəfindən məhdudlaşdırılıb. Hesabın açılması üçün müraciət göndərə bilərsiniz.','Yenidən yoxla','Hesabdan çıx'],
    en:['Your account is blocked','VelozaGo has restricted your account. You may submit an appeal.','Check again','Sign out'],
    ru:['Ваш аккаунт заблокирован','VelozaGo ограничил доступ. Вы можете подать обращение.','Проверить снова','Выйти'],
    tr:['Hesabınız engellendi','Hesabınız VelozaGo tarafından kısıtlandı. Başvuru gönderebilirsiniz.','Tekrar kontrol et','Çıkış yap'],
    ka:['თქვენი ანგარიში დაბლოკილია','VelozaGo-მ შეზღუდა თქვენი ანგარიში. შეგიძლიათ გაგზავნოთ მიმართვა.','ხელახლა შემოწმება','გასვლა']
  };
  const blockText=()=>blockWords[document.documentElement.lang]||blockWords.en;
  function renderBlock(){
    if(!document.body){document.addEventListener('DOMContentLoaded',renderBlock,{once:true});return}
    if(!blocked||blockDialog?.isConnected)return;
    const d=document.createElement('dialog');d.className='vg-account-blocked';d.setAttribute('aria-labelledby','vgBlockTitle');
    d.style.cssText='position:fixed;inset:0;margin:auto;width:min(92vw,440px);max-width:440px;max-height:90vh;overflow:auto;padding:28px;border:1px solid #ef5161;border-radius:18px;background:#171c25;color:#f5f5f5;text-align:center;box-shadow:0 16px 80px #000b;z-index:2147483647';
    d.innerHTML='<div aria-hidden="true" style="font-size:38px;color:#ef5161">⊘</div><h2 id="vgBlockTitle"></h2><p></p><div style="display:grid;gap:10px;margin-top:20px"><button type="button" class="btn" data-block-check></button><button type="button" class="btn btn-outline" data-block-exit></button></div>';
    const words=blockText();d.querySelector('h2').textContent=words[0];d.querySelector('p').innerHTML=words[1].replace('VelozaGo','<strong style="color:#f5f5f5">Veloza<span style="color:#e8354d">Go</span></strong>');
    const appeal=document.createElement('form');appeal.style.cssText='display:grid;gap:8px;text-align:start;margin-top:12px';const az=document.documentElement.lang==='az';appeal.innerHTML='<label for="vgAppealBody">'+(az?'Müraciətiniz':'Your appeal')+'</label><textarea id="vgAppealBody" required minlength="10" maxlength="2000" rows="4" style="width:100%;resize:vertical;border:1px solid #778395;border-radius:8px;padding:8px;background:#10151d;color:#fff"></textarea><button type="submit" class="btn">'+(az?'Müraciət göndər':'Submit appeal')+'</button><span role="status" style="overflow-wrap:anywhere"></span>';d.querySelector('p').after(appeal);
    appeal.onsubmit=async e=>{e.preventDefault();const button=appeal.querySelector('button'),msg=appeal.querySelector('[role=status]');button.disabled=true;try{const r=await client.rpc('vg_submit_block_appeal',{p_body:appeal.querySelector('textarea').value.trim()});if(r.error)throw r.error;msg.textContent=az?'Müraciət göndərildi.':'Appeal submitted.';appeal.querySelector('textarea').value='';}catch(e){msg.textContent=e.message;button.disabled=false}};
    const check=d.querySelector('[data-block-check]'),out=d.querySelector('[data-block-exit]');check.textContent=words[2];out.textContent=words[3];
    d.addEventListener('cancel',e=>e.preventDefault());
    check.onclick=async()=>{check.disabled=true;try{await checkAccount(observedUser,true)}finally{check.disabled=false}};
    out.onclick=async()=>{out.disabled=true;try{await client.auth.signOut({scope:'local'});localStorage.removeItem('avtovip-account-cache');location.replace(location.pathname.includes('/admin/')?'../login.html':'login.html')}catch{out.disabled=false}};
    const style=document.createElement('style');style.textContent='.vg-account-blocked::backdrop{background:#030508ed!important}.vg-account-blocked button{min-height:44px;border-radius:9px}';d.append(style);
    document.body.append(d);blockDialog=d;d.showModal();
  }
  function applyAccountStatus(status,id){
    if(id!==observedUser)return;
    if(status==='blocked'){blocked=true;renderBlock()}
    else if(status==='active'&&blocked){blocked=false;blockDialog?.close();blockDialog?.remove();blockDialog=null;location.reload()}
  }
  async function checkAccount(id,force=false){
    if(!id)return false;
    if(id!==observedUser)watchAccount(id);
    if(statusFlight)return statusFlight;
    if(!force&&Date.now()-statusAt<5000)return blocked;
    const checkedId=id;
    const task=(async()=>{
      try{let r=await client.rpc('vg_account_status');
        if(r.error?.code==='PGRST202'){const u=await getProfile(checkedId);if(u)r={data:u.status,error:null}}
        if(!r.error&&checkedId===observedUser){statusAt=Date.now();applyAccountStatus(r.data,checkedId)}
      }catch(e){console.warn('[VelozaGo account status]',e)}
      return checkedId===observedUser&&blocked;
    })();
    statusFlight=task;
    try{return await task}finally{if(statusFlight===task)statusFlight=null}
  }
  function watchAccount(id){
    if(observedUser===id)return;
    if(accountChannel){client.removeChannel(accountChannel).catch(()=>{});accountChannel=null}
    observedUser=id||null;blocked=false;statusAt=0;statusFlight=null;
    if(blockDialog){blockDialog.close();blockDialog.remove();blockDialog=null}
    if(!id)return;
    accountChannel=client.channel('vg-account-status-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'users',filter:'id=eq.'+id},event=>{if(event.new?.status)applyAccountStatus(event.new.status,id);else checkAccount(id,true)}).subscribe();
  }
  function refreshAccount(){if(observedUser&&document.visibilityState!=='hidden')checkAccount(observedUser,true)}
  client.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>{watchAccount(session?.user?.id||null);if(session?.user?.id)checkAccount(session.user.id)},0)});
  addEventListener('focus',refreshAccount);addEventListener('online',refreshAccount);
  document.addEventListener('visibilitychange',refreshAccount);
  setInterval(refreshAccount,20000);
  document.addEventListener('click',e=>{if(blocked&&!e.target.closest('.vg-account-blocked')){e.preventDefault();e.stopImmediatePropagation()}},true);

  client.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') pendingProfiles.clear();
  });

  async function storyViewCounts(ids, fallback) {
    if (!ids.length) return new Map();
    const {data, error} = await client.rpc('av_story_view_counts', {p_ids: ids});
    if (error?.code === 'PGRST202') {
      const result = new Map();
      for (let start = 0; start < ids.length; start += 8) {
        const batch = ids.slice(start, start + 8);
        const counts = await Promise.all(batch.map(fallback));
        batch.forEach((id, index) => result.set(id, counts[index]));
      }
      return result;
    }
    return new Map((data || []).map(row => [row.story_id, Number(row.view_count)]));
  }

  async function current() {
    const user = await getUser();
    const profile = user ? await getProfile(user.id) : null;
    return { user, profile };
  }

  async function requireAuth(redirect = true) {
    const user = await getUser();
    if (!user && redirect) {
      const next = encodeURIComponent(location.pathname.split('/').pop() + location.search + (new URLSearchParams(location.search).has('vgPush')?location.hash:''));
      location.href = `login.html?next=${next}`;
    }
    if(user&&await checkAccount(user.id))return null;
    return user;
  }

  async function requireAdmin() {
    const user = await getUser();
    if (!user) {
      location.href = '../login.html?next=admin/index.html';
      return null;
    }
    const profile = await getProfile(user.id);
    if(await checkAccount(user.id))return null;
    if (profile?.role !== 'admin') {
      location.href = '../index.html';
      return null;
    }
    return { user, profile };
  }

  function cleanName(name = 'file') {
    return String(name)
      .normalize('NFKD')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .slice(-90);
  }

  // R2 production adapter for public media. Private messages/stories stay on legacy
  // Storage until recipient-authorized reads and expiry cleanup are deployed.
  const R2_API = 'https://avtovip-media-api.seferovqerib09.workers.dev';
  const R2_CATEGORIES = Object.freeze({avatars:'profile','elan-images':'listing','social-media':'post','story-media':'story','chat-media':'message','place-media':'place'});
  // All supported user-media buckets are R2-only; no legacy upload switch.
  const R2_URL_RE = /^https:\/\/avtovip-media-api\.seferovqerib09\.workers\.dev\/v1\/media\/([0-9a-f-]{36})$/i;
  async function r2Token(){
    const {data,error}=await client.auth.getSession();
    if(error||!data?.session?.access_token)throw new Error('R2 üçün aktiv giriş tələb olunur');
    if(await checkAccount(data.session.user.id))throw new Error('ACCOUNT_BLOCKED: Hesabınız bloklanıb.');
    return data.session.access_token;
  }
  const invalidMessageSessionCodes = new Set([
    'refresh_token_not_found', 'refresh_token_already_used', 'session_not_found', 'session_expired'
  ]);
  function messageMediaSignInRequired() {
    return Object.assign(new Error('Mesaj mediası üçün yenidən giriş edin.'), {
      code: 'MESSAGE_MEDIA_SIGN_IN_REQUIRED'
    });
  }

  let messageMediaRefresh = null;
  async function withMessageMediaSession(request, expectedUserId) {
    const { data, error } = await client.auth.getSession();
    const session = data?.session;
    const userId = session?.user?.id;
    if (invalidMessageSessionCodes.has(error?.code) || (!error && !session)) {
      throw messageMediaSignInRequired();
    }
    if (error || !session?.access_token || !userId || (expectedUserId && expectedUserId !== userId)) {
      throw new Error('R2 üçün aktiv giriş tələb olunur');
    }

    const first = await request(session.access_token);
    if (first.status !== 401) return first;

    const { data: latest, error: latestError } = await client.auth.getSession();
    const current = latest?.session;
    if (invalidMessageSessionCodes.has(latestError?.code) || (!latestError && !current)) {
      throw messageMediaSignInRequired();
    }
    if (current?.user?.id !== userId || !current.access_token) return first;

    let retryToken = current.access_token;
    if (retryToken === session.access_token) {
      if (messageMediaRefresh?.userId !== userId || messageMediaRefresh?.token !== retryToken) {
        const pending = { userId, token: retryToken };
        pending.result = client.auth.refreshSession()
          .then(({ data: refreshed, error: refreshError }) => {
            const next = refreshed?.session;
            return { token: !refreshError && next?.user?.id === userId ? next.access_token : null,
              signInRequired: invalidMessageSessionCodes.has(refreshError?.code) };
          }).catch(() => ({ token: null, signInRequired: false }));
        messageMediaRefresh = pending;
        setTimeout(() => {
          if (messageMediaRefresh === pending) messageMediaRefresh = null;
        }, 15000);
      }
      const refresh = await messageMediaRefresh.result;
      if (refresh.signInRequired) throw messageMediaSignInRequired();
      retryToken = refresh.token;
      if (!retryToken) {
        const state = await client.auth.getSession();
        if (!state.error && !state.data?.session) throw messageMediaSignInRequired();
      }
    }

    if (!retryToken || retryToken === session.access_token) return first;
    const { data: verified } = await client.auth.getSession();
    if (verified?.session?.user?.id !== userId || verified.session.access_token !== retryToken) return first;
    return request(retryToken);
  }

  async function r2Upload(file,category,jwt,onProgress,userId){
    const url = `${R2_API}/v1/media?category=${encodeURIComponent(category)}`;
    const request = token => onProgress ? new Promise((resolve,reject)=>{
      const upload = new XMLHttpRequest();
      upload.open('POST',url);
      upload.responseType = 'json';
      upload.setRequestHeader('Authorization',`Bearer ${token}`);
      upload.setRequestHeader('Content-Type',file.type);
      upload.upload.onprogress = event => {if(event.lengthComputable&&event.total)onProgress(event.loaded/event.total)};
      upload.onload = () => resolve({status:upload.status,ok:upload.status>=200&&upload.status<300,data:upload.response});
      upload.onerror = upload.onabort = () => reject(new Error('R2 upload interrupted'));
      upload.send(file);
    }) : fetch(url,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':file.type},body:file})
      .then(async response=>({status:response.status,ok:response.ok,data:await response.json().catch(()=>null)}));
    const result = category === 'message' ? await withMessageMediaSession(request,userId) : await request(jwt);
    const {data}=result;
    if(!result.ok||!data?.id||!data.url)throw new Error(data?.error||`R2 upload HTTP ${result.status}`);
    return {path:`r2:${data.id}`,url:data.url,provider:'r2',mediaId:data.id};
  }
  // A DB row is persisted before linking. Retry only transient failures; never
  // retry authorization/ownership or "URL not persisted" failures.
  // A persisted entity must remain usable when its /link call encounters a
  // transient outage. Queue only R2 identifiers (never JWTs or media bytes),
  // and reconcile them on the next online/visible session in the same tab.
  const R2_PENDING_LINKS_KEY='avtovip-r2-pending-links-v2';
  const R2_PENDING_MAX_AGE=48*60*60*1000;
  const R2_ENTITY_TYPES=new Set(['profile','listing','post','reel','story','message','place']);
  let r2PendingOwner=null;
  function pendingR2Links(owner=r2PendingOwner){
    if(!owner)return [];
    try{
      const items=JSON.parse(sessionStorage.getItem(R2_PENDING_LINKS_KEY)||'[]');
      if(!Array.isArray(items))return [];
      return items.filter(x=>x&&x.owner===owner&&R2_URL_RE.test(x.url)&&R2_ENTITY_TYPES.has(x.type)&&
        /^[0-9a-f-]{36}$/i.test(x.id)&&Number.isFinite(x.at)&&Date.now()-x.at<R2_PENDING_MAX_AGE).slice(-100);
    }catch{return []}
  }
  function savePendingR2Links(items){
    try{sessionStorage.setItem(R2_PENDING_LINKS_KEY,JSON.stringify(items.slice(-100)))}catch{}
  }
  function enqueueR2Link(url,type,id,owner){
    if(!owner||!R2_URL_RE.test(String(url||''))||!R2_ENTITY_TYPES.has(type))return;
    // A delayed upload/link response must never create work under a different account.
    if(owner!==r2PendingOwner)return;
    const items=pendingR2Links(owner).filter(x=>!(x.url===url&&x.type===type&&x.id===id));
    items.push({url,type,id,owner,at:Date.now()});savePendingR2Links(items);
  }
  function clearPendingR2Link(url,type,id,owner){
    if(!owner||owner!==r2PendingOwner)return;
    const items=pendingR2Links(owner);
    if(items.some(x=>x.url===url&&x.type===type&&x.id===id))
      savePendingR2Links(items.filter(x=>!(x.url===url&&x.type===type&&x.id===id)));
  }
  async function linkR2MediaRequest(mediaUrl,entityType,entityId){
    const match=R2_URL_RE.exec(String(mediaUrl||''));
    if(!match)return null;
    const jwt=await r2Token();
    for(let attempt=0;attempt<3;attempt++){
      let response;
      try{
        response=await fetch(`${R2_API}/v1/media/${match[1]}/link`,{
          method:'POST',headers:{Authorization:`Bearer ${jwt}`,'Content-Type':'application/json'},
          body:JSON.stringify({entity_type:entityType,entity_id:entityId})
        });
      }catch(error){
        if(attempt===2){error.retryable=true;throw error;}
        await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)));
        continue;
      }
      if(response.ok)return match[1];
      const data=await response.json().catch(()=>({}));
      if(![429,500,502,503,504].includes(response.status)||attempt===2){
        const error=new Error(data.error||`R2 media link HTTP ${response.status}`);
        error.retryable=[429,500,502,503,504].includes(response.status);
        throw error;
      }
      await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)));
    }
    throw new Error('R2 media link retry exhausted');
  }
  async function linkR2Media(mediaUrl,entityType,entityId){
    const {data:authData}=await client.auth.getSession();
    const owner=authData?.session?.user?.id||null;
    if(!owner)throw new Error('R2 media əlaqələndirməsi üçün aktiv hesab tələb olunur');
    if(!r2PendingOwner)r2PendingOwner=owner;
    if(r2PendingOwner!==owner)throw new Error('R2 hesabı dəyişib; media əlaqələndirməsi dayandırıldı');
    try{
      const result=await linkR2MediaRequest(mediaUrl,entityType,entityId);
      clearPendingR2Link(mediaUrl,entityType,entityId,owner);
      return result;
    }catch(error){
      if(error.retryable)enqueueR2Link(mediaUrl,entityType,entityId,owner);
      throw error;
    }
  }
  let reconcilingR2Links=false;
  async function reconcilePendingR2Links(){
    if(reconcilingR2Links||document.visibilityState==='hidden'||!navigator.onLine)return;
    const {data:authData}=await client.auth.getSession();
    const owner=authData?.session?.user?.id||null;
    if(!owner||owner!==r2PendingOwner)return;
    const items=pendingR2Links(owner);if(!items.length)return;
    reconcilingR2Links=true;
    try{
      for(const item of items){
        if(owner!==r2PendingOwner)break;
        try{await linkR2MediaRequest(item.url,item.type,item.id);clearPendingR2Link(item.url,item.type,item.id,owner)}
        catch(error){
          // A permanent rejection means the entity was deleted, ownership
          // changed, or the persisted URL no longer matches: do not retry.
          if(!error.retryable)clearPendingR2Link(item.url,item.type,item.id,owner);
        }
      }
    }finally{reconcilingR2Links=false;}
  }
  window.addEventListener('online',()=>{reconcilePendingR2Links().catch(()=>{})});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reconcilePendingR2Links().catch(()=>{})});
  // Wait until auth has restored its session; avoid racing page initialization.
  client.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_OUT'){r2PendingOwner=null;savePendingR2Links([]);return;}
    if(event==='INITIAL_SESSION'||event==='SIGNED_IN'||event==='TOKEN_REFRESHED'){
      r2PendingOwner=session?.user?.id||null;
      setTimeout(()=>reconcilePendingR2Links().catch(()=>{}),1000);
    }
  });
  async function unlinkR2Media(mediaUrl,entityType,entityId){
    const match=R2_URL_RE.exec(String(mediaUrl||''));if(!match)return null;
    // The entity may already have been removed from the DB. Retry only
    // temporary transport/server errors; 403/409 mean deletion is unsafe.
    for(let attempt=0;attempt<3;attempt++){
      try{
        const jwt=await r2Token();
        const response=await fetch(`${R2_API}/v1/media/${match[1]}/unlink`,{
          method:'POST',headers:{Authorization:`Bearer ${jwt}`,'Content-Type':'application/json'},
          body:JSON.stringify({entity_type:entityType,entity_id:entityId}),cache:'no-store'
        });
        const data=await response.json().catch(()=>null);
        if(!response.ok){
          const error=new Error(`R2 unlink HTTP ${response.status}: ${data?.error||'Unknown error'} [${entityType}/${entityId}, ${match[1]}]`);
          error.retryable=[408,429,500,502,503,504].includes(response.status);
          throw error;
        }
        if(data?.unlinked!==true||data?.id!==match[1])
          throw Object.assign(new Error('R2 unlink confirmation missing or mismatched'),{retryable:false});
        return match[1];
      }catch(error){
        if(error?.retryable===false||attempt===2)throw error;
        await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));
      }
    }
  }
  // Retry only transient R2 deletion failures while the same authenticated
  // owner is active. Never persist tokens or bypass Worker reference checks.
  const R2_PENDING_DELETES_KEY='avtovip-r2-pending-deletes-v1';
  const R2_PENDING_DELETES_AGE=24*60*60*1000;
  let reconcilingR2Deletes=false;
  function pendingR2Deletes(owner){
    if(!owner)return [];
    try{
      const items=JSON.parse(sessionStorage.getItem(R2_PENDING_DELETES_KEY)||'[]');
      return Array.isArray(items)?items.filter(x=>x&&x.owner===owner&&
        /^[0-9a-f-]{36}$/i.test(x.id)&&Number.isFinite(x.at)&&
        Date.now()-x.at>=0&&Date.now()-x.at<R2_PENDING_DELETES_AGE).slice(-100):[];
    }catch{return []}
  }
  function savePendingR2Deletes(items){
    try{sessionStorage.setItem(R2_PENDING_DELETES_KEY,JSON.stringify(items.slice(-100)))}catch{}
  }
  function queueR2Delete(id,owner){
    if(!owner||owner!==r2PendingOwner)return;
    const items=pendingR2Deletes(owner).filter(x=>x.id!==id);
    items.push({id,owner,at:Date.now()});savePendingR2Deletes(items);
  }
  function clearR2Delete(id,owner){
    if(owner&&owner===r2PendingOwner)
      savePendingR2Deletes(pendingR2Deletes(owner).filter(x=>x.id!==id));
  }
  async function reconcilePendingR2Deletes(){
    if(reconcilingR2Deletes||!r2PendingOwner)return;
    reconcilingR2Deletes=true;
    const owner=r2PendingOwner;
    try{
      for(const item of pendingR2Deletes(owner)){
        if(owner!==r2PendingOwner)break;
        try{await r2Remove(item.id,{skipQueue:true});clearR2Delete(item.id,owner)}
        catch(error){
          // 409/423/403 are not transient. Keep no retry work for those.
          if(error?.retryable===false)clearR2Delete(item.id,owner);
        }
      }
    }finally{reconcilingR2Deletes=false}
  }
  window.addEventListener('online',()=>reconcilePendingR2Deletes().catch(()=>{}));
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible')reconcilePendingR2Deletes().catch(()=>{});
  });
  client.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_OUT'){savePendingR2Deletes([]);return;}
    if(['INITIAL_SESSION','SIGNED_IN','TOKEN_REFRESHED'].includes(event)&&session?.user?.id)
      setTimeout(()=>reconcilePendingR2Deletes().catch(()=>{}),1500);
  });
  async function r2Remove(id,{skipQueue=false}={}){
    // Network interruption or a temporary Worker/DB failure should not leave
    // an uploaded object orphaned after the domain row has been removed.
    // Retrying DELETE is safe because the Worker verifies ownership, checks
    // authoritative references, and treats an already-deleted ID idempotently.
    // Never retry a 409/423: another live reference may still exist.
    let lastError=null;
    for(let attempt=0;attempt<3;attempt++){
      try{
        const jwt=await r2Token();
        const response=await fetch(`${R2_API}/v1/media/${id}`,{
          method:'DELETE',headers:{Authorization:`Bearer ${jwt}`},cache:'no-store'
        });
        const data=await response.json().catch(()=>null);
        // HTTP 423 means the Worker deployment has deletion disabled, NOT
        // that another database row references the media. Distinguish this
        // from HTTP 409 (a real live reference) in production diagnostics.
        if(response.status===423){
          throw Object.assign(new Error(`R2 DELETE disabled (HTTP 423): ${data?.error||'R2_DELETE_ENABLED is not true'} [${id}]`),{retryable:false,httpStatus:423});
        }
        if(response.status===409){
          throw Object.assign(new Error(`R2 media still referenced (HTTP 409): ${data?.error||'Active database/media_links reference'} [${id}]`),{retryable:false,httpStatus:409});
        }
        if(!response.ok){
          const error=new Error(`R2 DELETE HTTP ${response.status}: ${data?.error||'Unknown error'} [${id}]`);
          // Retry only transient failures, not authorization or active links.
          error.retryable=[408,429,500,502,503,504].includes(response.status);
          error.httpStatus=response.status;
          throw error;
        }
        if(data?.deleted!==true || data?.id!==id)
          throw Object.assign(new Error('R2 deletion confirmation missing or mismatched'),{retryable:false});
        return;
      }catch(error){
        lastError=error;
        if(error?.retryable===false||attempt===2)break;
        // fetch() network errors are retryable; unknown HTTP failures above
        // are explicitly classified before reaching this point.
        await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));
      }
    }
    if(!skipQueue&&lastError?.retryable!==false&&r2PendingOwner){
      queueR2Delete(id,r2PendingOwner);
      console.warn('[AvtoVIP R2] Transient DELETE queued for retry',id,lastError);
    }
    throw lastError;
  }

  // Authenticated private R2 media: never put JWT in a URL or localStorage.
  // Caller must revoke returned object URL when the preview is closed.
  // Download private R2 media with the same authenticated endpoint as previews.
  // Do not place access tokens in query strings, download links or browser history.
  async function downloadR2Media(mediaUrl, { message = false } = {}){
    const match=R2_URL_RE.exec(String(mediaUrl||''));
    if(!match)throw new Error('Invalid R2 media URL');
    const request = jwt => fetch(mediaUrl,{headers:{Authorization:`Bearer ${jwt}`},cache:'no-store'});
    const response = message ? await withMessageMediaSession(request) : await request(await r2Token());
    if(!response.ok)throw new Error(`Media download failed (${response.status})`);
    const declared=Number(response.headers.get('Content-Length'));
    if(declared>50*1024*1024)throw new Error('Media exceeds 50 MB');
    const blob=await response.blob();
    if(blob.size>50*1024*1024)throw new Error('Media exceeds 50 MB');
    return {blob,filename:`avtovip-${match[1]}.${blob.type.includes('video/mp4')?'mp4':blob.type.includes('video/webm')?'webm':blob.type.includes('png')?'png':blob.type.includes('webp')?'webp':blob.type.includes('gif')?'gif':'jpg'}`};
  }

  async function privateR2ObjectUrl(mediaUrl, { message = false } = {}){
    const m=R2_URL_RE.exec(String(mediaUrl||''));
    if(!m)throw new Error('Invalid R2 media URL');
    const request = jwt => fetch(mediaUrl,{headers:{Authorization:`Bearer ${jwt}`},cache:'no-store'});
    const response = message ? await withMessageMediaSession(request) : await request(await r2Token());
    if(!response.ok)throw Object.assign(new Error(`Private media access failed (${response.status})`),{httpStatus:response.status});
    const declared=Number(response.headers.get('Content-Length'));
    if(declared>50*1024*1024)throw new Error('Private media exceeds 50 MB');
    const blob=await response.blob();
    if(blob.size>50*1024*1024)throw new Error('Private media exceeds 50 MB');
    return URL.createObjectURL(blob);
  }

  async function mediaSignature(file){
    const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
    const ascii=(start,end)=>String.fromCharCode(...bytes.slice(start,end));
    if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
    if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((byte,index)=>bytes[index]===byte))return 'image/png';
    if(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')return 'image/webp';
    if(['GIF87a','GIF89a'].includes(ascii(0,6)))return 'image/gif';
    if(bytes.length>=4&&[26,69,223,163].every((byte,index)=>bytes[index]===byte))return 'video/webm';
    if(ascii(4,8)==='ftyp'&&!['qt  ','heic','heix','mif1','msf1','avif','avis','hevc','hevx'].includes(ascii(8,12)))return 'video/mp4';
    return '';
  }
  async function upload(bucket, userId, file, prefix = '', onProgress) {
    if (!file || !userId) throw new Error('Fayl və istifadəçi tələb olunur.');
    // Route every supported user-media bucket to R2; fail closed otherwise.
    const category=bucket==='social-media'&&/^reels?(?:\/|$)/i.test(prefix)?'reel':R2_CATEGORIES[bucket];
    // All seven supported user-media buckets are R2-only. A stale global
    // AV_R2_UPLOADS_ENABLED=false must not silently redirect new uploads to
    // Supabase Storage (especially on cached PWA clients).
    if(category){
      if(!Number.isSafeInteger(file.size)||file.size<1)throw new Error('Boş və ya etibarsız media faylı.');
      const mime=await mediaSignature(file);
      if(!mime)throw new Error('Bu media formatı yükləmək üçün uyğun deyil.');
      if(mime!==file.type)file=new File([file],file.name,{type:mime,lastModified:file.lastModified});
      if(['profile','place'].includes(category)&&file.type.startsWith('video/'))throw new Error('Profil və Məkanlar yalnız şəkil qəbul edir.');
      // Once enabled, never silently send an unsupported/oversized file to legacy Storage.
      if(file.size>50*1024*1024)throw new Error('R2 fayl ölçüsü maksimum 50 MB ola bilər.');
      if(!['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'].includes(file.type))
        throw new Error('R2 bu media formatını qəbul etmir.');
      if(category==='message')return r2Upload(file,category,null,onProgress,userId);
      const {data}=await client.auth.getSession();
      if(data?.session?.user?.id!==userId)throw new Error('R2 istifadəçi təsdiqi uğursuz oldu.');
      return r2Upload(file,category,data.session.access_token,onProgress);
    }

    // Fail closed for unknown buckets: no unexpected user-media uploads
    // should fall through to Supabase Storage.
    throw new Error('Naməlum media bölməsi: R2-yə yükləmə dayandırıldı.');

  }


  function storagePathFromPublicUrl(bucket, url='') {
    // Never derive a local deletion key from a URL belonging to another host,
    // or from a lookalike path containing the bucket name.
    try {
      const raw=String(url);
      // URL() normalizes dot-segments, so reject encoded traversal before parsing.
      if(/%2e|%2f|%5c/i.test(raw) || /(?:^|\/)\.{1,2}(?:\/|\?|#|$)/.test(raw))return null;
      const source=new URL(raw);
      const project=new URL(SUPABASE_URL);
      if(source.origin!==project.origin || source.username || source.password)return null;
      const marker=`/storage/v1/object/public/${bucket}/`;
      if(!source.pathname.startsWith(marker))return null;
      const encoded=source.pathname.slice(marker.length);
      if(!encoded || /%2f|%5c/i.test(encoded))return null;
      const path=decodeURIComponent(encoded);
      const segments=path.split('/');
      if(segments.some(segment=>!segment || segment==='.' || segment==='..' || segment.includes('\\')))return null;
      return path;
    } catch { return null; }
  }

  async function removePaths(bucket, paths=[]) {
    const input=Array.isArray(paths)?paths:(paths==null?[]:[paths]);
    const clean=[...new Set(input.filter(p=>typeof p==='string'&&p.trim()))];
    if(!clean.length)return {data:[],error:null};
    const r2Ids=clean.filter(p=>/^r2:[0-9a-f-]{36}$/i.test(p)).map(p=>p.slice(3));
    // A malformed R2 identifier must never be forwarded to Supabase Storage.
    // But it must not prevent cleanup of other, valid files in the same batch.
    const malformedR2=clean.filter(p=>String(p).startsWith('r2:')&&!/^r2:[0-9a-f-]{36}$/i.test(p));
    // Storage paths must be relative object keys, never absolute paths or
    // traversal sequences. Validate here as well as in URL extraction because
    // removePaths() is also called directly by other application modules.
    const validLegacyPath=p=>typeof p==='string' && p.length>0 &&
      !p.startsWith('/') && !p.includes('\\') && !/[?#\x00-\x1f]/.test(p) &&
      !/%(?:2e|2f|5c)/i.test(p) &&
      p.split('/').every(part=>part && part!=='.' && part!=='..');
    const legacyCandidates=clean.filter(p=>!String(p).startsWith('r2:'));
    const invalidLegacy=legacyCandidates.filter(p=>!validLegacyPath(p));
    const legacy=legacyCandidates.filter(validLegacyPath);
    // Process every valid object even if another item is invalid or fails.
    // Preserve the existing {data,error} contract so callers see a partial failure.
    let firstError=malformedR2.length?new Error('Invalid R2 media reference'):(invalidLegacy.length?new Error('Invalid Storage media path'):null);
    for(const id of r2Ids){try{await r2Remove(id)}catch(error){firstError??=error}}
    if(!legacy.length)return {data:[],error:firstError};
    try{
      const result=await client.storage.from(bucket).remove(legacy);
      return {data:result.data||[],error:firstError||result.error||null};
    }catch(error){return {data:[],error:firstError||error}}

  }

  async function removeUrls(bucket, urls=[], entityType=null, entityId=null) {
    const input=Array.isArray(urls)?urls:(urls==null?[]:[urls]);
    const unique=[...new Set(input.filter(u=>typeof u==='string'&&u.trim()))];
    if(!unique.length)return {data:[],error:null};
    // Multiple images from one listing must not cause a long chain of serial
    // network round trips. Keep concurrency bounded for Worker and Supabase.
    // Every R2 object still gets its own authoritative ownership/reference check.
    const results=new Array(unique.length);
    let cursor=0;
    await Promise.all(Array.from({length:Math.min(3,unique.length)},async()=>{
      while(cursor<unique.length){
        const index=cursor++;
        const mediaUrl=unique[index];
        const r2=R2_URL_RE.exec(mediaUrl);
        try{
          if(r2){
            // DELETE already verifies ownership, domain references and prunes stale links.
            // Avoid a redundant unlink round trip for these cleanup paths only.
            if(!['post','reel','story','place'].includes(entityType)&&entityType&&entityId){
              try{await unlinkR2Media(mediaUrl,entityType,entityId)}catch(error){console.warn('[AvtoVIP R2 unlink]',entityType,entityId,error);}
            }
            await r2Remove(r2[1]);
            results[index]={data:[],error:null};
          }else{
            const path=storagePathFromPublicUrl(bucket,mediaUrl);
            if(!path)throw new Error('Media URL is not a VelozaGo R2 or Supabase Storage URL');
            const result=await removePaths(bucket,[path]);
            if(result?.error)throw result.error;
            results[index]=result;
          }
        }catch(error){
          console.warn('[AvtoVIP media cleanup]',entityType,entityId,mediaUrl,error);
          results[index]={data:[],error};
        }
      }
    }));
    const firstError=results.find(x=>x?.error)?.error;
    if(firstError)throw firstError;
    return {data:results.flatMap(x=>x?.data||[]),error:null};
  }

  /*
   * AvtoVİP universal media normalizer.
   * - Images: HEIC/HEIF -> JPEG -> WebP, with size/dimension limits.
   * - Videos: any common phone/container/codec -> H.264/AAC MP4.
   * - FFmpeg uses the single-thread core so SharedArrayBuffer/COOP/COEP is NOT required.
   * - A small global progress UI keeps the user informed while conversion/upload is running.
   */
  let heicLoaderPromise = null;
  let ffmpegLoaderPromise = null;
  let ffmpegInstance = null;
  let mediaProgressEl = null;

  function mediaUi(){
    if(mediaProgressEl) return mediaProgressEl;
    const style=document.createElement('style');
    style.textContent=`
      #avMediaProgress{position:fixed;left:50%;top:calc(var(--header-h,68px) + env(safe-area-inset-top) + 10px);transform:translateX(-50%);width:min(92vw,520px);z-index:2147483000;display:none;pointer-events:none}
      #avMediaProgress.show{display:block}
      #avMediaProgress .av-mp-card{background:rgba(18,20,26,.97);border:1px solid rgba(255,255,255,.13);border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.42);padding:12px 14px;color:#fff;backdrop-filter:blur(14px)}
      #avMediaProgress .av-mp-row{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:700}
      #avMediaProgress .av-mp-spin{width:18px;height:18px;border:2px solid rgba(255,255,255,.25);border-top-color:#e10b18;border-radius:50%;animation:avMpSpin .75s linear infinite;flex:0 0 auto}
      #avMediaProgress .av-mp-track{height:7px;margin-top:9px;background:rgba(255,255,255,.10);border-radius:99px;overflow:hidden}
      #avMediaProgress .av-mp-bar{height:100%;width:0;background:linear-gradient(90deg,#9d111b,#e10b18,#ff3340);border-radius:99px;transition:width .18s ease}
      #avMediaProgress .av-mp-detail{margin-top:6px;font-size:11px;color:rgba(255,255,255,.68)}
      @keyframes avMpSpin{to{transform:rotate(360deg)}}`;
    document.head.appendChild(style);
    const el=document.createElement('div');el.id='avMediaProgress';el.innerHTML='<div class="av-mp-card"><div class="av-mp-row"><span class="av-mp-spin"></span><span class="av-mp-title">Media hazırlanır...</span></div><div class="av-mp-track"><div class="av-mp-bar"></div></div><div class="av-mp-detail"></div></div>';
    document.body.appendChild(el);mediaProgressEl=el;return el;
  }
  function mediaProgress(title='Media hazırlanır...',percent=0,detail=''){
    clearTimeout(mediaHideTimer);const el=mediaUi();el.classList.add('show');el.querySelector('.av-mp-title').textContent=title;el.querySelector('.av-mp-bar').style.width=`${Math.max(0,Math.min(100,Number(percent)||0))}%`;el.querySelector('.av-mp-detail').textContent=detail||'';
  }
  let mediaHideTimer=0;
  function mediaProgressHide(delay=120){const el=mediaProgressEl;if(!el)return;clearTimeout(mediaHideTimer);mediaHideTimer=setTimeout(()=>{el.classList.remove('show');el.querySelector('.av-mp-bar').style.width='0%'},delay)}

  function isHeicFile(file){
    const name=String(file?.name||'').toLowerCase(),type=String(file?.type||'').toLowerCase();
    return /heic|heif/.test(type)||/\.(heic|heif)$/i.test(name);
  }
  function isVideoFile(file){
    const name=String(file?.name||'').toLowerCase(),type=String(file?.type||'').toLowerCase();
    return type.startsWith('video/')||/\.(mp4|m4v|mov|qt|webm|mkv|avi|3gp|3g2|mpeg|mpg|mts|m2ts|ts|wmv|flv|ogv|vob)$/i.test(name);
  }

  async function loadScriptOnce(src,globalName,kind){
    if(window[globalName])return window[globalName];
    const key=kind==='heic'?'heicLoaderPromise':'ffmpegLoaderPromise';
    if(window.avtoDb[key])return window.avtoDb[key];
    const promise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src=src;script.async=true;script.crossOrigin='anonymous';
      script.onload=()=>window[globalName]?resolve(window[globalName]):reject(new Error('Media emal modulu yüklənmədi.'));
      script.onerror=()=>reject(new Error('Media emal modulu yüklənmədi.'));document.head.appendChild(script);
    }).catch(e=>{if(kind==='heic')heicLoaderPromise=null;else ffmpegLoaderPromise=null;throw e});
    if(kind==='heic')heicLoaderPromise=promise;else ffmpegLoaderPromise=promise;return promise;
  }

  async function heicToJpeg(file){
    const lib=await loadScriptOnce('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js','heic2any','heic');
    const out=await lib({blob:file,toType:'image/jpeg',quality:.96});
    const blob=Array.isArray(out)?out[0]:out;
    if(!blob)throw new Error('HEIC/HEIF şəkli çevrilə bilmədi.');
    return new File([blob],`${String(file.name||'image').replace(/\.[^.]+$/,'')}.jpg`,{type:'image/jpeg',lastModified:Date.now()});
  }

  async function prepareImage(file,{maxWidth=2400,maxHeight=2400,quality=.90,maxBytes=4_000_000,reportProgress=true,progressTitle='Şəkil hazırlanır...'}={}){
    if(!file)return file;
    if(isVideoFile(file))return file;
    let src=file;
    reportProgress && mediaProgress(progressTitle,8,'Şəkil oxunur...');
    const heic=isHeicFile(src);
    const type=String(src.type||'').toLowerCase();
    if(!heic&&!type.startsWith('image/'))throw new Error('Bu fayl şəkil kimi oxuna bilmədi.');
    if(reportProgress && src.size<=maxBytes && type==='image/webp' && await mediaSignature(src)==='image/webp'){
      reportProgress && mediaProgress(progressTitle,100,'Şəkil hazırdır.');reportProgress && mediaProgressHide(100);return src;
    }
    let bitmap;
    let localImageUrl;
    try{bitmap=await createImageBitmap(src,{imageOrientation:'from-image'})}
    catch{
      localImageUrl=URL.createObjectURL(src);
      try{
        bitmap=new Image();
        bitmap.src=localImageUrl;
        await bitmap.decode();
      }catch{
        URL.revokeObjectURL(localImageUrl);
        if(heic){
          reportProgress && mediaProgress('Şəkil çevrilir...',18,'Telefon formatı uyğun formata hazırlanır...');
          return prepareImage(await heicToJpeg(src),{maxWidth,maxHeight,quality,maxBytes,reportProgress,progressTitle});
        }
        throw new Error('Şəkil oxuna bilmədi. Telefon formatı çevrilərkən xəta baş verdi.');
      }
    }
    const ratio=Math.min(1,maxWidth/bitmap.width,maxHeight/bitmap.height);
    const w=Math.max(1,Math.round(bitmap.width*ratio)),h=Math.max(1,Math.round(bitmap.height*ratio));
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx){bitmap.close?.();if(localImageUrl)URL.revokeObjectURL(localImageUrl);throw new Error('Şəkil emalı üçün brauzer dəstəyi yoxdur.');}
    try{ctx.drawImage(bitmap,0,0,w,h)}finally{bitmap.close?.();if(localImageUrl)URL.revokeObjectURL(localImageUrl)}
    let qualityNow=quality,blob=null,mime='image/webp';
    for(let i=0;i<4;i++){
      reportProgress && mediaProgress('Şəkil hazırlanır...',55+i*9,`${w}×${h}`);
      blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,qualityNow));
      if(mime==='image/webp'&&(!blob||await mediaSignature(blob)!=='image/webp')){
        mime='image/jpeg';
        blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,qualityNow));
      }
      if(!blob)break;if(blob.size<=maxBytes)break;qualityNow=Math.max(.68,qualityNow-.06);
    }
    if(!blob)throw new Error('Şəkil düzgün formata çevrilə bilmədi.');
    const base=String(src.name||'image').replace(/\.[^.]+$/,'');
    const actual=await mediaSignature(blob);
    if(!actual.startsWith('image/'))throw new Error('Şəkil formatı təsdiqlənmədi.');
    const out=new File([blob],`${base}.${actual.split('/')[1]}`,{type:actual,lastModified:Date.now()});
    reportProgress && mediaProgress(progressTitle,100,'Şəkil hazırdır.');reportProgress && mediaProgressHide(100);return out;
  }

  async function loadFFmpeg(){
    const lib=await loadScriptOnce('https://unpkg.com/@ffmpeg/ffmpeg@0.11.6/dist/ffmpeg.min.js','FFmpeg','ffmpeg');
    if(!lib?.createFFmpeg||!lib?.fetchFile)throw new Error('Video emal modulu yüklənmədi.');
    if(!ffmpegInstance){
      ffmpegInstance=lib.createFFmpeg({
        log:false,
        mainName:'main',
        corePath:'https://unpkg.com/@ffmpeg/core-st@0.11.1/dist/ffmpeg-core.js'
      });
    }
    if(!ffmpegInstance.isLoaded())await ffmpegInstance.load();
    return {lib,ffmpeg:ffmpegInstance};
  }

  async function transcodeVideo(file,{maxWidth=1280,maxHeight=1280,progressTitle='Video hazırlanır...',onProgress=null,forceCompatible=false}={}){
    if(!file)return file;if(!isVideoFile(file))throw new Error('Bu fayl video kimi oxuna bilmədi.');
    const ext=String(file.name||'').split('.').pop().toLowerCase();
    /* Keep small MP4 uploads fast. Large MP4 files need a size-reduction pass so
       repeated feed/Reels playback does not transfer the original camera file.
       This only changes newly uploaded media; existing Storage files are untouched. */
    const MAX_DIRECT_MP4_BYTES=20*1024*1024;
    if(!forceCompatible && ext==='mp4' && String(file.type||'').toLowerCase()==='video/mp4' && file.size<=MAX_DIRECT_MP4_BYTES && await mediaSignature(file)==='video/mp4'){
      mediaProgress(progressTitle,100,'Video hazırdır.');onProgress?.(100);mediaProgressHide(100);return file;
    }
    mediaProgress(progressTitle,6,'Video uyğunluğu yoxlanılır...');
    const {lib,ffmpeg}=await loadFFmpeg();
    const base=String(file.name||'video').replace(/\.[^.]+$/,'').replace(/[^a-z0-9_-]+/gi,'-')||'video';
    const stamp=Date.now();const input=`av-input-${stamp}.${(String(file.name||'mp4').split('.').pop()||'mp4').replace(/[^a-z0-9]/gi,'')||'mp4'}`;const output=`av-output-${stamp}.mp4`;
    mediaProgress(progressTitle,10,'Video hazırlanır...');
    try{
      ffmpeg.setProgress?.(({ratio})=>{const pct=Math.max(12,Math.min(94,12+(Number(ratio)||0)*82));mediaProgress(progressTitle,pct,`Çevrilir... ${Math.round((Number(ratio)||0)*100)}%`);onProgress?.(pct)});
      ffmpeg.FS('writeFile',input,await lib.fetchFile(file));
      mediaProgress(progressTitle,14,'Video çevrilir...');
      const run=async args=>{await ffmpeg.run(...args)};
      const common=['-i',input,'-map','0:v:0','-map','0:a:0?','-vf',`scale=w=${maxWidth}:h=${maxHeight}:force_original_aspect_ratio=decrease:force_divisible_by=2`,'-r','30','-c:v','libx264','-preset','ultrafast','-crf','27',...(forceCompatible?['-profile:v','main','-level','4.0','-maxrate','3500k','-bufsize','7000k','-g','60']:[]),'-pix_fmt','yuv420p','-threads','1','-c:a','aac','-b:a','96k','-ar','44100','-ac','2','-movflags','+faststart',output];
      await run(common);
      const data=ffmpeg.FS('readFile',output);if(!data?.length)throw new Error('empty-output');
      const out=new File([data],`${base}.mp4`,{type:'video/mp4',lastModified:Date.now()});
      // Never replace a valid MP4 with a larger encoded copy.
      const originalIsSupportedMp4=ext==='mp4' && String(file.type||'').toLowerCase()==='video/mp4' && await mediaSignature(file)==='video/mp4';
      const result=(!forceCompatible && originalIsSupportedMp4 && out.size>=file.size)?file:out;
      mediaProgress(progressTitle,100,'Video hazırdır.');return result;
    }catch(e){
      console.error('[AvtoVIP media] video conversion failed',e);
      throw new Error('Video uyğun MP4 formatına çevrilə bilmədi. Zəhmət olmasa videonu yenidən seçin.');
    }finally{try{ffmpeg.FS('unlink',input)}catch{}try{ffmpeg.FS('unlink',output)}catch{}mediaProgressHide(500)}
  }

  async function prepareMedia(file,opts={}){
    if(isVideoFile(file))return transcodeVideo(file,opts);
    return prepareImage(file,opts);
  }

  // Scope covers the complete mutation, not just the upload request.
  const loaderBase=new URL('../img/',document.currentScript.src);
  let busyCount=0, busyNode=null, busyHistory=null, retiringHistory=null;
  function armBusyHistory() {
    const guard = { url: location.href, token: crypto.randomUUID() };
    try {
      history.pushState({...history.state, avMediaBusy: guard.token}, '', guard.url);
      busyHistory = guard;
    } catch { /* Browser-managed navigation can still use beforeunload. */ }
  }
  window.addEventListener('popstate', event => {
    if (retiringHistory && location.href === retiringHistory.url) {
      const guard = retiringHistory;
      retiringHistory = null;
      if (event.state?.avMediaBusy !== guard.token) event.stopImmediatePropagation();
      if (busyCount && !busyHistory) armBusyHistory();
      return;
    }
    if (!busyCount || !busyHistory || location.href !== busyHistory.url) return;
    event.stopImmediatePropagation();
    busyWarning();
    if (event.state?.avMediaBusy !== busyHistory.token) armBusyHistory();
  }, true);
  const preloadWorld=new Image();preloadWorld.src=new URL('loading/world.webp',loaderBase).href;
  const preloadLogo=new Image();preloadLogo.src=new URL('brand/logo.png',loaderBase).href;
  function beginMediaOperation(){
    if(!busyCount++){
      if (!retiringHistory) armBusyHistory();
      if(!busyNode){
        const style=document.createElement('style');style.textContent='#avMediaBusy{position:fixed;inset:0;z-index:2147483647;background:rgba(10,15,24,.22);backdrop-filter:blur(1px);display:grid;place-items:center;touch-action:none}#avMediaBusy[hidden]{display:none}#avMediaBusy>div{position:relative;width:112px;height:112px;display:grid;place-items:center}#avMediaBusy .world{width:112px;height:112px}#avMediaBusy .brand{position:absolute;width:64px;max-height:44px;object-fit:contain;filter:drop-shadow(0 1px 4px #000)}body:has(#avMediaBusy:not([hidden])) #avMediaProgress{visibility:hidden}body:has(#avMediaBusy:not([hidden])) #toastStack{position:fixed;z-index:2147483647!important;pointer-events:none!important}#avMediaBusy .busy-warning{position:absolute;top:calc(50% + 70px);max-width:85vw;width:max-content;padding:10px 16px;border-radius:12px;background:#202733;color:#fff;border:1px solid #e5a126;text-align:center;font-size:14px}#avMediaBusy .busy-warning[hidden]{display:none}';document.head.append(style);
        busyNode=document.createElement('div');busyNode.id='avMediaBusy';busyNode.setAttribute('role','status');busyNode.setAttribute('aria-busy','true');const inner=document.createElement('div');for(const [cls,src] of [['world',preloadWorld.src],['brand',preloadLogo.src]]){const img=document.createElement('img');img.className=cls;img.src=src;img.alt='';inner.append(img)}busyNode.append(inner);const warning=document.createElement("span");warning.className="busy-warning";warning.hidden=true;warning.setAttribute("role","alert");busyNode.append(warning);document.body.append(busyNode);
      }
      busyNode.hidden=false;busyNode.querySelector(".busy-warning").hidden=true;const stack=document.getElementById("toastStack");if(stack?.parentNode===document.body)document.body.append(stack);
    }
    let ended = false;
    return () => {
      if (ended) return;
      ended = true;
      if (--busyCount) return;
      busyNode.hidden = true;
      const guard = busyHistory;
      busyHistory = null;
      if (guard && history.state?.avMediaBusy === guard.token) {
        retiringHistory = guard;
        history.back();
      }
    };
  }
  const mediaBusy=()=>!!busyNode&&!busyNode.hidden;
  window.addEventListener('beforeunload',e=>{if(busyCount>0){e.preventDefault();e.returnValue=''}});
  function busyWarning(){if(!mediaBusy())return;const w=busyNode.querySelector('.busy-warning');const messages={az:'Əməliyyat davam edir. Zəhmət olmasa gözləyin.',en:'Operation in progress. Please wait.',ru:'Операция выполняется. Пожалуйста, подождите.',tr:'İşlem devam ediyor. Lütfen bekleyin.',ka:'ოპერაცია მიმდინარეობს. გთხოვთ, დაელოდოთ.'};w.textContent=messages[localStorage.getItem('avtovip-lang')]||messages.az;w.hidden=false;}
  for(const type of ['click','pointerdown','touchstart','keydown','submit','wheel'])window.addEventListener(type,e=>{if(mediaBusy()){if(['click','pointerdown','keydown'].includes(type))busyWarning();e.preventDefault();e.stopImmediatePropagation()}},{capture:true,passive:false});
  // Only complete missing fields or split an unchanged Google display name.
  async function completeGoogleProfile(user,profile,callback=false){
    const identity=user?.identities?.find(i=>i.provider==='google');
    if(!profile||!user||(!identity&&user.app_metadata?.provider!=='google'))return profile;
    const g={...(user.app_metadata?.provider==='google'?user.user_metadata:{}),...identity?.identity_data};
    const clean=x=>typeof x==='string'?x.trim().replace(/\s+/g,' '):'';
    const current=clean(profile.name), full=clean(g.full_name||g.name);
    const split=!clean(profile.surname)&&(!current||current===full||current===clean(g.given_name));
    if(!split&&profile.avatar_url)return profile;
    if(callback&&user.app_metadata?.provider==='google'&&g.sub&&
       ((split&&(!g.given_name||!g.family_name))||(!profile.avatar_url&&!g.picture&&!g.avatar_url))){
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),2500);
      try{
        const {data}=await client.auth.getSession();
        const token=data.session?.provider_token;
        if(token&&data.session.user.id===user.id){
          const r=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{
            headers:{Authorization:'Bearer '+token},signal:ctl.signal,cache:'no-store',redirect:'error',credentials:'omit'
          });
          if(r.ok){
            const claims=await r.json();
            if(claims.sub===g.sub)Object.assign(g,claims);
          }
        }
      }catch{}finally{clearTimeout(timer)}
    }
    const changes={};
    if(split){
      let first=clean(g.given_name),last=clean(g.family_name);
      const pair=full.split(' ');
      if(!first&&!last&&pair.length===2&&pair.every(w=>/^[\p{L}\p{M}’'-]+$/u.test(w)))[first,last]=pair;
      if(first&&last){changes.name=first;changes.surname=last}
      else if(!current&&(first||full))changes.name=full||first;
    }
    if(!profile.avatar_url){
      try{
        const url=new URL(g.picture||g.avatar_url);
        if(url.protocol==='https:'&&url.hostname.endsWith('.googleusercontent.com')&&!url.username&&!url.password)changes.avatar_url=url.href;
      }catch{}
    }
    if(!Object.keys(changes).length)return profile;
    let query=client.from('users').update(changes).eq('id',user.id);
    for(const field of Object.keys(changes))query=profile[field]==null?query.is(field,null):query.eq(field,profile[field]);
    const {data,error}=await query.select('id').maybeSingle();
    return !error&&data?{...profile,...changes}:profile;
  }

  window.avtoDb = {
    completeGoogleProfile,
    beginMediaOperation, mediaBusy,
    client,
    url: SUPABASE_URL,
    async providerEnabled(provider){
      const response=await fetch(SUPABASE_URL+'/auth/v1/settings',{headers:{apikey:SUPABASE_ANON_KEY},cache:'no-store'});
      if(!response.ok)throw new Error('Auth settings');
      return (await response.json()).external?.[provider]===true;
    },
    adminEmail: ADMIN_EMAIL,
    getUser,
    getProfile,
    storyViewCounts,
    current,
    requireAuth,
    requireAdmin,
    upload,
    storagePathFromPublicUrl,
    removePaths,
    removeUrls,
    privateR2ObjectUrl,
    downloadR2Media,
    linkR2Media,
    unlinkR2Media,
    prepareImage,
    transcodeVideo,
    prepareMedia,
    isHeicFile,
    isVideoFile,
    mediaProgress,
    mediaProgressHide
  };
})();

;(()=>{
const words={
az:'Məndən bəhs etməyə icazə ver|Oxundu statusunu paylaş|Profili paylaş|VelozaGo-ya qoşul|Bağlantını kopyala|QR kodu yüklə|QR kodu oxut|Hesabı dəyiş|Hesab əlavə et|Sil|Bağla|Alınmadı. Yenidən cəhd et|Kopyalandı|Seçilib|Nəticə yoxdur|Kameranı profil koduna yönəlt|Silinir…|Daxil ol',
en:'Allow mentions|Share read receipts|Share profile|Join VelozaGo|Copy link|Download QR code|Scan QR code|Switch account|Add account|Delete|Close|Try again|Copied|Selected|No results|Point the camera at a profile code|Deleting…|Sign in',
ru:'Разрешить упоминания|Отчёты о прочтении|Поделиться профилем|Присоединяйтесь к VelozaGo|Копировать ссылку|Скачать QR-код|Сканировать QR-код|Сменить аккаунт|Добавить аккаунт|Удалить|Закрыть|Повторите попытку|Скопировано|Выбрано|Нет результатов|Наведите камеру на QR-код профиля|Удаление…|Войти',
tr:'Benden bahsedilmesine izin ver|Okundu bilgisini paylaş|Profili paylaş|VelozaGo’ya katıl|Bağlantıyı kopyala|QR kodunu indir|QR kodunu tara|Hesap değiştir|Hesap ekle|Sil|Kapat|Tekrar dene|Kopyalandı|Seçilen|Sonuç yok|Kamerayı profil koduna yönelt|Siliniyor…|Giriş yap',
ka:'ხსენების დაშვება|წაკითხვის სტატუსის გაზიარება|პროფილის გაზიარება|შემოგვიერთდი VelozaGo-ზე|ბმულის კოპირება|QR კოდის ჩამოტვირთვა|QR კოდის სკანირება|ანგარიშის შეცვლა|ანგარიშის დამატება|წაშლა|დახურვა|სცადე ხელახლა|დაკოპირდა|არჩეულია|შედეგი არ არის|მიმართე კამერა პროფილის კოდისკენ|იშლება…|შესვლა'};
const t=window.avWord=i=>words[document.documentElement.lang]?.split('|')[i]??window.VG?.t(words.az.split('|')[i])??words.az.split('|')[i];
const db=window.avtoDb?.client,el=(tag,text='',cls='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=text;return x};
function btn(label,fn){const b=el('button',label,'btn btn-outline');b.type='button';b.onclick=fn;return b}
const css=el('style',`
.avLocked{max-width:530px;margin:12px auto}.avLocked h1{font-size:21px;margin:12px auto 18px}.avLockedStats{display:grid;grid-template-columns:1fr 1fr;max-width:310px;margin:auto;font-size:13px}.avLockedStats span+span{border-inline-start:1px solid #8886}.avLockedStats b{display:block;font-size:19px;margin-bottom:5px}.avLocked .btn{width:44%;max-width:165px;margin:6px 2px;height:auto;min-height:41px;white-space:normal}.avLocked p{font-size:14px;line-height:1.5;max-width:310px;margin:10px auto}
.avPop{background:var(--surface,#fff);color:var(--text,#151922);border:1px solid #8885;border-radius:20px;width:min(92vw,390px);max-height:88dvh;padding:16px;text-align:center;margin:auto;z-index:2147483646}
.avPop::backdrop{background:#080b11bb}.avPop .btn,.avPick .btn{color:inherit!important;white-space:normal;height:auto;min-height:42px;padding:9px;width:100%;margin:3px 0;overflow-wrap:anywhere}.avPop h3{font-size:18px;margin:9px 0 16px}.avPop canvas,.avPop video{width:78%;border-radius:14px}.avPop video{aspect-ratio:1;object-fit:cover;border:3px solid #d42b40}.avPop strong{display:block;margin:10px;overflow-wrap:anywhere}.avPop img,.avPick img{width:34px;height:34px;object-fit:cover;border-radius:50%}.avPop .avRow,.avPick .btn{display:flex;justify-content:start;text-align:start;gap:9px}.avRow b{margin-inline-start:auto;background:#b31228;color:white;padding:3px 8px;border-radius:14px}.avPop .avClose{float:right;width:34px;min-height:34px;padding:3px;font-size:20px}
#profileName{cursor:pointer}#profileName .avCode{order:-100!important;flex:none;padding:3px;background:transparent!important;color:inherit;border:none;box-shadow:none!important;border-radius:0;font-size:15px;width:20px;height:22px;cursor:pointer}
.avPick{display:grid;max-height:205px;overflow:auto;position:relative;z-index:5}.avPick:empty{display:none}.avRef{color:#e74456!important;font-weight:700;pointer-events:auto!important;text-decoration:underline;text-underline-offset:3px}
#conversationList .conversation-item{user-select:none;-webkit-touch-callout:none}#conversationList .avChosen{box-shadow:inset 0 0 0 2px #d21e34!important;background:#cf213329!important}#conversationList .conversation-item.avChosen{position:relative}
#conversationList .avChosen .avatar-shell{position:relative}
#conversationList .avChosen .avatar-shell:after{content:"✓";position:absolute;inset:-3px auto auto -3px;width:17px;height:17px;line-height:17px;text-align:center;color:white;background:#bb1426;border-radius:50%;font-size:11px;font-weight:900;z-index:4}.avBatch{display:flex;align-items:center;justify-content:space-between;gap:5px;padding:6px;font-size:13px}.avBatch[hidden]{display:none}
html[data-theme="light"] body[data-page="profile"] #pfProfileHead{background:#f4f6fa!important;color:#131721!important}
html[data-theme="light"] body[data-page="profile"] #pfProfileHead .pf-profile-map{opacity:.18!important}
html[data-theme="light"] body #pfProfileHead #profileName{color:#131721!important}
@media(max-width:480px){body #pfProfileHead #profileName .pf-flag{font-size:13px!important}body #pfProfileHead #profileName{gap:3px!important}}
body #pfProfileHead #profileName{display:flex!important;align-items:center!important;flex-wrap:nowrap!important;gap:5px!important;min-width:0;max-width:100%;white-space:nowrap!important}
#pfProfileHead .profile-name{min-width:0!important}
body #pfProfileHead #profileName .profile-name-label{white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;min-width:0;font-size:clamp(13px,3.8vw,22px)!important}
body #pfProfileHead #profileName .pf-flag{order:10!important;margin:0!important;flex:none!important;font-size:15px}
body #profileName .avCode{padding:0!important;min-width:0!important;display:inline-grid;place-items:center}
.avPop .btn.btn-outline{background:var(--surface-2)!important;color:var(--text)!important;border-color:var(--line-strong)!important}
.avPop .avClose{position:absolute;right:10px;top:8px;float:none;margin:0}
.avPop h3{margin:5px 26px 16px}
.avPop .vgActions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.avPop .vgActions button.btn{min-width:0!important;display:flex!important;flex-direction:column;justify-content:center;align-items:center;gap:8px;min-height:70px!important;height:100%!important;margin:0!important;padding:6px 1px!important;font-size:clamp(9px,2.65vw,12px)!important;line-height:1.15;white-space:normal!important;overflow-wrap:anywhere}
.vgActions i{font-size:18px;color:var(--brand-2)}
body .avPick{grid-auto-rows:max-content;gap:5px;overscroll-behavior:contain}
body .avPick .btn{box-sizing:border-box;min-height:42px!important;height:auto!important;margin:0!important;padding:7px 10px!important;align-items:center;color:var(--text)!important}
body .avPick .btn img{width:26px!important;height:26px!important;flex:none;max-width:26px!important}
`);document.head.append(css);
function popup(title){
 const d=el('dialog','','avPop'),x=btn('×',()=>d.close());x.classList.add('avClose');x.ariaLabel=t(10);
 d.append(x,el('h3',title));document.body.append(d);d.onclose=()=>d.remove();d.showModal();return d
}
const icon='assets/img/brand/icon-192.png';
function avatar(src){const a=el('img');a.src=src||icon;a.onerror=()=>{a.onerror=null;a.src=icon};return a}
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const libs={};
function lib(name){return libs[name]??=new Promise((ok,no)=>{const s=el('script');s.src='assets/js/qr/'+name+'.js';s.onload=ok;s.onerror=()=>{delete libs[name];no(Error())};document.head.append(s)})}
window.avQR=async()=>{
 const d=popup(t(3)),status=el('div','…');d.append(status);
 try{
 const [{user,profile}]=await Promise.all([avtoDb.current(),lib('qrcode')]);if(!user||!d.open)throw Error();
 const link=new URL('user.html',location.href);link.searchParams.set('id',user.id);
 const code=qrcode(0,'H');code.addData(link.href);code.make();
 const n=code.getModuleCount(),w=(n+8)*12,c=el('canvas');c.width=c.height=w;
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,w,w);
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(code.isDark(i,j)){ctx.fillStyle=i<7&&(j<7||j>=n-7)||i>=n-7&&j<7?'#ac1020':'#111620';ctx.fillRect((j+4)*12,(i+4)*12,12,12)}
 const logo=avatar(icon);await logo.decode().catch(()=>{});if(logo.naturalWidth){ctx.save();ctx.beginPath();ctx.arc(w/2,w/2,w*.09,0,Math.PI*2);ctx.fillStyle='white';ctx.fill();ctx.beginPath();ctx.arc(w/2,w/2,w*.078,0,Math.PI*2);ctx.clip();ctx.fillStyle='#161a21';ctx.fillRect(0,0,w,w);ctx.drawImage(logo,w*.423,w*.423,w*.154,w*.154);ctx.restore()}
 const name=[profile?.name,profile?.surname].filter(Boolean).join(' ')||'VelozaGo';
 const copy=async()=>{try{await navigator.clipboard.writeText(link.href);status.textContent=t(12)}catch{prompt(t(4),link.href)}};
 status.textContent='';d.append(c,el('strong',name),btn(t(2),async()=>{try{if(navigator.share)await navigator.share({title:name,url:link.href});else await copy()}catch(e){if(e.name!=='AbortError')copy()}}),btn(t(4),copy),btn(t(5),()=>{const a=el('a');a.href=c.toDataURL();a.download='VelozaGo-QR.png';a.click()}),btn(t(6),()=>scan(d)))
 const actions=el('div','','vgActions'),short=({az:'Paylaş|Kopyala|Yüklə|Oxut',en:'Share|Copy|Download|Scan',tr:'Paylaş|Kopyala|İndir|Tara',ru:'Поделиться|Копировать|Скачать|Сканировать',ka:'გაზიარება|კოპირება|ჩამოტვირთვა|სკანირება'})[document.documentElement.lang]||'Share|Copy|Download|Scan';
 d.querySelectorAll('button:not(.avClose)').forEach((b,i)=>{b.ariaLabel=b.title=b.textContent;b.replaceChildren(el('i','','fa-solid fa-'+['share-nodes','link','download','camera'][i]),el('span',short.split('|')[i]));actions.append(b)});d.append(actions)
 }catch{status.textContent=t(11)}
};
async function scan(parent){
 const d=popup(t(6)),v=el('video'),hint=el('p',t(15)),c=el('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
 d.append(v,hint);v.playsInline=v.muted=true;let stream,timer;
 function stop(){clearTimeout(timer);stream?.getTracks().forEach(x=>x.stop());removeEventListener('pagehide',stop)}
 d.addEventListener('close',stop);addEventListener('pagehide',stop);
 try{
 await lib('jsQR');if(!d.open)return;
 stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(!d.open)return stop();
 v.srcObject=stream;await v.play();c.width=c.height=480;
 function frame(){
 if(!d.open)return stop();const w=v.videoWidth,h=v.videoHeight,l=Math.min(w,h);
 if(l){ctx.drawImage(v,(w-l)/2,(h-l)/2,l,l,0,0,480,480);
 const hit=jsQR(ctx.getImageData(0,0,480,480).data,480,480,{inversionAttempts:'dontInvert'});
 if(hit){try{const url=new URL(hit.data),safe=new URL('user.html',location.href),id=url.searchParams.get('id');if(url.origin===safe.origin&&url.pathname===safe.pathname&&uuid.test(id)){safe.searchParams.set('id',id);stop();location.assign(safe.href);return}}catch{}hint.textContent=t(11)}}
 timer=setTimeout(frame,165)}
 frame()
 }catch{stop();hint.textContent=t(11)}
}
const clients=new Map();
async function accounts(){
 const d=popup(t(7)),list=el('div'),end=[];
 d.addEventListener('close',()=>end.forEach(fn=>fn()));
 d.append(list,btn('+ '+t(8),()=>avSlots.switchTo('avtovip-auth-'+crypto.randomUUID().replaceAll('-',''),'login.html')));
 const slots=[...new Set([avSlots.slot,...avSlots.keys()])];
 for(const key of slots){
 const current=key===avSlots.slot,b=btn('…',()=>avSlots.switchTo(key));b.disabled=true;b.classList.add('avRow');list.append(b);
 (async()=>{
 const client=current?db:clients.get(key)||avSlots.open(key);if(!current)clients.set(key,client);
 const {data:{session}}=await client.auth.getSession();if(!session||!d.open){b.remove();return}
 const id=session.user.id;
 const {data:u}=await client.from('users').select('name,surname,avatar_url').eq('id',id).maybeSingle();
 if(!d.open)return;
 const count=el('b',current?'✓':'…');b.replaceChildren(avatar(u?.avatar_url),el('span',[u?.name,u?.surname].filter(Boolean).join(' ')||session.user.email||'VelozaGo'),count);b.disabled=current;
 if(current)return;
 let seq=0;
 async function refresh(){const k=++seq;const r=await client.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',id).eq('is_read',false);if(seq===k)count.textContent=r.error?'–':r.count>99?'99+':String(r.count)}
 const ch=client.channel('account-'+crypto.randomUUID()).on('postgres_changes',{event:'*',schema:'public',table:'notifications',filter:'user_id=eq.'+id},refresh).subscribe(s=>{if(s==='SUBSCRIBED')refresh()});
 const poll=setInterval(refresh,30000);end.push(()=>{clearInterval(poll);client.removeChannel(ch)});refresh()
 })().catch(()=>b.textContent=t(11))
 }
}
function init(){
 if(document.querySelector('#loginForm')&&avSlots.keys().some(k=>k!==avSlots.slot)){
 const back=btn(t(7),accounts);back.style.width='100%';document.querySelector('.auth-card')?.append(back)}
 const h=document.getElementById('profileName');if(!h)return;
 const add=()=>{if(h.querySelector('.avCode'))return;const b=btn('',e=>{e.stopPropagation();avQR()});b.className='avCode';b.ariaLabel=t(2);b.innerHTML='<i class="fa-solid fa-qrcode"></i>';h.prepend(b)};
 new MutationObserver(add).observe(h,{childList:true});add();h.tabIndex=0;h.title=t(7);h.onclick=accounts;h.onkeydown=e=>{if(e.target===h&&e.key==='Enter')accounts()}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
const vg44PinLimit={"af":"Hoogstens 3 gesprekke kan vasgespeld word.","am":"ቢበዛ 3 ውይይቶችን መሰካት ይቻላል።","ar":"يمكن تثبيت 3 محادثات كحد أقصى.","as":"সৰ্বাধিক 3টা কথোপকথন পিন কৰিব পাৰি।","az":"Maksimum 3 yazışma sabitlənə bilər.","bal":"زیاتر از 3 گپ و گال سنجاق کنگ بوت کنت.","be":"Можна замацаваць не больш за 3 чаты.","bg":"Могат да се фиксират най-много 3 разговора.","bn":"সর্বোচ্চ 3টি চ্যাট পিন করা যাবে।","bs":"Mogu se zakačiti najviše 3 razgovora.","ca":"Es poden fixar com a màxim 3 converses.","cs":"Lze připnout nejvýše 3 konverzace.","cy":"Gellir pinio hyd at 3 sgwrs.","da":"Du kan højst fastgøre 3 samtaler.","de":"Es können höchstens 3 Chats angeheftet werden.","el":"Μπορείτε να καρφιτσώσετε έως 3 συνομιλίες.","en":"You can pin up to 3 conversations.","es":"Puedes fijar hasta 3 conversaciones.","et":"Kinnitada saab kuni 3 vestlust.","eu":"Gehienez 3 elkarrizketa finka daitezke.","fa":"حداکثر ۳ گفتگو را می‌توان سنجاق کرد.","fi":"Voit kiinnittää enintään 3 keskustelua.","fj":"E rawa ni vakabibitaki e 3 na veitalanoa wale ga.","fr":"Vous pouvez épingler jusqu’à 3 conversations.","ga":"Is féidir suas le 3 chomhrá a phionnáil.","gl":"Podes fixar un máximo de 3 conversas.","gu":"વધુમાં વધુ 3 ચેટ પિન કરી શકાય છે.","ha":"Za a iya liƙa hira har guda 3 kawai.","he":"ניתן להצמיד עד 3 שיחות.","hi":"अधिकतम 3 चैट पिन की जा सकती हैं।","hr":"Mogu se prikvačiti najviše 3 razgovora.","ht":"Ou ka fikse jiska 3 konvèsasyon.","hu":"Legfeljebb 3 beszélgetés rögzíthető.","id":"Anda dapat menyematkan maksimal 3 percakapan.","ig":"Ị nwere ike ịkpọgide mkparịta ụka ruru 3.","is":"Hægt er að festa að hámarki 3 samtöl.","it":"Puoi fissare al massimo 3 conversazioni.","ja":"固定できるチャットは最大3件です。","jv":"Sampeyan bisa masang pin nganti 3 pacelathon.","ka":"მაქსიმუმ 3 მიმოწერის ჩამაგრება შეგიძლიათ.","kk":"Ең көбі 3 чатты бекітуге болады.","km":"អាចខ្ទាស់ការសន្ទនាបានអតិបរមា 3។","kn":"ಗರಿಷ್ಠ 3 ಚಾಟ್‌ಗಳನ್ನು ಪಿನ್ ಮಾಡಬಹುದು.","ko":"채팅은 최대 3개까지 고정할 수 있습니다.","ku":"Tu dikarî herî zêde 3 danûstandinan sabît bikî.","ky":"Эң көп дегенде 3 чатты бекитүүгө болот.","lb":"Dir kënnt maximal 3 Gespréicher fixéieren.","lo":"ສາມາດປັກໝຸດການສົນທະນາໄດ້ສູງສຸດ 3 ລາຍການ.","lt":"Galima prisegti ne daugiau kaip 3 pokalbius.","lv":"Var piespraust ne vairāk kā 3 sarunas.","mg":"Resaka 3 farafahabetsany no azo apetaka.","mi":"Ka taea te titi kia 3 noa iho ngā kōrerorero.","mk":"Може да се закачат најмногу 3 разговори.","mn":"Хамгийн ихдээ 3 чатыг тогтоож болно.","mr":"जास्तीत जास्त 3 चॅट पिन करता येतात.","ms":"Anda boleh menyematkan sehingga 3 perbualan.","mt":"Tista’ tippinja sa 3 konversazzjonijiet.","my":"စကားဝိုင်း 3 ခုအထိသာ ပင်ထိုးနိုင်ပါသည်။","ne":"बढीमा 3 वटा कुराकानी पिन गर्न सकिन्छ।","nl":"Je kunt maximaal 3 gesprekken vastzetten.","no":"Du kan feste maksimalt 3 samtaler.","pa":"ਵੱਧ ਤੋਂ ਵੱਧ 3 ਚੈਟਾਂ ਪਿੰਨ ਕੀਤੀਆਂ ਜਾ ਸਕਦੀਆਂ ਹਨ।","pl":"Możesz przypiąć maksymalnie 3 rozmowy.","prs":"حداکثر ۳ گفتگو را می‌توان سنجاق کرد.","ps":"تر ۳ پورې خبرې اترې پین کېدای شي.","pt":"Pode fixar até 3 conversas.","ro":"Poți fixa maximum 3 conversații.","ru":"Можно закрепить не более 3 чатов.","sd":"وڌ ۾ وڌ 3 چيٽون پن ڪري سگهجن ٿيون.","si":"උපරිම වශයෙන් කතාබස් 3ක් පින් කළ හැකිය.","sk":"Možno pripnúť najviac 3 konverzácie.","sl":"Pripnete lahko največ 3 pogovore.","sm":"E mafai ona pine ni talanoaga se 3 pe itiiti ifo.","so":"Waxaad dhejin kartaa ugu badnaan 3 wada sheekaysi.","sq":"Mund të fiksosh deri në 3 biseda.","sr":"Могуће је закачити највише 3 разговора.","sv":"Du kan fästa högst 3 konversationer.","sw":"Unaweza kubandika hadi mazungumzo 3.","ta":"அதிகபட்சம் 3 அரட்டைகளைப் பின் செய்யலாம்.","te":"గరిష్ఠంగా 3 చాట్‌లను పిన్ చేయవచ్చు.","tg":"Ҳадди аксар 3 суҳбатро маҳкам кардан мумкин аст.","th":"สามารถปักหมุดการสนทนาได้สูงสุด 3 รายการ","tk":"Iň köp 3 söhbetdeşligi berkidip bolýar.","tl":"Maaari kang mag-pin ng hanggang 3 pag-uusap.","tr":"En fazla 3 sohbet sabitlenebilir.","tt":"Күп дигәндә 3 чатны беркетеп була.","uk":"Можна закріпити не більше 3 чатів.","ur":"زیادہ سے زیادہ 3 چیٹس پن کی جا سکتی ہیں۔","uz":"Ko‘pi bilan 3 ta suhbatni mahkamlash mumkin.","vi":"Bạn có thể ghim tối đa 3 cuộc trò chuyện.","wo":"Mën nga takk 3 waxtaan rekk.","xh":"Ungaphina iincoko ezi-3 kuphela.","yo":"O lè pin tó ìjíròrò mẹ́ta.","zh-Hans":"最多只能置顶 3 个聊天。","zh-Hant":"最多只能置頂 3 個聊天室。","zu":"Ungaphina izingxoxo ezifika kwezingu-3 kuphela.","gd":"Chan urrainnear ach suas ri 3 còmhraidhean a phrìneachadh.","dv":"ގިނަވެގެން 3 ވާހަކަ ޕިން ކުރެވިދާނެ.","dz":"གཏམ་འདྲིས་ ༣ ཚུན་ གཏན་འཇགས་འབད་ཚུགས།","ml":"പരമാവധി 3 ചാറ്റുകൾ പിൻ ചെയ്യാം.","om":"Marii 3 qofa ol maxxansuu dandeessa.","or":"ସର୍ବାଧିକ 3ଟି ଚାଟ୍ ପିନ୍ କରିପାରିବେ।","rw":"Ushobora gufatisha ibiganiro bitarenze 3.","ug":"ئەڭ كۆپ بولغاندا 3 پاراڭنى ئۈستىگە مۇقىملىغىلى بولىدۇ."};
window.avBatch=(uid,clear,refresh,ask)=>{
 const root=document.getElementById('conversationList');if(!root)return;
 const bar=el('div','','avBatch'),selected=new Set(),label=el('span'),cancel=btn('×',()=>{selected.clear();paint()}),del=btn('',remove),pin=btn('',()=>preference('pin')),mute=btn('',()=>preference('mute'));
 del.innerHTML='<i class="fa-regular fa-trash-can"></i>';del.title=del.ariaLabel=t(9);
 const actions=el('div','','vg43-chat-actions');actions.append(pin,mute,del);
 cancel.ariaLabel=t(10);bar.append(cancel,label,actions);root.before(bar);
 let busy=false,timer,x,y,held;
 const item=e=>e.target.closest('.conversation-item[data-peer]:not([data-chat-result])');
 function paint(){
 bar.hidden=!selected.size&&!busy;label.className='vg44-selected-count';label.textContent=String(selected.size);label.setAttribute('aria-label',t(13)+' '+selected.size);bar.setAttribute('aria-busy',String(busy));
 del.disabled=cancel.disabled=pin.disabled=mute.disabled=busy;
 const rows=[...root.querySelectorAll('.conversation-item[data-peer]')].filter(b=>selected.has(b.dataset.peer));
 const allPinned=rows.length>0&&rows.every(b=>b.dataset.pinned==='true'),allMuted=rows.length>0&&rows.every(b=>b.dataset.muted==='true');
 pin.innerHTML='<i class="fa-solid fa-thumbtack'+(allPinned?' vg43-pin-active':'')+'"></i>';pin.title=pin.ariaLabel=allPinned?'Unpin / Sancağı çıxar':'Pin / Sabitlə';
 mute.innerHTML='<i class="fa-solid '+(allMuted?'fa-volume-high':'fa-volume-xmark')+'"></i>';mute.title=mute.ariaLabel=allMuted?'Unmute / Səsi aç':'Mute / Səssiz et';
 pin.dataset.enabled=String(!allPinned);mute.dataset.enabled=String(!allMuted);
 root.querySelectorAll('.conversation-item[data-peer]').forEach(b=>{const on=selected.has(b.dataset.peer);b.classList.toggle('avChosen',on);b.setAttribute('aria-pressed',String(on))})
 }
 function toggle(b){const id=b.dataset.peer;if(!selected.delete(id))selected.add(id);paint()}
 paint();new MutationObserver(paint).observe(root,{childList:true});
 root.addEventListener('pointerdown',e=>{
 clearTimeout(timer);held=null;const b=item(e);if(!b||busy||e.button!==0||e.target.closest('[data-delete-conversation]'))return;
 x=e.clientX;y=e.clientY;timer=setTimeout(()=>{held=b;toggle(b)},480)
 });
 root.addEventListener('pointermove',e=>{if(Math.hypot(x-e.clientX,y-e.clientY)>9)clearTimeout(timer)});
 for(const ev of ['pointerup','pointercancel','pointerleave'])root.addEventListener(ev,()=>clearTimeout(timer));
 root.addEventListener('contextmenu',e=>{if(item(e))e.preventDefault()});
 root.addEventListener('click',e=>{const b=item(e);if(!b||(!busy&&!held&&!selected.size))return;e.preventDefault();e.stopImmediatePropagation();if(!busy&&held!==b)toggle(b);held=null},true);
 async function preference(kind){
 if(busy||!selected.size)return;const enabled=(kind==='pin'?pin:mute).dataset.enabled==='true';busy=true;paint();
 try{await window.VG43Chat.set([...selected],kind,enabled);selected.clear();await refresh()}catch(e){console.warn('[chat preference]',e?.message);const lang=window.VG?.code||document.documentElement.lang||'az';const message=/Maksimum 3 yazışma sabitlənə bilər|VG43_PIN_LIMIT/.test(String(e?.message))?(vg44PinLimit[lang]||vg44PinLimit.en):t(11);if(window.VGNotice)await window.VGNotice(message,{kind:'error'});else alert(message)}finally{busy=false;paint()}
 }
 async function remove(){
 if(busy||!selected.size||!await ask())return;busy=true;paint();let failed=false;
 try{for(const id of [...selected]){try{await clear(id);selected.delete(id)}catch{failed=true}}await refresh()}finally{busy=false;paint();if(failed){if(window.VGNotice)await window.VGNotice(t(11),{kind:'error'});else alert(t(11))}}
 }
};
const forms=new WeakMap();
window.avRefs=(form,text)=>[...(forms.get(form)||new Map()).values()].filter(r=>text.includes(r.text));
window.avSuggest=(form,initial=[])=>{
 const field=form.querySelector('[name=caption]');if(!field)return;
 const help=el('small',({ar:'@ مستخدم  ·  & إعلاني',az:'@ İstifadəçi  ·  & Mənim elanım',en:'@ Person  ·  & My listing',tr:'@ Kullanıcı  ·  & İlanım',ru:'@ Пользователь  ·  & Моё объявление',ka:'@ მომხმარებელი  ·  & ჩემი განცხადება'})[document.documentElement.lang]||'@ Person  ·  & My listing','muted');
 field.after(help);
 const menu=el('div','','avPick'),map=new Map(initial.map(r=>[r.text,r]));field.after(menu);forms.set(form,map);
 let seq=0,timer;
 function hide(){seq++;clearTimeout(timer);menu.replaceChildren()}
 function update(){
 hide();const end=field.selectionStart,match=field.value.slice(0,end).match(/(?:^|\s)([@&])([^@&#\n]{0,60})$/u);if(!match)return;
 const [all,kind,q]=match,start=end-q.length-1,k=seq;
 const token=kind+q;
 if([...map.keys()].some(key=>token.startsWith(key)))return;
 timer=setTimeout(async()=>{
 try{
 let rows;
 if(kind==='@'){const r=await db.rpc('av_tags',{q:q.trim()});if(r.error)throw r.error;rows=r.data}
 else{const u=await avtoDb.getUser();let query=db.from('av_cards').select('id,title,brand,model').eq('user_id',u.id).eq('status','approved');
 const term=q.replace(/[^\p{L}\p{N} -]/gu,' ').trim();for(const word of term.split(/ +/).filter(Boolean))query=query.or(['title','brand','model'].map(x=>x+'.ilike.*'+word+'*').join(','));
 const r=await query.order('created_at',{ascending:false}).limit(8);if(r.error)throw r.error;rows=r.data.map(x=>({id:x.id,label:x.title||[x.brand,x.model].filter(Boolean).join(' ')}))}
 if(seq!==k)return;
 if(!rows.length)menu.textContent=t(14);
 for(const row of rows){
 const text=kind+row.label;
 const b=btn(text,()=>{if(seq!==k)return;map.set(text,{id:row.id,text});field.setRangeText(text+' ',start,end,'end');hide();field.focus()});
 if(kind==='@')b.prepend(avatar(row.photo));b.onmousedown=e=>e.preventDefault();menu.append(b)
 }
 }catch{if(seq===k)menu.textContent=t(11)}
 },180)}
 field.addEventListener('input',update);field.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 field.addEventListener('blur',()=>setTimeout(()=>{if(!menu.contains(document.activeElement))hide()},220));
};
window.avLinks=(text,refs)=>{
 const wrap=el('span');let pos=0;
 const links=(Array.isArray(refs)?refs:[]).filter(r=>uuid.test(r?.id)&&typeof r.text==='string'&&/^[@&].+/.test(r.text)).sort((a,b)=>b.text.length-a.text.length);
 while(pos<text.length){
 let at=text.length,link;
 for(const r of links){const i=text.indexOf(r.text,pos);if(i>=0&&i<at){at=i;link=r}}
 wrap.append(text.slice(pos,at));if(!link)break;
 const a=el('a',link.text,'avRef');a.href=(link.text[0]==='@'?'user':'elan')+'.html?id='+link.id;wrap.append(a);pos=at+link.text.length
 }
 return wrap.innerHTML
};
})();

/* VG43 — profil elan nişanları və şəxsi yazışma seçimləri. */
;(()=>{
 function badges(row){return row.is_credit||row.is_barter?'<span class="vg43-profile-listing-badges">'+(row.is_credit?'<i class="fa-solid fa-hand-holding-dollar vg43-credit" title="Kredit" aria-label="Kredit"></i>':'')+(row.is_barter?'<i class="fa-solid fa-right-left vg43-barter" title="Barter" aria-label="Barter"></i>':'')+'</span>':''}
 window.VG43ListingBadges=badges;
 const sb=window.avtoDb?.client;if(!sb)return;
 // Each account has an independent cache; push decision checks the DB for latest mute.
 const chatCache=new Map();
 async function chatPrefs(uid){
  let r;try{r=await sb.from('vg43_chat_preferences').select('peer_id,muted,pinned_at').eq('user_id',uid)}catch{r={error:true}}
  if(r.error){if(!chatCache.has(uid))chatCache.set(uid,new Map());return chatCache.get(uid)}
  const map=new Map((r.data||[]).map(x=>[x.peer_id,x]));chatCache.set(uid,map);return map;
 }
 async function muted(uid,peer){
  if(!uid||!peer)return false;
  try{const r=await sb.from('vg43_chat_preferences').select('muted').eq('user_id',uid).eq('peer_id',peer).maybeSingle();if(!r.error)return r.data?.muted===true}catch{}
  return chatCache.get(uid)?.get(peer)?.muted===true;
 }
 window.VG43Chat={load:chatPrefs,muted,async set(peers,kind,enabled){const r=await sb.rpc('vg43_chat_set',{p_peer_ids:peers,p_kind:kind,p_enabled:enabled});if(r.error)throw r.error}};
})();
