/* VelozaGo — Reels üçün kiçik JPEG örtükləri; video faylları dəyişdirilmir. */
(()=>{'use strict';
const sb=window.avtoDb?.client;if(!sb)return;
const memory=new Map(), missing=new Map(), pending=new Map(), LIMIT=28000;
const valid=p=>typeof p==='string'&&p.length<=LIMIT&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p);
const key=(id,url)=>id+'|'+url;
const get=(id,url)=>memory.get(key(id,url))||'';
let dbPromise;
function db(){return dbPromise||=(new Promise(resolve=>{try{const timer=setTimeout(()=>resolve(null),1200);const r=indexedDB.open('vg-reel-covers',1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore('covers',{keyPath:'id'});s.createIndex('time','time')};r.onsuccess=()=>{clearTimeout(timer);resolve(r.result)};r.onerror=r.onblocked=()=>{clearTimeout(timer);resolve(null)}}catch{resolve(null)}}))}
async function cached(id,url){const d=await db();if(!d)return '';return new Promise(resolve=>{try{const r=d.transaction('covers').objectStore('covers').get(id);r.onsuccess=()=>resolve(r.result?.url===url&&valid(r.result.poster)?r.result.poster:'');r.onerror=()=>resolve('')}catch{resolve('')}})}
async function cache(id,url,poster){const d=await db();if(!d)return;try{const t=d.transaction('covers','readwrite'),s=t.objectStore('covers');s.put({id,url,poster,time:Date.now()});const n=s.count();n.onsuccess=()=>{let excess=n.result-350;if(excess<=0)return;const c=s.index('time').openCursor();c.onsuccess=()=>{if(c.result&&excess-->0){c.result.delete();c.result.continue()}}}}catch{}}
function remember(id,url,poster,persist=true){if(!id||!url||!valid(poster))return false;const k=key(id,url);if(memory.get(k)===poster)return true;memory.set(k,poster);missing.delete(k);while(memory.size>350)memory.delete(memory.keys().next().value);if(persist)cache(id,url,poster);window.dispatchEvent(new CustomEvent('vg-reel-poster',{detail:{id,url,poster}}));return true}
async function hydrate(rows){const list=rows.filter(p=>p.id&&p.media_urls?.[0]).map(p=>({id:p.id,url:p.media_urls[0]}));const tasks=[];const batch=[];
for(const p of list){const k=key(p.id,p.url);if(get(p.id,p.url))continue;if(pending.has(k)){tasks.push(pending.get(k));continue}if((missing.get(k)||0)>Date.now())continue;batch.push(p)}
if(batch.length){const task=(async()=>{const needs=[];await Promise.all(batch.map(async p=>{const c=await cached(p.id,p.url);if(c)remember(p.id,p.url,c,false);else needs.push(p)}));if(!needs.length)return;try{const r=await sb.from('reel_posters').select('post_id,media_url,poster').in('post_id',needs.map(p=>p.id));if(!r.error){for(const p of r.data||[]){if(needs.some(n=>n.id===p.post_id&&n.url===p.media_url))remember(p.post_id,p.media_url,p.poster)}for(const p of needs)if(!get(p.id,p.url))missing.set(key(p.id,p.url),Date.now()+120000)}}catch{}})();for(const p of batch)pending.set(key(p.id,p.url),task);tasks.push(task.finally(()=>batch.forEach(p=>pending.delete(key(p.id,p.url)))))}
await Promise.allSettled(tasks)}
function frame(v,max=384){if(!v||v.readyState<2||!v.videoWidth||!v.videoHeight)return null;const c=document.createElement('canvas'),scale=Math.min(1,max/Math.max(v.videoWidth,v.videoHeight));c.width=Math.max(1,Math.round(v.videoWidth*scale));c.height=Math.max(1,Math.round(v.videoHeight*scale));try{c.getContext('2d').drawImage(v,0,0,c.width,c.height);return c}catch{return null}}
function encode(c){if(!c)return '';try{for(let size=384;size>=144;size-=80){const scale=Math.min(1,size/Math.max(c.width,c.height));const copy=document.createElement('canvas');copy.width=Math.max(1,Math.round(c.width*scale));copy.height=Math.max(1,Math.round(c.height*scale));copy.getContext('2d').drawImage(c,0,0,copy.width,copy.height);for(const q of [.75,.58,.42]){const p=copy.toDataURL('image/jpeg',q);if(valid(p))return p}}}catch{}return ''}
function capture(url,{host,signal,timeout=8500,cors=true}={}){return new Promise(resolve=>{if(signal?.aborted)return resolve(null);const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.setAttribute('disableRemotePlayback','');v.preload='auto';v.className='av-ios-thumb-active';if(cors&&/^https?:/i.test(url))v.crossOrigin='anonymous';if(!host){v.style.cssText='position:fixed;left:0;bottom:0;width:2px;height:2px;pointer-events:none;z-index:-1';host=document.body}let done=false,seeked=false,frameId=null,playTimer,deadline,lastDark=null;const started=performance.now();
const finish=result=>{if(done)return;done=true;clearTimeout(deadline);clearTimeout(playTimer);if(frameId!=null)v.cancelVideoFrameCallback?.(frameId);signal?.removeEventListener('abort',abort);v.pause();v.removeAttribute('src');v.load();v.remove();resolve(result)};
const abort=()=>finish(null);
const take=(force=false)=>{if(done||v.seeking)return;const c=frame(v);if(!c)return;try{const x=document.createElement('canvas');x.width=x.height=8;const ctx=x.getContext('2d');ctx.drawImage(c,0,0,8,8);const d=ctx.getImageData(0,0,8,8).data;if(!force&&performance.now()-started<1800&&d.every((n,i)=>i%4===3||n<12)){lastDark=c;return}}catch{}finish({canvas:c,poster:encode(c)})};
const presented=()=>{if(done)return;if(v.requestVideoFrameCallback&&frameId==null)frameId=v.requestVideoFrameCallback(()=>{frameId=null;take()});else if(!v.requestVideoFrameCallback)take()};
v.addEventListener('loadedmetadata',()=>{try{if(Number.isFinite(v.duration)&&v.duration>.25){seeked=true;v.currentTime=Math.min(.25,v.duration*.1)}}catch{}});
v.addEventListener('seeked',()=>{presented();if(!v.requestVideoFrameCallback)take()});
v.addEventListener('loadeddata',()=>{if(!seeked){presented();if(!v.requestVideoFrameCallback)take()}});v.addEventListener('timeupdate',()=>{if(!done)take()});
v.addEventListener('playing',presented);v.addEventListener('error',abort,{once:true});
signal?.addEventListener('abort',abort,{once:true});host.append(v);deadline=setTimeout(()=>{take(true);if(lastDark)finish({canvas:lastDark,poster:encode(lastDark)});else finish(null)},timeout);playTimer=setTimeout(()=>{if(!done)v.play().catch(()=>{})},350);v.src=url;v.load();
})}
async function fromFile(file){const url=URL.createObjectURL(file);try{return (await capture(url,{timeout:6000}))?.poster||''}finally{URL.revokeObjectURL(url)}}
async function store(id,url,poster){if(!remember(id,url,poster))return false;try{const r=await sb.from('reel_posters').upsert({post_id:id,media_url:url,poster},{onConflict:'post_id'});return !r.error}catch{return false}}
async function backfill(button,status){let controller=null;button.onclick=async()=>{if(controller){controller.abort();return}controller=new AbortController();const signal=controller.signal;button.textContent='Dayandır';let cursor=null,ok=0,failed=0;try{while(!signal.aborted){const r=await sb.rpc('vg_missing_reel_posters',{p_after:cursor,p_limit:20});if(r.error)throw r.error;const rows=r.data||[];if(!rows.length)break;for(let i=0;i<rows.length&&!signal.aborted;i+=2){await Promise.all(rows.slice(i,i+2).map(async p=>{const result=await capture(p.media_url,{signal,timeout:14000});if(signal.aborted)return;if(result?.poster&&await store(p.post_id,p.media_url,result.poster))ok++;else failed++;status.textContent='Hazır: '+ok+' · Alınmadı: '+failed}));}cursor=rows.at(-1).post_id;}status.textContent=(signal.aborted?'Dayandırıldı. ':'Tamamlandı. ')+'Hazır: '+ok+' · Alınmadı: '+failed+(failed?' (yenidən yoxlayın)':'')}catch(e){status.textContent='Önizləmə: '+(e.message||'Xəta')}finally{controller=null;button.textContent='Reels önizləmələrini hazırla'}}}
// Shared card thumbnails. No full-video files are persisted and no background DB writes.
const escapeAttr=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function markup(id,url){const poster=get(id,url);return `<span class="vg44-cover" data-vg-cover-id="${escapeAttr(id)}" data-vg-cover-url="${escapeAttr(url)}"><span class="vg44-cover-fallback" aria-hidden="true"><i class="fa-solid fa-video"></i></span><img class="vg44-cover-image" alt="" decoding="async" ${poster?'src="'+escapeAttr(poster)+'"':'hidden'}></span>`}
const observed=new WeakSet(),visible=new Set(),busy=new Map(),attempts=new WeakMap(),waiting=new WeakSet();
let previewTimer=0,suspended=false;
function showCover(el,poster,canvas){if(!el.isConnected)return;const im=el.querySelector('img');if(poster){if(im.getAttribute('src')!==poster)im.src=poster;im.hidden=false;el.querySelector('canvas')?.remove()}else if(canvas){canvas.className='vg44-cover-image';el.append(canvas)}else return;el.classList.add('vg44-cover-ready');el.querySelector('.vg44-cover-fallback')?.setAttribute('hidden','')}
function queue(delay=20){clearTimeout(previewTimer);previewTimer=setTimeout(runQueue,delay)}
const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)}queue()},{rootMargin:'500px 0px'}):null;
async function generate(el){const id=el.dataset.vgCoverId,url=el.dataset.vgCoverUrl,k=key(id,url);const controller=new AbortController();busy.set(k,controller);try{
 let result=await capture(url,{host:el,signal:controller.signal,timeout:6500});
 if(!result&&!controller.signal.aborted)result=await capture(url,{host:el,signal:controller.signal,cors:false,timeout:6500});
 if(controller.signal.aborted)return;
 if(result?.poster){remember(id,url,result.poster);showCover(el,result.poster)}
 else if(result?.canvas)showCover(el,'',result.canvas);
 else attempts.set(el,(attempts.get(el)||0)+1);
 }catch{attempts.set(el,(attempts.get(el)||0)+1)}finally{busy.delete(k);queue(1200)}}
function runQueue(){if(suspended||document.hidden||navigator.connection?.saveData)return;for(const el of [...visible])if(!el.isConnected){visible.delete(el);observer?.unobserve(el)}
 const candidates=[...visible].filter(el=>!el.classList.contains('vg44-cover-ready')&&!waiting.has(el)&&(attempts.get(el)||0)<2&&el.getClientRects().length).sort((a,b)=>Math.abs(a.getBoundingClientRect().top)-Math.abs(b.getBoundingClientRect().top));
 for(const el of candidates){if(busy.size>=2)break;const id=el.dataset.vgCoverId,url=el.dataset.vgCoverUrl,p=get(id,url);if(p)showCover(el,p);else if(!busy.has(key(id,url)))generate(el)}}
function bindGrid(root){if(!root)return;const nodes=[...root.querySelectorAll('[data-vg-cover-id][data-vg-cover-url]')].filter(el=>!observed.has(el));
 if(!nodes.length){queue();return}
 for(const el of nodes){observed.add(el);waiting.add(el);const p=get(el.dataset.vgCoverId,el.dataset.vgCoverUrl);if(p)showCover(el,p);if(observer)observer.observe(el);else visible.add(el)}
 const rows=nodes.map(el=>({id:el.dataset.vgCoverId,media_urls:[el.dataset.vgCoverUrl]}));
 Promise.race([hydrate(rows).catch(()=>{}),new Promise(r=>setTimeout(r,700))]).finally(()=>{for(const el of nodes){waiting.delete(el);const p=get(el.dataset.vgCoverId,el.dataset.vgCoverUrl);if(p)showCover(el,p)}queue()});
}
window.addEventListener('vg-reel-poster',e=>{for(const el of document.querySelectorAll('[data-vg-cover-id]'))if(el.dataset.vgCoverId===e.detail.id&&el.dataset.vgCoverUrl===e.detail.url)showCover(el,e.detail.poster)});
document.addEventListener('av-grid-suspend',()=>{suspended=true;for(const c of busy.values())c.abort()});
document.addEventListener('av-grid-resume',()=>{suspended=false;queue()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const c of busy.values())c.abort()}else queue()});
window.VGReelPosters={get,hydrate,remember,frame,encode,capture,fromFile,store,markup,bindGrid};
document.addEventListener('DOMContentLoaded',()=>{const b=document.getElementById('vgReelPosterBackfill'),s=document.getElementById('vgReelPosterStatus');if(b&&s)backfill(b,s)});
})();
