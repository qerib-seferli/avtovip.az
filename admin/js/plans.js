/* VelozaGo — qiymət idarəetməsi və moderasiya (yalnız admin). */
(()=>{
'use strict';
const sb=window.avtoDb?.client;if(!sb)return;
const $=s=>document.querySelector(s),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const services=[['vip',30,'VIP profil'],['premium',30,'Premium profil'],['dealer',30,'Diler profili'],['verified',30,'Mavi tik / yoxlama'],...['listing_vip','listing_premium'].flatMap(k=>[1,3,5].map(d=>[k,d,k==='listing_vip'?'VIP elan':'Premium elan']))];
let cur='AZN',seq=0,modSeq=0;
const notify=(m,error=false)=>window.avAdminToast?.(m,error?'error':'success');
async function moderation(){
 const el=$('#vgModeration');if(!el)return;const token=++modSeq;
 const {data,error}=await sb.from('vg_listing_config').select('moderation_enabled').eq('id',1).single();
 if(token!==modSeq)return;
 if(error){el.textContent='Moderasiya ayarı: '+error.message;return}
 el.innerHTML='<div><strong>Elanların təsdiqi</strong><div class="muted tiny">Söndürüləndə yeni elanlar dərhal yayımlanır. Aktiv elanlar dəyişmir.</div></div><label class="check-row"><input type="checkbox" '+(data.moderation_enabled?'checked':'')+'> Moderasiyanı aktivləşdir</label>';
 const input=el.querySelector('input');input.onchange=async()=>{const wanted=input.checked;input.disabled=true;try{if(!await window.avAdminDialog({message:wanted?'Yeni elanlar təsdiq gözləsin?':'Yeni elanlar dərhal yayımlansın?'}))return;const r=await sb.from('vg_listing_config').update({moderation_enabled:wanted}).eq('id',1).select('id').single();if(r.error)throw r.error;notify('Parametr saxlanıldı.')}catch(e){notify(e.message,true)}finally{moderation()}};
}
const icons={vip:'vip-frame.webp',premium:'premium-frame.webp',dealer:'velozago-verified-dealer.webp',verified:'mavi-tik-48x48.svg',listing_vip:'vip-frame.webp',listing_premium:'premium-frame.webp'};
const countryName=cc=>{try{return new Intl.DisplayNames([document.documentElement.lang||'az'],{type:'region'}).of(cc)}catch{return cc}};
let priceOpen=false,priceSearch='',verificationOpen=false,pricesBusy=false,scrollVerification=false,verifyPage=0;
async function allPrices(){
 const rows=[];for(let from=0;;from+=500){const r=await sb.from('vg_service_prices').select('*').order('currency').order('service').order('days').range(from,from+499);if(r.error)throw r.error;rows.push(...r.data);if(r.data.length<500)return rows}
}
async function load(){
 const host=$('#vgServiceAdmin');if(!host)return;const token=++seq;
 if(!host.querySelector('details'))host.innerHTML='<details class="vg-price-accordion"><summary><strong>Xidmət qiymətləri</strong><span>Ölkələr üzrə</span></summary><div id="vgPriceContent"><p class="muted">Profil paketləri aylıq, elanlar 1, 3 və 5 günlükdür. Əsas valyuta hesab açılarkən təyin edilən balans valyutasıdır. Eyni balans valyutası olan bütün ölkələrdə qiymətlər ortaqdır. Yerli valyuta fərqlidirsə, ayrıca göstərilir; əlavə balans valyutaları cədvəlin sonundadır.</p><input id="vgCountrySearch" class="search-input" placeholder="Ölkə, kod, valyuta..." aria-label="Ölkə, kod, valyuta"><div id="vgPricesGrid" class="vg-price-scroll"></div></div></details>';
 const details=host.querySelector('details');details.open=priceOpen;details.ontoggle=()=>{priceOpen=details.open;if(details.open&&!host.dataset.loaded)renderPriceTable(host,token)};
 if(priceOpen&&!host.dataset.loaded)renderPriceTable(host,token);
 verification(token);
}
async function renderPriceTable(host,token){
 if(pricesBusy)return;pricesBusy=true;const grid=$('#vgPricesGrid');grid.textContent='Yüklənir…';
 try{
 const [priceRows,geo,reg]=await Promise.all([allPrices(),sb.from('place_country_prices').select('country_code,currency').order('country_code'),fetch('../assets/data/registration-countries.json').then(r=>r.json())]);if(!host.isConnected||!grid.isConnected)return;
 if(geo.error)throw geo.error;
 const map=new Map(priceRows.map(x=>[x.currency+':'+x.service+':'+x.days,x]));
 const rates=new Map((geo.data||[]).filter(x=>x.country_code!=='AM'&&x.currency!=='AMD').map(x=>[x.country_code,x.currency]));
 const labels=reg[document.documentElement.lang]||reg.az;
 const codes=Object.keys(reg.az).filter(cc=>cc!=='AM');const wallet=await sb.rpc('vg_admin_country_wallet_currencies',{p_codes:codes});if(wallet.error)throw wallet.error;const wallets=new Map(wallet.data.map(x=>[x.country_code,x.currency]));
 const countries=codes.map(cc=>({cc,name:labels[cc]||countryName(cc),currency:wallets.get(cc)||'USD',local:rates.get(cc)})).sort((a,b)=>a.name.localeCompare(b.name,document.documentElement.lang||'az'));
 const seen=new Set(countries.map(c=>c.currency));[...new Set([...rates.values(),...priceRows.map(p=>p.currency)])].sort().forEach(currency=>{if(!seen.has(currency)&&currency!=='AMD'){countries.push({cc:'',name:'Əlavə balans valyutası',currency});seen.add(currency)}});
 const flag=cc=>cc?'<svg width="24" height="16" class="vg-country-flag" aria-hidden="true"><use href="../assets/img/flags/countries.svg#'+esc(cc)+'"/></svg>':'';
 const key=(c,k,d)=>c+':'+k+':'+d;
 grid.innerHTML='<table class="vg-price-table"><thead><tr><th>Ölkə / valyuta</th>'+services.map(([k,d,l])=>'<th><img src="../assets/img/identity/'+icons[k]+'" alt=""><span>'+esc(l)+'</span><small>'+(d===30?'1 ay':d+' gün')+'</small></th>').join('')+'<th>Əməliyyat</th></tr></thead><tbody>'+countries.map(({cc,name,currency,local})=>'<tr data-country="'+esc(cc)+'" data-currency="'+esc(currency)+'" data-search="'+esc((name+' '+cc+' '+currency+' '+(local||'')).toLocaleLowerCase())+'"><th>'+flag(cc)+'<span>'+esc(name)+'<small>'+esc(cc)+' · <b>'+esc(currency)+'</b>'+(local&&local!==currency?' · Yerli: '+esc(local):'')+'</small></span></th>'+services.map(([k,d,l])=>{const item=map.get(key(currency,k,d));return '<td data-price-cell data-service="'+k+'" data-days="'+d+'"><input type="number" step=".01" min=".01" max="999999999999" aria-label="'+esc(name+' '+l+' '+d+' qiymət')+'" placeholder="—" value="'+esc(item?.price??'')+'"><label><input type="checkbox" '+(item?.enabled?'checked':'')+' aria-label="'+esc(name+' '+l+' satış')+'"> Aktiv</label></td>'}).join('')+'<td><button type="button" class="btn btn-outline btn-sm" data-save-country>Saxla</button></td></tr>').join('')+'</tbody></table>';
 const search=$('#vgCountrySearch');search.value=priceSearch;const filter=()=>{priceSearch=search.value;const q=priceSearch.trim().toLocaleLowerCase();grid.querySelectorAll('tbody tr').forEach(tr=>tr.hidden=!tr.dataset.search.includes(q))};search.oninput=filter;filter();
 // Valyutası ortaq olan sətirlər eyni qaralamanı göstərir, yalnız həmin valyuta saxlanır.
 function peers(row){return [...grid.querySelectorAll('tbody tr')].filter(r=>r.dataset.currency===row.dataset.currency)}
 grid.oninput=e=>{const cell=e.target.closest('[data-price-cell]');if(!cell)return;const row=cell.closest('tr'),idx=[...row.querySelectorAll('[data-price-cell]')].indexOf(cell);for(const other of peers(row)){if(other===row)continue;const dest=other.querySelectorAll('[data-price-cell]')[idx];if(e.target.type==='checkbox')dest.querySelector('[type=checkbox]').checked=e.target.checked;else dest.querySelector('[type=number]').value=e.target.value}for(const r of peers(row))r.classList.add('vg-price-dirty')};
 grid.onclick=async e=>{const b=e.target.closest('[data-save-country]');if(!b||b.disabled)return;const row=b.closest('tr'),currency=row.dataset.currency,group=peers(row),buttons=group.flatMap(r=>[...r.querySelectorAll('button,input')]);buttons.forEach(x=>x.disabled=true);try{
 const updates=[...row.querySelectorAll('[data-price-cell]')].map(cell=>{const inp=cell.querySelector('[type=number]'),price=inp.value===''?null:Number(inp.value),enabled=cell.querySelector('[type=checkbox]').checked;if((price!==null&&(!Number.isFinite(price)||price<=0||price>999999999999||Math.abs(price*100-Math.round(price*100))>0.001))||(enabled&&!(price>0)))throw Error('Aktiv xidmətin qiyməti müsbət olmalıdır.');return {service:cell.dataset.service,days:+cell.dataset.days,currency,price,enabled,updated_at:new Date().toISOString()}}).filter(x=>{const old=map.get(key(currency,x.service,x.days));return old?Number(old.price)!==Number(x.price)||old.enabled!==x.enabled:x.price!==null||x.enabled});
 if(!updates.length){notify('Dəyişiklik yoxdur.');group.forEach(r=>r.classList.remove('vg-price-dirty'));return}
 const r=await sb.from('vg_service_prices').upsert(updates,{onConflict:'service,days,currency'}).select('*');if(r.error)throw r.error;for(const x of r.data||[])map.set(key(currency,x.service,x.days),x);group.forEach(r=>r.classList.remove('vg-price-dirty'));notify(currency+' qiymətləri saxlanıldı.');
 }catch(err){notify(err.message,true)}finally{buttons.forEach(x=>x.disabled=false)}};
 host.dataset.loaded='1';
 }catch(e){grid.textContent=e.message;const retry=document.createElement('button');retry.textContent='Yenidən cəhd et';retry.onclick=()=>renderPriceTable(host,seq);grid.append(retry)}finally{pricesBusy=false}
}
async function verification(token){
 const host=$('#vgVerificationAdmin');if(!host)return;
 const {data,error,count}=await sb.from('vg_service_orders').select('id,user_id,amount,currency,created_at',{count:'exact'}).eq('service','verified').eq('status','pending').order('created_at').order('id').range(verifyPage*50,verifyPage*50+49);
 if(token!==seq)return;
 if(error){host.textContent=error.message;return}
 if(verifyPage>0&&!data?.length){verifyPage--;return verification(token)}
 const ids=[...new Set((data||[]).map(x=>x.user_id))];let people={};
 if(ids.length){const r=await sb.from('users').select('id,name,surname,email,avatar_url,is_verified,membership_tier,membership_expires_at,vg_verified_until,vg_dealer_verified,vg_seller_verified').in('id',ids);if(token!==seq)return;if(!r.error)people=Object.fromEntries((r.data||[]).map(u=>[u.id,u]))}
 host.innerHTML='<details class="vg-verify-accordion" '+(verificationOpen?'open':'')+'><summary><strong><img src="../assets/img/identity/mavi-tik-32x32.svg" alt=""> Mavi tik müraciətləri</strong><b class="vg-request-count">'+(count??0)+'</b></summary><p class="muted small">Yalnız şəxsiyyət yoxlandıqdan sonra təsdiqləyin. Məbləğ təsdiq zamanı balansdan tutulur.</p>'+((data||[]).map(r=>'<div class="admin-activity"><div>'+window.avAdminProfile(people[r.user_id],r.user_id)+'<span class="muted">'+esc(r.amount)+' '+esc(r.currency)+'</span></div><div class="action-row"><button class="btn btn-success btn-sm" data-review="'+esc(r.id)+'" data-approve="true">Təsdiqlə</button><button class="btn btn-danger btn-sm" data-review="'+esc(r.id)+'" data-approve="false">Rədd et</button></div></div>').join('')||'<p class="muted">Gözləyən müraciət yoxdur.</p>')+'<div class="admin-pager"><span>'+(count?verifyPage*50+1:0)+'–'+Math.min((verifyPage+1)*50,count||0)+' / '+(count||0)+'</span><div><button class="btn btn-outline btn-sm" data-verify-prev '+(!verifyPage?'disabled':'')+'>Əvvəlki</button><button class="btn btn-outline btn-sm" data-verify-next '+((verifyPage+1)*50>=(count||0)?'disabled':'')+'>Növbəti</button></div></div></details>';const details=host.querySelector('details');details.ontoggle=e=>verificationOpen=e.target.open;host.querySelector('[data-verify-prev]').onclick=()=>{verifyPage--;verification(token)};host.querySelector('[data-verify-next]').onclick=()=>{verifyPage++;verification(token)};if(scrollVerification){scrollVerification=false;details.open=true;details.scrollIntoView({block:'start'})}
 host.querySelectorAll('[data-review]').forEach(b=>b.onclick=async()=>{if(!await window.avAdminDialog({message:b.dataset.approve==='true'?'Şəxsiyyətin yoxlandığını, razılığın alındığını və məbləğin balansdan tutulmasını təsdiqləyirsiniz?':'Müraciət rədd edilsin?'}))return;b.disabled=true;try{const r=await sb.rpc('vg_review_verification',{p_id:b.dataset.review,p_approve:b.dataset.approve==='true'});if(r.error)throw r.error;notify('Müraciət işlənildi.');verification(seq)}catch(e){notify(e.message,true);b.disabled=false}});
}
window.vgAdminPlans={moderation,load,verification:()=>verification(seq),openVerification:()=>{verificationOpen=true;const d=$('#vgVerificationAdmin details');if(d){d.open=true;d.scrollIntoView({block:'start'})}else scrollVerification=true}};
})();
