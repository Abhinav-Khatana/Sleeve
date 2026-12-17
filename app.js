const $=s=>document.querySelector(s),A=encodeURIComponent;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IT='https://itunes.apple.com/',seeds=['frank ocean','radiohead','kendrick lamar','tyler the creator','phoebe bridgers','daft punk','mf doom','fka twigs'];
const art=(u,n)=>(u||'').replace('100x100',n+'x'+n);
let user=null,S={},rt=0,draft={},pres=[],pctx={};
const app=$('#app'),M=$('#modal'),P=$('#pick');
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2600)};
const uname=()=>user?.user_metadata?.username||user?.email?.split('@')[0]||'';
const av=(n,s)=>`<span class="av" style="--s:${s}px">${esc((n||'?')[0]).toUpperCase()}</span>`;
const img=u=>`<img src="${esc(u)}" alt="" loading="lazy" onload="this.classList.add('ok')">`;
const card=(a,x='')=>`<a class="card" href="#/a/${esc(a.id)}"><div class="cv">${img(a.art)}${x}</div><b>${esc(a.name)}</b><i>${esc(a.artist)}</i></a>`;
const skel=()=>'<div class="wrap"><div class="skl" style="height:300px;margin-top:44px"></div><div class="skl" style="height:22px;width:50%;margin-top:24px"></div><div class="skl" style="height:22px;width:30%;margin-top:12px"></div></div>';
const date=t=>new Date(t).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
const busy=async(b,fn)=>{b.disabled=true;try{return await fn()}finally{b.disabled=false}};

/* itunes */
const mapA=a=>({id:String(a.collectionId),name:a.collectionName,artist:a.artistName,art:art(a.artworkUrl100,400)});
const sAlbums=async(t,n=30)=>(await(await fetch(`${IT}search?media=music&entity=album&limit=${n}&term=${A(t)}`)).json()).results.map(mapA);
const sSongs=async t=>(await(await fetch(`${IT}search?media=music&entity=song&limit=15&term=${A(t)}`)).json()).results.map(x=>({id:String(x.trackId),name:x.trackName,artist:x.artistName,art:art(x.artworkUrl100,300),album_id:String(x.collectionId)}));

/* router */
async function route(){
 const[,r='',p='']=location.hash.slice(1).split('/'),id=decodeURIComponent(p),t=++rt;
 scrollTo(0,0);stopAudio();app.innerHTML=skel();document.title='Sleeve — album ratings & reviews';
 let out;
 try{out=await(r==='a'?viewAlbum(id):r==='u'?viewProfile(id):r==='s'?viewSearch(id):viewHome())}
 catch(e){out=[`<div class="wrap" style="padding-top:80px"><h2 style="font-size:36px">Something went wrong</h2><p class="mu">${esc(e.message||'Try again.')}</p></div>`]}
 if(t===rt)app.innerHTML=out[0];
}
addEventListener('hashchange',route);
$('#sf').onsubmit=e=>{e.preventDefault();const v=$('#qi').value.trim();location.hash=v?'#/s/'+A(v):'#/'};

/* home + search */
async function viewHome(){
 $('#qi').value='';const seed=seeds[Math.floor(Math.random()*seeds.length)];
 const[top,lt,dig]=await Promise.all([DB.top().catch(()=>[]),DB.latest().catch(()=>[]),sAlbums(seed,18).catch(()=>[])]);
 return[`<section class="wrap hero"><p class="kick">Album ratings & reviews</p><h1>Every record,<br><em>rated</em> by people who listen.</h1><p class="lead">Search any album, score every track, write a review, and build a profile of your favorites.</p>${user?'':'<button class="btn big" data-auth>Create your profile</button>'}</section>
 <div class="wrap">${top.length?`<div class="sh2"><h2>Top rated</h2><span class="mu">by the Sleeve community</span></div><div class="rail">${top.map(a=>card(a,`<span class="bdg">★ ${a.avg.toFixed(1)}</span>`)).join('')}</div>`:''}
 ${lt.length?`<div class="sh2"><h2>Latest reviews</h2></div><div class="rvs">${lt.map(c=>`<a class="rv" href="#/a/${esc(c.album.id)}"><img src="${esc(c.album.art)}" alt=""><div><b>${esc(c.album.name)}</b><small class="mu"> · ${esc(c.name)}</small><p>${esc(c.body.slice(0,140))}</p></div></a>`).join('')}</div>`:''}
 <div class="sh2"><h2>Start digging</h2><a class="mu" href="#/s/${A(seed)}">more →</a></div><div class="grid">${dig.map(a=>card(a)).join('')}</div></div>`]}
async function viewSearch(q){
 $('#qi').value=q;const r=await sAlbums(q,36);
 return[`<div class="wrap"><div class="sh2"><h2>Results for “${esc(q)}”</h2></div>${r.length?`<div class="grid">${r.map(a=>card(a)).join('')}</div>`:'<p class="mu">No albums found. Try another search.</p>'}</div>`]}

/* album page */
const stars=k=>`<span class="st" data-k="${k}">${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" aria-label="${n} stars" class="${n<=(S.R[k]||0)?'f':''}">★</button>`).join('')}</span>`;
const at=k=>{const x=S.AV[k];return x&&x[1]?`★ ${(x[0]/x[1]).toFixed(1)} <span>(${x[1]})</span>`:''};
const topNo=()=>{const x=S.AV[''];return x&&x[1]?[(x[0]/x[1]).toFixed(1),x[1]+(x[1]>1?' ratings':' rating')]:['–','No ratings yet']};
const rvH=c=>`<article class="cm" data-id="${c.id}" data-t="${new Date(c.t).getTime()}"><a href="#/u/${esc(c.uid)}">${av(c.name,38)}</a><div class="cb"><div><a href="#/u/${esc(c.uid)}"><b>${esc(c.name)}</b></a> <small>${date(c.t)}</small></div><p>${esc(c.body)}</p>${c.own?'<div class="ca"><button data-edit>Edit</button><button data-del>Delete</button></div>':''}</div></article>`;
const HP='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
async function viewAlbum(id){
 const[lk,d]=await Promise.all([fetch(`${IT}lookup?id=${A(id)}&entity=song`).then(r=>r.json()),DB.album(id).catch(()=>({ratings:{},avg:{},fav:false,comments:[]}))]);
 const c=lk.results.find(x=>x.wrapperType==='collection');if(!c)throw new Error('Album not found.');
 const tracks=lk.results.filter(x=>x.wrapperType==='track'),a={id:String(id),name:c.collectionName,artist:c.artistName,art:art(c.artworkUrl100,400)},bg=art(c.artworkUrl100,600);
 S={a,R:d.ratings,AV:d.avg,fav:d.fav,prev:Object.fromEntries(tracks.map(t=>[t.trackId,t.previewUrl]))};
 document.title=`${a.name} — ${a.artist}`;const[n,ct]=topNo();
 return[`<div class="abg" style="background-image:url('${esc(bg)}')"></div><div class="wrap">
 <div class="ahead"><img src="${esc(bg)}" alt=""><div><p class="kick">${esc(c.primaryGenreName||'Album')}${c.releaseDate?' · '+c.releaseDate.slice(0,4):''}${c.trackCount?' · '+c.trackCount+' tracks':''}</p><h1>${esc(a.name)}</h1><a class="artist" href="#/s/${A(a.artist)}">${esc(a.artist)}</a>
 <div class="score"><div><div class="bigno" id="bn">${n}</div><small class="mu" id="bc">${ct}</small></div><div><div class="lbl">Your rating</div>${stars('')}</div>
 <button class="hb${S.fav?' on':''}" data-heart><svg viewBox="0 0 24 24"><path d="${HP}"/></svg><span>${S.fav?'Saved':'Save'}</span></button></div></div></div>
 <h2 class="sec">Tracklist</h2><ul class="tl">${tracks.map(t=>{const k=String(t.trackId);return`<li class="tr">${t.previewUrl?`<button class="pl" data-play="${k}" aria-label="Play preview">▶</button>`:'<span class="pl off"></span>'}<span class="n">${t.trackNumber}</span><span class="tn">${esc(t.trackName)}</span><small class="ta" data-a="${k}">${at(k)}</small>${stars(k)}</li>`}).join('')||'<p class="mu">No tracklist available.</p>'}</ul>
 <h2 class="sec">Reviews</h2><div><button class="srt on" data-sort="new">Newest</button><button class="srt" data-sort="old">Oldest</button></div>
 <form class="cf" id="cf"><textarea class="in" name="b" rows="3" maxlength="1000" placeholder="Write a review…"></textarea><button class="btn" type="submit">Post review</button></form>
 <div id="cms">${d.comments.map(rvH).join('')||'<p class="mu" id="nocm" style="padding:14px 0">No reviews yet. Be the first.</p>'}</div></div>`]}

/* audio preview */
const aud=new Audio();let pid=null;
const stopAudio=()=>{aud.pause();document.querySelectorAll('.pl.on').forEach(x=>{x.classList.remove('on');x.textContent='▶'});pid=null};aud.onended=stopAudio;

/* profile page */
const dist=(st)=>{const mx=Math.max(1,...st.dist);return`<div class="dist">${st.dist.map((v,i)=>`<div><span>${i+1}★</span><i style="--w:${v/mx*72}%"></i><em>${v}</em></div>`).join('')}</div>`};
async function viewProfile(id){
 const p=await DB.profile(id);if(!p)throw new Error('Profile not found.');
 const[st,so,rated]=await Promise.all([DB.stats(id),DB.social(id),DB.rated(id)]);
 const own=user?.id===id;S={p,own,so,cache:{rated}};document.title=`${p.username} — Sleeve`;
 const fa=p.fav_album,fs=p.fav_songs||[],band=p.fav_band,any=fa||band||fs.length;
 const slot=t=>own?`<button class="slot" data-editprof>+ ${t}</button>`:'';
 const songs=[0,1,2,3].map(i=>fs[i]?`<a class="song" href="#/a/${esc(fs[i].album_id||'')}"><span class="n">${i+1}</span>${img(fs[i].art)}<div><b>${esc(fs[i].name)}</b><i>${esc(fs[i].artist)}</i></div></a>`:slot('Add song')).join('');
 return[`<div class="pban">${fa?`<i style="background-image:url('${esc(fa.art)}')"></i>`:''}</div><div class="wrap">
 <div class="phead">${av(p.username,112)}<div><p class="kick">Profile</p><h1>${esc(p.username)}</h1><p class="mu">Joined ${new Date(p.created_at||Date.now()).toLocaleDateString(undefined,{month:'long',year:'numeric'})} · <b id="fc">${so.followers}</b> followers · ${so.following} following</p>${p.bio?`<p class="bio">${esc(p.bio)}</p>`:''}</div>
 <div class="pact">${own?'<button class="btn" data-editprof>Edit profile</button>':`<button class="btn${so.isFollowing?' ghost':''}" data-follow>${so.isFollowing?'Following':'Follow'}</button>`}<button class="btn ghost" data-share>Share</button></div></div>
 <h2 class="sec">Favorites</h2>${any||own?`<div class="favs"><div>${fa?card(fa):slot('Favorite album')}<div class="fb"><span class="kick">Favorite band</span>${band?`<a href="#/s/${A(band)}"><strong>${esc(band)}</strong></a>`:own?slot('Add band'):'<strong class="mu">—</strong>'}</div></div><div class="fs">${songs}</div></div>`:'<p class="mu">No favorites picked yet.</p>'}
 <h2 class="sec">Stats</h2><div class="stats">${[['Albums rated',st.albums],['Songs rated',st.tracks],['Albums saved',st.hearts],['Reviews',st.comments],['Average score',st.avg?st.avg.toFixed(1):'–']].map(([l,v])=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('')}</div>${dist(st)}
 <div class="tabs"><button class="on" data-tab="rated">Rated</button><button data-tab="hearts">Saved</button><button data-tab="reviews">Reviews</button></div><div id="ptab">${ptabH('rated')}</div></div>`]}
function ptabH(k){const l=S.cache[k]||[];
 if(!l.length)return`<p class="mu">${S.own?'Nothing here yet.':'Nothing here yet.'}</p>`;
 if(k==='reviews')return`<div class="rvs">${l.map(c=>`<a class="rv" href="#/a/${esc(c.album.id)}"><img src="${esc(c.album.art)}" alt=""><div><b>${esc(c.album.name)}</b><small class="mu"> · ${date(c.t)}</small><p>${esc(c.body.slice(0,200))}</p></div></a>`).join('')}</div>`;
 return`<div class="grid">${l.map(a=>card(a,a.score?`<span class="bdg">★ ${a.score}</span>`:'')).join('')}</div>`}
async function ptab(k){
 document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===k));const box=$('#ptab');
 if(!S.cache[k]){box.innerHTML='<div class="skl" style="height:180px"></div>';try{S.cache[k]=await(k==='hearts'?DB.hearts(S.p.id):DB.reviews(S.p.id))}catch(e){return toast(e.message)}}
 const b=$('#ptab');if(b&&document.querySelector(`.tabs .on`)?.dataset.tab===k)b.innerHTML=ptabH(k)}

/* profile editor + picker */
const slotB=(k,i,s)=>`<button type="button" class="pickb" data-pick="${k}" data-i="${i}">${s?`${img(s.art)}<span><b>${esc(s.name)}</b><i>${esc(s.artist)}</i></span>`:'<span class="mu">+ Choose</span>'}</button>`;
const sync=()=>{const f=$('#ef');if(f){draft.username=f.u.value;draft.bio=f.b.value;draft.fav_band=f.f.value}};
function openEdit(){const p=S.p;draft={username:p.username,bio:p.bio||'',fav_band:p.fav_band||'',fav_album:p.fav_album||null,fav_songs:[0,1,2,3].map(i=>(p.fav_songs||[])[i]||null)};editor()}
function editor(){modal(`<form id="ef" class="panel wide"><h2>Edit profile</h2><label>Username<input class="in" name="u" maxlength="24" required value="${esc(draft.username)}"></label><label>Bio<textarea class="in" name="b" maxlength="160" rows="2">${esc(draft.bio)}</textarea></label><label>Favorite band or artist<input class="in" name="f" maxlength="60" value="${esc(draft.fav_band)}"></label><div class="lbl">Favorite album</div>${slotB('album',0,draft.fav_album)}<div class="lbl">Four favorite songs</div><div class="g4">${draft.fav_songs.map((s,i)=>slotB('song',i,s)).join('')}</div><div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
 $('#ef').onsubmit=e=>{e.preventDefault();sync();const u=draft.username.trim();if(!u)return;busy(e.submitter||e.target.querySelector('[type=submit]'),async()=>{
  try{await DB.saveProfile({username:u,bio:draft.bio.trim(),fav_band:draft.fav_band.trim(),fav_album:draft.fav_album,fav_songs:draft.fav_songs.filter(Boolean)});sb.auth.updateUser({data:{username:u}});closeModal();toast('Profile saved');route()}catch(er){toast(er.message)}})}}
function openPicker(kind,i){
 pctx={kind,i};pres=[];const cur=kind==='song'?draft.fav_songs[i]:draft.fav_album;
 P.innerHTML=`<div class="panel wide"><div class="row"><input class="in" id="pq" placeholder="Search ${kind==='song'?'songs':'albums'}…" autocomplete="off"><button type="button" class="btn ghost" data-pclose>Close</button></div>${cur?'<button type="button" class="lnk" data-prm>Remove current pick</button>':''}<div id="pr" class="plist"></div></div>`;
 P.classList.add('on');const q=$('#pq');q.focus();let t;
 q.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const v=q.value.trim();if(!v)return;try{pres=kind==='song'?await sSongs(v):await sAlbums(v,15)}catch{pres=[]}
  $('#pr').innerHTML=pres.map((x,n)=>`<button type="button" class="pit" data-pi="${n}">${img(x.art)}<span><b>${esc(x.name)}</b><i>${esc(x.artist)}</i></span></button>`).join('')||'<p class="mu">No results.</p>'},350)}}
P.addEventListener('click',e=>{
 if(e.target===P||e.target.closest('[data-pclose]'))return P.classList.remove('on');
 const rm=e.target.closest('[data-prm]'),it=e.target.closest('[data-pi]');if(!rm&&!it)return;
 const{kind,i}=pctx,v=it?pres[+it.dataset.pi]:null;if(kind==='song')draft.fav_songs[i]=v;else draft.fav_album=v;P.classList.remove('on');editor()});

/* modal + auth */
function modal(h){M.innerHTML=h;M.classList.add('on')}
function closeModal(){M.classList.remove('on');M.innerHTML=''}
M.addEventListener('click',e=>{if(e.target===M||e.target.closest('[data-close]'))return closeModal();const pk=e.target.closest('[data-pick]');if(pk){sync();openPicker(pk.dataset.pick,+pk.dataset.i)}});
let lastSend=0;
function openAuth(m='in',em=''){
 const otp=m==='otp';
 modal(`<form id="af" class="panel"><h2>${otp?'Check your email':m==='in'?'Welcome back':'Join Sleeve'}</h2>${otp?`<p class="mu">We sent a code to ${esc(em)}.</p><input class="in code" name="c" inputmode="numeric" pattern="[0-9]{6,8}" maxlength="8" placeholder="00000000" required autocomplete="one-time-code">`:`${m==='up'?'<input class="in" name="u" placeholder="Username" required maxlength="24">':''}<input class="in" name="e" type="email" placeholder="Email" required autocomplete="email"><input class="in" name="p" type="password" placeholder="Password (6+ characters)" minlength="6" required autocomplete="${m==='in'?'current-password':'new-password'}">`}<p id="ae" class="err"></p><button class="btn" type="submit">${otp?'Verify':m==='in'?'Sign in':'Create account'}</button><button type="button" class="lnk" id="sw">${otp?'Resend code':m==='in'?'New here? Create an account':'Have an account? Sign in'}</button></form>`);
 $('#sw').onclick=async()=>{if(!otp)return openAuth(m==='in'?'up':'in');const w=45-Math.floor((Date.now()-lastSend)/1000);if(w>0)return toast(`Wait ${w}s before resending`);lastSend=Date.now();const r=await sb.auth.resend({type:'signup',email:em});toast(r.error?r.error.message:'New code sent')};
 $('#af').onsubmit=e=>{e.preventDefault();const f=e.target;busy(f.querySelector('[type=submit]'),async()=>{
  const er=$('#ae');er.textContent='';
  if(otp){const r=await sb.auth.verifyOtp({email:em,token:f.c.value.trim(),type:'signup'});if(r.error){er.textContent=r.error.message;return}return closeModal()}
  const email=f.e.value.trim(),password=f.p.value;
  if(m==='in'){const r=await sb.auth.signInWithPassword({email,password});
   if(r.error){if(/confirm/i.test(r.error.message)){lastSend=Date.now();await sb.auth.resend({type:'signup',email});return openAuth('otp',email)}er.textContent=r.error.message;return}
   return closeModal()}
  const r=await sb.auth.signUp({email,password,options:{data:{username:f.u.value.trim()}}});
  if(r.error){er.textContent=r.error.message;return}
  if(r.data.session)return closeModal();
  lastSend=Date.now();openAuth('otp',email)})};
}
function me(){$('#me').innerHTML=user?`<a href="#/u/${user.id}" title="My profile">${av(uname(),38)}</a><button class="lnk" id="so">Sign out</button>`:'<button class="btn" id="si">Sign in</button>'}
$('#me').addEventListener('click',e=>{if(e.target.id==='so')sb.auth.signOut();if(e.target.id==='si')openAuth()});
const setUser=s=>{user=s?.user||null;DB.setUser(user?.id||null);me()};
sb.auth.onAuthStateChange((ev,s)=>{if(ev==='INITIAL_SESSION')return;const prev=user?.id||null;setUser(s);if((user?.id||null)!==prev)route()});
sb.auth.getSession().then(({data})=>{setUser(data.session);route()});

/* page interactions */
app.addEventListener('submit',async e=>{
 if(e.target.id!=='cf')return;e.preventDefault();if(!user)return openAuth();
 const f=e.target,body=f.b.value.trim();if(!body)return;
 busy(f.querySelector('button'),async()=>{try{const c=await DB.addComment(S.a,body);f.b.value='';$('#cms').insertAdjacentHTML('afterbegin',rvH(c));$('#nocm')?.remove()}catch(er){toast(er.message)}})});
app.addEventListener('click',async e=>{
 const t=e.target,q=s=>t.closest(s);
 if(q('[data-auth]'))return openAuth();
 const b=q('.st button');
 if(b){if(!user)return openAuth();const k=b.parentNode.dataset.k,old=S.R[k]||0;let v;
  try{v=await DB.rate(S.a,k,+b.dataset.n,old)}catch(er){return toast(er.message)}
  const x=S.AV[k]=S.AV[k]||[0,0];x[0]-=old;if(old)x[1]--;if(v){x[0]+=v;x[1]++;S.R[k]=v}else delete S.R[k];
  b.parentNode.querySelectorAll('button').forEach(y=>y.classList.toggle('f',+y.dataset.n<=v));
  if(k===''){const[n,c]=topNo();$('#bn').textContent=n;$('#bc').textContent=c}else{const el=document.querySelector(`[data-a="${k}"]`);if(el)el.innerHTML=at(k)}return}
 const h=q('[data-heart]');
 if(h){if(!user)return openAuth();S.fav=!S.fav;h.classList.toggle('on',S.fav);h.lastChild.textContent=S.fav?'Saved':'Save';
  try{await DB.fav(S.a,S.fav)}catch(er){S.fav=!S.fav;h.classList.toggle('on',S.fav);h.lastChild.textContent=S.fav?'Saved':'Save';toast(er.message)}return}
 const pl=q('[data-play]');
 if(pl){const id=pl.dataset.play;if(pid===id)return stopAudio();stopAudio();aud.src=S.prev[id];aud.play().catch(()=>toast('Preview unavailable'));pid=id;pl.classList.add('on');pl.textContent='❚❚';return}
 const so=q('[data-sort]');
 if(so){document.querySelectorAll('.srt').forEach(x=>x.classList.toggle('on',x===so));const l=$('#cms');[...l.querySelectorAll('.cm')].sort((x,y)=>so.dataset.sort==='old'?x.dataset.t-y.dataset.t:y.dataset.t-x.dataset.t).forEach(n=>l.appendChild(n));return}
 const ed=q('[data-edit]');
 if(ed){const c=ed.closest('.cm'),p=c.querySelector('.cb p');c.dataset.old=p.textContent;c.querySelector('.ca').hidden=true;p.outerHTML=`<div class="ef"><textarea class="in" maxlength="1000" rows="3">${esc(c.dataset.old)}</textarea><div class="ca"><button class="btn" data-save>Save</button><button data-cancel>Cancel</button></div></div>`;return}
 const endEdit=(c,txt)=>{c.querySelector('.ef').outerHTML=`<p>${esc(txt)}</p>`;c.querySelector('.ca').hidden=false};
 const cn=q('[data-cancel]');if(cn){const c=cn.closest('.cm');return endEdit(c,c.dataset.old)}
 const sv=q('[data-save]');
 if(sv){const c=sv.closest('.cm'),v=c.querySelector('textarea').value.trim();if(!v)return;try{await DB.editComment(c.dataset.id,v);endEdit(c,v)}catch(er){toast(er.message)}return}
 const dl=q('[data-del]');
 if(dl){if(!confirm('Delete this review?'))return;const c=dl.closest('.cm');try{await DB.delComment(c.dataset.id);c.remove()}catch(er){toast(er.message)}return}
 if(q('[data-editprof]'))return openEdit();
 const tb=q('[data-tab]');if(tb)return ptab(tb.dataset.tab);
 if(q('[data-share]')){if(navigator.share)navigator.share({url:location.href,title:S.p.username+' on Sleeve'}).catch(()=>{});else navigator.clipboard.writeText(location.href).then(()=>toast('Link copied'));return}
 const fl=q('[data-follow]');
 if(fl){if(!user)return openAuth();const on=!S.so.isFollowing;
  try{await DB.follow(S.p.id,on)}catch(er){return toast(er.message)}
  S.so.isFollowing=on;S.so.followers+=on?1:-1;fl.textContent=on?'Following':'Follow';fl.classList.toggle('ghost',on);$('#fc').textContent=S.so.followers}
});