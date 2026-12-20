(() => {
'use strict';
const db=window.avtoDb,$=id=>document.getElementById(id);
let user;
const expected=new URL(location.href).searchParams.get('id');
const status=(s,error=false)=>{$('result').textContent=s;$('result').classList.toggle('error',error)};
async function refresh(){
 const r=await db.client.from('vg_studio_publishers').select('approved_at,enabled').eq('user_id',user.id).maybeSingle();
 if(r.error)throw Error(r.error.message);
 $('approve').hidden=!!r.data?.approved_at;$('revoke').hidden=!r.data?.approved_at;
 $('state').textContent=r.data?.approved_at?(r.data.enabled?'Yayım icazəsi aktivdir.':'Yayım icazəsi təsdiqlənib. Admin paneldə aktivləşdirilməlidir.'):'Yayım icazəsi hələ verilməyib.';
}
async function setConsent(p_approve){
 $('approve').disabled=$('revoke').disabled=true;status('');
 try{const r=await db.client.rpc('vg_studio_publisher_consent',{p_approve});if(r.error)throw Error(r.error.message);await refresh();status(p_approve?'İcazə verildi. İndi admin paneldə bu hesabı aktiv edin.':'İcazə geri götürüldü.');}
 catch(e){status(e.message,true)}
 finally{$('approve').disabled=$('revoke').disabled=false}
}
async function init(){
 if(!db)throw Error('Sistemə qoşulmaq mümkün olmadı.');
 user=await db.requireAuth(false);
 if(!user){$('state').textContent='İcazəni vermək üçün həmin hesabla daxil olun.';const a=document.createElement('a');a.className='action';a.href='login.html?next='+encodeURIComponent('yayim-icaze.html'+location.search);a.textContent='Hesaba daxil ol';$('state').after(a);return}
 if(expected&&expected!==user.id){$('state').textContent='Bu link başqa hesaba məxsusdur. Həmin yayım hesabına keçib linki yenidən açın.';return}
 const profile=await db.getProfile(user.id);if(!profile||profile.status!=='active'||profile.role==='admin'){ $('state').textContent='Bu səhifə aktiv, admin olmayan yayım hesabları üçündür.';return }
 $('name').textContent=[profile.name,profile.surname].filter(Boolean).join(' ')||user.email||'Hesab';$('info').textContent=[user.email,profile.country_code,profile.city].filter(Boolean).join(' · ');
 if(profile.avatar_url){try{const u=new URL(profile.avatar_url,location.href);if(['https:','http:'].includes(u.protocol))$('avatar').src=u.href}catch{}}
 $('profile').hidden=false;await refresh();
 $('approve').onclick=()=>setConsent(true);$('revoke').onclick=()=>setConsent(false);
}
init().catch(e=>{ $('state').textContent='Yayım icazəsi açıla bilmədi.';status(e.message,true) });
})();
