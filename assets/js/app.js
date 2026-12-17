/* ============================================================
   VelozaGo — əsas frontend modulu
   1 əsas JS + ayrıca supabase.js. Admin kodu admin/js/admin.js-dədir.
   ============================================================ */
(() => {
  'use strict';
  const db = window.avtoDb;
  if (!db) return;
  const sb = db.client;
  // Authenticated R2 URLs cannot be used directly as <img>/<video> sources.
  // Keep blob URLs only while their owning viewer is alive; never expose JWTs in URLs.
  const privateMediaUrls = new Map();
  const chatMediaAuthFailures = new Map();
  const privateMediaPattern = /^https:\/\/avtovip-media-api\.seferovqerib09\.workers\.dev\/v1\/media\/[0-9a-f-]{36}$/i;
  function showMessageMediaSignIn(error) {
    if (error?.code !== 'MESSAGE_MEDIA_SIGN_IN_REQUIRED') return false;
    if (document.getElementById('chatMediaSignIn')) return true;
    const form = document.getElementById('chatForm');
    if (!form) return true;
    const copy = {
      az: ['Media üçün giriş sessiyası bitib.', 'Yenidən daxil ol'],
      en: ['Your media session has ended.', 'Sign in again'],
      ru: ['Сессия для медиаконтента завершилась.', 'Войти снова'],
      tr: ['Medya oturumunuz sona erdi.', 'Tekrar giriş yap'],
      ka: ['მედიის სესია დასრულდა.', 'ხელახლა შესვლა']
    };
    const [message, action] = copy[document.documentElement.lang] || copy.az;
    const notice = document.createElement('div');
    notice.id = 'chatMediaSignIn';
    notice.className = 'blocked-chat-banner';
    notice.setAttribute('role','status');
    const link = document.createElement('a');
    link.className = 'btn btn-outline';
    link.textContent = action;
    const pane = document.getElementById('chatPane');
    const target = new URL('mesajlar.html', location.href);
    if (pane?.dataset.peer) target.searchParams.set('with', pane.dataset.peer);
    if (pane?.dataset.listing) target.searchParams.set('listing', pane.dataset.listing);
    link.href = 'login.html?next=' + encodeURIComponent(target.pathname + target.search);
    link.addEventListener('click', async event => {
      event.preventDefault();
      if (link.getAttribute('aria-busy') === 'true') return;
      link.setAttribute('aria-busy','true');
      try {
        const {data} = await sb.auth.getSession();
        if (data?.session) {
          const {error: signOutError} = await sb.auth.signOut({scope:'local'});
          if (signOutError) throw signOutError;
        }
        location.href = link.href;
      } catch (signInError) {
        link.removeAttribute('aria-busy');
        toast(signInError.message,'error');
      }
    });
    notice.append(message + ' ', link);
    form.before(notice);
    return true;
  }

  async function resolvePrivateMedia(url){
    if(!privateMediaPattern.test(String(url||'')))return url;
    const message=document.body?.dataset.page==='messages';
    const blockedUntil=chatMediaAuthFailures.get(url);
    if(message&&blockedUntil>Date.now())throw Object.assign(new Error('Private media access failed (401)'),{httpStatus:401,muted:true});
    chatMediaAuthFailures.delete(url);
    if(!privateMediaUrls.has(url)){
      const pending=db.privateR2ObjectUrl(url,{message}).catch(error=>{
        privateMediaUrls.delete(url);
        if(message&&(error.httpStatus===401||showMessageMediaSignIn(error))){
          chatMediaAuthFailures.set(url,Date.now()+15000);
          setTimeout(()=>{if(chatMediaAuthFailures.get(url)<=Date.now())chatMediaAuthFailures.delete(url)},15000);
        }
        throw error;
      });
      privateMediaUrls.set(url,pending);
    }
    return privateMediaUrls.get(url);
  }
  async function hydrateChatAttachment(el){
    if(el.dataset.mediaHydrated)return;
    el.dataset.mediaHydrated='1';
    try{
      let url;
      try{url=await resolvePrivateMedia(el.dataset.privateMedia)}
      catch(error){
        if(!/\((403|404)\)/.test(error.message))throw error;
        await new Promise(resolve=>setTimeout(resolve,450));
        if(!el.isConnected)return;
        url=await resolvePrivateMedia(el.dataset.privateMedia);
      }
      if(el.isConnected)el.src=url;
    }catch(error){
      delete el.dataset.mediaHydrated;
      if(!error.muted&&!showMessageMediaSignIn(error))console.warn('[AvtoVIP chat media]',error);
    }
  }
  const chatMediaObserver=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      chatMediaObserver.unobserve(entry.target);
      hydrateChatAttachment(entry.target);
    }
  },{rootMargin:'240px'});
  const storyPreviewQueue = [];
  const storyPosters = new Map();
  const warmStoryVideos = new Set();
  let storyPreviewActive = 0, storySessionGeneration = 0;
  const storyPreviews = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      storyPreviews.unobserve(target);
      queueStoryPosterLookup(target);
    }
  }, {rootMargin: '72px'}) : null;
  function storyFrameVisible(source){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=12;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(source,0,0,12,12);
    const pixels=ctx.getImageData(0,0,12,12).data;
    let visible=0;
    for(let i=0;i<pixels.length;i+=4){
      if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>24)visible++;
    }
    return visible>=5;
  }
  async function validateVideoPoster(url){
    const img=new Image();
    img.src=url;
    await img.decode();
    return storyFrameVisible(img);
  }
  async function videoStoryPoster(url, maxDimension=224, quality=.77) {
    const source = await resolvePrivateMedia(url);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    if(!privateMediaPattern.test(url))video.crossOrigin='anonymous';
    video.setAttribute('playsinline','');
    video.setAttribute('aria-hidden','true');
    video.style.cssText='position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1';
    document.body.append(video);
    try {
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>finish(false),6500);
        let sampleIndex=0;
        const samples=[.35,.85,1.6,2.6,.5,.8];
        function seekNext(){
          const duration=video.duration;
          while(Number.isFinite(duration)&&duration>.04&&sampleIndex<samples.length){
            const index=sampleIndex++;
            const candidate=index<4?samples[index]:duration*samples[index];
            const target=Math.min(duration-.02,candidate);
            if(Math.abs(video.currentTime-target)<.025)continue;
            try{video.currentTime=target;return true}catch{}
          }
          return false;
        }
        function finish(ok){
          clearTimeout(timer);
          video.onloadedmetadata=video.onloadeddata=video.oncanplay=video.onseeked=video.onerror=null;
          if(ok)resolve();else reject(new Error('Story frame unavailable'));
        }
        const check=()=>{
          if(video.readyState<2||video.seeking||!video.videoWidth||!video.videoHeight)return;
          try{
            if(storyFrameVisible(video)){finish(true);return}
            if(!seekNext())finish(false);
          }catch{finish(false)}
        };
        video.onloadedmetadata=()=>{
          if(!seekNext())check();
        };
        video.onloadeddata=video.oncanplay=video.onseeked=check;
        video.onerror=()=>finish(false);
        video.src=source;
      });
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      let frame=canvas.toDataURL('image/jpeg',quality);
      if(frame.length>145000)frame=canvas.toDataURL('image/jpeg',.72);
      return frame;
    } finally {
      video.remove();
      video.removeAttribute('src');
      video.load();
      if (privateMediaPattern.test(url) && privateMediaUrls.has(url)) {
        warmStoryVideos.delete(url);
        warmStoryVideos.add(url);
        if (warmStoryVideos.size > 3) {
          const oldest = warmStoryVideos.values().next().value;
          warmStoryVideos.delete(oldest);
          if (document.querySelector('.story-viewer')?.dataset.mediaUrl !== oldest) releasePrivateMedia(oldest);
        }
      }
    }
  }
  const savedGuestPreviews = new Set();
  const guestPreviewSafe = value => typeof value==='string' && value.length<=1800 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
  async function saveGuestStoryPreview(id, source, repair=false){
    if(!id || savedGuestPreviews.has(id))return;
    savedGuestPreviews.add(id);
    try{
      const image=new Image();
      image.crossOrigin='anonymous';
      image.src=source;
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=12;
      const side=Math.min(image.naturalWidth,image.naturalHeight);
      canvas.getContext('2d').drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,12,12);
      const preview=canvas.toDataURL('image/jpeg',.55);
      if(!guestPreviewSafe(preview))return;
      const result=repair
        ? await sb.from('story_guest_previews').update({preview}).eq('story_id',id).select('story_id').maybeSingle()
        : await sb.from('story_guest_previews').upsert({story_id:id,preview},{onConflict:'story_id',ignoreDuplicates:true});
      const {error}=result;
      if(repair&&!error&&!result.data?.story_id)throw new Error('Guest preview update was not confirmed');
      if(error)throw error;
    }catch{
      savedGuestPreviews.delete(id);
    }
  }
  const viewerFrames=new Map();
  const viewerFrameSafe=frame=>typeof frame==='string'&&frame.length<=145000&&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(frame);
  function loadStoryViewerFrame(id){
    if(!viewerFrames.has(id)){
      const pending=Promise.resolve(sb.from('story_viewer_frames').select('frame').eq('story_id',id).maybeSingle())
        .then(({data})=>viewerFrameSafe(data?.frame)?data.frame:'')
        .catch(()=>'');
      viewerFrames.set(id,pending);
      if(viewerFrames.size>8)viewerFrames.delete(viewerFrames.keys().next().value);
    }
    return viewerFrames.get(id);
  }
  document.addEventListener('pointerdown',event=>{
    const button=event.target.closest?.('button.story-item:not(:disabled),button.pf-story-circle');
    const preview=button?.querySelector('img[data-story-video="1"][data-story-id]');
    if(preview&&storyActive({expires_at:preview.dataset.storyExpires}))loadStoryViewerFrame(preview.dataset.storyId);
  },{passive:true});
  const cachedStoryPosters = new Map();
  const writtenStoryPosters = new Set();
  const repairStoryPosters = new Set();
  const validatedStoryPosters = new Map();
  const posterLookups=[];
  let posterLookupRunning=false;
  function queueStoryPosterLookup(image){
    posterLookups.push(image);
    if(!posterLookupRunning){
      posterLookupRunning=true;
      queueMicrotask(flushStoryPosterLookups);
    }
  }
  async function flushStoryPosterLookups(){
    while(posterLookups.length){
      const images=posterLookups.splice(0,12).filter(image=>image.isConnected);
      const ids=[...new Set(images.map(image=>image.dataset.storyId).filter(id=>id&&!cachedStoryPosters.has(id)))];
      const generation=storySessionGeneration;
      if(ids.length)await lookupStoryPosters(ids,generation).catch(()=>{});
      if(generation!==storySessionGeneration)continue;
      for(const image of images){
        if(image.isConnected&&storyActive({expires_at:image.dataset.storyExpires}))applyStoredStoryPoster(image);
      }
      pumpStoryPreviews();
    }
    posterLookupRunning=false;
  }
  async function lookupStoryPosters(ids,generation){
    const {data}=await sb.from('story_posters').select('story_id,poster').in('story_id',ids);
    if(generation!==storySessionGeneration)return;
    for(const row of data||[])if(!repairStoryPosters.has(row.story_id)&&storyPosterSafe(row.poster))cachedStoryPosters.set(row.story_id,row.poster);
  }
  const storyPosterSafe = value => typeof value==='string' && value.length<=24000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
  async function saveStoryPoster(id,source){
    if(!id||writtenStoryPosters.has(id)||cachedStoryPosters.has(id))return;
    writtenStoryPosters.add(id);
    try{
      const image=new Image();
      image.crossOrigin='anonymous';
      image.src=source;
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=112;
      const side=Math.min(image.naturalWidth,image.naturalHeight);
      canvas.getContext('2d').drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,112,112);
      const poster=canvas.toDataURL('image/jpeg',.68);
      if(!storyPosterSafe(poster))return;
      const repair=repairStoryPosters.has(id);
      const result=repair
        ? await sb.from('story_posters').update({poster}).eq('story_id',id).select('story_id').maybeSingle()
        : await sb.from('story_posters').upsert({story_id:id,poster},{onConflict:'story_id',ignoreDuplicates:true});
      if(result.error)throw result.error;
      if(repair&&!result.data?.story_id)throw new Error('Story poster was not updated');
      repairStoryPosters.delete(id);
      cachedStoryPosters.set(id,poster);
      validatedStoryPosters.set(id,poster);
    }catch{writtenStoryPosters.delete(id)}
  }
  const pendingGuestPosterRepairs=new Map();
  function repairGuestPosterFromStored(image,poster){
    const id=image.dataset.storyId;
    const owner=privateMediaSessionUser||currentUser?.id;
    if(!owner||image.dataset.storyOwner!==owner||savedGuestPreviews.has(id)||pendingGuestPosterRepairs.has(id))return;
    const generation=storySessionGeneration;
    const task=(async()=>{
      const {data,error}=await sb.from('story_guest_previews').select('preview').eq('story_id',id).maybeSingle();
      if(error||generation!==storySessionGeneration)return;
      const existing=data?.preview;
      const valid=guestPreviewSafe(existing)&&
        (image.dataset.storyVideo!=='1'||await validateVideoPoster(existing).catch(()=>false));
      if(generation!==storySessionGeneration||!storyActive({expires_at:image.dataset.storyExpires}))return;
      if(valid)savedGuestPreviews.add(id);
      else await saveGuestStoryPreview(id,poster,Boolean(data));
    })().catch(()=>{}).finally(()=>{
      if(pendingGuestPosterRepairs.get(id)===task)pendingGuestPosterRepairs.delete(id);
    });
    pendingGuestPosterRepairs.set(id,task);
  }
  function showStoryPoster(image,poster){
    image.src=poster;
    image.classList.remove('av-story-initial-thumb');
    repairGuestPosterFromStored(image,poster);
  }
  function applyStoredStoryPoster(image){
    const id=image.dataset.storyId;
    const stored=cachedStoryPosters.get(id);
    if(!stored){
      storyPreviewQueue.push(image);
      return;
    }
    if(image.dataset.storyVideo!=='1'||validatedStoryPosters.get(id)===stored){
      showStoryPoster(image,stored);
      return;
    }
    const generation=storySessionGeneration;
    validateVideoPoster(stored).catch(()=>false).then(valid=>{
      if(generation!==storySessionGeneration||!image.isConnected||!storyActive({expires_at:image.dataset.storyExpires}))return;
      if(valid){
        validatedStoryPosters.set(id,stored);
        showStoryPoster(image,stored);
        return;
      }
      if(cachedStoryPosters.get(id)===stored){
        repairStoryPosters.add(id);
        cachedStoryPosters.delete(id);
      }
      storyPreviewQueue.push(image);
      pumpStoryPreviews();
    });
  }
  function pumpStoryPreviews() {
    while (storyPreviewActive < 2 && storyPreviewQueue.length) {
      const image = storyPreviewQueue.shift();
      if (!image.isConnected || !storyActive({expires_at:image.dataset.storyExpires})) continue;
      const id=image.dataset.storyId;
      if(cachedStoryPosters.has(id)){applyStoredStoryPoster(image);continue}
      const original = image.dataset.storyMedia;
      const video = image.dataset.storyVideo === '1';
      storyPreviewActive++;
      if (video && !storyPosters.has(original)) {
        storyPosters.set(original, (async()=>{
          const frame=await loadStoryViewerFrame(id);
          if(frame&&await validateVideoPoster(frame).catch(()=>false))return frame;
          return videoStoryPoster(original);
        })().catch(error => {
          storyPosters.delete(original);
          throw error;
        }));
      }
      const owner = currentUser?.id || privateMediaSessionUser;
      const generation=storySessionGeneration;
      const preview = video ? storyPosters.get(original) : resolvePrivateMedia(original);
      preview.then(local => {
        if (generation===storySessionGeneration && image.isConnected && owner && (privateMediaSessionUser || currentUser?.id) === owner && storyActive({expires_at:image.dataset.storyExpires})) {
          image.src=local;
          if(video)image.dataset.storyCheckedPoster=local
          image.classList.remove('av-story-initial-thumb');
          if(image.dataset.storyOwner===owner){
            repairGuestPosterFromStored(image,local);
            saveStoryPoster(image.dataset.storyId,local);
          }
        }
      }).catch(() => {}).finally(() => {
        storyPreviewActive--;
        pumpStoryPreviews();
      });
    }
  }
  window.AvtoVIPHydrateStoryPreviews = (root,eager=0) => {
    for(const image of root.querySelectorAll('img[data-story-media]:not([data-story-queued])')){
      image.dataset.storyQueued='1';
      if(eager-- > 0||cachedStoryPosters.has(image.dataset.storyId)||!storyPreviews)queueStoryPosterLookup(image);
      else storyPreviews.observe(image);
    }
  };
  window.AvtoVIPStoryThumb = (story, _avatar, locked = false) => {
    const logo='assets/img/brand/icon-192.png';
    if (locked) {
      const preview=guestPreviewSafe(story.guestPreview)?story.guestPreview:logo;
      return `<img class="av-story-locked-thumb" src="${esc(preview)}" alt="">`;
    }
    const url=story.media_url;
    const video=String(story.media_type).startsWith('video');
    return `<img class="av-story-initial-thumb" src="${logo}" ${url?`data-story-media="${esc(url)}" data-story-video="${video?1:0}" data-story-id="${esc(story.id)}" data-story-owner="${esc(story.user_id)}" data-story-expires="${esc(story.expires_at)}"`:''} decoding="async" alt="">`;
  };
  const storyActive = story => Date.parse(story.expires_at) > Date.now();
  function releaseStoryMedia(url) {
    storyPosters.delete(url);
    warmStoryVideos.delete(url);
    viewedStoryVideos.delete(url);
    releasePrivateMedia(url);
  }
  window.AvtoVIPReleaseStoryMedia = releaseStoryMedia;
  window.AvtoVIPStoryExpiry = (rows, expire) => {
    let timer = 0;
    const schedule = () => {
      clearTimeout(timer);
      const next = Math.min(...rows().map(row => Date.parse(row.expires_at)).filter(Number.isFinite));
      if (Number.isFinite(next)) timer = setTimeout(check, Math.min(2147483647, Math.max(0, next - Date.now())));
    };
    function check() {
      expire();
      schedule();
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('pageshow', event => { if (event.persisted) check(); });
    return schedule;
  };
  function releasePrivateMedia(url){
    const pending=privateMediaUrls.get(url);if(!pending)return;
    privateMediaUrls.delete(url);
    Promise.resolve(pending).then(local=>{if(String(local).startsWith('blob:'))URL.revokeObjectURL(local)}).catch(()=>{});
  }
  function releaseAllPrivateMedia(){for(const url of [...privateMediaUrls.keys()])releasePrivateMedia(url)}
  window.addEventListener('pagehide',event=>{if(!event.persisted){storyPosters.clear();warmStoryVideos.clear();releaseAllPrivateMedia()}});
  // Never carry an authenticated media blob into another account's session.
  let privateMediaSessionUser=null;
  sb.auth.onAuthStateChange((event,session)=>{
    const nextUser=session?.user?.id||null;
    if(event==='SIGNED_OUT'||(privateMediaSessionUser&&nextUser&&privateMediaSessionUser!==nextUser)){storySessionGeneration++;savedGuestPreviews.clear();pendingGuestPosterRepairs.clear();viewedStoryVideos.clear();posterLookups.length=0;viewerFrames.clear();cachedStoryPosters.clear();writtenStoryPosters.clear();repairStoryPosters.clear();validatedStoryPosters.clear();storyPreviewQueue.length=0;storyPosters.clear();warmStoryVideos.clear();releaseAllPrivateMedia();
      document.querySelectorAll('img[data-story-media]').forEach(img=>{img.src='assets/img/brand/icon-192.png';img.classList.add('av-story-locked-thumb')});}
    privateMediaSessionUser=nextUser;
  });

  const intl = window.AvtoVIPInternational || null;
  function filterListingBrand(query, category, name) {
    const names = intl?.equivalentBrands(category, name) || [name];
    return names.length > 1 ? query.in('brand', names) : query.eq('brand', name);
  }
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const page = document.body.dataset.page || 'home';
  const params = new URLSearchParams(location.search);


  const IDENTITY_BADGE_ASSETS = {
    16:'assets/img/identity/mavi-tik-16x16.svg',
    24:'assets/img/identity/mavi-tik-24x24.svg',
    32:'assets/img/identity/mavi-tik-32x32.svg',
    48:'assets/img/identity/mavi-tik-48x48.svg',
    64:'assets/img/identity/mavi-tik-64x64.svg'
  };
  const verifiedBadge=(size=16,extraClass='')=>{
    const badgeSize=IDENTITY_BADGE_ASSETS[size]?size:16;
    return `<span class="av-user-verified av-user-verified--${badgeSize}${extraClass?` ${extraClass}`:''}" title="Təsdiqlənmiş hesab" aria-label="Təsdiqlənmiş hesab"><img src="${IDENTITY_BADGE_ASSETS[badgeSize]}" alt="" aria-hidden="true"></span>`;
  };
  const avatarVerifiedClass=isVerified=>isVerified?' is-verified':'';
  const tierIcon=tier=>String(tier||'').toLowerCase()==='vip'?'<i class="fa-solid fa-crown avatar-crown" aria-label="VIP"></i>':String(tier||'').toLowerCase()==='premium'?'<i class="fa-solid fa-gem avatar-gem" aria-label="Premium"></i>':'';
  window.AvtoVIPIdentity = Object.assign({}, window.AvtoVIPIdentity, { verifiedBadge, avatarVerifiedClass, tierIcon, badgeAssets: IDENTITY_BADGE_ASSETS });

  const BRANDS = [
    ['Audi','audi_logo.png'],['BMW','bmw_logo.png'],['BYD','byd_logo.png'],['Changan','changan_logo.png'],
    ['Chery','chery_logo.png'],['Chevrolet','chevrolet_logo.png'],['Ford','ford_logo.png'],['Hyundai','hyundai_logo.png'],
    ['Infiniti','infiniti_logo.png'],['Jeep','jeep_logo.png'],['Khazar','khazar_logo.png'],['Kia','kia_logo.png'],
    ['Lada/VAZ','lada_vaz_logo.png'],['Land Rover','land_rover_logo.png'],['Lexus','lexus_logo.png'],['Mazda','mazda_logo.png'],
    ['Mercedes-Benz','mercedes_logo.png'],['Mitsubishi','mitsubishi_logo.png'],['Nissan','nissan_logo.png'],['Opel','opel_logo.png'],
    ['Porsche','porsche_logo.png'],['Renault','renault_logo.png'],['Toyota','toyota_logo.png'],['Volkswagen','volkswagen_logo.png']
  ];
  const BODY_TYPES = ['Fastbek','Hetçbek (3 qapı)','Hetçbek (4 qapı)','Hetçbek (5 qapı)','Kabriolet','Kompakt-Van','Kupe','Liftbek','Limuzin','Mikrovan','Minivan','Offroader / SUV (3 qapı)','Offroader / SUV (5 qapı)','Offroader / SUV (açıq)','Pikap (bir yarım kabin)','Pikap (ikiqat kabin)','Pikap (tək kabin)','Rodster','Sedan','Spidster','SUV Kupe','Tarqa','Universal (3 qapı)','Universal (5 qapı)','Digər'];
  const FUELS = ['Benzin','Dizel','Qaz','Elektro','Hibrid','Plug-in Hibrid','Hidrogen','Dizel-Hibrid'];
  const TRANSMISSIONS = ['Avtomat (AT)','Avtomat (DHT)','Avtomat (Robot)','Avtomat (Variator)','Avtomat (Reduktor)','Mexaniki (MT)'];
  const DRIVETRAINS = ['Ön','Arxa','Tam'];
  const COLOR_OPTIONS = [
    ['Qara','#111111','Black','Чёрный','Siyah','შავი'],['Antrasit','#30343b','Anthracite','Антрацит','Antrasit','ანტრაციტი'],['Qrafit','#4a4f56','Graphite','Графитовый','Grafit','გრაფიტისფერი'],['Yaş asfalt','#555a60','Asphalt gray','Мокрый асфальт','Asfalt gri','ასფალტისფერი'],['Tünd boz','#5f6368','Dark gray','Тёмно-серый','Koyu gri','მუქი ნაცრისფერი'],['Boz','#80858c','Gray','Серый','Gri','ნაცრისფერი'],['Gümüşü','#c5c9ce','Silver','Серебристый','Gümüş','ვერცხლისფერი'],['Ağ','#f4f4f2','White','Белый','Beyaz','თეთრი'],['Mirvari ağ','#fffdf2','Pearl white','Жемчужно-белый','İnci beyaz','მარგალიტის თეთრი'],['Fil sümüyü','#eee4cc','Ivory','Слоновая кость','Fildişi','სპილოს ძვლისფერი'],['Bej','#d8c7a8','Beige','Бежевый','Bej','ბეჟი'],['Şampan','#d7c19a','Champagne','Шампань','Şampanya','შამპანური'],['Bürünc','#a56f42','Bronze','Бронзовый','Bronz','ბრინჯაოსფერი'],['Qəhvəyi','#70462e','Brown','Коричневый','Kahverengi','ყავისფერი'],['Tünd qəhvəyi','#4a2c20','Dark brown','Тёмно-коричневый','Koyu kahverengi','მუქი ყავისფერი'],['Bordo','#7b1822','Burgundy','Бордовый','Bordo','ბორდოსფერი'],['Qırmızı','#d5222e','Red','Красный','Kırmızı','წითელი'],['Al qırmızı','#f04444','Scarlet','Алый','Kızıl','ალისფერი'],['Mərcan','#eb6b5c','Coral','Коралловый','Mercan','მარჯნისფერი'],['Çəhrayı','#e98ca9','Pink','Розовый','Pembe','ვარდისფერი'],['Qızılgül rəngi','#c96f87','Rose','Пыльная роза','Gül kurusu','ვარდისფერი'],['Narıncı','#e77820','Orange','Оранжевый','Turuncu','ნარინჯისფერი'],['Mis','#b66a35','Copper','Медный','Bakır','სპილენძისფერი'],['Qızılı','#c5a04b','Gold','Золотистый','Altın','ოქროსფერი'],['Sarı','#e2cc25','Yellow','Жёлтый','Sarı','ყვითელი'],['Limon sarısı','#dbe531','Lime yellow','Лимонный','Limon sarısı','ლიმონისფერი'],['Xaki','#77774b','Khaki','Хаки','Haki','ხაკისფერი'],['Zeytun','#687447','Olive','Оливковый','Zeytin','ზეთისხილისფერი'],['Tünd yaşıl','#1f5137','Dark green','Тёмно-зелёный','Koyu yeşil','მუქი მწვანე'],['Yaşıl','#2f8c4b','Green','Зелёный','Yeşil','მწვანე'],['Nanə yaşıl','#86c6a1','Mint green','Мятный','Nane yeşili','პიტნისფერი'],['Firuzəyi','#39aeb0','Turquoise','Бирюзовый','Turkuaz','ფირუზისფერი'],['Açıq mavi','#73a7d8','Light blue','Голубой','Açık mavi','ცისფერი'],['Göy','#2359a8','Blue','Синий','Mavi','ლურჯი'],['Tünd göy','#173a72','Navy blue','Тёмно-синий','Lacivert','მუქი ლურჯი'],['Bənövşəyi','#744e9a','Purple','Фиолетовый','Mor','იისფერი'],['Lavanda','#9a85c4','Lavender','Лавандовый','Lavanta','ლავანდისფერი']
  ].map(([value,hex,en,ru,tr,ka])=>({value,az:value,hex,en,ru,tr,ka}));
  const COLORS = COLOR_OPTIONS.map(x=>x.value);
  const EQUIPMENT_OPTIONS = [
    ['Yüngül lehimli disklər','Alloy wheels','Легкосплавные диски','Alaşım jantlar','მსუბუქი დისკები'],
    ['ABS','ABS','ABS','ABS','ABS'],['ESP / ESC','ESP / ESC','ESP / ESC','ESP / ESC','ESP / ESC'],['Dartı nəzarəti (TCS)','Traction control (TCS)','Антипробуксовочная система (TCS)','Çekiş kontrolü (TCS)','მოჭიდების კონტროლი (TCS)'],
    ['Hava yastıqları','Airbags','Подушки безопасности','Hava yastıkları','აირბაგები'],['Yan pərdələr','Side curtain airbags','Шторки безопасности','Perde hava yastıkları','გვერდითი ფარდები'],['ISOFIX','ISOFIX','ISOFIX','ISOFIX','ISOFIX'],
    ['Kruiz-kontrol','Cruise control','Круиз-контроль','Hız sabitleyici','კრუიზ-კონტროლი'],['Adaptiv kruiz-kontrol','Adaptive cruise control','Адаптивный круиз-контроль','Adaptif hız sabitleyici','ადაპტიური კრუიზ-კონტროლი'],
    ['Ölü zona köməkçisi','Blind-spot monitoring','Контроль слепых зон','Kör nokta uyarısı','ბრმა ზონის მონიტორინგი'],['Zolaqda qalma yardımı','Lane keeping assist','Удержание в полосе','Şerit takip asistanı','ზოლში დარჩენის ასისტენტი'],['Zolaqdan çıxma xəbərdarlığı','Lane departure warning','Предупреждение о сходе с полосы','Şeritten çıkma uyarısı','ზოლიდან გადასვლის გაფრთხილება'],
    ['Ön toqquşma xəbərdarlığı','Forward collision warning','Предупреждение о столкновении','Ön çarpışma uyarısı','წინა შეჯახების გაფრთხილება'],['Avtomatik təcili əyləc','Automatic emergency braking','Автоматическое экстренное торможение','Otomatik acil fren','ავტომატური საგანგებო დამუხრუჭება'],
    ['Yoxuşda dəstək sistemi','Hill-start assist','Помощь при старте в гору','Yokuş kalkış desteği','აღმართზე დაძვრის ასისტენტი'],['Enişə nəzarət','Hill descent control','Помощь при спуске','Yokuş iniş desteği','დაღმართის კონტროლი'],
    ['Park radarı','Parking sensors','Парктроник','Park sensörü','პარკინგის სენსორები'],['Ön park radarı','Front parking sensors','Передний парктроник','Ön park sensörü','წინა პარკინგის სენსორები'],['Arxa park radarı','Rear parking sensors','Задний парктроник','Arka park sensörü','უკანა პარკინგის სენსორები'],
    ['Arxa görüntü kamerası','Rear-view camera','Камера заднего вида','Geri görüş kamerası','უკანა ხედვის კამერა'],['Ön kamera','Front camera','Передняя камера','Ön kamera','წინა კამერა'],['360º kamera','360° camera','Камера 360°','360° kamera','360° კამერა'],['Avtomatik park sistemi','Automatic parking','Автопарковка','Otomatik park','ავტოპარკინგი'],
    ['Mərkəzi qapanma','Central locking','Центральный замок','Merkezi kilit','ცენტრალური საკეტი'],['Açarsız giriş','Keyless entry','Бесключевой доступ','Anahtarsız giriş','გასაღების გარეშე შესვლა'],['Açarsız işə salma','Keyless start','Запуск без ключа','Anahtarsız çalıştırma','გასაღების გარეშე დაქოქვა'],['Uzaqdan işə salma','Remote start','Дистанционный запуск','Uzaktan çalıştırma','დისტანციური დაქოქვა'],['Start-stop sistemi','Start-stop system','Система Start-Stop','Start-stop sistemi','Start-stop სისტემა'],['Siqnalizasiya','Alarm system','Сигнализация','Alarm','სიგნალიზაცია'],['İmmobilayzer','Immobilizer','Иммобилайзер','İmmobilizer','იმობილაიზერი'],
    ['Kondisioner','Air conditioning','Кондиционер','Klima','კონდიციონერი'],['Klimat-kontrol','Climate control','Климат-контроль','Otomatik klima','კლიმატ-კონტროლი'],['2 zonalı klimat-kontrol','Dual-zone climate control','2-зонный климат-контроль','Çift bölgeli klima','2-ზონიანი კლიმატი'],['3/4 zonalı klimat-kontrol','3/4-zone climate control','3/4-зонный климат-контроль','3/4 bölgeli klima','3/4-ზონიანი კლიმატი'],
    ['Dəri salon','Leather interior','Кожаный салон','Deri döşeme','ტყავის სალონი'],['Alkantara salon','Alcantara interior','Салон Alcantara','Alcantara döşeme','Alcantara სალონი'],['Oturacaqların isidilməsi','Heated seats','Подогрев сидений','Koltuk ısıtma','სავარძლების გათბობა'],['Arxa oturacaqların isidilməsi','Heated rear seats','Подогрев задних сидений','Arka koltuk ısıtma','უკანა სავარძლების გათბობა'],['Oturacaqların ventilyasiyası','Ventilated seats','Вентиляция сидений','Koltuk havalandırma','სავარძლების ვენტილაცია'],['Oturacaq masajı','Massage seats','Массаж сидений','Masaj koltukları','მასაჟის სავარძლები'],['Elektrik oturacaqlar','Power seats','Электрорегулировка сидений','Elektrikli koltuklar','ელექტრო სავარძლები'],['Oturacaq yaddaşı','Seat memory','Память сидений','Koltuk hafızası','სავარძლის მეხსიერება'],['Sükan isidilməsi','Heated steering wheel','Подогрев руля','Direksiyon ısıtma','საჭის გათბობა'],
    ['Lyuk','Sunroof','Люк','Sunroof','ლუქი'],['Panoramik dam','Panoramic roof','Панорамная крыша','Panoramik tavan','პანორამული ჭერი'],['Baqajın avtomatik açılması','Power tailgate','Электропривод багажника','Elektrikli bagaj','ელექტრო საბარგული'],['Hands-free baqaj','Hands-free tailgate','Багажник hands-free','Temassız bagaj','hands-free საბარგული'],['Güzgülərin qatlanması','Power-folding mirrors','Складывающиеся зеркала','Katlanır aynalar','დასაკეცი სარკეები'],['Güzgülərin isidilməsi','Heated mirrors','Обогрев зеркал','Isıtmalı aynalar','სარკეების გათბობა'],
    ['Yağış sensoru','Rain sensor','Датчик дождя','Yağmur sensörü','წვიმის სენსორი'],['İşıq sensoru','Light sensor','Датчик света','Far sensörü','სინათლის სენსორი'],['Avtomatik uzaq işıq','Automatic high beam','Автоматический дальний свет','Otomatik uzun far','ავტომატური შორი განათება'],['Ksenon lampalar','Xenon headlights','Ксеноновые фары','Xenon farlar','ქსენონის ფარები'],['LED faralar','LED headlights','LED-фары','LED farlar','LED ფარები'],['Matrix LED','Matrix LED','Matrix LED','Matrix LED','Matrix LED'],['Duman faraları','Fog lights','Противотуманные фары','Sis farları','ნისლის ფარები'],
    ['Naviqasiya sistemi','Navigation system','Навигация','Navigasyon','ნავიგაცია'],['Monitor (Multimediya)','Multimedia display','Мультимедийный экран','Multimedya ekranı','მულტიმედიის ეკრანი'],['Rəqəmsal cihaz paneli','Digital instrument cluster','Цифровая приборная панель','Dijital gösterge paneli','ციფრული პანელი'],['Head-Up Display','Head-Up Display','Проекционный дисплей','Head-Up Display','Head-Up Display'],['Apple CarPlay / Android Auto','Apple CarPlay / Android Auto','Apple CarPlay / Android Auto','Apple CarPlay / Android Auto','Apple CarPlay / Android Auto'],['Bluetooth','Bluetooth','Bluetooth','Bluetooth','Bluetooth'],['USB','USB','USB','USB','USB'],['Simsiz şarj','Wireless charging','Беспроводная зарядка','Kablosuz şarj','უსადენო დამუხტვა'],['Premium audio','Premium audio','Премиальная аудиосистема','Premium ses sistemi','Premium აუდიო'],['Arxa sərnişin monitoru','Rear entertainment screen','Экран для задних пассажиров','Arka eğlence ekranı','უკანა მგზავრის ეკრანი'],
    ['Multi-sükan','Multifunction steering wheel','Мультируль','Çok fonksiyonlu direksiyon','მულტიფუნქციური საჭე'],['Sükan gücləndiricisi','Power steering','Усилитель руля','Direksiyon desteği','საჭის გამაძლიერებელი'],['Adaptiv asqı','Adaptive suspension','Адаптивная подвеска','Adaptif süspansiyon','ადაპტიური საკიდარი'],['Pnevmatik asqı','Air suspension','Пневмоподвеска','Havalı süspansiyon','პნევმატური საკიდარი'],['TPMS təkər təzyiqi nəzarəti','TPMS tire pressure monitoring','Контроль давления в шинах TPMS','TPMS lastik basınç takibi','TPMS საბურავის წნევის კონტროლი'],['Gecə görmə sistemi','Night vision','Ночное видение','Gece görüşü','ღამის ხედვა'],['Yedək qarmağı','Tow hitch','Фаркоп','Çeki demiri','ბუქსირის კაუჭი'],['Dam reylinqləri','Roof rails','Рейлинги','Tavan rayları','სახურავის რელსები']
  ].map(([value,en,ru,tr,ka])=>({value,az:value,en,ru,tr,ka}));
  const EQUIPMENT = EQUIPMENT_OPTIONS.map(x=>x.value);
  const CITIES = ['Bakı','Bərdə','Gəncə','Mingəçevir','Naxçıvan','Sumqayıt','Xırdalan'];
  let countryCatalog=[]; let vehicleMakes=[]; let activeLocationData=null;

  const I18N = {
    az:{home:'Əsas',favorites:'Sevimlilər',messages:'Mesajlar',profile:'Profil',create:'Elan ver',login:'Giriş',logout:'Çıxış',search:'Axtar',advanced:'Ətraflı',all:'Hamısı',brand:'Marka',model:'Model',price:'Qiymət',year:'İl',mileage:'Yürüş',city:'Şəhər',newListings:'Son elanlar',smartTitle:'Nə axtardığınızı adi cümlə ilə yazın',smartHint:'Məsələn: 30 minə qədər, 2018-dən yuxarı, avtomat ağ Toyota, kredit olsun.',storyTitle:'Avto Hekayələr',storySub:'24 saatlıq premium vitrin',addStory:'Hekayə yerləşdir',empty:'Uyğun nəticə tapılmadı.',pending:'Moderasiya gözləyir',approved:'Aktiv',rejected:'Rədd edildi',sold:'Satılıb',save:'Yadda saxla',cancel:'Ləğv et',send:'Göndər',call:'Zəng et',whatsapp:'WhatsApp',compare:'Müqayisə',share:'Paylaş',report:'Şikayət',goodPrice:'Yaxşı qiymət',marketPrice:'Bazar qiymətində',highPrice:'Bazardan yüksək',install:'Tətbiqi yüklə'},
    en:{home:'Home',favorites:'Favorites',messages:'Messages',profile:'Profile',create:'Post ad',login:'Sign in',logout:'Sign out',search:'Search',advanced:'More filters',all:'All',brand:'Make',model:'Model',price:'Price',year:'Year',mileage:'Mileage',city:'City',newListings:'Latest listings',smartTitle:'Describe the car you want in a sentence',smartHint:'Example: white automatic Toyota under 30k, 2018+, with credit.',storyTitle:'Auto Stories',storySub:'24-hour premium showcase',addStory:'Post story',empty:'No matching results.',pending:'Pending review',approved:'Active',rejected:'Rejected',sold:'Sold',save:'Save',cancel:'Cancel',send:'Send',call:'Call',whatsapp:'WhatsApp',compare:'Compare',share:'Share',report:'Report',goodPrice:'Good price',marketPrice:'Market price',highPrice:'Above market',install:'Install app'},
    ru:{home:'Главная',favorites:'Избранное',messages:'Сообщения',profile:'Профиль',create:'Подать объявление',login:'Войти',logout:'Выйти',search:'Поиск',advanced:'Фильтры',all:'Все',brand:'Марка',model:'Модель',price:'Цена',year:'Год',mileage:'Пробег',city:'Город',newListings:'Новые объявления',smartTitle:'Опишите нужный автомобиль обычной фразой',smartHint:'Например: белая Toyota автомат до 30 тыс., от 2018 года, в кредит.',storyTitle:'Авто Истории',storySub:'Премиум-витрина на 24 часа',addStory:'Добавить историю',empty:'Подходящих результатов нет.',pending:'На модерации',approved:'Активно',rejected:'Отклонено',sold:'Продано',save:'Сохранить',cancel:'Отмена',send:'Отправить',call:'Позвонить',whatsapp:'WhatsApp',compare:'Сравнить',share:'Поделиться',report:'Пожаловаться',goodPrice:'Хорошая цена',marketPrice:'Рыночная цена',highPrice:'Выше рынка',install:'Установить'},
    tr:{home:'Ana Sayfa',favorites:'Favoriler',messages:'Mesajlar',profile:'Profil',create:'İlan Ver',login:'Giriş',logout:'Çıkış',search:'Ara',advanced:'Detaylı Filtre',all:'Tümü',brand:'Marka',model:'Model',price:'Fiyat',year:'Yıl',mileage:'Kilometre',city:'Şehir',newListings:'Yeni İlanlar',smartTitle:'Aradığınız aracı normal bir cümleyle yazın',smartHint:'Örnek: 30 bin altı, 2018 üstü, beyaz otomatik Toyota, kredi olsun.',storyTitle:'Avto Hikayeler',storySub:'24 saatlik premium vitrin',addStory:'Hikaye Ekle',empty:'Uygun sonuç bulunamadı.',pending:'İncelemede',approved:'Aktif',rejected:'Reddedildi',sold:'Satıldı',save:'Kaydet',cancel:'İptal',send:'Gönder',call:'Ara',whatsapp:'WhatsApp',compare:'Karşılaştır',share:'Paylaş',report:'Şikayet Et',goodPrice:'İyi fiyat',marketPrice:'Piyasa fiyatı',highPrice:'Piyasanın üstünde',install:'Uygulamayı yükle'},
    ka:{home:'მთავარი',favorites:'რჩეულები',messages:'შეტყობინებები',profile:'პროფილი',create:'განცხადების დამატება',login:'შესვლა',logout:'გასვლა',search:'ძებნა',advanced:'დეტალური ფილტრი',all:'ყველა',brand:'ბრენდი',model:'მოდელი',price:'ფასი',year:'წელი',mileage:'გარბენი',city:'ქალაქი',newListings:'ახალი განცხადებები',smartTitle:'აღწერეთ სასურველი ავტომობილი ჩვეულებრივი წინადადებით',smartHint:'მაგალითი: თეთრი ავტომატური Toyota 30 ათასამდე, 2018+.',storyTitle:'ავტო ისტორიები',storySub:'24 საათიანი პრემიუმ ვიტრინა',addStory:'ისტორიის დამატება',empty:'შესაბამისი შედეგი ვერ მოიძებნა.',pending:'მოდერაციაზე',approved:'აქტიური',rejected:'უარყოფილია',sold:'გაყიდულია',save:'შენახვა',cancel:'გაუქმება',send:'გაგზავნა',call:'დარეკვა',whatsapp:'WhatsApp',compare:'შედარება',share:'გაზიარება',report:'საჩივარი',goodPrice:'კარგი ფასი',marketPrice:'საბაზრო ფასი',highPrice:'ბაზარზე მაღალი',install:'აპის დაყენება'}
  };
  const STATIC_I18N = {
    'Ad':['Name','Имя'],'Soyad':['Surname','Фамилия'],'Telefon':['Phone','Телефон'],'Telefon *':['Phone *','Телефон *'],'Ünvan':['Address','Адрес'],'Haqqında':['About','О себе'],
    'Əsas səhifə':['Home','Главная'],'Avtomobil tap':['Find a car','Найти авто'],'Axtarış':['Search','Поиск'],'Ətraflı':['More filters','Фильтры'],'Sıfırla':['Reset','Сбросить'],
    'Markalar':['Makes','Марки'],'Son elanlar':['Latest listings','Новые объявления'],'Yeni elan':['New ad','Новое объявление'],'Yeni elanlar':['New ads','Новые объявления'],
    'Qiymət min':['Min price','Цена от'],'Qiymət max':['Max price','Цена до'],'İl min':['Year from','Год от'],'İl max':['Year to','Год до'],'Yürüş max':['Max mileage','Пробег до'],
    'Ban növü':['Body type','Кузов'],'Yanacaq':['Fuel','Топливо'],'Sürətlər qutusu':['Transmission','Коробка передач'],'Ötürücü':['Drive','Привод'],'Rəng':['Color','Цвет'],'Şəhər':['City','Город'],'Şəhər *':['City *','Город *'],
    'Kredit':['Credit','Кредит'],'Barter':['Trade-in','Бартер'],'Kredit mümkündür':['Credit available','Возможен кредит'],'Barter mümkündür':['Trade-in available','Возможен бартер'],
    'Ən yeni':['Newest','Новые'],'Qiymət ↑':['Price ↑','Цена ↑'],'Qiymət ↓':['Price ↓','Цена ↓'],'İl ↓':['Year ↓','Год ↓'],'Sırala':['Sort','Сортировка'],
    'Avtomobil elanı yerləşdir':['Post a vehicle ad','Разместить объявление'],'Məlumatları dəqiq doldurun. Yeni elan əvvəlcə moderasiyaya göndərilir.':['Enter accurate information. New ads are reviewed before publication.','Заполните данные точно. Новое объявление сначала проходит модерацию.'],
    'Əsas məlumatlar':['Main details','Основные данные'],'Marka *':['Make *','Марка *'],'Model *':['Model *','Модель *'],'Nəsil':['Generation','Поколение'],'Komplektasiya':['Trim','Комплектация'],'Buraxılış ili *':['Year *','Год выпуска *'],'Qiymət *':['Price *','Цена *'],'Valyuta':['Currency','Валюта'],
    'Texniki məlumatlar':['Technical details','Технические данные'],'Mühərrik, L':['Engine, L','Двигатель, л'],'Güc, a.g.':['Power, hp','Мощность, л.с.'],'Yürüş, km *':['Mileage, km *','Пробег, км *'],'Oturacaq sayı':['Seats','Количество мест'],'Sahib sayı':['Owners','Количество владельцев'],'Bazar mənşəyi':['Market origin','Рынок происхождения'],
    'Yeni avtomobil':['New vehicle','Новый автомобиль'],'Vuruğu var':['Has accident damage','Есть повреждения'],'Rənglənib':['Repainted','Красился'],'Təchizat':['Equipment','Оснащение'],'Şəkillər':['Photos','Фотографии'],
    'Minimum 3, maksimum 15 şəkil. Hər fayl maksimum 10 MB.':['Minimum 3, maximum 15 photos. Each file up to 10 MB.','Минимум 3, максимум 15 фото. Каждый файл до 10 МБ.'],
    'Satıcı və açıqlama':['Seller and description','Продавец и описание'],'WhatsApp nömrəsi':['WhatsApp number','Номер WhatsApp'],'Açıqlama':['Description','Описание'],'Moderasiyaya göndər':['Send for review','Отправить на модерацию'],
    '24 saatlıq Avto Hekayə':['24-hour Auto Story','Авто-история на 24 часа'],'24 saatlıq premium vitrin':['24-hour premium showcase','Премиум-витрина на 24 часа'],'Hekayə yerləşdir':['Post story','Добавить историю'],
    'Şəkil və ya video *':['Photo or video *','Фото или видео *'],'Elana bağla':['Link to an ad','Привязать к объявлению'],'Elana bağlama':['Do not link','Не привязывать'],'Qısa mətn':['Short text','Короткий текст'],'Aktivləşdirmə':['Activation','Активация'],
    'Ödəniş üsulu':['Payment method','Способ оплаты'],'Kartdan karta':['Card transfer','Перевод на карту'],'Digər/manual':['Other/manual','Другое/вручную'],'Ödəniş qeydi':['Payment note','Комментарий к оплате'],'Hekayə sorğusu göndər':['Submit story request','Отправить заявку на историю'],
    'İlk mərhələdə manual təsdiq':['Manual approval at the first stage','На первом этапе ручное подтверждение'],
    'Sayt pulun gəldiyini avtomatik təsdiqləmir. Admin paneldə yoxlanıldıqdan sonra hekayə aktivləşdirilir.':['The site does not auto-confirm receipt of funds. The story is activated after admin verification.','Сайт не подтверждает оплату автоматически. История активируется после проверки администратором.'],
    'Avtomobilləri müqayisə et':['Compare vehicles','Сравнить автомобили'],'Maksimum 4 elanı yan-yana müqayisə edin.':['Compare up to 4 ads side by side.','Сравнивайте до 4 объявлений рядом.'],'Elan seç':['Select ad','Выберите объявление'],
    'Bəyəndiyiniz avtomobillər və qiymət endirimi bildirişləri.':['Cars you liked and price-drop alerts.','Избранные авто и уведомления о снижении цены.'],
    'Satıcı və alıcı arasında real-time yazışma.':['Real-time chat between buyer and seller.','Чат в реальном времени между покупателем и продавцом.'],'Söhbət':['Conversation','Диалог'],'VelozaGo mesajlaşma':['VelozaGo messaging','Чат VelozaGo'],
    'Profil məlumatları':['Profile details','Данные профиля'],'Mənim elanlarım':['My ads','Мои объявления'],'Bildirişlər':['Notifications','Уведомления'],'Ödəniş sorğuları':['Payment requests','Заявки на оплату'],'Yadda saxla':['Save','Сохранить'],'Çıxış':['Sign out','Выйти'],
    'VelozaGo hesabı':['VelozaGo account','Аккаунт VelozaGo'],'Elan, mesaj, sevimlilər və premium xidmətlər bir hesabda.':['Ads, messages, favorites and premium services in one account.','Объявления, сообщения, избранное и премиум-услуги в одном аккаунте.'],
    'Giriş et':['Sign in','Войти'],'Qeydiyyat':['Register','Регистрация'],'Hesab yarat':['Create account','Создать аккаунт'],'Email':['Email','Email'],'Şifrə':['Password','Пароль'],'Şifrə təkrar':['Repeat password','Повторите пароль'],'Şifrəni unutmusunuz?':['Forgot password?','Забыли пароль?'],
    'Şifrəni yenilə':['Reset password','Сбросить пароль'],'Hesabınıza yenidən giriş üçün təhlükəsiz link alın.':['Get a secure link to regain access to your account.','Получите безопасную ссылку для восстановления доступа.'],'Link göndər':['Send link','Отправить ссылку'],'Giriş səhifəsinə qayıt':['Back to sign in','Вернуться ко входу'],'Yeni şifrə':['New password','Новый пароль'],'Şifrəni dəyiş':['Change password','Изменить пароль'],
    'Tətbiqi yüklə':['Install app','Установить приложение'],'VelozaGo-nu telefona tətbiq kimi əlavə edin.':['Add VelozaGo to your phone as an app.','Добавьте VelozaGo на телефон как приложение.'],
    'Ölkə':['Country','Страна'],'Ölkə *':['Country *','Страна *'],'Region / Ştat':['Region / State','Регион / Штат'],'Rayon / Bölgə':['District / Area','Район / Округ'],'Qiymət və il':['Price and year','Цена и год'],'Texniki göstəricilər':['Technical specifications','Технические характеристики'],'Əlavə şərtlər':['Additional conditions','Дополнительные условия'],'Avtomobilin təchizatı':['Vehicle equipment','Оснащение автомобиля'],'Yürüş min':['Min mileage','Пробег от'],'Mühərrik min, L':['Engine min, L','Двигатель от, л'],'Mühərrik max, L':['Engine max, L','Двигатель до, л'],'Güc min, a.g.':['Min power, hp','Мощность от, л.с.'],'Güc max, a.g.':['Max power, hp','Мощность до, л.с.'],'Oturacaq min':['Min seats','Мест от'],'Oturacaq max':['Max seats','Мест до'],'Sahib sayı max':['Max owners','Владельцев до'],'Vəziyyət':['Condition','Состояние'],'Sürülmüş':['Used','С пробегом'],'Yeni':['New','Новый'],'Bazar mənşəyi':['Market origin','Рынок происхождения'],'Məkan':['Location','Местоположение'],'Yürüş ↑':['Mileage ↑','Пробег ↑'],'Hamısı':['All','Все'],'Seçin':['Select','Выберите'],
    'Premium avtomobil bazarı':['Premium car marketplace','Премиум авторынок'],'Avtomobil bazarının ağıllı tərəfi.':['The smarter side of the car market.','Умная сторона авторынка.'],'Al, sat, müqayisə et, qiyməti analiz et və satıcı ilə birbaşa əlaqə saxla.':['Buy, sell, compare, analyze prices and contact the seller directly.','Покупайте, продавайте, сравнивайте, анализируйте цены и связывайтесь с продавцом напрямую.'],
    'Bir toxunuşla filtr':['One-tap filters','Фильтры в одно касание'],'Premium və VIP elanlar ön sırada':['Premium and VIP ads come first','Premium и VIP объявления выше'],'WhatsApp əlaqəsi':['WhatsApp contact','Связь через WhatsApp'],'Sevimli':['Favorite','Избранное'],'Aktiv elan':['Active ads','Активные объявления']
  };


  const BRAND_BY_LANG = {
    az:{name:'VelozaGo',tagline:'Premium avtomobil bazarı'},
    en:{name:'VelozaGo',tagline:'Premium car marketplace'},
    ru:{name:'VelozaGo',tagline:'Премиум авторынок'},
    tr:{name:'VelozaGo',tagline:'Premium otomobil pazarı'},
    ka:{name:'VelozaGo',tagline:'პრემიუმ ავტომობილების ბაზარი'}
  };

  const DOMAIN_TEXT = {
    'Benzin':{en:'Petrol',ru:'Бензин',tr:'Benzin',ka:'ბენზინი'},'Dizel':{en:'Diesel',ru:'Дизель',tr:'Dizel',ka:'დიზელი'},'Qaz':{en:'Gas/LPG',ru:'Газ/LPG',tr:'LPG/Gaz',ka:'გაზი/LPG'},'Elektro':{en:'Electric',ru:'Электро',tr:'Elektrik',ka:'ელექტრო'},'Hibrid':{en:'Hybrid',ru:'Гибрид',tr:'Hibrit',ka:'ჰიბრიდი'},'Plug-in Hibrid':{en:'Plug-in hybrid',ru:'Plug-in гибрид',tr:'Plug-in hibrit',ka:'Plug-in ჰიბრიდი'},'Hidrogen':{en:'Hydrogen',ru:'Водород',tr:'Hidrojen',ka:'წყალბადი'},'Dizel-Hibrid':{en:'Diesel hybrid',ru:'Дизель-гибрид',tr:'Dizel hibrit',ka:'დიზელ-ჰიბრიდი'},
    'Avtomat (AT)':{en:'Automatic (AT)',ru:'Автомат (AT)',tr:'Otomatik (AT)',ka:'ავტომატური (AT)'},'Avtomat (DHT)':{en:'Automatic (DHT)',ru:'Автомат (DHT)',tr:'Otomatik (DHT)',ka:'ავტომატური (DHT)'},'Avtomat (Robot)':{en:'Automated manual (Robot)',ru:'Робот',tr:'Robotik',ka:'რობოტი'},'Avtomat (Variator)':{en:'CVT',ru:'Вариатор',tr:'CVT',ka:'ვარიატორი'},'Avtomat (Reduktor)':{en:'Reducer / single-speed',ru:'Редуктор',tr:'Redüktör',ka:'რედუქტორი'},'Mexaniki (MT)':{en:'Manual (MT)',ru:'Механика (MT)',tr:'Manuel (MT)',ka:'მექანიკური (MT)'},
    'Ön':{en:'Front-wheel drive',ru:'Передний',tr:'Önden çekiş',ka:'წინა ამძრავი'},'Arxa':{en:'Rear-wheel drive',ru:'Задний',tr:'Arkadan çekiş',ka:'უკანა ამძრავი'},'Tam':{en:'All-wheel drive',ru:'Полный',tr:'Dört çeker',ka:'სრული ამძრავი'},
    'Video seçilməyib.':{en:'No video selected',ru:'Видео не выбрано',tr:'Video seçilmedi',ka:'ვიდეო არ არის არჩეული'},
    'Mövcud video saxlanılır.':{en:'Existing video will be kept',ru:'Текущее видео будет сохранено',tr:'Mevcut video korunacak',ka:'არსებული ვიდეო შენარჩუნდება'},
    'Elan üçün valyuta seçin.':{en:'Select a currency for the listing.',ru:'Выберите валюту объявления.',tr:'İlan için para birimi seçin.',ka:'აირჩიეთ განცხადების ვალუტა.'},
    'Bu valyuta elan bazasında qəbul edilmədi.':{en:'The listing database rejected this currency.',ru:'База объявлений отклонила эту валюту.',tr:'İlan veritabanı bu para birimini kabul etmedi.',ka:'განცხადებების ბაზამ ეს ვალუტა არ მიიღო.'},
    'Avtobus':{en:'Bus',ru:'Автобус',tr:'Otobüs',ka:'ავტობუსი'},'Avtokran':{en:'Mobile crane',ru:'Автокран',tr:'Mobil vinç',ka:'ავტოკრანი'},'Dartqı':{en:'Tractor unit',ru:'Тягач',tr:'Çekici',ka:'საწევარი'},'Fastbek':{en:'Fastback',ru:'Фастбек',tr:'Fastback',ka:'ფასტბეკი'},'Fayton':{en:'Phaeton',ru:'Фаэтон',tr:'Fayton',ka:'ფაეტონი'},'Furqon':{en:'Cargo van',ru:'Фургон',tr:'Panelvan',ka:'ფურგონი'},'Hetçbek (3 qapı)':{en:'Hatchback (3-door)',ru:'Хэтчбек (3 дв.)',tr:'Hatchback (3 kapı)',ka:'ჰეჩბეკი (3 კარი)'},'Hetçbek (4 qapı)':{en:'Hatchback (4-door)',ru:'Хэтчбек (4 дв.)',tr:'Hatchback (4 kapı)',ka:'ჰეჩბეკი (4 კარი)'},'Hetçbek (5 qapı)':{en:'Hatchback (5-door)',ru:'Хэтчбек (5 дв.)',tr:'Hatchback (5 kapı)',ka:'ჰეჩბეკი (5 კარი)'},'Kabriolet':{en:'Convertible',ru:'Кабриолет',tr:'Cabrio',ka:'კაბრიოლეტი'},'Karvan':{en:'Caravan',ru:'Караван',tr:'Karavan',ka:'ქარავანი'},'Kompakt-Van':{en:'Compact van',ru:'Компактвэн',tr:'Kompakt van',ka:'კომპაქტ-ვენი'},'Kupe':{en:'Coupe',ru:'Купе',tr:'Coupe',ka:'კუპე'},'Kvadrosikl':{en:'Quadricycle',ru:'Квадрицикл',tr:'Quadricycle',ka:'კვადროციკლი'},'Liftbek':{en:'Liftback',ru:'Лифтбек',tr:'Liftback',ka:'ლიფტბეკი'},'Limuzin':{en:'Limousine',ru:'Лимузин',tr:'Limuzin',ka:'ლიმუზინი'},'Mikroavtobus':{en:'Minibus',ru:'Микроавтобус',tr:'Minibüs',ka:'მიკროავტობუსი'},'Mikrovan':{en:'Microvan',ru:'Микровэн',tr:'Microvan',ka:'მიკროვენი'},'Minivan':{en:'Minivan',ru:'Минивэн',tr:'Minivan',ka:'მინივენი'},'Moped':{en:'Moped',ru:'Мопед',tr:'Moped',ka:'მოპედი'},'Motosiklet':{en:'Motorcycle',ru:'Мотоцикл',tr:'Motosiklet',ka:'მოტოციკლი'},'Offroader / SUV (3 qapı)':{en:'SUV (3-door)',ru:'Внедорожник / SUV (3 дв.)',tr:'SUV (3 kapı)',ka:'SUV (3 კარი)'},'Offroader / SUV (5 qapı)':{en:'SUV (5-door)',ru:'Внедорожник / SUV (5 дв.)',tr:'SUV (5 kapı)',ka:'SUV (5 კარი)'},'Offroader / SUV (açıq)':{en:'Open SUV',ru:'Открытый внедорожник',tr:'Açık SUV',ka:'ღია SUV'},'Pikap (bir yarım kabin)':{en:'Pickup (extended cab)',ru:'Пикап (полуторная кабина)',tr:'Pickup (uzatılmış kabin)',ka:'პიკაპი (გრძელი კაბინა)'},'Pikap (ikiqat kabin)':{en:'Pickup (double cab)',ru:'Пикап (двойная кабина)',tr:'Pickup (çift kabin)',ka:'პიკაპი (ორმაგი კაბინა)'},'Pikap (tək kabin)':{en:'Pickup (single cab)',ru:'Пикап (одинарная кабина)',tr:'Pickup (tek kabin)',ka:'პიკაპი (ერთი კაბინა)'},'Qolfkar':{en:'Golf cart',ru:'Гольф-кар',tr:'Golf aracı',ka:'გოლფ-ქარი'},'Rodster':{en:'Roadster',ru:'Родстер',tr:'Roadster',ka:'როდსტერი'},'Sedan':{en:'Sedan',ru:'Седан',tr:'Sedan',ka:'სედანი'},'Skuter':{en:'Scooter',ru:'Скутер',tr:'Scooter',ka:'სკუტერი'},'Spidster':{en:'Speedster',ru:'Спидстер',tr:'Speedster',ka:'სპიდსტერი'},'SUV Kupe':{en:'SUV Coupe',ru:'SUV Купе',tr:'SUV Coupe',ka:'SUV კუპე'},'Tarqa':{en:'Targa',ru:'Тарга',tr:'Targa',ka:'ტარგა'},'Trisikl':{en:'Tricycle',ru:'Трицикл',tr:'Tricycle',ka:'ტრიციკლი'},'Universal (3 qapı)':{en:'Wagon (3-door)',ru:'Универсал (3 дв.)',tr:'Station wagon (3 kapı)',ka:'უნივერსალი (3 კარი)'},'Universal (5 qapı)':{en:'Wagon (5-door)',ru:'Универсал (5 дв.)',tr:'Station wagon (5 kapı)',ka:'უნივერსალი (5 კარი)'},'Van':{en:'Van',ru:'Вэн',tr:'Van',ka:'ვენი'},'Yük maşını':{en:'Truck',ru:'Грузовик',tr:'Kamyon',ka:'სატვირთო'},'Digər':{en:'Other',ru:'Другое',tr:'Diğer',ka:'სხვა'}
  };

  /* Complete UI fallback map. Values not explicitly translated never leak Azerbaijani
     into non-AZ locales: EN is the final safe fallback. */
  const FULL_TEXT = {
    'VelozaGo SMART MARKETPLACE':{en:'VelozaGo SMART MARKETPLACE',ru:'VelozaGo УМНЫЙ АВТОРЫНОК',tr:'VelozaGo AKILLI OTOMOBİL PAZARI',ka:'VelozaGo ჭკვიანი ავტობაზარი'},
    'Pulsuz ağıllı axtarış':{en:'Free smart search',ru:'Бесплатный умный поиск',tr:'Ücretsiz akıllı arama',ka:'უფასო ჭკვიანი ძებნა'},
    'Elan yerləşdir':{en:'Post ad',ru:'Подать объявление',tr:'İlan ver',ka:'განცხადების დამატება'},
    'Avtomobil tap':{en:'Find a car',ru:'Найти авто',tr:'Araç bul',ka:'ავტომობილის პოვნა'},
    'Markalar':{en:'Makes',ru:'Марки',tr:'Markalar',ka:'ბრენდები'},
    'Bir toxunuşla filtr':{en:'One-tap filters',ru:'Фильтр в одно касание',tr:'Tek dokunuşla filtre',ka:'ერთი შეხებით ფილტრი'},
    'Məkan':{en:'Location',ru:'Местоположение',tr:'Konum',ka:'მდებარეობა'},
    'Qiymət və il':{en:'Price and year',ru:'Цена и год',tr:'Fiyat ve yıl',ka:'ფასი და წელი'},
    'Texniki göstəricilər':{en:'Technical specifications',ru:'Технические характеристики',tr:'Teknik özellikler',ka:'ტექნიკური მახასიათებლები'},
    'Əlavə şərtlər':{en:'Additional conditions',ru:'Дополнительные условия',tr:'Ek koşullar',ka:'დამატებითი პირობები'},
    'Avtomobilin təchizatı':{en:'Vehicle equipment',ru:'Оснащение автомобиля',tr:'Araç donanımı',ka:'ავტომობილის აღჭურვილობა'},
    'Premium və VIP elanlar ön sırada':{en:'Premium and VIP ads come first',ru:'Premium и VIP объявления показываются первыми',tr:'Premium ve VIP ilanlar önce gösterilir',ka:'Premium და VIP განცხადებები პირველ რიგში ჩანს'},
    'Aktiv elan':{en:'Active ads',ru:'Активные объявления',tr:'Aktif ilanlar',ka:'აქტიური განცხადებები'},
    'Sevimli':{en:'Favorites',ru:'Избранное',tr:'Favoriler',ka:'რჩეულები'},
    'WhatsApp əlaqəsi':{en:'WhatsApp contact',ru:'Связь через WhatsApp',tr:'WhatsApp iletişimi',ka:'WhatsApp კავშირი'},
    'Ölkə':{en:'Country',ru:'Страна',tr:'Ülke',ka:'ქვეყანა'},'Ölkə *':{en:'Country *',ru:'Страна *',tr:'Ülke *',ka:'ქვეყანა *'},
    'Region / Ştat':{en:'Region / State',ru:'Регион / Штат',tr:'Bölge / Eyalet',ka:'რეგიონი / შტატი'},
    'Rayon / Bölgə':{en:'District / Area',ru:'Район / Округ',tr:'İlçe / Bölge',ka:'რაიონი / ზონა'},
    'Hamısı':{en:'All',ru:'Все',tr:'Tümü',ka:'ყველა'},'Seçin':{en:'Select',ru:'Выберите',tr:'Seçin',ka:'აირჩიეთ'},
    'Qiymət min':{en:'Min price',ru:'Цена от',tr:'Min fiyat',ka:'მინ. ფასი'},'Qiymət max':{en:'Max price',ru:'Цена до',tr:'Maks fiyat',ka:'მაქს. ფასი'},
    'İl min':{en:'Year from',ru:'Год от',tr:'Min yıl',ka:'წლიდან'},'İl max':{en:'Year to',ru:'Год до',tr:'Maks yıl',ka:'წლამდე'},
    'Vəziyyət':{en:'Condition',ru:'Состояние',tr:'Durum',ka:'მდგომარეობა'},'Yeni':{en:'New',ru:'Новый',tr:'Yeni',ka:'ახალი'},'Sürülmüş':{en:'Used',ru:'С пробегом',tr:'İkinci el',ka:'მეორადი'},
    'Yürüş min':{en:'Min mileage',ru:'Пробег от',tr:'Min km',ka:'მინ. გარბენი'},'Yürüş max':{en:'Max mileage',ru:'Пробег до',tr:'Maks km',ka:'მაქს. გარბენი'},
    'Mühərrik min, L':{en:'Engine min, L',ru:'Двигатель от, л',tr:'Motor min, L',ka:'ძრავი მინ, ლ'},'Mühərrik max, L':{en:'Engine max, L',ru:'Двигатель до, л',tr:'Motor maks, L',ka:'ძრავი მაქს, ლ'},
    'Güc min, a.g.':{en:'Min power, hp',ru:'Мощность от, л.с.',tr:'Min güç, bg',ka:'მინ. სიმძლავრე, ცხ.ძ.'},'Güc max, a.g.':{en:'Max power, hp',ru:'Мощность до, л.с.',tr:'Maks güç, bg',ka:'მაქს. სიმძლავრე, ცხ.ძ.'},
    'Oturacaq min':{en:'Min seats',ru:'Мест от',tr:'Min koltuk',ka:'მინ. ადგილი'},'Oturacaq max':{en:'Max seats',ru:'Мест до',tr:'Maks koltuk',ka:'მაქს. ადგილი'},'Sahib sayı max':{en:'Max owners',ru:'Владельцев до',tr:'Maks sahip',ka:'მაქს. მფლობელი'},
    'Sırala':{en:'Sort',ru:'Сортировка',tr:'Sırala',ka:'დალაგება'},'Ən yeni':{en:'Newest',ru:'Сначала новые',tr:'En yeni',ka:'უახლესი'},
    'Sıfırla':{en:'Reset',ru:'Сбросить',tr:'Sıfırla',ka:'გასუფთავება'},
    'Yürüş ↑':{en:'Mileage ↑',ru:'Пробег ↑',tr:'Kilometre ↑',ka:'გარბენი ↑'},
    'Avtomobil elanı yerləşdir':{en:'Post a vehicle ad',ru:'Разместить объявление',tr:'Araç ilanı ver',ka:'ავტომობილის განცხადების დამატება'},
    'Məlumatları dəqiq doldurun. Yeni elan əvvəlcə moderasiyaya göndərilir.':{en:'Enter accurate information. New ads are reviewed before publication.',ru:'Заполните данные точно. Новое объявление сначала проходит модерацию.',tr:'Bilgileri doğru doldurun. Yeni ilan önce moderasyona gönderilir.',ka:'შეავსეთ მონაცემები ზუსტად. ახალი განცხადება ჯერ მოდერაციას გაივლის.'},
    'Əsas məlumatlar':{en:'Main details',ru:'Основные данные',tr:'Temel bilgiler',ka:'ძირითადი ინფორმაცია'},
    'Marka *':{en:'Make *',ru:'Марка *',tr:'Marka *',ka:'ბრენდი *'},'Model *':{en:'Model *',ru:'Модель *',tr:'Model *',ka:'მოდელი *'},
    'Nəsil':{en:'Generation',ru:'Поколение',tr:'Nesil',ka:'თაობა'},'Komplektasiya':{en:'Trim',ru:'Комплектация',tr:'Donanım paketi',ka:'კომპლექტაცია'},
    'Buraxılış ili *':{en:'Year *',ru:'Год выпуска *',tr:'Model yılı *',ka:'გამოშვების წელი *'},'Qiymət *':{en:'Price *',ru:'Цена *',tr:'Fiyat *',ka:'ფასი *'},'Valyuta':{en:'Currency',ru:'Валюта',tr:'Para birimi',ka:'ვალუტა'},
    'Texniki məlumatlar':{en:'Technical details',ru:'Технические данные',tr:'Teknik bilgiler',ka:'ტექნიკური ინფორმაცია'},
    'Ban növü':{en:'Body type',ru:'Кузов',tr:'Kasa tipi',ka:'ძარის ტიპი'},'Rəng':{en:'Color',ru:'Цвет',tr:'Renk',ka:'ფერი'},'Yanacaq':{en:'Fuel',ru:'Топливо',tr:'Yakıt',ka:'საწვავი'},'Sürətlər qutusu':{en:'Transmission',ru:'Коробка передач',tr:'Şanzıman',ka:'გადაცემათა კოლოფი'},'Ötürücü':{en:'Drive',ru:'Привод',tr:'Çekiş',ka:'ამძრავი'},
    'Mühərrik, L':{en:'Engine, L',ru:'Двигатель, л',tr:'Motor, L',ka:'ძრავი, ლ'},'Güc, a.g.':{en:'Power, hp',ru:'Мощность, л.с.',tr:'Güç, bg',ka:'სიმძლავრე, ცხ.ძ.'},'Yürüş, km *':{en:'Mileage, km *',ru:'Пробег, км *',tr:'Kilometre, km *',ka:'გარბენი, კმ *'},
    'Oturacaq sayı':{en:'Seats',ru:'Количество мест',tr:'Koltuk sayısı',ka:'ადგილების რაოდენობა'},'Sahib sayı':{en:'Owners',ru:'Количество владельцев',tr:'Sahip sayısı',ka:'მფლობელების რაოდენობა'},'Bazar mənşəyi':{en:'Market origin',ru:'Рынок происхождения',tr:'Pazar menşei',ka:'ბაზრის წარმომავლობა'},
    'Yeni avtomobil':{en:'New vehicle',ru:'Новый автомобиль',tr:'Sıfır araç',ka:'ახალი ავტომობილი'},'Kredit mümkündür':{en:'Credit available',ru:'Возможен кредит',tr:'Kredi mümkün',ka:'კრედიტი შესაძლებელია'},'Barter mümkündür':{en:'Trade-in available',ru:'Возможен обмен',tr:'Takas mümkün',ka:'გაცვლა შესაძლებელია'},'Vuruğu var':{en:'Has accident damage',ru:'Есть повреждения',tr:'Hasar kaydı var',ka:'აქვს ავარიული დაზიანება'},'Rənglənib':{en:'Repainted',ru:'Красился',tr:'Boyalı',ka:'შეღებილია'},
    'Təchizat':{en:'Equipment',ru:'Оснащение',tr:'Donanım',ka:'აღჭურვილობა'},'Şəkillər':{en:'Photos',ru:'Фотографии',tr:'Fotoğraflar',ka:'ფოტოები'},
    'Minimum 3, maksimum 15 şəkil. Hər fayl maksimum 10 MB.':{en:'Minimum 3, maximum 15 photos. Images are optimized before upload.',ru:'Минимум 3, максимум 15 фото. Изображения оптимизируются перед загрузкой.',tr:'En az 3, en fazla 15 fotoğraf. Görseller yüklemeden önce optimize edilir.',ka:'მინიმუმ 3, მაქსიმუმ 15 ფოტო. სურათები ატვირთვამდე ოპტიმიზდება.'},
    'Satıcı və açıqlama':{en:'Seller and description',ru:'Продавец и описание',tr:'Satıcı ve açıklama',ka:'გამყიდველი და აღწერა'},'Telefon *':{en:'Phone *',ru:'Телефон *',tr:'Telefon *',ka:'ტელეფონი *'},'WhatsApp nömrəsi':{en:'WhatsApp number',ru:'Номер WhatsApp',tr:'WhatsApp numarası',ka:'WhatsApp ნომერი'},'Açıqlama':{en:'Description',ru:'Описание',tr:'Açıklama',ka:'აღწერა'},'Moderasiyaya göndər':{en:'Send for review',ru:'Отправить на модерацию',tr:'Moderasyona gönder',ka:'მოდერაციაზე გაგზავნა'},
    'Avtomobilin vəziyyəti, servis tarixi və digər vacib məlumatları yazın.':{en:'Describe the vehicle condition, service history and other important information.',ru:'Опишите состояние автомобиля, историю обслуживания и другие важные сведения.',tr:'Aracın durumunu, servis geçmişini ve diğer önemli bilgileri yazın.',ka:'აღწერეთ ავტომობილის მდგომარეობა, სერვისის ისტორია და სხვა მნიშვნელოვანი ინფორმაცია.'},
    'Mesajlar':{en:'Messages',ru:'Сообщения',tr:'Mesajlar',ka:'შეტყობინებები'},'Satıcı və alıcı arasında real-time yazışma.':{en:'Real-time chat between buyer and seller.',ru:'Чат в реальном времени между покупателем и продавцом.',tr:'Alıcı ve satıcı arasında gerçek zamanlı mesajlaşma.',ka:'რეალურ დროში ჩატი მყიდველსა და გამყიდველს შორის.'},'Söhbət':{en:'Conversation',ru:'Диалог',tr:'Sohbet',ka:'საუბარი'},'VelozaGo mesajlaşma':{en:'VelozaGo messaging',ru:'Чат VelozaGo',tr:'VelozaGo mesajlaşma',ka:'VelozaGo მიმოწერა'},
    'Sevimlilər':{en:'Favorites',ru:'Избранное',tr:'Favoriler',ka:'რჩეულები'},'Bəyəndiyiniz avtomobillər və qiymət endirimi bildirişləri.':{en:'Cars you liked and price-drop alerts.',ru:'Избранные авто и уведомления о снижении цены.',tr:'Beğendiğiniz araçlar ve fiyat düşüş bildirimleri.',ka:'რჩეული ავტომობილები და ფასის შემცირების შეტყობინებები.'},
    'Müqayisə':{en:'Compare',ru:'Сравнить',tr:'Karşılaştır',ka:'შედარება'},'Avtomobilləri müqayisə et':{en:'Compare vehicles',ru:'Сравнить автомобили',tr:'Araçları karşılaştır',ka:'ავტომობილების შედარება'},'Maksimum 4 elanı yan-yana müqayisə edin.':{en:'Compare up to 4 ads side by side.',ru:'Сравнивайте до 4 объявлений рядом.',tr:'En fazla 4 ilanı yan yana karşılaştırın.',ka:'შეადარეთ მაქსიმუმ 4 განცხადება გვერდიგვერდ.'},'Elan seç':{en:'Select ad',ru:'Выберите объявление',tr:'İlan seç',ka:'აირჩიეთ განცხადება'},
    'Profil məlumatları':{en:'Profile details',ru:'Данные профиля',tr:'Profil bilgileri',ka:'პროფილის მონაცემები'},'Mənim elanlarım':{en:'My ads',ru:'Мои объявления',tr:'İlanlarım',ka:'ჩემი განცხადებები'},'Ödəniş sorğuları':{en:'Payment requests',ru:'Заявки на оплату',tr:'Ödeme talepleri',ka:'გადახდის მოთხოვნები'},'Bildirişlər':{en:'Notifications',ru:'Уведомления',tr:'Bildirimler',ka:'შეტყობინებები'},'Etibar':{en:'Trust',ru:'Доверие',tr:'Güven',ka:'ნდობა'},
    'Ad':{en:'Name',ru:'Имя',tr:'Ad',ka:'სახელი'},'Soyad':{en:'Surname',ru:'Фамилия',tr:'Soyad',ka:'გვარი'},'Telefon':{en:'Phone',ru:'Телефон',tr:'Telefon',ka:'ტელეფონი'},'Ünvan':{en:'Address',ru:'Адрес',tr:'Adres',ka:'მისამართი'},'Haqqında':{en:'About',ru:'О себе',tr:'Hakkında',ka:'შესახებ'},'Yadda saxla':{en:'Save',ru:'Сохранить',tr:'Kaydet',ka:'შენახვა'},'Çıxış':{en:'Sign out',ru:'Выйти',tr:'Çıkış',ka:'გასვლა'},'Yeni elan':{en:'New ad',ru:'Новое объявление',tr:'Yeni ilan',ka:'ახალი განცხადება'},
    'VelozaGo hesabı':{en:'VelozaGo account',ru:'Аккаунт VelozaGo',tr:'VelozaGo hesabı',ka:'VelozaGo ანგარიში'},'Elan, mesaj, sevimlilər və premium xidmətlər bir hesabda.':{en:'Ads, messages, favorites and premium services in one account.',ru:'Объявления, сообщения, избранное и премиум-услуги в одном аккаунте.',tr:'İlanlar, mesajlar, favoriler ve premium hizmetler tek hesapta.',ka:'განცხადებები, შეტყობინებები, რჩეულები და პრემიუმ სერვისები ერთ ანგარიშში.'},
    'Giriş':{en:'Sign in',ru:'Вход',tr:'Giriş',ka:'შესვლა'},'Qeydiyyat':{en:'Register',ru:'Регистрация',tr:'Kayıt',ka:'რეგისტრაცია'},'Email':{en:'Email',ru:'Email',tr:'E-posta',ka:'ელფოსტა'},'Şifrə':{en:'Password',ru:'Пароль',tr:'Şifre',ka:'პაროლი'},'Şifrə təkrar':{en:'Repeat password',ru:'Повторите пароль',tr:'Şifre tekrar',ka:'გაიმეორეთ პაროლი'},'Giriş et':{en:'Sign in',ru:'Войти',tr:'Giriş yap',ka:'შესვლა'},'Hesab yarat':{en:'Create account',ru:'Создать аккаунт',tr:'Hesap oluştur',ka:'ანგარიშის შექმნა'},'Şifrəni unutmusunuz?':{en:'Forgot password?',ru:'Забыли пароль?',tr:'Şifrenizi mi unuttunuz?',ka:'დაგავიწყდათ პაროლი?'},'Əsas səhifə':{en:'Home',ru:'Главная',tr:'Ana sayfa',ka:'მთავარი'},
    'Şifrəni yenilə':{en:'Reset password',ru:'Сбросить пароль',tr:'Şifreyi yenile',ka:'პაროლის აღდგენა'},'Hesabınıza yenidən giriş üçün təhlükəsiz link alın.':{en:'Get a secure link to regain access to your account.',ru:'Получите безопасную ссылку для восстановления доступа.',tr:'Hesabınıza yeniden erişmek için güvenli bağlantı alın.',ka:'მიიღეთ უსაფრთხო ბმული ანგარიშზე წვდომის აღსადგენად.'},'Link göndər':{en:'Send link',ru:'Отправить ссылку',tr:'Bağlantı gönder',ka:'ბმულის გაგზავნა'},'Yeni şifrə':{en:'New password',ru:'Новый пароль',tr:'Yeni şifre',ka:'ახალი პაროლი'},'Təkrar':{en:'Repeat',ru:'Повторите',tr:'Tekrar',ka:'გაიმეორეთ'},'Şifrəni dəyiş':{en:'Change password',ru:'Изменить пароль',tr:'Şifreyi değiştir',ka:'პაროლის შეცვლა'},'Giriş səhifəsinə qayıt':{en:'Back to sign in',ru:'Вернуться ко входу',tr:'Girişe dön',ka:'შესვლაზე დაბრუნება'},
    '24 saatlıq Avto Hekayə':{en:'24-hour Auto Story',ru:'Авто-история на 24 часа',tr:'24 saatlik Oto Hikaye',ka:'24-საათიანი ავტო ისტორია'},'Instagram/WhatsApp status tipli premium vitrin. Admin ödənişi təsdiqləyəndən sonra 24 saat aktiv qalır.':{en:'Premium Instagram/WhatsApp-style showcase. It stays active for 24 hours after payment approval.',ru:'Премиум-витрина в стиле Instagram/WhatsApp. Активна 24 часа после подтверждения оплаты.',tr:'Instagram/WhatsApp tarzı premium vitrin. Ödeme onayından sonra 24 saat aktif kalır.',ka:'Instagram/WhatsApp-ის სტილის პრემიუმ ვიტრინა. გადახდის დადასტურების შემდეგ 24 საათი აქტიურია.'},
    'Şəkil və ya video *':{en:'Photo or video *',ru:'Фото или видео *',tr:'Fotoğraf veya video *',ka:'ფოტო ან ვიდეო *'},'Elana bağla':{en:'Link to an ad',ru:'Привязать к объявлению',tr:'İlana bağla',ka:'განცხადებასთან დაკავშირება'},'Elana bağlama':{en:'Do not link',ru:'Не привязывать',tr:'İlana bağlama',ka:'არ დააკავშირო'},'Qısa mətn':{en:'Short text',ru:'Короткий текст',tr:'Kısa metin',ka:'მოკლე ტექსტი'},'Aktivləşdirmə':{en:'Activation',ru:'Активация',tr:'Aktivasyon',ka:'აქტივაცია'},'İlk mərhələdə manual təsdiq':{en:'Manual approval at the first stage',ru:'На первом этапе ручное подтверждение',tr:'İlk aşamada manuel onay',ka:'პირველ ეტაპზე ხელით დადასტურება'},'Ödəniş üsulu':{en:'Payment method',ru:'Способ оплаты',tr:'Ödeme yöntemi',ka:'გადახდის მეთოდი'},'Kartdan karta':{en:'Card transfer',ru:'Перевод на карту',tr:'Karta havale',ka:'ბარათზე გადარიცხვა'},'Digər/manual':{en:'Other/manual',ru:'Другое/вручную',tr:'Diğer/manuel',ka:'სხვა/ხელით'},'Ödəniş qeydi':{en:'Payment note',ru:'Комментарий к оплате',tr:'Ödeme notu',ka:'გადახდის შენიშვნა'},'Hekayə sorğusu göndər':{en:'Submit story request',ru:'Отправить заявку на историю',tr:'Hikaye talebi gönder',ka:'ისტორიის მოთხოვნის გაგზავნა'},
    'Yüklənir...':{en:'Loading...',ru:'Загрузка...',tr:'Yükleniyor...',ka:'იტვირთება...'},'Elan yüklənir...':{en:'Loading ad...',ru:'Объявление загружается...',tr:'İlan yükleniyor...',ka:'განცხადება იტვირთება...'},
    'Mesaj yoxdur.':{en:'No messages.',ru:'Сообщений нет.',tr:'Mesaj yok.',ka:'შეტყობინებები არ არის.'},'İstifadəçi':{en:'User',ru:'Пользователь',tr:'Kullanıcı',ka:'მომხმარებელი'},
    'Satıldı':{en:'Sold',ru:'Продано',tr:'Satıldı',ka:'გაყიდულია'},'Sil':{en:'Delete',ru:'Удалить',tr:'Sil',ka:'წაშლა'},'baxış':{en:'views',ru:'просмотров',tr:'görüntüleme',ka:'ნახვა'},
    'Tətbiqi yüklə':{en:'Install app',ru:'Установить приложение',tr:'Uygulamayı yükle',ka:'აპის დაყენება'},'VelozaGo-nu telefona tətbiq kimi əlavə edin.':{en:'Add VelozaGo to your phone as an app.',ru:'Добавьте VelozaGo на телефон как приложение.',tr:'VelozaGo uygulamasını telefonunuza ekleyin.',ka:'დაამატეთ VelozaGo ტელეფონში აპის სახით.'},
    'Premium avtomobil bazarı':{en:'Premium car marketplace',ru:'Премиум авторынок',tr:'Premium otomobil pazarı',ka:'პრემიუმ ავტომობილების ბაზარი'},
    'Avtomobil bazarının ağıllı tərəfi.':{en:'The smarter side of the car market.',ru:'Умная сторона авторынка.',tr:'Otomobil pazarının akıllı tarafı.',ka:'ავტობაზრის ჭკვიანი მხარე.'},
    'Al, sat, müqayisə et, qiyməti analiz et və satıcı ilə birbaşa əlaqə saxla.':{en:'Buy, sell, compare, analyze prices and contact the seller directly.',ru:'Покупайте, продавайте, сравнивайте, анализируйте цены и связывайтесь с продавцом напрямую.',tr:'Al, sat, karşılaştır, fiyatı analiz et ve satıcıyla doğrudan iletişime geç.',ka:'იყიდეთ, გაყიდეთ, შეადარეთ, გააანალიზეთ ფასი და პირდაპირ დაუკავშირდით გამყიდველს.'}
  };


  Object.assign(FULL_TEXT, {
    'Sevimlilərdən çıxarıldı':{en:'Removed from favorites.',ru:'Удалено из избранного.',tr:'Favorilerden çıkarıldı.',ka:'რჩეულებიდან წაიშალა.'},
    'Sevimlilərə əlavə edildi':{en:'Added to favorites.',ru:'Добавлено в избранное.',tr:'Favorilere eklendi.',ka:'რჩეულებში დაემატა.'},
    'Maksimum 4 avtomobil müqayisə oluna bilər.':{en:'You can compare up to 4 vehicles.',ru:'Можно сравнить максимум 4 автомобиля.',tr:'En fazla 4 araç karşılaştırılabilir.',ka:'შესაძლებელია მაქსიმუმ 4 ავტომობილის შედარება.'},
    'Müqayisəyə əlavə edildi':{en:'Added to comparison.',ru:'Добавлено к сравнению.',tr:'Karşılaştırmaya eklendi.',ka:'შედარებაში დაემატა.'},
    'Müqayisədən çıxarıldı':{en:'Removed from comparison.',ru:'Удалено из сравнения.',tr:'Karşılaştırmadan çıkarıldı.',ka:'შედარებიდან წაიშალა.'},
    'Bu brauzerdə səsli axtarış dəstəklənmir':{en:'Voice search is not supported in this browser.',ru:'Голосовой поиск не поддерживается в этом браузере.',tr:'Bu tarayıcı sesli aramayı desteklemiyor.',ka:'ამ ბრაუზერში ხმოვანი ძებნა არ არის მხარდაჭერილი.'},
    'Səs tanınmadı. Yenidən cəhd edin.':{en:'Voice was not recognized. Try again.',ru:'Речь не распознана. Попробуйте снова.',tr:'Ses algılanamadı. Tekrar deneyin.',ka:'ხმა ვერ ამოიცნო. სცადეთ თავიდან.'},
    'Elan tapılmadı.':{en:'Ad not found.',ru:'Объявление не найдено.',tr:'İlan bulunamadı.',ka:'განცხადება ვერ მოიძებნა.'},
    'Satıcı':{en:'Seller',ru:'Продавец',tr:'Satıcı',ka:'გამყიდველი'},
    'Şəxsi satıcı':{en:'Private seller',ru:'Частный продавец',tr:'Bireysel satıcı',ka:'კერძო გამყიდველი'},
    'Açıqlama əlavə edilməyib.':{en:'No description added.',ru:'Описание не добавлено.',tr:'Açıklama eklenmemiş.',ka:'აღწერა არ არის დამატებული.'},
    'Mesaj yaz':{en:'Message',ru:'Написать',tr:'Mesaj yaz',ka:'მიწერა'},
    'Təhlükəsiz alış':{en:'Safe purchase',ru:'Безопасная покупка',tr:'Güvenli alışveriş',ka:'უსაფრთხო შეძენა'},
    'Link kopyalandı.':{en:'Link copied.',ru:'Ссылка скопирована.',tr:'Bağlantı kopyalandı.',ka:'ბმული დაკოპირდა.'},
    'Şəkillər yüklənir...':{en:'Uploading photos...',ru:'Загрузка фотографий...',tr:'Fotoğraflar yükleniyor...',ka:'ფოტოები იტვირთება...'},
    'Minimum 3 avtomobil şəkli əlavə edin.':{en:'Add at least 3 vehicle photos.',ru:'Добавьте минимум 3 фотографии автомобиля.',tr:'En az 3 araç fotoğrafı ekleyin.',ka:'დაამატეთ ავტომობილის მინიმუმ 3 ფოტო.'},
    'Vacib sahələri doldurun.':{en:'Fill in the required fields.',ru:'Заполните обязательные поля.',tr:'Zorunlu alanları doldurun.',ka:'შეავსეთ სავალდებულო ველები.'},
    'Bu ölkə/valyuta bazarda aktiv deyil.':{en:'This country/currency is not available in the marketplace.',ru:'Эта страна/валюта недоступна на площадке.',tr:'Bu ülke/para birimi pazarda kullanılamıyor.',ka:'ეს ქვეყანა/ვალუტა ბაზარზე ხელმისაწვდომი არ არის.'},
    'Elan moderasiyaya göndərildi.':{en:'Ad sent for review.',ru:'Объявление отправлено на модерацию.',tr:'İlan moderasyona gönderildi.',ka:'განცხადება გაიგზავნა მოდერაციაზე.'},
    'Elan yaradıldı və admin yoxlamasına göndərildi.':{en:'Ad created and sent for admin review.',ru:'Объявление создано и отправлено администратору на проверку.',tr:'İlan oluşturuldu ve yönetici incelemesine gönderildi.',ka:'განცხადება შეიქმნა და ადმინისტრატორის შემოწმებაზე გაიგზავნა.'},
    'Şəkil və ya video seçin.':{en:'Select a photo or video.',ru:'Выберите фото или видео.',tr:'Fotoğraf veya video seçin.',ka:'აირჩიეთ ფოტო ან ვიდეო.'},
    'Video maksimum 30 MB ola bilər.':{en:'Video can be up to 30 MB.',ru:'Размер видео — не более 30 МБ.',tr:'Video en fazla 30 MB olabilir.',ka:'ვიდეო მაქსიმუმ 30 მბ შეიძლება იყოს.'},
    'Hekayə yaradıldı. Ödəniş sorğusu admin təsdiqini gözləyir.':{en:'Story created. The payment request is awaiting admin approval.',ru:'История создана. Заявка на оплату ожидает подтверждения администратора.',tr:'Hikaye oluşturuldu. Ödeme talebi yönetici onayını bekliyor.',ka:'ისტორია შეიქმნა. გადახდის მოთხოვნა ადმინისტრატორის დადასტურებას ელოდება.'},
    'Admin ödənişi təsdiqlədikdən sonra hekayə 24 saatlıq aktiv olacaq.':{en:'The story will be active for 24 hours after admin approves the payment.',ru:'История будет активна 24 часа после подтверждения оплаты администратором.',tr:'Yönetici ödemeyi onayladıktan sonra hikaye 24 saat aktif olacaktır.',ka:'ადმინისტრატორის მიერ გადახდის დადასტურების შემდეგ ისტორია 24 საათით გააქტიურდება.'},
    'Profil yeniləndi.':{en:'Profile updated.',ru:'Профиль обновлён.',tr:'Profil güncellendi.',ka:'პროფილი განახლდა.'},
    'Profil şəkli yeniləndi.':{en:'Profile photo updated.',ru:'Фото профиля обновлено.',tr:'Profil fotoğrafı güncellendi.',ka:'პროფილის ფოტო განახლდა.'},
    'Hələ elan yerləşdirməmisiniz.':{en:'You have not posted any ads yet.',ru:'У вас пока нет объявлений.',tr:'Henüz ilan vermediniz.',ka:'ჯერ განცხადება არ დაგიმატებიათ.'},
    'Giriş edilir...':{en:'Signing in...',ru:'Выполняется вход...',tr:'Giriş yapılıyor...',ka:'მიმდინარეობს შესვლა...'},
    'Şifrələr eyni deyil.':{en:'Passwords do not match.',ru:'Пароли не совпадают.',tr:'Şifreler eşleşmiyor.',ka:'პაროლები არ ემთხვევა.'},
    'Qeydiyyat tamamlandı.':{en:'Registration completed.',ru:'Регистрация завершена.',tr:'Kayıt tamamlandı.',ka:'რეგისტრაცია დასრულდა.'},
    'Email ünvanınıza təsdiq linki göndərildi.':{en:'A confirmation link was sent to your email.',ru:'Ссылка для подтверждения отправлена на ваш email.',tr:'E-posta adresinize doğrulama bağlantısı gönderildi.',ka:'დადასტურების ბმული გაიგზავნა თქვენს ელფოსტაზე.'},
    'Bəli':{en:'Yes',ru:'Да',tr:'Evet',ka:'დიახ'},'Xeyr':{en:'No',ru:'Нет',tr:'Hayır',ka:'არა'},
    'Gözlənilməz xəta baş verdi.':{en:'An unexpected error occurred.',ru:'Произошла непредвиденная ошибка.',tr:'Beklenmeyen bir hata oluştu.',ka:'მოხდა მოულოდნელი შეცდომა.'},
    'Axtarış':{en:'Search',ru:'Поиск',tr:'Arama',ka:'ძებნა'},
    'Axtar':{en:'Search',ru:'Найти',tr:'Ara',ka:'ძებნა'},
    'Ətraflı filtr':{en:'Advanced filters',ru:'Расширенные фильтры',tr:'Gelişmiş filtreler',ka:'გაფართოებული ფილტრები'},
    'Filtri aç':{en:'Open filters',ru:'Открыть фильтры',tr:'Filtreleri aç',ka:'ფილტრების გახსნა'},
    'Filtri bağla':{en:'Close filters',ru:'Закрыть фильтры',tr:'Filtreleri kapat',ka:'ფილტრების დახურვა'}
  });


  Object.assign(FULL_TEXT, {
    'Avtomobilləri müqayisə et':{en:'Compare vehicles',ru:'Сравнить автомобили',tr:'Araçları karşılaştır',ka:'ავტომობილების შედარება'},
    'Maksimum 4 elanı yan-yana müqayisə edin.':{en:'Compare up to 4 ads side by side.',ru:'Сравнивайте до 4 объявлений рядом.',tr:'En fazla 4 ilanı yan yana karşılaştırın.',ka:'შეადარეთ მაქსიმუმ 4 განცხადება გვერდიგვერდ.'},
    'Elan seç':{en:'Choose ad',ru:'Выберите объявление',tr:'İlan seç',ka:'აირჩიეთ განცხადება'},
    'Müqayisə üçün elan kartlarında “Müqayisə” düyməsinə toxunun.':{en:'Tap “Compare” on listing cards to add vehicles.',ru:'Нажмите «Сравнить» на карточках объявлений.',tr:'Araç eklemek için ilan kartındaki “Karşılaştır” düğmesine dokunun.',ka:'ავტომობილის დასამატებლად განცხადების ბარათზე დააჭირეთ „შედარებას“.'},
    'Mesaj yoxdur.':{en:'No messages.',ru:'Сообщений нет.',tr:'Mesaj yok.',ka:'შეტყობინებები არ არის.'},
    'Mesaj yazın...':{en:'Write a message...',ru:'Напишите сообщение...',tr:'Mesaj yazın...',ka:'დაწერეთ შეტყობინება...'},
    'Söhbət':{en:'Conversation',ru:'Диалог',tr:'Sohbet',ka:'საუბარი'},
    'VelozaGo mesajlaşma':{en:'VelozaGo messaging',ru:'Чат VelozaGo',tr:'VelozaGo mesajlaşma',ka:'VelozaGo მიმოწერა'},
    'Şəhər':{en:'City',ru:'Город',tr:'Şehir',ka:'ქალაქი'},'Ünvan':{en:'Address',ru:'Адрес',tr:'Adres',ka:'მისამართი'},
    'Haqqında':{en:'About',ru:'О себе',tr:'Hakkında',ka:'შესახებ'},'Etibar':{en:'Trust',ru:'Доверие',tr:'Güven',ka:'ნდობა'},
    'Profil məlumatları':{en:'Profile information',ru:'Данные профиля',tr:'Profil bilgileri',ka:'პროფილის ინფორმაცია'},
    'Mənim elanlarım':{en:'My listings',ru:'Мои объявления',tr:'İlanlarım',ka:'ჩემი განცხადებები'},
    'Yeni elan':{en:'New ad',ru:'Новое объявление',tr:'Yeni ilan',ka:'ახალი განცხადება'},
    'Ödəniş sorğuları':{en:'Payment requests',ru:'Запросы на оплату',tr:'Ödeme talepleri',ka:'გადახდის მოთხოვნები'},
    'Bildirişlər':{en:'Notifications',ru:'Уведомления',tr:'Bildirimler',ka:'შეტყობინებები'},
    'Ödəniş sorğusu yoxdur.':{en:'No payment requests.',ru:'Нет запросов на оплату.',tr:'Ödeme talebi yok.',ka:'გადახდის მოთხოვნა არ არის.'},
    'Yeni bildiriş yoxdur.':{en:'No new notifications.',ru:'Новых уведомлений нет.',tr:'Yeni bildirim yok.',ka:'ახალი შეტყობინება არ არის.'},
    'Telefon':{en:'Phone',ru:'Телефон',tr:'Telefon',ka:'ტელეფონი'},'Soyad':{en:'Surname',ru:'Фамилия',tr:'Soyad',ka:'გვარი'},'Ad':{en:'Name',ru:'Имя',tr:'Ad',ka:'სახელი'},
    'Avtomobil elanı yerləşdir':{en:'Post a vehicle ad',ru:'Подать объявление об автомобиле',tr:'Araç ilanı ver',ka:'ავტომობილის განცხადების დამატება'},
    'Məlumatları dəqiq doldurun. Yeni elan əvvəlcə moderasiyaya göndərilir.':{en:'Fill in the details accurately. New ads are reviewed before publication.',ru:'Заполните данные точно. Новое объявление сначала отправляется на модерацию.',tr:'Bilgileri doğru doldurun. Yeni ilan önce moderasyona gönderilir.',ka:'შეავსეთ ინფორმაცია ზუსტად. ახალი განცხადება ჯერ მოდერაციაზე იგზავნება.'},
    'Əsas məlumatlar':{en:'Main information',ru:'Основная информация',tr:'Temel bilgiler',ka:'ძირითადი ინფორმაცია'},
    'Texniki məlumatlar':{en:'Technical information',ru:'Технические данные',tr:'Teknik bilgiler',ka:'ტექნიკური ინფორმაცია'},
    'Təchizat':{en:'Equipment',ru:'Оснащение',tr:'Donanım',ka:'აღჭურვილობა'},'Şəkillər':{en:'Photos',ru:'Фотографии',tr:'Fotoğraflar',ka:'ფოტოები'},
    'Satıcı və açıqlama':{en:'Seller and description',ru:'Продавец и описание',tr:'Satıcı ve açıklama',ka:'გამყიდველი და აღწერა'},
    'Açıqlama':{en:'Description',ru:'Описание',tr:'Açıklama',ka:'აღწერა'},'Moderasiyaya göndər':{en:'Send for review',ru:'Отправить на модерацию',tr:'Moderasyona gönder',ka:'მოდერაციაზე გაგზავნა'},
    'Ban növü':{en:'Body type',ru:'Тип кузова',tr:'Kasa tipi',ka:'ძარის ტიპი'},'Rəng':{en:'Color',ru:'Цвет',tr:'Renk',ka:'ფერი'},
    'Yanacaq':{en:'Fuel',ru:'Топливо',tr:'Yakıt',ka:'საწვავი'},'Sürətlər qutusu':{en:'Transmission',ru:'Коробка передач',tr:'Şanzıman',ka:'გადაცემათა კოლოფი'},
    'Ötürücü':{en:'Drivetrain',ru:'Привод',tr:'Çekiş',ka:'ამძრავი'},'Mühərrik, L':{en:'Engine, L',ru:'Двигатель, л',tr:'Motor, L',ka:'ძრავა, ლ'},
    'Güc, a.g.':{en:'Power, hp',ru:'Мощность, л.с.',tr:'Güç, hp',ka:'სიმძლავრე, ცხ.ძ.'},'Yürüş, km *':{en:'Mileage, km *',ru:'Пробег, км *',tr:'Kilometre, km *',ka:'გარბენი, კმ *'},
    'Oturacaq sayı':{en:'Seats',ru:'Количество мест',tr:'Koltuk sayısı',ka:'ადგილების რაოდენობა'},'Sahib sayı':{en:'Owners',ru:'Количество владельцев',tr:'Sahip sayısı',ka:'მფლობელების რაოდენობა'},
    'Yeni avtomobil':{en:'New vehicle',ru:'Новый автомобиль',tr:'Yeni araç',ka:'ახალი ავტომობილი'},'Kredit mümkündür':{en:'Credit available',ru:'Возможен кредит',tr:'Kredi mümkün',ka:'კრედიტი შესაძლებელია'},
    'Barter mümkündür':{en:'Trade-in available',ru:'Возможен обмен',tr:'Takas mümkün',ka:'გაცვლა შესაძლებელია'},'Vuruğu var':{en:'Has accident damage',ru:'Есть повреждения',tr:'Hasar kaydı var',ka:'აქვს დაზიანება'},
    'Rənglənib':{en:'Repainted',ru:'Красился',tr:'Boyalı',ka:'შეღებილია'},'Nəsil':{en:'Generation',ru:'Поколение',tr:'Nesil',ka:'თაობა'},'Komplektasiya':{en:'Trim',ru:'Комплектация',tr:'Donanım paketi',ka:'კომპლექტაცია'},
    'Bazar mənşəyi':{en:'Market origin',ru:'Рынок происхождения',tr:'Pazar menşei',ka:'ბაზრის წარმოშობა'},
    'Qiymət min':{en:'Min price',ru:'Цена от',tr:'Min fiyat',ka:'მინ. ფასი'},'Qiymət max':{en:'Max price',ru:'Цена до',tr:'Maks fiyat',ka:'მაქს. ფასი'},
    'İl min':{en:'Min year',ru:'Год от',tr:'Min yıl',ka:'მინ. წელი'},'İl max':{en:'Max year',ru:'Год до',tr:'Maks yıl',ka:'მაქს. წელი'},
    'Yürüş max':{en:'Max mileage',ru:'Пробег до',tr:'Maks kilometre',ka:'მაქს. გარბენი'},'Sırala':{en:'Sort',ru:'Сортировка',tr:'Sırala',ka:'დალაგება'},
    'Ən yeni':{en:'Newest',ru:'Сначала новые',tr:'En yeni',ka:'უახლესი'},'Qiymət ↑':{en:'Price ↑',ru:'Цена ↑',tr:'Fiyat ↑',ka:'ფასი ↑'},'Qiymət ↓':{en:'Price ↓',ru:'Цена ↓',tr:'Fiyat ↓',ka:'ფასი ↓'},'İl ↓':{en:'Year ↓',ru:'Год ↓',tr:'Yıl ↓',ka:'წელი ↓'},'Sıfırla':{en:'Reset',ru:'Сбросить',tr:'Sıfırla',ka:'გასუფთავება'},
    'Hekayə yerləşdir':{en:'Post story',ru:'Добавить историю',tr:'Hikaye ekle',ka:'ისტორიის დამატება'},'Avto Hekayələr':{en:'Auto Stories',ru:'Авто Истории',tr:'Oto Hikayeler',ka:'ავტო ისტორიები'},
    '24 saatlıq premium vitrin':{en:'24-hour premium showcase',ru:'Премиум-витрина на 24 часа',tr:'24 saatlik premium vitrin',ka:'24 საათიანი პრემიუმ ვიტრინა'},
    'Model':{en:'Model',ru:'Модель',tr:'Model',ka:'მოდელი'},'Marka':{en:'Make',ru:'Марка',tr:'Marka',ka:'ბრენდი'},
    'Məs: 25 minə qədər ailə üçün avtomat SUV...':{en:'E.g. automatic family SUV under 25k...',ru:'Напр.: семейный SUV автомат до 25 тыс....',tr:'Örn: 25 bin altı aile için otomatik SUV...',ka:'მაგ.: ოჯახისთვის ავტომატური SUV 25 ათასამდე...'},
    'Rayon, county, district...':{en:'District, county, area...',ru:'Район, округ, область...',tr:'İlçe, bölge...',ka:'რაიონი, ოლქი...'},
    'Rəsmi diler / ABŞ / Koreya...':{en:'Official dealer / USA / Korea...',ru:'Официальный дилер / США / Корея...',tr:'Yetkili bayi / ABD / Kore...',ka:'ოფიციალური დილერი / აშშ / კორეა...'},
    'Müqayisə üçün elan kartlarında “Müqayisə” düyməsinə toxunun.':{en:'Tap “Compare” on listing cards to add cars here.',ru:'Нажмите «Сравнить» на карточке объявления, чтобы добавить авто.',tr:'Araç eklemek için ilan kartındaki “Karşılaştır” düğmesine dokunun.',ka:'ავტომობილის დასამატებლად განცხადების ბარათზე დააჭირეთ „შედარებას“.'},
    'Mesaj yoxdur.':{en:'No messages yet.',ru:'Сообщений пока нет.',tr:'Henüz mesaj yok.',ka:'შეტყობინებები ჯერ არ არის.'},
    'Mesaj yazın...':{en:'Write a message...',ru:'Напишите сообщение...',tr:'Mesaj yazın...',ka:'დაწერეთ შეტყობინება...'},
    'Hələ elan yerləşdirməmisiniz.':{en:'You have not posted any listings yet.',ru:'Вы ещё не разместили объявлений.',tr:'Henüz ilan vermediniz.',ka:'თქვენ ჯერ განცხადება არ დაგიმატებიათ.'},
    'Ödəniş sorğusu yoxdur.':{en:'No payment requests.',ru:'Запросов на оплату нет.',tr:'Ödeme talebi yok.',ka:'გადახდის მოთხოვნები არ არის.'},
    'Yeni bildiriş yoxdur.':{en:'No new notifications.',ru:'Новых уведомлений нет.',tr:'Yeni bildirim yok.',ka:'ახალი შეტყობინებები არ არის.'},
    'Şəhər':{en:'City',ru:'Город',tr:'Şehir',ka:'ქალაქი'},
    'Şəxsi satıcı':{en:'Private seller',ru:'Частный продавец',tr:'Bireysel satıcı',ka:'კერძო გამყიდველი'},
    'Diler':{en:'Dealer',ru:'Дилер',tr:'Bayi',ka:'დილერი'},
    'Etibar':{en:'Trust',ru:'Доверие',tr:'Güven',ka:'ნდობა'},
    'Mesaj yaz':{en:'Message',ru:'Написать',tr:'Mesaj yaz',ka:'მიწერა'},
    'Təhlükəsiz alış':{en:'Safe purchase',ru:'Безопасная покупка',tr:'Güvenli alışveriş',ka:'უსაფრთხო ყიდვა'},
    'Ödəniş etməzdən əvvəl avtomobili və sənədləri yerində yoxlayın. Şübhəli elanları bizə bildirin.':{en:'Inspect the vehicle and documents in person before paying. Report suspicious listings to us.',ru:'Перед оплатой лично проверьте автомобиль и документы. Сообщайте нам о подозрительных объявлениях.',tr:'Ödeme yapmadan önce aracı ve belgeleri yerinde kontrol edin. Şüpheli ilanları bize bildirin.',ka:'გადახდამდე ადგილზე შეამოწმეთ ავტომობილი და დოკუმენტები. საეჭვო განცხადებები შეგვატყობინეთ.'},
    'Elana bax':{en:'View listing',ru:'Открыть объявление',tr:'İlanı gör',ka:'განცხადების ნახვა'},
    'Median':{en:'Median',ru:'Медиана',tr:'Medyan',ka:'მედიანა'},
    'İl':{en:'Year',ru:'Год',tr:'Yıl',ka:'წელი'},
    'Ban':{en:'Body',ru:'Кузов',tr:'Kasa',ka:'ძარა'},
    'Mühərrik':{en:'Engine',ru:'Двигатель',tr:'Motor',ka:'ძრავი'},
    'Güc':{en:'Power',ru:'Мощность',tr:'Güç',ka:'სიმძლავრე'},
    'Yürüş':{en:'Mileage',ru:'Пробег',tr:'Kilometre',ka:'გარბენი'},
    'Bazar':{en:'Market',ru:'Рынок',tr:'Pazar',ka:'ბაზარი'},
    'Vəziyyət':{en:'Condition',ru:'Состояние',tr:'Durum',ka:'მდგომარეობა'},
    'Bu brauzerdə səsli axtarış dəstəklənmir':{en:'Voice search is not supported in this browser.',ru:'Этот браузер не поддерживает голосовой поиск.',tr:'Bu tarayıcı sesli aramayı desteklemiyor.',ka:'ამ ბრაუზერში ხმოვანი ძიება არ არის მხარდაჭერილი.'},
    'Səs tanınmadı. Yenidən cəhd edin.':{en:'Voice was not recognized. Please try again.',ru:'Речь не распознана. Попробуйте ещё раз.',tr:'Ses algılanamadı. Tekrar deneyin.',ka:'ხმა ვერ ამოიცნო. სცადეთ კიდევ ერთხელ.'},
    'iPhone/iPad: Safari → Paylaş → Add to Home Screen.':{en:'iPhone/iPad: Safari → Share → Add to Home Screen.',ru:'iPhone/iPad: Safari → Поделиться → На экран «Домой».',tr:'iPhone/iPad: Safari → Paylaş → Ana Ekrana Ekle.',ka:'iPhone/iPad: Safari → გაზიარება → მთავარ ეკრანზე დამატება.'},
    'Gözlənilməz xəta baş verdi.':{en:'An unexpected error occurred.',ru:'Произошла непредвиденная ошибка.',tr:'Beklenmeyen bir hata oluştu.',ka:'მოულოდნელი შეცდომა მოხდა.'},
    'Ödəniş sorğusu göndərildi.':{en:'Payment request sent.',ru:'Запрос на оплату отправлен.',tr:'Ödeme talebi gönderildi.',ka:'გადახდის მოთხოვნა გაიგზავნა.'},
    'Şikayət admin yoxlamasına göndərildi.':{en:'Report sent for admin review.',ru:'Жалоба отправлена на проверку администратору.',tr:'Şikayet yönetici incelemesine gönderildi.',ka:'საჩივარი ადმინისტრატორის შემოწმებაზე გაიგზავნა.'},
    'Elanı “Satılıb” statusuna keçirək?':{en:'Mark this listing as sold?',ru:'Отметить объявление как проданное?',tr:'Bu ilan satıldı olarak işaretlensin mi?',ka:'მოვნიშნოთ განცხადება გაყიდულად?'},
    'Bu elanı silmək istəyirsiniz?':{en:'Do you want to delete this listing?',ru:'Удалить это объявление?',tr:'Bu ilanı silmek istiyor musunuz?',ka:'გსურთ ამ განცხადების წაშლა?'},
    'Şifrə yeniləmə linki emailə göndərildi.':{en:'Password reset link was sent by email.',ru:'Ссылка для сброса пароля отправлена на email.',tr:'Şifre yenileme bağlantısı e-postaya gönderildi.',ka:'პაროლის აღდგენის ბმული ელფოსტაზე გაიგზავნა.'},
    'Şifrə yeniləndi. Giriş edə bilərsiniz.':{en:'Password updated. You can sign in now.',ru:'Пароль обновлён. Теперь можно войти.',tr:'Şifre güncellendi. Şimdi giriş yapabilirsiniz.',ka:'პაროლი განახლდა. ახლა შეგიძლიათ შესვლა.'},
    'Balans və ödənişlər':{en:'Balance & payments',ru:'Баланс и платежи',tr:'Bakiye ve ödemeler',ka:'ბალანსი და გადახდები'},
    'Xidmətlər, balans artırmaları və ödəniş tarixçəsi.':{en:'Services, top-ups and payment history.',ru:'Услуги, пополнения и история платежей.',tr:'Hizmetler, bakiye yüklemeleri ve ödeme geçmişi.',ka:'სერვისები, ბალანსის შევსება და გადახდების ისტორია.'},
    'Balans':{en:'Balance',ru:'Баланс',tr:'Bakiye',ka:'ბალანსი'},'Balansı artır':{en:'Top up',ru:'Пополнить',tr:'Bakiye yükle',ka:'ბალანსის შევსება'},
    'Ödənişlər':{en:'Payments',ru:'Платежи',tr:'Ödemeler',ka:'გადახდები'},'Balans əməliyyatları':{en:'Balance activity',ru:'Операции по балансу',tr:'Bakiye hareketleri',ka:'ბალანსის ოპერაციები'},
    'Balans əməliyyatı yoxdur.':{en:'No balance activity.',ru:'Операций по балансу нет.',tr:'Bakiye hareketi yok.',ka:'ბალანსის ოპერაციები არ არის.'},
    'Balans əməliyyatı':{en:'Balance transaction',ru:'Операция по балансу',tr:'Bakiye işlemi',ka:'ბალანსის ოპერაცია'},
    'Balansı artır':{en:'Top up balance',ru:'Пополнить баланс',tr:'Bakiye yükle',ka:'ბალანსის შევსება'},
    'Balansa əlavə etmək istədiyiniz məbləği yazın':{en:'Enter the amount you want to add',ru:'Введите сумму пополнения',tr:'Eklemek istediğiniz tutarı girin',ka:'შეიყვანეთ დასამატებელი თანხა'},
    'Sorğu yarat':{en:'Create request',ru:'Создать заявку',tr:'Talep oluştur',ka:'მოთხოვნის შექმნა'},
    'Balans artırma sorğusu yaradıldı.':{en:'Top-up request created.',ru:'Заявка на пополнение создана.',tr:'Bakiye yükleme talebi oluşturuldu.',ka:'ბალანსის შევსების მოთხოვნა შეიქმნა.'},
    'Bu istifadəçini blokdan çıxarmadan mesaj yaza bilməzsiniz.':{en:'Unblock this user before sending a message.',ru:'Сначала разблокируйте пользователя, чтобы отправить сообщение.',tr:'Mesaj göndermek için önce bu kullanıcının engelini kaldırın.',ka:'შეტყობინების გასაგზავნად ჯერ მომხმარებელი განბლოკეთ.'},
    'Bu istifadəçi sizi bloklayıb. Mesaj göndərmək mümkün deyil.':{en:'This user has blocked you. Messaging is unavailable.',ru:'Этот пользователь заблокировал вас. Отправка сообщений недоступна.',tr:'Bu kullanıcı sizi engelledi. Mesaj gönderilemez.',ka:'ამ მომხმარებელმა დაგბლოკათ. შეტყობინების გაგზავნა შეუძლებელია.'},
    'Kəşfet':{en:'Explore',ru:'Обзор',tr:'Keşfet',ka:'აღმოაჩინე'},'Sizin üçün seçilən elanlar və profillər.':{en:'Listings and profiles selected for you.',ru:'Подобранные для вас объявления и профили.',tr:'Sizin için seçilen ilanlar ve profiller.',ka:'თქვენთვის შერჩეული განცხადებები და პროფილები.'},
    'Marka, model, insan adı...':{en:'Make, model, person name...',ru:'Марка, модель, имя пользователя...',tr:'Marka, model, kişi adı...',ka:'ბრენდი, მოდელი, მომხმარებლის სახელი...'}
  });


  Object.assign(FULL_TEXT, {
    'Baxış':{en:'views',ru:'просм.',tr:'görüntüleme',ka:'ნახვა'},
    'Satıldı':{en:'Sold',ru:'Продано',tr:'Satıldı',ka:'გაყიდულია'},
    'Sil':{en:'Delete',ru:'Удалить',tr:'Sil',ka:'წაშლა'},
    '0 elan':{en:'0 ads',ru:'0 объявл.',tr:'0 ilan',ka:'0 განცხადება'},
    'Pulsuz ağıllı axtarış':{en:'Free smart search',ru:'Бесплатный умный поиск',tr:'Ücretsiz akıllı arama',ka:'უფასო ჭკვიანი ძებნა'},
    'Markalar':{en:'Makes',ru:'Марки',tr:'Markalar',ka:'ბრენდები'},
    'Bir toxunuşla filtr':{en:'One-tap filter',ru:'Фильтр в одно касание',tr:'Tek dokunuşla filtre',ka:'ფილტრი ერთი შეხებით'},
    'Məkan':{en:'Location',ru:'Местоположение',tr:'Konum',ka:'მდებარეობა'},
    'Qiymət və il':{en:'Price & year',ru:'Цена и год',tr:'Fiyat ve yıl',ka:'ფასი და წელი'},
    'Texniki göstəricilər':{en:'Technical specifications',ru:'Технические характеристики',tr:'Teknik özellikler',ka:'ტექნიკური მახასიათებლები'},
    'Əlavə şərtlər':{en:'Additional conditions',ru:'Дополнительные условия',tr:'Ek koşullar',ka:'დამატებითი პირობები'},
    'Avtomobilin təchizatı':{en:'Vehicle equipment',ru:'Оснащение автомобиля',tr:'Araç donanımı',ka:'ავტომობილის აღჭურვილობა'},
    'Sırala':{en:'Sort',ru:'Сортировка',tr:'Sırala',ka:'დალაგება'},
    'Ölkə':{en:'Country',ru:'Страна',tr:'Ülke',ka:'ქვეყანა'},
    'Region / Ştat':{en:'Region / State',ru:'Регион / Штат',tr:'Bölge / Eyalet',ka:'რეგიონი / შტატი'},
    'Rayon / Bölgə':{en:'District / Area',ru:'Район / Область',tr:'İlçe / Bölge',ka:'რაიონი / რეგიონი'},
    'Qiymət min':{en:'Min price',ru:'Цена от',tr:'Min fiyat',ka:'მინ. ფასი'},
    'Qiymət max':{en:'Max price',ru:'Цена до',tr:'Maks fiyat',ka:'მაქს. ფასი'},
    'Valyuta':{en:'Currency',ru:'Валюта',tr:'Para birimi',ka:'ვალუტა'},
    'İl min':{en:'Min year',ru:'Год от',tr:'Min yıl',ka:'მინ. წელი'},
    'İl max':{en:'Max year',ru:'Год до',tr:'Maks yıl',ka:'მაქს. წელი'},
    'Kredit':{en:'Credit',ru:'Кредит',tr:'Kredi',ka:'კრედიტი'},
    'Barter':{en:'Trade-in',ru:'Обмен',tr:'Takas',ka:'ბარტერი'},
    'Vuruğu var':{en:'Damaged',ru:'Есть повреждения',tr:'Hasarlı',ka:'დაზიანებულია'},
    'Rənglənib':{en:'Repainted',ru:'Красился',tr:'Boyalı',ka:'შეღებილია'}
  });

  Object.assign(FULL_TEXT, {
    'Məs: Camry':{en:'e.g. Camry',ru:'Напр.: Camry',tr:'Örn: Camry',ka:'მაგ: Camry'},
    'Məs: XSE':{en:'e.g. XSE',ru:'Напр.: XSE',tr:'Örn: XSE',ka:'მაგ: XSE'},
    'Məs: XV70':{en:'e.g. XV70',ru:'Напр.: XV70',tr:'Örn: XV70',ka:'მაგ: XV70'},
    'Şəhər *':{en:'City *',ru:'Город *',tr:'Şehir *',ka:'ქალაქი *'},
    'Avtomobil haqqında qısa premium təqdimat':{en:'Short premium description of the vehicle',ru:'Краткое премиум-описание автомобиля',tr:'Araç için kısa premium tanıtım',ka:'ავტომობილის მოკლე პრემიუმ აღწერა'},
    'Əməliyyat/telefon qeydi':{en:'Payment/phone note',ru:'Примечание к оплате/телефону',tr:'Ödeme/telefon notu',ka:'გადახდის/ტელეფონის შენიშვნა'},
    'Təhlükəsiz ödəniş və balans dəstəyi':{en:'Secure payment and balance support',ru:'Безопасная оплата и поддержка баланса',tr:'Güvenli ödeme ve bakiye desteği',ka:'უსაფრთხო გადახდა და ბალანსის მხარდაჭერა'},
    'Ödəniş sorğusu':{en:'Payment request',ru:'Запрос на оплату',tr:'Ödeme talebi',ka:'გადახდის მოთხოვნა'},
    'Ödəniş üsulu ölkədən asılı olmayaraq universal göstərilir. Onlayn merchant inteqrasiyası aktiv edilənədək sorğular təhlükəsiz şəkildə yoxlanılır.':{en:'The payment method is shown universally. Requests are securely reviewed until online merchant processing is enabled.',ru:'Способ оплаты отображается универсально. До подключения онлайн-эквайринга заявки безопасно проверяются.',tr:'Ödeme yöntemi evrensel gösterilir. Online merchant entegrasyonu açılana kadar talepler güvenli biçimde kontrol edilir.',ka:'გადახდის მეთოდი უნივერსალურად ჩანს. ონლაინ merchant ინტეგრაციამდე მოთხოვნები უსაფრთხოდ მოწმდება.'},
    'ABŞ / Koreya / Rəsmi diler...':{en:'USA / Korea / Official dealer...',ru:'США / Корея / Официальный дилер...',tr:'ABD / Kore / Yetkili bayi...',ka:'აშშ / კორეა / ოფიციალური დილერი...'},
    'Məs: G30 / XV70':{en:'e.g. G30 / XV70',ru:'Напр.: G30 / XV70',tr:'Örn: G30 / XV70',ka:'მაგ: G30 / XV70'},
    'Məs: XSE / AMG':{en:'e.g. XSE / AMG',ru:'Напр.: XSE / AMG',tr:'Örn: XSE / AMG',ka:'მაგ: XSE / AMG'},
    'Səslə axtar':{en:'Voice search',ru:'Голосовой поиск',tr:'Sesli ara',ka:'ხმოვანი ძებნა'},
    'Təmizlə':{en:'Clear',ru:'Очистить',tr:'Temizle',ka:'გასუფთავება'}
  });

  let lang = ['az','en','ru','tr','ka'].includes(localStorage.getItem('avtovip-lang')) ? localStorage.getItem('avtovip-lang') : 'az';
  let catalogLang = null;
  let currentUser = null;
  let currentProfile = null;
  let deferredInstallPrompt = null;

  const t = key => I18N[lang]?.[key] || I18N.az[key] || key;
  const esc = (v='') => String(v).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const locale = () => intl?.locale?.(lang) || ({az:'az-AZ',ru:'ru-RU',tr:'tr-TR',ka:'ka-GE'})[lang] || 'en-US';
  const money = (v,c='AZN') => intl?.formatMoney?.(v,c,lang) || `${Number(v || 0).toLocaleString(locale(),{maximumFractionDigits:0})} ${c}`;
  const dateText = v => v ? new Intl.DateTimeFormat(locale(),{day:'2-digit',month:'short',year:'numeric'}).format(new Date(v)) : '-';
  const timeText = v => v ? new Intl.DateTimeFormat(locale(),{hour:'2-digit',minute:'2-digit'}).format(new Date(v)) : '';
  const digits = v => String(v || '').replace(/\D/g,'');
  const qsParam = k => params.get(k) || '';
  const compareIds = () => JSON.parse(localStorage.getItem('avtovip-compare') || '[]');
  const setCompareIds = ids => localStorage.setItem('avtovip-compare',JSON.stringify([...new Set(ids)].slice(0,4)));

  function runtimeText(message=''){
    const raw=String(message||'');
    const labels={'Yazışmanı sil':['Delete conversation','Удалить переписку','Sohbeti sil','საუბრის წაშლა'],'Ləğv et':['Cancel','Отмена','İptal','გაუქმება'],'Mesajı sil':['Delete message','Удалить сообщение','Mesajı sil','შეტყობინების წაშლა'],'Hər kəs üçün sil':['Delete for everyone','Удалить у всех','Herkesten sil','ყველასთვის წაშლა'],'Yalnız özümdən sil':['Delete for me','Удалить у меня','Benden sil','ჩემთვის წაშლა']};
    if(Object.hasOwn(labels,raw))return labels[raw][['en','ru','tr','ka'].indexOf(lang)]||raw;
    if(lang==='az') return raw;
    if(FULL_TEXT[raw]?.[lang]) return FULL_TEXT[raw][lang];
    const fileTooLarge=raw.match(/^(.+) 10 MB-dan böyükdür\.$/); if(fileTooLarge){const m={en:`${fileTooLarge[1]} is larger than 10 MB.`,ru:`${fileTooLarge[1]} больше 10 МБ.`,tr:`${fileTooLarge[1]} 10 MB'dan büyük.`,ka:`${fileTooLarge[1]} 10 მბ-ზე დიდია.`};return m[lang]||m.en}
    const known=[
      ['File signature mismatch',{en:'The file content does not match its format.',ru:'Содержимое файла не соответствует формату.',tr:'Dosya içeriği biçimiyle eşleşmiyor.',ka:'ფაილის შიგთავსი ფორმატს არ ემთხვევა.'}],
      ['Bu media formatı yükləmək üçün uyğun deyil.',{en:'This media format cannot be uploaded.',ru:'Этот формат медиа нельзя загрузить.',tr:'Bu medya biçimi yüklenemiyor.',ka:'ამ ფორმატის ატვირთვა შეუძლებელია.'}],
      ['Invalid login credentials',{en:'Incorrect email or password.',ru:'Неверный email или пароль.',tr:'E-posta veya şifre yanlış.',ka:'ელფოსტა ან პაროლი არასწორია.'}],
      ['Email not confirmed',{en:'Please confirm your email first.',ru:'Сначала подтвердите email.',tr:'Önce e-postanızı doğrulayın.',ka:'ჯერ დაადასტურეთ ელფოსტა.'}],
      ['User already registered',{en:'This email is already registered.',ru:'Этот email уже зарегистрирован.',tr:'Bu e-posta zaten kayıtlı.',ka:'ეს ელფოსტა უკვე რეგისტრირებულია.'}],
      ['Password should be at least 6 characters',{en:'Password is too short.',ru:'Пароль слишком короткий.',tr:'Şifre çok kısa.',ka:'პაროლი ძალიან მოკლეა.'}]
    ];
    const hit=known.find(([needle])=>raw.includes(needle)); if(hit)return hit[1][lang]||hit[1].en;
    return lang==='en'?raw:(FULL_TEXT[raw]?.en||raw);
  }
  function toast(message,type='info',title=''){
    let stack=$('#toastStack'); if(!stack){stack=document.createElement('div');stack.id='toastStack';stack.className='toast-stack';document.body.append(stack)}
    const titles={error:{az:'Xəta',en:'Error',ru:'Ошибка',tr:'Hata',ka:'შეცდომა'},success:{az:'Uğurlu',en:'Success',ru:'Готово',tr:'Başarılı',ka:'წარმატება'},info:{az:'Məlumat',en:'Info',ru:'Информация',tr:'Bilgi',ka:'ინფორმაცია'}};
    const el=document.createElement('div'); el.className=`toast ${type}`;
    el.innerHTML=`<i class="fa-solid ${type==='success'?'fa-circle-check':type==='error'?'fa-circle-xmark':'fa-circle-info'}"></i><div><strong>${esc(title?runtimeText(title):(titles[type]?.[lang]||titles.info[lang]))}</strong><span>${esc(runtimeText(message))}</span></div>`;
    stack.append(el); setTimeout(()=>el.remove(),3600);
  }
  function setStatus(el,msg,type=''){ if(typeof el==='string') el=$(el); if(!el)return; el.textContent=runtimeText(msg||''); el.className=`form-status ${type}`; }
  function uiDialog({title='',message='',input=false,inputValue='',confirmText='',cancelText='',danger=false}={}){
    return new Promise(resolve=>{
      document.querySelector('.av-dialog-backdrop')?.remove();document.documentElement.classList.add('modal-open');
      const back=document.createElement('div');back.className='av-dialog-backdrop';
      back.innerHTML=`<div class="av-dialog" role="dialog" aria-modal="true"><div class="av-dialog-head"><strong>${esc(runtimeText(title||'Təsdiq'))}</strong></div><div class="av-dialog-body"><p>${esc(runtimeText(message||''))}</p>${input?`<textarea class="av-dialog-input" rows="3">${esc(inputValue)}</textarea>`:''}</div><div class="av-dialog-actions"><button type="button" class="btn btn-outline" data-cancel>${esc(runtimeText(cancelText||'Ləğv et'))}</button><button type="button" class="btn ${danger?'btn-danger':''}" data-confirm>${esc(runtimeText(confirmText||'Təsdiq et'))}</button></div></div>`;
      document.body.append(back);const inp=back.querySelector('.av-dialog-input');
      const done=v=>{back.remove();document.documentElement.classList.remove('modal-open');resolve(v)};
      back.querySelector('[data-cancel]').onclick=()=>done(null);back.querySelector('[data-confirm]').onclick=()=>done(input?(inp?.value||''):true);back.onclick=e=>{if(e.target===back)done(null)};setTimeout(()=>inp?.focus(),20);
    });
  }
  function fillSelect(el,items,placeholder=t('all')){ if(!el)return; const sorted=[...items].sort((a,b)=>byLocale(staticText(a),staticText(b))); el.innerHTML=`<option value="">${esc(staticText(placeholder))}</option>`+sorted.map(x=>`<option value="${esc(x)}">${esc(staticText(x))}</option>`).join(''); }
  function relative(v){
    if(!v)return '';
    const s=Math.floor((Date.now()-new Date(v))/1000);
    const now={az:'indi',en:'just now',ru:'только что',tr:'az önce',ka:'ახლახან'}[lang]||'just now';
    const min={az:'dəq',en:'min',ru:'мин',tr:'dk',ka:'წთ'}[lang]||'min';
    const hour={az:'saat',en:'h',ru:'ч',tr:'sa',ka:'სთ'}[lang]||'h';
    if(s<60)return now;
    if(s<3600)return `${Math.floor(s/60)} ${min}`;
    if(s<86400)return `${Math.floor(s/3600)} ${hour}`;
    return dateText(v);
  }

  function renderCachedAccountButton(){
    const a=$('#accountBtn'); if(!a)return;
    try{
      const cached=JSON.parse(localStorage.getItem('avtovip-account-cache')||'null');
      if(!cached?.avatar)return;
      const name=String(cached.name||t('profile'));
      a.href=pathFor('profile.html');
      a.innerHTML=`<img class="header-profile-avatar" src="${esc(cached.avatar)}" alt="${esc(name)}"><span class="label">${esc(name)}</span>`;
      a.classList.add('account-hydrated');
    }catch{}
  }
  /* Hydrate the cached profile image as soon as this bottom-of-page script is parsed,
     instead of waiting for DOMContentLoaded/auth. The button box is already fixed by CSS,
     so this avoids the small icon->photo jump during page changes. */
  renderCachedAccountButton();

  async function loadCurrent(){
    const cur=await db.current(); currentUser=cur.user; currentProfile=cur.profile;
    renderAccountButton(); updateMessageBadge();
  }
  function renderAccountButton(){
    const a=$('#accountBtn'); if(!a)return;
    if(!currentUser){
      try{localStorage.removeItem('avtovip-account-cache')}catch{}
      a.href=pathFor('login.html');a.innerHTML=`<i class="fa-regular fa-user"></i><span class="label">${t('login')}</span>`;a.classList.add('account-hydrated');return
    }
    const name=(currentProfile?.name||currentUser.email?.split('@')[0]||t('profile')).split(' ')[0];
    /* Admin də daxil olmaqla bütün istifadəçilər əvvəlcə öz profilinə daxil olur.
       Admin panelinə keçid profil daxilində ayrıca göstərilir. */
    a.href=pathFor('profile.html');
    const avatar=String(currentProfile?.avatar_url||'').trim();
    if(avatar){
      try{localStorage.setItem('avtovip-account-cache',JSON.stringify({avatar,name}))}catch{}
      const oldImg=a.querySelector('.header-profile-avatar');
      if(oldImg?.getAttribute('src')!==avatar)a.innerHTML=`<img class="header-profile-avatar" src="${esc(avatar)}" alt="${esc(name)}"><span class="label">${esc(name)}</span>`;
    }else{
      try{localStorage.removeItem('avtovip-account-cache')}catch{}
      a.innerHTML=`<i class="fa-regular fa-user"></i><span class="label">${esc(name)}</span>`;
    }
    a.classList.add('account-hydrated');
  }
  function pathFor(file){ return page==='admin' ? `../${file}` : file; }
  function staticText(v){
    if(lang==='az') return v;
    if(FULL_TEXT[v]?.[lang]) return FULL_TEXT[v][lang];
    if(DOMAIN_TEXT[v]?.[lang]) return DOMAIN_TEXT[v][lang];
    const pair=STATIC_I18N[v];
    if(pair){if(lang==='ru')return pair[1];return pair[0]}
    /* Never leak Azerbaijani static UI into another selected language. */
    return FULL_TEXT[v]?.en || v;
  }
  function optionLabel(item){ return item?.[lang] || item?.en || item?.value || ''; }
  function colorLabel(item){ return optionLabel(item); }
  function byLocale(a,b){const c=intl?.collator?.(lang)||new Intl.Collator(locale(),{numeric:true,sensitivity:'base'});return c.compare(String(a||''),String(b||''))}
  function equipmentLabel(value){const item=EQUIPMENT_OPTIONS.find(x=>x.value===value);return item?optionLabel(item):intl?.featureLabel(value,lang)||staticText(value)}
  function localizeBranding(){
    const brand=BRAND_BY_LANG[lang]||BRAND_BY_LANG.en;
    $$('.brand-copy strong').forEach(el=>el.textContent=brand.name);
    $$('.brand-copy span').forEach(el=>el.textContent=brand.tagline);
    $$('img[alt="VelozaGo"]').forEach(el=>el.alt=brand.name);
    if(document.title){const suffix=document.title.split('—')[0].trim();const titleMap={'Giriş':{en:'Sign in',ru:'Вход',tr:'Giriş',ka:'შესვლა'},'Profil':{en:'Profile',ru:'Профиль',tr:'Profil',ka:'პროფილი'},'Mesajlar':{en:'Messages',ru:'Сообщения',tr:'Mesajlar',ka:'შეტყობინებები'},'Sevimlilər':{en:'Favorites',ru:'Избранное',tr:'Favoriler',ka:'რჩეულები'},'Müqayisə':{en:'Compare',ru:'Сравнение',tr:'Karşılaştır',ka:'შედარება'},'Elan yerləşdir':{en:'Post ad',ru:'Подать объявление',tr:'İlan ver',ka:'განცხადების დამატება'},'Hekayə yerləşdir':{en:'Post story',ru:'Добавить историю',tr:'Hikaye ekle',ka:'ისტორიის დამატება'},'Şifrə yenilə':{en:'Reset password',ru:'Сброс пароля',tr:'Şifre yenile',ka:'პაროლის აღდგენა'}};const first=titleMap[suffix]?.[lang]||titleMap[suffix]?.en||suffix;document.title=page==='home'?`${brand.name} — ${({az:'Nəqliyyat və sosial platforma',en:'Transport and social platform',ru:'Транспортная и социальная платформа',tr:'Ulaşım ve sosyal platform',ka:'ტრანსპორტისა და სოციალური პლატფორმა'}[lang]||'Transport and social platform')}`:`${first} — ${brand.name}`}
  }
  function translateStaticDom(){
    if(!document.body)return;
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); const nodes=[]; let n; while((n=walker.nextNode()))nodes.push(n);
    nodes.forEach(node=>{const parent=node.parentElement;if(!parent||['SCRIPT','STYLE','TEXTAREA'].includes(parent.tagName)||parent.closest('[data-no-static-i18n]'))return;const raw=(node.__azText??node.nodeValue).trim();if(!raw)return;if(node.__azText===undefined)node.__azText=node.nodeValue;const translated=staticText(raw);if(translated!==raw){const lead=node.__azText.match(/^\s*/)?.[0]||'';const tail=node.__azText.match(/\s*$/)?.[0]||'';node.nodeValue=lead+translated+tail;}else if(lang==='az')node.nodeValue=node.__azText;});
    $$('input[placeholder],textarea[placeholder]').forEach(el=>{if(!el.dataset.azPlaceholder)el.dataset.azPlaceholder=el.placeholder;el.placeholder=lang==='az'?el.dataset.azPlaceholder:staticText(el.dataset.azPlaceholder)});
    $$('[title]').forEach(el=>{if(!el.dataset.azTitle)el.dataset.azTitle=el.title;el.title=lang==='az'?el.dataset.azTitle:staticText(el.dataset.azTitle)});
    $$('[aria-label]').forEach(el=>{if(!el.dataset.azAria)el.dataset.azAria=el.getAttribute('aria-label')||'';const base=el.dataset.azAria;if(base)el.setAttribute('aria-label',lang==='az'?base:staticText(base))});
    $$('select option').forEach(o=>{if(!o.dataset.azLabel)o.dataset.azLabel=o.textContent;o.textContent=lang==='az'?o.dataset.azLabel:staticText(o.dataset.azLabel)});
  }
  let i18nMutationTimer = 0;
  function observeDynamicI18n(){
    if(!document.body || document.body.dataset.i18nObserved==='1') return;
    document.body.dataset.i18nObserved='1';
    const observer=new MutationObserver(mutations=>{
      // AZ is the source language: dynamic content needs no full-page translation.
      // A complete DOM walk on every list/card insertion stalls Safari's main thread.
      if(lang==='az')return;
      if(!mutations.some(m=>m.addedNodes.length))return;
      clearTimeout(i18nMutationTimer);
      i18nMutationTimer=setTimeout(()=>{
        const run=()=>{translateStaticDom();localizeBranding();};
        if('requestIdleCallback' in window)requestIdleCallback(run,{timeout:1200});
        else setTimeout(run,0);
      },250);
    });
    observer.observe(document.body,{childList:true,subtree:true});
  }
  function applyTranslations(){
    document.documentElement.lang=lang; $$('[data-i18n]').forEach(el=>{const k=el.dataset.i18n;if(I18N[lang]?.[k])el.textContent=t(k)});
    $$('[data-i18n-placeholder]').forEach(el=>{const k=el.dataset.i18nPlaceholder;if(I18N[lang]?.[k])el.placeholder=t(k)}); translateStaticDom(); localizeBranding();
  }
  function initThemeLang(){
    const saved=localStorage.getItem('avtovip-theme'); const theme=saved || (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'); document.documentElement.dataset.theme=theme;
    let langSel=$('#langSelect');
    if(!langSel&&['feed','reels'].includes(page)){
      const host=document.createElement('div');
      host.hidden=true;host.style.setProperty('display','none','important');
      host.innerHTML='<select id="langSelect" aria-label="Language"></select>';
      document.body.append(host);
      langSel=host.firstElementChild;
    }
    if(!langSel && ['auth','reset'].includes(page)){const box=document.createElement('div');box.className='standalone-controls';box.innerHTML=`<div class="header-control"><select id="langSelect" aria-label="Language"><option value="az">🇦🇿</option><option value="en">🇬🇧</option><option value="ru">🇷🇺</option><option value="tr">🇹🇷</option><option value="ka">🇬🇪</option></select></div><button class="icon-btn" id="themeBtn" aria-label="Theme"></button>`;document.body.append(box);langSel=$('#langSelect')}
    $('#themeBtn')?.addEventListener('click',()=>{const n=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=n;localStorage.setItem('avtovip-theme',n);renderThemeIcon()}); renderThemeIcon();
    if(langSel){const labels={az:'🇦🇿',en:'🇬🇧',ru:'🇷🇺',tr:'🇹🇷',ka:'🇬🇪'};langSel.innerHTML=Object.entries(labels).map(([v,l])=>`<option value="${v}">${l}</option>`).join('');langSel.value=lang;langSel.addEventListener('change',()=>{lang=langSel.value;catalogLang=null;countryCatalog=[];localStorage.setItem('avtovip-lang',lang);document.documentElement.lang=lang;document.documentElement.dataset.lang=lang;applyTranslations();renderAccountButton();window.dispatchEvent(new CustomEvent('avtovip:language',{detail:{lang}}))})}
    applyTranslations();
  }
  function renderThemeIcon(){const b=$('#themeBtn');if(b)b.innerHTML=`<i class="fa-solid ${document.documentElement.dataset.theme==='dark'?'fa-sun':'fa-moon'}"></i>`}
  function initBottomNav(){ const map={home:'home',explore:'explore',favorites:'explore',messages:'messages',profile:'profile','create-listing':'create','create-story':'create',detail:'home',compare:'explore'}; $$('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===map[page])); }
  let messageBadgeTask=null, messageBadgeDirty=false, messageBadgeOwner=null;
  const messageBadgeCache='avtovip-message-badge';
  const unreadMessageLabels={az:'Oxunmamış mesajlar',en:'Unread messages',ru:'Непрочитанные сообщения',tr:'Okunmamış mesajlar',ka:'წაუკითხავი შეტყობინებები'};
  function messageBadges(){
    return $$(':is(.bottom-nav,.side-nav) a:is([data-nav="messages"],[href="mesajlar.html"])').map(link=>{
      let badge=link.querySelector('[id="messageBadge"],[data-message-nav-badge]');
      if(!badge){
        badge=document.createElement('b');
        badge.dataset.messageNavBadge='';
        badge.hidden=true;
        link.append(badge);
      }
      return badge;
    });
  }
  function paintMessageBadge(count){
    for(const badge of messageBadges()){
      badge.textContent=count>99?'99+':count||'';
      badge.hidden=!count;
      badge.setAttribute('aria-label',`${unreadMessageLabels[lang]||unreadMessageLabels.az}: ${count}`);
    }
  }
  function updateMessageBadge(){
    const uid=currentUser?.id;
    if(!messageBadges().length)return;
    if(!uid){messageBadgeOwner=null;paintMessageBadge(0);return}
    if(messageBadgeOwner!==uid){
      messageBadgeOwner=uid;
      let cached;
      try{cached=JSON.parse(sessionStorage.getItem(messageBadgeCache))}catch{}
      paintMessageBadge(cached?.uid===uid&&Number.isSafeInteger(cached.count)&&cached.count>=0?cached.count:0);
    }
    messageBadgeDirty=true;
    if(messageBadgeTask)return messageBadgeTask;
    messageBadgeTask=(async()=>{
      while(messageBadgeDirty&&currentUser?.id===uid){
        messageBadgeDirty=false;
        const {count,error}=await sb.from('av_inbox').select('id',{count:'exact',head:true})
          .eq('receiver_id',uid).eq('is_read',false).is('deleted_at',null);
        if(error||currentUser?.id!==uid||count==null)continue;
        paintMessageBadge(count);
        try{sessionStorage.setItem(messageBadgeCache,JSON.stringify({uid,count}))}catch{}
      }
    })().catch(error=>console.warn('[AvtoVIP message badge]',error)).finally(()=>{messageBadgeTask=null;if(messageBadgeDirty)updateMessageBadge()});
    return messageBadgeTask;
  }

  window.addEventListener('avtovip:language',()=>{
    const label=unreadMessageLabels[lang]||unreadMessageLabels.az;
    for(const badge of messageBadges()){
      if(!badge.hidden)badge.setAttribute('aria-label',`${label}: ${badge.textContent}`);
    }
  });

  function startMessageRealtime(uid,onMessage=()=>{},catchUp=()=>{}){
    let channel=null, reconnect, poll, closed=false, connected=false;
    let retryDelay=5000, lastReconcile=Date.now();
    const active=()=>!closed&&!document.hidden&&navigator.onLine;
    const reconcile=()=>{
      if(!active())return;
      lastReconcile=Date.now();
      if(page==='messages')catchUp();
      else updateMessageBadge();
    };
    const connect=()=>{
      if(!active()||channel)return;
      const next=sb.channel(`av-msg-${uid}-${Date.now()}`);
      channel=next;
      const receive=payload=>{
        if(channel!==next)return;
        const row=payload.new?.id?payload.new:payload.old;
        if(!row?.id)return;
        if(page!=='messages'&&row.receiver_id===uid&&!document.hidden)updateMessageBadge();
        onMessage(row,payload.eventType);
      };
      for(const column of ['receiver_id','sender_id']){
        for(const event of ['INSERT','UPDATE']){
          next.on('postgres_changes',{event,schema:'public',table:'messages',filter:`${column}=eq.${uid}`},receive);
        }
      }
      next.subscribe(status=>{
        if(channel!==next||closed)return;
        if(status==='SUBSCRIBED'){
          connected=true;
          retryDelay=5000;
          reconcile();
        }else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){
          connected=false;
          channel=null;
          sb.removeChannel(next).catch(()=>{});
          clearTimeout(reconnect);
          reconnect=setTimeout(()=>{
            reconnect=undefined;
            connect();
          },retryDelay);
          retryDelay=Math.min(retryDelay*2,60000);
        }
      });
    };
    const wake=()=>{
      if(!active())return;
      if(Date.now()-lastReconcile>=5000)reconcile();
      if(!channel&&reconnect===undefined)connect();
    };
    const onPageShow=event=>{if(event.persisted)wake()};
    poll=setInterval(()=>{
      if(active()&&Date.now()-lastReconcile>=(connected?120000:30000))reconcile();
    },5000);
    document.addEventListener('visibilitychange',wake);
    window.addEventListener('online',wake);
    window.addEventListener('pageshow',onPageShow);
    window.addEventListener('pagehide',event=>{
      if(event.persisted)return;
      closed=true;
      clearInterval(poll);clearTimeout(reconnect);
      document.removeEventListener('visibilitychange',wake);
      window.removeEventListener('online',wake);
      window.removeEventListener('pageshow',onPageShow);
      const previous=channel;channel=null;
      if(previous)sb.removeChannel(previous).catch(()=>{});
    });
    connect();
  }

  // Only the new, category-specific local logo directory is authoritative.
  // Do not silently fall back to legacy folders or remote artwork: a missing
  // image must remain visibly missing until the new asset is installed.
  // Complete local car-logo index, including catalog makes added via the CSV.
  // Do not fetch remote artwork or legacy directories.
  const AVTOVIP_CAR_LOGOS = {"9ff":"assets/img/brand-logos/car/avtovip_9ff.png","Abadal":"assets/img/brand-logos/car/avtovip_abadal.png","Abarth":"assets/img/brand-logos/car/avtovip_abarth.png","Abbott Detroit":"assets/img/brand-logos/car/avtovip_abbott_detroit.jpg","ABT":"assets/img/brand-logos/car/avtovip_abt.png","AC":"assets/img/brand-logos/car/avtovip_ac.png","Acura":"assets/img/brand-logos/car/avtovip_acura.png","Aion":"assets/img/brand-logos/car/avtovip_aion.svg","Aiways":"assets/img/brand-logos/car/avtovip_aiways.png","Aixam":"assets/img/brand-logos/car/avtovip_aixam.png","Alfa Romeo":"assets/img/brand-logos/car/avtovip_alfa_romeo.svg","Alpina":"assets/img/brand-logos/car/avtovip_alpina.png","Alpine":"assets/img/brand-logos/car/avtovip_alpine.png","Alta":"assets/img/brand-logos/car/avtovip_alta.jpg","Alvis":"assets/img/brand-logos/car/avtovip_alvis.png","AM General":"assets/img/brand-logos/car/avtovip_am_general.png","AMC":"assets/img/brand-logos/car/avtovip_amc.png","Apollo":"assets/img/brand-logos/car/avtovip_apollo.png","Arash":"assets/img/brand-logos/car/avtovip_arash.png","Arcfox":"assets/img/brand-logos/car/avtovip_arcfox.png","Ariel":"assets/img/brand-logos/car/avtovip_ariel.png","Aro":"assets/img/brand-logos/car/avtovip_aro.jpg","Arrinera":"assets/img/brand-logos/car/avtovip_arrinera.png","Arrival":"assets/img/brand-logos/car/avtovip_arrival.png","Artega":"assets/img/brand-logos/car/avtovip_artega.png","Ascari":"assets/img/brand-logos/car/avtovip_ascari.png","Askam":"assets/img/brand-logos/car/avtovip_askam.png","Aspark":"assets/img/brand-logos/car/avtovip_aspark.png","Aston Martin":"assets/img/brand-logos/car/avtovip_aston_martin.svg","Atalanta":"assets/img/brand-logos/car/avtovip_atalanta.png","Auburn":"assets/img/brand-logos/car/avtovip_auburn.png","Audi":"assets/img/brand-logos/car/avtovip_audi.png","Audi Sport":"assets/img/brand-logos/car/avtovip_audi_sport.png","Austin":"assets/img/brand-logos/car/avtovip_austin.jpg","Autobacs":"assets/img/brand-logos/car/avtovip_autobacs.jpg","Autobianchi":"assets/img/brand-logos/car/avtovip_autobianchi.png","Avatr":"assets/img/brand-logos/car/avtovip_avatr.svg","Axon":"assets/img/brand-logos/car/avtovip_axon.png","Bac":"assets/img/brand-logos/car/avtovip_bac.png","BAIC":"assets/img/brand-logos/car/avtovip_baic.png","BAIC Motor":"assets/img/brand-logos/car/avtovip_baic_motor.png","Baojun":"assets/img/brand-logos/car/avtovip_baojun.png","Beiben":"assets/img/brand-logos/car/avtovip_beiben.png","Bentley":"assets/img/brand-logos/car/avtovip_bentley.png","Berkeley":"assets/img/brand-logos/car/avtovip_berkeley.png","Berliet":"assets/img/brand-logos/car/avtovip_berliet.png","Bertone":"assets/img/brand-logos/car/avtovip_bertone.png","Bestune":"assets/img/brand-logos/car/avtovip_bestune.svg","Bharatbenz":"assets/img/brand-logos/car/avtovip_bharatbenz.png","Bitter":"assets/img/brand-logos/car/avtovip_bitter.png","Bizzarrini":"assets/img/brand-logos/car/avtovip_bizzarrini.jpg","BMW":"assets/img/brand-logos/car/avtovip_bmw.png","Bmw Alpina":"assets/img/brand-logos/car/avtovip_alpina.png","BMW M":"assets/img/brand-logos/car/avtovip_bmw_m.png","Borgward":"assets/img/brand-logos/car/avtovip_borgward.png","Bowler":"assets/img/brand-logos/car/avtovip_bowler.png","Brabus":"assets/img/brand-logos/car/avtovip_brabus.png","Brammo":"assets/img/brand-logos/car/avtovip_brammo.png","Brilliance":"assets/img/brand-logos/car/avtovip_brilliance.png","Bristol":"assets/img/brand-logos/car/avtovip_bristol.png","Brooke":"assets/img/brand-logos/car/avtovip_brooke.png","Bufori":"assets/img/brand-logos/car/avtovip_bufori.png","Bugatti":"assets/img/brand-logos/car/avtovip_bugatti.png","Buick":"assets/img/brand-logos/car/avtovip_buick.png","BYD":"assets/img/brand-logos/car/avtovip_byd.png","Byton":"assets/img/brand-logos/car/avtovip_byton.png","Cadillac":"assets/img/brand-logos/car/avtovip_cadillac.png","Camc":"assets/img/brand-logos/car/avtovip_camc.png","Canoo":"assets/img/brand-logos/car/avtovip_canoo.png","Caparo":"assets/img/brand-logos/car/avtovip_caparo.png","Carlsson":"assets/img/brand-logos/car/avtovip_carlsson.png","Caterham":"assets/img/brand-logos/car/avtovip_caterham.png","Changan":"assets/img/brand-logos/car/avtovip_changan.png","Changfeng":"assets/img/brand-logos/car/avtovip_changfeng.png","Chery":"assets/img/brand-logos/car/avtovip_chery.png","Chevrolet":"assets/img/brand-logos/car/avtovip_chevrolet.png","Chevrolet Corvette":"assets/img/brand-logos/car/avtovip_chevrolet_corvette.png","Chrysler":"assets/img/brand-logos/car/avtovip_chrysler.png","Cisitalia":"assets/img/brand-logos/car/avtovip_cisitalia.png","Citroën":"assets/img/brand-logos/car/avtovip_citroen.png","Cizeta":"assets/img/brand-logos/car/avtovip_cizeta.png","Cole":"assets/img/brand-logos/car/avtovip_cole.png","Corre La Licorne":"assets/img/brand-logos/car/avtovip_corre_la_licorne.jpg","Cupra":"assets/img/brand-logos/car/avtovip_cupra.png","Dacia":"assets/img/brand-logos/car/avtovip_dacia.png","Daewoo":"assets/img/brand-logos/car/avtovip_daewoo.png","Daf":"assets/img/brand-logos/car/avtovip_daf.png","Daihatsu":"assets/img/brand-logos/car/avtovip_daihatsu.png","Daimler":"assets/img/brand-logos/car/avtovip_daimler.png","Dartz":"assets/img/brand-logos/car/avtovip_dartz.jpg","Datsun":"assets/img/brand-logos/car/avtovip_datsun.png","David Brown":"assets/img/brand-logos/car/avtovip_david_brown.png","Dayun":"assets/img/brand-logos/car/avtovip_dayun.png","De Soto":"assets/img/brand-logos/car/avtovip_de_soto.png","De Tomaso":"assets/img/brand-logos/car/avtovip_de_tomaso.png","Deepal":"assets/img/brand-logos/car/avtovip_deepal.svg","Delage":"assets/img/brand-logos/car/avtovip_delage.png","Delorean":"assets/img/brand-logos/car/avtovip_delorean.png","Denza":"assets/img/brand-logos/car/avtovip_denza.svg","Detroit Electric":"assets/img/brand-logos/car/avtovip_detroit_electric.png","Devel Sixteen":"assets/img/brand-logos/car/avtovip_devel_sixteen.png","DFSK":"assets/img/brand-logos/car/avtovip_dfsk.svg","Diatto":"assets/img/brand-logos/car/avtovip_diatto.jpg","Dina":"assets/img/brand-logos/car/avtovip_dina.png","Dkw":"assets/img/brand-logos/car/avtovip_dkw.jpg","DMC":"assets/img/brand-logos/car/avtovip_dmc.png","Dodge":"assets/img/brand-logos/car/avtovip_dodge.png","Dodge Viper":"assets/img/brand-logos/car/avtovip_dodge_viper.png","Dongfeng":"assets/img/brand-logos/car/avtovip_dongfeng.png","Donkervoort":"assets/img/brand-logos/car/avtovip_donkervoort.png","Drako":"assets/img/brand-logos/car/avtovip_drako.png","DS":"assets/img/brand-logos/car/avtovip_ds.png","Duesenberg":"assets/img/brand-logos/car/avtovip_duesenberg.png","E.go":"assets/img/brand-logos/car/avtovip_ego.svg","Eagle":"assets/img/brand-logos/car/avtovip_eagle.png","Edag":"assets/img/brand-logos/car/avtovip_edag.png","Edsel":"assets/img/brand-logos/car/avtovip_edsel.png","Eicher":"assets/img/brand-logos/car/avtovip_eicher.png","Elemental":"assets/img/brand-logos/car/avtovip_elemental.png","Elfin":"assets/img/brand-logos/car/avtovip_elfin.jpg","Elva":"assets/img/brand-logos/car/avtovip_elva.png","Englon":"assets/img/brand-logos/car/avtovip_englon.jpg","Erf":"assets/img/brand-logos/car/avtovip_erf.png","Eterniti":"assets/img/brand-logos/car/avtovip_eterniti.jpg","Evo":"assets/img/brand-logos/car/avtovip_evo.svg","Exeed":"assets/img/brand-logos/car/avtovip_exeed.png","Facel Vega":"assets/img/brand-logos/car/avtovip_facel_vega.png","Faraday Future":"assets/img/brand-logos/car/avtovip_faraday_future.png","FAW":"assets/img/brand-logos/car/avtovip_faw.png","FAW Jiefang":"assets/img/brand-logos/car/avtovip_faw_jiefang.png","Ferrari":"assets/img/brand-logos/car/avtovip_ferrari.png","Fiat":"assets/img/brand-logos/car/avtovip_fiat.png","Fioravanti":"assets/img/brand-logos/car/avtovip_fioravanti.jpg","Fisker":"assets/img/brand-logos/car/avtovip_fisker.png","Foden":"assets/img/brand-logos/car/avtovip_foden.png","Force Motors":"assets/img/brand-logos/car/avtovip_force_motors.png","Ford":"assets/img/brand-logos/car/avtovip_ford.png","Ford Mustang":"assets/img/brand-logos/car/avtovip_ford_mustang.png","Foton":"assets/img/brand-logos/car/avtovip_foton.png","Fpv":"assets/img/brand-logos/car/avtovip_fpv.jpg","Franklin":"assets/img/brand-logos/car/avtovip_franklin.jpg","Freightliner":"assets/img/brand-logos/car/avtovip_freightliner.png","FSO":"assets/img/brand-logos/car/avtovip_fso.png","GAC Group":"assets/img/brand-logos/car/avtovip_gac_group.png","Gardner Douglas":"assets/img/brand-logos/car/avtovip_gardner_douglas.png","GAZ":"assets/img/brand-logos/car/avtovip_gaz.png","Geely":"assets/img/brand-logos/car/avtovip_geely.svg","General Motors":"assets/img/brand-logos/car/avtovip_general_motors.png","Genesis":"assets/img/brand-logos/car/avtovip_genesis.svg","GEO":"assets/img/brand-logos/car/avtovip_geo.png","Geometry":"assets/img/brand-logos/car/avtovip_geometry.png","Gilbern":"assets/img/brand-logos/car/avtovip_gilbern.png","Gillet":"assets/img/brand-logos/car/avtovip_gillet.png","Ginetta":"assets/img/brand-logos/car/avtovip_ginetta.png","GMC":"assets/img/brand-logos/car/avtovip_gmc.png","Golden Dragon":"assets/img/brand-logos/car/avtovip_golden_dragon.png","Gonow":"assets/img/brand-logos/car/avtovip_gonow.png","Great Wall":"assets/img/brand-logos/car/avtovip_great_wall.png","Grinnall":"assets/img/brand-logos/car/avtovip_grinnall.png","Gumpert":"assets/img/brand-logos/car/avtovip_gumpert.png","Hafei":"assets/img/brand-logos/car/avtovip_hafei.png","Haima":"assets/img/brand-logos/car/avtovip_haima.png","Haval":"assets/img/brand-logos/car/avtovip_haval.svg","Hawtai":"assets/img/brand-logos/car/avtovip_hawtai.png","Hennessey":"assets/img/brand-logos/car/avtovip_hennessey.png","Higer":"assets/img/brand-logos/car/avtovip_higer.png","Hillman":"assets/img/brand-logos/car/avtovip_hillman.jpg","Hindustan Motors":"assets/img/brand-logos/car/avtovip_hindustan_motors.png","Hino":"assets/img/brand-logos/car/avtovip_hino.png","Hiphi":"assets/img/brand-logos/car/avtovip_hiphi.png","Hispano Suiza":"assets/img/brand-logos/car/avtovip_hispano_suiza.jpg","Holden":"assets/img/brand-logos/car/avtovip_holden.png","Hommell":"assets/img/brand-logos/car/avtovip_hommell.png","Honda":"assets/img/brand-logos/car/avtovip_honda.png","Hongqi":"assets/img/brand-logos/car/avtovip_hongqi.svg","Hongyan":"assets/img/brand-logos/car/avtovip_hongyan.png","Horch":"assets/img/brand-logos/car/avtovip_horch.png","HSV":"assets/img/brand-logos/car/avtovip_hsv.png","Hudson":"assets/img/brand-logos/car/avtovip_hudson.png","Hummer":"assets/img/brand-logos/car/avtovip_hummer.png","Hupmobile":"assets/img/brand-logos/car/avtovip_hupmobile.jpg","Hyundai":"assets/img/brand-logos/car/avtovip_hyundai.png","IC Bus":"assets/img/brand-logos/car/avtovip_ic_bus.png","IH":"assets/img/brand-logos/car/avtovip_ih.png","Ikco":"assets/img/brand-logos/car/avtovip_ikco.png","Ineos":"assets/img/brand-logos/car/avtovip_ineos.svg","Infiniti":"assets/img/brand-logos/car/avtovip_infiniti.png","Innocenti":"assets/img/brand-logos/car/avtovip_innocenti.png","Intermeccanica":"assets/img/brand-logos/car/avtovip_intermeccanica.png","International":"assets/img/brand-logos/car/avtovip_international.png","Iran Khodro":"assets/img/brand-logos/car/avtovip_ikco.png","Irizar":"assets/img/brand-logos/car/avtovip_irizar.png","Isdera":"assets/img/brand-logos/car/avtovip_isdera.jpg","Iso":"assets/img/brand-logos/car/avtovip_iso.png","Isuzu":"assets/img/brand-logos/car/avtovip_isuzu.png","Iveco":"assets/img/brand-logos/car/avtovip_iveco.png","JAC":"assets/img/brand-logos/car/avtovip_jac.png","Jaecoo":"assets/img/brand-logos/car/avtovip_jaecoo.svg","Jaguar":"assets/img/brand-logos/car/avtovip_jaguar.png","Jawa":"assets/img/brand-logos/car/avtovip_jawa.jpg","Jba Motors":"assets/img/brand-logos/car/avtovip_jba_motors.png","Jeep":"assets/img/brand-logos/car/avtovip_jeep.png","Jensen":"assets/img/brand-logos/car/avtovip_jensen.jpg","Jetour":"assets/img/brand-logos/car/avtovip_jetour.svg","Jetta":"assets/img/brand-logos/car/avtovip_jetta.png","JMC":"assets/img/brand-logos/car/avtovip_jmc.png","Kaiser":"assets/img/brand-logos/car/avtovip_kaiser.jpg","Kamaz":"assets/img/brand-logos/car/avtovip_kamaz.png","Karlmann King":"assets/img/brand-logos/car/avtovip_karlmann_king.png","Karma":"assets/img/brand-logos/car/avtovip_karma.png","Keating":"assets/img/brand-logos/car/avtovip_keating.png","Kenworth":"assets/img/brand-logos/car/avtovip_kenworth.png","KGM":"assets/img/brand-logos/car/avtovip_kgm.svg","KIA":"assets/img/brand-logos/car/avtovip_kia.png","Kia Motors":"assets/img/brand-logos/car/avtovip_kia.png","King Long":"assets/img/brand-logos/car/avtovip_king_long.png","Koenigsegg":"assets/img/brand-logos/car/avtovip_koenigsegg.png","KTM":"assets/img/brand-logos/car/avtovip_ktm.png","Lada":"assets/img/brand-logos/car/avtovip_lada.jpg","Lagonda":"assets/img/brand-logos/car/avtovip_lagonda.png","Lamborghini":"assets/img/brand-logos/car/avtovip_lamborghini.png","Lancia":"assets/img/brand-logos/car/avtovip_lancia.png","Land Rover":"assets/img/brand-logos/car/avtovip_land_rover.svg","Landwind":"assets/img/brand-logos/car/avtovip_landwind.png","Laraki":"assets/img/brand-logos/car/avtovip_laraki.png","LDV":"assets/img/brand-logos/car/avtovip_ldv.svg","Leapmotor":"assets/img/brand-logos/car/avtovip_leapmotor.svg","LEVC":"assets/img/brand-logos/car/avtovip_levc.png","Lexus":"assets/img/brand-logos/car/avtovip_lexus.png","Leyland":"assets/img/brand-logos/car/avtovip_leyland.png","Leyland Cars":"assets/img/brand-logos/car/avtovip_leyland.png","Li Auto":"assets/img/brand-logos/car/avtovip_li_auto.png","Lifan":"assets/img/brand-logos/car/avtovip_lifan.png","Ligier":"assets/img/brand-logos/car/avtovip_ligier.png","Lincoln":"assets/img/brand-logos/car/avtovip_lincoln.png","Lister":"assets/img/brand-logos/car/avtovip_lister.png","Lloyd":"assets/img/brand-logos/car/avtovip_lloyd.png","Lobini":"assets/img/brand-logos/car/avtovip_lobini.png","Lordstown":"assets/img/brand-logos/car/avtovip_lordstown.png","Lotus":"assets/img/brand-logos/car/avtovip_lotus.png","Lucid":"assets/img/brand-logos/car/avtovip_lucid.png","Luxgen":"assets/img/brand-logos/car/avtovip_luxgen.png","Lynk And Co":"assets/img/brand-logos/car/avtovip_lynk_and_co.png","Mack":"assets/img/brand-logos/car/avtovip_mack.png","Mahindra":"assets/img/brand-logos/car/avtovip_mahindra.png","Man":"assets/img/brand-logos/car/avtovip_man.png","Mansory":"assets/img/brand-logos/car/avtovip_mansory.png","Marcos":"assets/img/brand-logos/car/avtovip_marcos.jpg","Marlin":"assets/img/brand-logos/car/avtovip_marlin.png","Maserati":"assets/img/brand-logos/car/avtovip_maserati.png","Mastretta":"assets/img/brand-logos/car/avtovip_mastretta.png","Maxus":"assets/img/brand-logos/car/avtovip_maxus.png","Maybach":"assets/img/brand-logos/car/avtovip_maybach.png","Maz":"assets/img/brand-logos/car/avtovip_maz.png","Mazda":"assets/img/brand-logos/car/avtovip_mazda.png","Mazzanti":"assets/img/brand-logos/car/avtovip_mazzanti.png","Mclaren":"assets/img/brand-logos/car/avtovip_mclaren.png","Melkus":"assets/img/brand-logos/car/avtovip_melkus.png","Mercedes Benz":"assets/img/brand-logos/car/avtovip_mercedes_benz.svg","Mercedes-AMG":"assets/img/brand-logos/car/avtovip_mercedes_amg.png","Mercury":"assets/img/brand-logos/car/avtovip_mercury.png","Merkur":"assets/img/brand-logos/car/avtovip_merkur.png","Mev":"assets/img/brand-logos/car/avtovip_mev.png","MG":"assets/img/brand-logos/car/avtovip_mg.png","Microcar":"assets/img/brand-logos/car/avtovip_microcar.png","Mini":"assets/img/brand-logos/car/avtovip_mini.png","Mitsubishi":"assets/img/brand-logos/car/avtovip_mitsubishi.png","Mitsuoka":"assets/img/brand-logos/car/avtovip_mitsuoka.png","Mk":"assets/img/brand-logos/car/avtovip_mk.png","Morgan":"assets/img/brand-logos/car/avtovip_morgan.png","Morris":"assets/img/brand-logos/car/avtovip_morris.jpg","Mosler":"assets/img/brand-logos/car/avtovip_mosler.png","Navistar":"assets/img/brand-logos/car/avtovip_navistar.png","Nevs":"assets/img/brand-logos/car/avtovip_nevs.png","Nikola":"assets/img/brand-logos/car/avtovip_nikola.png","NIO":"assets/img/brand-logos/car/avtovip_nio.svg","Nissan":"assets/img/brand-logos/car/avtovip_nissan.png","Nissan Gt R":"assets/img/brand-logos/car/avtovip_nissan_gt_r.png","Nissan Nismo":"assets/img/brand-logos/car/avtovip_nissan_nismo.png","Noble":"assets/img/brand-logos/car/avtovip_noble.png","Oldsmobile":"assets/img/brand-logos/car/avtovip_oldsmobile.png","Oltcit":"assets/img/brand-logos/car/avtovip_oltcit.png","Omoda":"assets/img/brand-logos/car/avtovip_omoda.png","Opel":"assets/img/brand-logos/car/avtovip_opel.png","Ora":"assets/img/brand-logos/car/avtovip_ora.svg","Osca":"assets/img/brand-logos/car/avtovip_osca.png","Paccar":"assets/img/brand-logos/car/avtovip_paccar.png","Packard":"assets/img/brand-logos/car/avtovip_packard.png","Pagani":"assets/img/brand-logos/car/avtovip_pagani.png","Panhard":"assets/img/brand-logos/car/avtovip_panhard.png","Panoz":"assets/img/brand-logos/car/avtovip_panoz.png","Pegaso":"assets/img/brand-logos/car/avtovip_pegaso.png","Perodua":"assets/img/brand-logos/car/avtovip_perodua.png","Peterbilt":"assets/img/brand-logos/car/avtovip_peterbilt.png","Peugeot":"assets/img/brand-logos/car/avtovip_peugeot.png","PGO":"assets/img/brand-logos/car/avtovip_pgo.jpg","Piaggio":"assets/img/brand-logos/car/avtovip_piaggio.svg","Pierce Arrow":"assets/img/brand-logos/car/avtovip_pierce_arrow.jpg","Pininfarina":"assets/img/brand-logos/car/avtovip_pininfarina.png","Plymouth":"assets/img/brand-logos/car/avtovip_plymouth.png","Polaris":"assets/img/brand-logos/car/avtovip_polaris.png","Polestar":"assets/img/brand-logos/car/avtovip_polestar.svg","Pontiac":"assets/img/brand-logos/car/avtovip_pontiac.png","Porsche":"assets/img/brand-logos/car/avtovip_porsche.png","Praga":"assets/img/brand-logos/car/avtovip_praga.png","Premier":"assets/img/brand-logos/car/avtovip_premier.png","Prodrive":"assets/img/brand-logos/car/avtovip_prodrive.png","Proton":"assets/img/brand-logos/car/avtovip_proton.png","Puch":"assets/img/brand-logos/car/avtovip_puch.svg","Qoros":"assets/img/brand-logos/car/avtovip_qoros.png","Radical":"assets/img/brand-logos/car/avtovip_radical.png","RAM":"assets/img/brand-logos/car/avtovip_ram.png","Rambler":"assets/img/brand-logos/car/avtovip_rambler.png","Ranz":"assets/img/brand-logos/car/avtovip_ranz.png","Reliant":"assets/img/brand-logos/car/avtovip_reliant.png","Renault":"assets/img/brand-logos/car/avtovip_renault.png","Renault Samsung":"assets/img/brand-logos/car/avtovip_renault_samsung.png","Reva":"assets/img/brand-logos/car/avtovip_reva.svg","Rezvani":"assets/img/brand-logos/car/avtovip_rezvani.png","Riley":"assets/img/brand-logos/car/avtovip_riley.png","Rimac":"assets/img/brand-logos/car/avtovip_rimac.png","Rinspeed":"assets/img/brand-logos/car/avtovip_rinspeed.png","Rivian":"assets/img/brand-logos/car/avtovip_rivian.png","Roewe":"assets/img/brand-logos/car/avtovip_roewe.png","Rolls Royce":"assets/img/brand-logos/car/avtovip_rolls_royce.svg","Ronart":"assets/img/brand-logos/car/avtovip_ronart.png","Rossion":"assets/img/brand-logos/car/avtovip_rossion.png","Rover":"assets/img/brand-logos/car/avtovip_rover.png","Ruf":"assets/img/brand-logos/car/avtovip_ruf.png","Saab":"assets/img/brand-logos/car/avtovip_saab.png","SAIC Motor":"assets/img/brand-logos/car/avtovip_saic_motor.png","Saipa":"assets/img/brand-logos/car/avtovip_saipa.png","Saleen":"assets/img/brand-logos/car/avtovip_saleen.jpg","Saturn":"assets/img/brand-logos/car/avtovip_saturn.png","Scania":"assets/img/brand-logos/car/avtovip_scania.png","Scion":"assets/img/brand-logos/car/avtovip_scion.png","SEAT":"assets/img/brand-logos/car/avtovip_seat.png","Setra":"assets/img/brand-logos/car/avtovip_setra.png","Sev":"assets/img/brand-logos/car/avtovip_sev.png","Shacman":"assets/img/brand-logos/car/avtovip_shacman.png","Shelby":"assets/img/brand-logos/car/avtovip_shelby.png","Simca":"assets/img/brand-logos/car/avtovip_simca.png","Singer":"assets/img/brand-logos/car/avtovip_singer.png","Singulato":"assets/img/brand-logos/car/avtovip_singulato.png","Sinotruk":"assets/img/brand-logos/car/avtovip_sinotruk.png","Sisu":"assets/img/brand-logos/car/avtovip_sisu.png","Smart":"assets/img/brand-logos/car/avtovip_smart.png","Soueast":"assets/img/brand-logos/car/avtovip_soueast.png","Spania Gta":"assets/img/brand-logos/car/avtovip_spania_gta.png","Spirra":"assets/img/brand-logos/car/avtovip_spirra.png","Spyker":"assets/img/brand-logos/car/avtovip_spyker.png","SsangYong":"assets/img/brand-logos/car/avtovip_ssangyong.png","Ssc":"assets/img/brand-logos/car/avtovip_ssc.png","Sterling":"assets/img/brand-logos/car/avtovip_sterling.png","Studebaker":"assets/img/brand-logos/car/avtovip_studebaker.png","Stutz":"assets/img/brand-logos/car/avtovip_stutz.png","Subaru":"assets/img/brand-logos/car/avtovip_subaru.png","Suffolk":"assets/img/brand-logos/car/avtovip_suffolk.png","Suzuki":"assets/img/brand-logos/car/avtovip_suzuki.png","SWM":"assets/img/brand-logos/car/avtovip_swm.png","Talbot":"assets/img/brand-logos/car/avtovip_talbot.png","Tata":"assets/img/brand-logos/car/avtovip_tata.png","Tatra":"assets/img/brand-logos/car/avtovip_tatra.png","Tauro":"assets/img/brand-logos/car/avtovip_tauro.png","Techart":"assets/img/brand-logos/car/avtovip_techart.png","Tesla":"assets/img/brand-logos/car/avtovip_tesla.png","Togg":"assets/img/brand-logos/car/avtovip_togg.svg","Toyota":"assets/img/brand-logos/car/avtovip_toyota.png","Toyota Alphard":"assets/img/brand-logos/car/avtovip_toyota_alphard.png","Toyota Century":"assets/img/brand-logos/car/avtovip_toyota_century.png","Toyota Crown":"assets/img/brand-logos/car/avtovip_toyota_crown.png","Trabant":"assets/img/brand-logos/car/avtovip_trabant.svg","Tramontana":"assets/img/brand-logos/car/avtovip_tramontana.png","Trion":"assets/img/brand-logos/car/avtovip_trion.png","Triumph":"assets/img/brand-logos/car/avtovip_triumph.png","Troller":"assets/img/brand-logos/car/avtovip_troller.png","Tucker":"assets/img/brand-logos/car/avtovip_tucker.png","TVR":"assets/img/brand-logos/car/avtovip_tvr.png","UAZ":"assets/img/brand-logos/car/avtovip_uaz.png","Ud":"assets/img/brand-logos/car/avtovip_ud.png","Ultima":"assets/img/brand-logos/car/avtovip_ultima.png","Vandenbrink":"assets/img/brand-logos/car/avtovip_vandenbrink.jpg","Vauxhall":"assets/img/brand-logos/car/avtovip_vauxhall.png","Vector":"assets/img/brand-logos/car/avtovip_vector.png","Vencer":"assets/img/brand-logos/car/avtovip_vencer.png","Venturi":"assets/img/brand-logos/car/avtovip_venturi.png","Venucia":"assets/img/brand-logos/car/avtovip_venucia.png","VinFast":"assets/img/brand-logos/car/avtovip_vinfast.svg","VLF":"assets/img/brand-logos/car/avtovip_vlf.png","Volkswagen":"assets/img/brand-logos/car/avtovip_volkswagen.png","Volvo":"assets/img/brand-logos/car/avtovip_volvo.png","W Motors":"assets/img/brand-logos/car/avtovip_w_motors.png","Wanderer":"assets/img/brand-logos/car/avtovip_wanderer.jpg","Wartburg":"assets/img/brand-logos/car/avtovip_wartburg.png","Weltmeister":"assets/img/brand-logos/car/avtovip_weltmeister.png","Western Star":"assets/img/brand-logos/car/avtovip_western_star.png","Westfield":"assets/img/brand-logos/car/avtovip_westfield.png","Wey":"assets/img/brand-logos/car/avtovip_wey.png","Wiesmann":"assets/img/brand-logos/car/avtovip_wiesmann.png","Willys Overland":"assets/img/brand-logos/car/avtovip_willys_overland.png","Workhorse":"assets/img/brand-logos/car/avtovip_workhorse.png","Wuling":"assets/img/brand-logos/car/avtovip_wuling.png","Xiaomi":"assets/img/brand-logos/car/avtovip_xiaomi.svg","XPeng":"assets/img/brand-logos/car/avtovip_xpeng.svg","Yugo":"assets/img/brand-logos/car/avtovip_yugo.png","Yulon":"assets/img/brand-logos/car/avtovip_yulon.png","Yutong":"assets/img/brand-logos/car/avtovip_yutong.png","Zarooq Motors":"assets/img/brand-logos/car/avtovip_zarooq_motors.png","Zastava":"assets/img/brand-logos/car/avtovip_zastava.jpg","ZAZ":"assets/img/brand-logos/car/avtovip_zaz.png","Zeekr":"assets/img/brand-logos/car/avtovip_zeekr.svg","Zenos":"assets/img/brand-logos/car/avtovip_zenos.png","Zenvo":"assets/img/brand-logos/car/avtovip_zenvo.png","Zhongtong":"assets/img/brand-logos/car/avtovip_zhongtong.png","Zinoro":"assets/img/brand-logos/car/avtovip_zinoro.png","Zotye":"assets/img/brand-logos/car/avtovip_zotye.png","Škoda":"assets/img/brand-logos/car/avtovip_skoda.png","212":"assets/img/brand-logos/car/avtovip_212.png","Lynk & Co":"assets/img/brand-logos/car/avtovip_lynk_and_co.png","GAC":"assets/img/brand-logos/car/avtovip_gac_group.png","Willys":"assets/img/brand-logos/car/avtovip_willys_overland.png","Adler":"assets/img/brand-logos/car/avtovip_adler.png","Amphicar":"assets/img/brand-logos/car/avtovip_amphicar.png","Asia":"assets/img/brand-logos/car/avtovip_asia.png","Aurus":"assets/img/brand-logos/car/avtovip_aurus.png","Auto Union":"assets/img/brand-logos/car/avtovip_auto_union.png","Barkas":"assets/img/brand-logos/car/avtovip_barkas.png","Dodge Brothers":"assets/img/brand-logos/car/avtovip_dodge_brothers.png","DR":"assets/img/brand-logos/car/avtovip_dr.png","Skyworth":"assets/img/brand-logos/car/avtovip_skyworth.png","NSU":"assets/img/brand-logos/car/avtovip_nsu.png","Oakland":"assets/img/brand-logos/car/avtovip_oakland.png","Polski Fiat":"assets/img/brand-logos/car/avtovip_polski_fiat.png","Ravon":"assets/img/brand-logos/car/avtovip_ravon.png","Reo":"assets/img/brand-logos/car/avtovip_reo.png","Sachsenring":"assets/img/brand-logos/car/avtovip_sachsenring.png","Santana":"assets/img/brand-logos/car/avtovip_santana.png","Shineray":"assets/img/brand-logos/car/avtovip_shineray.png","Srt":"assets/img/brand-logos/car/avtovip_srt.png","Vm":"assets/img/brand-logos/car/avtovip_vm.png","Wolseley":"assets/img/brand-logos/car/avtovip_wolseley.png","Notin":"assets/img/brand-logos/car/avtovip_notin.png","Nash":"assets/img/brand-logos/car/avtovip_nash.png","Matra":"assets/img/brand-logos/car/avtovip_matra.png","Maruti Suzuki":"assets/img/brand-logos/car/avtovip_maruti_suzuki.png","Livan":"assets/img/brand-logos/car/avtovip_livan.png","Krismar":"assets/img/brand-logos/car/avtovip_krismar.png","Hotchkiss":"assets/img/brand-logos/car/avtovip_hotchkiss.png","Goliath":"assets/img/brand-logos/car/avtovip_goliath.png","Eunos":"assets/img/brand-logos/car/avtovip_eunos.png","Daimlerchrysler":"assets/img/brand-logos/car/avtovip_daimlerchrysler.png","American":"assets/img/brand-logos/car/avtovip_american.png"};
  // Verified alternate manufacturer names that share existing original logo files.
  Object.assign(AVTOVIP_CAR_LOGOS, {"GTA":"assets/img/brand-logos/car/avtovip_spania_gta.png","Hindustan":"assets/img/brand-logos/car/avtovip_hindustan_motors.png","Lixiang":"assets/img/brand-logos/car/avtovip_li_auto.png","Samsung":"assets/img/brand-logos/car/avtovip_renault_samsung.png","Iso Rivolta":"assets/img/brand-logos/car/avtovip_iso.png","Steyr-Puch":"assets/img/brand-logos/car/avtovip_puch.svg","Daimler Benz":"assets/img/brand-logos/car/avtovip_mercedes_benz.svg"});
  const avtovipLogoKey = value => String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const AVTOVIP_CAR_LOGOS_NORMALIZED = new Map(Object.entries(AVTOVIP_CAR_LOGOS).map(([name,path])=>[avtovipLogoKey(name),path]));
  function brandLogoCandidates(make){
    const snapshot=typeof make?.logo==='string'?make.logo:(make?.logo?.local_url||'');
    const mapped=AVTOVIP_CAR_LOGOS[make?.name]||AVTOVIP_CAR_LOGOS_NORMALIZED.get(avtovipLogoKey(make?.name));
    const valid=p=>typeof p==='string' && /^assets\/img\/brand-logos\/car\/avtovip_[a-z0-9_-]+\.(svg|png|jpe?g|webp)$/i.test(p);
    return [...new Set([snapshot,mapped].filter(valid))];
  }
  async function brandRail(container){
    if(!container)return; await ensureCatalogs();
    const makes=vehicleMakes.length?vehicleMakes:BRANDS.map(([name])=>({name,logo:null}));
    container.innerHTML=''; const track=document.createElement('div');track.className='brands-track';container.append(track);
    for(const make of makes){const b=document.createElement('button');b.className='brand-chip';b.type='button';b.dataset.brand=make.name;const logos=brandLogoCandidates(make);const fallback=(make.name||'?').split(/\s+/).map(x=>x[0]).join('').slice(0,3).toUpperCase();b.innerHTML=`<span class="brand-logo-box">${logos.length?`<img loading="lazy" decoding="async" src="${esc(logos[0])}" alt="${esc(make.name)}">`:''}<b>${esc(fallback)}</b></span><span>${esc(make.name)}</span>`;const img=b.querySelector('img');if(img){let i=0;img.addEventListener('error',()=>{i++;if(i<logos.length){img.src=logos[i]}else{img.remove();b.querySelector('.brand-logo-box')?.classList.add('fallback')}})}else b.querySelector('.brand-logo-box')?.classList.add('fallback');track.append(b)}
    container.classList.add('brands-scroll');
    /* Smooth, touch-friendly endless rail. A duplicated track removes the end jump,
       while requestAnimationFrame avoids the interval + scroll-behavior jitter on phones. */
    const original=[...track.children];
    original.forEach(node=>track.append(node.cloneNode(true)));
    // Cloned cards do not inherit addEventListener handlers. Handle image failures for clones too.
    track.addEventListener('error',event=>{
      const img=event.target;
      if(img?.tagName!=='IMG'||!img.closest('.brand-logo-box'))return;
      const box=img.closest('.brand-logo-box');
      img.remove();box.classList.add('fallback');
    },true);
    let paused=false,resumeTimer=0,lastTs=0,rafId=0;
    const halfWidth=()=>track.scrollWidth/2;
    const normalize=()=>{const half=halfWidth();if(!half)return;if(container.scrollLeft>=half)container.scrollLeft-=half;else if(container.scrollLeft<0)container.scrollLeft+=half};
    const tick=ts=>{
      if(!lastTs)lastTs=ts;
      const dt=Math.min(40,ts-lastTs);lastTs=ts;
      if(!paused&&!document.hidden&&container.isConnected&&container.scrollWidth>container.clientWidth+4){
        container.scrollLeft+=dt*0.024;
        normalize();
      }
      rafId=requestAnimationFrame(tick);
    };
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)rafId=requestAnimationFrame(tick);
    const pause=()=>{paused=true;clearTimeout(resumeTimer)};
    const resume=()=>{clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{paused=false;lastTs=performance.now()},850)};
    ['pointerdown','touchstart','wheel'].forEach(ev=>container.addEventListener(ev,pause,{passive:true}));
    ['pointerup','touchend','pointercancel','mouseleave'].forEach(ev=>container.addEventListener(ev,resume,{passive:true}));

    /* Desktop browsers do not natively drag an overflow rail with the mouse.
       Add mouse/pen drag only; touch stays fully native for smooth one-finger swiping. */
    let dragPointer=null,dragStartX=0,dragStartScroll=0,dragMoved=false,suppressClick=false;
    container.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'||e.button!==0)return;
      dragPointer=e.pointerId;dragStartX=e.clientX;dragStartScroll=container.scrollLeft;dragMoved=false;
      container.classList.add('is-mouse-dragging');
      /* Do not capture a normal desktop click. Pointer capture can retarget the
         final click to the rail itself, which made brand cards look unclickable.
         Capture only after the pointer has actually become a drag. */
    });
    container.addEventListener('pointermove',e=>{
      if(dragPointer!==e.pointerId)return;
      const dx=e.clientX-dragStartX;
      if(Math.abs(dx)>9){
        if(!dragMoved){dragMoved=true;try{container.setPointerCapture(e.pointerId)}catch{}}
        e.preventDefault();
      }
      if(dragMoved){container.scrollLeft=dragStartScroll-dx;normalize()}
    },{passive:false});
    const finishDrag=e=>{
      if(dragPointer===null||(e.pointerId!=null&&e.pointerId!==dragPointer))return;
      if(dragMoved){suppressClick=true;setTimeout(()=>{suppressClick=false},0)}
      try{if(e.pointerId!=null)container.releasePointerCapture(e.pointerId)}catch{}
      dragPointer=null;dragMoved=false;container.classList.remove('is-mouse-dragging');resume();
    };
    container.addEventListener('pointerup',finishDrag);
    container.addEventListener('pointercancel',finishDrag);
    container.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false}},true);
    container.addEventListener('scroll',()=>{if(paused)normalize()},{passive:true});
  }
  function fillSelectPairs(el,items,placeholder=t('all')){
    if(!el)return; const sorted=[...items].sort((a,b)=>byLocale(a.label,b.label)); el.innerHTML=`<option value="">${esc(staticText(placeholder))}</option>`+sorted.map(x=>`<option value="${esc(x.value)}">${esc(x.label)}</option>`).join('');
  }
  function fillDatalist(el,items){if(!el)return;const sorted=[...new Set(items)].sort(byLocale);el.innerHTML=sorted.map(x=>`<option value="${esc(x)}"></option>`).join('')}
  async function ensureCatalogs(){
    if(catalogLang!==lang){countryCatalog=[];catalogLang=lang;}
    if(intl&&!countryCatalog.length&&!vehicleMakes.length){
      [countryCatalog,vehicleMakes]=await Promise.all([intl.countries(lang),intl.makes(lang)]);return
    }
    if(!countryCatalog.length) countryCatalog=intl?await intl.countries(lang):[];
    if(!vehicleMakes.length) vehicleMakes=intl?await intl.makes(lang):BRANDS.map(([name])=>({id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name}));
  }
  async function populateCountries(...selects){
    await ensureCatalogs(); const items=countryCatalog.filter(c=>c.iso2!=='AM').map(c=>({value:c.iso2,label:`${c.emoji?c.emoji+' ':''}${c.displayName||intl?.countryName?.(c.iso2,lang,c.native||c.name)||c.native||c.name}`})).sort((a,b)=>byLocale(a.label,b.label));
    selects.filter(Boolean).forEach(el=>fillSelectPairs(el,items,'Hamısı'));
  }
  async function populateCurrencies(el,preferred='AZN'){
    await ensureCatalogs(); const blocked=new Set(['AMD']); const codes=[...new Set(countryCatalog.map(c=>c.currency).filter(Boolean).concat(['AZN','USD','EUR','RUB','TRY','GEL','CNY','KRW','AED','GBP','CAD','JPY','CHF','SEK','NOK','PLN','KZT','UZS']))].filter(x=>!blocked.has(x)&&intl.listingCurrencies.has(x)).sort(byLocale); fillSelect(el,codes,'Hamısı'); if(preferred&&[...el.options].some(o=>o.value===preferred))el.value=preferred;
  }
  async function populateMakes(select){
    await ensureCatalogs(); fillSelectPairs(select,vehicleMakes.map(m=>({value:m.name,label:m.name})),'Hamısı');
  }
  function makeIdByName(name){return vehicleMakes.find(m=>m.name===name)?.id||String(name||'').toLowerCase().replace(/[^a-z0-9]+/g,'-')}
  async function bindModelAutocomplete(makeSelect,input,list){
    if(!makeSelect||!input||!list)return;
    let sequence = 0;
    const load = async () => {
      const request = ++sequence;
      const make = makeSelect.value;
      const category = makeSelect.form?.elements.namedItem('vehicle_category')?.value || 'car';
      let names = [];
      if (make && intl) {
        if (category === 'car') names = (await intl.models(makeIdByName(make),lang)).map(model=>model.name);
        else names = (await intl.loadUnifiedCatalog())?.[category]?.[make] || [];
      }
      if (request === sequence) fillDatalist(list,[...names].sort(byLocale));
    };
    makeSelect.addEventListener('change',load);
    await load();
  }
  async function bindLocation(countryEl,stateEl,cityInput,cityList,{mirror=null,currencyEl=null,initialCountry=null}={}){
    if(!countryEl)return; await populateCountries(countryEl); const preferred=initialCountry ?? (localStorage.getItem('avtovip-country')||'AZ'); if([...countryEl.options].some(o=>o.value===preferred))countryEl.value=preferred;
    let cityNames=[]; let hierarchy=null; let locationRequest=0;
    const renderCities=(arr)=>{cityNames=(arr||[]).map(x=>typeof x==='string'?x:x.name).filter(Boolean);fillDatalist(cityList,cityNames)};
    const onCountry=async()=>{const request=++locationRequest;const iso=countryEl.value; if(iso)localStorage.setItem('avtovip-country',iso); if(mirror&&mirror.value!==iso)mirror.value=iso; const nextHierarchy=iso&&intl?await intl.countryHierarchy(iso,lang):null;if(request!==locationRequest)return;hierarchy=nextHierarchy;activeLocationData=hierarchy; const states=hierarchy?.states||[]; if(stateEl)fillSelectPairs(stateEl,states.map(st=>({value:st.name,label:`${st.native&&st.native!==st.name?st.native+' / ':''}${st.name}`})),'Hamısı'); const flat=iso&&intl?await intl.cities(iso,lang):CITIES; if(request!==locationRequest)return;renderCities(flat); if(currencyEl&&iso){await ensureCatalogs();if(request!==locationRequest)return;const cur=intl?.currencyForCountry?.(countryCatalog,iso);if(cur&&[...currencyEl.options].some(o=>o.value===cur))currencyEl.value=cur}}
    const onState=()=>{if(!stateEl)return;const st=(hierarchy?.states||[]).find(x=>x.name===stateEl.value);if(st?.cities?.length)renderCities(st.cities);};
    const loadLocation=()=>countryEl.avLocationReady=onCountry();
    countryEl.addEventListener('change',loadLocation); stateEl?.addEventListener('change',()=>{const hydrating=countryEl.closest('form')?.dataset.avHydrating==='1';if(cityInput&&!hydrating)cityInput.value='';onState()}); cityInput?.addEventListener('input',()=>{const q=cityInput.value.trim().toLocaleLowerCase();if(q.length<2)return;fillDatalist(cityList,cityNames.filter(x=>x.toLocaleLowerCase().includes(q)).slice(0,80))}); await loadLocation();
  }
  function fillColorSelect(el,placeholder='Seçin'){
    if(!el)return;
    el.innerHTML=`<option value="">${esc(staticText(placeholder))}</option>`+COLOR_OPTIONS.map(item=>`<option value="${esc(item.value)}">${esc(optionLabel(item))}</option>`).join('');
    if(el.dataset.colorReady==='1')return; el.dataset.colorReady='1'; el.classList.add('native-color-select');
    const wrap=document.createElement('div');wrap.className='color-picker';el.parentNode.insertBefore(wrap,el);wrap.append(el);
    const btn=document.createElement('button');btn.type='button';btn.className='color-picker-btn';wrap.append(btn);
    const menu=document.createElement('div');menu.className='color-picker-menu';menu.hidden=true;wrap.append(menu);
    const renderButton=()=>{const item=COLOR_OPTIONS.find(x=>x.value===el.value);btn.innerHTML=`<span class="color-swatch ${item?.value==='Ağ'||item?.value==='Mirvari ağ'?'light':''}" style="--sw:${item?.hex||'transparent'}"></span><span>${esc(item?optionLabel(item):staticText(placeholder))}</span><i class="fa-solid fa-chevron-down"></i>`};
    const renderMenu=()=>{menu.innerHTML=COLOR_OPTIONS.map(item=>`<button type="button" class="color-option ${el.value===item.value?'active':''}" data-value="${esc(item.value)}"><span class="color-swatch ${['Ağ','Mirvari ağ','Fil sümüyü'].includes(item.value)?'light':''}" style="--sw:${item.hex}"></span><span>${esc(optionLabel(item))}</span></button>`).join('')};
    btn.onclick=e=>{e.stopPropagation();renderMenu();menu.hidden=!menu.hidden};
    menu.onclick=e=>{const opt=e.target.closest('.color-option');if(!opt)return;el.value=opt.dataset.value;el.dispatchEvent(new Event('change',{bubbles:true}));menu.hidden=true};
    document.addEventListener('click',e=>{if(!wrap.contains(e.target))menu.hidden=true});
    el.addEventListener('change',renderButton);renderButton();
  }
  function renderEquipment(root,name='equipment'){
    if(!root)return;const items=[...EQUIPMENT_OPTIONS].sort((a,b)=>byLocale(optionLabel(a),optionLabel(b)));
    root.innerHTML=items.map(x=>`<label class="check-chip"><input type="checkbox" ${name?`name="${name}"`:''} value="${esc(x.value)}"><span>${esc(optionLabel(x))}</span></label>`).join('');
  }

  async function commonFormOptions(root=document,initialCountry=null){
    await populateMakes($('#brand',root)); await populateCurrencies($('#currency',root),'AZN'); fillSelect($('#bodyType',root),BODY_TYPES,'Seçin'); fillSelect($('#fuel',root),FUELS,'Seçin'); fillSelect($('#transmission',root),TRANSMISSIONS,'Seçin'); fillSelect($('#drivetrain',root),DRIVETRAINS,'Seçin'); fillColorSelect($('#color',root),'Seçin');
    await bindModelAutocomplete($('#brand',root),$('#model',root),$('#modelList',root)); await bindLocation($('#country',root),$('#state',root),$('#city',root),$('#cityList',root),{currencyEl:$('#currency',root),initialCountry});
    const eq=$('#equipmentGrid',root); renderEquipment(eq,'equipment');
  }

  function listingBadges(x){
    let out='';
    if(x.is_premium)out+='<span class="badge premium"><i class="fa-solid fa-gem"></i> PREMIUM</span>';
    else if(x.is_vip)out+='<span class="badge vip"><i class="fa-solid fa-crown"></i> VIP</span>';
    if(x.is_verified)out+='<span class="badge verified"><i class="fa-solid fa-circle-check"></i> VERIFIED</span>';
    if(x.is_credit)out+='<span class="badge listing-icon-badge listing-credit-badge" title="Kredit" aria-label="Kredit"><i class="fa-solid fa-hand-holding-dollar"></i></span>';
    if(x.is_barter)out+='<span class="badge listing-icon-badge listing-barter-badge" title="Barter" aria-label="Barter"><i class="fa-solid fa-right-left"></i></span>';
    return out;
  }
  function countryFlag(code){
    const iso=String(code||'').trim().toUpperCase();
    if(!/^[A-Z]{2}$/.test(iso))return '';
    return String.fromCodePoint(...[...iso].map(ch=>127397+ch.charCodeAt(0)));
  }
  function listingCard(x,favoriteSet=new Set()){
    const img=x.image_urls?.[0]||'assets/img/brand/icon-512.png'; const fav=favoriteSet.has(x.id); const cids=compareIds();
    const flag=countryFlag(x.country_code);
    const place=[x.city,x.state_name].filter(Boolean).join(', ')||x.country_code||'';
    const specs=intl?.SPEC_FIELDS[x.vehicle_category]?intl.specialistCardMeta(x,lang):[
      x.year||null,
      Number.isFinite(Number(x.mileage))?`${Number(x.mileage||0).toLocaleString(locale())} km`:null,
      x.engine_volume?`${x.engine_volume} L`:null,
      x.engine_power?`${x.engine_power} a.g.`:null,
      x.fuel||null,
      x.transmission||null,
      x.drivetrain||null,
      x.body_type||null
    ].filter(Boolean);
    const variant=[x.generation,x.trim].filter(Boolean).join(' • ');
    return `<article class="listing-card" data-listing="${x.id}">
      <a class="listing-photo" href="elan.html?id=${x.id}"><img loading="lazy" src="${esc(img)}" alt="${esc(x.title||`${x.brand} ${x.model}`)}"><div class="card-badges">${listingBadges(x)}</div></a>
      <button class="fav-btn ${fav?'active':''}" data-fav="${x.id}" title="${t('favorites')}"><i class="fa-${fav?'solid':'regular'} fa-heart"></i></button>
      <div class="listing-body">
        <div class="listing-price-row"><div class="listing-price">${money(x.price,x.currency)}</div>${x.is_new?`<span class="listing-condition">${esc(staticText('Yeni'))}</span>`:''}</div>
        <div class="listing-title">${esc(x.brand)} ${esc(x.model)}</div>
        ${variant?`<div class="listing-variant">${esc(variant)}</div>`:''}
        <div class="listing-meta">${specs.map(v=>`<span class="listing-meta-item">${esc(v)}</span>`).join('')}</div>
        <div class="listing-footer"><span class="listing-location">${x.country_code?`<img class="listing-country-flag-img" src="https://flagcdn.com/24x18/${esc(String(x.country_code).toLowerCase())}.png" alt="${esc(x.country_code)}" width="24" height="18" loading="lazy" decoding="async">`:''}<span>${esc(place)}</span></span><span class="listing-age">${relative(x.published_at||x.created_at)}</span></div>
        <div class="listing-card-actions"><button class="btn btn-outline btn-sm grow" data-compare="${x.id}"><i class="fa-solid fa-code-compare"></i><span>${cids.includes(x.id)?'✓':t('compare')}</span></button></div>
      </div></article>`;
  }
  async function favoriteSet(){ if(!currentUser)return new Set(); const {data}=await sb.from('favorites').select('listing_id').eq('user_id',currentUser.id); return new Set((data||[]).map(x=>x.listing_id)); }
  async function toggleFavorite(id,btn){
    if(!currentUser){location.href=`login.html?next=${encodeURIComponent(location.pathname.split('/').pop()+location.search)}`;return}
    const active=btn?.classList.contains('active');
    const q=active?sb.from('favorites').delete().eq('user_id',currentUser.id).eq('listing_id',id):sb.from('favorites').insert({user_id:currentUser.id,listing_id:id}); const {error}=await q; if(error){toast(error.message,'error');return}
    btn?.classList.toggle('active',!active); if(btn)btn.innerHTML=`<i class="fa-${active?'regular':'solid'} fa-heart"></i>`; toast(active?'Sevimlilərdən çıxarıldı':'Sevimlilərə əlavə edildi','success');
  }
  function toggleCompare(id){let ids=compareIds(); if(ids.includes(id))ids=ids.filter(x=>x!==id);else if(ids.length<4)ids.push(id);else{toast('Maksimum 4 avtomobil müqayisə oluna bilər.','info');return} setCompareIds(ids); toast(ids.includes(id)?'Müqayisəyə əlavə edildi':'Müqayisədən çıxarıldı','success');}
  function bindCardActions(root=document){
    root.addEventListener('click',e=>{const f=e.target.closest('[data-fav]');if(f){e.preventDefault();toggleFavorite(f.dataset.fav,f);return} const c=e.target.closest('[data-compare]');if(c){e.preventDefault();toggleCompare(c.dataset.compare);c.innerHTML=`<i class="fa-solid fa-code-compare"></i>${compareIds().includes(c.dataset.compare)?'✓':t('compare')}`;return}const card=e.target.closest('article.listing-card[data-listing]');if(card&&!e.target.closest('a,button,input,select,textarea,[role=button],[contenteditable]')){const link=card.querySelector('a.listing-photo[href]');if(link)location.href=link.href}});
  }

  let smartSearchText='';
  let smartSearchTimer=0;
  const SMART_STOPWORDS=new Set([
    'bir','ve','və','ile','ilə','ucun','üçün','olan','olsun','istəyirəm','isteyirem','axtarıram','axtariram','tap','goster','göstər','mene','mənə',
    'car','vehicle','with','for','the','a','an','show','find','want','looking','please',
    'машина','авто','автомобиль','с','для','и','покажи','найди','хочу',
    'araba','araç','otomobil','ve','ile','için','göster','bul','istiyorum',
    'მანქანა','ავტომობილი','და','მინდა','მაჩვენე'
  ]);
  function smartFold(v){return String(v||'').toLocaleLowerCase('az').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ə/g,'e').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ğ/g,'g').replace(/ş/g,'s').replace(/ç/g,'c')}
  function smartNum(raw,unit=''){
    let n=Number(String(raw||'').replace(/\s/g,'').replace(',','.'));if(!Number.isFinite(n))return 0;
    if(/^(?:k|min|тыс|тысяч|bin)$/i.test(unit)||(/^[0-9]+(?:[.,][0-9]+)?$/.test(String(raw||''))&&n>0&&n<1000))n*=1000;
    return Math.round(n);
  }
  function parseSmart(text){
    const raw=String(text||'').trim(); const s=smartFold(raw); const f={};
    const makes=(vehicleMakes.length?vehicleMakes.map(x=>x.name):BRANDS.map(x=>x[0]));
    const brand=makes.find(b=>{const n=smartFold(b).replace('mercedes-benz','mercedes');return n&&s.includes(n)}); if(brand)f.brand=brand;
    let m=s.match(/(?:maks(?:imum)?|max|qeder|qədər|alti|altı|under|up to|до|altinda|altında|kadar)\s*([0-9]+(?:[.,][0-9]+)?)\s*(min|k|тыс|тысяч|bin)?/i)
      ||s.match(/([0-9]+(?:[.,][0-9]+)?)\s*(min|k|тыс|тысяч|bin)?\s*(?:manat|azn|₼|usd|dollar|eur|euro|руб|rubl|tl|try|gel)?\s*(?:qeder|qədər|alti|altı|under|up to|до|altinda|altında|kadar)/i);
    if(m)f.priceMax=smartNum(m[1],m[2]);
    m=s.match(/(?:minimum|min|en azi|ən azı|from|от|ustunde|üstündə|yuxari|yuxarı)\s*([0-9]+(?:[.,][0-9]+)?)\s*(min|k|тыс|тысяч|bin)?/i);
    if(m)f.priceMin=smartNum(m[1],m[2]);
    m=s.match(/(19\d{2}|20\d{2})\s*(?:-?den|-?dan|sonra|yuxari|yuxarı|\+|after|newer|от|sonrasi|sonrası)/i); if(m)f.yearMin=Number(m[1]);
    m=s.match(/(?:qeder|qədər|before|до)\s*(19\d{2}|20\d{2})/i)||s.match(/(19\d{2}|20\d{2})\s*(?:-?e|-?a|qeder|qədər|before|до)/i); if(m)f.yearMax=Number(m[1]);
    m=s.match(/(?:yurus|yürüş|km|kilometr|mileage|пробег)\D{0,12}([0-9]+(?:[.,][0-9]+)?)\s*(min|k|тыс|bin)?\s*(?:qeder|qədər|alti|altı|under|до)?/i);if(m)f.mileageMax=smartNum(m[1],m[2]);
    if(/avtomat|automatic|auto transmission|автомат|otomatik/.test(s))f.transmission='Avtomat'; else if(/mexanik|manual|механик|manuel/.test(s))f.transmission='Mexaniki';
    const colors=[['Ağ',/\b(ag|white|beyaz|бел(?:ый|ая)?|თეთრი)\b/],['Qara',/\b(qara|black|siyah|черн\w*|შავი)\b/],['Boz',/\b(boz|gray|grey|gri|сер\w*|ნაცრისფერი)\b/],['Qırmızı',/\b(qirmizi|red|kirmizi|красн\w*|წითელი)\b/],['Göy',/\b(goy|blue|mavi|син\w*|ლურჯი)\b/],['Yaşıl',/\b(yasil|green|yesil|зелен\w*|მწვანე)\b/],['Gümüşü',/\b(gumusu|silver|gumus|серебр\w*|ვერცხლისფერი)\b/]];
    for(const [val,re] of colors)if(re.test(s)){f.color=val;break}
    if(/suv|cip|jeep|offroad|crossover|кроссов|внедорож|джип/.test(s))f.body='SUV'; else if(/sedan|седан/.test(s))f.body='Sedan'; else if(/hetc|hatch|хэтч/.test(s))f.body='Hetçbek'; else if(/kupe|coupe|купе/.test(s))f.body='Kupe'; else if(/pikap|pickup|пикап/.test(s))f.body='Pikap';
    if(/kredit|credit|кредит/.test(s))f.credit=true; if(/barter|trade[ -]?in|обмен|takas/.test(s))f.barter=true;
    if(/elektr|electric|ev\b|электр/.test(s))f.fuel='Elektro'; else if(/plug[ -]?in|phev/.test(s))f.fuel='Plug-in Hibrid'; else if(/hibrid|hybrid|гибрид/.test(s))f.fuel='Hibrid'; else if(/dizel|diesel|дизел/.test(s))f.fuel='Dizel'; else if(/benzin|petrol|gasoline|бензин/.test(s))f.fuel='Benzin';
    if(/tam oturucu|tam cekis|awd|4wd|4x4|полный привод/.test(s))f.drivetrain='Tam'; else if(/on oturucu|front wheel|fwd|передний привод/.test(s))f.drivetrain='Ön'; else if(/arxa oturucu|rear wheel|rwd|задний привод/.test(s))f.drivetrain='Arxa';
    if(/yeni|new|нов(?:ый|ая)|sifir|sıfır/.test(s))f.condition='new'; else if(/islenmis|işlənmiş|used|б\/у|подержан/.test(s))f.condition='used';
    const consumed=[];
    if(brand)consumed.push(smartFold(brand),smartFold(brand).replace('mercedes-benz','mercedes'));
    const genericPatterns=[/\b(avtomat|automatic|auto transmission|автомат|otomatik|mexanik|manual|механик|manuel)\b/g,/\b(kredit|credit|кредит|barter|trade[ -]?in|обмен|takas)\b/g,/\b(elektr\w*|electric|ev|hibrid\w*|hybrid|plug[ -]?in|phev|dizel|diesel|benzin|petrol|gasoline)\b/g,/\b(suv|cip|jeep|offroad|crossover|sedan|hetc\w*|hatch\w*|kupe|coupe|pikap|pickup)\b/g,/\b(ag|white|beyaz|qara|black|siyah|boz|gray|grey|gri|qirmizi|red|kirmizi|goy|blue|mavi|yasil|green|yesil|gumusu|silver|gumus)\b/g,/\b(azn|manat|usd|dollar|eur|euro|rub|rubl|try|tl|gel|min|bin|k)\b/g,/\b(19\d{2}|20\d{2}|\d+(?:[.,]\d+)?)\b/g];
    let free=s;for(const c of consumed)if(c)free=free.replaceAll(c,' ');for(const re of genericPatterns)free=free.replace(re,' ');
    f.tokens=[...new Set(free.split(/[^a-z0-9\p{L}]+/u).map(x=>x.trim()).filter(x=>x.length>1&&!SMART_STOPWORDS.has(x)))].slice(0,6);
    return f;
  }
  function smartMessage(f){
    const n=Object.entries(f).filter(([k,v])=>k!=='tokens'&&(Array.isArray(v)?v.length:v!==undefined&&v!==null&&v!==false&&v!=='')).length+(f.tokens?.length||0);
    const msgs={az:n?`${n} axtarış şərti tanındı. Nəticələr avtomatik süzülür.`:'Yazdıqca elanlar avtomatik süzülür.',en:n?`${n} search conditions recognized. Results are filtering automatically.`:'Listings filter automatically as you type.',ru:n?`Распознано условий: ${n}. Результаты фильтруются автоматически.`:'Объявления фильтруются по мере ввода.',tr:n?`${n} arama koşulu tanındı. Sonuçlar otomatik filtreleniyor.`:'Yazdıkça ilanlar otomatik filtrelenir.',ka:n?`ამოცნობილია ${n} საძიებო პირობა. შედეგები ავტომატურად იფილტრება.`:'ჩანაწერისას განცხადებები ავტომატურად იფილტრება.'};
    return msgs[lang]||msgs.en;
  }
  function scheduleSmartSearch(immediate=false){clearTimeout(smartSearchTimer);const run=()=>{smartSearchText=$('#smartSearchInput')?.value?.trim()||'';const out=$('#smartSearchResult');if(out)out.textContent=smartSearchText?smartMessage(parseSmart(smartSearchText)):'';loadHomeListings()};if(immediate)run();else smartSearchTimer=setTimeout(run,220)}
  async function initHome(){
    const profileCountry = String(currentProfile?.country_code || '').toUpperCase();
    if (profileCountry) localStorage.setItem('avtovip-country', profileCountry);
    $('#filterPanel').dataset.profileCountry=profileCountry;
    const storyLoad = loadStories().catch(error => console.warn('[AvtoVIP Stories]',error.message));
    await brandRail($('#brandsRail')); await ensureCatalogs(); await populateMakes($('#filterBrand')); await populateCurrencies($('#filterCurrency'),''); fillSelect($('#filterFuel'),FUELS); fillSelect($('#filterTransmission'),TRANSMISSIONS); fillSelect($('#filterDrivetrain'),DRIVETRAINS); fillColorSelect($('#filterColor'),'Hamısı'); fillSelect($('#filterBody'),BODY_TYPES);
    const eq=$('#filterEquipmentGrid'); renderEquipment(eq,'');
    await populateCountries($('#filterCountry'),$('#filterCountryAdvanced'));
    const pref=localStorage.getItem('avtovip-country')||'';
    if(pref){if($('#filterCountry'))$('#filterCountry').value=pref;if($('#filterCountryAdvanced'))$('#filterCountryAdvanced').value=pref}
    await bindLocation($('#filterCountryAdvanced'),$('#filterState'),$('#filterCityAdvanced'),$('#filterCityAdvancedList'),{mirror:$('#filterCountry')});
    /* Apply the saved country as the initial filter, but preserve the user's
       ability to select another country or clear the selection. */
    if($('#filterCountry'))$('#filterCountry').value=pref;
    if($('#filterCountryAdvanced'))$('#filterCountryAdvanced').value=pref;
    if($('#filterState'))$('#filterState').value='';
    if($('#filterCity'))$('#filterCity').value='';
    if($('#filterCityAdvanced'))$('#filterCityAdvanced').value='';
    if($('#filterCountry'))$('#filterCountry').addEventListener('change',async()=>{const iso=$('#filterCountry').value;if($('#filterCountryAdvanced')){$('#filterCountryAdvanced').value=iso;$('#filterCountryAdvanced').dispatchEvent(new Event('change'))}const cities=iso&&intl?await intl.cities(iso,lang):CITIES;fillDatalist($('#filterCityList'),cities)});
    $('#filterCity')?.addEventListener('input',async()=>{const iso=$('#filterCountry')?.value;if(!iso)return;const cities=await intl.cities(iso,lang);const q=$('#filterCity').value.toLocaleLowerCase();fillDatalist($('#filterCityList'),cities.filter(x=>x.toLocaleLowerCase().includes(q)).slice(0,80))});
    await bindModelAutocomplete($('#filterBrand'),$('#filterModel'),$('#filterModelList'));
    $('#brandsRail')?.addEventListener('click',e=>{
      const b=e.target.closest('[data-brand]'); if(!b)return;
      const select=$('#filterBrand'); if(!select)return;
      const brand=b.dataset.brand||'';
      const same=select.value===brand;
      select.value=same?'':([...select.options].some(o=>o.value===brand)?brand:'');
      $$('.brand-chip').forEach(x=>x.classList.toggle('active',!same&&x.dataset.brand===brand));
      select.dispatchEvent(new Event('change',{bubbles:true}));
      loadHomeListings();
    });
    const adv=$('#advancedFilters'),toggle=$('#toggleAdvanced');
    const savedOpen=localStorage.getItem('avtovip-filter-open')==='1'; if(adv)adv.classList.toggle('open',savedOpen); if(toggle)toggle.setAttribute('aria-expanded',String(savedOpen));
    toggle?.addEventListener('click',()=>{const open=!adv?.classList.contains('open');adv?.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open));localStorage.setItem('avtovip-filter-open',open?'1':'0')});
    // Non-car search must execute a real server-side query. The category rail
    // emits filters but does not itself own Supabase credentials or render cards.
    let categoryRequestId=0;
    const loadCategoryListings=async({category,filters={},vipOnly=false}={})=>{
      if(!['motorcycle','watercraft','aircraft','agriculture','construction','commercial','caravan'].includes(category))return;
      const grid=$('#listingsGrid');if(!grid)return;
      const requestId=++categoryRequestId;
      grid.dataset.categoryPending=category;
      const text=v=>String(v??'').trim();
      let q=sb.from('av_cards').select('*').eq('status','approved').eq('vehicle_category',category);
      if(text(filters.make))q=filterListingBrand(q,category,text(filters.make));
      if(category==='aircraft'&&intl.canonicalBrand(category,text(filters.make))==='De Havilland Canada'&&text(filters.model)==='Dash 8-400'){
        q=q.in('model',['Dash 8-400','Canada DHC-8-400 Dash 8Q']);
      }else if(text(filters.model))q=q.ilike('model',`%${text(filters.model).replace(/[%,()]/g,'')}%`);
      if(text(filters.country))q=q.eq('country_code',text(filters.country));
      if(text(filters.region))q=q.eq('state_name',text(filters.region));
      if(text(filters.district))q=q.ilike('district',`%${text(filters.district).replace(/[%,()]/g,'')}%`);
      if(text(filters.city))q=q.ilike('city',`%${text(filters.city).replace(/[%,()]/g,'')}%`);
      for(const [field,column] of [['priceMin','price'],['yearMin','year']]){
        const n=Number(filters[field]);if(text(filters[field])&&Number.isFinite(n)&&n>=0)q=q.gte(column,n);
      }
      for(const [field,column] of [['priceMax','price'],['yearMax','year']]){
        const n=Number(filters[field]);if(text(filters[field])&&Number.isFinite(n)&&n>=0)q=q.lte(column,n);
      }
      if(text(filters.vehicle_type))q=q.contains('vehicle_specs',{vehicle_type:text(filters.vehicle_type)});
      for (const key of intl.SPEC_FIELDS[category] || []) {
        for (const [bound,operator] of [['min','gte'],['max','lte']]) {
          const raw = text(filters[bound+'_'+key]);
          const value = Number(raw);
          if (raw && Number.isFinite(value) && value >= 0) q=q.filter(`vehicle_specs->${key}`,operator,String(value));
        }
      }
      for (const feature of intl.CATEGORY_EXTRAS[category] || []) {
        if (!filters['feature_'+feature]) continue;
        if (feature === 'Kredit') q=q.eq('is_credit',true);
        else if (feature === 'Barter') q=q.eq('is_barter',true);
        else q=q.contains('equipment',[feature]);
      }
      if(filters.condition==='new')q=q.eq('is_new',true);
      if(filters.condition==='used')q=q.eq('is_new',false);
      if(vipOnly)q=q.eq('is_vip',true);
      q=q.order('is_premium',{ascending:false}).order('is_vip',{ascending:false}).order('published_at',{ascending:false}).limit(60);
      const [{data,error},favs]=await Promise.all([q,favoriteSet()]);
      if(requestId!==categoryRequestId||grid.dataset.categoryPending!==category)return;
      grid.innerHTML=error?`<div class="empty-state">${esc(error.message)}</div>`:
        (data||[]).length?data.map(x=>listingCard(x,favs)).join(''):`<div class="empty-state">${t('empty')}</div>`;
      const count=$('#resultCount');if(count)count.textContent=`${(data||[]).length} elan`;
      grid.dataset.ready='1';
    };
    document.addEventListener('avtovip:category-changed',e=>{
      if(e.detail?.category!=='car')loadCategoryListings({category:e.detail.category,filters:{country:e.detail.country ?? profileCountry}});
    });
    document.addEventListener('avtovip:category-search',e=>loadCategoryListings(e.detail||{}));
    document.addEventListener('avtovip:category-car',()=>{categoryRequestId++;const grid=$('#listingsGrid');if(grid){grid.dataset.ready='0';loadHomeListings()}});
    $('#applyFilters')?.addEventListener('click',loadHomeListings); $('#resetFilters')?.addEventListener('click',()=>{ $$('#filterPanel input,#filterPanel select').forEach(x=>{if(x.type==='checkbox')x.checked=false;else x.value=''}); $('#vipOnly').dataset.on='0';$('#vipOnly').classList.remove('btn-gold');loadHomeListings() });
    $('#vipOnly')?.addEventListener('click',e=>{e.currentTarget.classList.toggle('btn-gold');e.currentTarget.dataset.on=e.currentTarget.dataset.on==='1'?'0':'1';loadHomeListings()});
    let filterTimer=0;const scheduleFilter=()=>{clearTimeout(filterTimer);filterTimer=setTimeout(loadHomeListings,260)};$('#filterPanel')?.addEventListener('change',e=>{if(e.target.closest('#toggleAdvanced,#applyFilters,#resetFilters,#vipOnly'))return;scheduleFilter()});$('#filterPanel')?.addEventListener('input',e=>{if(['INPUT'].includes(e.target.tagName)&&['search','number','text'].includes(e.target.type))scheduleFilter()});
    $('#sortListings')?.addEventListener('change',loadHomeListings);
    $('#smartSearchBtn')?.addEventListener('click',()=>scheduleSmartSearch(true));
    $('#smartSearchInput')?.addEventListener('input',()=>scheduleSmartSearch(false));
    $('#smartSearchInput')?.addEventListener('search',()=>scheduleSmartSearch(true));
    $('#smartSearchInput')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();scheduleSmartSearch(true)}}); initVoice();
    bindCardActions($('#listingsGrid')||document);
    document.dispatchEvent(new Event('avtovip:category-filters-ready'));
    await Promise.all([storyLoad, loadHomeListings()]);
  }
  function applySmartSearch(text){
    const input=$('#smartSearchInput');if(input&&input.value!==text)input.value=text||'';smartSearchText=String(text||'').trim();
    const out=$('#smartSearchResult');if(out)out.textContent=smartSearchText?smartMessage(parseSmart(smartSearchText)):'';loadHomeListings();
  }
  function initVoice(){
    const btn=$('#voiceBtn'); if(!btn)return; const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){btn.disabled=true;btn.title=runtimeText('Bu brauzerdə səsli axtarış dəstəklənmir');return}
    const rec=new SR();rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=3;
    const setRecognitionLanguage=()=>{rec.lang=({az:'az-AZ',en:'en-US',ru:'ru-RU',tr:'tr-TR',ka:'ka-GE'})[lang]||navigator.language||'az-AZ'};setRecognitionLanguage();
    window.addEventListener('avtovip:language',setRecognitionLanguage);
    btn.addEventListener('click',()=>{try{setRecognitionLanguage();rec.start();btn.classList.add('is-listening')}catch{}});
    rec.onresult=e=>{let transcript='';let finalText='';for(let i=e.resultIndex;i<e.results.length;i++){const part=e.results[i][0]?.transcript||'';transcript+=part;if(e.results[i].isFinal)finalText+=part}const input=$('#smartSearchInput');if(input)input.value=(finalText||transcript).trim();if(finalText.trim())applySmartSearch(finalText.trim())};
    rec.onend=()=>{btn.classList.remove('is-listening');const val=$('#smartSearchInput')?.value?.trim();if(val)applySmartSearch(val)};
    rec.onerror=e=>{btn.classList.remove('is-listening');if(e.error!=='aborted'&&e.error!=='no-speech')toast(runtimeText('Səs tanınmadı. Yenidən cəhd edin.'),'error')};
  }
  let homeListingsRequestId=0;
  async function loadHomeListings(){
    const grid=$('#listingsGrid');if(!grid)return;
    const requestId=++homeListingsRequestId;
    /* Keep already rendered cards in place during background/filter refreshes.
       This removes the repeated card -> skeleton -> card flashing on PWA refresh. */
    if(grid.dataset.ready!=='1')grid.innerHTML='<div class="skeleton listing-card"></div><div class="skeleton listing-card"></div><div class="skeleton listing-card"></div>';
    let q=sb.from('av_cards').select('*').eq('status','approved').eq('vehicle_category','car'); const v=id=>$(id)?.value?.trim()||'';
    const smart=smartSearchText?parseSmart(smartSearchText):null;
    const country=v('#filterCountry')||v('#filterCountryAdvanced'),city=v('#filterCity')||v('#filterCityAdvanced');
    if(smart){
      if(smart.brand)q=filterListingBrand(q,'car',smart.brand);if(smart.priceMin)q=q.gte('price',smart.priceMin);if(smart.priceMax)q=q.lte('price',smart.priceMax);if(smart.yearMin)q=q.gte('year',smart.yearMin);if(smart.yearMax)q=q.lte('year',smart.yearMax);if(smart.mileageMax)q=q.lte('mileage',smart.mileageMax);
      if(smart.color)q=q.eq('color',smart.color);if(smart.fuel)q=q.eq('fuel',smart.fuel);if(smart.drivetrain)q=q.eq('drivetrain',smart.drivetrain);if(smart.credit)q=q.eq('is_credit',true);if(smart.barter)q=q.eq('is_barter',true);if(smart.condition==='new')q=q.eq('is_new',true);if(smart.condition==='used')q=q.eq('is_new',false);
      if(smart.transmission)q=q.ilike('transmission',`${smart.transmission}%`);if(smart.body)q=q.ilike('body_type',`%${smart.body}%`);
      const searchable=['brand','model','generation','trim','city','state_name','district','market_origin','vin','description','fuel','transmission','drivetrain','body_type','color'];
      for(const token of smart.tokens||[]){const safe=String(token).replace(/[(),.*%]/g,'').trim();if(safe)q=q.or(searchable.map(col=>`${col}.ilike.%${safe}%`).join(','))}
    }
    if(v('#filterBrand'))q=filterListingBrand(q,'car',v('#filterBrand')); if(v('#filterModel'))q=q.ilike('model',`%${v('#filterModel')}%`); if(country)q=q.eq('country_code',country); if(v('#filterState'))q=q.eq('state_name',v('#filterState')); if(city)q=q.ilike('city',city); if(v('#filterDistrict'))q=q.ilike('district',`%${v('#filterDistrict')}%`); if(v('#filterCurrency'))q=q.eq('currency',v('#filterCurrency'));
    if(v('#filterFuel'))q=q.eq('fuel',v('#filterFuel')); if(v('#filterTransmission'))q=q.eq('transmission',v('#filterTransmission')); if(v('#filterDrivetrain'))q=q.eq('drivetrain',v('#filterDrivetrain')); if(v('#filterColor'))q=q.eq('color',v('#filterColor')); if(v('#filterBody'))q=q.eq('body_type',v('#filterBody'));
    if(v('#filterGeneration'))q=q.ilike('generation',`%${v('#filterGeneration')}%`);if(v('#filterTrim'))q=q.ilike('trim',`%${v('#filterTrim')}%`);if(v('#filterMarketOrigin'))q=q.ilike('market_origin',`%${v('#filterMarketOrigin')}%`);if(v('#filterVin'))q=q.ilike('vin',`%${v('#filterVin').toUpperCase()}%`);
    if(v('#filterPriceMin'))q=q.gte('price',Number(v('#filterPriceMin')));if(v('#filterPriceMax'))q=q.lte('price',Number(v('#filterPriceMax')));if(v('#filterYearMin'))q=q.gte('year',Number(v('#filterYearMin')));if(v('#filterYearMax'))q=q.lte('year',Number(v('#filterYearMax')));if(v('#filterMileageMin'))q=q.gte('mileage',Number(v('#filterMileageMin')));if(v('#filterMileageMax'))q=q.lte('mileage',Number(v('#filterMileageMax')));if(v('#filterEngineMin'))q=q.gte('engine_volume',Number(v('#filterEngineMin')));if(v('#filterEngineMax'))q=q.lte('engine_volume',Number(v('#filterEngineMax')));if(v('#filterPowerMin'))q=q.gte('engine_power',Number(v('#filterPowerMin')));if(v('#filterPowerMax'))q=q.lte('engine_power',Number(v('#filterPowerMax')));if(v('#filterSeatsMin'))q=q.gte('seats',Number(v('#filterSeatsMin')));if(v('#filterSeatsMax'))q=q.lte('seats',Number(v('#filterSeatsMax')));if(v('#filterOwnersMax'))q=q.lte('owners_count',Number(v('#filterOwnersMax')));
    if(v('#filterCondition')==='new')q=q.eq('is_new',true);if(v('#filterCondition')==='used')q=q.eq('is_new',false);if($('#filterCredit')?.checked)q=q.eq('is_credit',true);if($('#filterBarter')?.checked)q=q.eq('is_barter',true);if($('#filterDamage')?.checked)q=q.eq('has_accident',true);if($('#filterPainted')?.checked)q=q.eq('is_painted',true);if($('#vipOnly')?.dataset.on==='1')q=q.eq('is_vip',true);
    const selectedEq=$$('#filterEquipmentGrid input:checked').map(x=>x.value);if(selectedEq.length)q=q.contains('equipment',selectedEq);
    const sort=v('#sortListings'); if(sort==='price-asc')q=q.order('price',{ascending:true});else if(sort==='price-desc')q=q.order('price',{ascending:false});else if(sort==='year-desc')q=q.order('year',{ascending:false});else if(sort==='mileage-asc')q=q.order('mileage',{ascending:true});else q=q.order('is_premium',{ascending:false}).order('is_vip',{ascending:false}).order('published_at',{ascending:false}); q=q.limit(100);
    const [{data,error},favs]=await Promise.all([q,favoriteSet()]);
    if(requestId!==homeListingsRequestId||document.getElementById('listingsGrid')?.dataset.categoryPending)return;
    if(error){grid.innerHTML=`<div class="empty-state">${esc(error.message)}</div>`;grid.dataset.ready='1';return}
    $('#resultCount')&&($('#resultCount').textContent=`${(data||[]).length} ${lang==='ru'?'объявл.':lang==='en'?'ads':lang==='tr'?'ilan':lang==='ka'?'განცხადება':'elan'}`);
    grid.innerHTML=(data||[]).length?(data||[]).map(x=>listingCard(x,favs)).join(''):`<div class="empty-state">${t('empty')}</div>`;
    grid.dataset.ready='1';
  }
  async function getStoryViewCount(storyId){
    try{const r=await sb.rpc('get_story_view_count',{p_story_id:storyId});if(!r.error&&Number.isFinite(Number(r.data)))return Number(r.data)}catch{}
    try{const r=await sb.from('story_views').select('id',{count:'exact',head:true}).eq('story_id',storyId);return Number(r.count||0)}catch{return 0}
  }
  async function loadStories(){
    const rail=$('#storiesRail');if(!rail)return;
    /* Expired story rows + media are cleaned server-side. Failure must never block the home rail. */
    /* Expiry is filtered by expires_at; scheduled Worker performs server-side cleanup. */
    const {data,error}=await sb.from('stories').select('id,user_id,listing_id,media_url,media_type,caption,expires_at').eq('status','active').gt('expires_at',new Date().toISOString()).order('active_at',{ascending:false}).limit(300); if(error){console.warn(error.message);return}
    const active=(data||[]).filter(storyActive);
    const userIds=[...new Set(active.map(row=>row.user_id))];
    const locked=!currentUser;
    const [profileResult,guestResult]=await Promise.all([
      userIds.length?sb.from('av_people').select('id,name,surname,avatar_url,membership_tier,is_verified,country_code').in('id',userIds):{data:[]},
      locked&&active.length?sb.from('story_guest_previews').select('story_id,preview').in('story_id',active.map(row=>row.id)):{data:[]}
    ]);
    const profiles=Object.fromEntries((profileResult.data||[]).map(row=>[row.id,row]));
    const storyCountry=String(localStorage.getItem('avtovip-country')||'').toUpperCase();
    const visibleStories=active.filter(row=>storyActive(row)&&(!storyCountry||String(profiles[row.user_id]?.country_code||'').toUpperCase()===storyCountry));
    if(locked&&visibleStories.length){
      const previews=guestResult.data;
      const byId=new Map((previews||[]).map(row=>[row.story_id,row.preview]));
      await Promise.all(visibleStories.map(async row=>{
        const preview=byId.get(row.id);
        if(guestPreviewSafe(preview)&&(row.media_type!=='video'||await validateVideoPoster(preview).catch(()=>false)))row.guestPreview=preview;
      }));
    }
    const add=`<a class="story-item story-add" href="hekaye-ver.html"><div class="story-ring"><div class="story-ring-inner"><i class="fa-solid fa-plus"></i></div></div><span>${t('addStory')}</span></a>`;
    rail.innerHTML = add + visibleStories.map(story => {
      const rawCaption = String(story.caption || '').trim();
      const title = rawCaption.length > 22 ? rawCaption.slice(0,22).trimEnd()+'…' : rawCaption || 'Avto Hekayə';
      return `<button class="story-item" type="button" data-story="${esc(story.id)}" ${locked?'disabled aria-disabled="true"':''}><div class="story-ring"><div class="story-ring-inner">${window.AvtoVIPStoryThumb(story, profiles[story.user_id]?.avatar_url,locked)}</div><span class="story-rail-views"><i class="fa-regular fa-eye"></i><span data-story-views></span></span></div><span title="${esc(rawCaption || title)}">${esc(title)}</span></button>`;
    }).join('');
    const storyButtons = new Map([...rail.querySelectorAll('[data-story]')].map(button => [button.dataset.story, button]));
    window.AvtoVIPHydrateStoryPreviews(rail,5);
    const scheduleExpiry = window.AvtoVIPStoryExpiry(() => visibleStories, () => {
      for (let index = visibleStories.length - 1; index >= 0; index--) {
        const story = visibleStories[index];
        if (storyActive(story)) continue;
        storyButtons.get(story.id)?.remove();
        storyButtons.delete(story.id);
        releaseStoryMedia(story.media_url);
        visibleStories.splice(index, 1);
      }
    });
    scheduleExpiry();
    rail.onclick = event => {
      const story = visibleStories.find(row => row.id === event.target.closest('[data-story]')?.dataset.story);
      if (story && storyActive(story)) openStory(story, profiles[story.user_id], visibleStories, profiles);
    };
    const counts = await db.storyViewCounts(visibleStories.map(story => story.id), getStoryViewCount);
    for (const [id, button] of storyButtons) button.querySelector('[data-story-views]').textContent = counts.get(id) || 0;
  }
  let storyOpening=0;
  const viewedStoryVideos=new Set();
  function retainViewedStoryVideo(url){
    if(!privateMediaPattern.test(url))return;
    viewedStoryVideos.delete(url);
    viewedStoryVideos.add(url);
    if(viewedStoryVideos.size>3){
      const oldest=viewedStoryVideos.values().next().value;
      viewedStoryVideos.delete(oldest);
      if(!warmStoryVideos.has(oldest))releasePrivateMedia(oldest);
    }
  }
  function waitForStoryPixels(media,event){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>finish(false),15000);
      const ready=()=>finish(true);
      const failed=()=>finish(false);
      function finish(ok){
        clearTimeout(timer);
        media.removeEventListener(event,ready);
        media.removeEventListener('error',failed);
        if(ok)resolve();else reject(new Error('Story media unavailable'));
      }
      media.addEventListener(event,ready);
      media.addEventListener('error',failed);
      if(media.tagName==='VIDEO'?media.readyState>=2:media.complete&&media.naturalWidth)ready();
    });
  }
  function prepareStoryMedia(story,media){
    return (async()=>{
      const generation=storySessionGeneration;
      const source=await resolvePrivateMedia(story.media_url);
      if(media.dataset.storyDiscarded||generation!==storySessionGeneration||!storyActive(story))throw new Error('Story no longer active');
      const video=media.tagName==='VIDEO';
      if(video)media.preload='auto';
      media.src=source;
      await waitForStoryPixels(media,video?'loadeddata':'load');
    })();
  }
  function prepareNearbyStories(list,id){
    const index=list.findIndex(row=>row.id===id);
    const neighbors=new Map();
    if(index<0)return neighbors;
    for(const row of [list[index+1],list[index-1]]){
      if(!row||!storyActive(row))continue;
      const video=row.media_type==='video';
      const media=document.createElement(video?'video':'img');
      media.className='story-media';
      if(video){
        media.muted=true;
        media.playsInline=true;
      }else media.alt='';
      const ready=prepareStoryMedia(row,media);
      ready.catch(()=>neighbors.delete(row.id));
      neighbors.set(row.id,{media,ready,url:row.media_url});
    }
    return neighbors;
  }
  function animateStoryTurn(outgoing,incoming,direction){
    const oldFace=outgoing.querySelector('.story-shell');
    const newFace=incoming.querySelector('.story-shell');
    if(!oldFace?.animate||!newFace?.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){
      outgoing.remove();
      return null;
    }
    const side=direction>0?1:-1;
    const turn={duration:205,easing:'cubic-bezier(.2,.7,.27,1)',fill:'both'};
    outgoing.inert=true;
    incoming.classList.add('av-story-turn-in');
    outgoing.classList.add('av-story-turn-out');
    oldFace.style.transformOrigin=side>0?'right center':'left center';
    newFace.style.transformOrigin=side>0?'left center':'right center';
    const motion=[
      oldFace.animate([{transform:'perspective(850px) translateX(0) rotateY(0deg)'},{transform:`perspective(850px) translateX(${-side*100}%) rotateY(${side*48}deg)`}],turn),
      newFace.animate([{transform:`perspective(850px) translateX(${side*100}%) rotateY(${-side*48}deg)`},{transform:'perspective(850px) translateX(0) rotateY(0deg)'}],turn)
    ];
    let ended=false;
    const finish=()=>{
      if(ended)return;
      ended=true;
      for(const animation of motion)animation.cancel();
      outgoing.remove();
      incoming.classList.remove('av-story-turn-in');
      newFace.style.removeProperty('transform-origin');
    };
    return {finish,ready:Promise.allSettled(motion.map(animation=>animation.finished)).then(finish)};
  }
  async function openStory(s,p={},storyList=[],storyProfiles={},previous=null){
    if(!storyActive(s)||(!previous&&!await db.getUser())||!storyActive(s))return;
    const modal=document.createElement('div');modal.className='story-viewer';modal.dataset.mediaUrl=s.media_url;
    const ownerName=esc([p?.name,p?.surname].filter(Boolean).join(' ')||'VelozaGo');
    const ownerVerified=p?.is_verified?verifiedBadge():'';
    const ownerTier=String(p?.membership_tier||'free').toLowerCase();
    const ownerTierMark=ownerTier==='vip'?'<i class="fa-solid fa-crown avatar-crown" aria-label="VIP"></i>':ownerTier==='premium'?'<i class="fa-solid fa-gem avatar-gem" aria-label="Premium"></i>':'';
    const ownerAvatar=`<span class="avatar-shell story-owner-avatar ${ownerTier}${avatarVerifiedClass(p?.is_verified)}"><img src="${esc(p?.avatar_url||'assets/img/brand/icon-192.png')}" alt="">${ownerTierMark}</span>`;
    const ownerIdentity=`<span class="story-owner-name">${ownerVerified}<span>${ownerName}</span></span>`;
    const viewerFrame=s.media_type==='video'?loadStoryViewerFrame(s.id):null;
    const storyCaption=String(s.caption||'').trim().slice(0,50);
    modal.innerHTML=`<div class="story-shell"><div class="story-card"><div class="story-progress"></div>${s.media_type==='video'?`<video class="story-media" ${privateMediaPattern.test(s.media_url)?'data-private-story="1"':`src="${esc(s.media_url)}"`} playsinline preload="metadata"></video>`:`<img class="story-media" ${privateMediaPattern.test(s.media_url)?'data-private-story="1"':`src="${esc(s.media_url)}"`} alt="story">`}<div class="story-top"><a class="story-owner-link" href="user.html?id=${encodeURIComponent(s.user_id)}">${ownerIdentity}</a><button class="story-close" aria-label="Bağla"><i class="fa-solid fa-xmark"></i></button></div>${storyCaption?`<div class="story-caption">${esc(storyCaption)}</div>`:''}</div><aside class="story-social"><div class="story-social-head"><div><a class="story-owner-link story-owner-side" href="user.html?id=${encodeURIComponent(s.user_id)}">${ownerAvatar}${ownerIdentity}</a><span>Avto Hekayə</span></div><button class="story-close story-close-side" aria-label="Bağla"><i class="fa-solid fa-xmark"></i></button></div><div class="story-social-actions"><button type="button" id="storyLikeBtn" class="story-action"><i class="fa-regular fa-heart"></i><span id="storyLikeCount">0</span></button><button type="button" id="storyCommentFocus" class="story-action"><i class="fa-regular fa-comment"></i><span id="storyCommentCount">0</span></button><div class="story-action story-view-action" aria-label="Baxış"><i class="fa-regular fa-eye"></i><span id="storyViewCount">0</span></div>${s.listing_id?`<a class="story-action" href="elan.html?id=${s.listing_id}"><i class="fa-solid fa-car"></i><span>↗</span><small>Elana bax</small></a>`:''}</div><div id="storyComments" class="story-comments"><div class="muted small">Şərhlər yüklənir...</div></div><form id="storyCommentForm" class="story-comment-form"><div class="story-comment-compose"><button type="button" id="storyEmojiBtn" class="story-emoji-btn" aria-label="İfadələr"><i class="fa-regular fa-face-smile"></i></button><input id="storyCommentInput" maxlength="500" placeholder="Şərh yazın..."><div id="storyEmojiPicker" class="av-story-emoji-panel" hidden></div></div><button type="submit" aria-label="Göndər"><i class="fa-solid fa-paper-plane"></i></button></form></aside></div>`;
    const opening=++storyOpening;
    const generation=storySessionGeneration;
    let mainMedia=modal.querySelector('.story-media');
    if(previous?.prepared){
      mainMedia.replaceWith(previous.prepared.media);
      mainMedia=previous.prepared.media;
    }
    const video=mainMedia.tagName==='VIDEO'?mainMedia:null;
    const videoStory=Boolean(video);
    const readyMedia=(previous?.prepared?.ready||prepareStoryMedia(s,mainMedia)).then(()=>{
      if(videoStory&&generation===storySessionGeneration&&storyActive(s))retainViewedStoryVideo(s.media_url);
    });
    const readyFrame=viewerFrame?.then(async frame=>{
      if(!frame)throw new Error('No viewer frame');
      const still=new Image();
      still.alt='';
      still.src=frame;
      await still.decode();
      return still;
    });
    let still;
    try{
      still=await Promise.any(readyFrame?[readyMedia,readyFrame]:[readyMedia]);
    }catch(error){
      console.warn('[AvtoVIP story media]',error);
      if(opening===storyOpening)toast(runtimeText('Media yüklənə bilmədi.'),'error');
      return;
    }
    if(opening!==storyOpening||generation!==storySessionGeneration||!storyActive(s))return;
    let cover;
    if(still){
      cover=document.createElement('div');
      cover.className='av-story-viewer-cover';
      cover.setAttribute('aria-hidden','true');
      cover.append(still);
      modal.querySelector('.story-card').append(cover);
      mainMedia.addEventListener('playing',()=>{
        const reveal=()=>cover.remove();
        if(typeof mainMedia.requestVideoFrameCallback==='function')mainMedia.requestVideoFrameCallback(reveal);
        else requestAnimationFrame(()=>requestAnimationFrame(reveal));
      },{once:true});
    }
    if(previous&&!previous.modal.isConnected)return false;
    const storyMediaReady=readyMedia.then(()=>{
      if(videoStory&&mainMedia.isConnected&&!modal.inert&&!modal.classList.contains('story-comments-open'))return mainMedia.play().catch(()=>{});
    }).catch(error=>{
      if(cover)cover.remove();
      console.warn('[AvtoVIP story media]',error);
    });
    /* Only portrait media that would leave black bars on the left/right is cropped vertically.
       Wider/shorter media keeps the existing contain behaviour unchanged. */
    const storyMedia=modal.querySelector('.story-media'),storyCard=modal.querySelector('.story-card');
    const fitStoryMedia=()=>{if(!storyMedia||!storyCard)return;const mw=storyMedia.videoWidth||storyMedia.naturalWidth||0,mh=storyMedia.videoHeight||storyMedia.naturalHeight||0;if(!mw||!mh)return;const cardRatio=storyCard.clientWidth/Math.max(1,storyCard.clientHeight),mediaRatio=mw/mh;storyMedia.classList.toggle('story-media-fill-width',mediaRatio<cardRatio-.01)};
    if(storyMedia){storyMedia.addEventListener(storyMedia.tagName==='VIDEO'?'loadedmetadata':'load',fitStoryMedia,{once:true});requestAnimationFrame(fitStoryMedia);window.addEventListener('resize',fitStoryMedia,{passive:true});}
    const storyHistoryToken=previous?.token||`story-${s.id}-${Date.now()}`;
    let storyHistoryActive=true;
    if(!previous)history.pushState({...(history.state||{}),avStory:storyHistoryToken},'',location.href);
    let storyInteraction=false, switching=false, imageHeld=false, imageTimer=null;
    let remaining=7000, imageStarted=0;
    let neighbors=new Map(), turn=null;
    const pauseImage=()=>{
      if(video||imageTimer===null)return;
      clearTimeout(imageTimer);
      imageTimer=null;
      remaining=Math.max(0,remaining-(performance.now()-imageStarted));
      storyCard.classList.add('av-story-image-paused');
    };
    const resumeImage=()=>{
      if(video||imageTimer!==null||imageHeld||switching||storyInteraction||!modal.isConnected)return;
      storyCard.classList.remove('av-story-image-paused');
      imageStarted=performance.now();
      imageTimer=setTimeout(()=>close(),remaining);
    };
    const expiryTimer=setTimeout(()=>close(),Math.max(0,Date.parse(s.expires_at)-Date.now()));
    const close=(fromHistory=false,replace=false,keepVisual=false)=>{
      if(!modal.isConnected)return;
      if(!replace)storyOpening++;
      clearTimeout(expiryTimer);
      clearTimeout(imageTimer);
      turn?.finish();
      for(const [id,entry] of neighbors){
        if(id===replace)continue;
        entry.media.dataset.storyDiscarded='1';
        entry.media.removeAttribute('src');
        if(entry.media.tagName==='VIDEO')entry.media.load();
        if(!warmStoryVideos.has(entry.url)&&!viewedStoryVideos.has(entry.url))releasePrivateMedia(entry.url);
      }
      neighbors.clear();
      if(video&&!keepVisual&&!warmStoryVideos.has(s.media_url)&&!viewedStoryVideos.has(s.media_url))releasePrivateMedia(s.media_url);
      if(!keepVisual)modal.remove();
      if(!replace)document.documentElement.classList.remove('modal-open');
      window.removeEventListener('popstate',onStoryPop);
      window.removeEventListener('resize',fitStoryMedia);
      if(storyHistoryActive&&!fromHistory&&history.state?.avStory===storyHistoryToken)history.back();
      storyHistoryActive=false;
    };
    const closeComments=()=>{
      if(!modal.classList.contains('story-comments-open'))return false;
      modal.classList.remove('story-comments-open');
      const emojiPanel=modal.querySelector('#storyEmojiPicker');
      if(emojiPanel&&!emojiPanel.hidden)modal.querySelector('#storyEmojiBtn').click();
      storyInteraction=false;
      requestAnimationFrame(()=>requestAnimationFrame(fitStoryMedia));
      if(video){video.controls=false;video.play().catch(()=>{})}
      else resumeImage();
      return true;
    };
    const onStoryPop=()=>{if(!modal.isConnected){window.removeEventListener('popstate',onStoryPop);return}if(modal.classList.contains('story-comments-open')){closeComments();history.pushState({...(history.state||{}),avStory:storyHistoryToken},'',location.href);return}storyHistoryActive=false;close(true);window.removeEventListener('popstate',onStoryPop)};window.addEventListener('popstate',onStoryPop);
    modal.querySelectorAll('.story-close').forEach(b=>b.onclick=()=>close());modal.addEventListener('click',e=>{if(e.target===modal)close()});
    /* A story is an app-like overlay: vertical swipes must never become browser pull-to-refresh.
       The comments panel remains independently scrollable. */
    let storyTouchY=0,storyTouchX=0,storyTouchId=null;
    modal.addEventListener('touchstart',e=>{
      if(e.touches.length!==1||e.target.closest('button,a,input,textarea,.story-comments,.av-comment-emoji-panel')){storyTouchId=null;return}
      const touch=e.touches[0];
      storyTouchId=touch.identifier;
      storyTouchY=touch.clientY;
      storyTouchX=touch.clientX;
      if(!video&&e.target===storyMedia){imageHeld=true;pauseImage()}
    },{passive:true});
    modal.addEventListener('touchcancel',()=>{storyTouchId=null;imageHeld=false;resumeImage()});
    if(!video)storyMedia.addEventListener('contextmenu',event=>event.preventDefault());
    modal.addEventListener('touchmove',e=>{
      if(e.target.closest?.('.av-emoji-scroll'))return;
      const scroller=e.target.closest?.('.story-comments');
      if(!scroller){e.preventDefault();return}
      const y=e.touches?.[0]?.clientY||storyTouchY,dy=y-storyTouchY;
      const atTop=scroller.scrollTop<=0,atBottom=scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-1;
      if((atTop&&dy>0)||(atBottom&&dy<0))e.preventDefault();
    },{passive:false});
    modal.addEventListener('touchend',async e=>{
      imageHeld=false;
      resumeImage();
      const touch=[...e.changedTouches].find(touch=>touch.identifier===storyTouchId);
      storyTouchId=null;
      if(!touch||switching||modal.classList.contains('story-comments-open'))return;
      const dx=touch.clientX-storyTouchX,dy=touch.clientY-storyTouchY;
      if(Math.abs(dx)<32||Math.abs(dx)<Math.abs(dy)*1.15)return;
      storyList=storyList.filter(row=>row.id===s.id||storyActive(row));
      const idx=(storyList||[]).findIndex(x=>x.id===s.id);if(idx<0)return;
      const nextIdx=dx<0?idx+1:idx-1;if(nextIdx<0||nextIdx>=storyList.length)return;
      const next=storyList[nextIdx],nextProfile=storyProfiles?.[next.user_id]||{};
      turn?.finish();
      switching=true;
      pauseImage();
      const wasPlaying=video&&!video.paused;
      if(wasPlaying)video.pause();
      await openStory(next,nextProfile,storyList,storyProfiles,{modal,token:storyHistoryToken,prepared:neighbors.get(next.id),direction:dx<0?1:-1,dispose:keepVisual=>close(true,next.id,keepVisual)});
      if(modal.isConnected&&!modal.inert){
        switching=false;
        if(wasPlaying&&!storyInteraction)video.play().catch(()=>{});
        resumeImage();
      }
    },{passive:true});
    const holdStory=()=>{storyInteraction=true;pauseImage();if(video){video.pause();video.controls=false}modal.classList.add('story-comments-open')};
    if(video){video.controls=false;video.removeAttribute('controls');video.muted=false;video.volume=1;video.preload='metadata';video.setAttribute('playsinline','');if(!privateMediaPattern.test(s.media_url))video.play().catch(()=>{video.autoplay=false});video.addEventListener('loadedmetadata',()=>{fitStoryMedia();storyCard?.style.setProperty('--video-progress','0%')});video.addEventListener('canplay',fitStoryMedia);video.addEventListener('timeupdate',()=>{if(video.duration&&Number.isFinite(video.duration))storyCard?.style.setProperty('--video-progress',`${Math.max(0,Math.min(100,(video.currentTime/video.duration)*100))}%`)});video.addEventListener('error',()=>{storyCard?.classList.add('story-video-error');if(storyCard&&!storyCard.querySelector('.story-video-error-message'))storyCard.insertAdjacentHTML('beforeend','<div class="story-video-error-message"><div><i class="fa-regular fa-file-video"></i><strong>Video bu brauzerdə açılmır</strong><span>Bu köhnə video uyğun olmayan kodeklə yüklənib. Yeni hekayələrdə sistem H.264 MP4/WebM uyğunluğunu əvvəlcədən yoxlayır.</span></div></div>')},{once:true});video.addEventListener('ended',()=>{if(!switching&&!storyInteraction&&modal.isConnected)close()})}
    previous?.dispose(true);
    document.body.append(modal);
    document.documentElement.classList.add('modal-open');
    if(previous)turn=animateStoryTurn(previous.modal,modal,previous.direction);
    if(turn)turn.ready.then(resumeImage);
    else resumeImage();
    neighbors=prepareNearbyStories(storyList,s.id);
    let key=localStorage.getItem('avtovip-viewer-key');if(!key){key=crypto.randomUUID?.()||Math.random().toString(36).slice(2);localStorage.setItem('avtovip-viewer-key',key)}
    let registeredStoryViews=null;
    try{
      const vr=await sb.rpc('register_story_view',{p_story_id:s.id,p_viewer_key:currentUser?null:key});
      if(!vr.error&&Number.isFinite(Number(vr.data)))registeredStoryViews=Number(vr.data);
      else registeredStoryViews=await getStoryViewCount(s.id);
    }catch(e){console.warn('[AvtoVIP] story view registration skipped:',e?.message||e);registeredStoryViews=await getStoryViewCount(s.id)}

    const commentsRoot=modal.querySelector('#storyComments'),likeBtn=modal.querySelector('#storyLikeBtn'),likeCount=modal.querySelector('#storyLikeCount'),commentCount=modal.querySelector('#storyCommentCount'),viewCount=modal.querySelector('#storyViewCount'),commentInput=modal.querySelector('#storyCommentInput');
    const loadSocial=async()=>{
      const [{data:likes,error:likeErr},{data:comments,error:commentErr},views]=await Promise.all([sb.from('story_likes').select('user_id').eq('story_id',s.id),sb.from('story_comments').select('id,user_id,body,created_at,edited_at').eq('story_id',s.id).order('created_at',{ascending:true}).limit(200),getStoryViewCount(s.id)]);
      if(likeErr||commentErr){commentsRoot.innerHTML='<div class="story-social-empty">Bəyənmə və şərhlər üçün verilənlər bazası əlavəsini işə salın.</div>';return}
      likeCount.textContent=(likes||[]).length;commentCount.textContent=(comments||[]).length;if(viewCount){const live=Number.isFinite(Number(views))?Number(views):registeredStoryViews;viewCount.textContent=String(live??s.view_count??0);s.view_count=Number(viewCount.textContent)||0;const railBadge=document.querySelector(`[data-story="${CSS.escape(String(s.id))}"] .story-rail-views`);if(railBadge)railBadge.innerHTML=`<i class="fa-regular fa-eye"></i>${s.view_count}`;}const mine=(likes||[]).some(x=>x.user_id===currentUser?.id);likeBtn.classList.toggle('active',mine);likeBtn.querySelector('i').className=`fa-${mine?'solid':'regular'} fa-heart`;
      const ids=[...new Set((comments||[]).map(x=>x.user_id))];let users={};if(ids.length){const {data:u}=await sb.from('av_people').select('id,name,surname,avatar_url,membership_tier,is_verified').in('id',ids);(u||[]).forEach(x=>users[x.id]=x)}
      commentsRoot.innerHTML=(comments||[]).length?(comments||[]).map(c=>{const u=users[c.user_id]||{},own=c.user_id===currentUser?.id,canDelete=!!currentUser&&(own||s.user_id===currentUser.id),profileUrl=`user.html?id=${encodeURIComponent(c.user_id)}`,tier=u.membership_tier||'free',tierMark=tier==='vip'?'<i class="fa-solid fa-crown avatar-crown story-avatar-tier" aria-label="VIP"></i>':tier==='premium'?'<i class="fa-solid fa-gem avatar-gem story-avatar-tier" aria-label="Premium"></i>':'';return `<div class="story-comment" data-story-comment="${c.id}"><a class="story-comment-avatar avatar-shell ${tier}${avatarVerifiedClass(u.is_verified)}" href="${profileUrl}"><img src="${esc(u.avatar_url||'assets/img/brand/icon-192.png')}" alt="">${tierMark}</a><div><div class="story-comment-meta"><a class="story-comment-user" href="${profileUrl}"><strong>${u.is_verified?verifiedBadge():''}<span class="story-comment-name-text">${esc([u.name,u.surname].filter(Boolean).join(' ')||'İstifadəçi')}</span></strong></a><time>${new Intl.DateTimeFormat('az-AZ',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(c.created_at))}${c.edited_at?' · ✎':''}</time></div><p>${esc(c.body)}</p>${(own||canDelete)?`<div class="story-comment-actions">${own?`<button type="button" data-story-edit="${c.id}">Redaktə et</button>`:''}${canDelete?`<button type="button" data-story-delete="${c.id}">Sil</button>`:''}</div>`:''}</div></div>`}).join(''):'<div class="story-social-empty">Hələ şərh yoxdur. İlk şərhi siz yazın.</div>';
    };
    likeBtn.onclick=async()=>{if(!currentUser){toast('Bəyənmək üçün giriş edin.','info');return}const active=likeBtn.classList.contains('active');const q=active?sb.from('story_likes').delete().eq('story_id',s.id).eq('user_id',currentUser.id):sb.from('story_likes').insert({story_id:s.id,user_id:currentUser.id});const {error}=await q;if(error)toast(error.message,'error');else await loadSocial()};
    modal.querySelector('#storyCommentFocus').onclick=()=>{holdStory();commentInput.focus()};commentInput.addEventListener('focus',holdStory);modal.querySelector('.story-card')?.addEventListener('click',e=>{if(modal.classList.contains('story-comments-open')&&!e.target.closest('.story-top')){e.preventDefault();closeComments()}});if(video){video.addEventListener('click',e=>{if(modal.classList.contains('story-comments-open')){e.preventDefault();e.stopPropagation();closeComments();return}if(window.matchMedia('(max-width:760px)').matches){e.preventDefault();e.stopPropagation();if(video.paused)video.play().catch(()=>{});else video.pause()}},true);}modal.querySelector('.story-social')?.addEventListener('click',e=>{if(!modal.classList.contains('story-comments-open'))return;if(e.target.closest('.story-comments,.story-comment-form,.story-social-actions,.story-social-head'))return;e.preventDefault();closeComments()});
    const emojiPicker=modal.querySelector('#storyEmojiPicker');
    window.avCommentEmoji?.(emojiPicker,modal.querySelector('#storyEmojiBtn'),commentInput);
    modal.querySelector('#storyCommentForm').onsubmit=async e=>{e.preventDefault();if(!currentUser){toast('Şərh yazmaq üçün giriş edin.','info');return}const body=commentInput.value.trim();if(!body)return;const {error}=await sb.from('story_comments').insert({story_id:s.id,user_id:currentUser.id,body});if(error)toast(error.message,'error');else{commentInput.value='';if(emojiPicker)emojiPicker.hidden=true;await loadSocial();commentsRoot.scrollTop=commentsRoot.scrollHeight;holdStory()}};
    commentsRoot.onclick=async e=>{const del=e.target.closest('[data-story-delete]'),edit=e.target.closest('[data-story-edit]');if(del){const ok=await uiDialog({title:'Şərhi sil',message:'Bu şərh silinsin?',confirmText:'Sil'});if(!ok)return;let q=sb.from('story_comments').delete().eq('id',del.dataset.storyDelete);if(s.user_id!==currentUser?.id)q=q.eq('user_id',currentUser?.id||'');const {error}=await q;if(error)toast(error.message,'error');else await loadSocial()}if(edit){const row=edit.closest('.story-comment'),old=row?.querySelector('p')?.textContent||'';const text=await uiDialog({title:'Şərhi redaktə et',message:'Şərhi dəyişin:',input:true,inputValue:old,confirmText:'Yadda saxla'});if(text===null||!String(text).trim())return;const {error}=await sb.from('story_comments').update({body:String(text).trim(),edited_at:new Date().toISOString()}).eq('id',edit.dataset.storyEdit).eq('user_id',currentUser.id);if(error)toast(error.message,'error');else await loadSocial()}};
    await loadSocial();
  }
  window.AvtoVIPOpenStory=openStory;

  async function initListingDetail(){
    await ensureCatalogs(); const id=qsParam('id'); if(!id){$('#detailRoot').innerHTML='<div class="empty-state">Elan tapılmadı.</div>';return}
    const {data:x,error}=await sb.from('av_listings').select('*').eq('id',id).maybeSingle(); if(error||!x||!(x.status==='approved'||x.user_id===currentUser?.id||currentProfile?.role==='admin')){$('#detailRoot').innerHTML='<div class="empty-state">Elan mövcud deyil və ya moderasiya mərhələsindədir.</div>';return}
    sb.rpc('increment_listing_view',{p_listing_id:id}).then(()=>{}); const [{data:seller},{data:hist},favs]=await Promise.all([sb.from('av_people').select('*').eq('id',x.user_id).maybeSingle(),sb.from('listing_price_history').select('*').eq('listing_id',id).order('created_at',{ascending:false}).limit(100),favoriteSet()]); const insight=await priceInsight(x); renderDetail(x,seller,hist||[],insight,favs.has(id));
  }
  async function priceInsight(x){
    const {data}=await sb.from('av_cards').select('price').eq('status','approved').eq('brand',x.brand).eq('model',x.model).gte('year',x.year-2).lte('year',x.year+2).eq('currency',x.currency).limit(200); const arr=(data||[]).map(y=>Number(y.price)).filter(Boolean).sort((a,b)=>a-b); if(arr.length<3)return null; const median=arr[Math.floor(arr.length/2)]; const delta=(Number(x.price)-median)/median*100; return {median,delta,count:arr.length};
  }
  function priceChanges(history){
    const result=[];
    for(const h of [...history].reverse()){
      if(h.new_price==null||!Number.isFinite(+h.new_price))continue;
      const currency=h.new_currency||h.currency,prev=result.at(-1);
      if(prev&&+prev.new_price===+h.new_price&&prev.currency===currency)continue;
      const old=h.old_price??prev?.new_price,from=h.old_currency||(prev&&+prev.new_price===+old?prev.currency:currency);
      if(old!=null&&+old===+h.new_price&&from===currency)continue;
      result.push({...h,currency,old_price:old,from});
    }
    return result.reverse().slice(0,12);
  }
  function renderDetail(x,seller,hist,insight,isFav){
    hist=priceChanges(hist);
    const root=$('#detailRoot');
    const photos=x.image_urls?.length?x.image_urls:['assets/img/brand/icon-512.png'];
    const name=[seller?.name,seller?.surname].filter(Boolean).join(' ')||'Satıcı';
    const wa=digits(x.whatsapp_phone), phone=String(x.phone||'');
    let priceClass='',priceLabel='';
    if(insight){if(insight.delta<=-4){priceClass='good';priceLabel=t('goodPrice')}else if(insight.delta>=8){priceLabel=t('highPrice')}else priceLabel=t('marketPrice')}
    const detailLocation=[countryFlag(x.country_code),x.state_name,x.city,x.district].filter(Boolean).join(' • ');
    const flag=countryFlag(x.country_code);
    const carDetailSpecs=[
      ['İl',x.year],['Vəziyyət',x.is_new?'Yeni':'Sürülmüş'],['Nəsil',x.generation||'-'],['Komplektasiya',x.trim||'-'],
      ['Ban',x.body_type||'-'],['Rəng',COLOR_OPTIONS.find(c=>c.value===x.color)?optionLabel(COLOR_OPTIONS.find(c=>c.value===x.color)):(x.color||'-')],
      ['Mühərrik',x.engine_volume?`${x.engine_volume} L`:'-'],['Güc',x.engine_power?`${x.engine_power} a.g.`:'-'],['Yanacaq',x.fuel||'-'],
      ['Sürətlər qutusu',x.transmission||'-'],['Ötürücü',x.drivetrain||'-'],['Yürüş',`${Number(x.mileage||0).toLocaleString(locale())} km`],
      ['Oturacaq sayı',x.seats??'-'],['Sahib sayı',x.owners_count??'-'],['Bazar mənşəyi',x.market_origin||'-'],
      ['Vuruğu var',x.has_accident?'Bəli':'Xeyr'],['Rənglənib',x.is_painted?'Bəli':'Xeyr']
    ];
    const specs = x.vehicle_specs || {};
    const specialist = !!intl?.SPEC_FIELDS[x.vehicle_category];
    const detailSpecs = specialist ? [
      ...carDetailSpecs.slice(0,2),
      ...(specs.vehicle_type ? [['Nəqliyyat növü',intl.typeLabel(specs.vehicle_type,lang)]] : []),
      ...intl.SPEC_FIELDS[x.vehicle_category].flatMap(key=>{
        const value = specs[key] ?? (key==='mileage_km' && x.mileage>0 ? x.mileage : null);
        return value == null ? [] : [[intl.specLabel(key,x.vehicle_category,lang),value]];
      })
    ] : carDetailSpecs;
    const identifier = specialist ? (x.vehicle_specs?.identifier || x.vin) : x.vin;
    const idLabel = intl.identifierLabel(x.vehicle_category,x.vehicle_specs?.vehicle_type,lang);
    const lookup = identifier ? intl.identifierLookupUrl(x,identifier) : '';
    const vinApi = lookup.startsWith('https://vpic.nhtsa.dot.gov/api/');
    const copyLabel = ({az:'Kopyala',en:'Copy',ru:'Копировать',tr:'Kopyala',ka:'კოპირება'})[lang];
    const identifierLink = identifier ? `<a class="gallery-vin-code" href="${esc(vinApi?'https://vpic.nhtsa.dot.gov/decoder/':lookup)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(idLabel+': '+identifier)}" title="${esc(idLabel+': '+identifier)}">${esc(identifier)}</a><button type="button" class="gallery-vin-copy" title="${esc(copyLabel)}" aria-label="${esc(copyLabel+' '+idLabel)}"><i class="fa-regular fa-copy" aria-hidden="true"></i></button>` : '';
    const lowerActions='';
    root.innerHTML=`<div class="detail-layout"><div class="stack"><section class="panel gallery"><div class="gallery-main" id="galleryMain"><img id="mainPhoto" src="${esc(photos[0])}" alt="${esc(x.title||`${x.brand} ${x.model}`)}"><div class="gallery-vin"><span class="gallery-country-flag">${esc(flag||x.country_code||'')}</span>${identifierLink}</div><button type="button" class="gallery-fav ${isFav?'active':''}" id="detailPhotoFav" aria-label="Sevimlilər"><i class="fa-${isFav?'solid':'regular'} fa-heart"></i></button><button class="gallery-nav gallery-prev" type="button" aria-label="Əvvəlki şəkil"><i class="fa-solid fa-chevron-left"></i></button><button class="gallery-nav gallery-next" type="button" aria-label="Növbəti şəkil"><i class="fa-solid fa-chevron-right"></i></button><div class="gallery-photo-actions">${lowerActions}</div><div class="gallery-zoom-tools"><button type="button" data-gallery-zoom="out" aria-label="Kiçilt"><i class="fa-solid fa-minus"></i></button><button type="button" data-gallery-full aria-label="Tam ekran"><i class="fa-solid fa-expand"></i></button><button type="button" data-gallery-zoom="in" aria-label="Böyüt"><i class="fa-solid fa-plus"></i></button></div></div><div class="gallery-thumbs">${photos.map((p,i)=>`<button class="gallery-thumb ${i===0?'active':''}" data-photo="${esc(p)}" data-index="${i}"><img src="${esc(p)}" alt=""></button>`).join('')}</div></section>${x.video_url?`<section class="panel" style="padding:12px"><div class="section-head"><h3><i class="fa-solid fa-video" aria-hidden="true"></i> Video</h3></div><video controls playsinline preload="metadata" style="display:block;width:100%;max-height:65vh;background:#000;border-radius:10px" src="${esc(x.video_url)}" aria-label="Video"></video></section>`:''}
      <section class="panel detail-main"><div class="detail-title"><div><h1>${esc(x.brand)} ${esc(x.model)}</h1><div class="muted small">${esc([x.generation,x.trim].filter(Boolean).join(' • '))}${(x.generation||x.trim)?' • ':''}${x.year}${specialist&&!x.mileage?'':` • ${Number(x.mileage||0).toLocaleString(locale())} km`}</div><div class="detail-location-line">${esc(detailLocation)}</div></div><div class="card-badges" style="position:static;max-width:none">${listingBadges(x)}</div></div><div class="detail-price">${money(x.price,x.currency)}</div>${insight?`<div class="price-insight"><span class="badge ${priceClass}">${esc(priceLabel)}</span><span>Median: <strong>${money(insight.median,x.currency)}</strong> • ${insight.count} elan</span></div>`:''}<div class="divider"></div><div class="detail-actions detail-actions-compact"><button class="btn btn-outline" id="detailCompare"><i class="fa-solid fa-code-compare"></i>${t('compare')}</button><button class="btn btn-outline" id="detailShare"><i class="fa-solid fa-share-nodes"></i>${t('share')}</button></div><div class="divider"></div><div class="spec-grid">${detailSpecs.map(([a,b])=>`<div class="spec"><span>${esc(staticText(a))}</span><strong>${esc(staticText(b??'-'))}</strong></div>`).join('')}</div>${x.equipment?.length?`<div class="divider"></div><h3>Təchizat</h3><div class="equipment-list">${x.equipment.map(y=>`<span class="equipment-tag"><i class="fa-solid fa-circle-check"></i> ${esc(equipmentLabel(y))}</span>`).join('')}</div>`:''}</section></div>
      <aside class="detail-sidebar stack"><section class="panel seller-card"><div class="row"><span class="seller-avatar-shell avatar-shell ${seller?.membership_tier||'free'}${avatarVerifiedClass(seller?.is_verified)}"><img class="seller-avatar" src="${esc(seller?.avatar_url||'assets/img/brand/icon-192.png')}" alt="">${seller?.membership_tier==='vip'?'<i class="fa-solid fa-crown avatar-crown" aria-label="VIP"></i>':seller?.membership_tier==='premium'?'<i class="fa-solid fa-gem avatar-gem" aria-label="Premium"></i>':''}</span><div class="grow"><strong class="seller-name-line">${seller?.is_verified?verifiedBadge():''}<span class="seller-name-text">${esc(name)}</span></strong><div class="muted small">${seller?.role==='dealer'?'Diler':'Şəxsi satıcı'}</div><div class="detail-trust-inline"><span class="detail-trust-stars" aria-label="Etibar ulduzları">${Array.from({length:5},(_,i)=>`<i class="fa-solid fa-star ${i<Math.max(0,Math.min(5,Math.floor(Number(seller?.trust_score??50)/20)))?'earned':''}"></i>`).join('')}</span><div class="detail-trust-circle-wrap"><span class="detail-trust-circle" style="--score:${Math.max(0,Math.min(100,Math.round(Number(seller?.trust_score??50))))};--trust:${Number(seller?.trust_score??50)>=80?'#37d38a':Number(seller?.trust_score??50)>=60?'#e2b83c':Number(seller?.trust_score??50)>=40?'#ff9f43':'#ef4d56'}" aria-label="Etibar ${Math.max(0,Math.min(100,Math.round(Number(seller?.trust_score??50))))}%"><b>${Math.max(0,Math.min(100,Math.round(Number(seller?.trust_score??50))))}%</b></span><span class="detail-trust-copy"><strong>Etibar</strong><small>${Math.max(0,Math.min(100,Math.round(Number(seller?.trust_score??50))))}/100</small></span></div></div></div></div><div class="contact-grid contact-grid-three">${phone?`<a class="btn contact-call" href="tel:${esc(phone)}"><i class="fa-solid fa-phone"></i>${t('call')}</a>`:''}${wa?`<a class="btn btn-whatsapp contact-whatsapp" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(`Salam. VelozaGo-da ${x.brand} ${x.model} (${x.year}) elanınızla maraqlanıram: ${location.href}`)}"><i class="fa-brands fa-whatsapp"></i>${t('whatsapp')}</a>`:''}${!seller?.can_dm?'':currentUser?.id===x.user_id?`<button class="btn btn-outline contact-message" disabled><i class="fa-regular fa-comment-dots"></i>Mesaj</button>`:`<a class="btn contact-message" href="mesajlar.html?with=${x.user_id}&listing=${x.id}"><i class="fa-regular fa-comment-dots"></i>Mesaj</a>`}</div><div class="seller-description"><h3>Açıqlama</h3><p>${esc(x.description||'Açıqlama əlavə edilməyib.')}</p></div></section>${hist.length?`<section class="panel panel-pad sidebar-price-history"><div class="section-head"><h3>Qiymət tarixçəsi</h3></div><div class="price-history">${hist.map(h=>`<div class="price-row"><span>${dateText(h.created_at)}</span><span class="price-history-values">${h.old_price!=null?`<del style="color:inherit;opacity:.75">${money(h.old_price,h.from)}</del>${h.from!==h.currency?'→':+h.new_price<+h.old_price?'<b style="color:#16b570;font-size:1.25em">↓</b>':'<b style="color:#ef4444;font-size:1.25em">↑</b>'}`:''}<strong>${money(h.new_price,h.currency)}</strong></span></div>`).join('')}</div></section>`:''}<section class="panel panel-pad"><div class="section-head"><h3>Təhlükəsiz alış</h3></div><p class="muted small">${esc(purchaseAdvice(x.vehicle_category))}</p><button class="btn btn-outline btn-block" id="reportBtn"><i class="fa-regular fa-flag"></i>${t('report')}</button></section></aside></div>`;
    const gallery=$('#galleryMain'),mainPhoto=$('#mainPhoto'),thumbs=$$('.gallery-thumb');
    gallery.querySelector('.gallery-vin-copy')?.addEventListener('click',async()=>{
      try {
        await navigator.clipboard.writeText(identifier);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(gallery.querySelector('.gallery-vin-code'));
        const selection = window.getSelection();
        if(!selection) return;
        selection.removeAllRanges();
        selection.addRange(range);
        if(!document.execCommand?.('copy')) return;
        selection.removeAllRanges();
      }
      toast(({az:'Kod kopyalandı.',en:'Code copied.',ru:'Код скопирован.',tr:'Kod kopyalandı.',ka:'კოდი დაკოპირდა.'})[lang],'success');
    });
    if(vinApi) gallery.querySelector('.gallery-vin-code').addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
      event.preventDefault();
      showVinResult(identifier,lookup,x.brand,x.year);
    });
    let galleryIndex=0,galleryScale=1,galleryX=0,galleryY=0,startX=0,startY=0,startDist=0,startScale=1,dragging=false,moved=false;
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const applyGalleryTransform=()=>{mainPhoto.style.transform=`translate3d(${galleryX}px,${galleryY}px,0) scale(${galleryScale})`;mainPhoto.classList.toggle('is-zoomed',galleryScale>1.01)};
    const resetGalleryZoom=()=>{galleryScale=1;galleryX=galleryY=0;applyGalleryTransform()};
    const showGallery=(idx)=>{galleryIndex=(idx+photos.length)%photos.length;mainPhoto.src=photos[galleryIndex];resetGalleryZoom();thumbs.forEach((z,i)=>z.classList.toggle('active',i===galleryIndex));thumbs[galleryIndex]?.scrollIntoView?.({behavior:'smooth',block:'nearest',inline:'center'})};
    const zoomGallery=delta=>{galleryScale=clamp(galleryScale+delta,1,3.5);if(galleryScale===1)galleryX=galleryY=0;applyGalleryTransform()};
    const shareListing=async()=>{try{if(navigator.share)await navigator.share({title:`${x.brand} ${x.model}`,url:location.href});else{await navigator.clipboard.writeText(location.href);toast('Link kopyalandı.','success')}}catch{}};
    const syncDetailFavorite=()=>{const active=$('#detailPhotoFav')?.classList.contains('active');const heart=$('#detailPhotoFav');if(heart){heart.classList.toggle('active',!!active);heart.innerHTML=`<i class="fa-${active?'solid':'regular'} fa-heart"></i>`}};
    const toggleDetailFavorite=async e=>{const primary=$('#detailPhotoFav');await toggleFavorite(x.id,primary);syncDetailFavorite()};
    const openFullscreen=()=>{let light=$('#galleryLightbox');if(light)light.remove();light=document.createElement('div');light.id='galleryLightbox';light.className='gallery-lightbox';light.innerHTML=`<button type="button" class="gallery-lightbox-close" aria-label="Bağla"><i class="fa-solid fa-xmark"></i></button><button type="button" class="gallery-lightbox-nav prev" aria-label="Əvvəlki"><i class="fa-solid fa-chevron-left"></i></button><img src="${esc(photos[galleryIndex])}" alt="${esc(x.brand+' '+x.model)}"><button type="button" class="gallery-lightbox-nav next" aria-label="Növbəti"><i class="fa-solid fa-chevron-right"></i></button>`;document.body.append(light);document.documentElement.classList.add('gallery-lightbox-open');const li=light.querySelector('img');const show=(step)=>{galleryIndex=(galleryIndex+step+photos.length)%photos.length;li.src=photos[galleryIndex];showGallery(galleryIndex)};light.querySelector('.prev').onclick=()=>show(-1);light.querySelector('.next').onclick=()=>show(1);light.querySelector('.gallery-lightbox-close').onclick=()=>{light.remove();document.documentElement.classList.remove('gallery-lightbox-open')};light.addEventListener('click',e=>{if(e.target===light){light.remove();document.documentElement.classList.remove('gallery-lightbox-open')}})};
    thumbs.forEach((b,i)=>b.onclick=()=>showGallery(i));
    gallery?.querySelector('.gallery-prev')?.addEventListener('click',e=>{e.stopPropagation();showGallery(galleryIndex-1)});
    gallery?.querySelector('.gallery-next')?.addEventListener('click',e=>{e.stopPropagation();showGallery(galleryIndex+1)});
    gallery?.querySelector('[data-gallery-zoom="in"]')?.addEventListener('click',e=>{e.stopPropagation();zoomGallery(.5)});
    gallery?.querySelector('[data-gallery-zoom="out"]')?.addEventListener('click',e=>{e.stopPropagation();zoomGallery(-.5)});
    gallery?.querySelector('[data-gallery-full]')?.addEventListener('click',e=>{e.stopPropagation();openFullscreen()});
    gallery?.addEventListener('dblclick',e=>{if(e.target.closest('button,a'))return;galleryScale=galleryScale>1?1:2;galleryX=galleryY=0;applyGalleryTransform()});
    gallery?.addEventListener('touchstart',e=>{if(e.target.closest('button,a'))return;moved=false;if(e.touches.length===2){startDist=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);startScale=galleryScale}else if(e.touches.length===1){startX=e.touches[0].clientX;startY=e.touches[0].clientY;dragging=true}},{passive:true});
    gallery?.addEventListener('touchmove',e=>{if(e.touches.length===2&&startDist){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);galleryScale=clamp(startScale*d/startDist,1,3.5);applyGalleryTransform();e.preventDefault();return}if(e.touches.length===1&&dragging){const dx=e.touches[0].clientX-startX,dy=e.touches[0].clientY-startY;if(Math.abs(dx)>6||Math.abs(dy)>6)moved=true;if(galleryScale>1){galleryX+=dx;galleryY+=dy;startX=e.touches[0].clientX;startY=e.touches[0].clientY;applyGalleryTransform();e.preventDefault()}}},{passive:false});
    gallery?.addEventListener('touchend',e=>{if(galleryScale===1&&dragging&&moved&&e.changedTouches?.length){const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>42)showGallery(galleryIndex+(dx<0?1:-1))}dragging=false;startDist=0},{passive:true});
    $('#detailPhotoFav')?.addEventListener('click',toggleDetailFavorite);
    $('#detailShare')?.addEventListener('click',shareListing);
    $('#detailCompare').onclick=()=>toggleCompare(x.id);
    $('#reportBtn').onclick=()=>reportListing(x.id);
  }
  function purchaseAdvice(category) {
    const subjects = {
      car:['avtomobili','the car','автомобиль','otomobili','ავტომობილი'],
      motorcycle:['motosikleti','the motorcycle','мотоцикл','motosikleti','მოტოციკლი'],
      watercraft:['su nəqliyyatı vasitəsini','the watercraft','судно','deniz taşıtını','წყლის სატრანსპორტო საშუალება'],
      aircraft:['hava nəqliyyatı vasitəsini','the aircraft','воздушное судно','hava aracını','საჰაერო ხომალდი'],
      agriculture:['kənd təsərrüfatı texnikasını','the agricultural equipment','сельхозтехнику','tarım makinesini','სასოფლო-სამეურნეო ტექნიკა'],
      construction:['inşaat texnikasını','the construction equipment','строительную технику','inşaat makinesini','სამშენებლო ტექნიკა'],
      commercial:['kommersiya nəqliyyatı vasitəsini','the commercial vehicle','коммерческий транспорт','ticari aracı','კომერციული სატრანსპორტო საშუალება'],
      caravan:['karavanı və ya digər nəqliyyat vasitəsini','the caravan or other vehicle','автодом или другое транспортное средство','karavanı veya diğer aracı','ავტოსახლი ან სხვა სატრანსპორტო საშუალება']
    };
    const index = Math.max(0,['az','en','ru','tr','ka'].indexOf(lang));
    const subject = (subjects[category] || subjects.car)[index];
    return [
      `Ödəniş etməzdən əvvəl ${subject} və sənədləri yerində yoxlayın. Şübhəli elanları bizə bildirin.`,
      `Inspect ${subject} and its documents in person before paying. Report suspicious listings to us.`,
      `Перед оплатой осмотрите ${subject} и проверьте документы на месте. Сообщайте нам о подозрительных объявлениях.`,
      `Ödeme yapmadan önce ${subject} ve belgelerini yerinde kontrol edin. Şüpheli ilanları bize bildirin.`,
      `გადახდამდე ადგილზე შეამოწმეთ ${subject} და დოკუმენტები. შეგვატყობინეთ საეჭვო განცხადებების შესახებ.`
    ][index];
  }

  async function showVinResult(identifier,url,brand,year) {
    const wording = {
      az:['VIN yoxlaması','Bağla','Nəticə yüklənir…','Nəticə alınmadı. VIN-i rəsmi dekoderdə yoxlaya bilərsiniz.','Nəticə natamamdır və ya VIN-də uyğunsuzluq var.','Dekoderin marka və ya il məlumatı elandakı məlumatdan fərqlənir.','Marka','Model','Model ili','İstehsalçı','İstehsal ölkəsi'],
      en:['VIN lookup','Close','Loading result…','No result available. You can check the VIN in the official decoder.','The result is partial or the VIN has an inconsistency.','The decoded make or year differs from the listing.','Make','Model','Model year','Manufacturer','Plant country'],
      ru:['Проверка VIN','Закрыть','Загрузка результата…','Результат недоступен. Проверьте VIN в официальном декодере.','Результат неполный или в VIN есть несоответствие.','Марка или год выпуска отличаются от объявления.','Марка','Модель','Модельный год','Производитель','Страна производства'],
      tr:['VIN sorgulama','Kapat','Sonuç yükleniyor…','Sonuç alınamadı. VIN’i resmî sorgulama sayfasından kontrol edebilirsiniz.','Sonuç eksik veya VIN’de tutarsızlık var.','Marka veya model yılı ilandaki bilgiden farklı.','Marka','Model','Model yılı','Üretici','Üretim ülkesi'],
      ka:['VIN-ის შემოწმება','დახურვა','შედეგი იტვირთება…','შედეგი მიუწვდომელია. VIN შეგიძლიათ ოფიციალურ დეკოდერში შეამოწმოთ.','შედეგი არასრულია ან VIN-ში შეუსაბამობაა.','მარკა ან მოდელის წელი განცხადების მონაცემებისგან განსხვავდება.','მარკა','მოდელი','მოდელის წელი','მწარმოებელი','წარმოების ქვეყანა']
    };
    const [title,close,loading,unavailable,partial,mismatch,...labels] = wording[lang] || wording.en;
    const dialog = document.createElement('dialog');
    dialog.className = 'panel vin-result-dialog';
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML = `<form method="dialog"><h3>${esc(title)}</h3><button class="btn btn-outline btn-sm" autofocus aria-label="${esc(close)}">×</button></form><p><strong>${esc(identifier)}</strong></p><p class="muted" role="status">${esc(loading)}</p><dl></dl><a href="https://vpic.nhtsa.dot.gov/decoder/" target="_blank" rel="noopener noreferrer">NHTSA VIN Decoder <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>`;
    document.body.append(dialog);
    const request = new AbortController();
    const timeout = setTimeout(()=>request.abort(),10000);
    dialog.addEventListener('close',()=>{request.abort();dialog.remove()},{once:true});
    dialog.showModal();
    const status = dialog.querySelector('[role="status"]');
    try {
      const response = await fetch(url,{signal:request.signal});
      if(!response.ok) throw new Error('VIN lookup unavailable');
      const result = (await response.json()).Results?.[0];
      const fields = ['Make','Model','ModelYear','Manufacturer','PlantCountry'];
      const details = fields.flatMap((key,i)=>result?.[key] ? [[labels[i],result[key]]] : []);
      if(!details.length) throw new Error('VIN result empty');
      dialog.querySelector('dl').innerHTML = details.map(([key,value])=>`<dt>${esc(key)}</dt><dd>${esc(value)}</dd>`).join('');
      const norm = value=>String(value).toLowerCase().replace(/[^a-z0-9]/g,'');
      const differs = (result.Make && brand && norm(result.Make)!==norm(brand)) || (result.ModelYear && year && String(result.ModelYear)!==String(year));
      status.textContent = [(!result.Make || !result.Model || result.ErrorCode!=='0') && partial,differs && mismatch].filter(Boolean).join(' ');
      status.hidden = !status.textContent;
    } catch {
      status.textContent = unavailable;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function reportListing(id){
    const reason=await uiDialog({title:'Şikayət',message:'Şikayətin səbəbini qısa yazın:',input:true,confirmText:'Göndər'}); if(!reason?.trim())return; const {error}=await sb.from('listing_reports').insert({listing_id:id,reporter_id:currentUser?.id||null,reason:reason.trim()}); if(error)toast(error.message,'error');else toast('Şikayət admin yoxlamasına göndərildi.','success');
  }

  function setupFriendlyFileInput(input,{kind='images',status=null}={}){
    if(!input||input.dataset.friendly==='1')return;input.dataset.friendly='1';input.classList.add('native-file-hidden');
    const wrap=document.createElement('div');wrap.className='friendly-file';
    const labelMap={
      images:{az:'Şəkilləri seç',en:'Choose photos',ru:'Выбрать фото',tr:'Fotoğraf seç',ka:'ფოტოების არჩევა'},
      video:{az:'Videonu seç',en:'Choose video',ru:'Выбрать видео',tr:'Video seç',ka:'ვიდეოს არჩევა'},
      media:{az:'Şəkil/video seç',en:'Choose photo/video',ru:'Выбрать фото/видео',tr:'Fotoğraf/video seç',ka:'ფოტო/ვიდეოს არჩევა'}
    };
    const none={az:'Fayl seçilməyib',en:'No file selected',ru:'Файл не выбран',tr:'Dosya seçilmedi',ka:'ფაილი არ არის არჩეული'};
    wrap.innerHTML=`<button type="button" class="btn btn-outline btn-sm friendly-file-btn"><i class="fa-solid fa-upload"></i>${labelMap[kind]?.[lang]||labelMap[kind]?.en}</button><span class="friendly-file-name">${none[lang]||none.en}</span>`;
    input.insertAdjacentElement('afterend',wrap);wrap.querySelector('button').onclick=()=>input.click();
    if(status){
      const filename=wrap.querySelector('.friendly-file-name');
      status.className=filename.className;
      filename.replaceWith(status);
      return;
    }
    input.addEventListener('change',()=>{const n=input.files?.length||0;wrap.querySelector('.friendly-file-name').textContent=n?(n===1?input.files[0].name:`${n} ${lang==='ru'?'файлов':lang==='tr'?'dosya':lang==='ka'?'ფაილი':lang==='az'?'fayl':'files'}`):(none[lang]||none.en)});
  }

  async function initCreateListing(){
    const user=await db.requireAuth();if(!user)return;
    const form=$('#listingForm'),files=$('#listingImages'),preview=$('#imagePreview'),editId=qsParam('edit');
    const profile = editId ? null : currentProfile || await db.getProfile(user.id).catch(() => null);
    const code = String(profile?.country_code || '').trim().toUpperCase();
    await commonFormOptions(document, code && code !== 'AM' ? code : null);
    if(code && $('#country').value===code)form.dataset.profileCountry=code;
    setupFriendlyFileInput(files,{kind:'images'});
    // Preserve the original car flow; other categories use their own brand lists
    // and JSONB specifications, without forcing car-only technical fields.
    const categorySelect=$('#listingVehicleCategory'),specWrap=$('#listingVehicleSpecs');
    const brandSelect=$('#brand');
    const categoryKeys=['car','motorcycle','watercraft','aircraft','agriculture','construction','commercial','caravan'];
    const catalog = await intl.loadUnifiedCatalog();
    const originalBrandOptions=[...brandSelect.options].map(o=>({value:o.value,label:o.textContent}));
    const categorySpecFields = intl.SPEC_FIELDS;
    const typeSelect = form.elements.namedItem('vehicle_type');
    const typeField = typeSelect.closest('.field');
    const equipment = $('#equipmentGrid');
    const equipmentSection = equipment.closest('.form-section');
    const equipmentHeading = equipmentSection.querySelector('h2');
    const carEquipment = [...equipment.children];
    const carEquipmentHeading = equipmentHeading.innerHTML;
    const conditions = form.elements.namedItem('is_credit').closest('.row-wrap');
    const extraConditions = document.createElement('span');
    extraConditions.style.display = 'contents';
    conditions.append(extraConditions);
    const title = document.querySelector('main h1');
    const carTitle = staticText('Avtomobil elanı yerləşdir');
    const placeholders = ['model','generation','trim','description'].map(name => {
      const control = form.elements.namedItem(name);
      return [control, control.placeholder];
    });
    const specialistTitle = {az:'Elan yerləşdir',en:'Post a listing',ru:'Подать объявление',tr:'İlan ver',ka:'განცხადების დამატება'};
    const specialistEquipmentTitle = {az:'Təchizat',en:'Equipment',ru:'Оснащение',tr:'Donanım',ka:'აღჭურვილობა'};
    const choose = {az:'Seçin',en:'Select',ru:'Выберите',tr:'Seçin',ka:'აირჩიეთ'};
    const financeOrDocuments = intl.CATEGORY_CONDITIONS;
    const checkbox = feature => {
      const label = document.createElement('label');
      label.className = 'check-chip';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'equipment';
      input.value = feature;
      const text = document.createElement('span');
      text.textContent = intl.featureLabel(feature,lang);
      label.append(input,text);
      return label;
    };
    const specControls = new Map();
    const wholeNumbers = new Set(['axle_count','cabin_count','passenger_capacity','seat_capacity','sleeping_capacity']);
    for (const key of new Set(Object.values(categorySpecFields).flat())) {
      const holder=document.createElement('div');holder.className='field';
      const label=document.createElement('label');
      const input=document.createElement('input');input.id=`listing-spec-${key}`;input.name=`vehicle_spec_${key}`;
      input.type='number';input.min='0';input.step=wholeNumbers.has(key)?'1':'any';
      label.htmlFor=input.id;holder.append(label,input);specWrap.append(holder);
      specControls.set(key,{holder,input,label});
    }
    const refreshSpecs = () => {
      const category = categorySelect.value;
      const visible = categorySpecFields[category] || [];
      for (const [key,{holder,input,label}] of specControls) {
        holder.hidden = !visible.includes(key) || !intl.specApplicable(category,typeSelect.value,key);
        input.disabled = holder.hidden;
        label.textContent = intl.specLabel(key,category,lang);
      }
    };
    const identifierInput = form.elements.namedItem('vin');
    const identifierField = identifierInput.closest('.field');
    const identifierGrid = identifierField.parentElement;
    const identifierHeading = identifierField.querySelector('label');
    const updateIdentifier = () => {
      const category = categorySelect.value;
      const label = intl.identifierLabel(category,typeSelect.value,lang);
      identifierHeading.htmlFor = identifierInput.id = 'listingIdentifier';
      identifierHeading.textContent = label;
      identifierInput.placeholder = label;
      identifierInput.maxLength = category==='car' ? 17 : 80;
    };
    typeSelect.addEventListener('change',updateIdentifier);
    typeSelect.addEventListener('change',refreshSpecs);
    let previousCategory = 'car';
    const carOnlyNames=['mileage','engine_volume','engine_power','fuel','transmission','drivetrain','body_type','color','seats','owners_count','market_origin'];
    const refreshCategory=()=>{
      const category=categoryKeys.includes(categorySelect?.value)?categorySelect.value:'car';
      const isCar=category==='car';
      if(specWrap)specWrap.hidden=isCar;
      const categoryChanged = previousCategory !== category;
      const previousBrand = brandSelect.value;
      form.dataset.vehicleCategory = category;
      for (const [control,original] of placeholders) {
        control.placeholder = isCar ? original : '';
        if(control.name==='model') control.maxLength=isCar ? 80 : 130;
        if (categoryChanged && ['model','generation','trim'].includes(control.name)) control.value = '';
      }
      if (categoryChanged) {
        identifierInput.value = '';
        for (const {input} of specControls.values()) input.value = '';
      }
      const previousType = categoryChanged ? '' : typeSelect.value;
      const types = intl.CATEGORY_TYPES[category] || [];
      typeSelect.replaceChildren(new Option(choose[lang] || choose.en,''), ...types.map(value=>new Option(intl.typeLabel(value,lang),value)));
      typeSelect.value = previousType;
      typeField.hidden = isCar;
      typeSelect.disabled = isCar;
      refreshSpecs();
      (isCar ? identifierGrid : specWrap).append(identifierField);
      identifierField.classList.toggle('listing-specialist-identifier',!isCar);
      updateIdentifier();
      if (title) title.textContent = isCar ? carTitle : (specialistTitle[lang] || specialistTitle.en);
      const features = (intl.CATEGORY_EXTRAS[category] || []).filter(value=>value!=='Kredit'&&value!=='Barter');
      const checked = new Set([...equipment.querySelectorAll(':checked'),...extraConditions.querySelectorAll(':checked')].map(input=>input.value));
      equipment.replaceChildren(...(isCar ? carEquipment : features.filter(value=>!financeOrDocuments.has(value)).map(checkbox)));
      extraConditions.replaceChildren(...features.filter(value=>financeOrDocuments.has(value)).map(checkbox));
      equipmentHeading.innerHTML = isCar ? carEquipmentHeading : specialistEquipmentTitle[lang] || specialistEquipmentTitle.en;
      equipmentSection.hidden = equipment.childElementCount === 0;
      for (const input of [...equipment.querySelectorAll('input'),...extraConditions.querySelectorAll('input')]) {
        if (!isCar && !categoryChanged) input.checked = checked.has(input.value);
      }
      for (const name of ['has_accident','is_painted']) {
        const input = form.elements.namedItem(name);
        input.disabled = !isCar;
        input.closest('label').hidden = !isCar;
      }
      for(const name of carOnlyNames){const el=form.elements.namedItem(name);if(!el||el instanceof RadioNodeList)continue;
        const field=el.closest('.field');if(field)field.hidden=!isCar;
        el.disabled=!isCar;el.required=isCar&&name==='mileage';
      }
      const options = isCar ? originalBrandOptions : [
        {value:'',label:choose[lang] || choose.en},
        ...Object.keys(catalog?.[category] || {}).sort(byLocale).map(value=>({value,label:value}))
      ];
      brandSelect.replaceChildren(...options.map(item=>new Option(item.label,item.value)));
      if (!categoryChanged && options.some(item=>item.value===previousBrand)) brandSelect.value = previousBrand;
      previousCategory = category;
      brandSelect.dispatchEvent(new Event('change',{bubbles:true}));
    };
    categorySelect?.addEventListener('change',refreshCategory);
    refreshCategory();
    form.dataset.avListingReady='1';
    form.dispatchEvent(new Event('avtovip:listing-ready'));

    let selectedListingFiles=[],existingUrls=[],editRow=null,removedExisting=[];
    const videoInput=$('#listingVideo'),videoStatus=$('#listingVideoStatus'),removeVideo=$('#listingRemoveVideo');
    const videoRemoveLabel=$('#listingRemoveVideoLabel');
    setupFriendlyFileInput(videoInput,{kind:'video',status:videoStatus});
    const previewUrls=new Map();
    const previewUrl=file=>{if(!previewUrls.has(file))previewUrls.set(file,URL.createObjectURL(file));return previewUrls.get(file)};
    const prunePreviewUrls=()=>{for(const [file,url] of previewUrls){if(!selectedListingFiles.includes(file)){URL.revokeObjectURL(url);previewUrls.delete(file)}}};
    window.addEventListener('pagehide',()=>{for(const url of previewUrls.values())URL.revokeObjectURL(url);previewUrls.clear()},{once:true});
    const updateVideoStatus=()=>{if(!videoStatus)return;const f=videoInput?.files?.[0];videoStatus.textContent=f?`${f.name} (${(f.size/1048576).toFixed(1)} MB)`:(editRow?.video_url&&!removeVideo?.checked?staticText('Mövcud video saxlanılır.'):staticText('Video seçilməyib.'));};
    videoInput?.addEventListener('change',()=>{if(videoInput.files?.[0]?.size>50*1024*1024){videoInput.value='';toast('Video maksimum 50 MB ola bilər.','error')}if(videoInput.files?.length&&removeVideo)removeVideo.checked=false;updateVideoStatus()});
    removeVideo?.addEventListener('change',()=>{if(removeVideo.checked&&videoInput)videoInput.value='';updateVideoStatus()});
    const drawEditPreview=()=>{
      if(!preview)return;
      const old=existingUrls.map((u,i)=>`<div class="upload-tile av-existing-upload"><img src="${esc(u)}" alt=""><button type="button" class="upload-remove" data-remove-existing="${i}" aria-label="Sil"><i class="fa-solid fa-xmark"></i></button></div>`).join('');
      const fresh=selectedListingFiles.map((f,i)=>`<div class="upload-tile"><img src="${previewUrl(f)}" alt=""><button type="button" class="upload-remove" data-remove-new="${i}" aria-label="Sil"><i class="fa-solid fa-xmark"></i></button></div>`).join('');
      preview.innerHTML=old+fresh;prunePreviewUrls();
    };
    const syncListingFiles=()=>{const dt=new DataTransfer();selectedListingFiles.slice(0,Math.max(0,15-existingUrls.length)).forEach(f=>dt.items.add(f));files.files=dt.files;selectedListingFiles=[...dt.files];prunePreviewUrls();if(editId)drawEditPreview();else renderPreview(files.files,preview,index=>{selectedListingFiles.splice(index,1);syncListingFiles()})};
    files?.addEventListener('change',async()=>{const incoming=[...files.files];if(!incoming.length)return;try{for(const original of incoming){if(selectedListingFiles.length>=Math.max(0,15-existingUrls.length))break;const key=original.name+'|'+original.size+'|'+original.lastModified;if(selectedListingFiles.some(x=>(x.__avOriginalKey||`${x.name}|${x.size}|${x.lastModified}`)===key))continue;const f=await db.prepareImage(original,{maxWidth:1800,maxHeight:1800,quality:.90,maxBytes:4_000_000,progressTitle:'Şəkil hazırlanır...'});Object.defineProperty(f,'__avOriginalKey',{value:key,enumerable:false});selectedListingFiles.push(f)}syncListingFiles();db.mediaProgressHide()}catch(err){db.mediaProgressHide();toast(err.message,'error')}});
    if(editId){
      document.body.classList.add('av-edit-listing');if(files)files.required=false;
      const {data,error}=await sb.from('av_listings').select('*').eq('id',editId).eq('user_id',user.id).maybeSingle();
      if(error||!data){toast(error?.message||'Elan tapılmadı və ya bu elanı redaktə etmək icazəniz yoxdur.','error');setTimeout(()=>location.href='profile.html',900);return}
      editRow=data;existingUrls=[...(data.image_urls||[])];if(videoRemoveLabel)videoRemoveLabel.hidden=!data.video_url;updateVideoStatus();form.dataset.avHydrating='1';
      const title=document.querySelector('.form-shell h1');if(title){title.textContent='Elanı redaktə et';title.insertAdjacentHTML('beforeend','<span class="av-edit-title-note"><i class="fa-solid fa-pen"></i> Mövcud elan</span>')}
      const submit=$('#submitListing');if(submit)submit.innerHTML='<i class="fa-solid fa-check"></i> Dəyişiklikləri yadda saxla';
      const imageSection=files?.closest('.form-section');imageSection?.querySelector('.form-note')?.insertAdjacentHTML('afterend','<p class="av-existing-images-note">Mövcud şəkillər saxlanılır. İstədiyinizi × ilə silə, yeni şəkil əlavə edə bilərsiniz. Ümumi maksimum 15 şəkildir.</p>');
      const ensureOption=(el,val)=>{if(!el||el.tagName!=='SELECT'||val==null||val==='')return;if(![...el.options].some(o=>String(o.value)===String(val))){const o=document.createElement('option');o.value=String(val);o.textContent=String(val);el.append(o)}};
      const set=(name,val,{event='change'}={})=>{const el=form?.elements?.namedItem(name);if(!el||el instanceof RadioNodeList)return;ensureOption(el,val);el.value=val??'';el.dispatchEvent(new Event(event,{bubbles:true}))};
      const wait=(ms=60)=>new Promise(r=>setTimeout(r,ms));
      /* Hydrate edit values in dependency order. Async catalog/location listeners can
         repopulate selects, so dependent values are restored only after their options exist. */
      set('vehicle_category',categoryKeys.includes(data.vehicle_category)?data.vehicle_category:'car');
      const savedSpecs=data.vehicle_specs&&typeof data.vehicle_specs==='object'?data.vehicle_specs:{};
      set('vehicle_type',savedSpecs.vehicle_type==='Kem per'?'Kemper':savedSpecs.vehicle_type);
      for(const key of categorySpecFields[categorySelect?.value]||[]){
        const control=specControls.get(key)?.input;
        const value = savedSpecs[key] ?? (key==='mileage_km' && data.mileage>0 ? data.mileage : null);
        if(control&&value!=null&&Number.isFinite(Number(value)))control.value=String(value);
      }

      set('brand',intl.canonicalBrand(categorySelect.value,data.brand));await wait(120);
      const dhCanada=categorySelect.value==='aircraft'&&intl.canonicalBrand('aircraft',data.brand)==='De Havilland Canada';
      const modelValue=dhCanada?String(data.model||'').replace(/^Canada DHC-8-400 Dash 8Q$/,'Dash 8-400').replace(/^Canada (?=DHC-)/,''):data.model;
      set('model',modelValue,{event:'input'});
      ['generation','trim','district','price','year','mileage','engine_volume','engine_power','seats','owners_count','market_origin','vin','description','phone','whatsapp_phone'].forEach(k=>set(k,k==='vin'&&data.vehicle_category!=='car'?(data.vehicle_specs?.identifier??data.vin):data[k],{event:'input'}));
      const countryEl=form.elements.namedItem('country_code');
      if(countryEl&&data.country_code){
        ensureOption(countryEl,data.country_code);countryEl.value=data.country_code;countryEl.dispatchEvent(new Event('change',{bubbles:true}));
        await countryEl.avLocationReady;
        if(data.state_name)set('state_name',data.state_name);
        set('city',data.city,{event:'input'});
      }else{set('state_name',data.state_name);set('city',data.city,{event:'input'})}
      /* Country selection may auto-change currency; restore the saved listing value last. */
      ['currency','body_type','color','fuel','transmission','drivetrain'].forEach(k=>set(k,data[k]));
      set('condition',data.is_new===true?'new':data.is_new===false?'used':(data.condition||''));
      ['is_credit','is_barter','has_accident','is_painted'].forEach(k=>{const el=form.elements.namedItem(k);if(el)el.checked=!!data[k]});
      const equipmentRaw=Array.isArray(data.equipment)?data.equipment:(typeof data.equipment==='string'?(()=>{try{return JSON.parse(data.equipment)}catch{return data.equipment.split(',')}})():[]);const fold=v=>String(v||'').trim().toLocaleLowerCase('az').normalize('NFD').replace(/[\u0300-\u036f]/g,'');const selectedEq=new Set((equipmentRaw||[]).map(fold));for(const cb of form.querySelectorAll('input[name="equipment"]'))cb.checked=selectedEq.has(fold(cb.value));
      /* A final pass runs after async make/location/custom-select listeners settle. This
         keeps the database row authoritative while editing and prevents a delayed UI
         listener from blanking city/model or restoring stale draft values. */
      await wait(180);
      ['model','generation','trim','district','price','year','mileage','engine_volume','engine_power','seats','owners_count','market_origin','vin','description','phone','whatsapp_phone'].forEach(k=>set(k,k==='vin'&&data.vehicle_category!=='car'?(data.vehicle_specs?.identifier??data.vin):data[k],{event:'input'}));
      set('city',data.city,{event:'input'});['currency','body_type','color','fuel','transmission','drivetrain'].forEach(k=>set(k,data[k]));set('condition',data.is_new===true?'new':data.is_new===false?'used':(data.condition||''));
      ['is_credit','is_barter','has_accident','is_painted'].forEach(k=>{const el=form.elements.namedItem(k);if(el)el.checked=!!data[k]});for(const cb of form.querySelectorAll('input[name="equipment"]'))cb.checked=selectedEq.has(fold(cb.value));
      form.dataset.avHydrating='0';form.dispatchEvent(new Event('input',{bubbles:true}));form.dispatchEvent(new Event('change',{bubbles:true}));
      drawEditPreview();
      preview?.addEventListener('click',e=>{const a=e.target.closest('[data-remove-existing]'),b=e.target.closest('[data-remove-new]');if(a){const i=Number(a.dataset.removeExisting),[u]=existingUrls.splice(i,1);if(u)removedExisting.push(u);drawEditPreview()}else if(b){selectedListingFiles.splice(Number(b.dataset.removeNew),1);syncListingFiles()}});
    }
    form?.addEventListener('submit',async e=>{
      e.preventDefault();const btn=$('#submitListing');if(db.mediaBusy())return;const finish=db.beginMediaOperation();btn.disabled=true;setStatus('#listingStatus',editId?'Dəyişikliklər saxlanılır...':'Şəkillər yüklənir...');
      const uploadedPaths=[],newUrls=[];let savedToDb=false;
      try{
        const fd=new FormData(form);
        const currency=String(fd.get('currency')||'').trim().toUpperCase();
        if(!intl.listingCurrencies.has(currency) && currency!==editRow?.currency)throw new Error(staticText('Elan üçün valyuta seçin.'));
        if(String(fd.get('country_code')||'').toUpperCase()==='AM'||currency==='AMD')throw new Error('Bu ölkə/valyuta bazarda aktiv deyil.');
        const imageFiles=[...files.files].slice(0,15-existingUrls.length);
        if(!editId&&imageFiles.length<3)throw new Error('Minimum 3 avtomobil şəkli əlavə edin.');
        if(editId&&existingUrls.length+imageFiles.length<3)throw new Error('Elan üçün minimum 3 şəkil qalmalıdır.');
        for(const original of imageFiles){
          if(original.size>10*1024*1024)throw new Error(`${original.name} 10 MB-dan böyükdür.`);
          const file=await db.prepareImage(original,{maxWidth:1800,maxHeight:1800,quality:.90,maxBytes:4_000_000});
          db.mediaProgress('Yüklənir...',97,'Şəkil VelozaGo-ya əlavə olunur...');const up=await db.upload('elan-images',user.id,file,'listings');uploadedPaths.push(up.path);newUrls.push(up.url);
        }
        const selectedVideo=videoInput?.files?.[0]||null;
        let newVideoUrl=null;
        if(selectedVideo){
          if(selectedVideo.size>50*1024*1024)throw new Error('Video maksimum 50 MB ola bilər.');
          if(!db.isVideoFile(selectedVideo))throw new Error('Video MP4 və ya WebM formatında olmalıdır.');
          const prepared=await db.transcodeVideo(selectedVideo,{maxWidth:1280,maxHeight:1280,progressTitle:'Video hazırlanır...'});
          if(prepared.size>50*1024*1024)throw new Error('Hazırlanmış video 50 MB limitini keçir.');
          const videoUp=await db.upload('elan-images',user.id,prepared,'listings');
          uploadedPaths.push(videoUp.path);newVideoUrl=videoUp.url;
        }
        const vinValue=String(fd.get('vin')||'').trim().toUpperCase();
        const payload={brand:fd.get('brand'),model:fd.get('model')?.trim(),generation:fd.get('generation')?.trim(),trim:fd.get('trim')?.trim(),year:Number(fd.get('year')),price:Number(fd.get('price')),currency,country_code:fd.get('country_code')||'AZ',state_name:fd.get('state_name')||null,city:fd.get('city'),district:fd.get('district')?.trim()||null,body_type:fd.get('body_type'),color:fd.get('color'),fuel:fd.get('fuel'),transmission:fd.get('transmission'),drivetrain:fd.get('drivetrain'),engine_volume:fd.get('engine_volume')?Number(fd.get('engine_volume')):null,engine_power:fd.get('engine_power')?Number(fd.get('engine_power')):null,mileage:Number(fd.get('mileage')||0),seats:fd.get('seats')?Number(fd.get('seats')):null,owners_count:fd.get('owners_count')?Number(fd.get('owners_count')):null,market_origin:fd.get('market_origin')?.trim()||null,vin:vinValue||null,description:fd.get('description')?.trim()||null,phone:fd.get('phone')?.trim(),whatsapp_phone:fd.get('whatsapp_phone')?.trim()||null,is_new:fd.get('condition')==='new',is_credit:fd.get('is_credit')==='on',is_barter:fd.get('is_barter')==='on',has_accident:fd.get('has_accident')==='on',is_painted:fd.get('is_painted')==='on',equipment:fd.getAll('equipment'),image_urls:[...existingUrls,...newUrls]};
        const category=categoryKeys.includes(fd.get('vehicle_category'))?fd.get('vehicle_category'):'car';
        payload.video_url=newVideoUrl||(editId&&!removeVideo?.checked?editRow?.video_url:'')||'';
        // Existing elanlar schema has NOT NULL text columns. Never send null
        // for optional fields: a single null rejects the entire media listing.
        for(const field of ['generation','trim','market_origin','vin','description','whatsapp_phone','video_url']){
          if(payload[field] == null)payload[field]='';
        }
        payload.vehicle_category=category;
        if(category!=='car')payload.vin='';
        payload.vehicle_specs=category==='car'?{}:{
          ...(editRow?.vehicle_category===category ? editRow.vehicle_specs : {}),
          vehicle_type:String(fd.get('vehicle_type')||'').trim()
        };
        if(category!=='car'){
          if(vinValue)payload.vehicle_specs.identifier=vinValue;
          else delete payload.vehicle_specs.identifier;
        }
        if(category!=='car')for(const key of categorySpecFields[category]||[]){
          const raw=fd.get(`vehicle_spec_${key}`);
          if(raw===null){
            if (payload.vehicle_specs.vehicle_type !== editRow?.vehicle_specs?.vehicle_type) delete payload.vehicle_specs[key];
            continue;
          }
          if(String(raw).trim()===''){delete payload.vehicle_specs[key];continue;}
          const value=Number(raw);
          if(!Number.isFinite(value)||value<0)throw new Error(`${intl.specLabel(key,category,lang)} düzgün daxil edilməyib.`);
          payload.vehicle_specs[key]=value;
        }
        // Existing elanlar columns may be NOT NULL; use empty strings rather
        // than null for car-only selectors in non-car categories.
        if(category!=='car')for(const name of ['body_type','color','fuel','transmission','drivetrain'])payload[name]='';
        if(category!=='car' && editRow?.vehicle_category===category && Array.isArray(editRow.equipment)) {
          const controls = new Set((intl.CATEGORY_EXTRAS[category] || []).filter(value=>value!=='Kredit'&&value!=='Barter'));
          payload.equipment.push(...editRow.equipment.filter(value=>!controls.has(value)));
        }
        if(category!=='car' && payload.vehicle_specs.mileage_km != null)payload.mileage=payload.vehicle_specs.mileage_km;
        if(!payload.brand||!payload.model||!payload.year||!payload.price||!payload.phone)throw new Error('Vacib sahələri doldurun.');
        if(editId){
          const {error}=await sb.from('elanlar').update(payload).eq('id',editId).eq('user_id',user.id);if(error)throw error;savedToDb=true;
          for(const mediaUrl of [...newUrls,...(newVideoUrl?[newVideoUrl]:[])]){try{await db.linkR2Media(mediaUrl,'listing',editId)}catch(linkError){console.warn('[AvtoVIP listing link] reconciliation needed',linkError)}}
          const staleMedia=[...removedExisting];
          if(editRow?.video_url&&editRow.video_url!==payload.video_url)staleMedia.push(editRow.video_url);
          let staleCleanupError=null;if(staleMedia.length)try{await db.removeUrls('elan-images',staleMedia,'listing',editId)}catch(err){staleCleanupError=err;console.warn('[AvtoVIP stale listing media]',err)}
          db.mediaProgressHide();localStorage.removeItem((window.avSlots?.draft||'avtovip-listing-draft-v2'));setStatus('#listingStatus',staleCleanupError?'Elan yeniləndi, köhnə media təmizlənməsi təsdiqlənmədi.':'Elan yeniləndi.',staleCleanupError?'error':'success');toast(staleCleanupError?'Elan yeniləndi, köhnə media təmizlənməsi təsdiqlənmədi.':'Elan məlumatları yeniləndi.',staleCleanupError?'error':'success');setTimeout(()=>location.href=`elan.html?id=${editId}`,700)
        }else{
          const createPayload={...payload,user_id:user.id,status:'approved',published_at:new Date().toISOString()};
          const {data,error}=await sb.from('elanlar').insert(createPayload).select('id').single();if(error)throw error;savedToDb=true;for(const mediaUrl of [...newUrls,...(newVideoUrl?[newVideoUrl]:[])]){try{await db.linkR2Media(mediaUrl,'listing',data.id)}catch(linkError){console.warn('[AvtoVIP listing link] reconciliation needed',linkError)}}
          db.mediaProgressHide();localStorage.removeItem((window.avSlots?.draft||'avtovip-listing-draft-v2'));setStatus('#listingStatus','Elan uğurla yerləşdirildi.','success');toast('Elan yayımlandı.','success');setTimeout(()=>location.href=`profile.html?created=${data.id}`,900)
        }
      }catch(err){
        db.mediaProgressHide();
        if(!savedToDb&&uploadedPaths.length)await db.removePaths('elan-images',uploadedPaths).catch(()=>{});
        const message=/elanlar_currency_(?:supported_)?check/.test(err.message)
          ? staticText('Bu valyuta elan bazasında qəbul edilmədi.')
          : err.message;
        setStatus('#listingStatus',message,'error');toast(message,'error')
      }finally{btn.disabled=false;finish()}
    });
  }
  // New-listing preview URLs are stable between rerenders and revoked on removal.
  const createListingPreviewUrls=new Map();
  window.addEventListener('pagehide',()=>{for(const url of createListingPreviewUrls.values())URL.revokeObjectURL(url);createListingPreviewUrls.clear()});
  function renderPreview(files,root,onRemove){
    if(!root)return;
    const selected=[...files].slice(0,15);
    for(const [file,url] of createListingPreviewUrls){if(!selected.includes(file)){URL.revokeObjectURL(url);createListingPreviewUrls.delete(file)}}
    root.innerHTML=selected.map((f,i)=>{
      let url=createListingPreviewUrls.get(f);
      if(!url){url=URL.createObjectURL(f);createListingPreviewUrls.set(f,url)}
      return `<div class="upload-tile"><img src="${url}" alt="">${onRemove?`<button type="button" class="upload-remove" data-remove-upload="${i}" aria-label="Remove"><i class="fa-solid fa-xmark"></i></button>`:''}</div>`
    }).join('');
    if(onRemove)root.onclick=e=>{const b=e.target.closest('[data-remove-upload]');if(b)onRemove(Number(b.dataset.removeUpload))};
  }

  async function normalizeStoryVideo(file){
    return db.transcodeVideo(file,{maxWidth:720,maxHeight:1280,progressTitle:'Hekayə videosu hazırlanır...'});
  }

  async function initCreateStory(){
    const user=await db.requireAuth();if(!user)return;
    const form=$('#storyForm'),media=$('#storyMedia'),caption=$('#storyCaption'),captionCount=$('#storyCaptionCount');setupFriendlyFileInput(media,{kind:'media'});
    const updateCaptionCount=()=>{if(captionCount)captionCount.textContent=String(Math.min(50,(caption?.value||'').length))};
    caption?.addEventListener('input',()=>{if(caption.value.length>50)caption.value=caption.value.slice(0,50);updateCaptionCount()});
    updateCaptionCount();
    let storyPreviewUrl='',storyPreparedFile=null,storySelectionVersion=0;
    const clearStoryPreviewUrl=()=>{if(storyPreviewUrl){URL.revokeObjectURL(storyPreviewUrl);storyPreviewUrl=''}};
    media?.addEventListener('change',async()=>{
      const f=media.files[0],box=$('#storyPreview');if(!box)return;const selectionVersion=++storySelectionVersion;storyPreparedFile=null;clearStoryPreviewUrl();box.innerHTML='';if(!f)return;
      storyPreviewUrl=URL.createObjectURL(f);
      const previewIsVideo=f.type.startsWith('video/')||/\.(mp4|mov|m4v|webm|mkv|avi|3gp|3g2|mpeg|mpg|mts|m2ts|ts)$/i.test(f.name||'');
      if(previewIsVideo){
        const v=document.createElement('video');v.src=storyPreviewUrl;v.muted=true;v.playsInline=true;v.preload='metadata';v.autoplay=true;v.loop=true;v.setAttribute('playsinline','');box.append(v);
        v.addEventListener('loadedmetadata',()=>{v.play().catch(()=>{})},{once:true});
        v.addEventListener('error',()=>{box.innerHTML='<div class="muted small" style="padding:14px;text-align:center">Video seçildi. Göndərilərkən avtomatik hazırlanacaq.</div>'},{once:true});
      }else if(f.type.startsWith('image/')||db.isHeicFile(f)){
        const img=document.createElement('img');img.alt='Hekayə önbaxışı';box.append(img);
        if(db.isHeicFile(f)){db.prepareImage(f,{maxWidth:1440,maxHeight:1920,quality:.92,maxBytes:3500000,progressTitle:'Hekayə şəkli hazırlanır...'}).then(prepared=>{if(selectionVersion!==storySelectionVersion||media.files[0]!==f)return;storyPreparedFile=prepared;clearStoryPreviewUrl();storyPreviewUrl=URL.createObjectURL(prepared);img.src=storyPreviewUrl;db.mediaProgressHide()}).catch(()=>{img.alt='Şəkil seçildi';db.mediaProgressHide()})}else img.src=storyPreviewUrl;
      }else box.innerHTML='<div class="muted small" style="padding:14px;text-align:center">Şəkil və ya video seçin.</div>';
    });
    form?.addEventListener('submit',async e=>{
      e.preventDefault();const btn=$('#storySubmit');if(db.mediaBusy())return;const finish=db.beginMediaOperation();btn.disabled=true;let uploaded=null,storyId=null;
      try{
        const original=media.files[0];if(!original)throw new Error('Şəkil və ya video seçin.');const submittedSelection=storySelectionVersion;
        const captionText=String(caption?.value||'').trim();if(!captionText)throw new Error('Qısa mətn boş qala bilməz.');if(captionText.length>50)throw new Error('Qısa mətn maksimum 50 simvol ola bilər.');
        const looksVideo=original.type.startsWith('video/')||/\.(mp4|mov|m4v|webm|mkv|avi|3gp|3g2|mpeg|mpg|mts|m2ts|ts)$/i.test(original.name||'');
        if(looksVideo&&original.size>50*1024*1024)throw new Error('Video maksimum 50 MB ola bilər.');
        const file=(original.type.startsWith('image/')||db.isHeicFile(original))
          ?(storyPreparedFile||await db.prepareImage(original,{maxWidth:1440,maxHeight:1920,quality:.92,maxBytes:3_500_000,progressTitle:'Hekayə şəkli hazırlanır...'}))
          :looksVideo?await normalizeStoryVideo(original):original;
        if(!file.type.startsWith('image/')&&!file.type.startsWith('video/'))throw new Error('Şəkil və ya video seçin.');
        if(file.size>50*1024*1024)throw new Error('Hazırlanmış media 50 MB limitini keçir.');
        if(storySelectionVersion!==submittedSelection||media.files[0]!==original)throw new Error('Seçilmiş media dəyişib. Yenidən göndərin.');
        const isVideo=file.type.startsWith('video/');
        const localPreview=URL.createObjectURL(file);
        const preparedFrame=isVideo?videoStoryPoster(localPreview,960,.84).catch(()=>null):Promise.resolve(localPreview);
        try{
        db.mediaProgress('Yüklənir...',97,'Hekayə VelozaGo-ya əlavə olunur...');uploaded=await db.upload('story-media',user.id,file,'stories');db.mediaProgressHide();
        const activeAt=new Date(),expiresAt=new Date(activeAt.getTime()+24*60*60*1000);
        const payload={user_id:user.id,listing_id:$('#storyListing')?.value||null,media_url:uploaded.url,media_type:file.type.startsWith('video/')?'video':'image',caption:captionText,status:'active',active_at:activeAt.toISOString(),expires_at:expiresAt.toISOString()};
        const {data:story,error}=await sb.from('stories').insert(payload).select('id,status,active_at,expires_at').single();if(error)throw error;storyId=story.id;try{await db.linkR2Media(uploaded.url,'story',storyId)}catch(linkError){console.warn('[AvtoVIP story link] reconciliation needed',linkError)}

        /* Free stories must be active immediately for every authenticated owner.
           DB migration v159 also enforces this at INSERT time. This RPC is only a
           compatibility fallback for databases that still have the old payment trigger. */
        let finalStory=story;
        if(String(finalStory?.status||'')!=='active'){
          const publish=await sb.rpc('publish_own_story_v2',{p_story_id:storyId});
          if(publish.error){
            console.warn('Story owner publish fallback:',publish.error);
            throw new Error('Hekayə avtomatik aktivləşdirilə bilmədi.');
          }
          finalStory=Array.isArray(publish.data)?publish.data[0]:publish.data;
        }
        if(String(finalStory?.status||'')!=='active'){
          const verify=await sb.from('stories').select('id,status,active_at,expires_at').eq('id',storyId).eq('user_id',user.id).maybeSingle();
          if(verify.error||String(verify.data?.status||'')!=='active')throw new Error('Hekayə avtomatik aktivləşdirilə bilmədi.');
          finalStory=verify.data;
        }

        /* Best-effort cleanup if an old payment trigger created an obsolete pending row. */
        await sb.from('payment_requests').delete().eq('user_id',user.id).eq('target_type','story').eq('target_id',storyId).eq('status','pending').then(()=>{}).catch(()=>{});

        let preview=await preparedFrame;
        if(!preview&&isVideo&&original!==file){
          const originalPreview=URL.createObjectURL(original);
          try{preview=await videoStoryPoster(originalPreview,960,.84)}catch{}
          finally{URL.revokeObjectURL(originalPreview)}
        }
        if(preview){
          const saveFrame=isVideo&&viewerFrameSafe(preview)
            ? sb.from('story_viewer_frames').upsert({story_id:storyId,frame:preview},{onConflict:'story_id',ignoreDuplicates:true})
            : null;
          await Promise.allSettled([saveStoryPoster(storyId,preview),saveGuestStoryPreview(storyId,preview),saveFrame]);
        }
        }finally{URL.revokeObjectURL(localPreview)}
        toast('Hekayə paylaşıldı.','success');setStatus('#storyStatus','','success');form.reset();updateCaptionCount();clearStoryPreviewUrl();$('#storyPreview').innerHTML='';
      }catch(err){db.mediaProgressHide();let storyRolledBack=!storyId;if(storyId){try{const rollback=await sb.from('stories').delete().eq('id',storyId).eq('user_id',user.id).select('id');storyRolledBack=!rollback.error&&rollback.data?.some(row=>row.id===storyId)}catch(rollbackError){console.warn('[AvtoVIP story rollback]',rollbackError)}}if(storyRolledBack&&uploaded?.path)await db.removePaths('story-media',[uploaded.path]).catch(()=>{});toast(err.message,'error');setStatus('#storyStatus',err.message,'error')}finally{btn.disabled=false;finish()}
    });
    const {data:list}=await sb.from('av_listings').select('id,brand,model,year').eq('user_id',user.id).eq('status','approved').order('created_at',{ascending:false});const sel=$('#storyListing');if(sel)sel.innerHTML=`<option value="">${esc(staticText('Elana bağlama'))}</option>`+(list||[]).map(x=>`<option value="${x.id}">${esc(x.brand)} ${esc(x.model)} ${x.year}</option>`).join('');
  }

  async function initFavorites(){
    const user=await db.requireAuth();if(!user)return;const root=$('#favoritesGrid');bindCardActions(root);const {data,error}=await sb.from('favorites').select('listing_id,notify_price_drop,elanlar(*)').eq('user_id',user.id).order('created_at',{ascending:false});if(error){root.innerHTML=`<div class="empty-state">${esc(error.message)}</div>`;return}const listings=(data||[]).map(x=>x.elanlar).filter(Boolean);root.innerHTML=listings.length?listings.map(x=>listingCard(x,new Set(listings.map(z=>z.id)))).join(''):`<div class="empty-state">${esc(runtimeText('Sevimli elanınız yoxdur.'))}</div>`;
  }

  async function initCompare(){
    const ids=compareIds();const root=$('#compareRoot');if(!ids.length){root.innerHTML='<div class="empty-state">Müqayisə üçün elan kartlarında “Müqayisə” düyməsinə toxunun.</div>';return}const {data,error}=await sb.from('av_listings').select('*').in('id',ids);if(error){root.innerHTML=esc(error.message);return}const arr=ids.map(id=>(data||[]).find(x=>x.id===id)).filter(Boolean);const carRows=[['Yürüş',x=>`${Number(x.mileage||0).toLocaleString(locale())} km`],['Mühərrik',x=>x.engine_volume?`${x.engine_volume} L`:'-'],['Güc',x=>x.engine_power?`${x.engine_power} a.g.`:'-'],['Yanacaq',x=>x.fuel],['Sürətlər qutusu',x=>x.transmission],['Ötürücü',x=>x.drivetrain],['Ban',x=>x.body_type],['Rəng',x=>x.color]];
    const groups = new Map();
    for (const row of arr) {
      const category = row.vehicle_category || 'car';
      if (!groups.has(category)) groups.set(category,[]);
      groups.get(category).push(row);
    }
    root.innerHTML = [...groups].map(([category, listings])=>{
      const common=[['Qiymət',x=>money(x.price,x.currency)],['İl',x=>x.year],['Vəziyyət',x=>x.is_new?'Yeni':'Sürülmüş']];
      const lookups = new Map(listings.map(row=>[row.id,new Map(intl.listingSpecs(row,lang).map(([key,,value])=>[key,value]))]));
      const specialistRows = [['Nəqliyyat növü',row=>intl.typeLabel(row.vehicle_specs?.vehicle_type,lang)],
        ...(intl.SPEC_FIELDS[category]||[]).filter(key=>listings.some(row=>intl.specApplicable(category,row.vehicle_specs?.vehicle_type,key)))
        .map(key=>[intl.specLabel(key,category,lang),row=>lookups.get(row.id).get(key)])];
      const identifierNames = [...new Set(listings.map(row=>intl.identifierLabel(category,row.vehicle_specs?.vehicle_type,lang)))];
      const rows=[...common,...(category==='car'?carRows:specialistRows),['Kredit',x=>x.is_credit?'Bəli':'Xeyr'],['Barter',x=>x.is_barter?'Bəli':'Xeyr'],
        ...identifierNames.map(name=>[name,row=>intl.identifierLabel(category,row.vehicle_specs?.vehicle_type,lang)===name?(row.vehicle_specs?.identifier||row.vin):null])];
      return `<div class="compare-wrap panel"><table class="compare-table"><thead><tr><th>${esc(staticText('Parametr'))}</th>${listings.map(x=>`<th><div class="compare-photo-wrap"><img class="compare-photo" src="${esc(x.image_urls?.[0]||'assets/img/brand/icon-512.png')}" alt=""><button type="button" class="compare-remove" data-remove-compare="${esc(x.id)}" aria-label="${esc(staticText('Sil')+': '+x.brand+' '+x.model)}"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><div><a href="elan.html?id=${esc(x.id)}"><strong>${esc(x.brand)} ${esc(x.model)}</strong></a></div></th>`).join('')}</tr></thead><tbody>${rows.map(([n,f])=>`<tr><td>${esc(staticText(n))}</td>${listings.map(x=>`<td>${esc(staticText(f(x)??'-'))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }).join('');
    root.onclick=e=>{const b=e.target.closest('[data-remove-compare]');if(b){setCompareIds(compareIds().filter(x=>x!==b.dataset.removeCompare));initCompare()}};
  }


  const COUNTRY_CURRENCY={AZ:'AZN',RU:'RUB',TR:'TRY',GE:'GEL',US:'USD',GB:'GBP',EU:'EUR',DE:'EUR',FR:'EUR',IT:'EUR',ES:'EUR',NL:'EUR',BE:'EUR',AT:'EUR',IE:'EUR',PT:'EUR',FI:'EUR',GR:'EUR',CA:'CAD',AU:'AUD',JP:'JPY',CN:'CNY',KR:'KRW',KZ:'KZT',UZ:'UZS',AE:'AED',CH:'CHF',SE:'SEK',NO:'NOK',PL:'PLN'};
  function currencyForProfile(p){return p?.wallet_currency||p?.preferred_currency||COUNTRY_CURRENCY[String(p?.country_code||'AZ').toUpperCase()]||'USD'}
  function localizeFinanceCurrencyHint(currency){const b=$('#walletTopupBtn');if(b)b.dataset.currency=currency}

  async function initProfile(){
    const user=await db.requireAuth();if(!user)return;const profile=await db.getProfile(user.id);currentProfile=profile;
    $('#profileAvatar').src=profile?.avatar_url||'assets/img/brand/icon-192.png';
    const profileAvatarLabel=$('#profileAvatar')?.closest('label');if(profileAvatarLabel){profileAvatarLabel.classList.add('profile-avatar-shell','avatar-shell',profile?.membership_tier||'free');profileAvatarLabel.classList.toggle('is-verified',!!profile?.is_verified);profileAvatarLabel.querySelectorAll('.avatar-crown,.avatar-gem').forEach(x=>x.remove());if(profile?.membership_tier==='vip')profileAvatarLabel.insertAdjacentHTML('beforeend','<i class="fa-solid fa-crown avatar-crown" aria-label="VIP"></i>');else if(profile?.membership_tier==='premium')profileAvatarLabel.insertAdjacentHTML('beforeend','<i class="fa-solid fa-gem avatar-gem" aria-label="Premium"></i>')};
    const country=profile?.country_code||'AZ';
    const profileCountries=intl?.countries?await intl.countries(lang):[];
    const countryMeta=profileCountries.find(x=>x.iso2===country);const flag=countryMeta?.emoji||'';
    $('#profileName').innerHTML=`${profile?.is_verified?verifiedBadge():''}${flag?`<span class="profile-country-flag" data-country="${esc(country)}" aria-label="${esc(country)}">${esc(flag)}</span>`:''}<span class="profile-name-label">${esc([profile?.name,profile?.surname].filter(Boolean).join(' ')||user.email)}</span>`;
    $('#profileEmail').textContent=user.email||'';$('#trustScore').textContent=profile?.trust_score||50;
    const avatar=$('#profileAvatar');avatar?.classList.toggle('vip-avatar',profile?.membership_tier==='vip');avatar?.classList.toggle('premium-avatar',profile?.membership_tier==='premium');
    const profileHead=$('.profile-head');profileHead?.classList.toggle('tier-vip',profile?.membership_tier==='vip');profileHead?.classList.toggle('tier-premium',profile?.membership_tier==='premium');
    const nameBox=$('#profileName');
    const countrySel=$('#profileCountry');if(countrySel&&intl){const countries=profileCountries;countrySel.innerHTML=countries.map(c=>`<option value="${c.iso2}">${c.emoji||''} ${esc(c.displayName||c.name)}</option>`).join('');countrySel.value=country}
    ['name','surname','phone','whatsapp_phone','city','address','bio'].forEach(k=>{const el=$(`[name="${k}"]`);if(el)el.value=profile?.[k]||''});
    const walletCurrency=currencyForProfile(profile);if($('#walletBalance'))$('#walletBalance').textContent=money(profile?.wallet_balance||0,walletCurrency);localizeFinanceCurrencyHint(walletCurrency);
    $('#profileForm')?.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const payload={name:fd.get('name')?.trim(),surname:fd.get('surname')?.trim(),phone:fd.get('phone')?.trim(),whatsapp_phone:fd.get('whatsapp_phone')?.trim(),country_code:fd.get('country_code')||'AZ',preferred_currency:COUNTRY_CURRENCY[String(fd.get('country_code')||'AZ').toUpperCase()]||'USD',city:fd.get('city')?.trim(),address:fd.get('address')?.trim(),bio:fd.get('bio')?.trim()};const {error}=await sb.from('users').update(payload).eq('id',user.id);if(error)toast(error.message,'error');else{localStorage.setItem('avtovip-country',String(payload.country_code).toUpperCase());toast('Profil yeniləndi.','success');loadCurrent()}});
    $('#walletTopupBtn')?.addEventListener('click',async()=>{const currency=currencyForProfile(currentProfile||profile);const value=await uiDialog({title:runtimeText('Balansı artır'),message:`${runtimeText('Balansa əlavə etmək istədiyiniz məbləği yazın')} (${currency}):`,input:true,confirmText:runtimeText('Sorğu yarat')});const amount=Number(String(value||'').replace(',','.'));if(!Number.isFinite(amount)||amount<=0)return;const {error}=await sb.from('payment_requests').insert({user_id:user.id,target_type:'wallet_topup',plan_code:'wallet_topup',amount,currency,payment_method:'payment_request',payer_note:''});if(error)toast(error.message,'error');else{toast(runtimeText('Balans artırma sorğusu yaradıldı.'),'success');loadOwnPayments(user.id)}});
    $('#avatarInput')?.addEventListener('change',async e=>{const original=e.target.files[0];if(!original||db.mediaBusy())return;const finish=db.beginMediaOperation();let up=null,persisted=false;try{const oldUrl=profile?.avatar_url||null;const f=await db.prepareImage(original,{maxWidth:512,maxHeight:512,quality:.78,maxBytes:350_000});up=await db.upload('avatars',user.id,f,'profile');const {error}=await sb.from('users').update({avatar_url:up.url}).eq('id',user.id);if(error)throw error;persisted=true;if(profile)profile.avatar_url=up.url;if(currentProfile?.id===user.id)currentProfile.avatar_url=up.url;try{await db.linkR2Media(up.url,'profile',user.id)}catch(linkError){console.warn('[AvtoVIP avatar link] reconciliation needed',linkError)}$('#profileAvatar').src=up.url;let cleanupError=null;if(oldUrl&&oldUrl!==up.url)try{await db.removeUrls('avatars',[oldUrl],'profile',user.id)}catch(error){cleanupError=error;console.warn('[AvtoVIP avatar cleanup]',error)}toast(cleanupError?'Profil şəkli yeniləndi, köhnə medianın təmizlənməsi yoxlanmalıdır.':'Profil şəkli yeniləndi.',cleanupError?'error':'success')}catch(err){if(!persisted&&up?.path)await db.removePaths('avatars',[up.path]).catch(()=>{});toast(err.message,'error')}finally{finish()}});
    $('#logoutBtn')?.addEventListener('click',async()=>{await sb.auth.signOut();location.href='index.html'});
    await Promise.all([loadOwnListings(user.id),loadOwnPayments(user.id),loadWalletTransactions(user.id)]);
  }
  async function loadOwnListings(uid){
    const {data,error}=await sb.from('av_listings').select('*').eq('user_id',uid).order('created_at',{ascending:false});const root=$('#myListings');if(error){root.textContent=error.message;return}$('#myListingCount').textContent=(data||[]).length;const unit=$('#myListingUnit');if(unit)unit.textContent=({az:'elan',en:'ads',ru:'объявл.',tr:'ilan',ka:'განცხ.'})[lang]||'ads';root.innerHTML=(data||[]).length?(data||[]).map(x=>`<div class="profile-listing"><img src="${esc(x.image_urls?.[0]||'assets/img/brand/icon-192.png')}" alt=""><div class="grow"><div class="space-between"><a href="elan.html?id=${x.id}"><strong>${esc(x.brand)} ${esc(x.model)}</strong></a><span class="status-pill ${x.status}">${esc(t(x.status)||x.status)}</span></div><div class="muted small">${money(x.price,x.currency)} • ${x.year} • ${x.view_count||0} ${esc(staticText('Baxış'))}</div>${x.rejection_reason?`<div class="small" style="color:var(--danger)">${esc(x.rejection_reason)}</div>`:''}<div class="row-wrap" style="margin-top:5px">${x.status==='approved'?`<button class="btn btn-outline btn-sm" data-promote="${x.id}" data-kind="listing_vip"><i class="fa-solid fa-crown"></i> VIP</button><button class="btn btn-outline btn-sm" data-promote="${x.id}" data-kind="listing_premium"><i class="fa-solid fa-gem"></i> Premium</button><button class="btn btn-outline btn-sm" data-sold="${x.id}">${esc(staticText('Satıldı'))}</button>`:''}<button class="btn btn-outline btn-sm" data-delete-listing="${x.id}">${esc(staticText('Sil'))}</button></div></div></div>`).join(''):`<div class="empty-state">${esc(staticText('Hələ elan yerləşdirməmisiniz.'))}</div>`;
    root.onclick=async e=>{const p=e.target.closest('[data-promote]');if(p){openPromotion(p.dataset.promote,p.dataset.kind);return}const s=e.target.closest('[data-sold]');if(s&&await uiDialog({title:'Təsdiq',message:'Elanı “Satılıb” statusuna keçirək?',confirmText:'Təsdiq et'})){const {error}=await sb.from('elanlar').update({status:'sold'}).eq('id',s.dataset.sold);if(error)toast(error.message,'error');else loadOwnListings(uid);return}const d=e.target.closest('[data-delete-listing]');if(d&&await uiDialog({title:'Təsdiq',message:'Bu elanı silmək istəyirsiniz?',confirmText:'Sil',danger:true})){const row=(data||[]).find(x=>x.id===d.dataset.deleteListing);const {error}=await sb.from('elanlar').delete().eq('id',d.dataset.deleteListing);if(error)toast(error.message,'error');else{const oldMedia=[...(row?.image_urls||[]),...(row?.video_url?[row.video_url]:[])];if(oldMedia.length)await db.removeUrls('elan-images',oldMedia,'listing',d.dataset.deleteListing).catch(err=>{console.warn('[AvtoVIP listing cleanup]',err);toast('Elan silindi, lakin media fayllarının R2-dən təmizlənməsi təsdiqlənmədi.','error')});loadOwnListings(uid)}}};
  }
  function openPromotion(id,kind){
    const premium=kind==='listing_premium'; const modal=document.createElement('div');modal.className='modal';modal.innerHTML=`<div class="modal-card"><div class="modal-head"><h3>${premium?'Premium':'VIP'} irəli çəkmə</h3><button class="modal-close"><i class="fa-solid fa-xmark"></i></button></div><div class="modal-body stack"><p class="muted small">Ödəniş üsulu bütün ölkələr üçün universal göstərilir. Mövcud mərhələdə sorğu təhlükəsiz yoxlamaya göndərilir.</p><div class="field"><label>Paket</label><select id="promoPlan"><option value="1d" data-price="${premium?4:3}">1 gün — ${premium?4:3} AZN</option><option value="7d" data-price="${premium?15:10}">7 gün — ${premium?15:10} AZN</option><option value="30d" data-price="${premium?35:25}">30 gün — ${premium?35:25} AZN</option></select></div><div class="field"><label>Ödəniş üsulu</label><select id="promoMethod"><option value="payment_request">Ödəniş sorğusu</option></select></div><div class="field"><label>Qeyd / əməliyyat məlumatı</label><textarea id="promoNote" placeholder="Ödəniş etdikdən sonra qeyd yaza bilərsiniz"></textarea></div><button class="btn btn-block" id="promoSend">Sorğu göndər</button></div></div>`;document.body.append(modal);document.documentElement.classList.add('modal-open');const close=()=>{modal.remove();document.documentElement.classList.remove('modal-open')};modal.querySelector('.modal-close').onclick=close;modal.onclick=e=>{if(e.target===modal)close()};modal.querySelector('#promoSend').onclick=async()=>{const plan=modal.querySelector('#promoPlan');const price=Number(plan.selectedOptions[0].dataset.price);const {error}=await sb.from('payment_requests').insert({user_id:currentUser.id,target_type:kind,target_id:id,plan_code:plan.value,amount:price,payment_method:modal.querySelector('#promoMethod').value,payer_note:modal.querySelector('#promoNote').value.trim()});if(error)toast(error.message,'error');else{toast('Ödəniş sorğusu göndərildi.','success');close();loadOwnPayments(currentUser.id)}};
  }
  async function loadOwnPayments(uid){
    const root=$('#paymentRequests');if(!root)return;const {data}=await sb.from('payment_requests').select('*').eq('user_id',uid).order('created_at',{ascending:false}).limit(30);
    const labels={story:{az:'Hekayə',en:'Story',ru:'История',tr:'Hikâye',ka:'ისტორია'},listing_vip:{az:'VIP elan',en:'VIP listing',ru:'VIP-объявление',tr:'VIP ilan',ka:'VIP განცხადება'},listing_premium:{az:'Premium elan',en:'Premium listing',ru:'Premium-объявление',tr:'Premium ilan',ka:'Premium განცხადება'},wallet_topup:{az:'Balans artırma',en:'Balance top-up',ru:'Пополнение баланса',tr:'Bakiye yükleme',ka:'ბალანსის შევსება'},account_verified:{az:'Mavi tik',en:'Verified badge',ru:'Верификация',tr:'Doğrulama',ka:'ვერიფიკაცია'},account_vip:{az:'VIP üzvlük',en:'VIP membership',ru:'VIP-подписка',tr:'VIP üyelik',ka:'VIP წევრობა'},account_premium:{az:'Premium üzvlük',en:'Premium membership',ru:'Premium-подписка',tr:'Premium üyelik',ka:'Premium წევრობა'}};
    root.innerHTML=(data||[]).length?(data||[]).map(x=>`<div class="payment-history-row"><div><strong>${esc(labels[x.target_type]?.[lang]||labels[x.target_type]?.en||x.target_type.replaceAll('_',' '))}</strong><div class="muted tiny">${dateText(x.created_at)}</div></div><div class="text-right"><strong>${money(x.amount,x.currency)}</strong><div><span class="status-pill ${x.status}">${esc(({pending:{az:'Gözləyir',en:'Pending',ru:'Ожидает',tr:'Bekliyor',ka:'მოლოდინში'},approved:{az:'Təsdiqlənib',en:'Approved',ru:'Подтверждено',tr:'Onaylandı',ka:'დადასტურებულია'},rejected:{az:'Rədd edilib',en:'Rejected',ru:'Отклонено',tr:'Reddedildi',ka:'უარყოფილია'}}[x.status]?.[lang]||x.status))}</span></div></div></div>`).join(''):`<div class="muted small">${esc(runtimeText('Ödəniş sorğusu yoxdur.'))}</div>`;
  }
  async function loadWalletTransactions(uid){
    const root=$('#walletTransactions');if(!root)return;const {data,error}=await sb.from('wallet_transactions').select('*').eq('user_id',uid).order('created_at',{ascending:false}).limit(30);if(error){root.innerHTML=`<div class="muted small">${esc(runtimeText('Balans əməliyyatı yoxdur.'))}</div>`;return}root.innerHTML=(data||[]).length?(data||[]).map(x=>`<div class="payment-history-row"><div><strong>${esc(x.description||runtimeText('Balans əməliyyatı'))}</strong><div class="muted tiny">${dateText(x.created_at)}</div></div><strong class="wallet-amount ${x.kind}">${x.kind==='credit'?'+':'-'}${money(x.amount,x.currency||'AZN')}</strong></div>`).join(''):`<div class="muted small">${esc(runtimeText('Balans əməliyyatı yoxdur.'))}</div>`;
  }

  async function loadNotifications(uid){const root=$('#notifications');if(!root)return;const {data}=await sb.from('notifications').select('*').eq('user_id',uid).order('created_at',{ascending:false}).limit(20);root.innerHTML=(data||[]).length?(data||[]).map(x=>`<div style="padding:8px 0;border-bottom:1px solid var(--line)"><strong>${esc(x.title)}</strong><div class="muted small">${esc(x.body)}</div><div class="tiny muted">${relative(x.created_at)}</div></div>`).join(''):'<div class="muted small">Yeni bildiriş yoxdur.</div>'}

  const chatMessageColumns='id,sender_id,receiver_id,listing_id,created_at,body,media_url,media_type,is_read,edited_at';
  let threadSnapshot=null, queueChatListRefresh=()=>{};
  const recentChatInserts=new Map();

  function rememberChatInsert(message){
    recentChatInserts.set(String(message.id),{...message,receivedLocallyAt:Date.now()});
    if(recentChatInserts.size>500)recentChatInserts.delete(recentChatInserts.keys().next().value);
  }

  async function initMessages(){
    const user=await db.requireAuth();if(!user)return;
    window.__avApplyMessageSearch=applyConversationFilters;
    avBatch(user.id,async peer=>{
      const {error}=await sb.rpc('av_clear_conversation',{p_peer_id:peer});if(error)throw error;
      threadClearCache.delete(user.id+'|'+peer);
      if($('#chatPane')?.dataset.peer===peer){threadSnapshot=null;$('#chatMessages').replaceChildren()}
      const r=await sb.rpc('av_mark_seen',{peer});
      sb.functions.invoke('chat-cleanup',{body:{peer_id:peer}}).then(r=>{if(r.error)console.warn(r.error)}).catch(console.warn);
      if(r.error)throw r.error
    },async()=>{await renderConversations(user.id);updateMessageBadge()},()=>avMessageDialog({mode:'confirm',title:runtimeText('Yazışmanı sil'),text:'',confirmText:runtimeText('Sil')}));
    async function initialList(){
    await renderConversations(user.id);
    const saved=history.state?.avListingReturn;
    if(saved?.uid===user.id)await openConversation(saved.peer,saved.listing);
    else {
      const withId=qsParam('with'),listingId=qsParam('listing');
      if(withId)await openConversation(withId,listingId);
      else if(matchMedia('(min-width:901px)').matches){
        const first=$('#conversationList [data-peer]');
        if(first)await openConversation(first.dataset.peer,first.dataset.listing||'');
      }
    }
    }
    window.addEventListener('pageshow',event=>{
      if(event.persisted&&history.state?.avListingReturn){const state={...history.state};delete state.avListingReturn;history.replaceState(state,'')}
    });
    document.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      const link=event.target.closest('.chat-listing-card'),pane=$('#chatPane'),root=$('#chatMessages');
      if(!link||!pane?.dataset.peer)return;
      const bubble=link.closest('[data-message-id]');
      history.replaceState({...history.state,avChat:true,avListingReturn:{
        uid:user.id,peer:pane.dataset.peer,listing:pane.dataset.listing,
        message:bubble?.dataset.messageId,offset:bubble?bubble.getBoundingClientRect().top-root.getBoundingClientRect().top:0,scroll:root.scrollTop
      }},'');
    });
    let refreshTimer=0, refreshList=false, refreshBadge=false, refreshThread=false;
    const inserts=new Map();
    const refresh=(list=true,thread=true,badge=list)=>{
      refreshList ||= list;
      refreshThread ||= thread;
      refreshBadge ||= badge;
      if(document.hidden||refreshTimer)return;
      refreshTimer=setTimeout(async()=>{
        refreshTimer=0;
        const listPending=refreshList, threadPending=refreshThread, badgePending=refreshBadge;
        const batch=[...inserts.values()];
        refreshList=refreshThread=refreshBadge=false;
        inserts.clear();
        const pane=$('#chatPane'),peer=pane?.dataset.peer;
        const rows=batch.filter(row=>row.sender_id===peer||row.receiver_id===peer);
        try{
          if(peer&&(threadPending||rows.length)){
            await renderThread(peer,pane.dataset.listing||'',threadPending?null:rows);
          }
        }catch(error){console.warn('[AvtoVIP chat refresh]',error)}
        if(listPending)renderConversations(user.id);
        if(badgePending)updateMessageBadge();
      },22);
    };
    queueChatListRefresh=(badge=false)=>refresh(true,false,badge);
    const dropBubble=id=>{
      if(!id)return;
      inserts.delete(String(id));
      const bubble=$('#chatMessages')?.querySelector('[data-message-id="'+CSS.escape(String(id))+'"]');
      if(bubble?.dataset.mediaUrl)releasePrivateMedia(bubble.dataset.mediaUrl);
      bubble?.remove();threadSnapshot?.hiddenIds.add(String(id));
    };
    const receiveInsert=message=>{
      const id=String(message.id);
      if(recentChatInserts.has(id))return;
      rememberChatInsert(message);
      const incoming=message.receiver_id===user.id;
      const other=incoming?message.sender_id:message.receiver_id;
      if($('#chatPane')?.dataset.peer===other){
        inserts.set(id,message);
        if(privateMediaPattern.test(message.media_url||''))resolvePrivateMedia(message.media_url).catch(()=>{});
      }
      refresh(true,false,incoming);
    };
    startMessageRealtime(user.id,(message,event)=>{
      if(event==='INSERT'){receiveInsert(message);return}
      const incoming=message.receiver_id===user.id;
      const other=incoming?message.sender_id:message.receiver_id;
      const active=$('#chatPane')?.dataset.peer===other;
      const previous=active&&threadSnapshot?.version===chatOpenVersion
        ?threadSnapshot.messages.find(row=>String(row.id)===String(message.id)):null;
      if(!message.deleted_at&&previous&&
        ['body','media_url','media_type','listing_id','edited_at'].every(key=>(previous[key]??null)===(message[key]??null))){
        const id=String(message.id);
        if(incoming&&message.is_read&&!previous.is_read&&!pendingChatReads.has(id)&&!chatReadIds.has(id)){
          refresh(true,false,true);
        }
        if(message.is_read)applyChatRead([id]);
        return;
      }
      // A read-only update outside the loaded thread affects only incoming unread counts.
      if(!message.deleted_at&&!message.edited_at&&message.is_read&&!previous){
        const id=String(message.id);
        if(incoming&&!pendingChatReads.has(id)&&!chatReadIds.has(id)&&!inserts.has(id)){
          refresh(true,false,true);
        }
        applyChatRead([id]);
        return;
      }
      if(message.deleted_at)dropBubble(message.id);
      refresh(true,active,incoming);
    },()=>refresh());

    // Optional subscriptions cannot take down the message INSERT/UPDATE channel.
    const threadEvents=sb.channel(`av-thread-events-${user.id}-${Date.now()}`)
      .on('postgres_changes',{event:'DELETE',schema:'public',table:'messages'},payload=>{
        if(payload.old?.id){dropBubble(payload.old.id);refresh(true,!!$('#chatPane')?.dataset.peer)}
      })
      .on('postgres_changes',{event:'*',schema:'public',table:'message_reactions'},payload=>{
        const id=payload.new?.message_id||payload.old?.message_id;
        if(id&&$('#chatMessages')?.querySelector(`[data-message-id="${CSS.escape(id)}"]`))refresh(false,true);
      }).subscribe();

    let notificationTimer=0;
    const notificationActors=new Set();
    const onMessageNotification=event=>{
      notificationActors.add(event.detail?.actor_id);
      if(notificationTimer)return;
      const since=Date.now()-350;
      notificationTimer=setTimeout(()=>{
        notificationTimer=0;
        const actors=[...notificationActors];
        notificationActors.clear();
        const peer=$('#chatPane')?.dataset.peer;
        const missing=actors.filter(actor=>![...recentChatInserts.values()].some(row=>
          row.sender_id===actor&&row.receiver_id===user.id&&row.receivedLocallyAt>=since));
        if(missing.length)refresh(true,!!peer&&missing.some(actor=>!actor||actor===peer));
      },350);
    };
    document.addEventListener('avtovip:chat-notification',onMessageNotification);
    const initialChat=initialList();
    const flushVisibleChat=()=>{
      if(!document.hidden&&(refreshList||refreshThread||refreshBadge||inserts.size))refresh(false,false,false);
    };
    document.addEventListener('visibilitychange',flushVisibleChat);
    document.addEventListener('avtovip:chat-peer-change',event=>{
      const {peer,kind,ids}=event.detail;
      if($('#chatPane')?.dataset.peer!==peer)return;
      if(kind==='deleted'){
        // A peer broadcast only requests reconciliation. Only DB state confirms removal.
        refresh(true,true,true);return
      }
      if(kind==='read'){
        const version=chatOpenVersion;
        setTimeout(()=>{
          if(version===chatOpenVersion&&$('#chatPane')?.dataset.peer===peer){
            confirmChatRead(user.id,peer,ids).catch(error=>console.warn('[AvtoVIP chat receipt]',error));
          }
        },250);
      }else if(kind==='message'&&Array.isArray(ids)&&ids.length){
        const missing=ids.filter(id=>!recentChatInserts.has(String(id)));
        if(missing.length)loadBroadcastMessages(user.id,peer,missing,receiveInsert).catch(()=>refresh());
      }else refresh(kind!=='reaction',true,kind!=='reaction');
    });
    await initialChat;
    const closeChatOnBack=()=>{if(!history.state?.avChat){const shell=$('#messagesShell'),pane=$('#chatPane');shell?.classList.remove('chat-selected');pane?.classList.remove('open');if(pane){delete pane.dataset.peer;delete pane.dataset.listing}}};window.addEventListener('popstate',closeChatOnBack);
    window.addEventListener('pagehide',event=>{
      if(event.persisted)return;
      clearTimeout(refreshTimer);
      clearTimeout(notificationTimer);
      document.removeEventListener('avtovip:chat-notification',onMessageNotification);
      document.removeEventListener('visibilitychange',flushVisibleChat);
      sb.removeChannel(threadEvents).catch(()=>{});
      if(window.__avPeerSyncChannel){
        sb.removeChannel(window.__avPeerSyncChannel).catch(()=>{});
        window.__avPeerSyncChannel=null;
      }
    });
  }
  let conversationsInFlight=null, conversationsDirty=false;
  async function renderConversations(uid){
    conversationsDirty=true;
    if(conversationsInFlight)return conversationsInFlight;
    conversationsInFlight=(async()=>{
      while(conversationsDirty){
        conversationsDirty=false;
        await renderConversationsNow(uid);
      }
    })();
    try{return await conversationsInFlight}finally{conversationsInFlight=null}
  }
  async function renderConversationsNow(uid){
    const root=$('#conversationList');const [{data,error},{data:clears},{data:hidden}]=await Promise.all([sb.from('av_inbox').select('id,sender_id,receiver_id,listing_id,created_at,is_read,media_type,media_url,body').or(`sender_id.eq.${uid},receiver_id.eq.${uid}`).is('deleted_at',null).order('created_at',{ascending:false}).limit(500),sb.from('conversation_clears').select('peer_id,cleared_at').eq('user_id',uid),sb.from('message_user_deletions').select('message_id').eq('user_id',uid)]);if(error){root.innerHTML=esc(error.message);return}const clearMap=new Map((clears||[]).map(x=>[x.peer_id,new Date(x.cleared_at).getTime()]));const hiddenIds=new Set((hidden||[]).map(row=>row.message_id));const groups=new Map();
    for(const m of data||[]){
      const peer=m.sender_id===uid?m.receiver_id:m.sender_id;
      if(hiddenIds.has(m.id)||Date.parse(m.created_at)<=Number(clearMap.get(peer)||0))continue;
      if(!groups.has(peer))groups.set(peer,{peer,listing:m.listing_id,last:m,messages:[],unread:0});
      const group=groups.get(peer);
      group.messages.push(m);
      if(m.receiver_id===uid&&!m.is_read)group.unread++;
    }
    const threads=[...groups.values()];
    chatRecentMedia.clear();
    for(const thread of threads){
      chatRecentMedia.set(thread.peer,thread.messages.filter(message=>privateMediaPattern.test(message.media_url||'')).slice(0,2).map(message=>message.media_url));
    }
    const peers=threads.map(thread=>thread.peer);
    const listingIds=[...new Set(threads.flatMap(thread=>thread.messages.map(m=>m.listing_id)).filter(Boolean))];
    const [profiles,listings]=await Promise.all([
      peers.length?sb.from('av_people').select('id,name,surname,avatar_url,membership_tier,is_verified').in('id',peers):{data:[]},
      listingIds.length?sb.from('av_cards').select('id,user_id,brand,model,image_urls').in('id',listingIds):{data:[]}
    ]);
    const pmap=Object.fromEntries((profiles.data||[]).map(person=>[person.id,person]));
    (profiles.data||[]).forEach(person=>chatProfiles.set(person.id,person));
    (listings.data||[]).forEach(row=>chatListings.set(row.id,row));
    const nextConversationMarkup=threads.length?threads.map(g=>{
      const p=pmap[g.peer]||{},online=window.__avOnlineUsers?.has?.(g.peer);
      const preview=g.last.body||(g.last.media_type==='video'?'🎥':g.last.media_url?'🖼️':'');
      const roleMessages=role=>g.messages.filter(message=>chatListings.get(message.listing_id)?.user_id===(role==='buyer'?uid:g.peer));
      const buyers=roleMessages('buyer'),sellers=roleMessages('seller');
      const unread=messages=>messages.filter(message=>message.receiver_id===uid&&!message.is_read).length;
      return `<button class="conversation-item ${g.unread?'has-unread':''}" type="button" data-peer="${g.peer}" data-listing="${g.listing||''}" data-unread="${g.unread||0}" data-buyer-listing="${esc(buyers[0]?.listing_id||'')}" data-seller-listing="${esc(sellers[0]?.listing_id||'')}" data-buyer-unread="${unread(buyers)}" data-seller-unread="${unread(sellers)}"><span class="avatar-shell ${p.membership_tier||'free'}${avatarVerifiedClass(p.is_verified)}"><img class="conversation-avatar" src="${esc(p.avatar_url||'assets/img/brand/icon-192.png')}" alt="">${p.membership_tier==='vip'?'<i class="fa-solid fa-crown avatar-crown"></i>':p.membership_tier==='premium'?'<i class="fa-solid fa-gem avatar-gem"></i>':''}<i hidden class="presence-dot ${online?'online':'offline'}" aria-label="${online?'Onlayn':'Oflayn'}"></i></span><div class="conversation-copy"><strong>${p.is_verified?verifiedBadge():''}<span class="conversation-name-text">${esc([p.name,p.surname].filter(Boolean).join(' ')||staticText('İstifadəçi'))}</span></strong><span>${esc(preview)}</span></div><div class="conversation-meta"><time class="tiny muted">${timeText(g.last.created_at)}</time>${g.unread?`<b class="conversation-unread-count">${g.unread>99?'99+':g.unread}</b>`:''}</div><span class="conversation-delete" role="button" tabindex="0" data-delete-conversation="${g.peer}" aria-label="${runtimeText('Yazışmanı sil')}" title="${runtimeText('Yazışmanı sil')}"><i class="fa-regular fa-trash-can"></i></span></button>`}).join(''):`<div class="empty-state" style="margin:10px">${esc(staticText('Mesaj yoxdur.'))}</div>`;if(root.innerHTML!==nextConversationMarkup)root.innerHTML=nextConversationMarkup;window.vgPaint?.();applyConversationFilters();root.onclick=async e=>{const del=e.target.closest('[data-delete-conversation]');if(del){e.preventDefault();e.stopPropagation();const peer=del.dataset.deleteConversation;const ok=await avMessageDialog({mode:'confirm',title:runtimeText('Yazışmanı sil'),text:'',confirmText:runtimeText('Sil')});if(!ok)return;const {error}=await sb.rpc('av_clear_conversation',{p_peer_id:peer});if(error)toast(error.message,'error');else{sb.functions.invoke('chat-cleanup',{body:{peer_id:peer}}).then(({data:cleanupData,error:cleanupError})=>{if(cleanupError){console.warn('[AvtoVIP chat cleanup]',cleanupError);toast('Mesaj fayllarının təmizlənməsi alınmadı.','error')}else console.info('[AvtoVIP chat cleanup]',cleanupData)}).catch(err=>{console.warn('[AvtoVIP chat cleanup]',err);toast('Mesaj fayllarının təmizlənməsi alınmadı.','error')});threadClearCache.delete(uid+'|'+peer);if($('#chatPane')?.dataset.peer===peer)threadSnapshot=null;await sb.rpc('av_mark_seen',{peer});await renderConversations(uid);updateMessageBadge()}return}const b=e.target.closest('[data-peer]');if(b){if(!history.state?.avChat)history.pushState({avChat:true},'',location.pathname+'#chat');openConversation(b.dataset.peer,(window.__avMessageFilter==='buyers'?b.dataset.buyerListing:window.__avMessageFilter==='sellers'?b.dataset.sellerListing:null)||b.dataset.listing)}};
  }
  const chatProfiles=new Map(),chatListings=new Map(),chatRecentMedia=new Map();
  let chatOpenVersion=0;
  const chatCopy=()=>({
    az:['Elana bax','Elan mövzusu','Mövzunu bağla','Yüklənir…'],
    en:['View listing','Listing topic','Clear topic','Loading…'],
    ru:['Открыть объявление','Тема объявления','Убрать тему','Загрузка…'],
    tr:['İlanı gör','İlan konusu','Konuyu kaldır','Yükleniyor…'],
    ka:['განცხადების ნახვა','განცხადების თემა','თემის მოხსნა','იტვირთება…']
  })[lang]||['View listing','Listing topic','Clear topic','Loading…'];
  function chatListingCard(id){
    if(!id)return '';
    const row=chatListings.get(id),[label]=chatCopy();
    const name=[row?.brand,row?.model].filter(Boolean).join(' ');
    const photo=row?.image_urls?.[0];
    return `<a class="chat-listing-card" href="elan.html?id=${encodeURIComponent(id)}" aria-label="${esc(name?label+': '+name:label)}">${photo?`<img src="${esc(photo)}" alt="" loading="lazy">`:''}<span>${name?`<strong>${esc(name)}</strong>`:''}${name?'':`<strong>${esc(label)}</strong>`}</span></a>`;
  }
  async function loadChatListings(ids){
    const missing=[...new Set(ids.filter(id=>id&&!chatListings.has(id)))];
    if(!missing.length)return;
    const {data}=await sb.from('av_cards').select('id,user_id,brand,model,image_urls').in('id',missing);
    (data||[]).forEach(row=>chatListings.set(row.id,row));
  }

  let chatSearchTimer, chatSearchVersion=0;
  function applyConversationFilters(){
    const root=$('#conversationList');
    const version=++chatSearchVersion;
    clearTimeout(chatSearchTimer);
    root.querySelectorAll('[data-chat-result], :scope > .empty-state').forEach(node=>node.remove());
    const input=$('#avMessageSearch')?.value||'';
    const fold=value=>String(value||'').trim().toLocaleLowerCase('az').normalize('NFD').replace(/\p{M}/gu,'').replace(/ə/g,'e').replace(/ı/g,'i');
    const tokens=fold(input).split(/\s+/).filter(Boolean);
    const matches=(row,tab)=>tab==='all'||(tab==='unread'&&Number(row.dataset.unread)>0)
      ||(tab==='buyers'&&!!row.dataset.buyerListing)||(tab==='sellers'&&!!row.dataset.sellerListing);
    const rows=$$('.conversation-item[data-peer]',root),tab=window.__avMessageFilter||'all';
    for(const button of $$('[data-message-filter]')){
      const key=button.dataset.messageFilter;
      button.dataset.hasUnread=String(rows.some(row=>Number(key==='buyers'?row.dataset.buyerUnread:key==='sellers'?row.dataset.sellerUnread:row.dataset.unread)>0));
      button.setAttribute('aria-pressed',String(tab===key));
    }
    for(const row of rows){
      const text=fold(row.querySelector('.conversation-copy')?.textContent);
      row.hidden=!matches(row,tab)||!tokens.every(token=>text.includes(token));
    }
    if(rows.some(row=>!row.hidden))return;
    const status=document.createElement('div');
    status.className='empty-state';
    status.textContent=tokens.length?({az:'Uyğun nəticə yoxdur.',en:'No matches.',ru:'Нет совпадений.',tr:'Sonuç bulunamadı.',ka:'შედეგი ვერ მოიძებნა.'})[lang]:staticText('Mesaj yoxdur.');
    root.append(status);
    const parts=(input.match(/[\p{L}\p{N}]+/gu)||[]).slice(0,5);
    if(tab!=='all'||!parts.length)return;
    chatSearchTimer=setTimeout(async()=>{
      let request=sb.from('av_people').select('id,name,surname,avatar_url,membership_tier,is_verified').eq('can_dm',true).neq('id',currentUser.id);
      for(const part of parts)request=request.or(`name.ilike.%${part}%,surname.ilike.%${part}%`);
      const {data,error}=await request.limit(20);
      if(version!==chatSearchVersion||error)return;
      const existing=new Set(rows.map(row=>row.dataset.peer));
      const people=(data||[]).filter(person=>!existing.has(person.id));
      if(!people.length)return;
      status.remove();
      root.insertAdjacentHTML('beforeend',people.map(person=>{
        chatProfiles.set(person.id,person);
        return `<button type="button" class="conversation-item" data-chat-result data-peer="${esc(person.id)}" data-listing=""><span class="avatar-shell ${esc(person.membership_tier||'free')}${avatarVerifiedClass(person.is_verified)}"><img class="conversation-avatar" src="${esc(person.avatar_url||'assets/img/brand/icon-192.png')}" alt=""></span><span class="conversation-copy"><strong>${person.is_verified?verifiedBadge():''}${esc([person.name,person.surname].filter(Boolean).join(' ')||staticText('İstifadəçi'))}</strong></span></button>`;
      }).join(''));
    },240);
  }

  async function blockedRelationship(peer){
    if(!currentUser||!peer)return {blocked:false,byMe:false,byPeer:false};
    const {data,error}=await sb.rpc('av_can_message',{peer});
    return {blocked:!!error||data!==true};
  }
  function noDm(){return ({az:'Bu hesaba mesaj göndərmək mümkün deyil.',en:'Messaging is unavailable for this account.',ru:'Этому аккаунту нельзя отправить сообщение.',tr:'Bu hesaba mesaj gönderilemiyor.',ka:'ამ ანგარიშზე შეტყობინებას ვერ გაგზავნით.'})[document.documentElement.lang]||'DM unavailable'}
  async function openConversation(peer,listing=''){
    const pane=$('#chatPane'),root=$('#chatMessages'),version=++chatOpenVersion;
    const changed=pane.dataset.peer!==peer;
    if(changed)closeChatEmoji();
    listing=listing||'';
    const dismissalKey=listing?`av-chat-topic:${currentUser.id}:${peer}:${listing}`:'';
    try{if(dismissalKey&&localStorage.getItem(dismissalKey)==='1')listing=''}catch{}
    if(changed){
      chatMediaObserver.disconnect();
      const status=document.createElement('div');
      status.className='empty-state';
      status.textContent=chatCopy()[3];
      root.replaceChildren(status);
      delete root.dataset.avRenderSignature;
      root._avChatScrollVersion=(root._avChatScrollVersion||0)+1;
      $('#chatInput').value='';
      $('#chatPeerName').textContent='';
      $('#chatPeerAvatar').removeAttribute('src');
      $('#chatPeerLink').removeAttribute('href');
    }
    $('#messagesShell').classList.add('chat-selected');
    pane.classList.add('open');pane.dataset.peer=peer;pane.dataset.listing=listing;
    const topic=$('#chatListingTopic');
    const paintTopic=()=>{
      if(version!==chatOpenVersion||pane.dataset.peer!==peer)return;
      topic.hidden=!listing;
      topic.innerHTML=listing?`${chatListingCard(listing)}<button class="chat-topic-dismiss" type="button" aria-label="${chatCopy()[2]}">×</button>`:'';
      if(listing)topic.querySelector('button').onclick=()=>{
        try{localStorage.setItem(dismissalKey,'1')}catch{}
        const url=new URL(location.href);
        if(url.searchParams.get('listing')===listing){
          url.searchParams.delete('listing');
          history.replaceState(history.state,'',url);
        }
        openConversation(peer).catch(error=>console.warn('[AvtoVIP chat topic]',error));
      };
    };
    paintTopic();
    if(listing)loadChatListings([listing]).then(paintTopic).catch(error=>console.warn('[AvtoVIP chat listing]',error));
    const earlyForm=$('#chatForm');
    // Attachments belong to the conversation in which they were selected.
    // Never carry an uploaded private file into a different recipient's chat.
    const conversationKey=`${peer}|${listing||''}`;
    if(earlyForm){
      if(earlyForm.dataset.mediaConversation&&earlyForm.dataset.mediaConversation!==conversationKey){
        const abandoned=Array.isArray(earlyForm._avMediaItems)?earlyForm._avMediaItems.splice(0):[];
        for(const item of abandoned)if(item.previewUrl)URL.revokeObjectURL(item.previewUrl);
        $('#chatMediaPreview')?.replaceChildren();
        // Cleanup is best-effort; the orphan sweep remains the safe fallback.
        if(abandoned.length)db.removeUrls('chat-media',abandoned.map(item=>item.url)).then(result=>{
          if(result?.error)console.warn('[AvtoVIP abandoned attachment cleanup]',result.error);
        }).catch(error=>console.warn('[AvtoVIP abandoned attachment cleanup]',error));
      }
      earlyForm.dataset.mediaConversation=conversationKey;
      earlyForm.hidden=true;
      earlyForm.onsubmit=null;
      $('#chatBlockedNotice').hidden=true;
    }
    for(const url of chatRecentMedia.get(peer)||[])resolvePrivateMedia(url).catch(()=>{});
    renderThread(peer,listing).catch(error=>console.warn('[AvtoVIP chat]',error));
    const relationship=blockedRelationship(peer);
    let p=chatProfiles.get(peer);
    if(!p){
      ({data:p}=await sb.from('av_people').select('id,name,surname,avatar_url,membership_tier,is_verified').eq('id',peer).maybeSingle());
      if(p)chatProfiles.set(peer,p);
    }if(version!==chatOpenVersion||pane.dataset.peer!==peer)return;const peerName=$('#chatPeerName');if(peerName){peerName.innerHTML=`${p?.is_verified?verifiedBadge():''}<span>${esc([p?.name,p?.surname].filter(Boolean).join(' ')||staticText('İstifadəçi'))}</span>`};const peerSub=$('#chatPeerLink .muted.tiny');window.vgPaint?.();const peerImage=$('#chatPeerAvatar');peerImage.fetchPriority='high';const photo=p?.avatar_url||'assets/img/brand/icon-192.png';if(peerImage.getAttribute('src')!==photo)peerImage.src=photo;const peerShell=$('#chatPeerAvatarShell');if(peerShell){peerShell.className=`chat-peer-avatar-shell avatar-shell ${p?.membership_tier||'free'}${avatarVerifiedClass(p?.is_verified)}`;peerShell.querySelectorAll('.avatar-crown,.avatar-gem').forEach(x=>x.remove());if(p?.membership_tier==='vip')peerShell.insertAdjacentHTML('beforeend','<i class="fa-solid fa-crown avatar-crown"></i>');else if(p?.membership_tier==='premium')peerShell.insertAdjacentHTML('beforeend','<i class="fa-solid fa-gem avatar-gem"></i>')};const peerLink=$('#chatPeerLink');if(peerLink)peerLink.href=`user.html?id=${encodeURIComponent(peer)}`;
    const avatar=$('#chatPeerAvatar');avatar?.classList.toggle('vip-avatar',p?.membership_tier==='vip');avatar?.classList.toggle('premium-avatar',p?.membership_tier==='premium');
    const form=$('#chatForm'),rel=await relationship,notice=$('#chatBlockedNotice');if(version!==chatOpenVersion||pane.dataset.peer!==peer)return;if(form)form.hidden=rel.blocked;if(notice){notice.hidden=!rel.blocked;notice.textContent=noDm()}
    if(version!==chatOpenVersion||pane.dataset.peer!==peer)return;
    if(window.__avPeerSyncChannel){const old=window.__avPeerSyncChannel;window.__avPeerSyncChannel=null;sb.removeChannel(old).catch(()=>{})}
    const syncTopic='chat-peer-'+[currentUser.id,peer].sort().join('-');
    window.__avPeerSyncChannel=sb.channel(syncTopic,{config:{broadcast:{self:false}}}).on('broadcast',{event:'changed'},({payload})=>{
      if(version===chatOpenVersion&&$('#chatPane')?.dataset.peer===peer){
        document.dispatchEvent(new CustomEvent('avtovip:chat-peer-change',{detail:{peer,kind:payload?.kind,ids:payload?.ids}}));
      }
    }).subscribe();
    if(form)form.onsubmit=async e=>{e.preventDefault();closeChatEmoji();if(form.dataset.mediaConversation!==conversationKey||pane.dataset.peer!==peer||pane.dataset.listing!==(listing||''))return;const current=await blockedRelationship(peer);if(version!==chatOpenVersion||form.dataset.mediaConversation!==conversationKey||pane.dataset.peer!==peer)return;if(current.blocked){form.hidden=true;if(notice){notice.hidden=false;notice.textContent=noDm()}return}const input=$('#chatInput');const body=input.value.trim();const mediaItems=Array.isArray(form._avMediaItems)?form._avMediaItems:[];if(!body&&!mediaItems.length)return;const sendButton=form.querySelector('[type=submit]');if(sendButton?.disabled)return;if(sendButton)sendButton.disabled=true;const finish=mediaItems.length?db.beginMediaOperation():()=>{};try{const rows=mediaItems.length?mediaItems.map((m,i)=>({listing_id:listing||null,sender_id:currentUser.id,receiver_id:peer,body:i===0?body:'',media_url:m.url,media_type:m.type})): [{listing_id:listing||null,sender_id:currentUser.id,receiver_id:peer,body}];const {data:createdMessages,error}=await sb.from('messages').insert(rows).select(chatMessageColumns);if(error){toast(error.message==='AVTOVIP_BLOCKED_MESSAGE'?runtimeText('Bu istifadəçi ilə mesajlaşma mümkün deyil.'):error.message,'error');return}for(const item of mediaItems){
        if(!item.previewUrl)continue;
        if(privateMediaPattern.test(item.url)&&!privateMediaUrls.has(item.url))privateMediaUrls.set(item.url,Promise.resolve(item.previewUrl));
        else URL.revokeObjectURL(item.previewUrl);
      }
      const linking=Promise.all((createdMessages||[]).filter(message=>message.media_url).map(message=>db.linkR2Media(message.media_url,'message',message.id).catch(error=>console.warn('[AvtoVIP message link]',error))));
      if(form.dataset.mediaConversation!==conversationKey)return;
      input.value='';form._avMediaItems=[];$('#chatMediaPreview')?.replaceChildren();
      const inserted=(createdMessages||[]).filter(message=>!recentChatInserts.has(String(message.id)));
      inserted.forEach(rememberChatInsert);
      if(inserted.length||!createdMessages?.length)queueChatListRefresh();
      await Promise.all([
        linking,
        version===chatOpenVersion?renderThread(peer,listing,createdMessages?.length?createdMessages:null):null
      ]);
      if(version!==chatOpenVersion)return;
      window.__avPeerSyncChannel?.send({type:'broadcast',event:'changed',payload:{
        kind:'message',ids:(createdMessages||[]).map(message=>message.id)
      }}).catch(()=>{});
      if(pane.dataset.peer===peer&&(pane.dataset.listing||'')===(listing||'')){
        const root=$('#chatMessages');
        root._avChatScrollVersion=(root._avChatScrollVersion||0)+1;
        const focusSent=()=>{
          if(version===chatOpenVersion&&pane.dataset.peer===peer)root.scrollTop=root.scrollHeight;
        };
        focusSent();
        requestAnimationFrame(()=>requestAnimationFrame(focusSent));
      }
      }finally{if(sendButton)sendButton.disabled=false;finish()}};
    initChatMedia(peer,listing);
  }
  function closeChatEmoji(){
    const picker=$('#chatEmojiPicker');
    if(picker)picker.hidden=true;
    $('#chatEmojiBtn')?.setAttribute('aria-expanded','false');
  }

  function initChatMedia(peer,listing){
    const form=$('#chatForm');if(!form||form.dataset.mediaReady==='1')return;form.dataset.mediaReady='1';
    const file=$('#chatMediaInput'),camera=$('#chatCameraInput'),preview=$('#chatMediaPreview');
    $('#chatMediaBtn')?.addEventListener('click',()=>file?.click());$('#chatCameraBtn')?.addEventListener('click',()=>camera?.click());
    form._avMediaItems=[];
    window.addEventListener('pagehide',()=>{for(const item of form._avMediaItems||[])if(item.previewUrl)URL.revokeObjectURL(item.previewUrl)},{once:true});
    const paintMedia=()=>{if(!preview)return;preview.innerHTML=form._avMediaItems.map((m,i)=>`<span class="av-attach-tile">${m.type==='video'?`<video src="${esc(m.previewUrl||m.url)}" muted playsinline preload="metadata"></video>`:`<img src="${esc(m.previewUrl||m.url)}" alt="Şəkil ${i+1}">`}<button type="button" class="av-attach-preview" data-preview-media="${i}" aria-label="Önizləmə"></button><button type="button" data-remove-media="${i}" aria-label="Sil">×</button></span>`).join('');};
    preview?.addEventListener('click',async e=>{const btn=e.target.closest('[data-remove-media]');if(btn){const item=form._avMediaItems.splice(Number(btn.dataset.removeMedia),1)[0];paintMedia();if(item?.previewUrl)URL.revokeObjectURL(item.previewUrl);if(item)await db.removeUrls('chat-media',[item.url]).catch(()=>{});return}const open=e.target.closest('[data-preview-media]');if(!open)return;const item=form._avMediaItems[Number(open.dataset.previewMedia)];if(!item)return;const back=document.createElement('div');back.className='av-attach-lightbox';const media=document.createElement(item.type==='video'?'video':'img');media.src=item.previewUrl||item.url;if(item.type==='video'){media.controls=true;media.playsInline=true;}back.append(media);
      const previewToken='av-attach-'+Date.now();
      let previewHistoryOpen=true;
      const onPreviewPop=()=>{previewHistoryOpen=false;closePreview(true)};
      const closePreview=(fromHistory=false)=>{
        media.pause?.();back.remove();window.removeEventListener('popstate',onPreviewPop);
        if(!fromHistory&&previewHistoryOpen&&history.state?.avAttachPreview===previewToken){previewHistoryOpen=false;history.back()}
      };
      window.addEventListener('popstate',onPreviewPop);
      history.pushState({...(history.state||{}),avAttachPreview:previewToken},'',location.href);
      back.addEventListener('click',event=>{if(event.target===back)closePreview()});
      document.body.append(back);});
    const handleMedia=async inputEl=>{const originals=[...(inputEl.files||[])];inputEl.value='';if(!originals.length)return;const isVideo=f=>db.isVideoFile(f),isImage=f=>f.type.startsWith('image/')||db.isHeicFile(f);if(originals.some(f=>!isImage(f)&&!isVideo(f))){toast('Şəkil və ya video seçin.','error');return}if(originals.some(isVideo)&&(originals.length!==1||form._avMediaItems.length)){toast('Video yalnız bir ədəd göndərilə bilər.','error');return}if(form._avMediaItems.some(m=>m.type==='video')){toast('Video ayrıca göndərilməlidir.','error');return}if(form._avMediaItems.length+originals.length>10){toast('Maksimum 10 şəkil seçilə bilər.','error');return}const finish=db.beginMediaOperation();try{for(const original of originals){if(form.dataset.mediaConversation!==`${peer}|${listing||''}`)break;let up=null;try{const video=isVideo(original);if(video&&original.size>50*1024*1024)throw new Error('Video maksimum 50 MB ola bilər.');if(!video&&original.size>10*1024*1024)throw new Error('Şəkil 10 MB-dan böyük ola bilməz.');const media=video?await db.transcodeVideo(original,{maxWidth:1280,maxHeight:1280,progressTitle:'Video hazırlanır...'}):await db.prepareImage(original,{maxWidth:1800,maxHeight:1800,quality:.84,maxBytes:2_500_000,progressTitle:'Şəkil hazırlanır...'});if(media.size>50*1024*1024)throw new Error('Hazırlanmış media 50 MB limitini keçir.');up=await db.upload('chat-media',currentUser.id,media,'messages');if(form.dataset.mediaConversation!==`${peer}|${listing||''}`){await db.removeUrls('chat-media',[up.url]).catch(()=>{});break;}form._avMediaItems.push({url:up.url,type:video?'video':'image',previewUrl:URL.createObjectURL(media)});paintMedia()}catch(err){if(up?.url)await db.removeUrls('chat-media',[up.url]).catch(()=>{});if(!showMessageMediaSignIn(err))toast(err.message,'error');break}finally{db.mediaProgressHide()}}}finally{finish()}};
    file?.addEventListener('change',()=>handleMedia(file));camera?.addEventListener('change',()=>handleMedia(camera));
    let chatEmojiSelStart=0,chatEmojiSelEnd=0;const rememberChatEmojiCaret=()=>{const input=$('#chatInput');if(!input)return;chatEmojiSelStart=input.selectionStart??input.value.length;chatEmojiSelEnd=input.selectionEnd??chatEmojiSelStart};$('#chatInput')?.addEventListener('keyup',rememberChatEmojiCaret);$('#chatInput')?.addEventListener('click',rememberChatEmojiCaret);$('#chatInput')?.addEventListener('select',rememberChatEmojiCaret);$('#chatEmojiBtn')?.addEventListener('click',()=>{rememberChatEmojiCaret();const box=$('#chatEmojiPicker');box.hidden=!box.hidden;$('#chatEmojiBtn')?.setAttribute('aria-expanded',String(!box.hidden));if(!box.hidden&&matchMedia('(pointer:coarse)').matches)$('#chatInput')?.blur()});$('#chatEmojiPicker')?.addEventListener('pointerdown',e=>{if(e.target.closest('[data-emoji]'))e.preventDefault()},{passive:false});
    $('#chatEmojiPicker')?.addEventListener('click',e=>{const b=e.target.closest('[data-emoji]'),input=$('#chatInput');if(!b||!input)return;const a=Math.min(chatEmojiSelStart,input.value.length),z=Math.min(chatEmojiSelEnd,input.value.length),emoji=b.dataset.emoji;input.value=input.value.slice(0,a)+emoji+input.value.slice(z);const pos=a+emoji.length;chatEmojiSelStart=chatEmojiSelEnd=pos;try{input.setSelectionRange(pos,pos)}catch{}});
  }
  function avMessageDeleteChoice(own){return new Promise(resolve=>{document.querySelector('.av-dialog-backdrop')?.remove();const back=document.createElement('div');back.className='av-dialog-backdrop';back.innerHTML=`<div class="av-dialog" role="dialog" aria-modal="true"><h3>Mesajı sil</h3><div class="av-dialog-actions" style="display:flex;flex-direction:column;gap:8px">${own?'<button type="button" class="btn btn-danger" data-choice="all">Hər kəs üçün sil</button>':''}<button type="button" class="btn btn-outline" data-choice="me">Yalnız özümdən sil</button><button type="button" class="btn btn-outline" data-choice="cancel">Ləğv et</button></div></div>`;back.querySelectorAll('h3,[data-choice]').forEach(x=>x.textContent=runtimeText(x.textContent));document.body.append(back);const done=v=>{back.remove();resolve(v)};back.onclick=e=>{const choice=e.target.closest('[data-choice]')?.dataset.choice;if(choice)done(choice==='cancel'?null:choice);else if(e.target===back)done(null)}})}
  function avMessageDialog({mode='confirm',title='',text='',value='',confirmText='OK'}){return new Promise(resolve=>{document.querySelector('.av-dialog-backdrop')?.remove();const back=document.createElement('div');back.className='av-dialog-backdrop';back.innerHTML=`<div class="av-dialog" role="dialog" aria-modal="true"><h3>${esc(title)}</h3>${text?`<p>${esc(text)}</p>`:''}${mode==='prompt'?`<textarea class="av-dialog-input" maxlength="2000">${esc(value)}</textarea>`:''}<div class="av-dialog-actions"><button type="button" class="btn btn-outline" data-cancel>${esc(runtimeText('Ləğv et'))}</button><button type="button" class="btn" data-ok>${esc(confirmText)}</button></div></div>`;document.body.append(back);const input=back.querySelector('.av-dialog-input');const done=v=>{back.remove();resolve(v)};back.querySelector('[data-cancel]').onclick=()=>done(mode==='prompt'?null:false);back.querySelector('[data-ok]').onclick=()=>done(mode==='prompt'?input.value:true);back.onclick=e=>{if(e.target===back)done(mode==='prompt'?null:false)};input?.focus()})}

  const threadClearCache=new Map();
  async function getThreadClearRow(uid,peer){
    const key=uid+'|'+peer,hit=threadClearCache.get(key);
    if(hit&&Date.now()-hit.at<15000)return hit.row;
    const {data}=await sb.from('conversation_clears').select('cleared_at').eq('user_id',uid).eq('peer_id',peer).maybeSingle();
    threadClearCache.set(key,{at:Date.now(),row:data});
    return data;
  }
  const threadRequests=new Map();
  const chatReadIds=new Set();
  const pendingChatReads=new Set();

  function applyChatRead(ids){
    for(const id of ids){
      chatReadIds.add(String(id));
      if(chatReadIds.size>1000)chatReadIds.delete(chatReadIds.values().next().value);
    }
    const root=$('#chatMessages');
    for(const id of ids){
      const status=root?.querySelector(`[data-message-id="${CSS.escape(String(id))}"] .av-message-status.sent`);
      if(!status)continue;
      status.classList.replace('sent','read');
      status.title='Oxunub';
      status.textContent='✓✓';
    }
  }

  async function confirmChatRead(uid,peer,ids){
    const snapshot=threadSnapshot,version=chatOpenVersion;
    if(snapshot?.version!==version)return;
    const announced=Array.isArray(ids)?new Set(ids.map(String)):null;
    const pending=snapshot.messages.filter(row=>row.sender_id===uid&&!row.is_read&&
      !chatReadIds.has(String(row.id))&&(!announced||announced.has(String(row.id)))).map(row=>row.id);
    if(!pending.length)return;
    const {data,error}=await sb.from('av_inbox').select('id').eq('sender_id',uid)
      .eq('receiver_id',peer).eq('is_read',true).in('id',pending);
    if(error)throw error;
    if(version===chatOpenVersion&&$('#chatPane')?.dataset.peer===peer)applyChatRead((data||[]).map(row=>row.id));
  }

  async function loadBroadcastMessages(uid,peer,ids,receive){
    const version=chatOpenVersion;
    // Wait briefly for the database event before using the peer signal as a fallback.
    await new Promise(resolve=>setTimeout(resolve,95));
    const missing=ids.filter(id=>!recentChatInserts.has(String(id))).slice(0,10);
    if(!missing.length||version!==chatOpenVersion||$('#chatPane')?.dataset.peer!==peer)return;
    const {data,error}=await sb.from('av_inbox').select(chatMessageColumns).eq('sender_id',peer)
      .eq('receiver_id',uid).is('deleted_at',null).in('id',missing);
    if(error)throw error;
    (data||[]).forEach(receive);
  }

  async function renderThread(peer,listing='',rows=null){
    const version=chatOpenVersion;
    const key=String(peer)+'|'+version;
    let entry=threadRequests.get(key);
    if(entry){
      entry.full ||= !rows;
      for(const row of rows||[])entry.rows.set(String(row.id),row);
      return entry.task;
    }
    entry={full:!rows,rows:new Map((rows||[]).map(row=>[String(row.id),row]))};
    threadRequests.set(key,entry);
    entry.task=(async()=>{
      while(entry.full||entry.rows.size){
        const batch=entry.full?null:[...entry.rows.values()];
        entry.full=false;
        entry.rows.clear();
        await renderThreadNow(peer,listing,version,batch);
      }
    })();
    try{return await entry.task}finally{threadRequests.delete(key)}
  }
  const threadNodeMarkup = new WeakMap();
  function patchThreadMarkup(root,markup) {
    const template=document.createElement('template');
    template.innerHTML=markup;
    const existing=new Map([...root.children].filter(node=>node.dataset.messageId||node.dataset.chatDate)
      .map(node=>[node.dataset.messageId||node.dataset.chatDate,node]));
    const incoming=[...template.content.children];
    const keys=new Set(incoming.map(node=>node.dataset.messageId||node.dataset.chatDate));
    for(const node of [...root.children]){
      if(!keys.has(node.dataset.messageId||node.dataset.chatDate))node.remove();
    }
    const keep=new Set();
    let anchor=root.firstElementChild;
    for(const next of incoming){
      const previous=existing.get(next.dataset.messageId||next.dataset.chatDate);
      const signature=next.outerHTML;
      let node=next;
      if(previous&&threadNodeMarkup.get(previous)===signature){
        node=previous;
      }else if(previous&&next.dataset.messageId){
        const oldMedia=previous.querySelector('.chat-media');
        const newMedia=next.querySelector('.chat-media');
        if(oldMedia&&newMedia&&oldMedia.tagName===newMedia.tagName&&previous.dataset.mediaUrl===next.dataset.mediaUrl){
          const oldFooter=previous.querySelector('.av-message-footer');
          const newFooter=next.querySelector('.av-message-footer');
          const oldBody=previous.querySelector(':scope > p'),newBody=next.querySelector(':scope > p');
          if(oldBody?.outerHTML===newBody?.outerHTML&&previous.querySelector('.chat-listing-card')?.outerHTML===next.querySelector('.chat-listing-card')?.outerHTML&&oldFooter&&newFooter){
            if(oldFooter.outerHTML!==newFooter.outerHTML)oldFooter.replaceWith(newFooter);
            node=previous;
          }
        }
      }
      threadNodeMarkup.set(node,signature);
      keep.add(node);
      if(node!==anchor){
        if(previous&&previous===anchor)previous.replaceWith(node);
        else root.insertBefore(node,anchor);
      }
      anchor=node.nextElementSibling;
    }
    for(const node of [...root.children])if(!keep.has(node))node.remove();
  }
  async function renderThreadNow(peer,listing,version,rows){
    const uid=currentUser?.id, pane=$('#chatPane'), root=$('#chatMessages');
    const isCurrent=()=>version===chatOpenVersion&&uid===currentUser?.id&&pane?.dataset.peer===peer;
    if(!uid||!root||!isCurrent())return;
    const snapshot=threadSnapshot?.version===version?threadSnapshot:null;
    let messages,reactionRows,hiddenIds,clearTime;
    if(rows&&snapshot){
      const byId=new Map(snapshot.messages.map(row=>[String(row.id),row]));
      for(const row of rows){
        const id=String(row.id);
        if(!byId.has(id)&&!snapshot.hiddenIds.has(id)&&Date.parse(row.created_at)>snapshot.clearTime)byId.set(id,row);
      }
      if(byId.size===snapshot.messages.length)return;
      messages=[...byId.values()].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)||
        String(a.id).localeCompare(String(b.id))).slice(-500);
      ({reactionRows,hiddenIds,clearTime}=snapshot);
    }else{
      const [{data,error},hiddenRes,clearRow]=await Promise.all([
        sb.from('av_inbox').select(chatMessageColumns)
          .or(`and(sender_id.eq.${uid},receiver_id.eq.${peer}),and(sender_id.eq.${peer},receiver_id.eq.${uid})`)
          .is('deleted_at',null).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(500),
        sb.from('message_user_deletions').select('message_id').eq('user_id',uid),
        getThreadClearRow(uid,peer)
      ]);
      if(!isCurrent())return;
      if(error||hiddenRes.error){
        threadSnapshot=null;
        root.textContent=(error||hiddenRes.error).message;
        delete root.dataset.avRenderSignature;
        return;
      }
      hiddenIds=new Set((hiddenRes.data||[]).map(row=>String(row.message_id)));
      clearTime=clearRow?.cleared_at?Date.parse(clearRow.cleared_at):0;
      messages=(data||[]).slice().reverse();
      const ids=messages.filter(row=>!hiddenIds.has(String(row.id))&&Date.parse(row.created_at)>clearTime).map(row=>row.id);
      reactionRows=[];
      if(ids.length){
        const result=await sb.from('message_reactions').select('message_id,user_id,emoji').in('message_id',ids);
        if(!result.error)reactionRows=result.data||[];
        else if(!window.__avReactionWarning){window.__avReactionWarning=true;console.warn('Message reactions not available:',result.error.message)}
      }
    }
    if(!isCurrent())return;
    const visibleMessages=messages.filter(row=>!hiddenIds.has(String(row.id))&&Date.parse(row.created_at)>clearTime);
    for(const row of visibleMessages.filter(message=>privateMediaPattern.test(message.media_url||'')).slice(-3).reverse()){
      resolvePrivateMedia(row.media_url).catch(()=>{});
    }
    await loadChatListings(visibleMessages.map(row=>row.listing_id));
    if(!isCurrent())return;
    threadSnapshot={version,messages,reactionRows,hiddenIds,clearTime};
    paintThread(peer,listing,visibleMessages,reactionRows,root,isCurrent);
    applyChatRead(visibleMessages.filter(row=>row.sender_id===uid&&(row.is_read||chatReadIds.has(String(row.id)))).map(row=>row.id));
    if(document.hidden)return;
    const unread=visibleMessages.filter(row=>row.receiver_id===uid&&!row.is_read&&
      !chatReadIds.has(String(row.id))&&!pendingChatReads.has(String(row.id))).map(row=>row.id);
    if(!unread.length)return;
    unread.forEach(id=>pendingChatReads.add(String(id)));
    const peerChannel=window.__avPeerSyncChannel;
    try{
      const {data,error}=await sb.rpc('av_mark_seen',{peer,ids:unread});
      if(error){console.warn('[AvtoVIP chat read]',error);return}
      const readIds=(data||[]).map(row=>row.id);
      if(!readIds.length)return;
      applyChatRead(readIds);
      document.dispatchEvent(new Event('avtovip:refresh-bell'));
      const shared=data.filter(x=>x.is_read).map(x=>x.id);if(shared.length&&peerChannel&&isCurrent()&&window.__avPeerSyncChannel===peerChannel){
        peerChannel.send({type:'broadcast',event:'changed',payload:{kind:'read',ids:shared}}).catch(()=>{});
      }
      // An INSERT refresh already waits for the read write on the active thread.
      if(!rows)queueChatListRefresh(true);
    }finally{unread.forEach(id=>pendingChatReads.delete(String(id)))}
  }

  function paintThread(peer,listing,visibleMessages,reactionRows,root,isCurrent){
    const uid=currentUser.id;
    const reactionsByMessage=new Map();reactionRows.forEach(r=>{const a=reactionsByMessage.get(String(r.message_id))||[];const ix=a.findIndex(x=>x.user_id===r.user_id);if(ix>=0)a[ix]=r;else a.push(r);reactionsByMessage.set(String(r.message_id),a)});
    const renderSignature=JSON.stringify([peer,lang,visibleMessages.map(m=>[m.id,m.body,m.media_url,m.media_type,m.edited_at,m.listing_id,chatListings.has(m.listing_id)]),reactionRows.map(r=>[r.message_id,r.user_id,r.emoji])]);
    if(root.dataset.avRenderSignature===renderSignature)return;
    root.dataset.avRenderSignature=renderSignature;
    const oldScroll=root.scrollTop, nearBottom=root.scrollHeight-root.scrollTop-root.clientHeight<100;
    const firstRender=!root.querySelector('[data-message-id]');
    const returning=history.state?.avListingReturn;
    const restore=returning?.uid===uid&&returning.peer===peer?returning:null;
    const firstUnread=firstRender?visibleMessages.find(m=>m.receiver_id===uid&&!m.is_read&&!chatReadIds.has(String(m.id)))?.id:null;
    const top=root.getBoundingClientRect().top;
    const visibleAnchor=[...root.children].find(node=>node.dataset.messageId&&node.getBoundingClientRect().bottom>top);
    const anchorId=visibleAnchor?.dataset.messageId, anchorTop=visibleAnchor?.getBoundingClientRect().top;
    let lastDay='',lastTopic=null;const today=new Date(),yesterday=new Date();yesterday.setDate(today.getDate()-1);const dayKey=d=>`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;const markup=visibleMessages.map(m=>{const d=new Date(m.created_at),key=dayKey(d);let sep='';if(key!==lastDay){lastDay=key;const label=key===dayKey(today)?runtimeText('Bu gün'):key===dayKey(yesterday)?runtimeText('Dünən'):d.toLocaleDateString(document.documentElement.lang||'az',{day:'2-digit',month:'long',year:d.getFullYear()===today.getFullYear()?undefined:'numeric'});sep=`<div class="chat-date-separator" data-chat-date="${key}"><span>${esc(label)}</span></div>`}const context=m.listing_id&&m.listing_id!==lastTopic?chatListingCard(m.listing_id):'';lastTopic=m.listing_id;const mine=m.sender_id===currentUser.id;const chips=(reactionsByMessage.get(String(m.id))||[]).map(r=>`<button type="button" class="av-reaction-chip ${r.user_id===currentUser.id?'selected':''}" data-reaction-message="${m.id}" title="İfadəni dəyiş">${esc(r.emoji)}</button>`).join('');const status=mine?`<span class="av-message-status sent" title="Göndərilib">✓</span>`:'';return sep+`<div class="bubble ${mine?'mine':''}" data-message-id="${m.id}" data-media-url="${esc(m.media_url||'')}">${context}${m.media_url?(m.media_type==='video'?`<div class="av-chat-video-wrap" data-media-video="${esc(m.media_url)}"><video class="chat-media chat-video" ${privateMediaPattern.test(m.media_url)?'data-private-media':'src'}="${esc(m.media_url)}" playsinline preload="metadata" tabindex="-1"></video><span class="av-video-play"><i class="fa-solid fa-play"></i></span></div>`:`<button type="button" class="chat-media-open" data-media-open="${esc(m.media_url)}" aria-label="Şəkli böyüt"><img class="chat-media" ${privateMediaPattern.test(m.media_url)?'data-private-media':'src'}="${esc(m.media_url)}" alt=""></button>`):''}${m.body?`<p>${esc(m.body)}</p>`:''}<div class="av-message-footer ${mine?'mine':''}">${mine?`<span class="av-footer-reactions">${chips}</span><span class="av-footer-spacer"></span><button type="button" data-react-message="${m.id}" title="İfadə"><i class="fa-regular fa-face-smile"></i></button><button type="button" data-edit-message="${m.id}" title="Redaktə"><i class="fa-solid fa-pen"></i></button><button type="button" data-delete-message="${m.id}" title="Sil"><i class="fa-regular fa-trash-can"></i></button><time>${timeText(m.created_at)}${m.edited_at?' · ✎':''}</time>${status}`:`<span class="av-foreign-controls"><time>${timeText(m.created_at)}</time><span class="av-foreign-buttons"><button type="button" data-delete-message="${m.id}" title="Sil"><i class="fa-regular fa-trash-can"></i></button><button type="button" data-react-message="${m.id}" title="İfadə"><i class="fa-regular fa-face-smile"></i></button></span></span><span class="av-footer-spacer"></span><span class="av-footer-reactions">${chips}</span>`}</div></div>`}).join('');patchThreadMarkup(root,markup);
    const shouldBottom=!restore&&!firstUnread&&(firstRender||nearBottom);
    const focusId=restore?.message||firstUnread||anchorId;
    const focusOffset=restore?.message?restore.offset:firstUnread?8:anchorTop-top;
    const adjustScroll=()=>{
      if(shouldBottom){root.scrollTop=root.scrollHeight;return}
      const node=focusId&&root.querySelector(`[data-message-id="${CSS.escape(focusId)}"]`);
      if(node&&Number.isFinite(focusOffset))root.scrollTop+=node.getBoundingClientRect().top-root.getBoundingClientRect().top-focusOffset;
      else if(restore)root.scrollTop=restore.scroll;
    };
    root.scrollTop=oldScroll;
    adjustScroll();
    if(restore){
      const state={...history.state};delete state.avListingReturn;history.replaceState(state,'');
    }
    chatMediaObserver.disconnect();
    const media=[...root.querySelectorAll('[data-private-media]:not([data-media-hydrated])')];
    const recent=new Set(media.slice(-3));
    media.forEach(el=>recent.has(el)?hydrateChatAttachment(el):chatMediaObserver.observe(el));
    // Media dimensions may settle after render; keep the newest message visible.
    const scrollVersion=root._avChatScrollVersion;
    const stayAtLatest=()=>{
      if(!root.isConnected||!isCurrent()||root.dataset.avRenderSignature!==renderSignature||root._avChatScrollVersion!==scrollVersion)return;
      adjustScroll();
    };
    root.querySelectorAll('img.chat-media,video.chat-video').forEach(media=>{
      if(media.tagName==='IMG'&&!media.complete)media.addEventListener('load',stayAtLatest,{once:true});
      if(media.tagName==='VIDEO')media.addEventListener('loadedmetadata',stayAtLatest,{once:true});
    });
    if(!root._avUserScrollBound){
      root._avUserScrollBound=true;
      for(const event of ['wheel','touchstart','pointerdown','keydown'])root.addEventListener(event,()=>{root._avChatScrollVersion=(root._avChatScrollVersion||0)+1},{passive:true});
    }
    requestAnimationFrame(stayAtLatest);
    if(!root._avVideoObserver&&'IntersectionObserver' in window){
      root._avVideoObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
        if(!entry.isIntersecting&&!entry.target.paused)entry.target.pause();
      }),{root,threshold:0.15});
    }
    root._avVideoObserver?.disconnect();root.querySelectorAll('video.chat-video').forEach(v=>root._avVideoObserver?.observe(v));
    root.onclick=async e=>{const mediaOpen=e.target.closest('[data-media-open]');if(mediaOpen||e.target.closest('[data-media-video]')){
      const clicked=mediaOpen||e.target.closest('[data-media-video]');
      const items=[...root.querySelectorAll('[data-media-open],[data-media-video]')].map(el=>({url:el.dataset.mediaOpen||el.dataset.mediaVideo,video:el.hasAttribute('data-media-video')}));
      let index=Math.max(0,items.findIndex(x=>x.url===(clicked.dataset.mediaOpen||clicked.dataset.mediaVideo)));
      const back=document.createElement('div');back.className='chat-lightbox av-chat-gallery';
      back.innerHTML=`<div class="av-chat-gallery-toolbar"><button type="button" class="av-chat-gallery-download" aria-label="Yüklə" title="Yüklə"><i class="fa-solid fa-download"></i></button><button type="button" class="chat-lightbox-close" aria-label="Bağla">×</button></div><div class="av-chat-gallery-stage"></div><span data-gallery-count></span>`;
      const stage=back.querySelector('.av-chat-gallery-stage');
      const draw=()=>{const item=items[index];stage.querySelector('video')?.pause();stage.replaceChildren();const el=document.createElement(item.video?'video':'img');if(!privateMediaPattern.test(item.url))el.src=item.url;resolvePrivateMedia(item.url).then(local=>{if(el.isConnected)el.src=local}).catch(()=>{});if(item.video){el.controls=true;el.playsInline=true;el.autoplay=true;el.play().catch(()=>{});}else el.alt='';stage.append(el);back.querySelector('[data-gallery-count]').textContent=items.length>1?`${index+1}/${items.length}`:''};
      const galleryToken='av-gallery-'+Date.now();let galleryHistoryOpen=true;history.pushState({...(history.state||{}),avMediaGallery:galleryToken},'',location.href);const close=(fromHistory=false)=>{stage.querySelector('video')?.pause();back.remove();document.removeEventListener('keydown',onKey);window.removeEventListener('popstate',onGalleryPop);if(!fromHistory&&galleryHistoryOpen&&history.state?.avMediaGallery===galleryToken){galleryHistoryOpen=false;history.back()}};const onGalleryPop=()=>{galleryHistoryOpen=false;close(true)};window.addEventListener('popstate',onGalleryPop);
      const move=delta=>{index=(index+delta+items.length)%items.length;draw()};
      const onKey=x=>{if(x.key==='Escape')close();else if(x.key==='ArrowLeft')move(-1);else if(x.key==='ArrowRight')move(1)};
      let touchStart=null;
      stage.addEventListener('touchstart',e=>{if(e.touches.length===1)touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
      stage.addEventListener('touchend',e=>{if(!touchStart||!e.changedTouches.length)return;const dx=e.changedTouches[0].clientX-touchStart.x,dy=e.changedTouches[0].clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.3&&items.length>1)move(dx<0?1:-1)},{passive:true});
      back.onclick=async x=>{if(x.target===back||x.target.closest('.chat-lightbox-close')){close();return}if(x.target.closest('.av-chat-gallery-download')){
        const item=items[index];try{
          let blob,filename;
          if(privateMediaPattern.test(item.url)){
            ({blob,filename}=await db.downloadR2Media(item.url,{message:true}));
          }else{
            const u=new URL(item.url,location.href);
            const marker='/storage/v1/object/public/chat-media/';
            if(u.origin!==new URL(sb.supabaseUrl||location.origin).origin||!u.pathname.includes(marker))throw Error('Fayl ünvanı uyğun deyil');
            const path=decodeURIComponent(u.pathname.split(marker)[1]);
            const result=await sb.storage.from('chat-media').download(path);
            if(result.error)throw result.error;
            blob=result.data;filename=path.split('/').pop()||'avtovip-media';
          }
          const objectUrl=URL.createObjectURL(blob),a=document.createElement('a');
          a.href=objectUrl;a.download=filename;document.body.append(a);a.click();a.remove();
          setTimeout(()=>URL.revokeObjectURL(objectUrl),30000);
        }catch(err){toast('Faylı yükləmək mümkün olmadı.','error');console.warn(err)}
      }};
      root.querySelectorAll('video.chat-video').forEach(v=>v.pause());document.querySelector('.chat-lightbox')?.remove();document.body.append(back);draw();document.addEventListener('keydown',onKey);return;
    }
    const existingPicker=document.querySelector('.av-chat-reaction-picker');if(existingPicker&&!e.target.closest('[data-react-message],[data-reaction-message]'))existingPicker.remove();
    const react=e.target.closest('[data-react-message],[data-reaction-message]');
    if(react){const id=react.dataset.reactMessage||react.dataset.reactionMessage;const bubble=react.closest('.bubble');document.querySelector('.av-chat-reaction-picker')?.remove();const picker=document.createElement('div');picker.className='av-chat-reaction-picker';picker.innerHTML='<button type="button" data-pick-reaction="" title="İfadəni sil">×</button>'+['😁','😂','😊','😉','😍','😘','😋','😎','😔','😢','😡','🫡','🤝','👍','👎','⭐','🔥','❤️','🛞'].map(v=>`<button type="button" data-pick-reaction="${v}">${v}</button>`).join('');document.body.append(picker);const r=react.getBoundingClientRect();picker.style.position='fixed';picker.style.left=Math.max(8,Math.min(r.left,innerWidth-310))+'px';picker.style.top=Math.max(8,Math.min(r.bottom+6,innerHeight-190))+'px';picker.onclick=async ev=>{const btn=ev.target.closest('[data-pick-reaction]');if(!btn)return;const emoji=btn.dataset.pickReaction;const query=sb.from('message_reactions');const {error}=emoji?await query.upsert({message_id:id,user_id:currentUser.id,emoji},{onConflict:'message_id,user_id'}):await query.delete().eq('message_id',id).eq('user_id',currentUser.id);if(error){toast('İfadəni yadda saxlamaq olmadı.','error');return}window.__avPeerSyncChannel?.send({type:'broadcast',event:'changed',payload:{kind:'reaction'}}).catch(()=>{});picker.remove();if(isCurrent()&&threadSnapshot){
        const reactions=threadSnapshot.reactionRows.filter(row=>String(row.message_id)!==id||row.user_id!==uid);
        if(emoji)reactions.push({message_id:id,user_id:uid,emoji});
        threadSnapshot.reactionRows=reactions;
      }const target=bubble.querySelector('.av-footer-reactions');if(target){const existing=target.querySelector('.av-reaction-chip.selected');if(existing)existing.remove();if(emoji){const chip=document.createElement('button');chip.type='button';chip.className='av-reaction-chip selected';chip.dataset.reactionMessage=id;chip.textContent=emoji;target.append(chip)}}};return;
    }
    document.querySelector('.av-chat-reaction-picker')?.remove();
    const del=e.target.closest('[data-delete-message]'),edit=e.target.closest('[data-edit-message]');if(del){const id=del.dataset.deleteMessage,b=del.closest('.bubble'),own=b?.classList.contains('mine');const channel=window.__avPeerSyncChannel;const choice=await avMessageDeleteChoice(own);if(!choice)return;if(choice==='me'){const {error}=await sb.from('message_user_deletions').insert({message_id:id,user_id:currentUser.id});if(error){toast(error.message,'error');return}threadSnapshot?.hiddenIds.add(String(id));b?.remove();await renderConversations(currentUser.id);return}const finish=b?.dataset.mediaUrl?db.beginMediaOperation():()=>{};try{const {data:changed,error}=await sb.rpc('av_delete_own_message',{p_message_id:id});if(error){toast(error.message,'error');return}if(!changed?.length){toast('Mesaj silinmədi.','error');return}if(channel)channel.send({type:'broadcast',event:'changed',payload:{kind:'deleted',ids:[id]}}).catch(()=>{});
 const mediaUrl=b?.dataset.mediaUrl;threadSnapshot?.hiddenIds.add(String(id));b?.remove();toast(runtimeText('Mesaj silindi.'),'success');if(mediaUrl){releasePrivateMedia(mediaUrl);await (async()=>{let lastError=null;for(let attempt=0;attempt<3;attempt++){try{await db.removeUrls('chat-media',[mediaUrl],'message',id);return}catch(err){lastError=err;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)))}}console.warn('[AvtoVIP chat-media remove]',lastError);toast('Mesaj hər iki tərəfdən silindi, lakin media faylının R2-dən silinməsi təsdiqlənmədi.','error')})()}await renderConversations(currentUser.id)}finally{finish()}}if(edit){const id=edit.dataset.editMessage,b=edit.closest('.bubble'),old=b.querySelector('p')?.textContent||'';const text=await avMessageDialog({mode:'prompt',title:runtimeText('Mesajı redaktə edin'),value:old,confirmText:runtimeText('Yadda saxla')});if(text===null)return;const clean=text.trim();if(!clean)return;const {data:changed,error}=await sb.from('messages').update({body:clean,edited_at:new Date().toISOString()}).eq('id',id).eq('sender_id',currentUser.id).select('id,body,edited_at');if(error)toast(error.message,'error');else if(!changed?.length)toast(runtimeText('Mesaj Supabase-də dəyişdirilmədi. SQL icazəsini yoxlayın.'),'error');else{const para=b?.querySelector('p');if(para)para.textContent=changed[0].body;const tm=b?.querySelector('time');if(tm&&!tm.textContent.includes('✎'))tm.textContent+=' · ✎';await renderConversations(currentUser.id)}}};

  }


  async function initPresence(){
    if(!currentUser||window.vgHeartbeat)return;
    const chat=document.body.dataset.page==='messages';
    const words={az:['Onlayn','Oflayn','Son görülmə'],en:['Online','Offline','Last seen'],ru:['В сети','Не в сети','Был(а) в сети'],tr:['Çevrimiçi','Çevrimdışı','Son görülme'],ka:['ონლაინ','ოფლაინ','ბოლო აქტივობა']};
    let rows=new Map(),timer,revision=0;
    function paint(){
      const l=document.documentElement.lang,w=words[l]||words.az;
      for(const el of document.querySelectorAll('#conversationList [data-peer]')){
        const dot=el.querySelector('.presence-dot'),r=rows.get(el.dataset.peer);
        if(!dot)continue;
        dot.hidden=!r;dot.className='presence-dot '+(r?.online?'online':'offline');
        dot.setAttribute('aria-label',r?w[r.online?0:1]:'')
      }
      const peer=$('#chatPane')?.dataset.peer,r=rows.get(peer),sub=$('#chatPeerLink .muted.tiny');
      if(sub){
        sub.dataset.vg='1';
        const text=!r?'':r.online?w[0]:w[1]+' · '+w[2]+' '+new Date(r.seen_at).toLocaleString(l,{dateStyle:'short',timeStyle:'short',hour12:false});
        if(sub.textContent!==text)sub.textContent=text;
        sub.hidden=!r
      }
    }
    async function read(){
      if(!chat||document.hidden)return;
      const n=++revision,peers=[...new Set([$('#chatPane')?.dataset.peer,...Array.from(document.querySelectorAll('#conversationList [data-peer]'),el=>el.dataset.peer)].filter(Boolean))].slice(0,200);
      if(!peers.length)return;
      let data;
      try{({data}=await sb.rpc('vg_status',{peers}))}catch{}
      if(n!==revision)return;
      rows=new Map((Array.isArray(data)?data:[]).map(x=>[x.peer,x]));paint()
    }
    window.vgHeartbeat=()=>{if(!document.hidden)sb.rpc('vg_ping').then(()=>{},()=>{})};
    window.vgHeartbeat();setInterval(window.vgHeartbeat,35000);
    document.addEventListener('visibilitychange',()=>{window.vgHeartbeat();read()});
    if(chat){
      window.vgPaint=()=>{paint();clearTimeout(timer);timer=setTimeout(read,120)};
      window.addEventListener('avtovip:language',paint);
      setInterval(read,25000);window.vgPaint()
    }
  }
  async function initAuth(){
    const oauthReturn=qsParam('oauth')==='1';
    const destination=()=>{
      try{
        const requested=(oauthReturn&&sessionStorage.getItem('avtovip-oauth-next'))||qsParam('next');
        const base=new URL('.',location.href),url=new URL(requested||'profile.html',base);
        if(url.origin===base.origin&&url.pathname.startsWith(base.pathname)&&url.pathname!==location.pathname)return url.href;
      }catch{}
      return 'profile.html';
    };
    const select=$('#regCountry');
    const countryLabels={az:'Ölkə',en:'Country',ru:'Страна',tr:'Ülke',ka:'ქვეყანა'};
    const localNames=fetch('assets/data/registration-countries.json').then(r=>r.json()).catch(()=>null);
    let revision=0;
    async function fillCountries(){
      const id=++revision,language=document.documentElement.lang;
      const label=countryLabels[language]||countryLabels.en;
      $('label[for="regCountry"]').textContent=label;
      const names=(await localNames)?.[language];
      const countries=names?Object.entries(names).map(([iso2,displayName])=>({iso2,displayName})):await intl.countries(language);
      if(id!==revision)return;
      const value=select.value;
      select.replaceChildren(new Option('—',''),...countries.map(c=>new Option(c.displayName||c.name,c.iso2)));
      select.value=value;
    }
    if(currentUser){
      const target=destination();
      if(oauthReturn)try{currentProfile=await db.completeGoogleProfile(currentUser,currentProfile,true)}catch{}
      if(oauthReturn)sessionStorage.removeItem('avtovip-oauth-next');
      const first=Math.abs(Date.parse(currentUser.last_sign_in_at)-Date.parse(currentUser.created_at))<60000;
      if(oauthReturn&&first&&!currentProfile?.city&&!currentProfile?.state_name&&!currentUser.user_metadata?.country_code){
        const form=$('#registerForm'),field=select.closest('.field');
        $('.auth-tabs').hidden=true;$('#loginForm').hidden=true;
        $('.av-oauth')?.remove();
        form.replaceChildren(field,form.querySelector('button[type=submit]'));form.hidden=false;
        const label=()=>form.querySelector('button').textContent=({az:'Davam et',en:'Continue',ru:'Продолжить',tr:'Devam et',ka:'გაგრძელება'})[lang]||'Continue';
        label();fillCountries();window.addEventListener('avtovip:language',()=>{label();fillCountries()});
        form.onsubmit=async e=>{
          e.preventDefault();
          const {error}=await sb.from('users').update({country_code:select.value}).eq('id',currentUser.id).select('id').single();
          if(error)return setStatus('#authStatus',error.message,'error');
          location.replace(target);
        };
        return;
      }
      location.replace(target);return;
    }
    fillCountries();window.addEventListener('avtovip:language',e=>{if(!e.detail?.initial)fillCountries()});
    const tabs=$$('.auth-tab');tabs.forEach(b=>b.onclick=()=>{tabs.forEach(x=>x.classList.toggle('active',x===b));$('#loginForm').hidden=b.dataset.tab!=='login';$('#registerForm').hidden=b.dataset.tab!=='register'});$('#loginForm')?.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);setStatus('#authStatus','Giriş edilir...');const {error}=await sb.auth.signInWithPassword({email:fd.get('email').trim(),password:fd.get('password')});if(error)setStatus('#authStatus',error.message,'error');else location.href=destination()});$('#registerForm')?.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);if(fd.get('password')!==fd.get('password2')){setStatus('#authStatus','Şifrələr eyni deyil.','error');return}const {data,error}=await sb.auth.signUp({email:fd.get('email').trim(),password:fd.get('password'),options:{data:{name:fd.get('name').trim(),surname:fd.get('surname').trim(),country_code:fd.get('country_code')},emailRedirectTo:new URL('login.html',location.href).href}});if(error)setStatus('#authStatus',error.message,'error');else{
      if(data.session){
        const saved=await sb.from('users').update({country_code:fd.get('country_code')}).eq('id',data.session.user.id).select('id').single();
        if(saved.error)return setStatus('#authStatus',saved.error.message,'error');
      }
      setStatus('#authStatus',data.session?'Qeydiyyat tamamlandı.':'Email ünvanınıza təsdiq linki göndərildi.','success');if(data.session)setTimeout(()=>location.href='profile.html',500)}});
  }
  async function initReset(){
    const form=$('#resetForm');if(!form)return;const hash=new URLSearchParams(location.hash.slice(1));const hasRecovery=hash.get('type')==='recovery'||params.get('code');$('#requestReset').hidden=hasRecovery;$('#setPassword').hidden=!hasRecovery;$('#requestReset').onsubmit=async e=>{e.preventDefault();const email=new FormData(e.currentTarget).get('email').trim();const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:new URL('reset-password.html',location.href).href});setStatus('#resetStatus',error?error.message:'Şifrə yeniləmə linki emailə göndərildi.',error?'error':'success')};$('#setPassword').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);if(fd.get('password')!==fd.get('password2'))return setStatus('#resetStatus','Şifrələr eyni deyil.','error');const {error}=await sb.auth.updateUser({password:fd.get('password')});setStatus('#resetStatus',error?error.message:'Şifrə yeniləndi. Giriş edə bilərsiniz.',error?'error':'success')};
  }

  function initPWA(){
    if('serviceWorker' in navigator){
      window.addEventListener('load',async()=>{
        try{
          await navigator.serviceWorker.register('./service-worker.js',{scope:'./',updateViaCache:'none'});
        }catch(e){console.warn(e)}
      });
    }
    window.addEventListener('beforeinstallprompt',e=>{
      e.preventDefault();
      deferredInstallPrompt=e;
      $('#installBanner')?.removeAttribute('hidden');
    });
    window.addEventListener('appinstalled',()=>{
      deferredInstallPrompt=null;
      $('#installBanner')?.setAttribute('hidden','');
    });
    $('#installBtn')?.addEventListener('click',async()=>{
      if(!deferredInstallPrompt){const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(standalone){toast('VelozaGo artıq tətbiq kimi quraşdırılıb.','success');return}const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);toast(isIOS?'Safari: Paylaş → Ana ekrana əlavə et seçin.':'Brauzer quraşdırma pəncərəsini təqdim etmirsə, menyudan “Tətbiqi quraşdır / Ana ekrana əlavə et” seçin.','info');return}
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt=null;
      $('#installBanner')?.setAttribute('hidden','');
    });
  }

  async function boot(){
    initThemeLang();observeDynamicI18n();initBottomNav();initPWA();
    if(page==='create-story')setupFriendlyFileInput($('#storyMedia'),{kind:'media'});
    // Reveal after all synchronous DOMContentLoaded layout patches have run.
    requestAnimationFrame(() => document.documentElement.classList.remove('av-preboot'));
    if(page==="messages"){currentUser=await db.getUser();loadCurrent().catch(console.warn)}else await loadCurrent();
    if(currentUser&&page!=='messages')startMessageRealtime(currentUser.id);
    /* Presence is useful, but it must never block the first usable paint/page init. */
    initPresence().catch(err=>console.warn('[AvtoVIP presence]',err));
    window.AvtoVIPUI=Object.assign(window.AvtoVIPUI||{},{updateMessageBadge,renderConversations,renderThread,openConversation,loadOwnListings,loadOwnPayments,loadWalletTransactions});
  const handlers={home:initHome,detail:initListingDetail,'create-listing':initCreateListing,'create-story':initCreateStory,favorites:initFavorites,compare:initCompare,profile:async()=>{},messages:initMessages,auth:initAuth,reset:initReset};
    try{await handlers[page]?.()}catch(err){console.error(err);toast(err.message||'Gözlənilməz xəta baş verdi.','error')}
    requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('avtovip:language',{detail:{lang,initial:true}})));
  }
  document.addEventListener('DOMContentLoaded',boot);
  if(!['places','place-add'].includes(document.body?.dataset?.page)&&!document.querySelector('script[data-av-places-entry]')){const ps=document.createElement('script');ps.src='assets/js/places/global-entry.js?v=7';ps.defer=true;ps.dataset.avPlacesEntry='1';document.head.appendChild(ps)}
})();

/* Global Places shortcut: created synchronously from existing header structure and kept at one fixed position. */
(()=>{const labels={az:'Məkanlar',en:'Places',ru:'Места',tr:'Mekanlar',ka:'ადგილები'};function sync(){const l=localStorage.getItem('avtovip-lang')||'az';document.querySelectorAll('[data-av-place-label]').forEach(x=>x.textContent=labels[l]||labels.az)}function boot(){const body=document.body;if(!body||['auth','reset','admin'].includes(body.dataset.page))return;const row=document.querySelector('.header-row'),brand=row?.querySelector('.brand');if(row&&brand&&!row.querySelector('.av-places-shortcut')){const a=document.createElement('a');a.className='av-places-shortcut';a.href='places.html';a.setAttribute('aria-label','Məkanlar');a.innerHTML='<i class="fa-solid fa-location-dot"></i><span data-av-place-label>Məkanlar</span>';brand.after(a)}sync()}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();window.addEventListener('avtovip:language',sync);window.addEventListener('storage',e=>{if(e.key==='avtovip-lang')sync()})})();
