/* VelozaGo Studio — Kataloq idxalı. Digər Studio tablarından təcrid olunub. */
(() => {
'use strict';
const VERSION='7.1';
const CATEGORIES={car:'Avtomobil',motorcycle:'Motosiklet',watercraft:'Su nəqliyyatı',aircraft:'Hava nəqliyyatı',agriculture:'Kənd təsərrüfatı',construction:'İnşaat texnikası',commercial:'Kommersiya',caravan:'Karavan və digər'};
const LOCALES={AZ:['az','AZN'],RU:['ru','RUB'],TR:['tr','TRY'],US:['en','USD'],DE:['de','EUR'],SE:['sv','SEK'],AE:['ar','AED'],UA:['uk','UAH'],GB:['en','GBP'],GE:['ka','GEL'],FR:['fr','EUR'],IT:['it','EUR'],ES:['es','EUR'],KZ:['kk','KZT'],CA:['en','CAD'],AU:['en','AUD']};
const TIERS={free:'Standart',vip:'VIP',premium:'Premium',dealer:'Diler'};
const R2='https://avtovip-media-api.seferovqerib09.workers.dev/v1/media/';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=x=>typeof x==='string'?x.trim():'';
const norm=x=>clean(x).toLocaleLowerCase();
const country=x=>clean(x).toUpperCase();
const fullName=u=>[clean(u?.name),clean(u?.surname)].filter(Boolean).join(' ');
const sellerMatches=(r,u)=>[fullName(u),clean(u.vg_dealer_name)].some(x=>x&&norm(x)===norm(r.seller_name));
const capacity=u=>Math.max(0,(Number(u?.cap)||0)-(Number(u?.used)||0));
const locale=u=>Array.isArray(u?.locale)?u.locale:LOCALES[country(u?.country_code)]||['',''];
const langName=s=>{try{return new Intl.DisplayNames(['az'],{type:'language'}).of(s)||s}catch{return s}};
const countryName=s=>{try{return String.fromCodePoint(...s.split('').map(c=>127397+c.charCodeAt()))+' '+new Intl.DisplayNames(['az'],{type:'region'}).of(s)}catch{return s}};
const opt=(v,t)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>';
const lbl=(t,html)=>'<label class="vg-field"><span>'+esc(t)+'</span>'+html+'</label>';
const sel=(id,opts)=>'<select id="'+id+'">'+opts+'</select>';
const btn=(id,t,extra='')=>'<button type="button" class="btn btn-outline btn-sm" id="'+id+'" '+extra+'>'+esc(t)+'</button>';
const safeUrl=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const isStockSource=v=>{try{return /(^|\.)(pexels\.com|pixabay\.com|unsplash\.com|commons\.wikimedia\.org)$/i.test(new URL(v).hostname)}catch{return false}};
const getModels=(c,cat,b)=>Object.hasOwn(c,cat)&&Object.hasOwn(c[cat],b)&&Array.isArray(c[cat][b])?c[cat][b]:[];
const supported=(c,r)=>Object.hasOwn(CATEGORIES,r.vehicle_category)&&getModels(c,r.vehicle_category,r.brand).includes(r.model);
const sourceUrl=v=>{const s=safeUrl(v);if(!s)return '';const u=new URL(s);u.hash='';return u.href};
const rpc=async(sb,name,args={})=>{const r=await sb.rpc(name,args);if(r.error){const e=new Error(r.error.message||'Server xətası');e.code=r.error.code;throw e}return r.data};
function download(name,data,mime='application/json'){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:mime}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function searchLinks(r){const q=[r.brand,r.model,r.vehicle_category==='car'?'car':r.vehicle_category==='motorcycle'?'motorcycle':r.vehicle_category].filter(Boolean).join(' ');const x=encodeURIComponent(q);return [['Pexels','https://www.pexels.com/search/'+x+'/'],['Unsplash','https://unsplash.com/s/photos/'+encodeURIComponent(q.replace(/ /g,'-'))],['Pixabay','https://pixabay.com/images/search/'+x+'/']]}
function matchAccount(r,u){
 const loc=locale(u);
 return country(u.country_code)===r.country_code && norm(u.city)===norm(r.city) &&
  (!clean(u.state_name)||norm(u.state_name)===norm(r.state_name)) &&
  loc[0]===r.language && loc[1]===r.currency && sellerMatches(r,u);
}
/* Yalnız həqiqi satıcıya uyğun olan hesablar arasında növbəli bölgü. */
function assign(rows,accounts,owner){
 const pool=accounts.filter(u=>owner==='auto'||u.id===owner).slice().sort((a,b)=>a.id.localeCompare(b.id));
 const left=new Map(pool.map(u=>[u.id,capacity(u)]));let cursor=0;
 return rows.map(r=>{
   const matches=pool.filter(u=>(!r.owner_id||r.owner_id===u.id)&&matchAccount(r,u));
   if(!matches.length)throw Error(r.brand+' '+r.model+': satıcı, şəhər, ölkə və dilə uyğun icazəli hesab yoxdur.');
   let chosen=null;
   for(let i=0;i<pool.length;i++){const index=(cursor+i)%pool.length,u=pool[index];if(matches.includes(u)&&left.get(u.id)>0){chosen=u;cursor=(index+1)%pool.length;break}}
   if(!chosen)throw Error(r.brand+' '+r.model+': uyğun hesabın boş elan limiti yoxdur.');
   left.set(chosen.id,left.get(chosen.id)-1);return {...r,owner_id:chosen.id};
 });
}
function validate(rows,files,catalog,filters){
 if(!Array.isArray(rows)||rows.length<1||rows.length>50)throw Error('JSON 1–50 qeyddən ibarət siyahı olmalıdır.');
 if(rows.length>filters.count)throw Error('Fayldakı elan sayı seçilən maksimumu keçir.');
 const ids=new Set(),sources=new Set(),pictures=new Set(),out=[],issues=[];
 for(let i=0;i<rows.length;i++){
  let r=rows[i];const err=[];
  if(!r||typeof r!=='object'||Array.isArray(r)){issues.push({index:i+1,errors:['Obyekt tələb olunur.']});continue}
  r={...r};r.id=clean(r.id).toLowerCase();r.country_code=country(r.country_code);r.source_url=sourceUrl(r.source_url);
  for(const k of ['seller_name','city','state_name','district','language','currency','description','phone','consent_reference','title'])r[k]=clean(r[k]);
  if(!UUID.test(r.id)||ids.has(r.id))err.push('Unikal elan UUID-si');ids.add(r.id);
  if(r.owner_id!=null&&r.owner_id!==''&&!UUID.test(r.owner_id))err.push('Hesab UUID-si');
  if(!supported(catalog,r))err.push('Marka/model kataloqda yoxdur');
  if(filters.country&&r.country_code!==filters.country||filters.category&&r.vehicle_category!==filters.category||filters.brand&&r.brand!==filters.brand||filters.model&&r.model!==filters.model||filters.city&&norm(r.city)!==norm(filters.city))err.push('Seçilmiş filtrə uyğun deyil');
  if(!/^[A-Z]{2}$/.test(r.country_code)||r.country_code==='AM'||!/^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(r.language)||!/^[A-Z]{3}$/.test(r.currency)||r.currency==='AMD')err.push('Ölkə/dil/valyuta');
  if(!Number.isFinite(r.price)||r.price<=0||!Number.isInteger(r.year)||r.year<1900||r.year>2100||!Number.isInteger(r.mileage)||r.mileage<0||r.mileage>2147483647||!['new','used'].includes(r.condition))err.push('Qiymət/il/yürüş/vəziyyət');
  if(!r.city||r.seller_name.length<2||r.seller_name.length>120||!r.description||r.description.length>4000||!/^\+?[\d\s().-]+$/.test(r.phone)||r.phone.replace(/\D/g,'').length<7||r.phone.replace(/\D/g,'').length>15)err.push('Şəhər/satıcı/telefon/açıqlama');
  if(r.real_offer!==true||r.photo_rights!==true||r.consent_reference.length<5||r.consent_reference.length>4000||!Number.isFinite(Date.parse(r.consent_at))||Date.parse(r.consent_at)>Date.now())err.push('Həqiqi satış, foto hüququ, sahibin razılığı və tarix');
  if(!r.source_url||sources.has(r.source_url)||isStockSource(r.source_url)||r.source_url.length>2000)err.push('Həqiqi elan mənbə linki/təkrar');sources.add(r.source_url);
  if(r.vehicle_specs!=null&&(typeof r.vehicle_specs!=='object'||Array.isArray(r.vehicle_specs)))err.push('Texniki məlumat formatı');
  if(r.equipment!=null&&(!Array.isArray(r.equipment)||r.equipment.some(x=>typeof x!=='string')))err.push('Avadanlıq formatı');
  if(!Array.isArray(r.images)||r.images.length<3||r.images.length>15||new Set(r.images).size!==r.images.length)err.push('3–15 müxtəlif real foto');
  else for(const name of r.images){const f=files.get(name);if(!f||f.size<1||f.size>10*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)||pictures.has(name))err.push('Foto yoxdur, təkrar və ya ölçü/format yanlışdır: '+name);pictures.add(name)}
  if(err.length)issues.push({index:i+1,errors:[...new Set(err)]});else out.push(r);
 }
 return {rows:out,issues};
}
function payload(r){ // JSON sahələri whitelist; heç bir paket/rol/status/view_count qəbul edilmir.
 const o={};for(const k of ['id','owner_id','title','brand','model','generation','trim','year','price','currency','city','state_name','district','body_type','color','fuel','transmission','drivetrain','engine_volume','engine_power','mileage','seats','owners_count','market_origin','vin','description','phone','whatsapp_phone','is_credit','is_barter','has_accident','is_painted','vehicle_category','vehicle_specs','equipment','country_code','language','condition','seller_name','source_url','consent_reference','consent_at','real_offer','photo_rights'])if(r[k]!==undefined)o[k]=r[k];
 o.title=clean(o.title)||[o.brand,o.model,o.year].join(' ');o.consent_at=new Date(o.consent_at).toISOString();return o;
}
const fmt=n=>Number(n||0).toLocaleString('az-AZ');
function mount(host,catalog,{db,sb,me,confirm,lock,onChanged}){
 let accounts=[],ready=[],selectedFiles=new Map(),rev=0,loading=false,offset=0,historyRows=[],historyBatch=null,thumbs=[],plan=[],historyRev=0;
 const $=id=>host.querySelector('#'+id);
 host.innerHTML='<section class="panel vg-panel vg-catalog"><div class="vg-h"><h3><i class="fa-solid fa-layer-group"></i> Kataloq idxalı <small class="muted">v'+VERSION+'</small></h3>'+btn('vgcReload','Hesabları yenilə')+'</div>'+
 '<div class="vgc-kpis"><div><span>İcazəli hesab</span><strong id="vgcKpiAccounts">—</strong></div><div><span>Aktiv / gözləyən elan</span><strong id="vgcKpiUsed">—</strong></div><div><span>Boş elan yeri</span><strong id="vgcKpiFree">—</strong></div><div><span>İdxala hazır</span><strong id="vgcKpiReady">0</strong></div></div>'+
 '<div class="vgc-grid">'+lbl('Ölkə',sel('vgcCountry',opt('','Bütün ölkələr')))+lbl('Yayım hesabı',sel('vgcOwner',opt('auto','Avtomatik · uyğun satıcı')))+lbl('Şəhər',sel('vgcCity',opt('','Hamısı')))+lbl('Region / ştat','<input id="vgcRegion" readonly value="Hesaba görə">')+
 lbl('Kateqoriya',sel('vgcCategory',opt('','Hamısı')+Object.entries(CATEGORIES).map(([k,v])=>opt(k,v)).join('')))+lbl('Marka',sel('vgcBrand',opt('','Hamısı')))+lbl('Model',sel('vgcModel',opt('','Hamısı')))+lbl('Maksimum elan sayı','<input id="vgcCount" type="number" min="1" max="50" value="50">')+
 lbl('Elanın dili','<input id="vgcLanguage" readonly value="Hesaba görə">')+lbl('Valyuta','<input id="vgcCurrency" readonly value="Hesaba görə">')+lbl('Paket / boş limit','<input id="vgcLimit" readonly value="—">')+lbl('Media','<input readonly value="Cloudflare R2">')+'</div>'+
 '<div id="vgcAccountInfo" class="vgc-info" aria-live="polite">Hesablar yüklənir…</div>'+
 '<div class="vgc-subhead"><h3>Elan paketi</h3><span class="muted">1–50 elan · 3–15 şəkil / elan</span></div>'+
 '<div class="vgc-uploadgrid"><label class="vgc-upload"><i class="fa-solid fa-file-code"></i><span><strong>JSON paketi</strong><small id="vgcFileLabel">Fayl seçin · 2 MB</small></span><input id="vgcFile" type="file" accept=".json,application/json" aria-label="JSON paketi"></label><label class="vgc-upload"><i class="fa-solid fa-images"></i><span><strong>Satılan nəqliyyatın şəkilləri</strong><small id="vgcImagesLabel">Şəkilləri seçin · 10 MB / fayl</small></span><input id="vgcImages" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label="Şəkilləri seçin"></label></div>'+
 '<div class="vg-row">'+btn('vgcTemplate','JSON nümunəsi')+btn('vgcPlan','50 model · axtarış planı')+btn('vgcCheck','Yoxla və önizlə')+btn('vgcLocalTest','Şəkillərə önizlə')+btn('vgcR2Test','R2 media sınağı')+'</div>'+
 '<p class="vg-note">Model planı satış elanı deyil və bazaya yazılmır. İctimai idxal yalnız həqiqətən satışda olan nəqliyyatın sahibi və foto hüquqları təsdiqləndikdə edilir. Yayım hesabları bölməsində hesabı əvvəlcədən icazəli və aktiv edin.</p>'+
 '<div id="vgcResult" aria-live="polite"></div>'+
 '<label class="vg-row"><input id="vgcConfirm" type="checkbox"> Paketdəki bütün satış təkliflərinin aktivliyini, həqiqi satıcı razılığını, foto və əlaqə məlumatlarının düzgünlüyünü təsdiqləyirəm.</label>'+
 '<div class="vg-row"><button id="vgcPublish" type="button" class="btn" disabled><i class="fa-solid fa-cloud-arrow-up"></i> Təsdiqli elanları yayımla</button><span id="vgcProgress" role="status" aria-live="polite"></span></div></section>'+
 '<section class="panel vg-panel vg-catalog"><div class="vg-h"><h3>İdxal tarixçəsi</h3>'+btn('vgcHistoryReload','Yenilə')+'</div><div class="vg-row">'+btn('vgcArchive','Seçilənləri arxivlə','disabled')+btn('vgcArchiveBatch','Seçilmiş paketi arxivlə','disabled')+btn('vgcClearBatch','Bütün paketlər','hidden')+'</div><p class="muted">Yalnız bu bölmədən idxal edilmiş elanlar. Arxivləşdirildikdə media və digər elanlar qorunur.</p><div id="vgcHistory" aria-live="polite"></div><div class="vg-row">'+btn('vgcPrev','Əvvəlki','disabled')+btn('vgcNext','Növbəti','disabled')+'<span id="vgcPage"></span></div></section>';
 const connected=()=>host.isConnected&&host.querySelector('#vgcCountry');
 function revoke(){for(const u of thumbs)URL.revokeObjectURL(u);thumbs=[]}
 function invalidate(message='Seçimləri yoxlayın.'){rev++;ready=[];selectedFiles.clear();revoke();$('vgcKpiReady').textContent='0';$('vgcConfirm').checked=false;$('vgcPublish').disabled=true;$('vgcResult').textContent=message}
 function filters(){return {country:$('vgcCountry').value,city:$('vgcCity').value,category:$('vgcCategory').value,brand:$('vgcBrand').value,model:$('vgcModel').value,count:Number($('vgcCount').value)}}
 function countryPool(){return accounts.filter(u=>!$('vgcCountry').value||country(u.country_code)===$('vgcCountry').value)}
 function visiblePool(){return countryPool().filter(u=>!$('vgcCity').value||norm(u.city)===norm($('vgcCity').value))}
 function ownerPool(){return visiblePool().filter(u=>$('vgcOwner').value==='auto'||u.id===$('vgcOwner').value)}
 function ownerInfo(){
  const pool=ownerPool(),single=pool.length===1?pool[0]:null,cur=$('vgcCountry').value,loc=single?locale(single):LOCALES[cur];
  $('vgcLanguage').value=loc?.[0]?langName(loc[0])+' ('+loc[0]+')':'Hesaba görə';$('vgcCurrency').value=loc?.[1]||'Hesaba görə';
  $('vgcRegion').value=single?single.state_name||'Göstərilməyib':'Hesaba görə';
  const available=pool.reduce((n,u)=>n+capacity(u),0);
  $('vgcKpiAccounts').textContent=fmt(pool.length);$('vgcKpiUsed').textContent=fmt(pool.reduce((n,u)=>n+Number(u.used||0),0));
  $('vgcKpiFree').textContent=pool.some(u=>Number(u.cap)===2147483647)?'Limitsiz':fmt(available);$('vgcLimit').value=single?(TIERS[single.membership_tier]||single.membership_tier)+' · '+(Number(single.cap)===2147483647?'limitsiz':capacity(single)+' boş'):(available?'Cəmi '+(available>=2147483647?'limitsiz':fmt(available)):'—');
  const avatar=single?safeUrl(single.avatar_url):'';
  $('vgcAccountInfo').innerHTML=single?'<div class="vg-person">'+(avatar?'<img alt="" src="'+esc(avatar)+'">':'<span class="vgc-avatar"><i class="fa-regular fa-user"></i></span>')+'<div><strong>'+esc(fullName(single))+'</strong><p>'+esc([countryName(country(single.country_code)),single.city,single.state_name].filter(Boolean).join(' · '))+'</p><small>'+esc((TIERS[single.membership_tier]||single.membership_tier)+' · '+single.used+' istifadə olunub')+'</small></div></div>':pool.length?'<i class="fa-solid fa-shuffle"></i> '+pool.length+' uyğun icazəli hesab. Sistem yalnız elanın həqiqi satıcısına və məkanına uyğun hesablar arasında növbəli bölgü aparır.':'Bu seçimə uyğun hesab yoxdur. “Yayım hesabları” bölməsində hesabın razılığını təsdiqləyib aktiv edin.';
 }
 function refreshOwners(){
  const old=$('vgcOwner').value;const pool=visiblePool();$('vgcOwner').innerHTML=opt('auto','Avtomatik · uyğun satıcı')+pool.map(u=>opt(u.id,fullName(u)+' · '+u.city+' · '+(TIERS[u.membership_tier]||u.membership_tier)+' · '+(Number(u.cap)===2147483647?'limitsiz':capacity(u)+' boş'))).join('');
  if(pool.some(u=>u.id===old))$('vgcOwner').value=old;ownerInfo()
 }
 function refreshCities(){const old=$('vgcCity').value,cities=[...new Set(countryPool().map(u=>clean(u.city)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'az'));$('vgcCity').innerHTML=opt('','Hamısı')+cities.map(x=>opt(x,x)).join('');if(cities.includes(old))$('vgcCity').value=old;refreshOwners()}
 function refreshCountries(){const old=$('vgcCountry').value;const countries=[...new Set([...Object.keys(LOCALES),...accounts.map(u=>country(u.country_code))])].filter(x=>/^[A-Z]{2}$/.test(x)&&x!=='AM').sort((a,b)=>countryName(a).localeCompare(countryName(b),'az'));$('vgcCountry').innerHTML=opt('','Bütün ölkələr')+countries.map(c=>opt(c,countryName(c))).join('');if(countries.includes(old))$('vgcCountry').value=old;refreshCities()}
 function refreshBrands(){const cat=$('vgcCategory').value;const brands=Object.keys(catalog[cat]||{}).filter(b=>getModels(catalog,cat,b).length).sort((a,b)=>a.localeCompare(b,'az'));$('vgcBrand').innerHTML=opt('','Hamısı')+brands.map(b=>opt(b,b)).join('');refreshModels()}
 function refreshModels(){$('vgcModel').innerHTML=opt('','Hamısı')+getModels(catalog,$('vgcCategory').value,$('vgcBrand').value).map(m=>opt(m,m)).join('')}
 async function loadAccounts(){
   $('vgcReload').disabled=true;
   try{const all=[];for(let i=0;i<100000;i+=100){const page=await rpc(sb,'vg_catalog_v7_accounts',{p_offset:i});if(!Array.isArray(page)||page.length>100)throw Error('Hesab cavabı yanlışdır');all.push(...page);if(page.length<100)break;if(i===99900)throw Error('Hesab sayı həddən çoxdur')}
    if(!connected())return;accounts=all;refreshCountries();
   }catch(e){if(!connected())return;accounts=[];refreshCountries();$('vgcAccountInfo').textContent='Hesabları oxumaq mümkün olmadı: '+e.message+' · 01_catalog_v7.sql quraşdırmasını yoxlayın.'}
   finally{if(connected())$('vgcReload').disabled=loading}
 }
 function busyUI(flag){loading=flag;for(const id of ['vgcCountry','vgcOwner','vgcCity','vgcCategory','vgcBrand','vgcModel','vgcCount','vgcFile','vgcImages','vgcCheck','vgcPlan','vgcTemplate','vgcLocalTest','vgcR2Test','vgcConfirm','vgcReload'])$(id).disabled=flag;$('vgcPublish').disabled=flag||!ready.length||!$('vgcConfirm').checked}
 $('vgcCountry').onchange=()=>{refreshCities();invalidate()};
 $('vgcCity').onchange=()=>{refreshOwners();invalidate()};
 $('vgcOwner').onchange=()=>{ownerInfo();invalidate()};
 $('vgcCategory').onchange=()=>{refreshBrands();invalidate()};
 $('vgcBrand').onchange=()=>{refreshModels();invalidate()};
 $('vgcModel').onchange=$('vgcCount').oninput=()=>invalidate();
 $('vgcFile').onchange=()=>{$('vgcFileLabel').textContent=$('vgcFile').files[0]?.name||'Fayl seçin · 2 MB';invalidate()};
 $('vgcImages').onchange=()=>{$('vgcImagesLabel').textContent=$('vgcImages').files.length+' şəkil seçildi';invalidate()};
 $('vgcReload').onclick=()=>{if(loading)return;invalidate();loadAccounts()};
 $('vgcConfirm').onchange=()=>{$('vgcPublish').disabled=loading||!ready.length||!$('vgcConfirm').checked};
 $('vgcTemplate').onclick=()=>{
   const f=filters(),u=ownerPool().length===1?ownerPool()[0]:null,l=u?locale(u):LOCALES[f.country]||['',''];
   const s={id:crypto.randomUUID(),owner_id:u?.id||'',vehicle_category:f.category||'car',brand:f.brand,model:f.model,country_code:f.country||country(u?.country_code)||'',language:l[0],currency:l[1],city:u?.city||f.city,state_name:u?.state_name||'',district:'',year:null,price:null,condition:'',mileage:null,phone:'',description:'',seller_name:u?fullName(u):'',source_url:'',consent_reference:'',consent_at:'',real_offer:false,photo_rights:false,images:['01.webp','02.webp','03.webp'],vehicle_specs:{}};
   download('catalog-template.json',JSON.stringify([s],null,2));
 };
 $('vgcPlan').onclick=async()=>{
  invalidate();const myRev=rev;busyUI(true);
  try{if(!plan.length){const response=await fetch('../scripts/catalog/vg-search-plan.json?av=vgc7');if(!response.ok)throw Error('Axtarış planı yüklənmədi');plan=await response.json()}
   if(!connected()||myRev!==rev)return;const f=filters();if(!Number.isInteger(f.count)||f.count<1||f.count>50)throw Error('1–50 arası say seçin.');
   const shown=plan.filter(r=>supported(catalog,r)&&(!f.category||r.vehicle_category===f.category)&&(!f.brand||r.brand===f.brand)&&(!f.model||r.model===f.model)).slice(0,f.count);
   $('vgcResult').innerHTML='<div class="vgc-info"><strong>'+shown.length+' kataloq modeli · yalnız axtarış planı</strong><p>Satış elanı deyil. Qiymət, satıcı, satış təklifi və şəkil uydurulmur.</p><a href="../scripts/catalog/vg-search-links.csv?av=vgc7" download>50 modelin axtarış CSV-si</a></div><div class="vgc-preview">'+shown.map(r=>'<article><strong>'+esc(r.brand+' '+r.model)+'</strong><small>'+esc(CATEGORIES[r.vehicle_category])+'</small><div class="vg-row">'+searchLinks(r).map(([n,u])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(u)+'">'+esc(n)+'</a>').join('')+'</div></article>').join('')+'</div>';
   if(!shown.length)$('vgcResult').textContent='Bu filtrdə ilkin plana daxil edilmiş model yoxdur.';
  }catch(e){if(connected())$('vgcResult').textContent=e.message}finally{if(connected())busyUI(false)}
 };
 // Şəxsi media sınağı: yayım, commit və elan limiti dəyişiklikləri yoxdur.
 async function testPhotos(){
   const files=new Map();
   for(const f of $('vgcImages').files){
     if(files.has(f.name))throw Error('Təkrar fayl adı: '+f.name);
     if(!['image/jpeg','image/png','image/webp'].includes(f.type)||!f.size||f.size>10*1024*1024)throw Error('Şəkil formatı və ya ölçüsü yanlışdır: '+f.name);
     files.set(f.name,f);
   }
   if(files.size<1||files.size>15)throw Error('Media sınağına 1–15 şəkil seçin.');
   const f=$('vgcFile').files[0];
   let ordered=[...files.values()],title='Şəkillər';
   if(f){
     if(f.size>2*1024*1024)throw Error('JSON həddi 2 MB.');
     const rows=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
     if(!Array.isArray(rows)||rows.length!==1||!rows[0]||!Array.isArray(rows[0].images))throw Error('Media sınağında bir modelin JSON paketi tələb olunur.');
     const row=rows[0],names=row.images;
     if(!supported(catalog,row))throw Error('Model kataloqda yoxdur.');
     if(names.length!==files.size||new Set(names).size!==names.length||names.some(n=>!files.has(n)))throw Error('JSON-dakı şəkil adları seçilmiş fayllarla eyni olmalıdır.');
     ordered=names.map(n=>files.get(n)); title=row.brand+' '+row.model;
   }
   const pics=[];
   for(const f of ordered){
     const u=URL.createObjectURL(f);thumbs.push(u);
     const dimensions=await imageDimensions(u);
     pics.push({file:f,url:u,...dimensions});
   }
   return {title,pics};
 }
 function imageDimensions(url){
   return new Promise((resolve,reject)=>{
     const img=new Image();let done=false;
     const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;if(error)reject(error);else if(!img.naturalWidth||!img.naturalHeight)reject(Error('Şəkil oxunmadı.'));else resolve({width:img.naturalWidth,height:img.naturalHeight});};
     const timer=setTimeout(()=>finish(Error('Şəkil açılmadı: vaxt həddi.')),20000);
     img.onload=()=>finish();img.onerror=()=>finish(Error('Şəkil oxunmadı.'));img.src=url;
   });
 }
 function showTest(result){
   $('vgcResult').innerHTML='<div class="vgc-info"><strong>'+esc(result.title)+' · '+result.pics.length+' şəkil</strong><p>Yerli media önizləməsi. Elan yaradılmayıb.</p></div><div class="vgc-preview">'+result.pics.map(p=>'<article><img src="'+esc(p.url)+'" alt=""><strong>'+esc(p.file.name)+'</strong><small>'+p.width+' × '+p.height+' · '+(p.file.size/1024/1024).toFixed(2)+' MB</small></article>').join('')+'</div>';
 }
 $('vgcLocalTest').onclick=async()=>{
   if(loading)return;invalidate('Şəkillər yoxlanılır…');$('vgcProgress').textContent='';busyUI(true);
   try{const result=await testPhotos();if(connected())showTest(result)}
   catch(e){if(connected()){$('vgcResult').textContent=e.message;revoke()}}
   finally{if(connected())busyUI(false)}
 };
 $('vgcR2Test').onclick=async()=>{
   if(loading)return;invalidate('Şəkillər yoxlanılır…');$('vgcProgress').textContent='';busyUI(true);
   try{
     const result=await testPhotos();if(!connected())return;showTest(result);
     if(!await confirm(result.pics.length+' şəkil müvəqqəti R2-yə göndəriləcək, açılması yoxlanılacaq və yeni media silinəcək. İctimai elan yaradılmayacaq. Şəkilləri istifadə etmək hüququnun olduğunu təsdiqləyirsən?'))return;
     await lock(async()=>{
       const paths=[];let loaded=0,attempted=0,failure=null,cleanupError=null;
       try{
         for(const p of result.pics){
           $('vgcProgress').textContent='R2: '+(attempted+1)+' / '+result.pics.length+' · '+p.file.name;
           const prepared=await db.prepareImage(p.file,{maxWidth:1800,maxHeight:1800,quality:.90,maxBytes:4000000});
           attempted++;
           const up=await db.upload('elan-images',me.id,prepared,'listings');
           const mid=up?.mediaId||String(up?.path||'').replace(/^r2:/,'');
           if(UUID.test(mid)&&up?.path==='r2:'+mid)paths.push(up.path);
           if(!UUID.test(mid)||up?.path!=='r2:'+mid||up?.url!==R2+mid)throw Error('Worker media cavabı yanlışdır.');
           await imageDimensions(up.url);loaded++;
         }
       }catch(e){failure=e}
       finally{
         if(paths.length){try{const res=await db.removePaths('elan-images',paths);if(!res||res.error)throw res?.error||Error('Təmizləmə cavabı yoxdur.')}catch(e){cleanupError=e}}
       }
       const status='R2-də '+loaded+'/'+result.pics.length+' şəkil açıldı. '+(cleanupError?'Müvəqqəti media təmizlənməsi təsdiqlənmədi: '+cleanupError.message+' · '+paths.join(', '):paths.length?'Müəyyən edilmiş '+paths.length+' müvəqqəti media silmə çağırışından keçdi.':'Müvəqqəti media qeydi alınmadı.')+(attempted>paths.length?' Naməlum yükləmə nəticəsi: R2-ni yoxlayın.':'')+' Elan yaradılmayıb.';
       if(connected())$('vgcProgress').textContent=status+(failure?' Xəta: '+failure.message:'');
       if(failure||cleanupError)throw Error(status+(failure?' '+failure.message:''));
     });
   }catch(e){if(connected())$('vgcProgress').textContent=e.message}
   finally{if(connected()){busyUI(false);$('vgcConfirm').checked=false;$('vgcPublish').disabled=true}}
 };
 $('vgcCheck').onclick=async()=>{
  if(loading)return;invalidate('Yoxlanılır…');busyUI(true);const myRev=rev;
  try{
   const f=$('vgcFile').files[0];if(!f||f.size>2*1024*1024)throw Error('2 MB-dan kiçik JSON paketi seçin.');
   const fs=filters();if(!Number.isInteger(fs.count)||fs.count<1||fs.count>50)throw Error('1–50 elan seçin.');
   const files=new Map();for(const file of $('vgcImages').files){if(files.has(file.name))throw Error('Eyni fayl adı təkrarlanır: '+file.name);files.set(file.name,file)}
   const parsed=JSON.parse((await f.text()).replace(/^\uFEFF/,'')),checked=validate(parsed,files,catalog,fs);
   if(!connected()||myRev!==rev)return;
   if(checked.issues.length){$('vgcResult').innerHTML='<div class="vgc-errors"><strong>'+checked.issues.length+' qeyd yoxlamadan keçmədi</strong>'+checked.issues.map(x=>'<p>'+x.index+'. '+esc(x.errors.join(' · '))+'</p>').join('')+'</div>';return}
   // Canlı limitlər və icazələr önizləmədən əvvəl yenilənir.
   const sourceOwner=$('vgcOwner').value;await loadAccounts();if(!connected()||myRev!==rev)return;
   if(sourceOwner!=='auto'&&$('vgcOwner').value!==sourceOwner)throw Error('Seçilmiş hesab artıq aktiv/razılıqlı deyil.');
   const assigned=assign(checked.rows,visiblePool(),sourceOwner);await rpc(sb,'vg_catalog_v7_preflight',{p_rows:assigned.map(payload)});
   if(!connected()||myRev!==rev)return;ready=assigned;selectedFiles=files;$('vgcKpiReady').textContent=String(ready.length);
   $('vgcResult').innerHTML='<div class="vgc-info"><strong>'+ready.length+' elan server yoxlamasından keçdi.</strong> Yayımdan əvvəl real şəkilləri və satış məlumatlarını təsdiqləyin.</div><div class="vgc-preview">'+ready.map(r=>{const u=URL.createObjectURL(files.get(r.images[0]));thumbs.push(u);return '<article><img src="'+esc(u)+'" alt=""><strong>'+esc(r.brand+' '+r.model+' · '+r.year)+'</strong><b>'+esc(fmt(r.price)+' '+r.currency)+'</b><small>'+esc([countryName(r.country_code),r.city,r.seller_name].join(' · '))+'</small><small>'+r.images.length+' şəkil · '+esc(r.language)+'</small></article>'}).join('')+'</div>';
  }catch(e){if(connected())$('vgcResult').textContent=e.message}finally{if(connected())busyUI(false)}
 };
 async function loadHistory(){
  const seq=++historyRev;historyRows=[];$('vgcArchive').disabled=true;$('vgcArchiveBatch').disabled=true;$('vgcHistory').textContent='Tarixçə yüklənir…';
  try{const r=await rpc(sb,'vg_catalog_v7_history',{p_offset:offset,p_batch:historyBatch});if(!connected()||seq!==historyRev)return;if(!Array.isArray(r))throw Error('Tarixçə cavabı yanlışdır');historyRows=r.slice(0,50);
   $('vgcHistory').innerHTML=historyRows.length?'<div class="vgc-history">'+historyRows.map(x=>'<article><label><input type="checkbox" data-vgc-archive="'+esc(x.listing_id)+'" '+(!['approved','pending'].includes(x.status)?'disabled':'')+'> <strong>'+esc(x.title)+'</strong></label><span>'+esc(fmt(x.price)+' '+x.currency+' · '+countryName(x.country_code)+' · '+x.city+' · '+x.seller_name)+'</span><span class="muted">'+esc(new Date(x.created_at).toLocaleString('az-AZ')+' · '+({approved:'Aktiv',pending:'Gözləyir',archived:'Arxiv',sold:'Satılıb',draft:'Qaralama',rejected:'Rədd edilib'}[x.status]||x.status))+'</span><div class="vg-row"><a href="../elan.html?id='+encodeURIComponent(x.listing_id)+'" target="_blank" rel="noopener">Elana bax</a><button type="button" data-vgc-batch="'+esc(x.batch_id)+'" class="btn btn-outline btn-sm">Paketə bax</button></div></article>').join('')+'</div>':'<p>İdxal edilmiş elan yoxdur.</p>';
   $('vgcPrev').disabled=offset===0;$('vgcNext').disabled=r.length<=50;$('vgcPage').textContent='Səhifə '+(offset/50+1);$('vgcArchive').disabled=true;$('vgcArchiveBatch').disabled=!historyBatch||!historyRows.some(x=>['approved','pending'].includes(x.status));$('vgcClearBatch').hidden=!historyBatch;
   $('vgcHistory').querySelectorAll('[data-vgc-archive]').forEach(x=>x.onchange=()=>{$('vgcArchive').disabled=!$('vgcHistory').querySelector('[data-vgc-archive]:checked')});
   $('vgcHistory').querySelectorAll('[data-vgc-batch]').forEach(x=>x.onclick=()=>{historyBatch=x.dataset.vgcBatch;offset=0;loadHistory()});
  }catch(e){if(connected()&&seq===historyRev)$('vgcHistory').textContent='Tarixçə: '+e.message}
 }
 $('vgcHistoryReload').onclick=loadHistory;$('vgcPrev').onclick=()=>{offset=Math.max(0,offset-50);loadHistory()};$('vgcNext').onclick=()=>{offset+=50;loadHistory()};$('vgcClearBatch').onclick=()=>{historyBatch=null;offset=0;loadHistory()};
 async function archive(ids){if(!ids.length||loading)return;if(!await confirm(ids.length+' idxal edilmiş elanı arxivləşdirək? Media silinməyəcək.'))return;await lock(async()=>{const n=await rpc(sb,'vg_catalog_v7_archive',{p_ids:ids});$('vgcProgress').textContent=n+' elan arxivləşdirildi.';invalidate();onChanged();await loadAccounts();await loadHistory()});if(connected()){$('vgcArchive').disabled=!$('vgcHistory').querySelector('[data-vgc-archive]:checked');$('vgcArchiveBatch').disabled=!historyBatch||!historyRows.some(x=>['approved','pending'].includes(x.status));}}
 $('vgcArchive').onclick=()=>archive([...$('vgcHistory').querySelectorAll('[data-vgc-archive]:checked')].map(x=>x.dataset.vgcArchive));
 $('vgcArchiveBatch').onclick=()=>archive(historyRows.filter(x=>['approved','pending'].includes(x.status)).map(x=>x.listing_id));
 $('vgcPublish').onclick=async()=>{
   if(loading||!ready.length||!$('vgcConfirm').checked)return;const myRev=rev;
   if(!await confirm(ready.length+' həqiqi satış elanını ictimai yayımlayaq?')||!connected()||myRev!==rev)return;
   const rows=ready.slice(),files=new Map(selectedFiles),batch=crypto.randomUUID();ready=[];busyUI(true);
   let attempted=false,success=false,paths=[],uploaded=[],failure=null;
   try{await lock(async()=>{
     try{
       await rpc(sb,'vg_catalog_v7_preflight',{p_rows:rows.map(payload)});
       let i=0,total=rows.reduce((n,r)=>n+r.images.length,0);
       for(const r of rows){const ids=[];for(const name of r.images){
        $('vgcProgress').textContent='Şəkil '+(++i)+' / '+total+' · '+r.brand+' '+r.model;
        const img=await db.prepareImage(files.get(name),{maxWidth:1800,maxHeight:1800,quality:.90,maxBytes:4000000});
        const up=await db.upload('elan-images',me.id,img,'listings');if(up?.path)paths.push(up.path);
        const mid=up?.mediaId||String(up?.path||'').replace(/^r2:/,'');
        if(!UUID.test(mid)||up?.url!==R2+mid)throw Error('Worker media cavabı yanlışdır.');
        ids.push(mid);
       }uploaded.push({...payload(r),media_ids:ids})}
       $('vgcProgress').textContent='Supabase tranzaksiyası…';attempted=true;
       const result=await rpc(sb,'vg_catalog_v7_commit',{p_batch:batch,p_rows:uploaded,p_confirm:true});
       if(result?.count!==rows.length||result?.batch_id!==batch)throw Error('Tranzaksiya cavabı qeyri-müəyyəndir.');
       success=true;
     }catch(e){
       failure=e;
       if(attempted){try{const h=await rpc(sb,'vg_catalog_v7_history',{p_offset:0,p_batch:batch});if(Array.isArray(h)&&h.length===rows.length)success=true}catch{}}
       // Yalnız məlum rollback və ya RPC çağırılmamış halda yeni medianı sil.
       // Şəbəkə nəticəsi qeyri-müəyyəndirsə media qorunur.
       if(!success&&(!attempted||/^[0-9A-Z]{5}$/.test(e.code||'')&&!String(e.code).startsWith('PGRST'))&&paths.length){
         try{const result=await db.removePaths('elan-images',paths);if(result?.error)$('vgcProgress').textContent='Media təmizləmə təsdiqlənmədi: '+result.error.message}catch{}
       }
     }
     if(success){$('vgcResult').textContent='Paket uğurla yayımlandı. Aşağıdakı tarixçədən elanlara baxın.';$('vgcProgress').textContent=rows.length+' elan yayımlandı.';historyBatch=batch;offset=0;onChanged();await loadAccounts();await loadHistory()}
     else { $('vgcProgress').textContent='İdxal tamamlanmadı: '+(failure?.message||'Naməlum xəta')+(attempted?' · Paket: '+batch+' · Tarixçəni yoxlayın.':'');if(attempted){historyBatch=batch;offset=0;await loadHistory()}throw failure||Error('İdxal tamamlanmadı')}
   })}finally{if(connected()){busyUI(false);$('vgcConfirm').checked=false;$('vgcPublish').disabled=true;$('vgcKpiReady').textContent='0';selectedFiles.clear();if(success)revoke()} }
 };
 refreshCountries();refreshBrands();loadAccounts();loadHistory();
}
window.avStudioCatalog={mount,version:VERSION,validate,assign,payload,supported,capacity};
})();
