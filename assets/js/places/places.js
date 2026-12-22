import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.11.2/dist/maplibre-gl.mjs';
const db=window.avtoDb,sb=db?.client,$=s=>document.querySelector(s);let map,userPos=null,userMarker=null,watchId=null,places=[],markers=[],destination=null,route=null,navigating=false,wakeLock=null,me=null,profile=null,routeTimer=null,routeAlternatives=[],pendingRestore=null,lastRouteBuild=0,activeSearch='',navFollowPaused=false,deviceHeading=null,orientationBound=false,searchHistoryArmed=false,lastCompassApply=0;
const roadDistanceCache=new Map();let distanceRequestSeq=0, platformPlaces=[],osmPlaces=[],activeCategory='',osmTimer=0,osmSeq=0,osmAbort=null,lastOSMRequest=0;
const osmCache=new Map(),OSM_LIMIT=440,OSM_TTL=6*60*60*1000;let osmBackoff=0,tilePlaces=[],tileRefresh=0,lastTileSignature="",linkedPlaceHandled=false,routeSeq=0,routeAbort=null,offRouteSince=0,offRouteCount=0;
const NAVKEY='avtovip-active-place-navigation-v1',lang=()=>localStorage.getItem('avtovip-lang')||'az';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(m,t='info'){const s=$('#toastStack'),n=document.createElement('div');n.className=`toast ${t}`;n.textContent=m;s.append(n);setTimeout(()=>n.remove(),3500)}
function hav(a,b){const R=6371,p=Math.PI/180,dlat=(b.lat-a.lat)*p,dlon=(b.lng-a.lng)*p,x=Math.sin(dlat/2)**2+Math.cos(a.lat*p)*Math.cos(b.lat*p)*Math.sin(dlon/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
function fmtKm(k){return !Number.isFinite(k)?'':k<1?`${Math.round(k*1000)} m`:`${k.toFixed(k<10?1:0)} km`}
function fmtEta(sec){
 const minutes=Math.max(1,Math.round((Number(sec)||0)/60)),h=Math.floor(minutes/60),m=minutes%60;
 const unit=(value,unit)=>new Intl.NumberFormat(lang(),{style:'unit',unit,unitDisplay:'short'}).format(value);
 return [h&&unit(h,'hour'),m&&unit(m,'minute')].filter(Boolean).join(' ');
}
function categoryName(p){return VG.t((window.AV_PLACE_CATEGORIES||[]).find(x=>x[0]===p.category_key)?.[1]||'Məkan')}
function subName(p){
 const name=p.subcategory;
 if(!name)return categoryName(p);
 const key='place.'+name,value=VG.t(key);return value===key?name:value;
}
const countText=n=>Number(n||0).toLocaleString(lang());
async function countRows(table,placeId){try{const {count,error}=await sb.from(table).select('*',{count:'exact',head:true}).eq('place_id',placeId);return error?null:(count||0)}catch{return null}}
let socialStatsSeq=0;
async function refreshSocialStats(p=destination?.place){if(!p||p.vgDirectory||!sb)return;const seq=++socialStatsSeq;const [likes,comments,saves,shares]=await Promise.all(['place_likes','place_comments','place_saves','place_shares'].map(t=>countRows(t,p.id)));if(seq!==socialStatsSeq||destination?.place?.id!==p.id)return;const vals={placeLike:likes,placeComment:comments,placeSave:saves,placeShare:shares};for(const [id,n] of Object.entries(vals)){const b=$('#'+id);if(!b)continue;let c=b.querySelector('.social-count');if(!c){c=document.createElement('span');c.className='social-count';b.append(c)}c.textContent=n==null?'':countText(n);c.hidden=n==null}}
function isOpen(p){if(p.hours_mode==='24_7')return true;if(!p.open_time||!p.close_time)return null;const d=new Date(),cur=d.getHours()*60+d.getMinutes(),[oh,om]=p.open_time.split(':').map(Number),[ch,cm]=p.close_time.split(':').map(Number),a=oh*60+om,b=ch*60+cm;return b<a?(cur>=a||cur<b):(cur>=a&&cur<b)}
function openMarkup(p){if(p.vgRegional)return 'OurAirports · '+VG.t('Kataloq');if(p.vgOSM)return 'OpenStreetMap · '+VG.t('Kataloq');if(p.vgDirectory)return ({az:'Kataloq',en:'Directory',tr:'Rehber',ru:'Справочник',ka:'კატალოგი'})[document.documentElement.lang]||VG.t('Kataloq');const o=isOpen(p);return o===true?'<span class="place-open">Açıq</span>':o===false?'<span class="place-closed">Bağlı</span>':'<span>İş saatı yoxdur</span>'}
const emojis={auto:'🚘',food:'🍽️',shopping:'🛍️',health:'🏥',beauty:'💇',hotel:'🏨',travel:'🏛️',entertainment:'🎟️',sport:'🏋️',education:'🎓',finance:'🏦',government:'🏢',professional:'💼',tech:'💻',realestate:'🏠',construction:'🏗️',agri:'🌾',logistics:'🚚',energy:'⚡',religion:'🕌',nature:'🌳',other:'📍'};
function markerEl(p){const el=document.createElement('div');el.className='place-marker '+(p.vgDirectory?'directory':isOpen(p)===false?'closed':'open');el.title=p.name;el.innerHTML=`<span class="pm-logo">${p.logo_url?`<img src="${esc(p.logo_url)}" alt="">`:`<i class="fa-solid ${pinIcon(p)}"></i>`}</span>${p.is_verified?'<span class="pm-verified"><i class="fa-solid fa-check"></i></span>':''}`;el.onclick=e=>{e.stopPropagation();selectPlace(p)};return el}
// MapLibre owns the outer element's transform; visual pin CSS stays on the inner element.
function markerHost(pin){const host=document.createElement('div');host.className='av-map-marker-host';host.style.width='0';host.style.height='0';host.style.position='relative';pin.style.position='absolute';pin.style.left='50%';pin.style.bottom='0';pin.style.margin='0';pin.style.translate='-50% 0';host.appendChild(pin);return host}
function renderMarkers(){
 if(!map)return;
 const view=map.getBounds(),center=map.getCenter(),origin=userPos&&view.contains([userPos.lng,userPos.lat])?userPos:{lat:center.lat,lng:center.lng};
 const rows=places.filter(p=>Number.isFinite(+p.longitude)&&Number.isFinite(+p.latitude)&&(!activeCategory||p.category_key===activeCategory)&&view.contains([+p.longitude,+p.latitude]));
 const limit=map.getZoom()<9?180:map.getZoom()<12?260:440;
 const own=rows.filter(p=>!p.vgOSM);
 let external=balancedPlaces(rows.filter(p=>p.vgOSM),origin,OSM_LIMIT);
 if(map.getZoom()<10){const cells=new Set();external=external.filter(p=>{const pos=map.project([+p.longitude,+p.latitude]),id=Math.floor(pos.x/30)+':'+Math.floor(pos.y/30);if(cells.has(id))return false;cells.add(id);return true})}
 external=external.slice(0,Math.max(0,limit-own.length));
 const next=[...own,...external],wanted=new Set(next.map(p=>p.id));
 for(const m of markers)if(!wanted.has(m.id))m.marker.remove();
 markers=markers.filter(m=>wanted.has(m.id));
 const present=new Set(markers.map(m=>m.id));
 for(const p of next){if(present.has(p.id))continue;markers.push({id:p.id,cat:p.category_key,marker:new maplibregl.Marker({element:markerHost(markerEl(p)),anchor:'bottom',offset:[0,0],pitchAlignment:'viewport',rotationAlignment:'viewport'}).setLngLat([+p.longitude,+p.latitude]).addTo(map)})}
}
function updateUserMarker(){if(!map||!userPos)return;if(!userMarker){const el=document.createElement('div');el.className='user-place-marker';el.innerHTML=`<span class="up-photo"><img src="${esc(profile?.avatar_url||'assets/img/brand/icon-192.png')}" alt=""></span>`;userMarker=new maplibregl.Marker({element:markerHost(el),anchor:'bottom',offset:[0,0],pitchAlignment:'viewport',rotationAlignment:'viewport'}).setLngLat([userPos.lng,userPos.lat]).addTo(map)}else userMarker.setLngLat([userPos.lng,userPos.lat])}
async function roadDistances(arr){if(!userPos||!arr.length)return;const missing=arr.filter(p=>!roadDistanceCache.has(p.id)&&Number.isFinite(+p.latitude)&&Number.isFinite(+p.longitude)).slice(0,40);if(!missing.length)return;const seq=++distanceRequestSeq;try{const payload={sources:[{lat:userPos.lat,lon:userPos.lng}],targets:missing.map(p=>({lat:+p.latitude,lon:+p.longitude})),costing:'auto',units:'kilometers'};const r=await fetch('https://valhalla1.openstreetmap.de/sources_to_targets?json='+encodeURIComponent(JSON.stringify(payload)),{headers:{'X-Client-Id':'avtovip.az'}});if(!r.ok)throw Error();const j=await r.json(),row=j.sources_to_targets?.[0]||[];missing.forEach((p,i)=>{const d=Number(row[i]?.distance);if(Number.isFinite(d))roadDistanceCache.set(p.id,d)});if(seq===distanceRequestSeq)renderList(false)}catch{}}
// Məkan adı ilə yanaşı, kataloqdakı həqiqi şəhər/region və ünvan göstərilir.
const searchNorm=v=>String(v||'').toLocaleLowerCase('az').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/ə/g,'e').replace(/xigm[eə]t/g,'xidmet').trim();
const countryNames=new Map();
const countryLabel=p=>{if(p.country)return p.country;if(!p.country_code)return '';const key=lang()+'|'+String(p.country_code).toUpperCase();if(!countryNames.has(key)){try{countryNames.set(key,new Intl.DisplayNames([lang()],{type:'region'}).of(String(p.country_code).toUpperCase()))}catch{countryNames.set(key,p.country_code)}}return countryNames.get(key)};
function placeLocation(p){const parts=[p.city,p.region||p.state,p.address,countryLabel(p)].filter(Boolean).map(String);return [...new Set(parts)].join(' · ')||((Number.isFinite(+p.latitude)&&Number.isFinite(+p.longitude))?VG.t('Koordinat')+': '+(+p.latitude).toFixed(4)+', '+(+p.longitude).toFixed(4):'')}
function listSource(){const q=searchNorm(activeSearch),source=activeCategory?places.filter(p=>p.category_key===activeCategory):places,view=map?.getBounds();return q?source.filter(p=>{const hay=searchNorm([p.name,p.category_key,p.subcategory,categoryName(p),subName(p),p.city,p.region,p.state,p.address,countryLabel(p)].join(' '));return q.split(/\s+/).every(t=>hay.includes(t))}):view?source.filter(p=>Number.isFinite(+p.latitude)&&Number.isFinite(+p.longitude)&&view.contains([+p.longitude,+p.latitude])):source}
let listSignature='',listMode='',listScrollUntil=0,listFinger=false,listRenderTimer=0;
function renderList(fetchRoad=true){
 const root=$('#placesList');if(!root)return;
 const query=searchNorm(activeSearch),mode=query+'|'+activeCategory;
 const changed=mode!==listMode; if(changed){listMode=mode;listScrollUntil=0}
 if(!changed&&(listFinger||Date.now()<listScrollUntil)){clearTimeout(listRenderTimer);listRenderTimer=setTimeout(()=>renderList(false),Math.max(250,listScrollUntil-Date.now()+100));return}
 const view=map?.getBounds(),nearUser=userPos&&(query||view?.contains([userPos.lng,userPos.lat])),origin=nearUser?userPos:map?.getCenter();
 const score=p=>!query?0:searchNorm(p.name)===query?0:searchNorm(p.name).startsWith(query)?1:searchNorm(p.name).includes(query)?2:3;
 const distance=p=>origin?hav(origin,{lat:+p.latitude,lng:+p.longitude}):1e9;
 const arr=listSource().map(p=>({...p,_d:roadDistanceCache.has(p.id)?roadDistanceCache.get(p.id):(userPos?hav(userPos,{lat:+p.latitude,lng:+p.longitude}):null)})).sort((a,b)=>score(a)-score(b)||(nearUser?(a._d??1e9)-(b._d??1e9):distance(a)-distance(b)));
 const html=arr.slice(0,query?100:40).map(p=>'<div class="place-row" data-place="'+esc(p.id)+'">'+catalogLogo(p,'place-row-logo')+'<div class="vg-place-row-copy"><strong>'+esc(p.name)+'</strong><small class="vg-place-location" data-no-static-i18n><i class="fa-solid fa-location-dot"></i> '+esc(placeLocation(p))+'</small><small>'+esc(subName(p))+' · '+openMarkup(p)+'</small></div><span class="place-distance">'+(p._d!=null?fmtKm(p._d):'')+'</span></div>').join('')||'<div class="places-empty">'+VG.t('Uyğun məkan tapılmadı.')+'</div>';
 const title=$('#placesListTitle');if(title)title.textContent=VG.t(query?'Axtarış nəticələri':'Yaxın məkanlar');
 if(html!==listSignature||changed){const top=changed?0:root.scrollTop;listSignature=html;root.innerHTML=html;root.scrollTop=top}
 if(fetchRoad&&userPos&&view?.contains([userPos.lng,userPos.lat]))roadDistances(arr.filter(p=>!p.vgOSM))
}
function bindListScroll(){const root=$('#placesList');root.addEventListener('touchstart',()=>{listFinger=true;listScrollUntil=Date.now()+700},{passive:true});root.addEventListener('touchmove',()=>{listScrollUntil=Date.now()+700},{passive:true});const release=()=>{listFinger=false;listScrollUntil=Date.now()+700};root.addEventListener('touchend',release,{passive:true});root.addEventListener('touchcancel',release,{passive:true});root.addEventListener('wheel',()=>{listScrollUntil=Date.now()+500},{passive:true});root.onclick=e=>{const row=e.target.closest('[data-place]');if(row)selectPlace(places.find(p=>p.id===row.dataset.place))}}

const directory=[["BAKU AUTO MALL BABƏK PROSPEKTİ","Bakı",40.390591,49.90007,"https://doldur.pro-tech.az/stansiya/baku-auto-mall-babek-prospekti-4d002f/"],["GƏNCƏ HYUNDAI AVTOSALON","Gəncə",40.703318,46.320787,"https://doldur.pro-tech.az/stansiya/gence-hyundai-avtosalon-9d9d2c/"],["BAKU CITY MTK","Bakı",40.39282,49.85989,"https://doldur.pro-tech.az/stansiya/baku-city-mtk-36df90/"],["SAVALAN TAMSTORE","Bakı",40.504682,49.973438,"https://doldur.pro-tech.az/stansiya/savalan-tamstore-3e919a/"],["Mərkəz Plaza","Sumqayıt",40.58709,49.668673,"https://doldur.pro-tech.az/stansiya/merkez-plaza-a6e5a6/"],["Levent Beach City","Sumqayıt",40.601431,49.676864,"https://doldur.pro-tech.az/stansiya/levent-beach-city-1d0473/"],["Bəyaz Rezidens","Sumqayıt",40.580629,49.692476,"https://doldur.pro-tech.az/stansiya/beyaz-rezidens-b2cbce/"],["EMS Sumqayıt Petrol100","Sumqayıt",40.55832,49.70881,"https://doldur.pro-tech.az/stansiya/touch-ems-sumqayit-petrol100-cae37a/"],["Seki (Marxal)","Şəki",41.243937,47.201461,"https://doldur.pro-tech.az/stansiya/seki-marxal-d4b625/"],["CARSCHARGE ŞƏKİ RAHATMARKET","Şəki",41.20414,47.16755,"https://doldur.pro-tech.az/stansiya/touch-carscharge-seki-rahatmarket-a6d03e/"],["Azpetrol Qəbələ","Qəbələ",40.96511,47.83536,"https://doldur.pro-tech.az/stansiya/azpetrol-qebele-d86fdb/"],["Chenot Gabala","Qəbələ",40.958266,47.892855,"https://doldur.pro-tech.az/stansiya/chenot-gabala-9ca22c/"],["QƏBƏLƏ VƏNDAM JUST COFFEE","Qəbələ",40.928825,47.983421,"https://doldur.pro-tech.az/stansiya/qebele-vendam-just-coffee-6fcf2d/"],["Yeddi Gözəl İstirahət Mərkəzi","Qəbələ",40.952107,47.927338,"https://doldur.pro-tech.az/stansiya/yeddi-gozel-istirahet-merkezi-608e4a/"],["Lankaran Springs","Lənkəran",38.765502,48.758641,"https://doldur.pro-tech.az/stansiya/lankaran-springs-559439/"],["LƏNKƏRAN TALOIL PETROL","Lənkəran",38.727823,48.847163,"https://doldur.pro-tech.az/stansiya/lenkeran-taloil-petrol-baa2b3/"],["CARSCHARGE LƏNKƏRAN DOSAMALL","Lənkəran",38.75314,48.85176,"https://doldur.pro-tech.az/stansiya/touch-carscharge-lenkeran-dosamall-487b0a/"],["Quba Lukoil","Quba",41.363884,48.546225,"https://doldur.pro-tech.az/stansiya/quba-lukoil-aa5c86/"],["Quba H.Əliyev pr., Azpetrol YDM ərazisi","Quba",41.363656,48.548154,"https://doldur.pro-tech.az/stansiya/quba-h-eliyev-pr-azpetrol-ydm-erazisi-0df458/"],["Porsche Baku Center","Bakı",40.407762,49.927231,"https://doldur.pro-tech.az/stansiya/porsche-baku-center-440d43/"],["Toyota Bakı Mərkəzi","Bakı",40.386123,49.867458,"https://yandex.az/maps/10253/baku/house/YEAYfgFnTUAPQFpqfX95d31hZw%3D%3D/",1,"Babək prospekti 1126"],["Volvo Car Azerbaijan","Bakı",40.418044,49.908933,"https://yandex.az/maps/10253/baku/house/YEAYfwdoQEYEQFpqfXhweXxnZw%3D%3D/inside/",2,"Heydər Əliyev prospekti 115"],["Lamborghini Baku","Bakı",40.371572,49.845638,"https://yandex.az/maps/10253/baku/house/YEAYfgNlT0YPQFpqfX92cHlkZg%3D%3D/",2,"Zərifə Əliyeva küçəsi 31"]];
// Regional ehtiyat: OurAirports açıq kataloqu (mülki hava limanları); baza yazısı deyil.
const regionalAirports=[
 ["AZ","Bakı","Heydər Əliyev Beynəlxalq Hava Limanı","Heydar Aliyev International Airport",40.47278,50.050931,"UBBB"],
 ["AZ","Gəncə","Gəncə Beynəlxalq Hava Limanı","Ganja International Airport",40.738692,46.320383,"UBBG"],
 ["AZ","Naxçıvan","Naxçıvan Beynəlxalq Hava Limanı","Nakhchivan International Airport",39.188801,45.458401,"UBBN"],
 ["AZ","Qəbələ","Qəbələ Beynəlxalq Hava Limanı","Gabala International Airport",40.808617,47.725389,"UBBQ"],
 ["AZ","Zaqatala","Zaqatala Beynəlxalq Hava Limanı","Zaqatala International Airport",41.557823,46.669464,"UBBY"],
 ["AZ","Füzuli","Füzuli Beynəlxalq Hava Limanı","Fuzuli International Airport",39.594578,47.196128,"UBBF"],
 ["AZ","Lənkəran","Lənkəran Beynəlxalq Hava Limanı","Lankaran International Airport",38.757919,48.807042,"UBBL"],
 ["AZ","Zəngilan","Zəngilan Beynəlxalq Hava Limanı","Zangilan International Airport",39.11443,46.74392,"UBBZ"],
 ["GE","Tbilisi","Tbilisi Beynəlxalq Hava Limanı","Tbilisi International Airport",41.669201,44.9547,"UGTB"],
 ["GE","Batumi","Batumi Beynəlxalq Hava Limanı","Batumi International Airport",41.60939,41.600315,"UGSB"],
 ["GE","Kutaisi","Kutaisi Beynəlxalq Hava Limanı","Kutaisi International Airport",42.177448,42.485353,"UGKO"],
 ["TR","İstanbul","İstanbul Hava Limanı","İstanbul Airport",41.274874,28.732136,"LTFM"],
 ["TR","Ankara","Esenboğa Hava Limanı","Esenboğa International Airport",40.128101,32.995098,"LTAC"],
 ["TR","Qars","Qars Hava Limanı","Kars Airport",40.562199,43.115002,"LTCF"],
 ["TR","İğdır","İğdır Hava Limanı","Iğdır Airport",39.976627,43.876648,"LTCT"],
 ["TR","Trabzon","Trabzon Hava Limanı","Trabzon International Airport",40.995098,39.7897,"LTCG"],
 ["TR","Ərzurum","Ərzurum Hava Limanı","Erzurum International Airport",39.956501,41.1702,"LTCE"],
 ["TR","Van","Van Ferit Melen Hava Limanı","Van Ferit Melen Airport",38.468201,43.332298,"LTCI"],
 ["IR","Təbriz","Təbriz Beynəlxalq Hava Limanı","Tabriz International Airport",38.1339,46.235001,"OITT"],
 ["IR","Ərdəbil","Ərdəbil Hava Limanı","Ardabil Airport",38.325699,48.4244,"OITL"],
 ["IR","Rəşt","Rəşt Hava Limanı","Sardar-e-Jangal Airport",37.323333,49.617778,"OIGG"],
 ["IR","Tehran","İmam Xomeyni Beynəlxalq Hava Limanı","Imam Khomeini International Airport",35.4161,51.152199,"OIIE"],
 ["IR","Urmiya","Urmiya Hava Limanı","Urmia Airport",37.668098,45.068699,"OITR"],
 ["RU","Mahaçqala","Mahaçqala Uytash Hava Limanı","Makhachkala Uytash International Airport",42.816799,47.652302,"URML"],
 ["RU","Mineralnıye Vodı","Mineralnıye Vodı Hava Limanı","Mineralnye Vody Airport",44.225101,43.081902,"URMM"],
 ["RU","Soçi","Soçi Beynəlxalq Hava Limanı","Sochi International Airport",43.449902,39.9566,"URSS"],
 ["RU","Həştərxan","Həştərxan Hava Limanı","Astrakhan Airport",46.282843,48.010511,"URWA"]
];
function regionalDirectory(){return regionalAirports.map(([country_code,city,az,en,latitude,longitude,code])=>({id:"regional-"+code,country_code,city,name:lang()==="az"?az:en,latitude,longitude,source:"https://ourairports.com/airports/"+code+"/",category_key:"logistics",vgRegional:true,vgDirectory:true,vgOSM:true,vgAirport:true}));}
function localDirectory(data){
 const lang=localStorage.getItem('avtovip-lang')||'az';
 const types=({az:['EV şarj','Avtoservis','Avtosalon'],ru:['Зарядка электромобилей','Автосервис','Автосалон'],tr:['Elektrikli araç şarjı','Oto servis','Oto galerisi'],ka:['ელექტროდამტენი','ავტოსერვისი','ავტოსალონი'],en:['EV charging','Car service','Car dealership']})[lang]||['EV şarj','Avtoservis','Avtosalon'];
 return directory.map(([name,city,latitude,longitude,source,type=0,address=city])=>({
   name,city,latitude,longitude,source,category_key:'auto',address,country_code:'AZ',subcategory:types[type],
   id:'vg-'+latitude+'-'+longitude,vgDirectory:true
 })).filter(d=>!data.some(p=>p.name.trim().toLowerCase()===d.name.toLowerCase()&&Math.abs(p.latitude-d.latitude)<.002&&Math.abs(p.longitude-d.longitude)<.002))
}
window.addEventListener('avtovip:language',()=>{
 if(!map||!places.length)return;
 mergePlaces();renderList(false);scheduleOSM();
 const item=places.find(p=>p.vgDirectory&&p.id===destination?.place?.id);
 if(item){const meta=$('#placeDetail .place-detail-meta');if(meta)meta.textContent=subName(item)+' · '+openMarkup(item)+' · '+item.address;
 const a=$('#placeDetail .vg-place-source');if(a)a.textContent=VG.t('Mənbə')+' ↗'}
 const info=$('#placeDetail [data-place-info]');if(info){const label=VG.t('Ətraflı');info.setAttribute('aria-label',label);info.title=label}
});
async function loadPlaces(){const {data,error}=sb?await sb.from('places').select('*').eq('status','active').limit(500):{data:[]};if(error)console.warn(error);platformPlaces=(data||[]).filter(p=>String(p.country_code||'').toUpperCase()!=='AM');mergePlaces();renderMarkers();renderList();if(savedMode==='recent'&&!$('#savedPlacesPanel').hidden)hydrateRecentLogos($('#vgRecentList'),recentRows());if(!$('#placesStatus').classList.contains('vg-osm-status'))$('#placesStatus').textContent='';const q=new URLSearchParams(location.search).get('place');if(q){const p=places.find(x=>x.id===q);if(p)selectPlace(p,false)}await restoreNavigation()}

// Xarici kataloq: məkanlar yalnız xəritənin görünən hissəsi üçün, limit və keş ilə.
// Kateqoriya qaydaları həm xarici sorğu, həm nəticə təsnifatı üçün eynidir.
const osmTags={"auto":{"amenity":"fuel|charging_station|car_rental|car_wash|parking|vehicle_inspection|taxi","shop":"car|car_repair|car_parts|motorcycle|tyres|bicycle"},"food":{"amenity":"restaurant|cafe|fast_food|bar|pub|food_court|ice_cream|biergarten","shop":"bakery|confectionery|coffee|tea"},"shopping":{"shop":"supermarket|mall|department_store|convenience|clothes|shoes|florist|furniture|jewelry|books|gift|toys|pet|houseware|variety_store|general|greengrocer|butcher|alcohol|stationery","amenity":"marketplace"},"health":{"amenity":"hospital|clinic|doctors|dentist|pharmacy|veterinary|nursing_home","healthcare":"hospital|clinic|doctor|dentist|pharmacy|laboratory|physiotherapist|psychotherapist|rehabilitation|optometrist","shop":"medical_supply|optician|hearing_aids"},"beauty":{"shop":"hairdresser|beauty|cosmetics|perfumery|massage|tattoo|nail_salon","leisure":"spa|sauna"},"hotel":{"tourism":"hotel|motel|hostel|guest_house|apartment|camp_site|chalet|resort|caravan_site"},"travel":{"tourism":"attraction|museum|gallery|viewpoint|information|zoo|aquarium|theme_park","historic":"castle|monument|memorial|archaeological_site|ruins|fort|manor","office":"travel_agent","shop":"travel_agency"},"entertainment":{"amenity":"cinema|theatre|nightclub|arts_centre|casino|music_venue|events_venue","leisure":"bowling_alley|escape_game|amusement_arcade|playground|dance"},"sport":{"leisure":"fitness_centre|sports_centre|stadium|swimming_pool|golf_course|pitch|track|ice_rink|horse_riding|fitness_station"},"education":{"amenity":"school|university|college|kindergarten|library|language_school|driving_school|music_school|training|research_institute"},"finance":{"amenity":"bank|atm|bureau_de_change|payment_terminal","office":"insurance|financial|accountant|tax_advisor","shop":"pawnbroker"},"government":{"amenity":"townhall|police|fire_station|courthouse|embassy|post_office|public_building","office":"government|diplomatic|notary","government":"administrative|public_service|tax"},"professional":{"office":"lawyer|consulting|advertising_agency|architect|employment_agency|security|translator|company|association","shop":"laundry|dry_cleaning|tailor|copyshop|photo|locksmith|shoe_repair","craft":"photographer|tailor|shoemaker|key_cutter|cleaning"},"tech":{"shop":"computer|electronics|mobile_phone|telecommunication|computer_repair","office":"it|telecommunication|coworking|internet_service_provider","craft":"electronics_repair|computer_repair"},"realestate":{"office":"estate_agent|property_management","building":"apartments|commercial|office","landuse":"residential"},"construction":{"shop":"doityourself|trade|building_materials|hardware|electrical|paint","office":"construction_company|engineer","craft":"carpenter|electrician|plumber|metal_construction|hvac|builder","industrial":"factory|manufacturing|warehouse|sawmill|steelmaking","landuse":"industrial"},"agri":{"shop":"agrarian|farm|garden_centre|groundskeeping","landuse":"farmyard|farmland|orchard|vineyard|greenhouse_horticulture","building":"greenhouse|farm|barn","office":"agriculture","man_made":"silo"},"logistics":{"amenity":"bus_station|post_depot|ferry_terminal","railway":"station|halt|subway_entrance","aeroway":"aerodrome","office":"logistics|transport","public_transport":"station","leisure":"marina","harbour":"yes","industrial":"port"},"energy":{"power":"plant|substation|generator","man_made":"water_works|wastewater_plant|water_tower|tower|pumping_station|gasometer","office":"energy_supplier|utility"},"religion":{"amenity":"place_of_worship","building":"mosque|church|synagogue|temple|cathedral|chapel"},"nature":{"leisure":"park|nature_reserve|garden|picnic_table|fishing","natural":"beach|peak|spring|water|wood","tourism":"picnic_site","boundary":"national_park"},"other":{"amenity":"community_centre|public_bath|drinking_water|toilets|shelter|recycling|public_bookcase|social_facility|fountain|bench|vending_machine","office":"yes","building":"warehouse"}};
const osmRules=Object.fromEntries(Object.entries(osmTags).map(([key,tags])=>[key,Object.entries(tags).map(([tag,values])=>'["'+tag+'"~"^('+values+')$"]')]));
const categoryOrder=['auto','food','health','beauty','hotel','religion','travel','entertainment','sport','education','finance','government','tech','logistics','energy','agri','construction','realestate','nature','shopping','professional','other'];
const matchesOSM=(cat,t)=>Object.entries(osmTags[cat]||{}).some(([k,values])=>values.split('|').includes(String(t[k]||'')));
function categoryOSM(t){return categoryOrder.find(cat=>matchesOSM(cat,t))||(t.healthcare?'health':t.historic?'travel':t.shop?'shopping':t.office?'professional':'other')}
function osmSubtype(t){
 for(const key of ['amenity','shop','tourism','railway','aeroway','leisure','healthcare','power','office','historic','natural','craft','industrial','man_made','building','landuse','public_transport','boundary'])if(t[key]&&t[key]!=='yes')return String(t[key]);
 return '';
}
const specificIcons={fuel:'fa-gas-pump',charging_station:'fa-charging-station',car_repair:'fa-screwdriver-wrench',car_wash:'fa-car-side',parking:'fa-square-parking',motorcycle:'fa-motorcycle',bicycle:'fa-bicycle',restaurant:'fa-utensils',cafe:'fa-mug-hot',fast_food:'fa-burger',bar:'fa-martini-glass',bakery:'fa-bread-slice',supermarket:'fa-cart-shopping',hospital:'fa-hospital',pharmacy:'fa-prescription-bottle-medical',dentist:'fa-tooth',veterinary:'fa-paw',hairdresser:'fa-scissors',hotel:'fa-hotel',museum:'fa-landmark',viewpoint:'fa-binoculars',cinema:'fa-film',theatre:'fa-masks-theater',stadium:'fa-futbol',swimming_pool:'fa-person-swimming',school:'fa-school',university:'fa-graduation-cap',library:'fa-book',bank:'fa-building-columns',atm:'fa-money-bill',police:'fa-shield',fire_station:'fa-fire-extinguisher',post_office:'fa-envelope',computer:'fa-computer',mobile_phone:'fa-mobile-screen',estate_agent:'fa-house',farmyard:'fa-tractor',farmland:'fa-wheat-awn',aerodrome:'fa-plane',station:'fa-train',bus_station:'fa-bus',subway_entrance:'fa-train-subway',marina:'fa-anchor',plant:'fa-bolt',substation:'fa-bolt',mosque:'fa-mosque',church:'fa-church',synagogue:'fa-synagogue',park:'fa-tree',beach:'fa-umbrella-beach',peak:'fa-mountain',drinking_water:'fa-faucet',toilets:'fa-restroom'};
function pinIcon(p){
 const fallback=(window.AV_PLACE_CATEGORIES||[]).find(x=>x[0]===p.category_key)?.[2]||'fa-location-dot';
 return p.vgAirport?'fa-plane':specificIcons[p.osmSubtype]||fallback;
}
function catalogLogo(p,cls){return p.vgDirectory&&!p.logo_url?'<span class="'+cls+' place-category-logo"><i class="fa-solid '+pinIcon(p)+'"></i></span>':'<img class="'+cls+'" src="'+esc(p.logo_url||'assets/img/brand/icon-192.png')+'" alt="">'}
let bundledCache=null;
function bundledPlaces(){return bundledCache||(bundledCache=(window.VG_REGIONAL_POIS||[]).map(([id,country_code,city,name,latitude,longitude,category_key,osmSubtype])=>({id:'osm-'+id,country_code,city,name,latitude,longitude,category_key,osmSubtype,source:'https://www.openstreetmap.org/'+id.replace('-','/'),vgDirectory:true,vgOSM:true,vgBundled:true,vgAirport:osmSubtype==='aerodrome'})))}
function balancedPlaces(rows,origin,limit,cat=activeCategory){
 const sorted=rows.slice().sort((a,b)=>hav(origin,{lat:+a.latitude,lng:+a.longitude})-hav(origin,{lat:+b.latitude,lng:+b.longitude}));
 if(cat||sorted.length<=limit)return sorted.slice(0,limit);
 const groups=new Map();for(const p of sorted){const k=p.category_key;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p)}
 const chosen=[],used=new Set(),per=Math.max(1,Math.floor(limit/(Math.max(1,groups.size)*2)));
 for(const group of groups.values())for(const p of group.slice(0,per)){chosen.push(p);used.add(p.id)}
 for(const p of sorted){if(chosen.length>=limit)break;if(!used.has(p.id))chosen.push(p)}
 return chosen.slice(0,limit);
}
let cityCells=null;
function approximateArea(p){
 if(p.city||p.region||p.state||!p.vgOSM)return;
 if(!cityCells){cityCells=new Map();for(const b of bundledPlaces()){if(!b.city)continue;const k=Math.floor(+b.latitude*40)+':'+Math.floor(+b.longitude*40);if(!cityCells.has(k))cityCells.set(k,[]);cityCells.get(k).push(b)}}
 const lat=+p.latitude,lng=+p.longitude,x=Math.floor(lat*40),y=Math.floor(lng*40);let best=null,dist=1.6;
 for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++)for(const b of cityCells.get((x+i)+':'+(y+j))||[]){if(p.country_code&&b.country_code!==p.country_code)continue;const d=hav({lat,lng},{lat:+b.latitude,lng:+b.longitude});if(d<dist){dist=d;best=b}}
 if(best){p.region='≈ '+best.city;p.country_code ||= best.country_code}
}
function mergePlaces(){
 const base=[...platformPlaces,...localDirectory(platformPlaces),...regionalDirectory(),...bundledPlaces()],seen=new Set(),near=new Map();
 const norm=v=>String(v||'').normalize('NFC').toLowerCase().trim();
 places=[];
 for(const p of [...base,...osmPlaces,...tilePlaces,...(destination?.place?.vgHistory?[destination.place]:[])]){
  if(seen.has(p.id))continue;
  const n=norm(p.name),prev=near.get(n)||[];
  if(p.vgAirport&&places.some(x=>x.vgAirport&&hav({lat:+x.latitude,lng:+x.longitude},{lat:+p.latitude,lng:+p.longitude})<1.2))continue;
  if(p.vgOSM&&prev.some(x=>Math.abs(+x.latitude-p.latitude)<.00065&&Math.abs(+x.longitude-p.longitude)<.00065))continue;
  if(p.vgOSM&&!p.vgBundled)approximateArea(p);seen.add(p.id);prev.push(p);near.set(n,prev);places.push(p);
 }
}
function scheduleOSM(){
 clearTimeout(osmTimer);if(navigating||!map)return;
 refreshTilePlaces();renderMarkers();renderList(false);
 osmTimer=setTimeout(loadVisibleOSM,Math.max(1000,10000-(Date.now()-lastOSMRequest)));
}
function osmViewport(){
 const z=map.getZoom();if(z<6)return null;
 const b=map.getBounds(),c=map.getCenter(),step=z<10?.2:z<13?.05:.015,max=z<10?.32:z<13?.18:.075;
 const lng=((c.lng+180)%360+360)%360-180,lat=c.lat,shift=c.lng-lng;
 const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
 const south=clamp(Math.floor(Math.max(b.getSouth(),lat-max)/step)*step,-85,85),north=clamp(Math.ceil(Math.min(b.getNorth(),lat+max)/step)*step,-85,85);
 const west=clamp(Math.floor(Math.max(b.getWest()-shift,lng-max)/step)*step,-180,180),east=clamp(Math.ceil(Math.min(b.getEast()-shift,lng+max)/step)*step,-180,180);
 if(!(north>south&&east>west))return null;
 return [south,west,north,east].map(x=>+x.toFixed(3));
}
// Yalnız ehtiyat tile kataloqu üçün Natural Earth sərhədinin konservativ filtri.
// Mənbə: https://github.com/johan/world.geo.json (ARM); Overpass dəqiq inzibati sahəni istifadə edir.
const armRing=[[43.582746,41.092143],[44.97248,41.248129],[45.179496,40.985354],[45.560351,40.81229],[45.359175,40.561504],[45.891907,40.218476],[45.610012,39.899994],[46.034534,39.628021],[46.483499,39.464155],[46.50572,38.770605],[46.143623,38.741201],[45.735379,39.319719],[45.739978,39.473999],[45.298145,39.471751],[45.001987,39.740004],[44.79399,39.713003],[44.400009,40.005],[43.656436,40.253564],[43.752658,40.740201],[43.582746,41.092143]];
function tileExcluded(lat,lng){
 if(lat<38.55||lat>41.5||lng<43.35||lng>46.8)return false;
 let inside=false;
 for(let i=0,j=armRing.length-1;i<armRing.length;j=i++){
  const [x,y]=armRing[i],[xx,yy]=armRing[j];
  if((y>lat)!==(yy>lat)&&lng<(xx-x)*(lat-y)/(yy-y)+x)inside=!inside;
  const dx=xx-x,dy=yy-y,len=dx*dx+dy*dy;
  const t=len?Math.max(0,Math.min(1,((lng-x)*dx+(lat-y)*dy)/len)):0;
  // Sərhəd dəqiq olmadığına görə yaxınlığı burax; dəqiq pinlər Overpass-dan gəlir.
  if(Math.hypot(lng-x-t*dx,lat-y-t*dy)<.075)return true;
 }
 return inside;
}
function tileCategory(p){
 const aliases={lodging:'hotel',campsite:'hotel',grocery:'shopping',clothing_store:'shopping',alcohol_shop:'shopping',art_gallery:'travel',town_hall:'government',post:'government',golf:'sport',swimming:'sport',bus:'logistics',harbor:'logistics',aerialway:'logistics',mosque:'religion',church:'religion',synagogue:'religion',office:'professional',shop:'shopping',railway:'logistics',aerodrome:'logistics',healthcare:'health'};
 for(const v of [String(p.subclass||''),String(p.class||'')]){
  if(!v)continue;if(aliases[v])return aliases[v];
  for(const cat of categoryOrder)if(Object.values(osmTags[cat]).some(values=>values.split('|').includes(v)))return cat;
 }
 return 'other';
}
function readTilePlaces(){
 if(!map||map.getZoom()<6)return [];
 const view=map.getBounds(),center=map.getCenter(),byId=new Map();
 const sources=Object.entries(map.getStyle()?.sources||{}).filter(([,v])=>v.type==='vector').map(([k])=>k);
 for(const source of sources)for(const layer of (map.getZoom()>=11?['poi','aerodrome_label']:['aerodrome_label'])){
  let fs=[];try{fs=map.querySourceFeatures(source,{sourceLayer:layer})||[]}catch{}
  for(const f of fs){
   if(f.geometry?.type!=='Point')continue;
   const [lng,lat]=f.geometry.coordinates||[],p=f.properties||{},name=String(p['name:'+lang()]||p.name||p['name:latin']||p.name_en||p['name:en']||'').trim();
   if(!name||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>85||Math.abs(lng)>180||!view.contains([lng,lat])||String(p.country_code||p.iso_a2||'').toUpperCase()==='AM'||tileExcluded(lat,lng))continue;
   if(layer==='aerodrome_label'&&p.class==='military')continue;
   const cat=layer==='aerodrome_label'?'logistics':tileCategory(p);if(activeCategory&&cat!==activeCategory)continue;
   const id='tile-'+lat.toFixed(5)+'-'+lng.toFixed(5)+'-'+cat;
   if(byId.has(id))continue;
   byId.set(id,{id,name,latitude:lat,longitude:lng,category_key:cat,city:p.city||p.town||'',region:p.region||p.state||'',country_code:p.country_code||p.iso_a2||'',osmSubtype:String(p.subclass||p.class||''),source:'https://www.openstreetmap.org/?mlat='+lat.toFixed(6)+'&mlon='+lng.toFixed(6)+'#map=19/'+lat.toFixed(6)+'/'+lng.toFixed(6),vgDirectory:true,vgOSM:true,vgTile:true,vgAirport:layer==='aerodrome_label'||String(p.subclass||p.class||'')==='aerodrome'});
  }
 }
 const origin=userPos&&view.contains([userPos.lng,userPos.lat])?userPos:center;
 return balancedPlaces([...byId.values()],origin,OSM_LIMIT);
}
function refreshTilePlaces(){
 if(!map||navigating)return;
 const rows=readTilePlaces(),sig=rows.map(r=>r.id+'|'+r.name).join(';');
 if(sig===lastTileSignature)return;lastTileSignature=sig;tilePlaces=rows;mergePlaces();renderMarkers();renderList(false);
 if(rows.length&&$('#placesStatus')?.classList.contains('vg-osm-status'))osmStatus('');
 const target=new URLSearchParams(location.search).get('osm');if(target&&!destination&&!linkedPlaceHandled){const found=places.find(p=>p.id===target);if(found){linkedPlaceHandled=true;selectPlace(found,false)}}
}
function osmQuery(box,cats){
 // Qısa, kateqoriyalar üzrə kvotalı sorğu; bir kateqoriya bütün limiti tutmur.
 const intersectsAM=box[0]<41.4&&box[2]>38.7&&box[1]<47&&box[3]>43.3;
 const limit=cats.length===1&&activeCategory?OSM_LIMIT:Math.ceil(OSM_LIMIT/categoryOrder.length);
 let q='[out:json][timeout:20][bbox:'+box.join(',')+'];';
 if(intersectsAM)q+='area["ISO3166-1"="AM"]["admin_level"="2"]->.am;';
 for(const cat of cats){
  q+='('+osmRules[cat].map(rule=>'nwr["name"]'+rule+';').join('')+')->.candidate;';
  q+=(intersectsAM?'(.candidate;-nwr.candidate(area.am););':'.candidate;')+'out center '+limit+';';
 }
 return q;
}
function parseOSM(payload){
 return (payload.elements||[]).flatMap(x=>{
  const t=x.tags||{},lat=Number(x.lat??x.center?.lat),lng=Number(x.lon??x.center?.lon);
  if(t.military||t.aeroway==='military'||!['node','way','relation'].includes(x.type)||!Number.isSafeInteger(x.id)||!t.name||!Number.isFinite(lat)||!Number.isFinite(lng)||tileExcluded(lat,lng)||String(t['addr:country']||t['is_in:country_code']||'').toUpperCase()==='AM')return [];
  return [{id:'osm-'+x.type+'-'+x.id,name:String(t['name:'+lang()]||t.name),latitude:lat,longitude:lng,category_key:categoryOSM(t),osmSubtype:osmSubtype(t),city:String(t['addr:city']||t['addr:town']||t['addr:village']||''),region:String(t['addr:district']||t['addr:province']||t['addr:state']||''),country_code:String(t['addr:country']||t['is_in:country_code']||''),address:[t['addr:street'],t['addr:housenumber']].filter(Boolean).join(' '),source:'https://www.openstreetmap.org/'+x.type+'/'+x.id,vgDirectory:true,vgOSM:true,vgAirport:t.aeroway==='aerodrome'}];
 });
}
function osmStatus(msg=''){const node=$('#placesStatus');if(node){node.textContent=msg;node.classList.toggle('vg-osm-status',!!msg)}}
function updateOSM(rows){
 osmPlaces=rows;mergePlaces();renderMarkers();renderList(false);
 const target=new URLSearchParams(location.search).get('osm');
 if(target&&!destination&&!linkedPlaceHandled){const found=places.find(p=>p.id===target);if(found){linkedPlaceHandled=true;selectPlace(found,false)}}
}
async function loadVisibleOSM(){
 if(!map||navigating)return;
 const box=osmViewport(),seq=++osmSeq;osmAbort?.abort();osmAbort=null;
 refreshTilePlaces();
 if(!box){updateOSM([]);osmStatus(VG.t('Məkanları görmək üçün xəritəni yaxınlaşdırın.'));return}
 if(map.getZoom()<9&&places.some(p=>p.vgBundled&&map.getBounds().contains([+p.longitude,+p.latitude]))){osmStatus('');return}
 const cat=activeCategory,key=box.join(',')+'|'+cat+'|'+lang(),storeKey='vg32-osm:'+key;
 let hit=osmCache.get(key);if(!hit)try{hit=JSON.parse(localStorage.getItem(storeKey)||'null')}catch{}
 if(hit?.rows){updateOSM(hit.rows);if(Date.now()-hit.at<OSM_TTL){osmStatus('');return}}
 // Statik və tile məkanlarının kateqoriya əhatəsi kifayətdirsə sorğu göndərilmir.
 const count=new Map();for(const p of places){if(+p.latitude>=box[0]&&+p.latitude<=box[2]&&+p.longitude>=box[1]&&+p.longitude<=box[3])count.set(p.category_key,(count.get(p.category_key)||0)+1)}
 const missing=cat?(count.get(cat)>=30?[]:[cat]):categoryOrder.filter(k=>(count.get(k)||0)<8);
 if(!missing.length){osmStatus('');return}
 if(Date.now()<osmBackoff){if(!places.length)osmStatus(VG.t('Mövcud kataloq göstərilir.'));return}
 if(!places.length&&!hit?.rows)osmStatus(VG.t('Kataloq yüklənir…'));lastOSMRequest=Date.now();
 const abort=new AbortController();osmAbort=abort;
 const timeout=setTimeout(()=>abort.abort(),44000);
 try{
  // Xəritə dəyişdikdə sorğular ləğv edilir; yalnız çatışmayan kateqoriyalar gəlir.
  // İctimai Overpass servislərindən ehtiyat endpoint istifadə edilir.
  const endpoints=['https://overpass.openstreetmap.fr/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter'];
  const result=new Map((hit?.rows||[]).map(p=>[p.id,p]));let success=false;
  for(let i=0;i<missing.length&&!abort.signal.aborted;i+=7){
   const cats=missing.slice(i,i+7),query=osmQuery(box,cats);let found=false;
   for(const endpoint of endpoints){if(abort.signal.aborted)break;try{
    const request=await fetch(endpoint+'?data='+encodeURIComponent(query),{signal:abort.signal,headers:{Accept:'application/json'}});
    if(!request.ok)throw Error('OSM '+request.status);const payload=await request.json();if(!Array.isArray(payload.elements)||payload.remark&&!payload.elements.length)throw Error('OSM incomplete');
    for(const row of parseOSM(payload))if(!cat||row.category_key===cat)result.set(row.id,row);
    success=true;found=true;break;
   }catch(e){if(abort.signal.aborted)throw e}}
   if(!found&&!success)throw Error('OSM unavailable');
   if(seq===osmSeq&&cat===activeCategory)updateOSM(balancedPlaces([...result.values()],map.getCenter(),OSM_LIMIT,cat));
  }
  if(!success||abort.signal.aborted)throw Error('OSM unavailable');
  const rows=balancedPlaces([...result.values()],map.getCenter(),OSM_LIMIT,cat),value={at:Date.now(),rows};
  if(osmCache.size>=24)osmCache.delete(osmCache.keys().next().value);osmCache.set(key,value);
  try{const keys=Object.keys(localStorage).filter(k=>k.startsWith('vg32-osm:'));if(keys.length>=10)localStorage.removeItem(keys[0]);localStorage.setItem(storeKey,JSON.stringify(value))}catch{}
  if(seq===osmSeq&&cat===activeCategory){osmStatus('');updateOSM(rows)}
 }catch(e){if(seq===osmSeq&&!navigating){console.warn('[Məkan kataloqu]',e.message);osmBackoff=Date.now()+90000;refreshTilePlaces();osmStatus(places.length?'':VG.t('Mövcud kataloq göstərilir. Xəritəni yaxınlaşdırın.'));}}
 finally{clearTimeout(timeout);if(osmAbort===abort)osmAbort=null}
}
function chips(){const root=$('#placeChips'),cats=window.AV_PLACE_CATEGORIES||[];root.innerHTML=`<button class="places-chip active" data-cat="">Hamısı</button>`+cats.map(c=>`<button class="places-chip" data-cat="${c[0]}"><span class="cat-emoji">${emojis[c[0]]||'📍'}</span>${c[1]}</button>`).join('');root.onclick=e=>{const b=e.target.closest('[data-cat]');if(!b)return;root.querySelectorAll('.places-chip').forEach(x=>x.classList.toggle('active',x===b));activeCategory=b.dataset.cat;renderMarkers();renderList();scheduleOSM()};root.addEventListener('wheel',e=>{const d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(d){root.scrollLeft+=d;e.preventDefault()}},{passive:false});let dragging=false,startX=0,startScroll=0;root.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0){dragging=true;startX=e.clientX;startScroll=root.scrollLeft}});window.addEventListener('pointerup',()=>dragging=false);root.addEventListener('pointermove',e=>{if(dragging&&e.buttons===1){e.preventDefault();root.scrollLeft=startScroll-(e.clientX-startX)}});root.addEventListener('dragstart',e=>e.preventDefault())}
async function geocode(q){const r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=${encodeURIComponent(lang())}&addressdetails=1&q=${encodeURIComponent(q)}`,{headers:{Accept:'application/json'}});if(!r.ok)throw Error('Ünvan axtarışı alınmadı.');return (await r.json()).filter(x=>String(x.address?.country_code||'').toUpperCase()!=='AM')}
async function search(e){e?.preventDefault();const q=$('#placeSearchInput').value.trim();activeSearch=q;const local=listSource();if(local.length){$('#placesSheet').hidden=false;if(!navigating)$('#routePanel').hidden=true;renderList();return}if(!q)return renderList();try{const r=await geocode(q);if(!r.length)return toast('Məkan və ya ünvan tapılmadı.','error');if(['city','town','village','country','state','county','administrative','municipality'].includes(r[0].type)||r[0].category==='boundary'){activeSearch='';if(navigating)stopNavigation();destination=null;$('#routePanel').hidden=true;$('#placesSheet').hidden=false;map.flyTo({center:[+r[0].lon,+r[0].lat],zoom:r[0].type==='country'?7:12,pitch:0});scheduleOSM();return}if(navigating)stopNavigation();destination={lat:+r[0].lat,lng:+r[0].lon,name:r[0].display_name};$('#placeDetail').innerHTML='';$('#placeSocial').hidden=true;$('#placesSheet').hidden=true;$('#routePanel').hidden=false;map.flyTo({center:[destination.lng,destination.lat],zoom:15,pitch:0});await buildRoute(destination,{fit:false,draw:false})}catch(err){toast(err.message,'error')}}
function detailMarkup(p){
 const label=esc(VG.t('Ətraflı')),info=`<button type="button" class="vg-place-info-button" data-place-info="1" aria-label="${label}" title="${label}"><i class="fa-solid fa-circle-info" aria-hidden="true"></i></button>`;
 const line=p.vgDirectory?(p.source?`<a class="vg-place-source" href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">${esc(VG.t('Mənbə'))} ↗</a>`:''):(p.description?`<span class="vg-place-desc-preview" data-no-static-i18n dir="auto">${esc(p.description)}</span>`:'');
 return `<div class="place-detail-head">${catalogLogo(p,'place-detail-logo')}<div><h3>${esc(p.name)}</h3><div class="place-detail-meta">${esc(subName(p))} · ${openMarkup(p)}</div><div class="vg-place-location" data-no-static-i18n>${esc(placeLocation(p))}</div></div></div><div class="vg-place-preview-line">${line}${info}</div>`;
}
function renderPlaceDetail(p){
 const root=$('#placeDetail');root.innerHTML=detailMarkup(p);
 root.onclick=e=>{const b=e.target.closest('[data-photo]');if(b)openPhotoViewer(p,+b.dataset.photo);else if(e.target.closest('[data-place-info]'))openPlaceInfo(p)};
 enablePhotoRail($('#placeDetail .place-detail-photos'));
}
const placeTranslations=new Map();
async function translatePlaceDescription(p,node){
 const original=String(p.description||'').trim(),target=lang();
 if(!original||!node)return;
 node.textContent=original;node.removeAttribute('lang');
 if(!sb||p.language===target||p.source_lang===target)return;
 try{
  let auth=(await sb.auth.getSession()).data.session;if(!auth)return;
  const uid=auth.user.id,key=uid+'|'+target+'|'+original;
  let result=placeTranslations.get(key);
  if(!result){
   const chunks=original.match(/[\s\S]{1,1800}/gu)||[],values=[];let refreshed=false;
   for(const part of chunks){const send=async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),22000);try{return await fetch('/vg-i18n/text?lang='+encodeURIComponent(target),{method:'POST',headers:{Authorization:'Bearer '+auth.access_token,'Content-Type':'application/json'},body:JSON.stringify({text:part}),signal:controller.signal})}finally{clearTimeout(timer)}};let res=await send();if(res.status===401&&!refreshed){refreshed=true;auth=(await sb.auth.refreshSession()).data.session;if(!auth||auth.user.id!==uid)return;res=await send()}if(!res.ok)return;const data=await res.json();if(typeof data.translation!=='string'||!data.translation.trim())return;values.push(data.translation)}
   result=values.join(' ');if(placeTranslations.size>=80)placeTranslations.delete(placeTranslations.keys().next().value);placeTranslations.set(key,result)
  }
  if(node.isConnected&&lang()===target){node.textContent=result;node.lang=target}
 }catch{/* Tərcümə alınmasa, yalnız orijinal mətn qalır. */}
}
function openPlaceInfo(p){document.querySelector('.av-place-info-overlay .av-place-info-close')?.click();const photos=(p.photo_urls||[]).filter(Boolean);const fields=[['Kateqoriya',categoryName(p)],['Alt kateqoriya',p.subcategory?subName(p):null],['Ölkə',countryLabel(p)],['Region',p.region||p.state],['Şəhər',p.city],['Ünvan',p.address],['İş saatları',p.hours_mode==='24_7'?'24 saat':(p.open_time&&p.close_time?`${p.open_time} – ${p.close_time}`:null)],['Çatdırılma',p.delivery_available===true?'Var':p.delivery_available===false?'Yox':null],['Çatdırılma radiusu',p.delivery_radius_km!=null?`${p.delivery_radius_km} km`:null]];const back=document.createElement('div');back.className='av-place-info-overlay';back.innerHTML=`<section class="av-place-info-card" role="dialog" aria-modal="true"><button type="button" class="av-place-info-close" aria-label="Bağla">×</button><header>${catalogLogo(p,'vg-place-info-logo')}<div><h2>${esc(p.name)}</h2>${openMarkup(p)}</div></header><div class="av-place-info-fields">${fields.filter(x=>x[1]!==null&&x[1]!==undefined&&x[1]!=='').map(x=>`<div><small>${esc(x[0])}</small><strong>${esc(x[1])}</strong></div>`).join('')}</div>${p.description?`<p class="vg-place-full-description" data-no-static-i18n dir="auto">${esc(p.description)}</p>`:''}<nav>${p.phone?`<a class="av-info-call" href="tel:${esc(p.phone)}"><i class="fa-solid fa-phone"></i><span>Zəng et</span></a>`:''}${p.whatsapp?`<a target="_blank" rel="noopener" href="https://wa.me/${encodeURIComponent(String(p.whatsapp).replace(/\D/g,''))}"><i class="fa-brands fa-whatsapp"></i><span>WhatsApp</span></a>`:''}${p.website?`<a target="_blank" rel="noopener" href="${esc(p.website)}"><i class="fa-solid fa-globe"></i><span>WWW</span></a>`:''}${p.owner_id?`<a href="mesajlar.html?with=${encodeURIComponent(p.owner_id)}"><i class="fa-regular fa-comment-dots"></i><span>Mesaj</span></a>`:''}</nav>${photos.length?`<div class="av-place-info-photos">${photos.map((url,i)=>`<button type="button" data-photo="${i}"><img src="${esc(url)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>`:''}</section>`;document.body.append(back);const social=!p.vgDirectory&&destination?.place?.id===p.id?$('#placeSocial'):null;if(social){back.querySelector('.av-place-info-card nav').after(social);social.querySelectorAll('.social-count').forEach(c=>{c.hidden=true;c.textContent=''});social.hidden=false;refreshSocialStats(p)}const desc=back.querySelector('.vg-place-full-description');translatePlaceDescription(p,desc);const change=()=>translatePlaceDescription(p,desc);window.addEventListener('avtovip:language',change);const close=()=>{if(social&&back.contains(social)){social.hidden=true;$('#placeSocialHome').append(social)}window.removeEventListener('avtovip:language',change);back.remove()};back.querySelector('.av-place-info-close').onclick=close;back.addEventListener('click',e=>{if(e.target===back)close();const photo=e.target.closest('[data-photo]');if(photo)openPhotoViewer(p,+photo.dataset.photo)});}
function openPhotoViewer(p,start=0){const photos=(p?.photo_urls||[]).filter(Boolean);if(!photos.length)return;let i=Math.max(0,Math.min(start,photos.length-1));const back=document.createElement('div');back.className='place-lightbox av-place-top-lightbox';back.innerHTML=`<button class="place-lightbox-close" type="button" aria-label="Bağla">×</button><button class="place-lightbox-prev" type="button" aria-label="Əvvəlki">‹</button><img alt="${esc(p.name)}"><button class="place-lightbox-next" type="button" aria-label="Növbəti">›</button><div class="place-lightbox-count"></div>`;document.body.append(back);const img=back.querySelector('img'),count=back.querySelector('.place-lightbox-count');const draw=()=>{img.src=photos[i];count.textContent=`${i+1} / ${photos.length}`};draw();back.querySelector('.place-lightbox-close').onclick=()=>back.remove();back.querySelector('.place-lightbox-prev').onclick=()=>{i=(i-1+photos.length)%photos.length;draw()};back.querySelector('.place-lightbox-next').onclick=()=>{i=(i+1)%photos.length;draw()};back.onclick=e=>{if(e.target===back)back.remove()};let x=0;back.addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true});back.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>45){i=(i+(d<0?1:-1)+photos.length)%photos.length;draw()}},{passive:true});back.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)+Math.abs(e.deltaX)<8)return;i=(i+((e.deltaY||e.deltaX)>0?1:-1)+photos.length)%photos.length;draw();e.preventDefault()},{passive:false});const key=e=>{if(e.key==='ArrowRight'){i=(i+1)%photos.length;draw()}else if(e.key==='ArrowLeft'){i=(i-1+photos.length)%photos.length;draw()}else if(e.key==='Escape'){back.remove();document.removeEventListener('keydown',key)}};document.addEventListener('keydown',key)}
function enablePhotoRail(photoRail){if(!photoRail)return;photoRail.addEventListener('wheel',e=>{photoRail.scrollLeft+=(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX);e.preventDefault()},{passive:false});let down=false,startX=0,startScroll=0;photoRail.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;down=true;startX=e.clientX;startScroll=photoRail.scrollLeft;photoRail.setPointerCapture?.(e.pointerId);photoRail.classList.add('is-dragging')});photoRail.addEventListener('pointermove',e=>{if(down)photoRail.scrollLeft=startScroll-(e.clientX-startX)});const stop=()=>{down=false;photoRail.classList.remove('is-dragging')};photoRail.addEventListener('pointerup',stop);photoRail.addEventListener('pointercancel',stop)}
function clearRouteLine(){if(!map)return;if(map.getLayer('av-route-line'))map.removeLayer('av-route-line');if(map.getSource('av-route'))map.removeSource('av-route')}
function selectPlace(p,fly=true){if(!p)return;document.querySelector('.av-place-info-overlay .av-place-info-close')?.click();if(navigating)stopNavigation();document.body.classList.remove('places-searching');route=null;routeSeq++;routeAbort?.abort();clearRouteLine();destination={lat:+p.latitude,lng:+p.longitude,name:p.name,place:p};renderPlaceDetail(p);$('#placeSocial').hidden=true;$('#placeDm').href=`mesajlar.html?with=${encodeURIComponent(p.owner_id)}`;$('#placesSheet').hidden=true;$('#routePanel').hidden=false;$('#savedPlacesPanel').hidden=true;if(fly)map.flyTo({center:[destination.lng,destination.lat],zoom:16,pitch:0});if(!navigating)buildRoute(destination,{fit:false,draw:false})}
function decodePolyline(str,precision=6){let index=0,lat=0,lng=0,coordinates=[],factor=10**precision;while(index<str.length){let b,shift=0,result=0;do{b=str.charCodeAt(index++)-63;result|=(b&31)<<shift;shift+=5}while(b>=32);lat+=(result&1)?~(result>>1):(result>>1);shift=0;result=0;do{b=str.charCodeAt(index++)-63;result|=(b&31)<<shift;shift+=5}while(b>=32);lng+=(result&1)?~(result>>1):(result>>1);coordinates.push([lng/factor,lat/factor])}return coordinates}
// Marşrutun bütün koordinatları saxlanır, görünən xətt yalnız qarşıdakı hissədir.
function routeGeometry(coords){
 const cum=[0];for(let i=1;i<coords.length;i++)cum.push(cum[i-1]+hav({lng:coords[i-1][0],lat:coords[i-1][1]},{lng:coords[i][0],lat:coords[i][1]}));
 return {cum,total:cum[cum.length-1]||0,progress:0,index:0};
}
function matchRoute(r,pos){
 const cs=r.coords,g=r.geometry||(r.geometry=routeGeometry(cs)),scale=Math.max(.01,Math.cos(pos.lat*Math.PI/180)),prev=g.progress;
 let best=null;
 // Yaxın yol seqmentinə proyeksiya. GPS sıçrayışında kəsişmədə uzaq döngəyə atlamasın.
 for(let i=Math.max(0,g.index-8);i<cs.length-1;i++){
  if(g.cum[i]>prev+2&&g.index>0)break;
  if(g.cum[i+1]<prev-.10)continue;
  const a=cs[i],b=cs[i+1],ax=(a[0]-pos.lng)*scale,ay=a[1]-pos.lat,dx=(b[0]-a[0])*scale,dy=b[1]-a[1],den=dx*dx+dy*dy;
  const t=den?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/den)):0,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],d=hav(pos,{lng:q[0],lat:q[1]}),along=g.cum[i]+(g.cum[i+1]-g.cum[i])*t;
  // Müqayisədə əvvəlki irəliləyişə yaxın seqmenti üstün tut.
  const score=d+Math.abs(along-prev)*.012;
  if(!best||score<best.score)best={i,q,d,along,score};
 }
 return best;
}
function routePoint(r,along){
 const g=r.geometry,cs=r.coords;let i=g.index;
 while(i<cs.length-2&&g.cum[i+1]<along)i++;
 const span=g.cum[i+1]-g.cum[i],t=span?Math.max(0,Math.min(1,(along-g.cum[i])/span)):0;
 return {i,q:[cs[i][0]+(cs[i+1][0]-cs[i][0])*t,cs[i][1]+(cs[i+1][1]-cs[i][1])*t]};
}
function instructionText(m){
 if(!m)return VG.t('Marşrut hazırdır.');
 const az={1:'Yola başlayın.',2:'Sağa doğru yola başlayın.',3:'Sola doğru yola başlayın.',4:'Təyinat nöqtəsinə çatdınız.',5:'Təyinat nöqtəsi sağdadır.',6:'Təyinat nöqtəsi soldadır.',7:'Yol üzrə davam edin.',8:'Düz davam edin.',9:'Yüngül sağa dönün.',10:'Sağa dönün.',11:'Kəskin sağa dönün.',12:'Geriyə dönün.',13:'Geriyə dönün.',14:'Kəskin sola dönün.',15:'Sola dönün.',16:'Yüngül sola dönün.',17:'Giriş yoluna düz davam edin.',18:'Sağ giriş yoluna keçin.',19:'Sol giriş yoluna keçin.',20:'Sağ çıxışa keçin.',21:'Sol çıxışa keçin.',22:'Düz istiqamətdə qalın.',23:'Sağda qalın.',24:'Solda qalın.',25:'Əsas yola qoşulun.',26:'Dairəvi hərəkətə daxil olun.',27:'Dairədən çıxın.',28:'Bərəyə daxil olun.',29:'Bərədən çıxın.'};
 const l=lang();return l==='az'?(az[m.type]||'Yol üzrə davam edin.'):(m.instruction||VG.t(az[m.type]||'Yol üzrə davam edin.'));
}
function navInstruction(r,along){
 const g=r.geometry,ms=r.maneuvers||[];
 const m=ms.find(x=>Number.isInteger(x.begin_shape_index)&&g.cum[x.begin_shape_index]>along+.006)||ms[ms.length-1];
 const next=m&&g.cum[m.begin_shape_index];let text=instructionText(m);
 if(Number.isFinite(next)&&next-along>.025)text=fmtKm(next-along)+' · '+text;
 $('#routeInstruction').textContent=text;
}
async function buildRoute(dest,{fit=true,draw=true}={}){
 if(!dest||dest!==destination)return false;
 if(!navigating){$('#routePanel').hidden=false;$('#routeTarget').textContent=dest.name||'Seçilmiş nöqtə'}
 if(!userPos){$('#routeDistance').textContent='Konum lazımdır';$('#routeEta').textContent='—';return false}
 const seq=++routeSeq;routeAbort?.abort();const abort=new AbortController();routeAbort=abort;lastRouteBuild=Date.now();const start={...userPos},wasNavigating=navigating;
 const timeout=setTimeout(()=>abort.abort(),18000);
 try{
  const languages={az:'en-US',en:'en-US',ru:'ru-RU',tr:'tr-TR',de:'de-DE',fr:'fr-FR',es:'es-ES',it:'it-IT',pt:'pt-PT',nl:'nl-NL',pl:'pl-PL',uk:'uk-UA',ja:'ja-JP',ko:'ko-KR'};
  const payload={locations:[{lat:start.lat,lon:start.lng},{lat:dest.lat,lon:dest.lng}],costing:'auto',alternates:wasNavigating?0:2,units:'kilometers',language:languages[lang()]||'en-US'};
  const r=await fetch('https://valhalla1.openstreetmap.de/route?json='+encodeURIComponent(JSON.stringify(payload)),{headers:{'X-Client-Id':'avtovip.az'},signal:abort.signal});
  if(!r.ok)throw Error();const j=await r.json(),leg=j.trip?.legs?.[0],summary=j.trip?.summary;if(!leg?.shape)throw Error();
  const coords=decodePolyline(leg.shape,6);if(coords.length<2)throw Error();
  if(seq!==routeSeq||dest!==destination||wasNavigating!==navigating)return false;
  route={coords,maneuvers:leg.maneuvers||[],summary,dest,geometry:routeGeometry(coords)};
  const options=[route];for(const alt of (j.alternates||[])){const trip=alt.trip||alt,al=trip.legs?.[0];if(!al?.shape)continue;try{const ac=decodePolyline(al.shape,6);if(ac.length>=2)options.push({coords:ac,maneuvers:al.maneuvers||[],summary:trip.summary||{},dest,geometry:routeGeometry(ac)})}catch{}}
  routeAlternatives=options;renderRouteAlternatives();
  if(dest.place?.id&&Number.isFinite(+summary?.length))roadDistanceCache.set(dest.place.id,+summary.length);
  offRouteCount=0;offRouteSince=0;
  if(navigating){requestAnimationFrame(()=>{if(navigating&&seq===routeSeq&&userPos)updateNav(userPos)});}
  else {if(draw)drawRoute(coords,fit);$('#routeDistance').textContent=fmtKm(summary?.length||0);$('#routeEta').textContent=fmtEta(summary?.time||0);$('#routeInstruction').textContent=instructionText(route.maneuvers[0])}
  return true;
 }catch{
  if(seq!==routeSeq||dest!==destination)return false;
  if(!navigating){$('#routeDistance').textContent='—';$('#routeEta').textContent='—';$('#routeInstruction').textContent=VG.t('Yol marşrutu hazırda alınmadı.');route=null;clearRouteLine();routeAlternatives=[];renderRouteAlternatives()}
  else $('#routeInstruction').textContent=VG.t('Marşrut yenilənmədi. Mövcud yol saxlanılır.');
  return false;
 }finally{clearTimeout(timeout);if(routeAbort===abort)routeAbort=null}
}
function renderRouteAlternatives(){let el=$('#avRouteAlternatives');if(!el){el=document.createElement('div');el.id='avRouteAlternatives';el.className='av-route-alternatives';$('#routeInstruction').after(el)}el.replaceChildren();el.hidden=routeAlternatives.length<2||navigating;el.style.setProperty('--route-count',String(Math.min(routeAlternatives.length,3)));if(el.hidden)return;routeAlternatives.forEach((opt,i)=>{const b=document.createElement('button');b.type='button';b.textContent=fmtKm(opt.summary?.length||0)+' · '+fmtEta(opt.summary?.time||0);b.setAttribute('aria-pressed',String(route===opt));b.onclick=()=>{if(navigating)return;route=opt;drawRoute(opt.coords,false);$('#routeDistance').textContent=fmtKm(opt.summary?.length||0);$('#routeEta').textContent=fmtEta(opt.summary?.time||0);$('#routeInstruction').textContent=instructionText(opt.maneuvers[0]);renderRouteAlternatives()};el.append(b)})}
function drawRoute(coords,fit=true){const data={type:'Feature',geometry:{type:'LineString',coordinates:coords}};if(map.getSource('av-route'))map.getSource('av-route').setData(data);else{map.addSource('av-route',{type:'geojson',data});map.addLayer({id:'av-route-line',type:'line',source:'av-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':7,'line-color':'#d31320','line-opacity':.92}})}if(fit){const b=new maplibregl.LngLatBounds();coords.forEach(c=>b.extend(c));map.fitBounds(b,{padding:70,maxZoom:16})}}
function persistNav(){if(!destination)return;localStorage.setItem(NAVKEY,JSON.stringify({placeId:destination.place?.id||null,lat:destination.lat,lng:destination.lng,name:destination.name,navigating:true,at:Date.now()}))}
async function restoreNavigation(){if(navigating||pendingRestore||routeAbort)return;try{const x=JSON.parse(localStorage.getItem(NAVKEY)||'null');if(!x?.navigating)return;pendingRestore=x;const p=x.placeId?places.find(v=>v.id===x.placeId):null;destination=p?{lat:+p.latitude,lng:+p.longitude,name:p.name,place:p}:{lat:+x.lat,lng:+x.lng,name:x.name};if(p){renderPlaceDetail(p);$('#placeSocial').hidden=true;$('#placeDm').href=`mesajlar.html?with=${encodeURIComponent(p.owner_id)}`}$('#placesSheet').hidden=true;$('#routePanel').hidden=false;if(userPos){pendingRestore=null;if(await buildRoute(destination,{fit:false}))await startNavigation(true)}}catch(e){console.warn('[AvtoVIP nav restore]',e)}}
async function startNavigation(restored=false){
 if(navigating)return;
 if(!destination||!userPos)return toast(VG.t('Marşrut hazır deyil.'),'error');
 if(!route||route.dest!==destination){if(!await buildRoute(destination,{fit:false,draw:false}))return; }
 if(!route?.coords?.length)return;
 navigating=true;osmSeq++;osmAbort?.abort();clearTimeout(osmTimer);renderRouteAlternatives();document.body.classList.add('places-navigating');$('#placesSheet').hidden=true;$('#savedPlacesPanel').hidden=true;persistNav();if(restored!==true)rememberRecent(destination);
 try{const lock=await navigator.wakeLock?.request('screen');if(!navigating){lock?.release?.().catch(()=>{});return}wakeLock=lock}catch{}
 if(!navigating)return;
 navFollowPaused=false;$('#startNav').innerHTML='<i class="fa-solid fa-stop"></i> '+VG.t('Bitir');$('#startNav').onclick=stopNavigation;
 route.geometry=routeGeometry(route.coords);drawRoute(route.coords,false);
 map.easeTo({center:[userPos.lng,userPos.lat],zoom:17.2,pitch:0,bearing:Number.isFinite(userPos.heading)?userPos.heading:map.getBearing(),duration:450});updateNav(userPos);
}
function stopNavigation(){
 navigating=false;routeSeq++;routeAbort?.abort();routeAbort=null;pendingRestore=null;renderRouteAlternatives();navFollowPaused=false;document.body.classList.remove('places-navigating','places-nav-detached');localStorage.removeItem(NAVKEY);clearInterval(routeTimer);routeTimer=null;wakeLock?.release?.().catch(()=>{});wakeLock=null;clearRouteLine();route=null;routeAlternatives=[];renderRouteAlternatives();$('#startNav').innerHTML='<i class="fa-solid fa-diamond-turn-right"></i> '+VG.t('Başla');$('#startNav').onclick=startNavigation;if(userPos)map.easeTo({center:[userPos.lng,userPos.lat],zoom:16,pitch:48,bearing:0,duration:420});scheduleOSM();
}
async function updateNav(pos){
 updateUserMarker();
 if(pendingRestore&&destination&&!navigating){pendingRestore=null;if(await buildRoute(destination,{fit:false}))await startNavigation(true);return}
 if(!navigating||!route)return;
 const navHeading=Number.isFinite(pos.heading)?pos.heading:(Number.isFinite(deviceHeading)?deviceHeading:map.getBearing());
 if(!navFollowPaused)map.easeTo({center:[pos.lng,pos.lat],bearing:navHeading,zoom:17.2,pitch:62,duration:400});
 const best=matchRoute(route,pos),g=route.geometry,tolerance=Math.max(.035,Math.min(.12,(Number(pos.accuracy)||20)*.0015));
 if(!best||best.d>tolerance){
  if(Number(pos.accuracy)>65)return;
  if(!offRouteSince)offRouteSince=Date.now();offRouteCount++;
  if(offRouteCount>=3&&Date.now()-offRouteSince>=3500&&Date.now()-lastRouteBuild>=10000&&!routeAbort){
   $('#routeInstruction').textContent=VG.t('Marşrut yenidən hesablanır...');await buildRoute(destination,{fit:false});
  }
  return;
 }
 offRouteCount=0;offRouteSince=0;
 g.progress=Math.max(g.progress,best.along);
 const point=routePoint(route,g.progress);g.index=point.i;
 const left=Math.max(0,g.total-g.progress),ratio=g.total?left/g.total:0;
 const remaining=[point.q,...route.coords.slice(point.i+1)];
 if(left>.002)drawRoute(remaining,false);else clearRouteLine();
 const km=Number(route.summary?.length),seconds=Number(route.summary?.time);
 $('#routeDistance').textContent=fmtKm(Number.isFinite(km)?km*ratio:left);
 $('#routeEta').textContent=left<.02?'—':fmtEta(Number.isFinite(seconds)?seconds*ratio:0);
 if(left<.025&&hav(pos,destination)<Math.max(.025,tolerance)){
  rememberRecent(destination,true);stopNavigation();$('#routeDistance').textContent='0 m';$('#routeEta').textContent='—';$('#routeInstruction').textContent=VG.t('Təyinat nöqtəsinə çatdınız.');return;
 }
 navInstruction(route,g.progress);
}
function setPosition(p,focus=false){if(!Number.isFinite(p.coords.accuracy)||p.coords.accuracy>120)return;userPos={lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,heading:p.coords.heading,speed:p.coords.speed};roadDistanceCache.clear();updateUserMarker();renderList();if(focus)map.easeTo({center:[userPos.lng,userPos.lat],zoom:16,pitch:0,duration:320});if(navigating)updateNav(userPos);else if(pendingRestore)updateNav(userPos);else if(destination)buildRoute(destination,{fit:false,draw:false});else restoreNavigation()}
function locate(){if(!navigator.geolocation)return toast('Bu cihaz konumu dəstəkləmir.','error');navFollowPaused=false;document.body.classList.remove('places-nav-detached');if(userPos){const h=navigating?(Number.isFinite(userPos.heading)?userPos.heading:(Number.isFinite(deviceHeading)?deviceHeading:map.getBearing())):0;map.easeTo({center:[userPos.lng,userPos.lat],zoom:navigating?17.2:16,pitch:0,bearing:h,duration:280});return}navigator.geolocation.getCurrentPosition(p=>setPosition(p,true),()=>toast('Konum icazəsi verilmədi.','error'),{enableHighAccuracy:true,timeout:8000,maximumAge:10000})}

function angleDelta(a,b){return((a-b+540)%360)-180}
function bindOrientation(){if(orientationBound||innerWidth>900)return;orientationBound=true;let filtered=null;const onOrientation=e=>{let raw=null;if(Number.isFinite(e.webkitCompassHeading))raw=e.webkitCompassHeading;else if(e.absolute===true&&Number.isFinite(e.alpha))raw=(360-e.alpha)%360;if(!Number.isFinite(raw))return;if(filtered==null)filtered=raw;else filtered=(filtered+angleDelta(raw,filtered)*.16+360)%360;if(deviceHeading==null||Math.abs(angleDelta(filtered,deviceHeading))>=2.5)deviceHeading=filtered;if(!navigating||navFollowPaused||!userPos||Number.isFinite(userPos.heading))return;const now=Date.now(),d=Math.abs(angleDelta(deviceHeading,map.getBearing()));if(d<4||now-lastCompassApply<220)return;lastCompassApply=now;map.easeTo({bearing:deviceHeading,duration:140,easing:t=>t})};const attach=()=>{window.addEventListener('deviceorientationabsolute',onOrientation,{passive:true});window.addEventListener('deviceorientation',onOrientation,{passive:true})};try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const once=async()=>{try{if(await DeviceOrientationEvent.requestPermission()==='granted')attach()}catch{}document.removeEventListener('pointerdown',once)};document.addEventListener('pointerdown',once,{passive:true})}else attach()}catch{}}
function enterSearchMode(){if(innerWidth>900)return;document.body.classList.add('places-searching');if(!navigating)$('#routePanel').hidden=true;$('#placesSheet').hidden=false;renderList();if(!searchHistoryArmed){history.pushState({...history.state,avPlacesSearch:true},'',location.href);searchHistoryArmed=true}}
function leaveSearchMode(){if(!document.body.classList.contains('places-searching'))return false;document.body.classList.remove('places-searching');searchHistoryArmed=false;$('#placeSearchInput')?.blur();if(navigating){$('#placesSheet').hidden=true;$('#routePanel').hidden=false}else if(destination){$('#placesSheet').hidden=true;$('#routePanel').hidden=false}else{$('#routePanel').hidden=true;$('#placesSheet').hidden=false}return true}
function markNavDetached(){if(innerWidth<=900&&navigating){navFollowPaused=true;document.body.classList.add('places-nav-detached')}}
function watch(){if(!navigator.geolocation)return;watchId=navigator.geolocation.watchPosition(p=>{if(!Number.isFinite(p.coords.accuracy)||p.coords.accuracy>120)return;const old=userPos,next={lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,heading:p.coords.heading,speed:p.coords.speed};if(old){const jump=hav(old,next),acc=Math.max(Number(old.accuracy)||0,Number(next.accuracy)||0);if(jump>.08&&Number(next.accuracy)>Math.max(30,Number(old.accuracy)||30))return;if(jump<.006&&(!Number.isFinite(next.heading)||Number(next.speed||0)<.5)){next.lat=old.lat;next.lng=old.lng}}userPos=next;updateUserMarker();if(!old||hav(old,next)>.003){if(!old||hav(old,next)>.2)roadDistanceCache.clear();if(!navigating)renderList();updateNav(next)}else if(navigating||pendingRestore)updateNav(next)},()=>{}, {enableHighAccuracy:true,maximumAge:2500,timeout:15000})}
async function socialToggle(table){if(!destination?.place||!sb)return;const u=me||await db.getUser();if(!u)return location.href='login.html?next=places.html';const place_id=destination.place.id,{data}=await sb.from(table).select('place_id').eq('place_id',place_id).eq('user_id',u.id).maybeSingle();if(data)await sb.from(table).delete().eq('place_id',place_id).eq('user_id',u.id);else await sb.from(table).insert({place_id,user_id:u.id});toast(table==='place_likes'?(data?'Bəyənmə geri götürüldü.':'Məkan bəyənildi.'):(data?'Saxlanılanlardan çıxarıldı.':'Məkan saxlanıldı.'),'success');await refreshSocialStats();if(table==='place_saves'&&!$('#savedPlacesPanel').hidden&&savedMode==='saved')loadSaved()}
async function placeComment(){
 const place=destination?.place;if(!place||place.vgDirectory||!sb)return;const u=me||await db.getUser();if(!u)return location.href='login.html?next=places.html';
 if(document.querySelector('.vg-place-comments'))return;const back=document.createElement('div');back.className='av-post-comments-modal place-comment-modal vg-place-comments';
 back.innerHTML=`<section class="av-post-comments-card" role="dialog" aria-modal="true"><header><strong>Şərhlər</strong><button type="button" data-close aria-label="Bağla">×</button></header><div class="av-post-comments-list"><div class="places-empty">Yüklənir...</div></div><div class="vg-place-edit-line" hidden><span>Şərhi redaktə et</span><button type="button" data-cancel>Ləğv et</button></div><div class="av-feed-emoji-panel" hidden></div><form class="av-post-comments-form"><button class="av-comment-emoji" type="button" aria-label="İfadələr"><i class="fa-regular fa-face-smile"></i></button><input maxlength="1200" placeholder="Şərh yaz..." autocomplete="off"><button type="submit" aria-label="Göndər"><i class="fa-solid fa-paper-plane"></i></button></form></section>`;
 document.body.append(back);history.pushState({...history.state,vgPlaceComments:true},'',location.href);
 const list=back.querySelector('.av-post-comments-list'),form=back.querySelector('form'),input=form.querySelector('input'),send=form.querySelector('[type=submit]'),editLine=back.querySelector('.vg-place-edit-line');let rows=[],editId=null,busy=false,request=0;
 window.avCommentEmoji?.(back.querySelector('.av-feed-emoji-panel'),back.querySelector('.av-comment-emoji'),input);
 const resize=()=>{const vv=window.visualViewport;back.style.setProperty('--av-kb',vv?Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px':'0px')};
 const close=()=>{window.removeEventListener('keydown',key);window.removeEventListener('popstate',close);window.visualViewport?.removeEventListener('resize',resize);back.remove()};const requestClose=()=>{if(history.state?.vgPlaceComments)history.back();else close()};const key=e=>{if(e.key==='Escape')requestClose()};window.addEventListener('keydown',key);window.addEventListener('popstate',close);window.visualViewport?.addEventListener('resize',resize);resize();
 back.querySelector('[data-close]').onclick=requestClose;back.onclick=e=>{if(e.target===back)requestClose()};
 const cancel=()=>{editId=null;input.value='';editLine.hidden=true;send.innerHTML='<i class="fa-solid fa-paper-plane"></i>';send.setAttribute('aria-label',VG.t('Göndər'))};back.querySelector('[data-cancel]').onclick=cancel;
 async function load(){const seq=++request;try{const {data,error}=await sb.from('place_comments').select('id,user_id,body,created_at').eq('place_id',place.id).order('created_at',{ascending:true}).limit(100);if(error)throw error;const result=data||[],ids=[...new Set(result.map(c=>c.user_id))];let people={};if(ids.length){const r=await sb.from('av_people').select('id,name,surname,avatar_url,membership_tier,is_verified').in('id',ids);for(const person of r.data||[])people[person.id]=person}if(seq!==request||!back.isConnected)return;rows=result;list.innerHTML=rows.map(c=>{const person=people[c.user_id]||{},name=[person.name,person.surname].filter(Boolean).join(' ')||VG.t(c.user_id===u.id?'Siz':'İstifadəçi'),href='user.html?id='+encodeURIComponent(c.user_id);return `<div class="av-post-comment" data-comment-id="${esc(c.id)}"><a class="vg-place-comment-avatar" href="${href}"><img src="${esc(person.avatar_url||'assets/img/brand/icon-192.png')}" alt=""></a><div><strong><a class="av-comment-author" href="${href}" data-no-static-i18n>${esc(name)}</a>${person.is_verified?(window.AvtoVIPIdentity?.verifiedBadge?.(16)||'<span class="av-user-verified av-user-verified--16" title="Təsdiqlənmiş hesab" aria-label="Təsdiqlənmiş hesab"><img src="assets/img/identity/mavi-tik-16x16.svg" alt="" aria-hidden="true"></span>'):''}<time>${esc(new Date(c.created_at).toLocaleString(lang()))}</time></strong><p>${esc(c.body)}</p>${c.user_id===u.id?`<div class="av-post-comment-actions"><button type="button" data-edit="${esc(c.id)}">Redaktə et</button><button type="button" data-delete="${esc(c.id)}">Sil</button></div>`:''}</div></div>`}).join('')||'<div class="places-empty">Hələ şərh yoxdur.</div>'}catch{if(back.isConnected)list.textContent=VG.t('Şərhlər yüklənmədi.');}}
 const mutate=async fn=>{if(busy)return false;busy=true;send.disabled=true;try{const {error}=await fn();if(error)throw error;await load();if(destination?.place?.id===place.id)refreshSocialStats(place);return true}catch(e){toast(e.message||VG.t('Əməliyyat alınmadı.'),'error');return false}finally{busy=false;send.disabled=false}};
 form.onsubmit=async e=>{e.preventDefault();const body=input.value.trim();if(!body||busy)return;const id=editId;if(await mutate(()=>id?sb.from('place_comments').update({body}).eq('id',id).eq('place_id',place.id).eq('user_id',u.id):sb.from('place_comments').insert({place_id:place.id,user_id:u.id,body}))){cancel();list.scrollTop=list.scrollHeight}};
 list.onclick=async e=>{const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');if(busy)return;const item=rows.find(c=>c.id===(edit?.dataset.edit||del?.dataset.delete)&&c.user_id===u.id);if(!item)return;if(edit){editId=item.id;input.value=item.body;editLine.hidden=false;send.innerHTML='<i class="fa-solid fa-check"></i>';send.setAttribute('aria-label',VG.t('Yadda saxla'));input.focus()}else if(await window.VGNotice(VG.t('Şərh silinsin?'),{confirm:true})){if(await mutate(()=>sb.from('place_comments').delete().eq('id',item.id).eq('place_id',place.id).eq('user_id',u.id))&&editId===item.id)cancel()}};
 await load();
}
// Son istifadə edilmiş təyinatlar: yalnız bu cihazda, hesab üzrə ayrı saxlanılır.
const recentKey=()=> 'vg34-places-recent:'+ (me?.id||'guest');
function recentRows(){try{const v=JSON.parse(localStorage.getItem(recentKey())||'[]');return Array.isArray(v)?v.filter(x=>x?.id&&Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)).slice(0,40):[]}catch{return []}}
function rememberRecent(dest,arrived=false){
 if(!dest||!Number.isFinite(dest.lat)||!Number.isFinite(dest.lng))return;
 const p=dest.place||{},id=p.id||'point:'+dest.lat.toFixed(5)+':'+dest.lng.toFixed(5);
 const item={id,name:dest.name||p.name,latitude:dest.lat,longitude:dest.lng,category_key:p.category_key||'other',subcategory:p.subcategory,osmSubtype:p.osmSubtype,city:p.city,region:p.region||p.state,address:p.address,country:p.country,country_code:p.country_code,vgDirectory:!!p.vgDirectory,vgOSM:!!p.vgOSM,vgRegional:!!p.vgRegional,source:p.source,logo_url:p.logo_url||null,point:!dest.place,arrived,usedAt:Date.now()};
 try{localStorage.setItem(recentKey(),JSON.stringify([item,...recentRows().filter(x=>x.id!==id)].slice(0,40)))}catch{}
}
let savedMode='saved';
function openSavedPanel(mode='saved'){document.body.classList.remove('places-searching');$('#placeSearchInput')?.blur();$('#savedPlacesPanel').hidden=false;$('#placesSheet').hidden=true;$('#routePanel').hidden=true;setSavedMode(mode)}
function setSavedMode(mode){savedMode=mode;$('#savedPlacesPanel header strong').textContent=VG.t(mode==='recent'?'Son istifadə olunan məkanlar':'Saxlanılan məkanlar');$('#vgSavedTab').setAttribute('aria-pressed',String(mode==='saved'));$('#vgRecentTab').setAttribute('aria-pressed',String(mode==='recent'));$('#savedPlacesList').hidden=mode!=='saved';$('#vgRecentList').hidden=mode!=='recent';if(mode==='recent')renderRecent();else loadSaved()}
// Köhnə tarixçədə loqo sahəsi olmaya bilər; cari məkan məlumatından bərpa edin.
const RECENT_BRAND_LOGO='assets/img/brand/icon-192.png';
const recentLogoInFlight=new Set();
function recentLogo(p){
 const live=places.find(x=>x.id===p.id&&!x.vgHistory);
 return (live?live.logo_url:p.logo_url)||RECENT_BRAND_LOGO;
}
function applyRecentLogos(root,logos){
 root.querySelectorAll('[data-recent]').forEach(row=>{
  const img=row.querySelector('.vg-recent-logo'),logo=logos.get(row.dataset.recent)||RECENT_BRAND_LOGO;
  if(img&&logos.has(row.dataset.recent)&&img.getAttribute('src')!==logo)img.src=logo;
 });
}
async function hydrateRecentLogos(root,rows){
 const key=recentKey(),logos=new Map(),missing=[];
 for(const p of rows){
  if(p.point)continue;
  const live=places.find(x=>x.id===p.id&&!x.vgHistory);
  if(live){if(p.logo_url!==(live.logo_url||null))logos.set(p.id,live.logo_url||null)}
  else if(!p.vgDirectory&&p.logo_url===undefined&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.id)&&!recentLogoInFlight.has(key+'|'+p.id))missing.push(p.id);
 }
 const save=()=>{if(recentKey()!==key||!logos.size)return;try{localStorage.setItem(key,JSON.stringify(recentRows().map(p=>logos.has(p.id)?{...p,logo_url:logos.get(p.id)}:p)))}catch{}applyRecentLogos(root,logos)};
 save();
 if(!sb||!missing.length)return;
 missing.forEach(id=>recentLogoInFlight.add(key+'|'+id));
 try{
  const {data,error}=await sb.from('places').select('id,logo_url').eq('status','active').in('id',missing);
  if(error||recentKey()!==key)return;
  logos.clear();
  for(const p of data||[]){const live=places.find(x=>x.id===p.id&&!x.vgHistory);logos.set(p.id,(live?live.logo_url:p.logo_url)||null)}
  save();
 }catch{}finally{missing.forEach(id=>recentLogoInFlight.delete(key+'|'+id))}
}
function renderRecent(){
 const root=$('#vgRecentList'),rows=recentRows();
 root.innerHTML=rows.length?rows.map(p=>`<div class="saved-place-row vg-recent-row" data-recent="${esc(p.id)}"><img class="place-row-logo vg-recent-logo" src="${esc(recentLogo(p))}" alt=""><div><strong>${esc(p.name)}</strong><small data-no-static-i18n>${esc(placeLocation(p))}</small><small>${esc(new Date(p.usedAt).toLocaleDateString(lang()))} · ${VG.t(p.arrived?'Çatdınız':'Marşrut')}</small></div><button type="button" class="unsave" data-forget="${esc(p.id)}" aria-label="${esc(VG.t('Sil'))}"><i class="fa-solid fa-xmark"></i></button></div>`).join(''):'<div class="places-empty">'+VG.t('Hələ istifadə edilmiş marşrut yoxdur.')+'</div>';
 root.querySelectorAll('.vg-recent-logo').forEach(img=>{const fallback=()=>{if(img.getAttribute('src')!==RECENT_BRAND_LOGO)img.src=RECENT_BRAND_LOGO};img.onerror=fallback;if(img.complete&&!img.naturalWidth)fallback()});
 hydrateRecentLogos(root,rows);
 root.onclick=async e=>{const remove=e.target.closest('[data-forget]');if(remove){try{localStorage.setItem(recentKey(),JSON.stringify(recentRows().filter(x=>x.id!==remove.dataset.forget)))}catch{}renderRecent();return}
 const row=e.target.closest('[data-recent]'),p=rows.find(x=>x.id===row?.dataset.recent);if(!p)return;
 if(p.point){if(navigating)stopNavigation();destination={lat:p.latitude,lng:p.longitude,name:p.name};$('#savedPlacesPanel').hidden=true;$('#placesSheet').hidden=true;$('#placeDetail').innerHTML='';$('#placeSocial').hidden=true;$('#routePanel').hidden=false;map.flyTo({center:[p.longitude,p.latitude],zoom:16,pitch:0});buildRoute(destination);return}
 let live=places.find(x=>x.id===p.id);
 if(!live&&!p.vgDirectory&&sb){const {data}=await sb.from('places').select('*').eq('id',p.id).eq('status','active').maybeSingle();live=data}
 if(!live&&!p.vgDirectory)return toast(VG.t('Məkan artıq əlçatan deyil.'),'error');
 if(!live){live={...p,vgHistory:true};places.push(live)}
 if(activeCategory&&activeCategory!==live.category_key){activeCategory='';document.querySelectorAll('#placeChips [data-cat]').forEach(b=>b.classList.toggle('active',!b.dataset.cat))}
 selectPlace(live);renderMarkers()
 }
}
async function loadSaved(){const root=$('#savedPlacesList');if(!me){root.innerHTML='<div class="places-empty">Saxlanılan məkanlar üçün giriş edin.</div>';return}const {data,error}=await sb.from('place_saves').select('place_id').eq('user_id',me.id);if(error){root.innerHTML=`<div class="places-empty">${esc(error.message)}</div>`;return}const ids=(data||[]).map(x=>x.place_id),rows=ids.map(id=>places.find(p=>p.id===id)).filter(Boolean);root.innerHTML=rows.length?rows.map(p=>{const d=userPos?hav(userPos,{lat:+p.latitude,lng:+p.longitude}):null;return `<div class="saved-place-row" data-saved-place="${p.id}"><img src="${esc(p.logo_url||'assets/img/brand/icon-192.png')}" alt=""><div><strong>${esc(p.name)}</strong><small>${d!=null?fmtKm(d):''}</small></div><button class="unsave" data-unsave="${p.id}" aria-label="Saxlanılanlardan çıxar"><i class="fa-solid fa-bookmark"></i></button></div>`}).join(''):'<div class="places-empty">Saxlanılan məkan yoxdur.</div>';root.onclick=async e=>{const u=e.target.closest('[data-unsave]');if(u){e.stopPropagation();await sb.from('place_saves').delete().eq('user_id',me.id).eq('place_id',u.dataset.unsave);return loadSaved()}const r=e.target.closest('[data-saved-place]');if(r){const p=places.find(x=>x.id===r.dataset.savedPlace);if(p)selectPlace(p)}}}
function syncPlacesViewport(){if(innerWidth>900)return;const header=document.querySelector('.site-header'),nav=document.querySelector('.bottom-nav');const hb=header?Math.ceil(header.getBoundingClientRect().bottom):0,nh=nav?Math.ceil(nav.getBoundingClientRect().height):0;document.documentElement.style.setProperty('--places-header-bottom',hb+'px');document.documentElement.style.setProperty('--places-nav-height',nh+'px');requestAnimationFrame(()=>map?.resize?.())}
window.addEventListener('resize',syncPlacesViewport,{passive:true});window.visualViewport?.addEventListener('resize',syncPlacesViewport,{passive:true});
async function boot(){syncPlacesViewport();bindListScroll();if(db){me=await db.getUser();profile=me?await db.getProfile(me.id):null}map=new maplibregl.Map({container:'placesMap',style:'https://tiles.openfreemap.org/styles/liberty',center:[47.7,40.4],zoom:6,pitch:0,bearing:0,canvasContextAttributes:{antialias:true},attributionControl:false});map.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-right');map.on('load',()=>{mergePlaces();renderMarkers();renderList(false);loadPlaces();const params=new URLSearchParams(location.search),lat=Number(params.get('lat')),lng=Number(params.get('lng'));if(params.has('osm')&&params.has('lat')&&params.has('lng')&&Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=85&&Math.abs(lng)<=180){map.jumpTo({center:[lng,lat],zoom:14});scheduleOSM()}else{scheduleOSM();locate()}});map.on('moveend',scheduleOSM);map.on('idle',()=>{clearTimeout(tileRefresh);tileRefresh=setTimeout(refreshTilePlaces,220)});map.on('movestart',()=>{clearTimeout(osmTimer);osmSeq++;osmAbort?.abort()});map.on('dragstart',e=>{if(e.originalEvent)markNavDetached()});map.on('zoomstart',e=>{if(e.originalEvent)markNavDetached()});map.on('rotatestart',e=>{if(e.originalEvent)markNavDetached()});chips();watch();bindOrientation();$('#placeSearchForm').onsubmit=search;const searchInput=$('#placeSearchInput');searchInput.addEventListener('focus',enterSearchMode);searchInput.addEventListener('input',e=>{activeSearch=e.target.value||'';if(innerWidth<=900)enterSearchMode();if(!navigating)$('#routePanel').hidden=true;$('#placesSheet').hidden=false;renderList()});window.addEventListener('popstate',()=>{if(document.querySelector('.vg-place-comments'))return;const light=document.querySelector('.av-place-top-lightbox');if(light){light.remove();return}const info=document.querySelector('.av-place-info-overlay');if(info){info.querySelector('.av-place-info-close')?.click();return}if(document.body.classList.contains('places-searching'))leaveSearchMode();else searchHistoryArmed=false});$('#locateMe').onclick=locate;$('#toggle3d').onclick=()=>map.easeTo({pitch:map.getPitch()>20?0:58,duration:650});$('#pickDestination').onclick=()=>{toast('Xəritədə getmək istədiyiniz nöqtəyə toxunun.');map.once('click',e=>{if(navigating)stopNavigation();destination={lng:e.lngLat.lng,lat:e.lngLat.lat,name:'Seçilmiş nöqtə'};$('#placesSheet').hidden=true;buildRoute(destination)})};$('#startNav').onclick=startNavigation;$('#closeRoute').onclick=()=>{$('#routePanel').hidden=true;stopNavigation();destination=null;$('#placesSheet').hidden=false;$('#placeDetail').innerHTML='';if(map.getLayer('av-route-line'))map.removeLayer('av-route-line');if(map.getSource('av-route'))map.removeSource('av-route')};$('#placeLike').onclick=()=>socialToggle('place_likes');$('#placeSave').onclick=()=>socialToggle('place_saves');$('#placeComment').onclick=placeComment;$('#placeShare').onclick=async()=>{if(!destination)return;const url=new URL(location.href);if(destination.place?.vgOSM){url.searchParams.delete('place');url.searchParams.set('osm',destination.place.id);url.searchParams.set('lat',destination.lat);url.searchParams.set('lng',destination.lng)}else if(destination.place?.id)url.searchParams.set('place',destination.place.id);let shared=false;if(navigator.share){try{await navigator.share({title:destination.name,url:url.href});shared=true}catch{}}else{await navigator.clipboard?.writeText(url.href);toast('Məkan linki kopyalandı.');shared=true}if(shared&&destination.place?.id&&!destination.place.vgDirectory&&sb){const u=me||await db.getUser();await sb.from('place_shares').insert({place_id:destination.place.id,user_id:u?.id||null}).then(()=>{}).catch(()=>{});refreshSocialStats()}};$('#placesCleanToggle').onclick=()=>{document.body.classList.toggle('places-clean-map');$('#placesCleanToggle i').className=document.body.classList.contains('places-clean-map')?'fa-solid fa-compress':'fa-solid fa-expand';setTimeout(()=>map.resize(),180)};$('#savedPlacesToggle').onclick=()=>openSavedPanel('saved');$('#savedPlacesToggleMobile').onclick=()=>openSavedPanel('saved');$('#recentPlacesToggle').onclick=()=>openSavedPanel('recent');$('#vgSavedTab').onclick=()=>setSavedMode('saved');$('#vgRecentTab').onclick=()=>setSavedMode('recent');$('#closeSavedPlaces').onclick=()=>{$('#savedPlacesPanel').hidden=true;$('#placesSheet').hidden=false};$('#externalNav').onclick=()=>{if(destination){rememberRecent(destination);window.open(`https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}`,'_blank','noopener')}};if(sb)sb.channel('places-live').on('postgres_changes',{event:'*',schema:'public',table:'places'},()=>loadPlaces()).subscribe()}
boot();window.addEventListener('pagehide',()=>{wakeLock?.release?.().catch(()=>{})});
