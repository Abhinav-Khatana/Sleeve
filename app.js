const $=s=>document.querySelector(s),A=encodeURIComponent;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IT='https://itunes.apple.com/',seeds=['frank ocean','radiohead','kendrick lamar','tyler the creator','phoebe bridgers','daft punk','mf doom','fka twigs'];
const art=(u,n)=>(u||'').replace('100x100',n+'x'+n);
let user=null,myName='',S={},rt=0,draft={},pres=[],pctx={},lastSend=0;
const app=$('#app'),M=$('#modal'),P=$('#pick');
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2600)};
const uname=()=>myName||user?.user_metadata?.username||user?.email?.split('@')[0]||'';
const pl_=n=>`#/u/${A(n)}`;
const av=(n,s)=>`<span class="av" style="--s:${s}px">${esc((n||'?')[0]).toUpperCase()}</span>`;
const img=u=>`<img src="${esc(u)}" alt="" loading="lazy" onload="this.classList.add('ok')">`;
const card=(a,x='')=>`<a class="card" href="#/a/${esc(a.id)}"><div class="cv">${img(a.art)}${x}</div><b>${esc(a.name)}</b><i>${esc(a.artist)}</i></a>`;
const skel=()=>'<div class="wrap"><div class="skl" style="height:300px;margin-top:44px"></div><div class="skl" style="height:22px;width:50%;margin-top:24px"></div><div class="skl" style="height:22px;width:30%;margin-top:12px"></div></div>';
const date=t=>new Date(t).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
const busy=async(b,fn)=>{b.disabled=true;try{return await fn()}finally{b.disabled=false}};
const favAl=p=>p.fav_albums&&p.fav_albums.length?p.fav_albums:p.fav_album?[p.fav_album]:[];

/* itunes */
const mapA=a=>({id:String(a.collectionId),name:a.collectionName,artist:a.artistName,art:art(a.artworkUrl100,400)});
const sAlbums=async(t,n=30)=>(await(await fetch(`${IT}search?media=music&entity=album&limit=${n}&term=${A(t)}`)).json()).results.map(mapA);
const sSongs=async t=>(await(await fetch(`${IT}search?media=music&entity=song&limit=15&term=${A(t)}`)).json()).results.map(x=>({id:String(x.trackId),name:x.trackName,artist:x.artistName,art:art(x.artworkUrl100,300),album_id:String(x.collectionId)}));
async function songsOf(id){
 const r=await DB.songRatings(id);if(!r.length)return[];const m={};
 for(let i=0;i<r.length;i+=50){const j=await(await fetch(IT+'lookup?id='+r.slice(i,i+50).map(x=>x.track_id).join(','))).json();j.results.forEach(t=>{if(t.wrapperType==='track')m[t.trackId]=t})}
 return r.map(x=>{const t=m[x.track_id];return t?{score:x.score,name:t.trackName,artist:t.artistName,art:art(t.artworkUrl100,200),album_id:String(t.collectionId)}:null}).filter(Boolean)}

/* router */
async function route(){
 const[,r='',p='']=location.hash.slice(1).split('/'),id=decodeURIComponent(p),t=++rt;
 scrollTo(0,0);stopAudio();app.innerHTML=skel();document.title='Sleeve — album ratings & reviews';
 let out;
 try{out=await(r==='a'?viewAlbum(id):r==='u'?viewProfile(id):r==='l'?viewList(id):r==='s'?viewSearch(id):viewHome())}
 catch(e){out=[`<div class="wrap" style="padding-top:80px"><h2 style="font-size:36px">Something went wrong</h2><p class="mu">${esc(e.message||'Try again.')}</p></div>`]}
 if(t===rt)app.innerHTML=out[0];
}
addEventListener('hashchange',route);
$('#sf').onsubmit=e=>{e.preventDefault();const v=$('#qi').value.trim();location.hash=v?'#/s/'+A(v):'#/'};

/* home */
const feedH=x=>`<a class="rv" href="#/a/${esc(x.album.id)}"><img src="${esc(x.album.art)}" alt=""><div><b>${esc(x.name)}</b><small class="mu"> ${x.type==='review'?'reviewed':'rated'} ${esc(x.album.name)} · ${date(x.t)}</small>${x.type==='review'?`<p>${esc(x.body.slice(0,160))}</p>`:`<p class="sc">★ ${x.score} / 5</p>`}</div></a>`;
async function viewHome(){
 $('#qi').value='';const seed=seeds[Math.floor(Math.random()*seeds.length)];
 const[top,lt,dig]=await Promise.all([DB.top().catch(()=>[]),DB.latest().catch(()=>[]),sAlbums(seed,18).catch(()=>[])]);
 const disc=`${top.length?`<div class="sh2"><h2>Top rated</h2><span class="mu">by the Sleeve community</span></div><div class="rail">${top.map(a=>card(a,`<span class="bdg">★ ${a.avg.toFixed(1)}</span>`)).join('')}</div>`:''}
 ${lt.length?`<div class="sh2"><h2>Latest reviews</h2></div><div class="rvs">${lt.map(c=>`<a class="rv" href="#/a/${esc(c.album.id)}"><img src="${esc(c.album.art)}" alt=""><div><b>${esc(c.album.name)}</b><small class="mu"> · ${esc(c.name)}</small><p>${esc(c.body.slice(0,140))}</p></div></a>`).join('')}</div>`:''}
 <div class="sh2"><h2>Start digging</h2><a class="mu" href="#/s/${A(seed)}">more →</a></div><div class="grid">${dig.map(a=>card(a)).join('')}</div>`;
 S={disc};
 return[`<section class="wrap hero"><p class="kick">Album ratings & reviews</p><h1>Every record,<br><em>rated</em> by people who listen.</h1><p class="lead">Search any album, score every track, write a review, and build a profile of your favorites.</p>${user?'':'<button class="btn big" data-auth>Create your profile</button>'}</section>
 <div class="wrap">${user?'<div class="tabs" style="margin-top:36px"><button class="on" data-htab="discover">Discover</button><button data-htab="following">Following</button></div>':''}<div id="hbox">${disc}</div></div>`]}
async function htab(k){
 document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.htab===k));
 if(k==='discover')return $('#hbox').innerHTML=S.disc;
 $('#hbox').innerHTML='<div class="skl" style="height:180px;margin-top:20px"></div>';
 let f;try{f=await DB.feed()}catch(e){return toast(e.message)}
 if(!document.querySelector('.tabs .on[data-htab="following"]'))return;
 $('#hbox').innerHTML=f===null?'<p class="mu" style="padding:30px 0">You’re not following anyone yet. Open a profile and tap Follow to see their ratings and reviews here.</p>':f.length?`<div class="rvs" style="margin-top:20px">${f.map(feedH).join('')}</div>`:'<p class="mu" style="padding:30px 0">Nothing new from the people you follow.</p>'}
async function viewSearch(q){
 $('#qi').value=q;const r=await sAlbums(q,36);
 return[`<div class="wrap"><div class="sh2"><h2>Results for “${esc(q)}”</h2></div>${r.length?`<div class="grid">${r.map(a=>card(a)).join('')}</div>`:'<p class="mu">No albums found. Try another search.</p>'}</div>`]}

/* album page */
const stars=k=>`<span class="st" data-k="${k}">${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" aria-label="${n} stars" class="${n<=(S.R[k]||0)?'f':''}">★</button>`).join('')}</span>`;
const at=k=>{const x=S.AV[k];return x&&x[1]?`★ ${(x[0]/x[1]).toFixed(1)} <span>(${x[1]})</span>`:''};
const topNo=()=>{const x=S.AV[''];return x&&x[1]?[(x[0]/x[1]).toFixed(1),x[1]+(x[1]>1?' ratings':' rating')]:['–','No ratings yet']};
const rvH=(c,pin)=>`<article class="cm${pin?' pin':''}" data-id="${c.id}" data-t="${new Date(c.t).getTime()}" data-likes="${c.likes||0}"><a href="${pl_(c.name)}">${av(c.name,38)}</a><div class="cb"><div><a href="${pl_(c.name)}"><b>${esc(c.name)}</b></a> <small>${date(c.t)}</small></div><p>${esc(c.body)}</p><div class="ca"><button class="lk${c.liked?' on':''}" data-like>♥ <span>${c.likes||0}</span></button>${c.own?'<button data-edit>Edit</button><button data-del>Delete</button>':''}</div></div></article>`;
function sortCm(mode){const l=$('#cms');[...l.querySelectorAll('.cm')].sort((x,y)=>mode==='old'?x.dataset.t-y.dataset.t:mode==='new'?y.dataset.t-x.dataset.t:(y.dataset.likes-x.dataset.likes)||(y.dataset.t-x.dataset.t)).forEach((n,i)=>{n.classList.toggle('pin',mode==='top'&&i===0&&+n.dataset.likes>0);l.appendChild(n)})}
const HP='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
async function viewAlbum(id){
 const[lk,d]=await Promise.all([fetch(`${IT}lookup?id=${A(id)}&entity=song`).then(r=>r.json()),DB.album(id).catch(()=>({ratings:{},avg:{},fav:false,comments:[]}))]);
 const c=lk.results.find(x=>x.wrapperType==='collection');if(!c)throw new Error('Album not found.');
 const tracks=lk.results.filter(x=>x.wrapperType==='track'),a={id:String(id),name:c.collectionName,artist:c.artistName,art:art(c.artworkUrl100,400)},bg=art(c.artworkUrl100,600);
 S={a,R:d.ratings,AV:d.avg,fav:d.fav,prev:Object.fromEntries(tracks.map(t=>[t.trackId,t.previewUrl]))};
 document.title=`${a.name} — ${a.artist}`;const[n,ct]=topNo();
 const ord=[...d.comments].sort((x,y)=>y.likes-x.likes||new Date(y.t)-new Date(x.t));
 return[`<div class="abg" style="background-image:url('${esc(bg)}')"></div><div class="wrap">
 <div class="ahead"><img src="${esc(bg)}" alt=""><div><p class="kick">${esc(c.primaryGenreName||'Album')}${c.releaseDate?' · '+c.releaseDate.slice(0,4):''}${c.trackCount?' · '+c.trackCount+' tracks':''}</p><h1>${esc(a.name)}</h1><a class="artist" href="#/s/${A(a.artist)}">${esc(a.artist)}</a>
 <div class="score"><div><div class="bigno" id="bn">${n}</div><small class="mu" id="bc">${ct}</small></div><div><div class="lbl">Your rating</div>${stars('')}</div>
 <button class="hb${S.fav?' on':''}" data-heart><svg viewBox="0 0 24 24"><path d="${HP}"/></svg><span>${S.fav?'Saved':'Save'}</span></button><button class="hb" data-addlist>+ List</button></div></div></div>
 <h2 class="sec">Tracklist</h2><ul class="tl">${tracks.map(t=>{const k=String(t.trackId);return`<li class="tr">${t.previewUrl?`<button class="pl" data-play="${k}" aria-label="Play preview">▶</button>`:'<span class="pl off"></span>'}<span class="n">${t.trackNumber}</span><span class="tn">${esc(t.trackName)}</span><small class="ta" data-a="${k}">${at(k)}</small>${stars(k)}</li>`}).join('')||'<p class="mu">No tracklist available.</p>'}</ul>
 <h2 class="sec">Reviews</h2><div><button class="srt on" data-sort="top">Top</button><button class="srt" data-sort="new">Newest</button><button class="srt" data-sort="old">Oldest</button></div>
 <form class="cf" id="cf"><textarea class="in" name="b" rows="3" maxlength="1000" placeholder="Write a review…"></textarea><button class="btn" type="submit">Post review</button></form>
 <div id="cms">${ord.map((x,i)=>rvH(x,i===0&&x.likes>0)).join('')||'<p class="mu" id="nocm" style="padding:14px 0">No reviews yet. Be the first.</p>'}</div></div>`]}

/* audio preview */
const aud=new Audio();let pid=null;
const stopAudio=()=>{aud.pause();document.querySelectorAll('.pl.on').forEach(x=>{x.classList.remove('on');x.textContent='▶'});pid=null};aud.onended=stopAudio;

/* lists */
async function viewList(id){
 if(!/^\d+$/.test(id))throw new Error('List not found.');
 const l=await DB.list(id);if(!l)throw new Error('List not found.');
 const own=user?.id===l.user_id,owner=l.profiles?.username||'user';S={l,own,owner};document.title=`${l.title} — Sleeve`;
 const it=l.list_items.filter(x=>x.albums).sort((a,b)=>new Date(a.added_at)-new Date(b.added_at));
 return[`<div class="wrap" style="padding-top:48px"><p class="kick">List by <a href="${pl_(owner)}">${esc(owner)}</a></p><h1 class="lh">${esc(l.title)}</h1>${l.description?`<p class="lead" style="margin:10px 0 0">${esc(l.description)}</p>`:''}${own?'<div class="pact" style="margin-top:18px"><button class="btn ghost" data-dellist>Delete list</button></div>':''}
 <div class="grid" style="margin-top:32px">${it.map(x=>card(x.albums,own?`<button class="rm" data-rmitem="${esc(x.albums.id)}" aria-label="Remove from list">✕</button>`:'')).join('')||'<p class="mu">No albums yet. Open any album and tap “+ List”.</p>'}</div></div>`]}
async function openAddList(){S.ml=await DB.myLists();renderAddList()}
function renderAddList(){modal(`<div class="panel"><h2>Add to list</h2><div class="plist">${S.ml.map(l=>`<button type="button" class="pit" data-tog="${l.id}"><span><b>${esc(l.title)}</b><i>${l.list_items.length} albums</i></span><span class="ck">${l.list_items.some(i=>i.album_id===S.a.id)?'✓ Added':'Add'}</span></button>`).join('')||'<p class="mu">You have no lists yet.</p>'}</div><form id="nl" class="row"><input class="in" name="t" placeholder="New list name" maxlength="60" required><button class="btn" type="submit">Create</button></form><button type="button" class="btn ghost" data-close>Done</button></div>`)}

/* profile page */
const dist=st=>{const mx=Math.max(1,...st.dist);return`<div class="dist">${st.dist.map((v,i)=>`<div><span>${i+1}★</span><i style="--w:${v/mx*72}%"></i><em>${v}</em></div>`).join('')}</div>`};
async function viewProfile(key){
 const p=await DB.profile(key);if(!p)throw new Error('Profile not found.');
 history.replaceState(null,'',pl_(p.username));
 const id=p.id,[st,so,rated]=await Promise.all([DB.stats(id),DB.social(id),DB.rated(id)]);
 const own=user?.id===id;S={p,own,so,cache:{rated}};document.title=`${p.username} — Sleeve`;
 const fa=favAl(p),fs=p.fav_songs||[],band=p.fav_band;
 const slot=t=>own?`<button class="slot" data-editprof>+ ${t}</button>`:'';
 const albums=[0,1,2].map(i=>fa[i]?card(fa[i]):slot('Add album')).join('');
 const songs=[0,1,2,3].map(i=>fs[i]?`<a class="song" href="#/a/${esc(fs[i].album_id||'')}"><span class="n">${i+1}</span>${img(fs[i].art)}<div><b>${esc(fs[i].name)}</b><i>${esc(fs[i].artist)}</i></div></a>`:slot('Add song')).join('');
 const fav=[fa.length||own?`<div><span class="lbl2">Top 3 albums</span><div class="a3">${albums}</div></div>`:'',band||own?`<div class="fb"><span class="lbl2">Favorite band</span>${band?`<a href="#/s/${A(band)}"><strong>${esc(band)}</strong></a>`:slot('Add band')}</div>`:'',fs.length||own?`<div><span class="lbl2">Top songs</span><div class="fs">${songs}</div></div>`:''].join('');
 return[`<div class="pban">${fa[0]?`<i style="background-image:url('${esc(fa[0].art)}')"></i>`:''}</div><div class="wrap">
 <div class="phead">${av(p.username,112)}<div><p class="kick">Profile</p><h1>${esc(p.username)}</h1><p class="mu">Joined ${new Date(p.created_at||Date.now()).toLocaleDateString(undefined,{month:'long',year:'numeric'})} · <b id="fc">${so.followers}</b> followers · ${so.following} following</p>${p.bio?`<p class="bio">${esc(p.bio)}</p>`:''}</div>
 <div class="pact">${own?'<button class="btn" data-editprof>Edit profile</button>':`<button class="btn${so.isFollowing?' ghost':''}" data-follow>${so.isFollowing?'Following':'Follow'}</button>`}<button class="btn ghost" data-share>Share</button></div></div>
 <h2 class="sec">Favorites</h2>${fav.trim()?`<div class="favs">${fav}</div>`:'<p class="mu">No favorites picked yet.</p>'}
 <h2 class="sec">Stats</h2><div class="stats">${[['Albums rated',st.albums],['Songs rated',st.tracks],['Albums saved',st.hearts],['Reviews',st.comments],['Average score',st.avg?st.avg.toFixed(1):'–']].map(([l,v])=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('')}</div>${dist(st)}
 <div class="tabs"><button class="on" data-tab="rated">Albums</button><button data-tab="songs">Songs</button><button data-tab="lists">Lists</button><button data-tab="hearts">Saved</button><button data-tab="reviews">Reviews</button></div><div id="ptab">${ptabH('rated')}</div></div>`]}
function ptabH(k){const l=S.cache[k]||[],none='<p class="mu">Nothing here yet.</p>';
 if(k==='lists')return(S.own?'<button class="btn ghost" data-newlist style="margin-bottom:18px">+ New list</button>':'')+(l.length?`<div class="grid">${l.map(x=>`<a class="card" href="#/l/${x.id}"><div class="mos">${[0,1,2,3].map(i=>x.list_items[i]?.albums?`<img src="${esc(x.list_items[i].albums.art)}" alt="">`:'<span></span>').join('')}</div><b>${esc(x.title)}</b><i>${x.list_items.length} album${x.list_items.length===1?'':'s'}</i></a>`).join('')}</div>`:none);
 if(!l.length)return none;
 if(k==='songs')return`<div class="fs">${l.map(s=>`<a class="song" href="#/a/${esc(s.album_id)}">${img(s.art)}<div><b>${esc(s.name)}</b><i>${esc(s.artist)}</i></div><span class="sc">★ ${s.score}</span></a>`).join('')}</div>`;
 if(k==='reviews')return`<div class="rvs">${l.map(c=>`<a class="rv" href="#/a/${esc(c.album.id)}"><img src="${esc(c.album.art)}" alt=""><div><b>${esc(c.album.name)}</b><small class="mu"> · ${date(c.t)}</small><p>${esc(c.body.slice(0,200))}</p></div></a>`).join('')}</div>`;
 return`<div class="grid">${l.map(a=>card(a,a.score?`<span class="bdg">★ ${a.score}</span>`:'')).join('')}</div>`}
const LD={hearts:DB.hearts,reviews:DB.reviews,lists:DB.lists,songs:songsOf};
async function ptab(k){
 document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===k));
 if(!S.cache[k]){$('#ptab').innerHTML='<div class="skl" style="height:180px"></div>';try{S.cache[k]=await LD[k](S.p.id)}catch(e){return toast(e.message)}}
 const b=$('#ptab');if(b&&document.querySelector('.tabs .on')?.dataset.tab===k)b.innerHTML=ptabH(k)}

/* profile editor + picker */
const slotB=(k,i,s)=>`<button type="button" class="pickb" data-pick="${k}" data-i="${i}">${s?`${img(s.art)}<span><b>${esc(s.name)}</b><i>${esc(s.artist)}</i></span>`:'<span class="mu">+ Choose</span>'}</button>`;
const sync=()=>{const f=$('#ef');if(f){draft.username=f.u.value;draft.bio=f.b.value;draft.fav_band=f.f.value}};
function openEdit(){const p=S.p,fa=favAl(p);draft={username:p.username,bio:p.bio||'',fav_band:p.fav_band||'',fav_albums:[0,1,2].map(i=>fa[i]||null),fav_songs:[0,1,2,3].map(i=>(p.fav_songs||[])[i]||null)};editor()}
function editor(){modal(`<form id="ef" class="panel wide"><h2>Edit profile</h2><label>Username (letters, numbers, _)<input class="in" name="u" maxlength="24" required pattern="[A-Za-z0-9_]{3,24}" value="${esc(draft.username)}"></label><label>Bio<textarea class="in" name="b" maxlength="160" rows="2">${esc(draft.bio)}</textarea></label><label>Favorite band or artist<input class="in" name="f" maxlength="60" value="${esc(draft.fav_band)}"></label><div class="lbl">Top 3 favorite albums</div><div class="g4">${draft.fav_albums.map((s,i)=>slotB('album',i,s)).join('')}</div><div class="lbl">Four favorite songs</div><div class="g4">${draft.fav_songs.map((s,i)=>slotB('song',i,s)).join('')}</div><div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
 $('#ef').onsubmit=e=>{e.preventDefault();sync();const u=draft.username.trim();if(!/^[A-Za-z0-9_]{3,24}$/.test(u))return toast('Username: 3–24 letters, numbers or _');
  busy(e.target.querySelector('[type=submit]'),async()=>{
   try{await DB.saveProfile({username:u,bio:draft.bio.trim(),fav_band:draft.fav_band.trim(),fav_albums:draft.fav_albums.filter(Boolean),fav_album:null,fav_songs:draft.fav_songs.filter(Boolean)});
    sb.auth.updateUser({data:{username:u}});myName=u;me();closeModal();toast('Profile saved');history.replaceState(null,'',pl_(u));route()}
   catch(er){toast(er.code==='23505'?'That username is taken':er.message)}})}}
function openPicker(kind,i){
 pctx={kind,i};pres=[];const cur=kind==='song'?draft.fav_songs[i]:draft.fav_albums[i];
 P.innerHTML=`<div class="panel wide"><div class="row"><input class="in" id="pq" placeholder="Search ${kind==='song'?'songs':'albums'}…" autocomplete="off"><button type="button" class="btn ghost" data-pclose>Close</button></div>${cur?'<button type="button" class="lnk" data-prm>Remove current pick</button>':''}<div id="pr" class="plist"></div></div>`;
 P.classList.add('on');const q=$('#pq');q.focus();let t;
 q.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const v=q.value.trim();if(!v)return;try{pres=kind==='song'?await sSongs(v):await sAlbums(v,15)}catch{pres=[]}
  $('#pr').innerHTML=pres.map((x,n)=>`<button type="button" class="pit" data-pi="${n}">${img(x.art)}<span><b>${esc(x.name)}</b><i>${esc(x.artist)}</i></span></button>`).join('')||'<p class="mu">No results.</p>'},350)}}
P.addEventListener('click',e=>{
 if(e.target===P||e.target.closest('[data-pclose]'))return P.classList.remove('on');
 const rm=e.target.closest('[data-prm]'),it=e.target.closest('[data-pi]');if(!rm&&!it)return;
 const{kind,i}=pctx,v=it?pres[+it.dataset.pi]:null;if(kind==='song')draft.fav_songs[i]=v;else draft.fav_albums[i]=v;P.classList.remove('on');editor()});

/* modal + auth */
function modal(h){M.innerHTML=h;M.classList.add('on')}
function closeModal(){M.classList.remove('on');M.innerHTML=''}
M.addEventListener('click',async e=>{
 if(e.target===M||e.target.closest('[data-close]'))return closeModal();
 const pk=e.target.closest('[data-pick]');if(pk){sync();return openPicker(pk.dataset.pick,+pk.dataset.i)}
 const tg=e.target.closest('[data-tog]');
 if(tg){const l=S.ml.find(x=>x.id==tg.dataset.tog),has=l.list_items.some(i=>i.album_id===S.a.id);
  try{if(has){await DB.removeFromList(l.id,S.a.id);l.list_items=l.list_items.filter(i=>i.album_id!==S.a.id)}else{await DB.addToList(l.id,S.a);l.list_items.push({album_id:S.a.id})}renderAddList()}catch(er){toast(er.message)}}});
M.addEventListener('submit',async e=>{const f=e.target;
 if(f.id==='nl'){e.preventDefault();try{const id=await DB.createList(f.t.value.trim());await DB.addToList(id,S.a);S.ml=await DB.myLists();renderAddList();toast('Added to your new list')}catch(er){toast(er.message)}}
 if(f.id==='nl2'){e.preventDefault();try{const id=await DB.createList(f.t.value.trim(),f.d.value.trim());closeModal();location.hash='#/l/'+id}catch(er){toast(er.message)}}});
function openAuth(m='in',em=''){
 const T={in:'Welcome back',up:'Join Sleeve',otp:'Check your email',forgot:'Reset password',reset:'New password'},B={in:'Sign in',up:'Create account',otp:'Verify',forgot:'Send code',reset:'Update password'};
 const code='<input class="in code" name="c" inputmode="numeric" pattern="[0-9]{6,8}" maxlength="8" placeholder="00000000" required autocomplete="one-time-code">';
 const email='<input class="in" name="e" type="email" placeholder="Email" required autocomplete="email">';
 const pw=h=>`<input class="in" name="p" type="password" placeholder="${h}" minlength="6" required autocomplete="${m==='in'?'current-password':'new-password'}">`;
 const body=m==='otp'?`<p class="mu">We sent a code to ${esc(em)}.</p>${code}`:m==='reset'?`<p class="mu">Enter the code emailed to ${esc(em)} and choose a new password.</p>${code}${pw('New password (6+ characters)')}`:m==='forgot'?email:(m==='up'?'<input class="in" name="u" placeholder="Username (letters, numbers, _)" required pattern="[A-Za-z0-9_]{3,24}" maxlength="24">':'')+email+pw('Password (6+ characters)');
 const alt={in:'New here? Create an account',up:'Have an account? Sign in',otp:'Resend code',forgot:'Back to sign in',reset:'Resend code'}[m];
 modal(`<form id="af" class="panel"><h2>${T[m]}</h2>${body}<p id="ae" class="err"></p><button class="btn" type="submit">${B[m]}</button>${m==='in'?'<button type="button" class="lnk" id="fg">Forgot password?</button>':''}<button type="button" class="lnk" id="sw">${alt}</button></form>`);
 if($('#fg'))$('#fg').onclick=()=>openAuth('forgot');
 $('#sw').onclick=async()=>{
  if(m==='in')return openAuth('up');if(m==='up'||m==='forgot')return openAuth('in');
  const w=45-Math.floor((Date.now()-lastSend)/1000);if(w>0)return toast(`Wait ${w}s before resending`);lastSend=Date.now();
  const r=m==='otp'?await sb.auth.resend({type:'signup',email:em}):await sb.auth.resetPasswordForEmail(em);toast(r.error?r.error.message:'New code sent')};
 $('#af').onsubmit=e=>{e.preventDefault();const f=e.target;busy(f.querySelector('[type=submit]'),async()=>{
  const er=$('#ae');er.textContent='';
  if(m==='otp'){const r=await sb.auth.verifyOtp({email:em,token:f.c.value.trim(),type:'signup'});if(r.error){er.textContent=r.error.message;return}return closeModal()}
  if(m==='forgot'){const email=f.e.value.trim(),r=await sb.auth.resetPasswordForEmail(email);if(r.error){er.textContent=r.error.message;return}lastSend=Date.now();return openAuth('reset',email)}
  if(m==='reset'){let r=await sb.auth.verifyOtp({email:em,token:f.c.value.trim(),type:'recovery'});if(r.error){er.textContent=r.error.message;return}
   r=await sb.auth.updateUser({password:f.p.value});if(r.error){er.textContent=r.error.message;return}closeModal();return toast('Password updated')}
  const email=f.e.value.trim(),password=f.p.value;
  if(m==='in'){const r=await sb.auth.signInWithPassword({email,password});
   if(r.error){if(/confirm/i.test(r.error.message)){lastSend=Date.now();await sb.auth.resend({type:'signup',email});return openAuth('otp',email)}er.textContent=r.error.message;return}
   return closeModal()}
  const un=f.u.value.trim();if(!await DB.usernameFree(un).catch(()=>true)){er.textContent='That username is taken.';return}
  const r=await sb.auth.signUp({email,password,options:{data:{username:un}}});
  if(r.error){er.textContent=r.error.message;return}
  if(r.data.session)return closeModal();
  lastSend=Date.now();openAuth('otp',email)})};
}
function me(){$('#me').innerHTML=user?`<a href="${pl_(uname())}" title="My profile">${av(uname(),38)}</a><button class="lnk" id="so">Sign out</button>`:'<button class="btn" id="si">Sign in</button>'}
$('#me').addEventListener('click',e=>{if(e.target.id==='so')sb.auth.signOut();if(e.target.id==='si')openAuth()});
const setUser=s=>{user=s?.user||null;DB.setUser(user?.id||null);myName='';me();if(user)DB.profile(user.id).then(p=>{if(p){myName=p.username;me()}}).catch(()=>{})};
sb.auth.onAuthStateChange((ev,s)=>{if(ev==='INITIAL_SESSION')return;const prev=user?.id||null;setUser(s);if((user?.id||null)!==prev)route()});
sb.auth.getSession().then(({data})=>{setUser(data.session);route()});

/* page interactions */
app.addEventListener('submit',async e=>{
 if(e.target.id!=='cf')return;e.preventDefault();if(!user)return openAuth();
 const f=e.target,body=f.b.value.trim();if(!body)return;
 busy(f.querySelector('button'),async()=>{try{const c=await DB.addComment(S.a,body);f.b.value='';$('#cms').insertAdjacentHTML('afterbegin',rvH(c));$('#nocm')?.remove()}catch(er){toast(er.message)}})});
app.addEventListener('click',async e=>{
 const t=e.target,q=s=>t.closest(s);
 const rmi=q('[data-rmitem]');
 if(rmi){e.preventDefault();try{await DB.removeFromList(S.l.id,rmi.dataset.rmitem);rmi.closest('.card').remove()}catch(er){toast(er.message)}return}
 if(q('[data-auth]'))return openAuth();
 const ht=q('[data-htab]');if(ht)return htab(ht.dataset.htab);
 const b=q('.st button');
 if(b){if(!user)return openAuth();const k=b.parentNode.dataset.k,old=S.R[k]||0;let v;
  try{v=await DB.rate(S.a,k,+b.dataset.n,old)}catch(er){return toast(er.message)}
  const x=S.AV[k]=S.AV[k]||[0,0];x[0]-=old;if(old)x[1]--;if(v){x[0]+=v;x[1]++;S.R[k]=v}else delete S.R[k];
  b.parentNode.querySelectorAll('button').forEach(y=>y.classList.toggle('f',+y.dataset.n<=v));
  if(k===''){const[n,c]=topNo();$('#bn').textContent=n;$('#bc').textContent=c}else{const el=document.querySelector(`[data-a="${k}"]`);if(el)el.innerHTML=at(k)}return}
 const h=q('[data-heart]');
 if(h){if(!user)return openAuth();S.fav=!S.fav;h.classList.toggle('on',S.fav);h.lastChild.textContent=S.fav?'Saved':'Save';
  try{await DB.fav(S.a,S.fav)}catch(er){S.fav=!S.fav;h.classList.toggle('on',S.fav);h.lastChild.textContent=S.fav?'Saved':'Save';toast(er.message)}return}
 if(q('[data-addlist]')){if(!user)return openAuth();try{await openAddList()}catch(er){toast(er.message)}return}
 const pl=q('[data-play]');
 if(pl){const id=pl.dataset.play;if(pid===id)return stopAudio();stopAudio();aud.src=S.prev[id];aud.play().catch(()=>toast('Preview unavailable'));pid=id;pl.classList.add('on');pl.textContent='❚❚';return}
 const so=q('[data-sort]');
 if(so){document.querySelectorAll('.srt').forEach(x=>x.classList.toggle('on',x===so));sortCm(so.dataset.sort);return}
 const lk=q('[data-like]');
 if(lk){if(!user)return openAuth();const c=lk.closest('.cm'),on=!lk.classList.contains('on'),n=+c.dataset.likes+(on?1:-1);lk.classList.toggle('on',on);c.dataset.likes=n;lk.lastElementChild.textContent=n;
  try{await DB.like(c.dataset.id,on)}catch(er){lk.classList.toggle('on',!on);c.dataset.likes=n+(on?-1:1);lk.lastElementChild.textContent=c.dataset.likes;toast(er.message)}return}
 const ed=q('[data-edit]');
 if(ed){const c=ed.closest('.cm'),p=c.querySelector('.cb>p');c.dataset.old=p.textContent;c.querySelector('.ca').hidden=true;p.outerHTML=`<div class="ef"><textarea class="in" maxlength="1000" rows="3">${esc(c.dataset.old)}</textarea><div class="ca"><button class="btn" data-save>Save</button><button data-cancel>Cancel</button></div></div>`;return}
 const endEdit=(c,txt)=>{c.querySelector('.ef').outerHTML=`<p>${esc(txt)}</p>`;c.querySelector('.ca').hidden=false};
 const cn=q('[data-cancel]');if(cn){const c=cn.closest('.cm');return endEdit(c,c.dataset.old)}
 const sv=q('[data-save]');
 if(sv){const c=sv.closest('.cm'),v=c.querySelector('textarea').value.trim();if(!v)return;try{await DB.editComment(c.dataset.id,v);endEdit(c,v)}catch(er){toast(er.message)}return}
 const dl=q('[data-del]');
 if(dl){if(!confirm('Delete this review?'))return;const c=dl.closest('.cm');try{await DB.delComment(c.dataset.id);c.remove()}catch(er){toast(er.message)}return}
 if(q('[data-editprof]'))return openEdit();
 if(q('[data-newlist]'))return modal('<form id="nl2" class="panel"><h2>New list</h2><input class="in" name="t" placeholder="List title" maxlength="60" required><textarea class="in" name="d" rows="2" maxlength="200" placeholder="Description (optional)"></textarea><div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Create</button></div></form>');
 if(q('[data-dellist]')){if(!confirm('Delete this list?'))return;try{await DB.deleteList(S.l.id);location.hash=pl_(S.owner)}catch(er){toast(er.message)}return}
 const tb=q('[data-tab]');if(tb)return ptab(tb.dataset.tab);
 if(q('[data-share]')){if(navigator.share)navigator.share({url:location.href,title:S.p.username+' on Sleeve'}).catch(()=>{});else navigator.clipboard.writeText(location.href).then(()=>toast('Link copied'));return}
 const fl=q('[data-follow]');
 if(fl){if(!user)return openAuth();const on=!S.so.isFollowing;
  try{await DB.follow(S.p.id,on)}catch(er){return toast(er.message)}
  S.so.isFollowing=on;S.so.followers+=on?1:-1;fl.textContent=on?'Following':'Follow';fl.classList.toggle('ghost',on);$('#fc').textContent=S.so.followers}
});