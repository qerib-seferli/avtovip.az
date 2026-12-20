(()=>{
 const root=document.querySelector('#settingsPolicies');if(!root)return;
 const words={
 ar:['سياسة الخصوصية','شروط الاستخدام','خصوصية الملف الشخصي','حساب خاص','إظهار رقم هاتفي','إظهار رقم واتساب','السماح بالرسائل الخاصة','إظهار موقعي','إظهار النبذة','إظهار عنواني','يرى الملف الخاص من يتابعون بعضهم فقط. يبقى الاسم والصورة وأعداد المتابعين والمتابَعين ظاهرة. إخفاء رقم الهاتف يخفي رقم واتساب المطابق أيضًا.','تعذر التحقق من الإعدادات. حاول مجددًا.'],
 az:['Məxfilik siyasəti','İstifadə şərtləri','Profilin məxfiliyi','Gizli hesab','Telefon nömrəmi göstər','WhatsApp nömrəmi göstər','Şəxsi mesaj qəbul et','Məkanımı göstər','Haqqımda bölməsini göstər','Ünvanımı göstər','Gizli profili yalnız bir-birini izləyənlər görür. Ad, soyad, şəkil və izləmə sayları açıq qalır. Telefonu gizlətsəniz, eyni nömrə WhatsApp-da da gizlənir.','Ayarları yoxlamaq mümkün olmadı. Yenidən cəhd edin.'],
 en:['Privacy policy','Terms of service','Profile privacy','Private account','Show phone number','Show WhatsApp number','Allow direct messages','Show location','Show bio','Show address','Only mutual followers can see a private profile. Name, photo and follow counts stay visible. Hiding a number also hides it on WhatsApp.','Could not verify settings. Try again.'],
 ru:['Политика конфиденциальности','Условия использования','Приватность профиля','Закрытый аккаунт','Показывать телефон','Показывать WhatsApp','Принимать личные сообщения','Показывать местоположение','Показывать «О себе»','Показывать адрес','Закрытый профиль доступен только взаимным подписчикам. Имя, фото и счётчики подписок остаются видны. Скрытый номер скрывается и в WhatsApp.','Не удалось проверить настройки. Повторите попытку.'],
 tr:['Gizlilik politikası','Kullanım koşulları','Profil gizliliği','Gizli hesap','Telefon numaramı göster','WhatsApp numaramı göster','Özel mesajlara izin ver','Konumumu göster','Biyografimi göster','Adresimi göster','Gizli profili yalnızca karşılıklı takipçiler görür. Ad, fotoğraf ve takip sayıları görünür kalır. Gizlenen numara WhatsApp’ta da gizlenir.','Ayarlar doğrulanamadı. Tekrar deneyin.'],
 ka:['კონფიდენციალურობის პოლიტიკა','გამოყენების პირობები','პროფილის კონფიდენციალურობა','დახურული ანგარიში','ტელეფონის ჩვენება','WhatsApp ნომრის ჩვენება','პირადი შეტყობინებების მიღება','მდებარეობის ჩვენება','ბიოგრაფიის ჩვენება','მისამართის ჩვენება','დახურულ პროფილს მხოლოდ ორმხრივი მიმდევრები ხედავენ. სახელი, ფოტო და რაოდენობები ჩანს. დამალული ნომერი WhatsApp-შიც იმალება.','პარამეტრები ვერ გადამოწმდა. სცადეთ ხელახლა.']
 };
 const fields=['locked','calls','wa','dm','geo','about','street','mentions','receipts','show_presence'];
 const box=document.createElement('details');box.className='panel panel-pad vg-setting-collapse';box.open=false;root.before(box);
 const css=document.createElement('style');
 css.textContent=`
 .panel:has(>#settingsLang),.panel:has(#settingsLang){display:grid!important;grid-template-columns:1fr 1fr .88fr!important;gap:6px;align-items:end}
 .panel:has(#settingsLang) .field{margin:0!important;min-width:0}
 .field:has(#settingsLang) .av-select-btn,.field:has(#settingsTheme) .av-select-btn{min-width:0;width:100%;white-space:normal;font-size:13px}
 .av-setting{display:flex!important;justify-content:space-between;align-items:center;gap:12px;min-height:48px;padding:6px 0;border-bottom:1px solid #8883;color:inherit;font-size:14px;text-decoration:none;cursor:pointer}
 .av-setting input[type=checkbox]{appearance:none;flex:0 0 44px;width:44px;height:26px!important;min-height:0!important;border-radius:20px;padding:3px!important;box-sizing:border-box;border:none;background:#737b87;cursor:pointer;margin:0}
 .av-setting input:checked{background:#ba1426!important}
 .av-setting input:before{content:'';display:block;width:20px;height:20px;border-radius:50%;background:white;transition:transform .18s}
 .av-setting input:checked:before{transform:translateX(18px)}
 #avShareMe{min-width:0!important;min-height:36px;white-space:normal!important;font-size:clamp(10px,2.8vw,13px);padding:3px!important;line-height:1.15;overflow-wrap:anywhere}
 @media(max-width:500px){body .panel:has(#settingsLang) :is(.av-select-btn,select,#avShareMe){font-size:11px!important;height:39px!important;padding:3px 4px!important;min-width:0!important;max-width:100%;overflow:hidden;text-overflow:ellipsis}}
 .av-setting input:disabled{opacity:.6}
 `;document.head.append(css);
 let state,uid,busy=false,failed=false;
 function draw(){
 const w=words[document.documentElement.lang]||words.az;
 if(!document.querySelector('#avShareMe')){
 const b=document.createElement('button');b.id='avShareMe';b.className='btn btn-outline';b.type='button';b.style.width='100%';b.onclick=avQR;document.querySelector('#settingsLang').closest('.panel').append(b)}
 document.querySelector('#avShareMe').textContent=avWord(2);
 root.removeAttribute('aria-labelledby');
 root.innerHTML=['privacy','terms'].map((k,i)=>'<a class="av-setting" href="'+k+'.html">'+w[i]+'<i class="fa-solid fa-angle-right"></i></a>').join('');
 box.innerHTML='<summary>'+w[2]+'</summary><p class="muted small">'+w[10]+'</p>'+(state?fields.map((k,i)=>'<label class="av-setting">'+(i<7?w[i+3]:i===9?({ar:'إظهار حالة الاتصال وآخر ظهور',az:'Onlayn statusumu və son görülmə vaxtımı göstər',en:'Show my online status and last seen',ru:'Показывать статус в сети и время последнего посещения',tr:'Çevrimiçi durumumu ve son görülmemi göster',ka:'ონლაინ სტატუსისა და ბოლო აქტივობის ჩვენება'}[document.documentElement.lang]||'Online'):avWord(i-7))+'<input role="switch" type="checkbox" name="'+k+'" '+(state[k]?'checked ':'')+(busy?'disabled':'')+'></label>').join(''):'')+'<div role="status">'+(failed?'<button class="btn btn-outline" type="button">'+w[11]+'</button>':!state?'…':'')+'</div>';
 box.querySelector('button')?.addEventListener('click',load);
 }
 const db=window.avtoDb.client;
 async function load(){
 try{
 const u=await avtoDb.getUser();if(!u){box.hidden=true;return}uid=u.id;
 const r=await db.from('av_preferences').select('*').eq('user_id',uid).maybeSingle();
 if(r.error)throw r.error;
 state=r.data||{locked:false,calls:true,wa:true,dm:true,geo:true,about:true,street:false,mentions:true,receipts:true,show_presence:true};failed=false;
 }catch{failed=true;state=null} draw()
 }
 box.onchange=async e=>{
 if(!state||busy)return;const {name,checked}=e.target;busy=true;
 box.querySelectorAll('input').forEach(x=>x.disabled=true);
 try{
 const r=await db.from('av_preferences').upsert({user_id:uid,[name]:checked},{onConflict:'user_id'}).select('*').single();
 if(r.error||!r.data)throw Error();state=r.data;failed=false;if(name==='show_presence'&&checked)window.vgHeartbeat?.()
 }catch{failed=true;state=null}finally{busy=false;draw();box.querySelector('[name="'+name+'"]')?.focus({preventScroll:true})}
 };
 draw();load();window.addEventListener('avtovip:language',draw);
})();
