(() => {
'use strict';
const db=window.avtoDb;if(!db)return;
const sb=db.client;
const root=()=>document.getElementById('studioRoot');
const $=(s,p=root())=>p.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const check=r=>{if(r.error)throw new Error(r.error.message);return r.data};
const date=v=>v?new Date(v).toLocaleString('az-AZ',{timeZone:'Asia/Baku'}):'—';
const kinds={feed:'Lent',reel:'Reels',story:'Hekayə',listing:'Elan'};
const metric={views:'Baxış',likes:'Bəyənmə',saves:'Yadda saxlama',shares:'Paylaşma'};
const tabs=[['compose','Paylaşım'],['jobs','Yayım planları'],['channels','Rəsmi kanallar'],['accounts','Test hesabları'],['tests','Test aktivliyi'],['listings','Razılıqlı elanlar']];
let initialized=false,busy=false,tab='compose',me=null,version=0,page=0,search='',accountPage=0;
const tabState=new Map(),rendered=new Set(),resultCache=new Map();let composeChannels=[],channelsDirty=false;
const take=rows=>Object.assign((rows||[]).slice(0,50),{hasNext:(rows||[]).length>50});
const safeTerm=v=>String(v||'').replace(/[%_,()"'\\]/g,' ').trim();
const confirmAction=(message,danger=false)=>window.avAdminDialog({title:'VelozaGo Studio',message,danger});
function saveTab(){tabState.set(tab,{page,accountPage,search})}
function moveTab(next){saveTab();tab=next;({page=0,accountPage=0,search=''}=tabState.get(tab)||{})}
function showPanel(){root().querySelectorAll('.vg-tab-pane').forEach(el=>el.hidden=el.dataset.panel!==tab)}

const inputClass='vg-field';
const button=(t,attr='')=>{
 const danger=/data-account-remove|data-cancel=|vgDiscard/.test(attr),negative=/data-next="false"|data-next='false'/.test(attr),positive=/data-next="true"|data-add=|vgNewListing/.test(attr),blue=/data-reschedule|vgTestNow|vgRetry/.test(attr);
 const color=danger?'vg-danger':negative?'vg-warning':positive?'vg-success':blue?'vg-info':'';
 const icon=danger?'fa-xmark':negative?'fa-pause':positive?'fa-plus':blue?'fa-rotate':/vgRefresh/.test(attr)?'fa-rotate':'';
 return '<button type="button" class="btn btn-outline btn-sm '+color+'" '+attr+'>'+(icon?'<i class="fa-solid '+icon+'" aria-hidden="true"></i> ':'')+esc(t)+'</button>';
};

const status=(msg,err=false)=>{const el=$('.vg-status');if(el){el.textContent=msg;el.dataset.error=String(err)}};
const draftKey=()=> 'vg-studio-pending-v1:'+me.id;
function pending(){try{return JSON.parse(sessionStorage.getItem(draftKey())||'null')}catch{return null}}
function setPending(x){if(x)sessionStorage.setItem(draftKey(),JSON.stringify(x));else sessionStorage.removeItem(draftKey())}
function pane(){return $("[data-panel="+tab+"]")}
function shell(){
 root().innerHTML='<div class="vg-h"><h2>VelozaGo Studio</h2>'+button('Yenilə','id="vgRefresh"')+'</div><div class="vg-tabs">'+tabs.map(([v,t])=>button(t,'data-vg-tab="'+v+'" aria-pressed="'+(v===tab)+'"')).join('')+'</div><div class="vg-status" role="status" aria-live="polite"></div><div id="vgPane">'+tabs.map(([v])=>'<div class="vg-tab-pane" data-panel="'+v+'" hidden></div>').join('')+'</div>';
 root().querySelectorAll('[data-vg-tab]').forEach(b=>b.onclick=()=>{if(busy)return;moveTab(b.dataset.vgTab);render({reuse:true})});
 $('#vgRefresh').onclick=async()=>{if(busy)return;if(tab==='compose'){const form=$('#vgCompose');if(form&&(form.elements.caption.value||form.elements.media.files.length)&&!await confirmAction('Yeniləmə zamanı seçilmiş media və açıqlama təmizlənəcək. Davam edək?',true))return}render({force:true})};
}
async function load(){
 if(!root()||initialized)return;
 try{const auth=await db.requireAdmin();if(!auth)return;me=auth.user;initialized=true;shell();await render()}
 catch(e){root().textContent='Studio açıla bilmədi: '+e.message}
}
async function render({reuse=false,force=false,filterOnly=false}={}){
 const token=++version;
 root().querySelectorAll('[data-vg-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vgTab===tab)));
 showPanel(); const p=pane();status('');
 if(reuse&&rendered.has(tab)&&!p.hasAttribute('aria-busy')){
  if(tab==='compose'&&channelsDirty){try{const latest=check(await sb.from('vg_studio_channels').select('*').eq('enabled',true).order('name'));if(token!==version)return;composeChannels.splice(0,composeChannels.length,...latest);const form=$('#vgCompose'),selected=form.elements.channel.value;form.elements.channel.innerHTML='<option value="random">Avtomatik seç (növbəli)</option>'+latest.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('');if(latest.some(c=>c.id===selected))form.elements.channel.value=selected;form.querySelector('button:not([type=button])').disabled=!latest.length||!!pending();channelsDirty=false}catch(e){status(e.message,true)}}
  return
 }
 if(!rendered.has(tab))p.innerHTML='<div class="panel vg-panel vg-loading"><i class="fa-solid fa-spinner fa-spin"></i> Yüklənir...</div>';
 p.setAttribute('aria-busy','true');status('');
 const cacheKey=JSON.stringify([tab,page,accountPage,search]);
 try{
 let data=(!force&&resultCache.get(cacheKey));if(!data)data=await ({
 compose:()=>sb.from('vg_studio_channels').select('*').eq('enabled',true).order('name').then(check),
 jobs:()=>Promise.all([sb.from('vg_studio_jobs').select('id,kind,channel_name,caption,publish_at,published_at,state,error,entity_id,audience').order('created_at',{ascending:false}).order('id',{ascending:false}).range(page*50,page*50+50).then(check),sb.from('vg_studio_settings').select('publishing_enabled').eq('id',1).single().then(check)]),
 channels:()=>sb.from('vg_studio_channels').select('*').order('name').order('id').range(page*50,page*50+50).then(check),
 accounts:async()=>{
  let q=sb.from('users').select('id,name,surname,email,city,country_code,status,role').neq('role','admin').order('created_at',{ascending:false}).order('id',{ascending:false}).range(page*50,page*50+50);
  const term=safeTerm(search);if(term)q=q.or('name.ilike.%'+term+'%,surname.ilike.%'+term+'%,email.ilike.%'+term+'%');
  const users=take(check(await q)), ids=users.map(u=>u.id);
  const [marks,synthetics,count]=await Promise.all([ids.length?sb.from('vg_studio_accounts').select('*').in('user_id',ids).then(check):[],sb.from('vg_studio_accounts').select('*').is('user_id',null).order('created_at',{ascending:false}).order('id',{ascending:false}).range(accountPage*50,accountPage*50+50).then(check),sb.from('vg_studio_accounts').select('id',{count:'exact',head:true}).eq('enabled',true)]);
  if(count.error)throw Error(count.error.message);return {users,marks,synthetics:take(synthetics),count:count.count};
 },
 tests:()=>Promise.all([sb.from('vg_studio_settings').select('*').eq('id',1).single().then(check),sb.from('vg_studio_totals').select('*').then(check),sb.from('vg_studio_logs').select('*').order('created_at',{ascending:false}).order('id',{ascending:false}).range(page*50,page*50+50).then(check)]),
 listings:()=>sb.from('vg_studio_consent').select('listing_id,seller_name,consent_at,source_url,evidence,created_at').order('created_at',{ascending:false}).order('listing_id',{ascending:false}).range(page*50,page*50+50).then(check)
 }[tab])();
 if(token!==version){if(p!==pane())p.removeAttribute('aria-busy');return}
 resultCache.set(cacheKey,data);if(resultCache.size>18)resultCache.delete(resultCache.keys().next().value);
 if(tab==='jobs')data=[take(data[0]),data[1]];if(tab==='tests')data=[data[0],data[1],take(data[2])];if(tab==='listings'||tab==='channels')data=take(data);
 if(tab==='accounts'&&filterOnly&&p.querySelector('#vgAccountResults')){accountResults(data);p.removeAttribute('aria-busy');return}
 ({compose:composeUI,jobs:jobsUI,channels:channelsUI,accounts:accountsUI,tests:testsUI,listings:listingsUI}[tab])(data);rendered.add(tab);p.removeAttribute('aria-busy');
 }catch(e){p.removeAttribute('aria-busy');if(token!==version)return;rendered.delete(tab);p.innerHTML='<div class="panel vg-panel">Studio SQL quraşdırmasını və admin icazəsini yoxlayın.</div>';status(e.message,true)}
}
async function run(fn,{refresh=true}={}){
 if(busy)return;busy=true;root().querySelectorAll('button,input,select,textarea').forEach(e=>{if(!e.disabled){e.dataset.vgDisabled='1';e.disabled=true}});
 try{await fn();if(tab==='channels')channelsDirty=true;resultCache.clear();for(const k of ['jobs','channels','accounts','tests','listings'])if(k!==tab&&!(k==='listings'&&$('#vgListingFrame iframe')))rendered.delete(k);if(refresh)await render({force:true});if($('.vg-status').dataset.error!=='true')status('Əməliyyat tamamlandı.');}
 catch(e){status(e.message,true)}
 finally{busy=false;root().querySelectorAll('[data-vg-disabled]').forEach(e=>{delete e.dataset.vgDisabled;e.disabled=false})}
}
function field(label,html){return '<label class="'+inputClass+'">'+esc(label)+html+'</label>'}
function paging(rows,secondary=false){return '<div class="vg-pagination"><span>Səhifə '+((secondary?accountPage:page)+1)+' · '+rows.length+' qeyd</span><div>'+button('Əvvəlki','data-page="'+(secondary?'a-':'-')+'" '+((secondary?accountPage:page)===0?'disabled':''))+button('Növbəti','data-page="'+(secondary?'a+':'+')+'" '+(!rows.hasNext?'disabled':''))+'</div></div>'}
function wirePages(){pane().querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{if(busy)return;let k=b.dataset.page;if(k[0]==='a')accountPage=Math.max(0,accountPage+(k==='a+'?1:-1));else page=Math.max(0,page+(k==='+'?1:-1));render({filterOnly:tab==='accounts'})})}
function composeUI(channels){
 const pendingRequest=pending();releasePreviews();composeChannels=channels;channelsDirty=false;
 pane().innerHTML='<section class="panel vg-panel"><h3>Rəsmi kontent paylaşımı</h3><p class="vg-note">Rəsmi kanal adı açıqlamada görünür. Lent və Reels bütün dünyada yayımlanır; Hekayə üçün ərazini seçin. Media admin hesabında qalır.</p>'+
 (pendingRequest?'<p class="vg-note">Təsdiqi gözləyən yükləmə: '+esc(pendingRequest.p_id)+'</p>'+button('Sorğunu yenidən təsdiqlə','id="vgRetry"')+button('Yükləməni ləğv et','id="vgDiscard"'):'')+
 '<form id="vgCompose" class="vg-panel">'+
 '<div class="vg-grid">'+field('Növ','<select name="kind"><option value="feed">Lent</option><option value="reel">Reels</option><option value="story">Hekayə</option></select>')+
 field('Rəsmi kanal','<select name="channel"><option value="random">Avtomatik seç (növbəli)</option>'+channels.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select>')+'</div>'+
 '<div class="vg-field"><label for="vgMedia">Media (Lent 1–5, Reels 1 video, Hekayə 1 media)</label><div class="vg-upload"><input id="vgMedia" name="media" type="file" accept="image/*,video/*" multiple required aria-label="Media seç"><span class="vg-upload-icon"><i class="fa-solid fa-cloud-arrow-up"></i></span><span><strong>Media seçin</strong><small>Şəkil və ya video · maksimum 50 MB / fayl</small></span></div><div id="vgPreviews" class="vg-previews" aria-live="polite"></div></div>'+
 field('Açıqlama / hashtag','<textarea name="caption" maxlength="5900" required></textarea>')+
 '<div class="vg-grid">'+field('Yayım ərazisi','<select name="audience" disabled><option value="global" selected>Bütün dünya</option><option value="country">Ölkədaxili</option></select>')+
 field('Yayım vaxtı','<select name="timing"><option value="now">İndi</option><option value="scheduled">Planlaşdır (Bakı vaxtı)</option></select>')+
 '<label class="vg-field" id="vgTime" hidden>Tarix və saat (UTC+4)<input name="time" type="datetime-local"></label></div>'+
 '<label class="vg-row"><input type="checkbox" name="rights" required> Kontentin yayımlanması üçün hüququm və ya razılığım var.</label><button class="btn" '+(!channels.length||pendingRequest?'disabled':'')+'>Yüklə və paylaş / planlaşdır</button></form></section>';
 const form=$('#vgCompose');
 form.elements.kind.onchange=()=>{const story=form.elements.kind.value==='story';form.elements.audience.disabled=!story;if(!story)form.elements.audience.value='global';else form.elements.audience.value='country';form.elements.media.multiple=form.elements.kind.value==='feed';form.elements.caption.maxLength=story?48:5900;form.elements.caption.required=!story;form.elements.media.accept=form.elements.kind.value==='reel'?'video/*':'image/*,video/*';if(form.elements.media.files.length){form.elements.media.value='';drawPreviews(form.elements.media)}};
 form.elements.media.addEventListener('change',()=>drawPreviews(form.elements.media));
 form.elements.timing.onchange=()=>{$('#vgTime').hidden=form.elements.timing.value==='now';form.elements.time.required=!$('#vgTime').hidden};
 if(pendingRequest){$('#vgRetry').onclick=()=>run(async()=>{check(await sb.rpc('vg_studio_enqueue',pendingRequest));setPending(null);rendered.delete('compose');moveTab('jobs')});$('#vgDiscard').onclick=async()=>{if(await confirmAction('Yalnız təsdiqlənməmiş yükləmə ləğv edilsin?',true))run(async()=>{check(await sb.rpc('vg_studio_discard',{p_id:pendingRequest.p_id,p_kind:pendingRequest.p_kind,p_media:pendingRequest.p_media}));setPending(null)})}}
 form.onsubmit=e=>{e.preventDefault();const fd=new FormData(form);const files=[...form.elements.media.files];const kind=fd.get('kind');const when=fd.get('timing')==='now'?new Date():new Date(fd.get('time')+'+04:00');if(!Number.isFinite(+when)||+when>Date.now()+30*86400000||fd.get('timing')==='scheduled'&&+when<=Date.now()){status('Gələcək tarix seçin (maksimum 30 gün).',true);return}
 if(!files.length||files.length>(kind==='feed'?5:1)||kind==='reel'&&(!db.isVideoFile(files[0]))){status('Media sayı və formatı yanlışdır.',true);return}
 const chosen=channels.find(c=>c.id===fd.get('channel'));const caption=String(fd.get('caption')||'').trim();const maxChannel=chosen?chosen.name.length:Math.max(...channels.map(c=>c.name.length));if(kind==='story'&&maxChannel+3+caption.length>50){status('Hekayədə kanal adı ilə birlikdə maksimum 50 simvol. Mətni qısaldın.',true);return}
 run(async()=>{
  const bucket=kind==='story'?'story-media':'social-media',prefix=kind==='story'?'stories':kind==='reel'?'reels':'posts';
  const paths=[],ids=[];let preview=null,submitted=false;
  const finish=db.beginMediaOperation();
  try{
   for(const original of files){
    if(original.size>50*1024*1024)throw Error('Media maksimum 50 MB.');
    status('Media hazırlanır: '+original.name);
    const file=original.type.startsWith('image/')?await db.prepareImage(original,{maxWidth:1440,maxHeight:1920,quality:.9,maxBytes:3500000}):db.isVideoFile(original)?await db.transcodeVideo(original,{maxWidth:720,maxHeight:1280,progressTitle:'Video hazırlanır...'}):null;
    if(!file)throw Error('Uyğun media seçin.');
    if(kind==='story')preview=await tinyPreview(file).catch(()=>null);
    status('R2-yə yüklənir: '+original.name);
    const up=await db.upload(bucket,me.id,file,prefix);paths.push(up.path);
    const id=String(up.url).match(/^https:\/\/avtovip-media-api\.seferovqerib09\.workers\.dev\/v1\/media\/([0-9a-f-]{36})$/i)?.[1];
    if(!id)throw Error('R2 media ID təsdiqlənmədi.');ids.push(id);
   }
   const req={p_id:crypto.randomUUID(),p_kind:kind,p_caption:caption,p_channel:fd.get('channel'),p_audience:kind==='story'?fd.get('audience'):'country',p_publish_at:when.toISOString(),p_media:ids,p_preview:preview};
   setPending(req);submitted=true;
   check(await sb.rpc('vg_studio_enqueue',req));setPending(null);releasePreviews();rendered.delete('compose');moveTab('jobs');
  }catch(e){if(!submitted&&paths.length)await db.removePaths(bucket,paths).catch(()=>{});if(submitted){setTimeout(()=>{if(!busy&&tab==='compose')render({force:true})},0);throw Error('Yayım təsdiqi alınmadı. Eyni sorğunu yenidən təsdiqləyin. '+e.message)}throw e}
  finally{db.mediaProgressHide();finish()}
 })
 }
}
let previewUrls=[];
function releasePreviews(){previewUrls.forEach(u=>URL.revokeObjectURL(u));previewUrls=[]}
window.addEventListener('pagehide',releasePreviews);
function drawPreviews(input){
 releasePreviews();const host=$('#vgPreviews');host.replaceChildren();
 const files=[...input.files];
 files.forEach(file=>{
  const url=URL.createObjectURL(file);previewUrls.push(url);
  const card=document.createElement('div');card.className='vg-preview';
  const video=db.isVideoFile(file),media=document.createElement(video?'video':'img');
  media.src=url;if(video){media.controls=true;media.playsInline=true;media.preload='metadata';media.muted=true}else media.alt=file.name;
  const label=document.createElement('span');label.textContent=file.name;label.title=file.name;
  const size=document.createElement('small');size.textContent=(file.size/1048576).toFixed(1)+' MB';
  card.append(media,label,size);host.append(card);
 });
 if(files.length){const clear=document.createElement('button');clear.type='button';clear.className='btn btn-outline btn-sm vg-danger';clear.innerHTML='<i class="fa-solid fa-xmark"></i> Seçimi təmizlə';clear.onclick=()=>{input.value='';drawPreviews(input)};host.append(clear)}
}
async function tinyPreview(file){
 const url=URL.createObjectURL(file);let node;
 try{
  node=document.createElement(file.type.startsWith('video/')?'video':'img');
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Preview timeout')),5000);node.onerror=()=>{clearTimeout(timer);reject(Error('Preview unavailable'))};if(node.tagName==='VIDEO'){node.muted=true;node.playsInline=true;node.preload='auto';node.onloadeddata=()=>{clearTimeout(timer);resolve()}}else node.onload=()=>{clearTimeout(timer);resolve()};node.src=url});
  for(const size of [64,48,32,24]){const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');const w=node.videoWidth||node.naturalWidth,h=node.videoHeight||node.naturalHeight;if(!w||!h)return null;const crop=Math.min(w,h);ctx.drawImage(node,(w-crop)/2,(h-crop)/2,crop,crop,0,0,size,size);const out=canvas.toDataURL('image/jpeg',.45);if(out.length<=1800)return out}
  return null;
 }finally{if(node?.tagName==='VIDEO'){node.removeAttribute('src');node.load()}URL.revokeObjectURL(url)}
}
function jobsUI([rows,config]){
 pane().innerHTML='<section class="panel vg-panel"><h3>Planlaşdırılmış və yayımlanmış kontentlər</h3><p class="vg-note">Planlaşdırılmış yayımlar '+(config.publishing_enabled?'aktivdir.':'passivdir. Aktivləşdirilənədək növbədə gözləyəcək.')+'</p>'+button(config.publishing_enabled?'Planlayıcını dayandır':'Planlayıcını aktiv et','id="vgPublishToggle" data-next="'+!config.publishing_enabled+'"')+'<div class="vg-list">'+(rows.map(j=>'<article class="vg-record"><div><strong>'+esc(kinds[j.kind])+' · '+esc(j.channel_name)+'</strong><p>'+esc(j.caption)+'</p><small>'+esc(date(j.publish_at))+' · '+esc(({pending:'Planlaşdırılıb',published:'Yayımlanıb',failed:'Xəta',cancelled:'Ləğv edilib'})[j.state])+' · '+(j.kind!=='story'||j.audience==='global'?'Bütün dünya':'Ölkədaxili')+'</small>'+(j.error?'<p class="vg-note">'+esc(j.error)+'</p>':'')+'</div>'+(['pending','failed'].includes(j.state)?button('Ləğv et','data-cancel="'+esc(j.id)+'"')+button('Tarixi dəyiş / təkrar et','data-reschedule="'+esc(j.id)+'"'):'')+(j.state==='published'?'<a class="btn btn-outline btn-sm" href="'+(j.kind==='story'?'../index.html':j.kind==='reel'?'../reels.html':'../lent.html')+'">Sayta bax</a>':'')+'</article>').join('')||'<p>Plan yoxdur.</p>')+'</div>'+paging(rows)+'</section>';
 $('#vgPublishToggle').onclick=()=>run(async()=>check(await sb.from('vg_studio_settings').update({publishing_enabled:!config.publishing_enabled}).eq('id',1)));
 pane().querySelectorAll('[data-reschedule]').forEach(b=>b.onclick=async()=>{const t=await window.avAdminDialog({title:'Yayım vaxtını dəyiş',message:'Yeni tarix və saat (Bakı vaxtı, UTC+4)',input:'datetime-local'});if(!t)return;const d=new Date(t.trim().replace(' ','T')+'+04:00');if(!Number.isFinite(+d)||+d<=Date.now()){status('Gələcək tarix daxil edin.',true);return}run(async()=>check(await sb.rpc('vg_studio_reschedule',{p_id:b.dataset.reschedule,p_publish_at:d.toISOString()})))});
 pane().querySelectorAll('[data-cancel]').forEach(b=>b.onclick=async()=>{if(await confirmAction('Bu plan ləğv ediləcək və yalnız onun media faylları təmizləmə növbəsinə veriləcək.',true))run(async()=>check(await sb.rpc('vg_studio_cancel',{p_id:b.dataset.cancel})))});
 wirePages();
}
function channelsUI(rows){
 pane().innerHTML='<section class="panel vg-panel"><h3>Rəsmi tematik kanallar</h3><p class="muted">Ayrıca istifadəçi hesabı deyil. Kanalın adı kontentdə açıq göstərilir.</p><form id="vgChannel" class="vg-row"><input name="name" placeholder="VelozaGo kanal adı" required minlength="3" maxlength="35"><button class="btn">Əlavə et</button></form><div class="vg-list">'+rows.map(c=>'<div class="vg-record"><div><strong>'+esc(c.name)+'</strong><p class="muted"><span class="vg-chip '+(c.enabled?'on':'off')+'">'+(c.enabled?'Aktiv':'Passiv')+'</span> Son yayım: '+esc(date(c.last_used_at))+'</p></div>'+button(c.enabled?'Passiv et':'Aktiv et','data-toggle-channel="'+esc(c.id)+'" data-next="'+!c.enabled+'"')+'</div>') .join('')+'</div>'+paging(rows)+'</section>';wirePages();
 $('#vgChannel').onsubmit=e=>{e.preventDefault();const name=e.target.elements.name.value.trim();run(async()=>check(await sb.from('vg_studio_channels').insert({name})))};
 pane().querySelectorAll('[data-toggle-channel]').forEach(b=>b.onclick=()=>run(async()=>check(await sb.from('vg_studio_channels').update({enabled:b.dataset.next==='true'}).eq('id',b.dataset.toggleChannel))));
}
function accountsUI(data){
 pane().innerHTML='<section class="panel vg-panel"><div class="vg-h"><h3>Test hesabları</h3><strong class="vg-chip on" id="vgActiveCount"></strong></div><p class="vg-note">Yalnız öz nəzarətinizdə olan hesabları qeyd edin. Sintetik QA profilləri ictimai axtarışda və real statistikada görünmür.</p><form id="vgBulk" class="vg-row"><label class="vg-field">Profil sayı<input name="count" type="number" min="1" max="500" value="10" required></label><button class="btn"><i class="fa-solid fa-user-plus"></i> Toplu QA profili yarat</button></form><h3>Mövcud hesabları işarələ</h3><form id="vgSearch" class="vg-row"><input name="q" type="search" placeholder="Ad, soyad, email" value="'+esc(search)+'"><button class="btn btn-outline"><i class="fa-solid fa-magnifying-glass"></i> Axtar</button></form><div id="vgAccountResults"></div></section>';
 let timer;const form=$('#vgSearch'),input=form.elements.q;
 function query(){if(busy||tab!=='accounts')return;search=input.value;page=0;render({filterOnly:true})}
 form.onsubmit=e=>{e.preventDefault();clearTimeout(timer);query()};
 input.oninput=()=>{clearTimeout(timer);version++;timer=setTimeout(query,320)};
 $('#vgBulk').onsubmit=e=>{e.preventDefault();const n=Number(e.target.elements.count.value);run(async()=>check(await sb.rpc('vg_studio_add_synthetic',{p_count:n})))};
 accountResults(data);
}
function accountResults({users,marks,synthetics,count}){
 const mark=new Map(marks.map(a=>[a.user_id,a]));
 const chip=a=>'<span class="vg-chip '+(a.enabled?'on':'off')+'">'+(a.enabled?'QA aktiv':'QA passiv')+'</span>';
 const actions=a=>'<div class="vg-record-actions">'+button(a.enabled?'Passiv et':'Aktiv et','data-account-toggle="'+esc(a.id)+'" data-next="'+!a.enabled+'"')+button('Siyahıdan çıxar','data-account-remove="'+esc(a.id)+'"')+'</div>';
 $('#vgActiveCount').textContent=count+' aktiv';
 $('#vgAccountResults').innerHTML='<div class="vg-list">'+(users.map(u=>{const a=mark.get(u.id);return '<div class="vg-record"><div><strong>'+esc([u.name,u.surname].filter(Boolean).join(' ')||u.email)+'</strong> '+(a?chip(a):'')+'<p class="muted">'+esc(u.email)+' · '+esc(u.country_code||'—')+' · <span class="vg-chip '+(u.status==='active'?'on':'off')+'">'+(u.status==='active'?'Aktiv':esc(u.status))+'</span></p></div>'+(a?actions(a):button('Test kimi qeyd et','data-add="'+esc(u.id)+'"'))+'</div>'}).join('')||'<p class="vg-empty">Nəticə yoxdur.</p>')+'</div>'+paging(users)+'<h3>Sintetik QA profilləri</h3><div class="vg-list">'+(synthetics.map(a=>'<div class="vg-record"><div><strong>'+esc(a.label)+'</strong> '+chip(a)+'<p class="muted">Son sınaq: '+esc(date(a.last_used_at))+'</p></div>'+actions(a)+'</div>').join('')||'<p class="vg-empty">Hesab yoxdur.</p>')+'</div>'+paging(synthetics,true);
 pane().querySelectorAll('[data-add]').forEach(b=>b.onclick=async()=>{const u=users.find(x=>x.id===b.dataset.add);if(await confirmAction('Bu hesabın sizə məxsus olduğunu təsdiqləyin.'))run(async()=>check(await sb.from('vg_studio_accounts').insert({user_id:u.id,label:([u.name,u.surname].filter(Boolean).join(' ')||u.email||'QA').slice(0,120)})))});
 pane().querySelectorAll('[data-account-toggle]').forEach(b=>b.onclick=()=>run(async()=>check(await sb.from('vg_studio_accounts').update({enabled:b.dataset.next==='true'}).eq('id',b.dataset.accountToggle))));
 pane().querySelectorAll('[data-account-remove]').forEach(b=>b.onclick=async()=>{if(await confirmAction('Yalnız Studio siyahısından çıxarılsın? Hesab və kontent silinmir.',true))run(async()=>check(await sb.from('vg_studio_accounts').delete().eq('id',b.dataset.accountRemove)))});
 wirePages();
}
function testsUI([s,totals,logs]){
 pane().innerHTML='<section class="panel vg-panel"><h3>Test aktivliyi mühərriki</h3><p class="vg-note">Simulyasiya yalnız Studio statistikasıdır. Real baxış, bəyənmə, yaddaş, paylaşım, mesaj və bildirişlərə təsir etmir.</p><form id="vgSettings" class="vg-panel"><label class="vg-row"><input type="checkbox" name="enabled" '+(s.enabled?'checked':'')+'> Avtomatik testləri aktivləşdir</label><div class="vg-grid">'+field('Interval (dəqiqə)','<input name="interval_minutes" type="number" min="30" max="1440" value="'+s.interval_minutes+'" required>')+field('Tarixçə (gün)','<input name="retention_days" type="number" min="3" max="90" value="'+s.retention_days+'" required>')+'</div>'+
 Object.entries(metric).map(([k,label])=>'<div class="vg-grid">'+field(label+' — minimum','<input type="number" name="'+k+'_min" min="0" max="100" required value="'+s[k+'_min']+'">')+field(label+' — maksimum','<input type="number" name="'+k+'_max" min="0" max="100" required value="'+s[k+'_max']+'">')+'</div>').join('')+
 '<div class="vg-grid">'+Object.entries(kinds).map(([k,v])=>'<label class="vg-row"><input type="checkbox" name="modules" value="'+k+'" '+(s.modules.includes(k)?'checked':'')+'> '+v+'</label>').join('')+'</div><button class="btn">Parametrləri saxla</button></form>'+button('Bir dəfə sınaq işə sal','id="vgTestNow"')+'<p>Son icra: '+esc(date(s.last_run_at))+'</p></section><section class="panel vg-panel"><h3>Toplam test göstəriciləri</h3><div class="vg-grid">'+Object.keys(metric).map(k=>'<div class="vg-kpi"><span>'+metric[k]+'</span><strong>'+totals.reduce((n,t)=>n+Number(t[k]||0),0).toLocaleString('az-AZ')+'</strong></div>').join('')+'</div><div class="vg-list">'+logs.map(l=>'<div class="vg-record"><div><strong>'+esc(kinds[l.module])+' · '+esc(date(l.created_at))+'</strong><p>'+Object.keys(metric).map(k=>metric[k]+': '+esc(l.totals[k])).join(' · ')+'</p></div><small>'+l.actor_count+' QA profili</small></div>').join('')+'</div>'+paging(logs)+'</section>';wirePages();
 $('#vgSettings').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),p={enabled:fd.has('enabled'),interval_minutes:Number(fd.get('interval_minutes')),retention_days:Number(fd.get('retention_days')),modules:fd.getAll('modules')};for(const k of Object.keys(metric)){p[k+'_min']=Number(fd.get(k+'_min'));p[k+'_max']=Number(fd.get(k+'_max'));if(p[k+'_min']>p[k+'_max']){status('Minimum maksimumdan böyük ola bilməz.',true);return}}run(async()=>check(await sb.from('vg_studio_settings').update(p).eq('id',1)))};
 $('#vgTestNow').onclick=()=>run(async()=>{const r=check(await sb.rpc('vg_studio_test_run'));if(!r.ran)throw Error('Aktiv test profili və modul seçin.')});
}
function listingsUI(rows){
 pane().innerHTML='<section class="panel vg-panel"><h3>Sahibinin razılığı ilə yerləşdirilən elanlar</h3><p class="vg-note">Mövcud 8 kateqoriya və bütün texniki sahələrdən istifadə edilir. Razılıq qeydi yalnız adminə görünür.</p>'+button('Yeni razılıqlı elan','id="vgNewListing"')+'<div id="vgListingFrame" hidden></div><div class="vg-list">'+(rows.map(l=>'<div class="vg-record"><div><strong>'+esc(l.seller_name)+'</strong><p>Razılıq: '+esc(date(l.consent_at))+'</p><details><summary>Razılıq qeydi</summary><p>'+esc(l.evidence)+'</p><p>'+esc(l.source_url)+'</p></details></div><a class="btn btn-outline btn-sm" href="../elan.html?id='+encodeURIComponent(l.listing_id)+'" target="_blank" rel="noopener">Elana bax</a></div>').join('')||'Elan yoxdur.')+'</div>'+paging(rows)+'</section>';
 $('#vgNewListing').onclick=async()=>{const target=$('#vgListingFrame');if(target.hidden){target.hidden=false;target.innerHTML='<iframe title="Razılıqlı elan forması" src="../elan-ver.html?studio=1"></iframe>';target.querySelector('iframe').addEventListener('load',e=>styleListingFrame(e.target));$('#vgNewListing').textContent='Formanı bağla'}else{if(!await confirmAction('Formadakı saxlanmamış məlumatları bağlayaq?',true))return;target.hidden=true;target.innerHTML='';$('#vgNewListing').textContent='Yeni razılıqlı elan'}};
 wirePages();
}
function styleListingFrame(frame){
 try{
 const doc=frame.contentDocument;if(!doc?.getElementById('listingImages'))return;
 doc.documentElement.dataset.theme=document.documentElement.dataset.theme||'light';
 const style=doc.createElement('style');style.textContent=`
 html[data-theme=dark]{color-scheme:dark}html:not([data-theme=dark]){color-scheme:light}
 select,option{background:var(--surface)!important;color:var(--text)!important}
 .form-shell{max-width:none!important;width:100%!important}.form-shell h2{font-weight:650!important}
 .form-shell :is(label,button){font-weight:550!important}
 .vg-frame-upload{position:relative;display:flex;align-items:center;gap:12px;padding:15px;border:1px dashed var(--line);border-radius:10px;background:var(--surface-2);cursor:pointer}
 .vg-frame-upload input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}
 .vg-frame-upload i{font-size:22px;color:var(--brand)}.vg-frame-upload:focus-within{outline:2px solid var(--brand)}
 .vg-frame-preview{display:block;width:min(100%,360px);max-height:220px;margin:10px 0;border-radius:10px;background:#000}
 `;doc.head.append(style);
 for(const [id,label] of [['listingImages','Şəkilləri seç'],['listingVideo','Video seç']]){
 const input=doc.getElementById(id);if(!input||input.closest('.vg-frame-upload'))continue;
 const wrap=doc.createElement('div');wrap.className='vg-frame-upload';const icon=doc.createElement('i');icon.className='fa-solid '+(id==='listingImages'?'fa-images':'fa-video');const title=doc.createElement('span');title.textContent=label;input.before(wrap);wrap.append(icon,title,input);
 let url=null,video=null;
 input.addEventListener('change',()=>{title.textContent=input.files.length?input.files.length+' fayl seçildi':label;if(id==='listingVideo'){if(url)URL.revokeObjectURL(url);video?.remove();if(input.files[0]){url=URL.createObjectURL(input.files[0]);video=doc.createElement('video');video.className='vg-frame-preview';video.controls=true;video.playsInline=true;video.preload='metadata';video.src=url;wrap.after(video)}}});
 frame.contentWindow.addEventListener('pagehide',()=>{if(url)URL.revokeObjectURL(url)},{once:true});
 }
 }catch{}
}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===$('#vgListingFrame iframe')?.contentWindow&&e.data?.type==='vg-studio-listing-created' ){rendered.delete('listings');resultCache.clear();if(tab==='listings')render({force:true})}});
window.avStudio={load};
})();
