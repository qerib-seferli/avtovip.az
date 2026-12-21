/* VelozaGo – profil paketləri və elan irəlilətməsi */
(()=>{'use strict';
const db=window.avtoDb,sb=db.client;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const verifyNotice='Şəxsiyyət təsdiqləndikdən sonra mavi tik aktivləşir. Məbləğ yalnız admin təsdiqləyəndə balansdan tutulur.';
const verifyNotices={az:verifyNotice,en:'Your verified badge is activated after your identity is confirmed. Your balance is charged only when an admin approves the request.',ru:'Синяя галочка активируется после подтверждения личности. Сумма списывается с баланса только после одобрения администратором.',tr:'Kimliğiniz doğrulandıktan sonra mavi tik etkinleşir. Ücret yalnızca yönetici onayladığında bakiyenizden düşülür.',ka:'ლურჯი ნიშანი გააქტიურდება პირადობის დადასტურების შემდეგ. თანხა ბალანსიდან მხოლოდ ადმინისტრატორის თანხმობის შემდეგ ჩამოიჭრება.',de:'Das blaue Abzeichen wird nach der Identitätsprüfung aktiviert. Der Betrag wird erst nach Freigabe durch die Administration vom Guthaben abgezogen.',ar:'يتم تفعيل الشارة الزرقاء بعد التحقق من الهوية. يُخصم المبلغ من الرصيد فقط بعد موافقة المسؤول.',fr:'Le badge bleu est activé après vérification de votre identité. Le montant est débité uniquement après approbation par un administrateur.'};
const t=s=>{const v=window.VG?.t?.(s)||s;if(v!==s)return v;if(s===verifyNotice)return verifyNotices[window.VG?.code||document.documentElement.lang]||verifyNotices.en;return v};
const iconFiles={vip:'vip-frame.webp',premium:'premium-frame.webp',dealer:'velozago-verified-dealer.webp',verified:'mavi-tik-48x48.svg',listing_vip:'vip-frame.webp',listing_premium:'premium-frame.webp'};
const icon=(k,cls='vg-plan-icon')=>iconFiles[k]?'<img class="'+cls+'" src="assets/img/identity/'+iconFiles[k]+'" alt="">':'';
const boostWords={af:'Bevorder',ar:'روّج',as:'প্ৰচাৰ কৰক',az:'Yüksəlt',be:'Прасунуць',bg:'Промотирай',bn:'প্রচার করুন',bs:'Promoviši',ca:'Promociona',cs:'Propagovat',cy:'Hyrwyddo',da:'Fremhæv',de:'Hervorheben',el:'Προώθηση',en:'Boost',es:'Promocionar',et:'Tõsta esile',eu:'Sustatu',fa:'ارتقا',fi:'Korosta',fj:'Laveta',fr:'Promouvoir',ga:'Cuir chun cinn',gl:'Promocionar',gu:'પ્રચાર કરો',ha:'Tallata',he:'קידום',hr:'Promoviraj',ht:'Ankouraje',hu:'Kiemelés',id:'Promosikan',ig:'Kwalite',is:'Kynna',it:'Promuovi',ka:'წინ წამოწევა',kk:'Жылжыту',km:'ផ្សព្វផ្សាយ',kn:'ಪ್ರಚಾರ ಮಾಡಿ',ko:'홍보하기',ku:'Bilind bike',ky:'Жылдыруу',lb:'Promovéieren',lo:'ໂປຣໂມດ',lt:'Iškelti',lv:'Izcelšana',mi:'Whakatairanga',mk:'Промовирај',mn:'Дэвшүүлэх',ms:'Promosikan',mt:'Ippromwovi',my:'မြှင့်တင်ရန်',ne:'प्रवर्द्धन गर्नुहोस्',nl:'Promoten',no:'Fremhev',pl:'Promuj',ps:'ترویج',pt:'Promover',ro:'Promovează',ru:'Продвинуть',sd:'واڌارو',si:'ප්‍රවර්ධනය',sk:'Propagovať',sl:'Promoviraj',sm:'Fa‘alauiloa',so:'Kor u qaad',sq:'Promovo',sr:'Промовиши',sv:'Framhäv',sw:'Tangaza',ta:'விளம்பரப்படுத்து',tg:'Пешбарӣ',th:'โปรโมต',tk:'Öňe çykar',tl:'I-promote',tr:'Yükselt',tt:'Күтәрү',uk:'Просунути',ur:'فروغ دیں',uz:'Ko‘tarish',vi:'Đẩy tin',xh:'Nyusa',zu:'Phakamisa'};
const boostLabel=()=>boostWords[window.VG?.code||document.documentElement.lang]||boostWords.en;
const names={vip:'VIP',premium:'Premium',dealer:'Diler',verified:'Mavi tik',listing_vip:'VIP elan',listing_premium:'Premium elan'};
const currency=u=>u.wallet_currency||u.preferred_currency||'AZN';
const cash=(n,c)=>Number(n).toLocaleString(document.documentElement.lang||'az',{style:'currency',currency:c});
const date=v=>v?new Date(v).toLocaleDateString(document.documentElement.lang||'az'):'';
const active=(x,k)=>x['is_'+k]&&(!x[k+'_until']||Date.parse(x[k+'_until'])>Date.now());
const promotionMark=k=>'<span class="vg-promo-mark vg-promo-'+k+'" role="img" aria-label="'+(k==='vip'?'VIP':'Premium')+'" title="'+(k==='vip'?'VIP':'Premium')+'">'+icon(k,'vg-promo-img')+'</span>';
const soldStamp=()=>'<span class="vg-public-sold-stamp"><b>'+esc(({az:'SATILDI',en:'SOLD',ru:'ПРОДАНО',tr:'SATILDI',ka:'გაყიდულია'})[window.VG?.code||document.documentElement.lang]||'SOLD')+'</b></span>';
const listingTag=(x,pin=false)=>String(x.status||'').toLowerCase()==='sold'?'':'<span class="vg-listing-tags">'+(active(x,'premium')?promotionMark('premium'):active(x,'vip')?promotionMark('vip'):'')+(pin?'<i class="fa-solid fa-thumbtack vg-pinned-icon" aria-label="Sancaqlanıb"></i>':'')+(x.vg_limit_hidden?'<b class="vg-limit-hidden">Paket limitinə görə gizli</b>':'')+(x.status==='pending'?'<b>'+t('Yoxlanılır')+'</b>':x.status==='rejected'?'<b>'+t('Rədd edilib')+'</b>':'')+'</span>';
async function extras(id){const r=await sb.rpc('vg_profile_extras',{p_user:id});return r.data||{}}
function identityExtras(u,e){if(u.membership_tier==='dealer')return '<section class="panel panel-pad vg-showroom"><div class="vg-showroom-head">'+(e.dealer_verified?'<img src="assets/img/identity/velozago-verified-dealer.webp" alt="Təsdiqlənmiş diler">':'')+'<div><strong>'+esc(e.dealer_name||[u.name,u.surname].filter(Boolean).join(' '))+'</strong><p class="muted">'+esc(e.dealer_hours||'')+'</p></div></div><div class="vg-dealer-metrics"><div><b>'+Number(e.active_listings||0)+'</b><span>'+t('Aktiv elan')+'</span></div><div><b>'+Number(e.sold_listings||0)+'</b><span>'+t('Satılıb')+'</span></div></div></section>';if(u.membership_tier==='premium'&&e.seller_verified)return '<section class="panel panel-pad vg-verified-seller"><i class="fa-solid fa-circle-check"></i> '+t('Təsdiqlənmiş satıcı')+'</section>';return ''}
const cats=[['','Hamısı'],['car','Avtomobil'],['motorcycle','Motosiklet'],['watercraft','Su nəqliyyatı'],['aircraft','Hava nəqliyyatı'],['agriculture','Kənd təsərrüfatı'],['construction','İnşaat texnikası'],['commercial','Kommersiya'],['caravan','Karavan və digər']];
function filters(host,change){host.classList.add('vg-category-filters');host.innerHTML=cats.map(([k,v],i)=>'<button type="button" class="btn btn-outline btn-sm '+(!i?'active':'')+'" data-vg-cat="'+k+'">'+esc(t(v))+'</button>').join('');host.onclick=e=>{const b=e.target.closest('[data-vg-cat]');if(!b)return;host.querySelectorAll('button').forEach(n=>n.classList.toggle('active',n===b));change(b.dataset.vgCat)}}
async function prices(u){const c=currency(u),r=await sb.from('vg_service_prices').select('*').eq('currency',c);if(r.error)throw r.error;const all=[...['vip','premium','dealer','verified'].map(k=>[k,30]),...[1,3,5].flatMap(d=>[['listing_vip',d],['listing_premium',d]])];return all.map(([service,days])=>(r.data||[]).find(x=>x.service===service&&x.days===days)||{service,days,currency:c,price:null,enabled:false})}
function card(p){return '<button type="button" class="vg-plan-card vg-'+esc(p.service)+'" data-vg-buy="'+esc(p.service)+':'+p.days+'" '+(!p.enabled?'disabled':'')+'>'+icon(p.service)+'<strong>'+esc(t(names[p.service]||p.service))+'</strong>'+ (['vip','premium','dealer'].includes(p.service)?'<span>'+ (p.service==='vip'?'8 elan':p.service==='premium'?'20 elan':'Limitsiz elan')+'</span>':'')+'<span>'+ (p.days===30?t('1 ay'):p.days+' '+t('gün'))+'</span><b>'+ (p.permanent?'Müddətsiz təsdiqlənib':p.enabled?esc(cash(p.price,p.currency)):t('Aktiv deyil'))+'</b></button>'}
function confirmPurchase(p,renew){return new Promise(resolve=>{const d=document.createElement('dialog');d.className='vg-plan-dialog vg-purchase-confirm';const verification=p.service==='verified';d.innerHTML=icon(p.service)+'<h3>'+esc(t(names[p.service]))+'</h3><p class="vg-purchase-amount">'+esc(cash(p.price,p.currency))+'</p><p>'+esc(verification?t(verifyNotice):t('Təsdiq edirsiniz?'))+'</p>'+(renew?'<p>'+t('Aylıq avtomatik yenilənmə')+'</p>':'')+'<div class="vg-purchase-actions"><button type="button" class="btn btn-outline" data-cancel>'+t('Ləğv et')+'</button><button type="button" class="btn" data-confirm>'+t(verification?'Müraciət et':'Təsdiq et')+'</button></div>';let yes=false;d.querySelector('[data-cancel]').onclick=()=>d.close();d.querySelector('[data-confirm]').onclick=()=>{yes=true;d.close()};d.onclose=()=>{d.remove();resolve(yes)};document.body.append(d);d.showModal()})}
let busy=false;
async function purchase(p,u,id,renew){if(busy||!p?.enabled)return false;const key='vg-purchase:'+u.id+':'+p.service+':'+p.days+':'+(id||'')+':'+p.price+':'+renew;
busy=true;try{if(!await confirmPurchase(p,renew))return false;
const request=sessionStorage.getItem(key)||crypto.randomUUID();sessionStorage.setItem(key,request);const r=await sb.rpc('vg_buy_service',{p_id:request,p_service:p.service,p_days:p.days,p_target:id||null,p_currency:p.currency,p_price:p.price,p_renew:!!renew});if(r.error){if(r.error.code&&r.error.code!=='FETCH_ERROR')sessionStorage.removeItem(key);throw r.error}sessionStorage.removeItem(key);if(!['paid','pending'].includes(r.data?.status)){await window.VGNotice(t('Müraciət aktivləşdirilməyib.'),{kind:'error'});return false}await window.VGNotice(r.data?.status==='pending'?t('Təsdiq sorğusu göndərildi. Ödəniş yalnız təsdiqdən sonra çıxılacaq.'):t('Xidmət aktivləşdirildi.'),{kind:'success'});return true}catch(e){await window.VGNotice(e.message||t('Əməliyyat yoxlanmalıdır.'),{kind:'error'});return false}finally{busy=false}}
async function promote(u,id,onDone){const dlg=document.createElement('dialog');dlg.className='vg-plan-dialog';dlg.innerHTML='<h3>'+boostLabel()+'</h3><div class="vg-plan-grid"></div><button type="button" class="btn btn-outline" data-close>'+t('Bağla')+'</button>';document.body.append(dlg);dlg.onclose=()=>dlg.remove();dlg.querySelector('[data-close]').onclick=()=>dlg.close();dlg.showModal();try{const rows=(await prices(u)).filter(x=>x.service.startsWith('listing_'));const g=dlg.querySelector('.vg-plan-grid');g.innerHTML=rows.map(card).join('')||t('Bu valyutada xidmət aktiv deyil.');g.onclick=async e=>{const b=e.target.closest('[data-vg-buy]');if(!b)return;const p=rows.find(x=>x.service+':'+x.days===b.dataset.vgBuy);b.disabled=true;try{if(await purchase(p,u,id,false)){dlg.close();await onDone?.()}}finally{b.disabled=false}}}catch(e){dlg.querySelector('.vg-plan-grid').textContent=e.message}}
// Satılmış elan barədə ictimai profil bildirişi.
const soldNotice=()=>({az:'Bu elan satılıb, artıq satışda deyil.',en:'This listing has been sold and is no longer available.',ru:'Товар по этому объявлению продан.',tr:'Bu ilan satıldı ve artık satışta değil.',ka:'განცხადება გაყიდულია და აღარ არის ხელმისაწვდომი.',de:'Dieses Angebot wurde verkauft und ist nicht mehr verfügbar.',ar:'تم بيع هذا الإعلان ولم يعد متاحًا.'})[window.VG?.code||document.documentElement.lang]||'This listing has been sold and is no longer available.';
// Satılmış elana keçid əvəzinə saytın öz xəbərdarlığı.
function showSoldNotice(){
 const existing=document.querySelector('.vg-sold-dialog');if(existing)return;
 const lang=window.VG?.code||document.documentElement.lang;
 const [title,close]=({az:['Elan satılıb','Bağla'],en:['Listing sold','Close'],ru:['Объявление продано','Закрыть'],tr:['İlan satıldı','Kapat'],ka:['განცხადება გაყიდულია','დახურვა'],de:['Angebot verkauft','Schließen'],ar:['تم بيع الإعلان','إغلاق']})[lang]||['Listing sold','Close'];
 const dialog=document.createElement('dialog');dialog.className='vg-plan-dialog vg-sold-dialog';dialog.setAttribute('aria-labelledby','vgSoldTitle');
 dialog.innerHTML='<i class="fa-solid fa-circle-check vg-sold-icon" aria-hidden="true"></i><h3 id="vgSoldTitle">'+esc(title)+'</h3><p>'+esc(soldNotice())+'</p><form method="dialog"><button class="btn" autofocus>'+esc(close)+'</button></form>';
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
}
const renewalError=()=>({az:'Yenilənmə seçimini yoxlamaq mümkün olmadı. Səhifəni yeniləyin.',en:'Could not verify renewal settings. Refresh the page.',ru:'Не удалось проверить настройки продления. Обновите страницу.',tr:'Yenileme ayarı doğrulanamadı. Sayfayı yenileyin.',ka:'განახლების პარამეტრი ვერ შემოწმდა. განაახლეთ გვერდი.'})[window.VG?.code||document.documentElement.lang]||'Could not verify renewal settings. Refresh the page.';
const renewalConsent=()=>({az:'İndi balansdan məbləğ tutulmur. Paket müddəti bitəndə göstərilən aylıq qiymət tətbiq ediləcək.',en:'No charge now. The displayed monthly price applies when the plan expires.',ru:'Сейчас списания нет. При окончании пакета применяется указанная месячная цена.',tr:'Şimdi ücret alınmaz. Paket sona erdiğinde gösterilen aylık ücret uygulanır.',ka:'თანხა ახლა არ ჩამოიჭრება. პაკეტის ვადის გასვლისას მითითებული ყოველთვიური ფასი მოქმედებს.'})[window.VG?.code||document.documentElement.lang]||'No charge now. The displayed monthly price applies when the plan expires.';
async function renderFinance(host,u,onDone){
 if(!host)return;
 host.onclick=null;host.innerHTML='<p>'+t('Yüklənir...')+'</p>';
 try{
  const [rows,r,renewal]=await Promise.all([prices(u),sb.from('vg_plan_renewals').select('*').eq('user_id',u.id),sb.rpc('vg_get_membership_renewal')]);
  if(r.error)throw r.error;
  const plans=rows.filter(x=>!x.service.startsWith('listing_'));
  if(u.is_verified&&!u.vg_verified_until){const v=plans.find(x=>x.service==='verified');if(v){v.enabled=false;v.permanent=true}}
  const verifiedState=!renewal.error&&typeof renewal.data==='boolean';
  let checked=verifiedState?renewal.data:false,changing=false;
  host.innerHTML='<p class="muted">'+t('Cari paket')+': '+esc(t(names[u.membership_tier]||'Pulsuz'))+(u.membership_expires_at?' · '+date(u.membership_expires_at):'')+'</p><div class="vg-plan-grid">'+(plans.map(card).join('')||t('Bu valyutada paket aktiv deyil.'))+'</div><label class="check-chip"><input type="checkbox" data-vg-renew '+(checked?'checked ':'')+(!verifiedState?'disabled':'')+'> '+t('Aylıq avtomatik yenilənmə')+'</label><p class="vg-renew-status small" role="status" '+(verifiedState?'hidden':'')+'>'+(!verifiedState?esc(renewalError()):'')+'</p><p class="muted small">'+t('Mavi tik şəxsiyyət təsdiqindən sonra aktivləşdirilir. Balans kifayət etməsə və ya qiymət dəyişsə, avtomatik yenilənmə dayanır.')+'</p>'+
   (r.data||[]).filter(x=>x.enabled).map(x=>'<div class="vg-renew-row"><span>'+esc(t(names[x.service]))+' · '+date(x.expires_at)+'</span><button class="btn btn-outline btn-sm" data-vg-stop="'+esc(x.kind)+'">'+t('Yenilənməni dayandır')+'</button></div>').join('')+
   (u.membership_tier==='dealer'?'<form class="vg-dealer-editor"><label>'+t('Şourum adı')+'<input name="name" maxlength="120" value="'+esc(u.vg_dealer_name||'')+'"></label><label>'+t('İş saatları')+'<input name="hours" maxlength="120" value="'+esc(u.vg_dealer_hours||'')+'"></label><button class="btn btn-sm">'+t('Saxla')+'</button></form>':'');
  const checkbox=host.querySelector('[data-vg-renew]'),status=host.querySelector('.vg-renew-status');
  async function changeRenewal(desired){
   if(changing||busy){checkbox.checked=checked;return}
   const activeMembership=['vip','premium','dealer'].includes(u.membership_tier)&&Date.parse(u.membership_expires_at)>Date.now();
   const p=activeMembership?plans.find(x=>x.service===u.membership_tier):null;
   checkbox.checked=checked;
   if(desired&&activeMembership){
    if(!p?.enabled||!(Number(p.price)>0)){await window.VGNotice(t('Bu valyutada paket aktiv deyil.'),{kind:'error'});return}
    changing=true;checkbox.disabled=true;const ok=await window.VGNotice(t('Aylıq avtomatik yenilənmə')+' · '+t(names[p.service])+'\n'+cash(p.price,p.currency)+' / '+t('1 ay')+' · '+date(u.membership_expires_at)+'\n'+renewalConsent(),{confirm:true});changing=false;checkbox.disabled=false;if(!ok)return;
   }
   changing=true;checkbox.disabled=true;
   const buttons=[...host.querySelectorAll('[data-vg-buy]:not(:disabled),[data-vg-stop]:not(:disabled)')];buttons.forEach(b=>b.disabled=true);
   try{
    const response=await sb.rpc('vg_set_membership_renewal',{p_enabled:desired,p_currency:p?.currency||null,p_price:p?.price??null,p_service:p?.service||null,p_expiry:p?u.membership_expires_at:null});
    if(response.error||typeof response.data!=='boolean')throw response.error||Error(renewalError());
    checked=response.data;checkbox.checked=checked;
    await renderFinance(host,u,onDone);
   }catch(e){
    checkbox.checked=checked;
    status.textContent=e.message||renewalError();status.hidden=false;
    try{const response=await sb.rpc('vg_get_membership_renewal');if(response.error||typeof response.data!=='boolean')throw response.error||Error();checked=response.data;checkbox.checked=checked;checkbox.disabled=false}catch{checkbox.disabled=true;status.textContent=renewalError()}
   }finally{changing=false;buttons.forEach(b=>{if(b.isConnected)b.disabled=false});}
  }
  checkbox.onchange=()=>changeRenewal(checkbox.checked);
  host.onclick=async e=>{
   const b=e.target.closest('[data-vg-buy],[data-vg-stop]');if(!b||changing||busy)return;
   b.disabled=true;
   try{
    if(b.dataset.vgStop){
     if(await window.VGNotice(t('Avtomatik yenilənmə dayandırılsın?'),{confirm:true})){
      if(b.dataset.vgStop==='membership'){await changeRenewal(false)}
      else{const response=await sb.rpc('vg_stop_renewal',{p_kind:b.dataset.vgStop});if(response.error)throw response.error;await onDone?.()}
     }
    }else{
     const p=plans.find(x=>x.service+':'+x.days===b.dataset.vgBuy);
     // Yenilənmə vəziyyəti təsdiqlənməyibsə ödəniş planlaşdırılmır.
     if(await purchase(p,u,null,!checkbox.disabled&&checkbox.checked))await onDone?.()
    }
   }catch(e){await window.VGNotice(e.message,{kind:'error'})}finally{if(b.isConnected)b.disabled=false}
  };
  const form=host.querySelector('form');
  if(form)form.onsubmit=async e=>{e.preventDefault();const d=new FormData(form);const r=await sb.from('users').update({vg_dealer_name:String(d.get('name')).trim(),vg_dealer_hours:String(d.get('hours')).trim()}).eq('id',u.id);if(r.error)await window.VGNotice(r.error.message,{kind:'error'});else await onDone?.()};
 }catch(e){host.textContent=e.message}
}
window.VGPlans={promotionMark,soldStamp,listingTag,extras,identityExtras,filters,promote,renderFinance,icon,boostLabel,soldNotice,showSoldNotice};
})();
