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
const inputClass='vg-field';
const button=(t,attr='')=>'<button type="button" class="btn btn-outline btn-sm" '+attr+'>'+esc(t)+'</button>';
const status=(msg,err=false)=>{const el=$('.vg-status');if(el){el.textContent=msg;el.dataset.error=String(err)}};
const draftKey=()=> 'vg-studio-pending-v1:'+me.id;
function pending(){try{return JSON.parse(sessionStorage.getItem(draftKey())||'null')}catch{return null}}
function setPending(x){if(x)sessionStorage.setItem(draftKey(),JSON.stringify(x));else sessionStorage.removeItem(draftKey())}
function pane(){return $('#vgPane')}
function shell(){
 root().innerHTML='<div class="vg-h"><h2>VelozaGo Studio</h2>'+button('Yenilə','id="vgRefresh"')+'</div><div class="vg-tabs">'+tabs.map(([v,t])=>button(t,'data-vg-tab="'+v+'" aria-pressed="'+(v===tab)+'"')).join('')+'</div><div class="vg-status" role="status" aria-live="polite"></div><div id="vgPane"></div>';
 root().querySelectorAll('[data-vg-tab]').forEach(b=>b.onclick=()=>{if(busy)return;tab=b.dataset.vgTab;search='';page=0;accountPage=0;render()});
 $('#vgRefresh').onclick=()=>{if(!busy)render()};
}
async function load(){
 if(!root()||initialized)return;
 try{const auth=await db.requireAdmin();if(!auth)return;me=auth.user;initialized=true;shell();await render()}
 catch(e){root().textContent='Studio açıla bilmədi: '+e.message}
}
async function render(){
 const token=++version;
 root().querySelectorAll('[data-vg-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vgTab===tab)));
 const p=pane();p.innerHTML='<div class="panel vg-panel">Yüklənir...</div>';status('');
 try{
 const data=await ({
 compose:()=>sb.from('vg_studio_channels').select('*').eq('enabled',true).order('name').then(check),
 jobs:()=>Promise.all([sb.from('vg_studio_jobs').select('id,kind,channel_name,caption,publish_at,published_at,state,error,entity_id,audience').order('created_at',{ascending:false}).range(page*30,page*30+29).then(check),sb.from('vg_studio_settings').select('publishing_enabled').eq('id',1).single().then(check)]),
 channels:()=>sb.from('vg_studio_channels').select('*').order('name').then(check),
 accounts:async()=>{
  let q=sb.from('users').select('id,name,surname,email,city,country_code,status,role').neq('role','admin').order('created_at',{ascending:false}).range(page*30,page*30+29);
  const term=search.replace(/[%_,()."'\\]/g,'').trim();if(term)q=q.or('name.ilike.%'+term+'%,surname.ilike.%'+term+'%,email.ilike.%'+term+'%');
  const users=check(await q), ids=users.map(u=>u.id);
  const [marks,synthetics,count]=await Promise.all([ids.length?sb.from('vg_studio_accounts').select('*').in('user_id',ids).then(check):[],sb.from('vg_studio_accounts').select('*').is('user_id',null).order('created_at',{ascending:false}).range(accountPage*30,accountPage*30+29).then(check),sb.from('vg_studio_accounts').select('id',{count:'exact',head:true}).eq('enabled',true)]);
  if(count.error)throw Error(count.error.message);return {users,marks,synthetics,count:count.count};
 },
 tests:()=>Promise.all([sb.from('vg_studio_settings').select('*').eq('id',1).single().then(check),sb.from('vg_studio_totals').select('*').then(check),sb.from('vg_studio_logs').select('*').order('created_at',{ascending:false}).limit(25).then(check)]),
 listings:()=>sb.from('vg_studio_consent').select('listing_id,seller_name,consent_at,source_url,evidence,created_at').order('created_at',{ascending:false}).range(page*30,page*30+29).then(check)
 }[tab])();
 if(token!==version)return;
 ({compose:composeUI,jobs:jobsUI,channels:channelsUI,accounts:accountsUI,tests:testsUI,listings:listingsUI}[tab])(data);
 }catch(e){if(token!==version)return;p.innerHTML='<div class="panel vg-panel">Studio SQL quraşdırmasını və admin icazəsini yoxlayın.</div>';status(e.message,true)}
}
async function run(fn,{refresh=true}={}){
 if(busy)return;busy=true;root().querySelectorAll('button,input,select,textarea').forEach(e=>{if(!e.disabled){e.dataset.vgDisabled='1';e.disabled=true}});
 try{await fn();if(refresh)await render();status('Əməliyyat tamamlandı.')}
 catch(e){status(e.message,true)}
 finally{busy=false;root().querySelectorAll('[data-vg-disabled]').forEach(e=>{delete e.dataset.vgDisabled;e.disabled=false})}
}
function field(label,html){return '<label class="'+inputClass+'">'+esc(label)+html+'</label>'}
function paging(rows,secondary=false){return '<div class="vg-row">'+button('Əvvəlki','data-page="'+(secondary?'a-':'-')+'" '+((secondary?accountPage:page)===0?'disabled':''))+button('Növbəti','data-page="'+(secondary?'a+':'+')+'" '+(rows.length<30?'disabled':''))+'</div>'}
function wirePages(){pane().querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{if(busy)return;let k=b.dataset.page;if(k[0]==='a')accountPage=Math.max(0,accountPage+(k==='a+'?1:-1));else page=Math.max(0,page+(k==='+'?1:-1));render()})}
function composeUI(channels){
 const pendingRequest=pending();
 pane().innerHTML='<section class="panel vg-panel"><h3>Rəsmi kontent paylaşımı</h3><p class="vg-note">Media admin hesabına məxsus qalır. Kanal adı açıqlamada görünür; şəxsi hesabın adından paylaşım edilmir.</p>'+
 (pendingRequest?'<p class="vg-note">Təsdiqi gözləyən yükləmə: '+esc(pendingRequest.p_id)+'</p>'+button('Sorğunu yenidən təsdiqlə','id="vgRetry"')+button('Yükləməni ləğv et','id="vgDiscard"'):'')+
 '<form id="vgCompose" class="vg-panel">'+
 '<div class="vg-grid">'+field('Növ','<select name="kind"><option value="feed">Lent</option><option value="reel">Reels</option><option value="story">Hekayə</option></select>')+
 field('Rəsmi kanal','<select name="channel"><option value="random">Avtomatik seç (növbəli)</option>'+channels.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select>')+'</div>'+
 field('Media (Lent 1–5, Reels 1 video, Hekayə 1 media)','<input name="media" type="file" accept="image/*,video/*" multiple required>')+
 field('Açıqlama / hashtag','<textarea name="caption" maxlength="5900" required></textarea>')+
 '<div class="vg-grid">'+field('Yayım ərazisi','<select name="audience" disabled><option value="country">Ölkədaxili</option><option value="global">Bütün dünya</option></select>')+
 field('Yayım vaxtı','<select name="timing"><option value="now">İndi</option><option value="scheduled">Planlaşdır (Bakı vaxtı)</option></select>')+
 '<label class="vg-field" id="vgTime" hidden>Tarix və saat (UTC+4)<input name="time" type="datetime-local"></label></div>'+
 '<label class="vg-row"><input type="checkbox" name="rights" required> Kontentin yayımlanması üçün hüququm və ya razılığım var.</label><button class="btn" '+(!channels.length||pendingRequest?'disabled':'')+'>Yüklə və paylaş / planlaşdır</button></form></section>';
 const form=$('#vgCompose');
 form.elements.kind.onchange=()=>{const story=form.elements.kind.value==='story';form.elements.audience.disabled=!story;if(!story)form.elements.audience.value='country';form.elements.media.multiple=form.elements.kind.value==='feed';form.elements.caption.maxLength=story?48:5900;form.elements.caption.required=!story};
 form.elements.timing.onchange=()=>{$('#vgTime').hidden=form.elements.timing.value==='now';form.elements.time.required=!$('#vgTime').hidden};
 if(pendingRequest){$('#vgRetry').onclick=()=>run(async()=>{check(await sb.rpc('vg_studio_enqueue',pendingRequest));setPending(null);tab='jobs'});$('#vgDiscard').onclick=()=>{if(confirm('Yalnız təsdiqlənməmiş yükləmə ləğv edilsin?'))run(async()=>{check(await sb.rpc('vg_studio_discard',{p_id:pendingRequest.p_id,p_kind:pendingRequest.p_kind,p_media:pendingRequest.p_media}));setPending(null)})}}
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
   check(await sb.rpc('vg_studio_enqueue',req));setPending(null);tab='jobs';
  }catch(e){if(!submitted&&paths.length)await db.removePaths(bucket,paths).catch(()=>{});if(submitted){setTimeout(()=>{if(!busy&&tab==='compose')render()},0);throw Error('Yayım təsdiqi alınmadı. Eyni sorğunu yenidən təsdiqləyin. '+e.message)}throw e}
  finally{db.mediaProgressHide();finish()}
 })
 }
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
 pane().innerHTML='<section class="panel vg-panel"><h3>Planlaşdırılmış və yayımlanmış kontentlər</h3><p class="vg-note">Planlaşdırılmış yayımlar '+(config.publishing_enabled?'aktivdir.':'passivdir. Aktivləşdirilənədək növbədə gözləyəcək.')+'</p>'+button(config.publishing_enabled?'Planlayıcını dayandır':'Planlayıcını aktiv et','id="vgPublishToggle"')+'<div class="vg-list">'+(rows.map(j=>'<article class="vg-record"><div><strong>'+esc(kinds[j.kind])+' · '+esc(j.channel_name)+'</strong><p>'+esc(j.caption)+'</p><small>'+esc(date(j.publish_at))+' · '+esc(({pending:'Planlaşdırılıb',published:'Yayımlanıb',failed:'Xəta',cancelled:'Ləğv edilib'})[j.state])+' · '+(j.audience==='global'?'Qlobal':'Ölkədaxili')+'</small>'+(j.error?'<p class="vg-note">'+esc(j.error)+'</p>':'')+'</div>'+(['pending','failed'].includes(j.state)?button('Ləğv et','data-cancel="'+esc(j.id)+'"')+button('Tarixi dəyiş / təkrar et','data-reschedule="'+esc(j.id)+'"'):'')+(j.state==='published'?'<a class="btn btn-outline btn-sm" href="'+(j.kind==='story'?'../index.html':j.kind==='reel'?'../reels.html':'../lent.html')+'">Sayta bax</a>':'')+'</article>').join('')||'<p>Plan yoxdur.</p>')+'</div>'+paging(rows)+'</section>';
 $('#vgPublishToggle').onclick=()=>run(async()=>check(await sb.from('vg_studio_settings').update({publishing_enabled:!config.publishing_enabled}).eq('id',1)));
 pane().querySelectorAll('[data-reschedule]').forEach(b=>b.onclick=()=>{const t=prompt('Yeni tarix və saat (Bakı vaxtı, YYYY-MM-DD HH:MM)');if(!t)return;const d=new Date(t.trim().replace(' ','T')+'+04:00');if(!Number.isFinite(+d)||+d<=Date.now()){status('Gələcək tarix daxil edin.',true);return}run(async()=>check(await sb.rpc('vg_studio_reschedule',{p_id:b.dataset.reschedule,p_publish_at:d.toISOString()})))});
 pane().querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>{if(confirm('Bu plan ləğv ediləcək və yalnız onun media faylları təmizləmə növbəsinə veriləcək.'))run(async()=>check(await sb.rpc('vg_studio_cancel',{p_id:b.dataset.cancel})))});
 wirePages();
}
function channelsUI(rows){
 pane().innerHTML='<section class="panel vg-panel"><h3>Rəsmi tematik kanallar</h3><p class="muted">Ayrıca istifadəçi hesabı deyil. Kanalın adı kontentdə açıq göstərilir.</p><form id="vgChannel" class="vg-row"><input name="name" placeholder="VelozaGo kanal adı" required minlength="3" maxlength="35"><button class="btn">Əlavə et</button></form><div class="vg-list">'+rows.map(c=>'<div class="vg-record"><div><strong>'+esc(c.name)+'</strong><p class="muted">Son yayım: '+esc(date(c.last_used_at))+'</p></div>'+button(c.enabled?'Passiv et':'Aktiv et','data-toggle-channel="'+esc(c.id)+'" data-next="'+!c.enabled+'"')+'</div>').join('')+'</div></section>';
 $('#vgChannel').onsubmit=e=>{e.preventDefault();const name=e.target.elements.name.value.trim();run(async()=>check(await sb.from('vg_studio_channels').insert({name})))};
 pane().querySelectorAll('[data-toggle-channel]').forEach(b=>b.onclick=()=>run(async()=>check(await sb.from('vg_studio_channels').update({enabled:b.dataset.next==='true'}).eq('id',b.dataset.toggleChannel))));
}
function accountsUI({users,marks,synthetics,count}){
 const mark=new Map(marks.map(a=>[a.user_id,a]));
 const actions=a=>button(a.enabled?'Passiv et':'Aktiv et','data-account-toggle="'+esc(a.id)+'" data-next="'+!a.enabled+'"')+button('Siyahıdan çıxar','data-account-remove="'+esc(a.id)+'"');
 pane().innerHTML='<section class="panel vg-panel"><div class="vg-h"><h3>Test hesabları</h3><strong>'+count+' aktiv</strong></div><p class="vg-note">Yalnız öz nəzarətinizdə olan hesabları qeyd edin. Sintetik QA profilləri ictimai axtarışda və real statistikada görünmür.</p><form id="vgBulk" class="vg-row"><input name="count" type="number" min="1" max="500" value="10" required><button class="btn">Toplu QA profili yarat</button></form><h3>Mövcud hesabları işarələ</h3><form id="vgSearch" class="vg-row"><input name="q" placeholder="Ad, soyad, email" value="'+esc(search)+'"><button class="btn btn-outline">Axtar</button></form><div class="vg-list">'+(users.map(u=>{const a=mark.get(u.id);return '<div class="vg-record"><div><strong>'+esc([u.name,u.surname].filter(Boolean).join(' ')||u.email)+'</strong><p class="muted">'+esc(u.email)+' · '+esc(u.country_code)+' · '+esc(u.status)+'</p></div>'+(a?actions(a):button('Test kimi qeyd et','data-add="'+esc(u.id)+'"'))+'</div>'}).join('')||'Nəticə yoxdur.')+'</div>'+paging(users)+'<h3>Sintetik QA profilləri</h3><div class="vg-list">'+(synthetics.map(a=>'<div class="vg-record"><div><strong>'+esc(a.label)+'</strong><p class="muted">Son sınaq: '+esc(date(a.last_used_at))+'</p></div>'+actions(a)+'</div>').join('')||'Hesab yoxdur.')+'</div>'+paging(synthetics,true)+'</section>';
 $('#vgSearch').onsubmit=e=>{e.preventDefault();search=e.target.elements.q.value;page=0;render()};
 $('#vgBulk').onsubmit=e=>{e.preventDefault();const n=Number(e.target.elements.count.value);run(async()=>check(await sb.rpc('vg_studio_add_synthetic',{p_count:n})))};
 pane().querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{const u=users.find(x=>x.id===b.dataset.add);if(confirm('Bu hesabın sizə məxsus olduğunu təsdiqləyin.'))run(async()=>check(await sb.from('vg_studio_accounts').insert({user_id:u.id,label:([u.name,u.surname].filter(Boolean).join(' ')||u.email||'QA').slice(0,120)})))});
 pane().querySelectorAll('[data-account-toggle]').forEach(b=>b.onclick=()=>run(async()=>check(await sb.from('vg_studio_accounts').update({enabled:b.dataset.next==='true'}).eq('id',b.dataset.accountToggle))));
 pane().querySelectorAll('[data-account-remove]').forEach(b=>b.onclick=()=>{if(confirm('Yalnız Studio siyahısından çıxarılsın? Hesab və kontent silinmir.'))run(async()=>check(await sb.from('vg_studio_accounts').delete().eq('id',b.dataset.accountRemove)))});
 wirePages();
}
function testsUI([s,totals,logs]){
 pane().innerHTML='<section class="panel vg-panel"><h3>Test aktivliyi mühərriki</h3><p class="vg-note">Simulyasiya yalnız Studio statistikasıdır. Real baxış, bəyənmə, yaddaş, paylaşım, mesaj və bildirişlərə təsir etmir.</p><form id="vgSettings" class="vg-panel"><label class="vg-row"><input type="checkbox" name="enabled" '+(s.enabled?'checked':'')+'> Avtomatik testləri aktivləşdir</label><div class="vg-grid">'+field('Interval (dəqiqə)','<input name="interval_minutes" type="number" min="30" max="1440" value="'+s.interval_minutes+'" required>')+field('Tarixçə (gün)','<input name="retention_days" type="number" min="3" max="90" value="'+s.retention_days+'" required>')+'</div>'+
 Object.entries(metric).map(([k,label])=>'<div class="vg-grid">'+field(label+' — minimum','<input type="number" name="'+k+'_min" min="0" max="100" required value="'+s[k+'_min']+'">')+field(label+' — maksimum','<input type="number" name="'+k+'_max" min="0" max="100" required value="'+s[k+'_max']+'">')+'</div>').join('')+
 '<div class="vg-grid">'+Object.entries(kinds).map(([k,v])=>'<label class="vg-row"><input type="checkbox" name="modules" value="'+k+'" '+(s.modules.includes(k)?'checked':'')+'> '+v+'</label>').join('')+'</div><button class="btn">Parametrləri saxla</button></form>'+button('Bir dəfə sınaq işə sal','id="vgTestNow"')+'<p>Son icra: '+esc(date(s.last_run_at))+'</p></section><section class="panel vg-panel"><h3>Toplam test göstəriciləri</h3><div class="vg-grid">'+Object.keys(metric).map(k=>'<div class="vg-kpi"><span>'+metric[k]+'</span><strong>'+totals.reduce((n,t)=>n+Number(t[k]||0),0).toLocaleString('az-AZ')+'</strong></div>').join('')+'</div><div class="vg-list">'+logs.map(l=>'<div class="vg-record"><div><strong>'+esc(kinds[l.module])+' · '+esc(date(l.created_at))+'</strong><p>'+Object.keys(metric).map(k=>metric[k]+': '+esc(l.totals[k])).join(' · ')+'</p></div><small>'+l.actor_count+' QA profili</small></div>').join('')+'</div></section>';
 $('#vgSettings').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),p={enabled:fd.has('enabled'),interval_minutes:Number(fd.get('interval_minutes')),retention_days:Number(fd.get('retention_days')),modules:fd.getAll('modules')};for(const k of Object.keys(metric)){p[k+'_min']=Number(fd.get(k+'_min'));p[k+'_max']=Number(fd.get(k+'_max'));if(p[k+'_min']>p[k+'_max']){status('Minimum maksimumdan böyük ola bilməz.',true);return}}run(async()=>check(await sb.from('vg_studio_settings').update(p).eq('id',1)))};
 $('#vgTestNow').onclick=()=>run(async()=>{const r=check(await sb.rpc('vg_studio_test_run'));if(!r.ran)throw Error('Aktiv test profili və modul seçin.')});
}
function listingsUI(rows){
 pane().innerHTML='<section class="panel vg-panel"><h3>Sahibinin razılığı ilə yerləşdirilən elanlar</h3><p class="vg-note">Mövcud 8 kateqoriya və bütün texniki sahələrdən istifadə edilir. Razılıq qeydi yalnız adminə görünür.</p>'+button('Yeni razılıqlı elan','id="vgNewListing"')+'<div id="vgListingFrame" hidden></div><div class="vg-list">'+(rows.map(l=>'<div class="vg-record"><div><strong>'+esc(l.seller_name)+'</strong><p>Razılıq: '+esc(date(l.consent_at))+'</p><details><summary>Razılıq qeydi</summary><p>'+esc(l.evidence)+'</p><p>'+esc(l.source_url)+'</p></details></div><a class="btn btn-outline btn-sm" href="../elan.html?id='+encodeURIComponent(l.listing_id)+'" target="_blank" rel="noopener">Elana bax</a></div>').join('')||'Elan yoxdur.')+'</div>'+paging(rows)+'</section>';
 $('#vgNewListing').onclick=()=>{const target=$('#vgListingFrame');if(target.hidden){target.hidden=false;target.innerHTML='<iframe title="Razılıqlı elan forması" src="../elan-ver.html?studio=1"></iframe>';$('#vgNewListing').textContent='Formanı bağla'}else{if(!confirm('Formadakı saxlanmamış məlumatları bağlayaq?'))return;target.hidden=true;target.innerHTML='';$('#vgNewListing').textContent='Yeni razılıqlı elan'}};
 wirePages();
}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===$('#vgListingFrame iframe')?.contentWindow&&e.data?.type==='vg-studio-listing-created'&&tab==='listings')render()});
window.avStudio={load};
})();
