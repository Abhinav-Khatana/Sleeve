const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seeds=['frank ocean','radiohead','kendrick lamar','tyler the creator','phoebe bridgers','daft punk'];
let user=null,tab='discover',q='',cur=[];
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2600)};
const empty=(t,b)=>`<div class="empty"><p>${t}</p>${b?'<br><button class="btn mag" onclick="openAuth()"><span class="lb">Sign in</span></button>':''}</div>`;

/* button -> progress */
async function prog(btn,fn,done='Done'){const lb=btn.querySelector('.lb'),o=lb.textContent;btn.disabled=true;btn.style.setProperty('--p','0%');requestAnimationFrame(()=>btn.style.setProperty('--p','85%'));let ok=false;try{ok=await fn()}catch(e){toast(e.message)}btn.style.setProperty('--p',ok?'100%':'0%');if(ok){lb.textContent='✓ '+done;await new Promise(r=>setTimeout(r,800))}lb.textContent=o;btn.style.setProperty('--p','0%');btn.disabled=false}

/* magnetic */
let lm=null;document.addEventListener('pointermove',e=>{const m=e.target.closest('.mag');if(lm&&lm!==m)lm.style.transform='';lm=m;if(!m)return;const r=m.getBoundingClientRect();m.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.25}px,${(e.clientY-r.top-r.height/2)*.35}px)`});

/* hold to confirm (delete comment) */
let hT;
document.addEventListener('pointerdown',e=>{const b=e.target.closest('.hold');if(!b)return;b.classList.add('h');hT=setTimeout(async()=>{try{await DB.delComment(b.dataset.id);b.closest('.cm').remove()}catch(e){toast(e.message)}},800)});
const hx=()=>{clearTimeout(hT);document.querySelectorAll('.hold.h').forEach(x=>x.classList.remove('h'))};
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,hx));document.addEventListener('pointerleave',hx,true);
document.addEventListener('contextmenu',e=>{if(e.target.closest('.hold'))e.preventDefault()});

/* tab pill glide */
function glide(){const a=document.querySelector('.tab.on'),p=$('#pill');p.style.width=a.offsetWidth+'px';p.style.transform=`translateX(${a.offsetLeft}px)`}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelector('.tab.on').classList.remove('on');b.classList.add('on');tab=b.dataset.t;glide();load()});
addEventListener('resize',glide);document.fonts?.ready.then(glide);

/* search expand */
const sf=$('#sf'),qi=$('#qi');
$('#si').onclick=()=>{if(sf.classList.contains('on')&&qi.value.trim())return sf.requestSubmit();sf.classList.add('on');qi.focus()};
qi.onblur=()=>{if(!qi.value.trim())sf.classList.remove('on')};
sf.onsubmit=e=>{e.preventDefault();q=qi.value.trim();document.querySelector('.tab[data-t=discover]').click()};

/* auth */
const uname=()=>user?.user_metadata?.username||user?.email||'';
const upd=()=>{$('#mb').textContent=user?uname()[0].toUpperCase():'Sign in'};
const closeAuth=()=>$('#auth').classList.remove('on');
$('#auth').onclick=e=>{if(e.target.id==='auth')closeAuth()};
let lastSend=Date.now();
function openAuth(m='in',em=''){
 const a=$('#auth'),otp=m==='otp';
 a.innerHTML=`<form id="af"><h2 style="margin:0">${otp?'Enter your code':m==='in'?'Welcome back':'Create your account'}</h2>${otp?`<p class="mu">We sent a code to ${esc(em)}. It expires in 10 minutes.</p><input class="in" name="c" inputmode="numeric" pattern="[0-9]{6,8}" maxlength="8" placeholder="00000000" required autocomplete="one-time-code" style="text-align:center;font-size:26px;letter-spacing:10px">`:`${m==='up'?'<input class="in" name="u" placeholder="Username" required maxlength="24">':''}<input class="in" name="e" type="email" placeholder="Email" required autocomplete="email"><input class="in" name="p" type="password" placeholder="Password (6+ characters)" minlength="6" required autocomplete="${m==='in'?'current-password':'new-password'}">`}<p id="ae" class="err"></p><button class="btn mag" type="submit"><span class="bar"></span><span class="lb">${otp?'Verify':m==='in'?'Sign in':'Sign up'}</span></button><button type="button" class="lnk" id="sw">${otp?'Resend code':m==='in'?'New here? Create an account':'Have an account? Sign in'}</button></form>`;
 a.classList.add('on');
 $('#sw').onclick=async()=>{if(!otp)return openAuth(m==='in'?'up':'in');const w=45-Math.floor((Date.now()-lastSend)/1000);if(w>0)return toast(`Wait ${w}s before resending`);lastSend=Date.now();const r=await sb.auth.resend({type:'signup',email:em});toast(r.error?r.error.message:'New code sent')};
 $('#af').onsubmit=e=>{e.preventDefault();const f=e.target;prog(f.querySelector('.btn'),async()=>{
  const er=$('#ae');er.textContent='';
  if(otp){const r=await sb.auth.verifyOtp({email:em,token:f.c.value.trim(),type:'signup'});if(r.error){er.textContent=r.error.message;return false}closeAuth();return true}
  const email=f.e.value.trim(),password=f.p.value;
  if(m==='in'){const r=await sb.auth.signInWithPassword({email,password});
   if(r.error){if(/confirm/i.test(r.error.message)){lastSend=Date.now();await sb.auth.resend({type:'signup',email});openAuth('otp',email);return false}er.textContent=r.error.message;return false}
   closeAuth();return true}
  const r=await sb.auth.signUp({email,password,options:{data:{username:f.u.value.trim()}}});
  if(r.error){er.textContent=r.error.message;return false}
  if(r.data.session){closeAuth();return true}
  lastSend=Date.now();openAuth('otp',email);return false},otp?'Verified':'Welcome')};
}
sb.auth.onAuthStateChange((_e,s)=>{user=s?.user||null;DB.setUser(user?.id||null);upd();if(tab!=='discover')load()});
sb.auth.getSession().then(({data})=>{user=data.session?.user||null;DB.setUser(user?.id||null);upd()});

/* origin-aware menu + squash toggle */
$('#mb').onclick=e=>{if(!user)return openAuth();const m=$('#menu'),b=e.currentTarget.getBoundingClientRect();$('#mn').textContent=uname();m.style.transformOrigin=`${b.left+b.width/2-m.offsetLeft}px ${b.top+b.height/2-m.offsetTop}px`;m.classList.toggle('on');e.stopPropagation()};
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))$('#menu').classList.remove('on')});
$('#tgc').onclick=e=>{const t=e.currentTarget,on=t.getAttribute('aria-checked')!=='true';t.setAttribute('aria-checked',on);$('#grid').classList.toggle('cp',on)};
$('#so').onclick=async()=>{await sb.auth.signOut();$('#menu').classList.remove('on');toast('Signed out')};

/* grid: skeleton handoff + velocity tilt */
async function load(){feed();
 const g=$('#grid');g.innerHTML=Array(8).fill('<div class="card sk"><div class="cv"></div><b></b><i></i></div>').join('');
 try{
  if(tab==='discover'){const r=await(await fetch('https://itunes.apple.com/search?media=music&entity=album&limit=30&term='+encodeURIComponent(q||seeds[Math.floor(Math.random()*seeds.length)]))).json();
   cur=r.results.map(a=>({id:String(a.collectionId),name:a.collectionName,artist:a.artistName,art:a.artworkUrl100.replace('100x100','400x400')}))}
  else if(!user){g.innerHTML=empty('Sign in to see your '+(tab==='rated'?'rated':'hearted')+' albums.',1);return}
  else cur=await(tab==='rated'?DB.rated():DB.hearts());
 }catch(e){g.innerHTML=empty(esc(e.message||'Could not load albums.'));return}
 g.innerHTML=cur.length?cur.map((a,i)=>`<button class="card" data-i="${i}" style="--i:${Math.min(i,12)}"><div class="cv"><img src="${esc(a.art)}" alt="" onload="this.classList.add('ok')"></div><b>${esc(a.name)}</b><i>${esc(a.artist)}</i></button>`).join(''):empty(tab==='discover'?'No albums found. Try another search.':'Nothing here yet — rate or heart an album.');
}
let lp={x:0,y:0,t:0};const cl=v=>Math.max(-14,Math.min(14,v));
$('#grid').addEventListener('pointermove',e=>{const c=e.target.closest('.card');if(!c)return;const n=performance.now(),dt=Math.max(n-lp.t,8),vx=(e.clientX-lp.x)/dt,vy=(e.clientY-lp.y)/dt;lp={x:e.clientX,y:e.clientY,t:n};c.style.transform=`perspective(600px) rotateY(${cl(vx*8)}deg) rotateX(${cl(-vy*8)}deg)`;clearTimeout(c._t);c._t=setTimeout(()=>c.style.transform='',120)});
$('#grid').addEventListener('pointerout',e=>{const c=e.target.closest('.card');if(c)c.style.transform=''});
$('#grid').addEventListener('click',e=>{const c=e.target.closest('.card[data-i]');if(c)openAlbum(cur[c.dataset.i])});

/* album sheet */
function closeAlbum(){$('#sheet').classList.remove('on');document.body.style.overflow='';if(tab!=='discover')load()}
const HP='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
async function openAlbum(a){
 const s=$('#sheet');s.classList.add('on');document.body.style.overflow='hidden';s.scrollTop=0;
 s.innerHTML=`<div class="sh"><button class="x" onclick="closeAlbum()">Close</button><div id="sb"><div class="top"><div class="cv" style="width:130px;height:130px;flex:none"></div><div class="sk" style="flex:1"><b></b><i></i></div></div><div class="sk" style="margin-top:30px"><b></b><b></b><b></b><b></b></div></div></div>`;
 let d;try{[d]=await Promise.all([DB.album(a.id)])}catch(e){toast(e.message);d={ratings:{},avg:{},fav:false,comments:[]}}
 const lk=await fetch('https://itunes.apple.com/lookup?id='+a.id+'&entity=song').then(r=>r.json()).catch(()=>({results:[]}));
 const tracks=lk.results.filter(x=>x.wrapperType==='track'),R=d.ratings,AV=d.avg;let faved=d.fav;
 const at=k=>AV[k]&&AV[k][1]?'★ '+(AV[k][0]/AV[k][1]).toFixed(1)+' ('+AV[k][1]+')':'';
 const stars=k=>`<span class="st" data-k="${k}">${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" aria-label="${n} stars" class="${n<=(R[k]||0)?'f':''}">★</button>`).join('')}</span>`;
 const cmH=c=>`<div class="cm fade" data-t="${new Date(c.t).getTime()}"><b>${esc(c.name)}</b> <small>${new Date(c.t).toLocaleDateString()}</small><p>${esc(c.body)}</p>${c.own?`<div class="ca"><button type="button" class="ed" data-id="${c.id}">Edit</button><button type="button" class="hold" data-id="${c.id}"><span></span><em>Hold to delete</em></button></div>`:''}</div>`;
 const sbx=$('#sb');sbx.className='fade';
 sbx.innerHTML=`<div class="top"><img src="${esc(a.art)}" alt=""><div style="flex:1;min-width:0"><h1>${esc(a.name)}</h1><p class="mu">${esc(a.artist)}</p><small data-a="">${at('')}</small></div><button id="ht" class="${faved?'on':''}" aria-label="Heart album"><svg viewBox="0 0 24 24"><defs><clipPath id="hc"><path d="${HP}"/></clipPath></defs><g clip-path="url(#hc)"><g class="lq"><path d="M-24 3q6-3 12 0t12 0t12 0t12 0V30H-24z"/></g></g><path class="ol" d="${HP}"/></svg></button></div>
 <div class="row"><span>Your album rating</span>${stars('')}</div>
 <h2>Tracks</h2>${tracks.length?tracks.map(t=>{const k=String(t.trackId);return`<div class="tr"><span class="n">${t.trackNumber}</span><span class="tn">${esc(t.trackName)}</span><small data-a="${k}">${at(k)}</small>${stars(k)}</div>`}).join(''):'<p class="mu">No tracklist available.</p>'}
 <h2>Comments</h2><div><button type="button" class="srt on" data-s="new">Newest</button><button type="button" class="srt" data-s="old">Oldest</button></div><form class="cf" style="margin-top:12px"><textarea class="in" name="b" rows="2" maxlength="1000" placeholder="What did you think?"></textarea><button class="btn" type="submit"><span class="bar"></span><span class="lb">Post comment</span></button></form><div id="cms">${d.comments.map(cmH).join('')}</div>`;
 s.onclick=async e=>{
  const b=e.target.closest('.st button'),h=e.target.closest('#ht');
  const so=e.target.closest('.srt');if(so){document.querySelectorAll('.srt').forEach(x=>x.classList.toggle('on',x===so));const l=$('#cms');[...l.children].sort((x,y)=>so.dataset.s==='old'?x.dataset.t-y.dataset.t:y.dataset.t-x.dataset.t).forEach(n=>l.appendChild(n))}
  const ed=e.target.closest('.ed');if(ed){const c=ed.closest('.cm'),p=c.querySelector('p');c.dataset.old=p.textContent;c.querySelector('.ca').hidden=true;p.outerHTML=`<div class="ef"><textarea class="in" maxlength="1000" rows="3">${esc(c.dataset.old)}</textarea><div><button type="button" class="btn es"><span class="lb">Save</span></button> <button type="button" class="lnk ec">Cancel</button></div></div>`}
  const ec=e.target.closest('.ec'),es=e.target.closest('.es');
  if(ec)endEdit(ec.closest('.cm'),ec.closest('.cm').dataset.old);
  if(es){const c=es.closest('.cm'),v=c.querySelector('textarea').value.trim();if(v){try{await DB.editComment(c.querySelector('.ed').dataset.id,v);endEdit(c,v)}catch(er){toast(er.message)}}}
  if(b){if(!user)return openAuth();const k=b.parentNode.dataset.k,old=R[k]||0;let v;
   try{v=await DB.rate(a,k,+b.dataset.n,old)}catch(er){return toast(er.message)}
   const x=AV[k]=AV[k]||[0,0];x[0]-=old;if(old)x[1]--;if(v){x[0]+=v;x[1]++;R[k]=v}else delete R[k];
   b.parentNode.querySelectorAll('button').forEach(y=>y.classList.toggle('f',+y.dataset.n<=v));$(`[data-a="${k}"]`).textContent=at(k)}
  if(h){if(!user)return openAuth();faved=!faved;h.classList.toggle('on',faved);try{await DB.fav(a,faved)}catch(er){faved=!faved;h.classList.toggle('on',faved);toast(er.message)}}
 };
 s.onsubmit=e=>{e.preventDefault();if(!user)return openAuth();const f=e.target,body=f.b.value.trim();if(!body)return;prog(f.querySelector('.btn'),async()=>{const c=await DB.addComment(a,body);f.b.value='';$('#cms').insertAdjacentHTML('afterbegin',cmH(c));return true},'Posted')};
}
/* feed: top rated + latest comments */
let fd=[];
async function feed(){
 const f=$('#feed');if(tab!=='discover'||q){f.innerHTML='';return}
 let top=[],lt=[];try{[top,lt]=await Promise.all([DB.top(),DB.latest()])}catch{f.innerHTML='';return}
 fd=[...top,...lt.map(x=>x.album)];
 f.innerHTML=(top.length?`<h2>Top rated on Sleeve</h2><div class="rail">${top.map((a,i)=>`<button class="card" data-f="${i}"><div class="cv"><img src="${esc(a.art)}" alt="" onload="this.classList.add('ok')"></div><b>${esc(a.name)}</b><i>★ ${a.avg.toFixed(1)} · ${a.n}</i></button>`).join('')}</div>`:'')+(lt.length?`<h2>Latest comments</h2>${lt.map((c,i)=>`<button class="lc" data-f="${top.length+i}"><img src="${esc(c.album.art)}" alt=""><span><b>${esc(c.name)}</b> on ${esc(c.album.name)}<br><small>${esc(c.body.slice(0,90))}</small></span></button>`).join('')}`:'')+(top.length||lt.length?'<h2>Browse</h2>':'');
}
$('#feed').addEventListener('click',e=>{const c=e.target.closest('[data-f]');if(c)openAlbum(fd[c.dataset.f])});
/* comment edit end */
function endEdit(c,t){c.querySelector('.ef').outerHTML=`<p>${esc(t)}</p>`;c.querySelector('.ca').hidden=false}
/* profile */
async function openProfile(){
 const s=$('#sheet');s.classList.add('on');document.body.style.overflow='hidden';s.scrollTop=0;s.onclick=null;s.onsubmit=null;
 s.innerHTML='<div class="sh"><button class="x" onclick="closeAlbum()">Close</button><div id="sb"><div class="sk"><b></b><b></b><b></b></div></div></div>';
 let st;try{st=await DB.stats()}catch(e){toast(e.message);return closeAlbum()}
 const mx=Math.max(1,...st.dist);
 $('#sb').className='fade';
 $('#sb').innerHTML=`<h1>${esc(uname())}</h1><p class="mu">${esc(user.email)}</p><div class="stats">${[['Albums rated',st.albums],['Tracks rated',st.tracks],['Hearts',st.hearts],['Comments',st.comments]].map(([l,v])=>`<div class="stat"><b data-n="${v}">0</b><span>${l}</span></div>`).join('')}</div><h2>Your rating habits</h2><p class="mu">Average score you give: ${st.avg?st.avg.toFixed(1)+' ★':'–'}</p><div class="dist">${st.dist.map((v,i)=>`<div><span>${i+1}★</span><i style="--w:${v/mx*70}%"></i><em>${v}</em></div>`).join('')}</div>`;
 document.querySelectorAll('[data-n]').forEach(el=>{const t=+el.dataset.n,t0=performance.now();(function f(n){const p=Math.min((n-t0)/700,1);el.textContent=Math.round(t*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)})(t0)});
}
$('#pf').onclick=()=>{$('#menu').classList.remove('on');openProfile()};
addEventListener('scroll',()=>document.querySelector('header').classList.toggle('sc',scrollY>8),{passive:true});
glide();load();