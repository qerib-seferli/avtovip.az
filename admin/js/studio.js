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
const tabs=[['compose','Paylaşım'],['jobs','Yayım planları'],['publishers','Yayım hesabları'],['listings','Razılıqlı elanlar'],['catalog','Kataloq idxalı']];
let initialized=false,busy=false,tab='compose',me=null,version=0,page=0,search='',accountPage=0;
const tabState=new Map(),rendered=new Set(),resultCache=new Map();let composePublishers=[],publishersDirty=false;
const take=rows=>Object.assign((rows||[]).slice(0,50),{hasNext:(rows||[]).length>50});
const safeTerm=v=>String(v||'').replace(/[%_,()"'\\]/g,' ').trim();
const confirmAction=(message,danger=false)=>window.avAdminDialog({title:'VelozaGo Studio',message,danger});
function saveTab(){tabState.set(tab,{page,accountPage,search})}
function moveTab(next){saveTab();tab=next;({page=0,accountPage=0,search=''}=tabState.get(tab)||{})}
function showPanel(){root().querySelectorAll('.vg-tab-pane').forEach(el=>el.hidden=el.dataset.panel!==tab)}

const inputClass='vg-field';
const button=(t,attr='')=>{
 const danger=/data-delete=|data-listing-delete=|vgDiscard/.test(attr),negative=/data-next="false"|data-next='false'/.test(attr),positive=/data-next="true"|data-add=|vgNewListing/.test(attr),blue=/data-edit=|data-listing-edit=|vgRetry/.test(attr);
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
  if(tab==='compose'&&publishersDirty){try{const latest=await activePublishers();if(token!==version)return;if(!composePublishers.length&&latest.length){composeUI(latest);return}composePublishers.splice(0,composePublishers.length,...latest);const form=$('#vgCompose'),selected=form.elements.publisher.value;bindCountry(form,latest,selected);$('.vg-h .vg-chip',form.parentElement).textContent=latest.length+' yayım hesabı';form.elements.publisher.onchange();form.querySelector('button[type=submit]').disabled=!latest.length||!!pending();publishersDirty=false}catch(e){status(e.message,true)}}
  return
 }
 if(!rendered.has(tab))p.innerHTML='<div class="panel vg-panel vg-loading"><i class="fa-solid fa-spinner fa-spin"></i> Yüklənir...</div>';
 p.setAttribute('aria-busy','true');status('');
 const cacheKey=JSON.stringify([tab,page,accountPage,search]);
 try{
 let data=(!force&&resultCache.get(cacheKey));if(!data)data=await ({
 compose:activePublishers,
 jobs:async()=>{
  const [jobs,settings]=await Promise.all([sb.from('vg_studio_jobs').select('id,kind,publisher_id,owner_id,managed,legacy_label,caption,publish_at,published_at,state,error,entity_id,audience,media_ids').order('created_at',{ascending:false}).order('id',{ascending:false}).range(page*50,page*50+50).then(check),sb.from('vg_studio_settings').select('publishing_enabled').eq('id',1).single().then(check)]);
  const people=await peopleById(jobs.map(j=>j.publisher_id));await fillCounts([...people.values()]);
  return [jobs.map(j=>({...j,person:people.get(j.publisher_id)})),settings];
 },
 publishers:async()=>{
  let q=sb.from('users').select(userFields).neq('role','admin').order('created_at',{ascending:false}).order('id',{ascending:false}).range(page*50,page*50+50);
  const term=safeTerm(search);if(term)q=q.or('name.ilike.%'+term+'%,surname.ilike.%'+term+'%,email.ilike.%'+term+'%');
  const users=take(check(await q)),ids=users.map(u=>u.id);
  const [marks,count]=await Promise.all([ids.length?sb.from('vg_studio_publishers').select('*').in('user_id',ids).then(check):[],sb.from('vg_studio_publishers').select('user_id',{count:'exact',head:true}).eq('enabled',true)]);
  if(count.error)throw Error(count.error.message);await fillCounts(users);return {users,marks,count:count.count};
 },
 catalog:async()=>{const r=await fetch('../assets/data/avtovip-unified-catalog.json');if(!r.ok)throw Error('Kataloq yüklənmədi');return r.json()},
 listings:async()=>{const rows=check(await sb.from('vg_studio_consent').select('listing_id,seller_name,consent_at,source_url,evidence,created_at').order('created_at',{ascending:false}).order('listing_id',{ascending:false}).range(page*50,page*50+50));const titles=rows.length?check(await sb.rpc('vg_admin_listing_titles',{p_ids:rows.map(r=>r.listing_id)})):[];const map=new Map((titles||[]).map(t=>[t.id,[t.brand,t.model].filter(Boolean).join(' ')]));return rows.map(r=>({...r,title:map.get(r.listing_id)}))}
 }[tab])();
 if(token!==version){if(p!==pane())p.removeAttribute('aria-busy');return}
 resultCache.set(cacheKey,data);if(resultCache.size>18)resultCache.delete(resultCache.keys().next().value);
 if(tab==='jobs')data=[take(data[0]),data[1]];if(tab==='listings')data=take(data);
 if(tab==='publishers'&&filterOnly&&p.querySelector('#vgAccountResults')){accountResults(data);p.removeAttribute('aria-busy');return}
 ({compose:composeUI,jobs:jobsUI,publishers:publishersUI,listings:listingsUI,catalog:catalogUI}[tab])(data);rendered.add(tab);p.removeAttribute('aria-busy');
 }catch(e){p.removeAttribute('aria-busy');if(token!==version)return;rendered.delete(tab);p.innerHTML='<div class="panel vg-panel">Studio SQL quraşdırmasını və admin icazəsini yoxlayın.</div>';status(e.message,true)}
}
async function run(fn,{refresh=true}={}){
 if(busy)return;busy=true;root().querySelectorAll('button,input,select,textarea').forEach(e=>{if(!e.disabled){e.dataset.vgDisabled='1';e.disabled=true}});
 try{await fn();if(tab==='publishers')publishersDirty=true;resultCache.clear();for(const k of ['jobs','publishers','listings'])if(k!==tab&&!(k==='listings'&&$('#vgListingFrame iframe')))rendered.delete(k);if(refresh)await render({force:true});if($('.vg-status').dataset.error!=='true')status('Əməliyyat tamamlandı.');}
 catch(e){status(e.message,true)}
 finally{busy=false;root().querySelectorAll('[data-vg-disabled]').forEach(e=>{delete e.dataset.vgDisabled;e.disabled=false})}
}
function field(label,html){return '<label class="'+inputClass+'">'+esc(label)+html+'</label>'}
function paging(rows,secondary=false){return '<div class="vg-pagination"><span>Səhifə '+((secondary?accountPage:page)+1)+' · '+rows.length+' qeyd</span><div>'+button('Əvvəlki','data-page="'+(secondary?'a-':'-')+'" '+((secondary?accountPage:page)===0?'disabled':''))+button('Növbəti','data-page="'+(secondary?'a+':'+')+'" '+(!rows.hasNext?'disabled':''))+'</div></div>'}
function wirePages(){pane().querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{if(busy)return;let k=b.dataset.page;if(k[0]==='a')accountPage=Math.max(0,accountPage+(k==='a+'?1:-1));else page=Math.max(0,page+(k==='+'?1:-1));render({filterOnly:tab==='publishers'})})}
const userFields='id,name,surname,email,city,country_code,status,role,avatar_url,is_verified,membership_tier,membership_expires_at,vg_verified_until,vg_dealer_verified,vg_seller_verified';
const fullName=u=>[u?.name,u?.surname].filter(Boolean).join(' ')||u?.email||'Hesab';
const avatarUrl=u=>{try{const v=new URL(u?.avatar_url||'../assets/img/brand/icon-192.png',location.href);return ['https:','http:'].includes(v.protocol)?v.href:'../assets/img/brand/icon-192.png'}catch{return '../assets/img/brand/icon-192.png'}};
const countryLabel=code=>{code=String(code||'').trim().toUpperCase();if(code==='AM'||!/^[A-Z]{2}$/.test(code))return 'Ölkə göstərilməyib';try{return String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt()))+' '+new Intl.DisplayNames([document.documentElement.lang||'az'],{type:'region'}).of(code)}catch{return code}};
const countsText=u=>['listings','feed','reels','stories'].map((k,i)=>['Elan','Lent','Reels','Hekayə'][i]+': '+(u?.counts?.[k]??'—')).join(' · ');
const countsCard=u=>'<div class="vg-account-stats">'+['listings','feed','reels','stories'].map((k,i)=>'<span><i class="fa-solid '+['fa-car','fa-images','fa-film','fa-circle-play'][i]+'"></i> '+['Elan','Lent','Reels','Hekayə'][i]+' <b>'+esc(u?.counts?.[k]??'—')+'</b></span>').join('')+'</div>';
async function fillCounts(users){for(let i=0;i<users.length;i+=100){const batch=users.slice(i,i+100);if(!batch.length)continue;const r=await sb.rpc('vg_studio_account_counts',{p_ids:batch.map(u=>u.id)});if(r.error){console.warn('[Studio counts]',r.error.message);continue}const by=new Map((r.data||[]).map(v=>[v.user_id,v]));batch.forEach(u=>u.counts=by.get(u.id))}}
function personCard(u,extra=''){return '<div class="vg-person"><img loading="lazy" src="'+esc(avatarUrl(u))+'" alt=""><div><strong>'+esc(fullName(u))+(window.avAdminBadges?.(u)||'')+'</strong><p class="muted">'+esc([u?.email,countryLabel(u?.country_code),u?.city].filter(Boolean).join(' · '))+'</p>'+extra+'</div>'+countsCard(u)+'</div>'}
async function peopleById(ids){
 const map=new Map(),unique=[...new Set(ids.filter(Boolean))];
 for(let i=0;i<unique.length;i+=50)for(const u of check(await sb.from('users').select(userFields).in('id',unique.slice(i,i+50))))map.set(u.id,u);
 return map;
}
async function activePublishers(){
 const marks=[];for(let offset=0;;offset+=100){const batch=check(await sb.from('vg_studio_publishers').select('user_id,last_used_at').eq('enabled',true).not('approved_at','is',null).order('user_id').range(offset,offset+99));marks.push(...batch);if(batch.length<100)break;}
 const people=await peopleById(marks.map(m=>m.user_id));
 const users=marks.map(m=>people.get(m.user_id)).filter(u=>u?.status==='active'&&u.role!=='admin').sort((a,b)=>fullName(a).localeCompare(fullName(b),'az'));await fillCounts(users);return users;
}
const countryOf=u=>String(u?.country_code||'').toUpperCase();
const publisherCountries=users=>[...new Set(users.map(countryOf).filter(c=>/^[A-Z]{2}$/.test(c)&&c!=='AM'))].sort((a,b)=>countryLabel(a).localeCompare(countryLabel(b),'az'));
const countryOptions=(users,selected='')=>'<option value="">Ölkə seçin</option>'+publisherCountries(users).map(c=>'<option value="'+esc(c)+'" '+(selected===c?'selected':'')+'>'+esc(countryLabel(c))+'</option>').join('');
const publisherOptions=(users,selected='',country='')=>{const matching=users.filter(u=>countryOf(u)===country);if(!country||!matching.length)return '<option value="">Əvvəlcə ölkə seçin</option>';const auto='country:'+country;return '<option value="'+auto+'">Avtomatik seç (ölkə üzrə)</option>'+matching.map(u=>'<option value="'+esc(u.id)+'" '+(selected===u.id?'selected':'')+'>'+esc(fullName(u)+' · '+countsText(u)+' · '+(u.email||''))+'</option>').join('')};
function bindCountry(form,users,selected=''){const c=form.elements.publisher_country,p=form.elements.publisher;if(!c)return;const prior=countryOf(users.find(u=>u.id===selected))|| (String(selected).startsWith('country:')?selected.slice(8):c.value);c.innerHTML=countryOptions(users,prior);p.innerHTML=publisherOptions(users,selected,c.value);c.onchange=()=>{p.innerHTML=publisherOptions(users,'',c.value);p.onchange?.()};p.required=true;c.required=true;p.onchange?.()}

const attribution='VelozaGo';
const rawCaption=j=>j.managed?(j.caption||'').replace(/^(?:VelozaGo tərəfindən idarə olunur|VelozaGo Studio|VelozaGo)(?: · |$)/,''):j.caption;
const captionLimit=kind=>(kind==='story'?50:6000)-attribution.length-3;
function composeUI(publishers){
 const pendingRequest=pending();releasePreviews();composePublishers=publishers;publishersDirty=false;
 pane().innerHTML='<section class="panel vg-panel"><div class="vg-h"><h3>Paylaşım yarat</h3><span class="vg-chip on">'+publishers.length+' yayım hesabı</span></div><p class="vg-note">Seçilən icazəli hesabın adı və avatarı müəllif kimi görünəcək. Kontentdə VelozaGo tərəfindən idarə olunduğu qeyd edilir. Lent və Reels bütün dünyada, hekayə seçilən ərazidə yayımlanır.</p>'+
 (!publishers.length?'<p class="vg-note">Əvvəlcə Yayım hesabları bölməsində icazəli hesabı aktiv edin.</p>':'')+
 (pendingRequest?'<p class="vg-note">Təsdiqi gözləyən yükləmə: '+esc(pendingRequest.p_id)+'</p>'+button('Sorğunu yenidən təsdiqlə','id="vgRetry"')+button('Yükləməni ləğv et','id="vgDiscard"'):'')+
 '<form id="vgCompose" class="vg-panel">'+
 '<div class="vg-grid">'+field('Növ','<select name="kind"><option value="feed">Lent</option><option value="reel">Reels</option><option value="story">Hekayə</option></select>')+
 field('Yayım ölkəsi','<select name="publisher_country" required>'+countryOptions(publishers)+'</select>')+field('Yayım hesabı','<select name="publisher" required></select>')+'</div><div id="vgPublisherPreview" class="vg-publisher-preview"></div>'+
 '<div class="vg-field"><label for="vgMedia">Media (Lent 1–5, Reels 1 video, Hekayə 1 media)</label><div class="vg-upload"><input id="vgMedia" name="media" type="file" accept="image/*,video/*" multiple required aria-label="Media seç"><span class="vg-upload-icon"><i class="fa-solid fa-cloud-arrow-up"></i></span><span><strong>Media seçin</strong><small>Şəkil və ya video · maksimum 50 MB / fayl</small></span></div><div id="vgPreviews" class="vg-previews" aria-live="polite"></div></div>'+
 field('Açıqlama / hashtag','<textarea name="caption" maxlength="'+captionLimit('feed')+'"></textarea>')+
 '<div class="vg-grid">'+field('Yayım ərazisi','<select name="audience" disabled><option value="global" selected>Bütün dünya</option><option value="country">Ölkədaxili</option></select>')+
 field('Yayım vaxtı','<select name="timing"><option value="now">İndi</option><option value="scheduled">Planlaşdır (Bakı vaxtı)</option></select>')+
 '<label class="vg-field" id="vgTime" hidden>Tarix və saat (UTC+4)<input name="time" type="datetime-local"></label></div>'+
 '<label class="vg-row"><input type="checkbox" name="rights" required> Kontentin yayımlanması üçün hüququm və ya razılığım var.</label><button type="submit" class="btn" '+(!publishers.length||pendingRequest?'disabled':'')+'>Yüklə və paylaş / planlaşdır</button></form></section>';
 const form=$('#vgCompose');
 form.elements.publisher.onchange=()=>{const u=publishers.find(v=>v.id===form.elements.publisher.value);$('#vgPublisherPreview').innerHTML=u?personCard(u):'<span class="muted"><i class="fa-solid fa-shuffle"></i> Sistem aktiv yayım hesablarını növbəli seçəcək.</span>'};bindCountry(form,publishers);
 form.elements.kind.onchange=()=>{const story=form.elements.kind.value==='story';form.elements.audience.disabled=!story;if(!story)form.elements.audience.value='global';else form.elements.audience.value='global';form.elements.media.multiple=form.elements.kind.value==='feed';form.elements.caption.maxLength=captionLimit(form.elements.kind.value);form.elements.media.accept=form.elements.kind.value==='reel'?'video/*':'image/*,video/*';if(form.elements.media.files.length){form.elements.media.value='';drawPreviews(form.elements.media)}};
 form.elements.media.addEventListener('change',()=>drawPreviews(form.elements.media));
 form.elements.timing.onchange=()=>{$('#vgTime').hidden=form.elements.timing.value==='now';form.elements.time.required=!$('#vgTime').hidden};
 if(pendingRequest){$('#vgRetry').onclick=async()=>{const req={...pendingRequest};if('p_channel' in req||req.p_publisher==='auto'){if(!await confirmAction('Əvvəlki yükləmə seçilən yayım hesabı ilə təsdiqlənsin?'))return;if(!form.elements.publisher.value){status('Əvvəlcə ölkə və hesab seçin.',true);return}delete req.p_channel;req.p_publisher=form.elements.publisher.value;setPending(req)}run(async()=>{check(await sb.rpc('vg_studio_enqueue',req));setPending(null);rendered.delete('compose');moveTab('jobs')})};$('#vgDiscard').onclick=async()=>{if(await confirmAction('Yalnız təsdiqlənməmiş yükləmə ləğv edilsin?',true))run(async()=>{check(await sb.rpc('vg_studio_discard',{p_id:pendingRequest.p_id,p_kind:pendingRequest.p_kind,p_media:pendingRequest.p_media}));setPending(null)})}}
 form.onsubmit=e=>{e.preventDefault();const fd=new FormData(form);const files=[...form.elements.media.files];const kind=fd.get('kind');const when=fd.get('timing')==='now'?new Date():new Date(fd.get('time')+'+04:00');if(!Number.isFinite(+when)||+when>Date.now()+30*86400000||fd.get('timing')==='scheduled'&&+when<=Date.now()){status('Gələcək tarix seçin (maksimum 30 gün).',true);return}
 if(!files.length||files.length>(kind==='feed'?5:1)||kind==='reel'&&(!db.isVideoFile(files[0]))){status('Media sayı və formatı yanlışdır.',true);return}
 const caption=String(fd.get('caption')||'').trim();if(caption.length>captionLimit(kind)){status('Açıqlama çox uzundur (maksimum '+captionLimit(kind)+' simvol).',true);return}
 run(async()=>{
  const bucket=kind==='story'?'story-media':'social-media',prefix=kind==='story'?'stories':kind==='reel'?'reels':'posts';
  const paths=[],ids=[];let preview=null,submitted=false;
  const finish=db.beginMediaOperation();
  try{
   for(const original of files){
    if(original.size>50*1024*1024)throw Error('Media maksimum 50 MB.');
    status('Media hazırlanır: '+original.name);
    const file=original.type.startsWith('image/')?await db.prepareImage(original,{maxWidth:1440,maxHeight:1920,quality:.9,maxBytes:3500000}):db.isVideoFile(original)?await db.transcodeVideo(original,{maxWidth:720,maxHeight:1280,forceCompatible:kind==='reel',progressTitle:'Video hazırlanır...'}):null;
    if(!file)throw Error('Uyğun media seçin.');
    if(kind==='story')preview=await tinyPreview(file).catch(()=>null);
    status('R2-yə yüklənir: '+original.name);
    const up=await db.upload(bucket,me.id,file,prefix);paths.push(up.path);
    const id=String(up.url).match(/^https:\/\/avtovip-media-api\.seferovqerib09\.workers\.dev\/v1\/media\/([0-9a-f-]{36})$/i)?.[1];
    if(!id)throw Error('R2 media ID təsdiqlənmədi.');ids.push(id);
   }
   const req={p_id:crypto.randomUUID(),p_kind:kind,p_caption:caption,p_publisher:fd.get('publisher'),p_audience:kind==='story'?fd.get('audience'):'country',p_publish_at:when.toISOString(),p_media:ids,p_preview:preview};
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
 const stateText={pending:'Planlaşdırılıb',published:'Yayımlanıb',failed:'Xəta',cancelled:'Ləğv edilib'};
 pane().innerHTML='<section class="panel vg-panel"><div class="vg-h"><h3>Planlaşdırılmış və yayımlanmış kontentlər</h3>'+button(config.publishing_enabled?'Planlayıcını dayandır':'Planlayıcını aktiv et','id="vgPublishToggle" data-next="'+!config.publishing_enabled+'"')+'</div><p class="vg-note">Planlaşdırıcı '+(config.publishing_enabled?'aktivdir.':'passivdir. Aktivləşdirilənədək planlar növbədə gözləyəcək.')+'</p><div id="vgJobEditor" hidden></div><div class="vg-list">'+(rows.map(j=>'<article class="vg-record"><div><div class="vg-h"><strong>'+esc(kinds[j.kind])+'</strong><span class="vg-chip '+(j.state==='published'?'on':'off')+'">'+esc(stateText[j.state]||j.state)+'</span></div>'+(j.person?personCard(j.person):'<p class="muted">Yayım hesabı seçilməyib</p>')+'<p class="vg-caption">'+esc(j.managed?'VelozaGo'+(rawCaption(j)?' · '+rawCaption(j):''):j.caption)+'</p><small>'+esc(date(j.publish_at))+' · '+(j.kind!=='story'||j.audience==='global'?'Bütün dünya':'Ölkədaxili')+'</small>'+(j.error?'<p class="vg-note">'+esc(j.error)+'</p>':'')+'</div><div class="vg-record-actions">'+(j.state==='published'?'<a class="btn btn-outline btn-sm" href="'+(j.kind==='story'?'../index.html':'../'+(j.kind==='reel'?'reels':'lent')+'.html#post='+encodeURIComponent(j.entity_id))+'" target="_blank" rel="noopener">Sayta bax</a>':'')+(['pending','failed','published'].includes(j.state)?button('Redaktə et','data-edit="'+esc(j.id)+'"'):'')+button('Sil','data-delete="'+esc(j.id)+'"')+'</div></article>').join('')||'<p>Plan yoxdur.</p>')+'</div>'+paging(rows)+'</section>';
 $('#vgPublishToggle').onclick=()=>run(async()=>check(await sb.from('vg_studio_settings').update({publishing_enabled:!config.publishing_enabled}).eq('id',1)));
 pane().querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editJob(rows.find(j=>j.id===b.dataset.edit)));
 pane().querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{const j=rows.find(x=>x.id===b.dataset.delete);if(await confirmAction(j.state==='published'?'Bu Studio paylaşımı həmişəlik silinsin? Media mövcud R2 təmizləmə qaydası ilə işlənəcək.':'Bu yayım planı və onun rezerv mediası silinsin?',true))run(async()=>{check(await sb.rpc('vg_studio_job_delete',{p_id:j.id}));const urls=(j.media_ids||[]).map(id=>'https://avtovip-media-api.seferovqerib09.workers.dev/v1/media/'+id);await cleanupDeleted(j.kind==='story'?'story-media':'social-media',urls,j.kind==='story'?'story':'post',j.entity_id)})});
 wirePages();
}
async function cleanupDeleted(bucket,urls,kind,entity){
 try{await db.removeUrls(bucket,urls,kind,entity)}
 catch(e){window.avAdminToast?.('Paylaşım silindi. R2 təmizliyi növbədədir və ya media hələ istifadə olunur: '+e.message,'error')}
}
async function editJob(j){
 const host=$('#vgJobEditor');if(!host||busy)return;
 const published=j.state==='published';
 let publishers=[];try{if(!published)publishers=await activePublishers()}catch(e){status(e.message,true);return}
 if(tab!=='jobs'||!host.isConnected)return;
 const dt=new Date(Math.max(Date.parse(j.publish_at)||0,Date.now()+5*60000)+4*3600000).toISOString().slice(0,16);
 const max=published&&!j.managed?(j.kind==='story'?50:6000):captionLimit(j.kind);
 host.hidden=false;host.innerHTML='<form class="vg-panel vg-editor"><div class="vg-h"><h3>'+esc(kinds[j.kind])+' redaktəsi</h3>'+button('Bağla','id="vgCloseEditor"')+'</div>'+
 (!published?field('Yayım ölkəsi','<select name="publisher_country" required>'+countryOptions(publishers,countryOf(publishers.find(u=>u.id===j.publisher_id)))+'</select>')+field('Yayım hesabı','<select name="publisher" required>'+publisherOptions(publishers,j.publisher_id,countryOf(publishers.find(u=>u.id===j.publisher_id)))+'</select>')+field('Yeni yayım vaxtı (Bakı)','<input name="time" type="datetime-local" required value="'+dt+'">'):personCard(j.person))+
 field('Açıqlama','<textarea name="caption" maxlength="'+max+'">'+esc(rawCaption(j))+'</textarea>')+
 (j.kind==='story'?field('Yayım ərazisi','<select name="audience"><option value="country" '+(j.audience==='country'?'selected':'')+'>Ölkədaxili</option><option value="global" '+(j.audience==='global'?'selected':'')+'>Bütün dünya</option></select>'):'')+
 '<button class="btn" '+(!published&&!publishers.length?'disabled':'')+'>Yadda saxla</button></form>';
 if(!published)bindCountry(host.querySelector('form'),publishers,j.publisher_id);
 $('#vgCloseEditor').onclick=()=>{host.hidden=true;host.replaceChildren()};host.scrollIntoView({block:'nearest'});
 host.querySelector('form').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target);const time=published?null:new Date(fd.get('time')+'+04:00');if(time&&(!Number.isFinite(+time)||+time<=Date.now())){status('Gələcək tarix seçin.',true);return}run(async()=>check(await sb.rpc('vg_studio_job_edit',{p_id:j.id,p_caption:fd.get('caption'),p_publisher:published?null:fd.get('publisher'),p_audience:j.kind==='story'?fd.get('audience'):'country',p_publish_at:time?time.toISOString():null})))};
}
function publishersUI(data){
 pane().innerHTML='<section class="panel vg-panel"><div class="vg-h"><h3>Yayım hesabları</h3><strong class="vg-chip on" id="vgActiveCount"></strong></div><p class="vg-note">Yalnız idarə etməyə icazəniz olan hesabları seçin. Hesab sahibi bir dəfə yayım icazəsini təsdiqlədikdən sonra onu burada aktiv edə bilərsiniz. Admin rolu verilmir.</p><form id="vgSearch" class="vg-row"><input name="q" type="search" placeholder="Ad, soyad, email" value="'+esc(search)+'"><button class="btn btn-outline"><i class="fa-solid fa-magnifying-glass"></i> Axtar</button></form><div id="vgAccountResults"></div></section>';
 let timer;const form=$('#vgSearch'),input=form.elements.q;
 function query(){if(busy||tab!=='publishers')return;search=input.value;page=0;render({filterOnly:true})}
 form.onsubmit=e=>{e.preventDefault();clearTimeout(timer);query()};input.oninput=()=>{clearTimeout(timer);timer=setTimeout(query,320)};
 accountResults(data);
}
function accountResults({users,marks,count}){
 const mark=new Map(marks.map(a=>[a.user_id,a]));
 $('#vgActiveCount').textContent=count+' yayım üçün seçilib';
 $('#vgAccountResults').innerHTML='<div class="vg-list">'+(users.map(u=>{const a=mark.get(u.id);const approved=!!a?.approved_at;const enabled=!!a?.enabled;return '<div class="vg-record"><div>'+personCard(u,'<span class="vg-chip '+(u.status==='active'?'on':'off')+'">'+(u.status==='active'?'Aktiv hesab':'Bloklanıb')+'</span> <span class="vg-chip '+(enabled?'on':'off')+'">'+(enabled?'Yayım aktiv':approved?'Yayım icazəli':'İcazə gözlənilir')+'</span>'+(a?.last_used_at?'<p class="muted">Son seçim: '+esc(date(a.last_used_at))+'</p>':''))+'</div><div class="vg-record-actions">'+(approved?(enabled||u.status==='active'?button(enabled?'Passiv et':'Yayım üçün aktiv et','data-publisher="'+esc(u.id)+'" data-next="'+!enabled+'"'):''):button('İcazə linkini kopyala','data-consent="'+esc(u.id)+'"')+(u.status==='active'?button('DM ilə göndər','data-consent-dm="'+esc(u.id)+'"'):''))+'</div></div>'}).join('')||'<p class="vg-empty">Nəticə yoxdur.</p>')+'</div>'+paging(users);
 pane().querySelectorAll('[data-consent]').forEach(b=>b.onclick=async()=>{const url=new URL('../yayim-icaze.html',location.href);url.searchParams.set('id',b.dataset.consent);try{await navigator.clipboard.writeText(url.href);status('İcazə linki kopyalandı. Həmin hesabla daxil olub linki açın və təsdiqləyin.')}catch{await window.avAdminDialog({title:'Yayım icazəsi',message:'Həmin hesabla açılacaq link:',input:true,value:url.href})}});
 pane().querySelectorAll('[data-consent-dm]').forEach(b=>b.onclick=async()=>{
  const u=users.find(x=>x.id===b.dataset.consentDm);if(!u||busy)return;
  if(!await confirmAction(fullName(u)+' hesabına yayım icazəsi DM ilə göndərilsin?'))return;
  const url=new URL('../yayim-icaze.html',location.href);url.searchParams.set('id',u.id);
  run(async()=>{const allowed=check(await sb.rpc('av_can_message',{peer:u.id}));if(!allowed)throw Error('Bu hesab şəxsi mesaj qəbul etmir.');
   check(await sb.from('messages').insert({sender_id:me.id,receiver_id:u.id,body:'Salam! VelozaGo Studio üçün yayım icazəsi vermək istəyirsinizsə linki açıb təsdiqləyin: '+url.href,listing_id:null}));},{refresh:false});
 });
 pane().querySelectorAll('[data-publisher]').forEach(b=>b.onclick=async()=>{const enabled=b.dataset.next==='true';if(!await confirmAction(enabled?'Bu icazəli hesab Studio-dan paylaşım üçün aktiv edilsin?':'Bu hesab növbəli yayımdan çıxarılsın? Mövcud kontent saxlanılır.'))return;run(async()=>check(await sb.rpc('vg_studio_publisher_set',{p_user_id:b.dataset.publisher,p_enabled:enabled})))});
 wirePages();
}
function catalogUI(catalog){
 const categories={car:'Avtomobil',motorcycle:'Motosiklet',watercraft:'Su nəqliyyatı',aircraft:'Hava nəqliyyatı',agriculture:'Kənd təsərrüfatı',construction:'İnşaat texnikası',commercial:'Kommersiya',caravan:'Karavan və digər'};
 const locales={AZ:['az','AZN'],RU:['ru','RUB'],TR:['tr','TRY'],US:['en','USD'],DE:['de','EUR'],SE:['sv','SEK'],AE:['ar','AED'],UA:['uk','UAH']};
 const panel=pane();let ready=[];let batch=[];let revision=0;
 const opts=(o)=>Object.entries(o).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');
 panel.innerHTML='<section class="panel vg-panel"><h3>Kataloq idxalı <small class="muted">v04</small></h3><p class="vg-note">Real, razılıqlı elanları mövcud Studio mexanizmi ilə toplu yerləşdirin. Media admin hesabı ilə yüklənir; satıcı məlumatları razılıq qeydində saxlanılır.</p>'+'<div class="vg-grid">'+field('Ölkə','<select id="vgImportCountry">'+opts(Object.fromEntries(Object.keys(locales).map(c=>[c,countryLabel(c)])))+'</select>')+field('Dil / valyuta','<output id="vgImportLocale"></output>')+field('Kateqoriya','<select id="vgImportCategory"><option value="">Hamısı</option>'+opts(categories)+'</select>')+field('Marka','<select id="vgImportBrand"><option value="">Hamısı</option></select>')+field('Model','<select id="vgImportModel"><option value="">Hamısı</option></select>')+field('Maksimum elan sayı','<input id="vgImportCount" type="number" min="1" max="50" value="50">')+field('Yayım hesabı','<select id="vgImportOwner"><option value="admin">Rəsmi admin hesabı (razılıqlı elan)</option></select>')+'</div><p id="vgImportCapacity" class="vg-note"></p>'+field('JSON paketi (1–50 elan)','<input id="vgCatalogFile" type="file" accept=".json,application/json">')+field('İcazəli şəkillər (JSON-da fayl adları)','<input id="vgCatalogImages" type="file" accept="image/jpeg,image/png,image/webp" multiple>')+button('JSON nümunəsi','id="vgCatalogSample"')+' '+button('Yoxla','id="vgCatalogCheck"')+' '+button('Razılıqlı elanlar / tarixçə','id="vgCatalogConsent"')+'<div id="vgCatalogResult" aria-live="polite"></div><label><input type="checkbox" id="vgCatalogConfirm"> Hər elanın aktivliyini, satıcının razılığını və şəkil hüquqlarını yoxladım.</label>'+button('Təsdiqlənmiş elanları idxal et','id="vgCatalogPublish" disabled')+'<div id="vgCatalogLog" aria-live="polite"></div></section>';
 const sample={id:crypto.randomUUID(),vehicle_category:'car',brand:'',model:'',country_code:'AZ',language:'az',currency:'AZN',city:'',year:2020,price:null,condition:'used',mileage:0,phone:'',description:'',seller_name:'',source_url:'',consent_reference:'',consent_at:'',images:['01.webp','02.webp','03.webp'],vehicle_specs:{}};
 $('#vgCatalogSample').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify([sample],null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='catalog-template.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 $('#vgCatalogConsent').onclick=()=>{moveTab('listings');render({force:true})};
 const invalidate=()=>{revision++;ready=[];$('#vgCatalogPublish').disabled=true;$('#vgCatalogConfirm').checked=false;$('#vgCatalogResult').textContent='Yenidən yoxlayın.'};
 const updateModels=()=>{const cat=$('#vgImportCategory').value,brand=$('#vgImportBrand').value;$('#vgImportModel').innerHTML='<option value="">Hamısı</option>'+opts(Object.fromEntries((catalog[cat]?.[brand]||[]).map(m=>[m,m])));invalidate()};
 const updateFilters=()=>{const c=$('#vgImportCountry').value;$('#vgImportLocale').textContent=locales[c].join(' / ');const cat=$('#vgImportCategory').value;$('#vgImportBrand').innerHTML='<option value="">Hamısı</option>'+opts(Object.fromEntries(Object.keys(catalog[cat]||{}).sort().map(b=>[b,b])));updateModels()};
 $('#vgImportCountry').onchange=updateFilters;$('#vgImportCategory').onchange=updateFilters;$('#vgImportBrand').onchange=updateModels;$('#vgImportModel').onchange=invalidate;$('#vgImportCount').oninput=invalidate;updateFilters();
 $('#vgImportCapacity').textContent='Yayım: rəsmi admin hesabı. Digər hesablar üçün server tərəfli sahiblik və limit yoxlaması tələb olunur.';
 for(const [id,label] of [['vgCatalogFile','JSON seç'],['vgCatalogImages','Şəkilləri seç']]){const input=$('#'+id);const wrap=document.createElement('span');wrap.style.cssText='position:relative;display:block;padding:14px;border:1px dashed var(--line,#555);border-radius:10px;cursor:pointer';const title=document.createElement('span');title.textContent=label;input.before(wrap);wrap.append(title,input);input.style.cssText='position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer';input.setAttribute('aria-label',label);input.onchange=()=>{title.textContent=input.files.length?input.files.length+' fayl seçildi':label;invalidate()};}

 $('#vgCatalogCheck').onclick=async()=>{invalidate();const rev=revision;try{
 const f=$('#vgCatalogFile').files[0];if(!f||f.size>2*1024*1024)throw Error('2 MB-dan kiçik JSON seçin.');const rows=JSON.parse(await f.text());if(!Array.isArray(rows)||!rows.length||rows.length>50)throw Error('1–50 elan tələb olunur.');
 const max=Number($('#vgImportCount').value);if(!Number.isInteger(max)||max<1||max>50||rows.length>max)throw Error('Paket seçilən elan sayına uyğun deyil.');
 const files=new Map();for(const file of $('#vgCatalogImages').files){if(files.has(file.name))throw Error('Təkrar şəkil adı: '+file.name);files.set(file.name,file)}
 const ids=new Set(),sources=new Set(),output=[];batch=[];
 for(const [i,r] of rows.entries()){
 const errors=[];if(!r||typeof r!=='object')throw Error('Yanlış qeyd: '+(i+1));
 const models=catalog[r.vehicle_category]?.[r.brand];if(!Object.hasOwn(categories,r.vehicle_category)||!Array.isArray(models)||!models.includes(r.model))errors.push('Marka/model');
 if(r.country_code!==$('#vgImportCountry').value||($('#vgImportCategory').value&&r.vehicle_category!==$('#vgImportCategory').value)||($('#vgImportBrand').value&&r.brand!==$('#vgImportBrand').value)||($('#vgImportModel').value&&r.model!==$('#vgImportModel').value))errors.push('Seçilmiş filtrə uyğun deyil');
 const locale=locales[r.country_code];if(!locale||locale[0]!==r.language||locale[1]!==r.currency)errors.push('Ölkə/dil/valyuta');
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.id||'')||ids.has(r.id))errors.push('Unikal UUID');ids.add(r.id);
 if(!Number.isFinite(r.price)||r.price<=0||!Number.isInteger(r.year)||r.year<1885||r.year>2100||!Number.isInteger(r.mileage)||r.mileage<0||!['new','used'].includes(r.condition))errors.push('Qiymət/il/yürüş/vəziyyət');
 for(const k of ['city','phone','description','seller_name','consent_reference'])if(typeof r[k]!=='string'||!r[k].trim())errors.push(k);
 if((r.seller_name||'').length<2||(r.consent_reference||'').length<5)errors.push('Razılıq');
 if(!Number.isFinite(Date.parse(r.consent_at))||Date.parse(r.consent_at)>Date.now())errors.push('Razılıq tarixi');
 try{const u=new URL(r.source_url);if(u.protocol!=='https:'||sources.has(u.href))throw Error();sources.add(u.href)}catch{errors.push('Mənbə linki/təkrar')}
 if(!Array.isArray(r.images)||r.images.length<3||r.images.length>15||new Set(r.images).size!==r.images.length||r.images.some(n=>!files.has(n)||files.get(n).size>10*1024*1024||!files.get(n).size))errors.push('3–15 yerli şəkil');
 if(!errors.length)batch.push({r,files:r.images.map(n=>files.get(n))});output.push('<p>'+esc((i+1)+'. '+r.brand+' '+r.model+' · '+r.city+' · '+r.price+' '+r.currency+' — '+(errors.join(', ')||'Format uyğundur'))+'</p>');
 }
 if(rev!==revision)return;$('#vgCatalogResult').innerHTML=output.join('');if(batch.length!==rows.length)return;
 const existing=check(await sb.from('vg_studio_consent').select('listing_id,source_url').in('listing_id',batch.map(x=>x.r.id)));const existingSources=check(await sb.from('vg_studio_consent').select('listing_id,source_url').in('source_url',batch.map(x=>x.r.source_url)));
 const seen=new Set([...existing,...existingSources].map(x=>x.listing_id));if(seen.size)throw Error('Bu paketdə artıq idxal edilmiş elan və ya mənbə var.');if(rev!==revision)return;ready=batch.slice();$('#vgCatalogPublish').disabled=!$('#vgCatalogConfirm').checked;
 }catch(e){$('#vgCatalogResult').textContent=e.message}};
 $('#vgCatalogConfirm').onchange=()=>{$('#vgCatalogPublish').disabled=!ready.length||!$('#vgCatalogConfirm').checked};
 $('#vgCatalogPublish').onclick=async()=>{if(!ready.length||!$('#vgCatalogConfirm').checked){status('Razılığı təsdiqləyin.',true);return}const rev=revision;if(!await confirmAction(ready.length+' real elanı idxal edək?')||rev!==revision)return;
 const work=ready.slice();ready=[];await run(async()=>{const log=$('#vgCatalogLog');log.textContent='';for(const {r,files} of work){const line=document.createElement('p');log.append(line);line.textContent=r.brand+' '+r.model+' — yüklənir';const paths=[],urls=[];let attempted=false;try{
 for(const original of files){const file=await db.prepareImage(original,{maxWidth:1800,maxHeight:1800,quality:.90,maxBytes:4000000});const up=await db.upload('elan-images',me.id,file,'listings');paths.push(up.path);urls.push(up.url)}
 const payload={user_id:me.id,status:'approved',brand:r.brand,model:r.model,year:r.year,price:r.price,currency:r.currency,country_code:r.country_code,city:r.city,state_name:r.state_name||null,district:r.district||null,description:r.description,phone:r.phone,whatsapp_phone:r.whatsapp_phone||'',is_new:r.condition==='new',mileage:r.mileage,vehicle_category:r.vehicle_category,vehicle_specs:r.vehicle_specs||{},image_urls:urls,video_url:'',generation:r.generation||'',trim:r.trim||'',market_origin:r.market_origin||'',vin:r.vehicle_category==='car'?(r.vin||''):'',body_type:r.body_type||'',color:r.color||'',fuel:r.fuel||'',transmission:r.transmission||'',drivetrain:r.drivetrain||'',equipment:Array.isArray(r.equipment)?r.equipment:[]};
 attempted=true;const result=await sb.rpc('vg_studio_create_listing',{p_payload:payload,p_seller:r.seller_name,p_source:r.source_url,p_evidence:r.consent_reference,p_consent_at:new Date(r.consent_at).toISOString(),p_id:r.id});if(result.error){const existing=await sb.from('vg_studio_consent').select('listing_id').eq('listing_id',r.id).maybeSingle();if(!existing.data)throw Error(result.error.message+' — nəticəni tarixçədə yoxlayın: '+r.id)}line.textContent=r.brand+' '+r.model+' — yerləşdirildi';
 }catch(e){if(!attempted&&paths.length)await db.removePaths('elan-images',paths).catch(()=>{});line.textContent=r.brand+' '+r.model+' — '+e.message;throw Error('İdxal dayandı. Tamamlanan elanları tarixçədə yoxlayın. '+e.message)}}},{refresh:false});$('#vgCatalogPublish').disabled=true;$('#vgCatalogConfirm').checked=false;
 };
}
function listingsUI(rows){
 pane().innerHTML='<section class="panel vg-panel"><div class="vg-h"><h3>Sahibinin razılığı ilə yerləşdirilən elanlar</h3>'+button('Yeni razılıqlı elan','id="vgNewListing"')+'</div><p class="vg-note">Mövcud 8 kateqoriya və bütün texniki sahələrdən istifadə edilir. Razılıq qeydi yalnız adminə görünür.</p><div id="vgListingFrame" hidden></div><div class="vg-list">'+(rows.map(l=>'<div class="vg-record"><div><strong>'+esc(l.title||'Elan')+'</strong><p>'+esc(l.seller_name)+'</p><p>Razılıq: '+esc(date(l.consent_at))+'</p><details><summary>Razılıq qeydi</summary><p>'+esc(l.evidence)+'</p><p>'+esc(l.source_url)+'</p></details></div><div class="vg-record-actions"><a class="btn btn-outline btn-sm" href="../elan.html?id='+encodeURIComponent(l.listing_id)+'" target="_blank" rel="noopener">Elana bax</a>'+button('Redaktə et','data-listing-edit="'+esc(l.listing_id)+'"')+button('Sil','data-listing-delete="'+esc(l.listing_id)+'"')+'</div></div>').join('')||'Elan yoxdur.')+'</div>'+paging(rows)+'</section>';
 async function open(id){
  const target=$('#vgListingFrame');if(!target.hidden&&!await confirmAction('Formadakı saxlanmamış məlumatları bağlayaq?',true))return;
  if(!target.hidden&&!id&&target.dataset.edit===''){target.hidden=true;target.replaceChildren();$('#vgNewListing').textContent='Yeni razılıqlı elan';return}
  target.hidden=false;target.dataset.edit=id||'';target.innerHTML='<div class="vg-h"><strong>'+ (id?'Razılıqlı elanı redaktə et':'Yeni razılıqlı elan')+'</strong>'+button('Formanı bağla','id="vgCloseListing"')+'</div><iframe title="Razılıqlı elan forması" src="../elan-ver.html?studio=1'+(id?'&edit='+encodeURIComponent(id):'')+'"></iframe>';target.querySelector('iframe').addEventListener('load',e=>styleListingFrame(e.target));$('#vgCloseListing').onclick=async()=>{if(await confirmAction('Formadakı saxlanmamış məlumatları bağlayaq?',true)){target.hidden=true;target.replaceChildren()}};target.scrollIntoView({block:'nearest'});
 }
 $('#vgNewListing').onclick=()=>open(null);
 pane().querySelectorAll('[data-listing-edit]').forEach(b=>b.onclick=()=>open(b.dataset.listingEdit));
 pane().querySelectorAll('[data-listing-delete]').forEach(b=>b.onclick=async()=>{if(await confirmAction('Bu razılıqlı elan həmişəlik silinsin? Digər elanlara toxunulmayacaq.',true))run(async()=>{const old=check(await sb.rpc('vg_studio_listing_get',{p_id:b.dataset.listingDelete})).listing;check(await sb.rpc('vg_studio_listing_delete',{p_id:b.dataset.listingDelete}));await cleanupDeleted('elan-images',[...(old.image_urls||[]),old.video_url],'listing',old.id)})});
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
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===$('#vgListingFrame iframe')?.contentWindow&&['vg-studio-listing-created','vg-studio-listing-updated'].includes(e.data?.type) ){rendered.delete('listings');resultCache.clear();if(tab==='listings')render({force:true})}});
window.avStudio={load};
})();
