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
async function load(){
 const host=$('#vgServiceAdmin');if(!host)return;const token=++seq;
 host.innerHTML='<div class="section-head"><div><h3>Xidmət qiymətləri</h3><p class="muted small">Profil paketləri aylıq, elanlar 1, 3 və 5 günlükdür. Qiymət balans valyutasına uyğun seçilir.</p></div></div><div class="admin-toolbar"><label>Valyuta <input id="vgPriceCurrency" class="search-input" value="'+esc(cur)+'" maxlength="3" style="width:90px"></label><button type="button" class="btn btn-outline btn-sm" id="vgCurrencyLoad">Göstər</button></div><div id="vgPricesGrid" class="vg-admin-price-grid" aria-live="polite">Yüklənir…</div>';
 $('#vgCurrencyLoad').onclick=()=>{const v=$('#vgPriceCurrency').value.trim().toUpperCase();if(!/^[A-Z]{3}$/.test(v)||v==='AMD'){notify('ISO 4217 valyuta kodunu daxil edin.',true);return}cur=v;load()};
 const {data,error}=await sb.from('vg_service_prices').select('*').eq('currency',cur);if(token!==seq)return;
 const grid=$('#vgPricesGrid');if(error){grid.textContent=error.message;return}
 const map=new Map((data||[]).map(x=>[x.service+':'+x.days,x]));
 grid.innerHTML=services.map(([service,days,label])=>{const item=map.get(service+':'+days);return '<form class="vg-admin-price-card" data-service="'+service+'" data-days="'+days+'"><strong>'+label+' · '+(days===30?'1 ay':days+' gün')+'</strong><label>Qiymət ('+esc(cur)+')<input class="search-input" name="price" type="number" min="0.01" max="999999999999" step=".01" value="'+esc(item?.price??'')+'" placeholder="Təyin edilməyib"></label><label class="check-row"><input name="enabled" type="checkbox" '+(item?.enabled?'checked':'')+'> Satış aktivdir</label><button class="btn btn-outline btn-sm" type="submit"><i class="fa-solid fa-floppy-disk"></i> Saxla</button></form>'}).join('');
 grid.querySelectorAll('form').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('button');btn.disabled=true;try{const price=f.elements.price.value===''?null:Number(f.elements.price.value);if(f.elements.enabled.checked&&(!Number.isFinite(price)||price<=0))throw Error('Aktiv xidmətin qiyməti müsbət olmalıdır.');const r=await sb.from('vg_service_prices').upsert({service:f.dataset.service,days:+f.dataset.days,currency:cur,price,enabled:f.elements.enabled.checked,updated_at:new Date().toISOString()},{onConflict:'service,days,currency'}).select('service').single();if(r.error)throw r.error;notify('Qiymət saxlanıldı.')}catch(e){notify(e.message,true)}finally{btn.disabled=false}});
 verification(token);
}
async function verification(token){
 const host=$('#vgVerificationAdmin');if(!host)return;
 const {data,error}=await sb.from('vg_service_orders').select('id,user_id,amount,currency,created_at').eq('service','verified').eq('status','pending').order('created_at').limit(50);
 if(token!==seq)return;
 if(error){host.textContent=error.message;return}
 const ids=[...new Set((data||[]).map(x=>x.user_id))];let people={};
 if(ids.length){const r=await sb.from('users').select('id,name,surname,email,avatar_url,is_verified').in('id',ids);if(token!==seq)return;if(!r.error)people=Object.fromEntries((r.data||[]).map(u=>[u.id,u]))}
 host.innerHTML='<h3>Mavi tik müraciətləri</h3><p class="muted small">Yalnız şəxsiyyət yoxlandıqdan sonra təsdiqləyin. Məbləğ təsdiq zamanı balansdan tutulur.</p>'+((data||[]).map(r=>'<div class="admin-activity"><div>'+window.avAdminProfile(people[r.user_id],r.user_id)+'<span class="muted">'+esc(r.amount)+' '+esc(r.currency)+'</span></div><div class="action-row"><button class="btn btn-success btn-sm" data-review="'+esc(r.id)+'" data-approve="true">Təsdiqlə</button><button class="btn btn-danger btn-sm" data-review="'+esc(r.id)+'" data-approve="false">Rədd et</button></div></div>').join('')||'<p class="muted">Gözləyən müraciət yoxdur.</p>');
 host.querySelectorAll('[data-review]').forEach(b=>b.onclick=async()=>{if(!await window.avAdminDialog({message:b.dataset.approve==='true'?'Şəxsiyyətin yoxlandığını, razılığın alındığını və məbləğin balansdan tutulmasını təsdiqləyirsiniz?':'Müraciət rədd edilsin?'}))return;b.disabled=true;try{const r=await sb.rpc('vg_review_verification',{p_id:b.dataset.review,p_approve:b.dataset.approve==='true'});if(r.error)throw r.error;notify('Müraciət işlənildi.');verification(token)}catch(e){notify(e.message,true);b.disabled=false}});
}
window.vgAdminPlans={moderation,load};
})();
