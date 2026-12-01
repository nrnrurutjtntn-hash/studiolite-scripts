/* SL V2 add-on: حسابات + أنظمة متعددة الملفات + VIP بأكواد شخصية. يعتمد على sb و esc و toast و doCopy من الملف الأصلي */
(()=>{
const lk=document.createElement('link');lk.rel='stylesheet';lk.href='v2.css';document.head.appendChild(lk);
const $=s=>document.querySelector(s),E=s=>esc(s==null?'':s);
let me=null,role='member',vip=false,P=[],files=[],cur=null,fi=0,favs=new Set(),until=null,onlyFav=false,sortBy='new';
const staff=()=>role==='admin'||role==='owner';
const ov=document.createElement('div');ov.className='overlay';ov.innerHTML='<div class="admin-modal" id="v2box" style="max-width:780px"></div>';document.body.appendChild(ov);
ov.onclick=e=>{if(e.target===ov)hide()};
const show=h=>{$('#v2box').innerHTML=h;ov.classList.add('open')},hide=()=>ov.classList.remove('open');
const head=t=>`<div class="modal-head"><div class="modal-htitle">${t}</div><button class="btn-x" onclick="v2.hide()">✕</button></div>`;
const err=e=>toast('❌ '+(e&&e.message||'حدث خطأ'),'error');

// ── واجهة: أزرار + تبويبات
$('.nav-right').insertAdjacentHTML('afterbegin','<button class="nav-btn" id="v2vip">👑 VIP</button><button class="nav-btn primary" id="v2acc">دخول</button>');
$('.layout').insertAdjacentHTML('afterbegin','<div class="v2tabs"><button class="on" data-t="s">السكربتات</button><button data-t="p">الأنظمة المتكاملة</button></div>');
$('#scriptsGrid').insertAdjacentHTML('afterend','<div class="scripts-grid" id="sysGrid" style="display:none"></div>');
$('#sysGrid').insertAdjacentHTML('beforebegin','<div id="sysbar" style="display:none;gap:8px;margin-bottom:14px;flex-wrap:wrap"><select class="list-sort" id="ssort"><option value="new">الأحدث</option><option value="copies">الأكثر نسخاً</option></select><button class="nav-btn" id="sfav">★ المفضلة</button></div>');
$('#ssort').onchange=e=>{sortBy=e.target.value;paintP()};
$('#sfav').onclick=e=>{onlyFav=!onlyFav;e.currentTarget.classList.toggle('primary',onlyFav);paintP()};
let tab='s';
document.querySelectorAll('.v2tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;
  document.querySelectorAll('.v2tabs button').forEach(x=>x.classList.toggle('on',x===b));
  const s=tab==='s';$('#scriptsGrid').style.display=s?'':'none';$('#sysGrid').style.display=s?'none':'';
  $('#catsSection').style.display=s?'':'none';$('.list-header').style.display=s?'':'none';$('#sysbar').style.display=s?'none':'flex';if(!s)loadP()});
$('#searchInput').addEventListener('input',()=>{if(tab==='p')paintP()});
$('#v2acc').onclick=()=>me?acct():authUI(false);
$('#v2vip').onclick=()=>me?vipUI():authUI(false);

// ── الحساب
async function refresh(){
  const{data}=await sb.auth.getSession();me=data.session?data.session.user:null;role='member';vip=false;until=null;favs=new Set();
  if(me){const p=await sb.from('profiles').select('role').eq('id',me.id).maybeSingle();role=(p.data&&p.data.role)||'member';
    const m=await sb.from('memberships').select('expires_at').eq('user_id',me.id).maybeSingle();
    until=m.data?new Date(m.data.expires_at):null;vip=staff()||!!(until&&until>new Date());
    const f=await sb.from('favorites').select('project_id');favs=new Set((f.data||[]).map(x=>x.project_id));}
  $('#v2acc').textContent=me?(me.email.split('@')[0]):'دخول';
  $('#v2vip').textContent=vip?'👑 VIP فعّال':'👑 VIP';
  if(tab==='p')loadP();
}
let otpMail='';
function authUI(x){if(x==='pw'||x===true)return pwUI(x===true);
 show(head('تسجيل الدخول')+`<div class="a-section"><p style="color:var(--c-text2);margin-bottom:14px">اكتب بريدك وبنرسل لك كود دخول جديد في كل مرة. الحساب ينعمل تلقائياً أول مرة.</p>
 <div class="f-group"><input class="f-input" id="ae" type="email" dir="ltr" placeholder="you@example.com"></div>
 <button class="btn-submit" onclick="v2.sendOtp()">إرسال الكود</button><div class="err-msg" id="aerr"></div>
 <button class="nav-btn" onclick="v2.authUI('pw')">دخول بكلمة مرور</button></div>`)}
async function sendOtp(){const em=$('#ae').value.trim();if(!em)return;
 const{error}=await sb.auth.signInWithOtp({email:em,options:{shouldCreateUser:true}});
 if(error){$('#aerr').textContent=error.message;return}otpMail=em;codeUI()}
function codeUI(){show(head('أدخل الكود')+`<div class="a-section"><p style="color:var(--c-text2);margin-bottom:14px">أرسلنا كود إلى <b dir="ltr">${E(otpMail)}</b></p>
 <div class="f-group"><input class="f-input" id="oc" inputmode="numeric" maxlength="8" dir="ltr" placeholder="------" autocomplete="one-time-code"></div>
 <button class="btn-submit" onclick="v2.verify()">تأكيد ودخول</button><div class="err-msg" id="aerr"></div>
 <button class="nav-btn" id="rs" onclick="v2.resend()">إعادة إرسال الكود</button></div>`);cooldown()}
function cooldown(){let n=60;const b=$('#rs');if(!b)return;b.disabled=true;const i=setInterval(()=>{n--;const r=$('#rs');if(!r){clearInterval(i);return}
 r.textContent=n>0?'إعادة الإرسال بعد '+n+' ث':'إعادة إرسال الكود';if(n<=0){clearInterval(i);r.disabled=false}},1000)}
async function resend(){const{error}=await sb.auth.signInWithOtp({email:otpMail});if(error)return err(error);toast('📧 أرسلنا كود جديد','success');cooldown()}
async function verify(){const{error}=await sb.auth.verifyOtp({email:otpMail,token:$('#oc').value.trim(),type:'email'});
 if(error){$('#aerr').textContent='الكود غير صحيح أو انتهت صلاحيته';return}hide();await refresh();toast('أهلاً بك','success')}
function pwUI(su){show(head(su?'إنشاء حساب':'تسجيل الدخول')+`<div class="a-section">
 <div class="f-group"><label class="f-label">البريد الإلكتروني</label><input class="f-input" id="ae" type="email" dir="ltr"></div>
 <div class="f-group"><label class="f-label">كلمة المرور</label><input class="f-input" id="ap" type="password" dir="ltr"></div>
 <button class="btn-submit" onclick="v2.auth(${su})">${su?'إنشاء الحساب':'دخول'}</button>
 <div class="err-msg" id="aerr"></div><button class="nav-btn" onclick="v2.authUI(${!su})">${su?'عندي حساب':'ما عندي حساب'}</button></div>`)}
async function auth(su){const c={email:$('#ae').value.trim(),password:$('#ap').value};
  const r=su?await sb.auth.signUp(c):await sb.auth.signInWithPassword(c);
  if(r.error){$('#aerr').textContent=r.error.message;return}hide();await refresh();toast(su?'تم. افحص بريدك إن طُلب التأكيد':'أهلاً بك','success')}
function acct(){show(head('حسابي')+`<div class="a-section"><p style="margin-bottom:10px;direction:ltr;text-align:right">${E(me.email)}</p>
 <p style="color:var(--c-text2);margin-bottom:14px">${role!=='member'?'الصلاحية: '+role:'عضو'} ${vip?'· 👑 VIP'+(until&&role==='member'?' (ينتهي بعد '+Math.ceil((until-new Date())/864e5)+' يوم)':''):''}</p>
 <div class="f-row">${staff()?'<button class="btn-submit" onclick="v2.cc()">مركز التحكم</button>':''}
 <button class="nav-btn" style="height:42px" onclick="v2.out()">تسجيل الخروج</button></div></div>`)}
async function out(){await sb.auth.signOut();hide();refresh()}

// ── VIP
function vipUI(){show(head('👑 عضوية VIP')+`<div class="a-section">${vip?'<p>عضويتك فعّالة. تفتح لك كل الأنظمة المميزة.</p>':
 `<p style="color:var(--c-text2);margin-bottom:14px">أدخل الرمز الذي وصلك. الرمز مربوط ببريدك ويعمل مرة واحدة فقط.</p>
 <div class="f-group"><input class="f-input" id="rc" dir="ltr" placeholder="SL-XXXX-XXXX-XXXX"></div>
 <button class="btn-submit" onclick="v2.redeem()">تفعيل العضوية</button>`}</div>`)}
async function redeem(){const{error}=await sb.rpc('redeem_vip',{p_code:$('#rc').value});if(error)return err(error);hide();await refresh();toast('👑 تم تفعيل VIP','success')}

// ── الأنظمة
async function loadP(){const{data,error}=await sb.from('projects').select('*').order('created_at',{ascending:false});if(error){$('#sysGrid').innerHTML='<div class="empty-state"><div class="empty-icon">🧩</div><p>شغّل ملف v2-migration.sql في Supabase أولاً</p></div>';return}P=data||[];paintP()}
function paintP(){const q=$('#searchInput').value.trim().toLowerCase();
  const top=Math.max(...P.map(p=>p.copies||0),1);
  const l=P.filter(p=>(!q||((p.name||'')+(p.description||'')+(p.category||'')).toLowerCase().includes(q))&&(!onlyFav||favs.has(p.id)));
  l.sort((a,b)=>sortBy==='copies'?(b.copies||0)-(a.copies||0):new Date(b.created_at)-new Date(a.created_at));
  $('#sysGrid').innerHTML=l.length?l.map(p=>{const nw=Date.now()-new Date(p.created_at)<6048e5,hot=(p.copies||0)>=5&&p.copies===top;
   return `<div class="s-card ${p.vip?'vipc':''}" onclick="v2.open('${p.id}')"><div class="s-card-top">
   <div class="s-card-row1"><div class="s-card-name">${E(p.name)}</div>${p.vip?'<span class="vtag">VIP</span>':`<div class="s-card-cat">${E(p.category||'نظام')}</div>`}</div>
   <div class="s-card-desc">${E(p.description)}</div><div style="margin-top:8px;display:flex;gap:6px">${nw?'<span class="s-card-cat">🆕 جديد</span>':''}${hot?'<span class="s-card-cat">🔥 رائج</span>':''}</div></div>
   <div class="s-card-foot"><div class="s-meta-item">📋 ${p.copies||0}</div><div style="display:flex;gap:8px;align-items:center"><span class="s-card-cat">${p.vip&&!vip?'🔒 مقفل':'مفتوح'}</span><button class="btn-copy-card ${favs.has(p.id)?'done':''}" onclick="event.stopPropagation();v2.fav('${p.id}')">★</button></div></div></div>`}).join(''):'<div class="empty-state"><div class="empty-icon">🧩</div><p>'+(onlyFav?'ما عندك مفضلة بعد. اضغط ★ على أي نظام':'لا توجد أنظمة بعد')+'</p></div>'}
async function openP(id){cur=P.find(p=>p.id===id);const{data}=await sb.from('project_files').select('path,content').eq('project_id',id).order('sort');
  files=data||[];fi=0;if(!files.length){if(cur.vip&&!vip){return show(head('🔒 '+E(cur.name))+`<div class="a-section"><p style="margin-bottom:14px;color:var(--c-text2)">هذا النظام لأعضاء VIP. ${me?'أدخل رمزك الشخصي:':'سجّل الدخول أولاً.'}</p>${me?'<div class="f-group"><input class="f-input" id="rc" dir="ltr" placeholder="SL-XXXX-XXXX-XXXX"></div><button class="btn-submit" onclick="v2.redeem()">تفعيل</button>':'<button class="btn-submit" onclick="v2.authUI(false)">دخول</button>'}</div>`)}
  return toast('لا توجد ملفات','info')}view()}
function view(){const d={};files.forEach((f,i)=>{const s=f.path.split('/'),k=s.length>1?s.slice(0,-1).join('/'):'';(d[k]=d[k]||[]).push([i,s[s.length-1]])});
  const tree=Object.entries(d).map(([k,a])=>(k?`<div class="fd">▸ ${E(k)}</div>`:'')+a.map(([i,n])=>`<button class="${i===fi?'on':''}" onclick="v2.pick(${i})">${E(n)}</button>`).join('')).join('');
  show(head(E(cur.name))+`<div class="modal-body"><div class="modal-desc-text">${E(cur.description)}</div><div class="ide"><div class="tree">${tree}</div>
  <div class="code-wrap" style="margin:0"><div class="code-topbar"><div class="code-lang">${E(files[fi].path)}</div></div><pre><code class="code-block" id="v2code"></code></pre></div></div></div>
  <div class="modal-foot"><button class="nav-btn" onclick="v2.cf()">📋 نسخ الملف</button><button class="nav-btn" onclick="v2.zip()">⬇️ ZIP</button><button class="nav-btn" onclick="v2.share()">🔗 مشاركة</button><button class="btn-copy-full" onclick="v2.ca()">📋 نسخ النظام كاملاً</button></div>`);
  const c=$('#v2code');c.textContent=files[fi].content;try{c.className='language-lua code-block';hljs.highlightElement(c)}catch(e){}}
const bump=()=>{sb.rpc('bump_project',{p_id:cur.id});cur.copies=(cur.copies||0)+1;paintP()};
const cf=()=>{doCopy(files[fi].content);bump();toast('✅ تم نسخ الملف','success')};
const ca=()=>{doCopy(files.map(f=>`-- ===== ${f.path} =====\n${f.content}`).join('\n\n'));bump();toast('✅ تم نسخ النظام كاملاً','success')};

async function fav(id){if(!me){toast('سجّل الدخول للمفضلة','info');return authUI(false)}
  if(favs.has(id)){favs.delete(id);await sb.from('favorites').delete().eq('project_id',id).eq('user_id',me.id)}
  else{favs.add(id);await sb.from('favorites').insert({project_id:id,user_id:me.id})}paintP()}
const loadJS=u=>new Promise((r,j)=>{const x=document.createElement('script');x.src=u;x.onload=r;x.onerror=j;document.head.appendChild(x)});
async function zip(){try{if(!window.JSZip)await loadJS('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
  const z=new JSZip();files.forEach(f=>z.file(f.path,f.content));const b=await z.generateAsync({type:'blob'});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(cur.name||'system').replace(/[^\w\u0600-\u06FF-]+/g,'_')+'.zip';a.click();bump();toast('⬇️ بدأ التحميل','success')}catch(e){err(e)}}
function share(){doCopy(location.origin+location.pathname+'#p='+cur.id);toast('🔗 تم نسخ رابط النظام','success')}

// ── مركز التحكم (الصلاحية يتحقق منها السيرفر)
function cc(){show(head('مركز التحكم')+`
<div class="a-section"><div class="a-section-title">إصدار رمز VIP لشخص</div>
 <div class="f-row"><input class="f-input" id="ce" dir="ltr" placeholder="بريد المستلم"><select class="f-select" id="cd"><option value="30">30 يوم</option><option value="90">90 يوم</option><option value="365">سنة</option></select></div>
 <button class="btn-submit" onclick="v2.gen()">إنشاء الرمز</button><div id="newc"></div></div>
<div class="a-section"><div class="a-section-title">الرموز</div><div class="a-list" id="cl"></div></div>
<div class="a-section"><div class="a-section-title">إضافة نظام</div>
 <div class="f-group"><input class="f-input" id="sn" placeholder="اسم النظام"></div><div class="f-group"><input class="f-input" id="sd" placeholder="وصف"></div>
 <div class="f-row"><input class="f-input" id="sc" placeholder="التصنيف"><label class="f-label" style="align-self:center;white-space:nowrap"><input type="checkbox" id="sv"> VIP</label></div>
 <div id="fr" style="margin-top:12px"></div>
 <div class="f-row"><button class="nav-btn" onclick="v2.row()">+ ملف</button><label class="nav-btn">رفع ملفات<input type="file" multiple hidden onchange="v2.upl(this)"></label></div>
 <button class="btn-submit" onclick="v2.save()">حفظ النظام</button></div>
<div class="a-section"><div class="a-section-title">الأنظمة</div><div class="a-list" id="pl"></div></div>`);
  row('README.md','');codes();plist()}
function row(p,c){$('#fr').insertAdjacentHTML('beforeend',`<div class="frow"><input class="f-input fp" dir="ltr" placeholder="Folder/File.lua" value="${E(p||'')}"><textarea class="f-textarea fc" dir="ltr">${E(c||'')}</textarea></div>`)}
function upl(i){[...i.files].forEach(f=>{const r=new FileReader();r.onload=()=>row(f.name,r.result);r.readAsText(f)})}
async function gen(){const{data,error}=await sb.rpc('admin_create_code',{p_email:$('#ce').value,p_days:+$('#cd').value});if(error)return err(error);
  $('#newc').innerHTML=`<div class="codebox">${E(data)}</div><p class="list-meta">يظهر مرة واحدة فقط. أرسله لصاحب البريد وحده.</p>`;codes()}
async function codes(){const{data}=await sb.rpc('admin_list_codes');$('#cl').innerHTML=(data||[]).map(c=>`<div class="a-item"><div class="a-item-info"><div class="a-item-name" dir="ltr" style="text-align:right">${E(c.email)}</div><div class="a-item-sub"><span>${E(c.status)}</span> • ${c.days} يوم</div></div><button class="btn-del" onclick="v2.rev('${c.id}')">⛔</button></div>`).join('')||'<p class="list-meta">لا رموز.</p>'}
async function rev(id){const{error}=await sb.rpc('admin_revoke_code',{p_id:id});if(error)return err(error);codes();toast('تم الإلغاء','info')}
async function save(){const n=$('#sn').value.trim();if(!n)return toast('اكتب اسم النظام','error');
  const f=[...document.querySelectorAll('.frow')].map((r,i)=>({path:r.querySelector('.fp').value.trim(),content:r.querySelector('.fc').value,sort:i})).filter(x=>x.path&&x.content);
  if(!f.length)return toast('أضف ملفاً واحداً على الأقل','error');
  const{data,error}=await sb.from('projects').insert({name:n,description:$('#sd').value,category:$('#sc').value,vip:$('#sv').checked}).select().single();if(error)return err(error);
  const r=await sb.from('project_files').insert(f.map(x=>({...x,project_id:data.id})));if(r.error)return err(r.error);
  toast('✅ تم حفظ النظام','success');await loadP();cc()}
function plist(){$('#pl').innerHTML=P.map(p=>`<div class="a-item"><div class="a-item-info"><div class="a-item-name">${E(p.name)}</div><div class="a-item-sub"><span>${p.vip?'VIP':'عام'}</span></div></div><button class="btn-del" onclick="v2.del('${p.id}')">🗑</button></div>`).join('')}
async function del(id){if(!confirm('حذف النظام وكل ملفاته؟'))return;const{error}=await sb.from('projects').delete().eq('id',id);if(error)return err(error);await loadP();plist()}

window.v2={hide,auth,authUI,out,cc,redeem,open:openP,pick:i=>{fi=i;view()},sendOtp,verify,resend,cf,ca,fav,zip,share,gen,rev,row,upl,save,del};
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$('#searchInput').focus()}});
const t=setInterval(()=>{if(typeof sb!=='undefined'&&sb){clearInterval(t);refresh().then(async()=>{const m=location.hash.match(/^#p=([\w-]+)/);if(m){document.querySelectorAll('.v2tabs button')[1].click();await loadP();openP(m[1])}});sb.auth.onAuthStateChange(()=>refresh())}},300);
})();
