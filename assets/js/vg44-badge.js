/* Per-account, last verified navigation counts. Do not infer unread counts from the DOM. */
(()=>{'use strict';
const base='avtovip-auth',valid=/^avtovip-auth(?:-[a-f0-9]{32})?$/;
function identity(){try{const slot=valid.test(localStorage.avActive||'')?localStorage.avActive:base;const session=JSON.parse(localStorage.getItem(slot)||'null');if(!session?.user?.id||!session.access_token)return null;return {slot,uid:session.user.id}}catch{return null}}
function key(x,kind){return 'vg44-nav:'+x.slot+':'+x.uid+':'+kind}
function read(uid,kind){const x=identity();if(!x||x.uid!==uid)return null;try{const v=JSON.parse(localStorage.getItem(key(x,kind))||'null');return Number.isSafeInteger(v?.count)&&v.count>=0&&Date.now()-v.at<86400000?v.count:null}catch{return null}}
function put(b,count){if(!b)return;b.textContent=count>99?'99+':count||'';b.hidden=!count}
function paint(){const x=identity(),bell=read(x?.uid,'bell')??0;let messages=read(x?.uid,'messages');if(messages==null&&x){try{const old=JSON.parse(sessionStorage.getItem('avtovip-message-badge')||'null');if(old?.uid===x.uid&&Number.isSafeInteger(old.count)&&old.count>=0)messages=old.count}catch{}}messages??=0;put(document.getElementById('notificationBadge'),bell);for(const a of document.querySelectorAll(':is(.bottom-nav,.side-nav) a:is([data-nav="messages"],[href="mesajlar.html"])')){let b=a.querySelector('[id="messageBadge"],[data-message-nav-badge]');if(!b){b=document.createElement('b');b.dataset.messageNavBadge='';a.append(b)}put(b,messages)}}
function write(uid,kind,count){const x=identity();if(!x||x.uid!==uid||!Number.isSafeInteger(count)||count<0)return;try{localStorage.setItem(key(x,kind),JSON.stringify({count,at:Date.now()}))}catch{}}
window.VG44Badge={read,write,paint};
addEventListener('storage',e=>{if(!e.key||valid.test(e.key)||e.key==='avActive'||e.key.startsWith('vg44-nav:'))paint()});
addEventListener('pageshow',e=>{if(e.persisted)paint()});
document.addEventListener('DOMContentLoaded',paint,{once:true});
})();
