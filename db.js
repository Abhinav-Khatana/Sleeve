const SB_URL='https://kpvfwjbmeffgemxxzywq.supabase.co',SB_KEY='sb_publishable_QP4TeXzpgSx2VHhDhIKigw_-jolGubo';
const sb=supabase.createClient(SB_URL,SB_KEY);
const DB=(()=>{
 let uid=null;
 const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const need=()=>{if(!uid)throw new Error('Sign in first')};
 const ok=r=>{if(r.error)throw r.error;return r.data};
 const ensure=async a=>ok(await sb.from('albums').upsert({id:a.id,name:a.name,artist:a.artist,art:a.art},{onConflict:'id',ignoreDuplicates:true}));
 const CS='id,body,created_at,user_id,album_id,profiles!user_id(username)';
 const cm=x=>({id:x.id,body:x.body,t:x.created_at,uid:x.user_id,name:x.profiles?.username||'user',own:x.user_id===uid,album_id:x.album_id});
 const cnt=async q=>(await q).count||0;
 const head=(t,col,id)=>cnt(sb.from(t).select('*',{count:'exact',head:true}).eq(col,id));
 const withAlbums=async c=>{if(!c.length)return[];const al=ok(await sb.from('albums').select('*').in('id',[...new Set(c.map(x=>x.album_id))]));const m=Object.fromEntries(al.map(a=>[a.id,a]));return c.map(x=>({...cm(x),album:m[x.album_id]})).filter(x=>x.album)};
 return{
  setUser(id){uid=id},
  async album(id){
   const[r,c,f]=await Promise.all([
    sb.from('ratings').select('track_id,score,user_id').eq('album_id',id),
    sb.from('comments').select(CS).eq('album_id',id).order('created_at',{ascending:false}),
    uid?sb.from('favorites').select('album_id').eq('album_id',id).eq('user_id',uid):{data:[]}]);
   const mine={},avg={};
   (r.data||[]).forEach(v=>{if(v.user_id===uid)mine[v.track_id]=v.score;const s=avg[v.track_id]=avg[v.track_id]||[0,0];s[0]+=v.score;s[1]++});
   const cs=c.data||[];let lk=[];
   if(cs.length)lk=(await sb.from('comment_likes').select('comment_id,user_id').in('comment_id',cs.map(x=>x.id))).data||[];
   return{ratings:mine,avg,fav:!!(f.data||[]).length,comments:cs.map(x=>({...cm(x),likes:lk.filter(l=>l.comment_id===x.id).length,liked:lk.some(l=>l.comment_id===x.id&&l.user_id===uid)}))}},
  async rate(a,k,n,was){need();await ensure(a);
   if(was===n){ok(await sb.from('ratings').delete().match({user_id:uid,album_id:a.id,track_id:k}));return 0}
   ok(await sb.from('ratings').upsert({user_id:uid,album_id:a.id,track_id:k,score:n},{onConflict:'user_id,album_id,track_id'}));return n},
  async fav(a,on){need();await ensure(a);
   ok(on?await sb.from('favorites').insert({album_id:a.id}):await sb.from('favorites').delete().match({user_id:uid,album_id:a.id}))},
  async addComment(a,body){need();await ensure(a);return{...cm(ok(await sb.from('comments').insert({album_id:a.id,body}).select(CS).single())),likes:0,liked:false}},
  async editComment(id,body){need();ok(await sb.from('comments').update({body}).eq('id',id))},
  async delComment(id){ok(await sb.from('comments').delete().eq('id',id))},
  async like(id,on){need();ok(on?await sb.from('comment_likes').insert({comment_id:id}):await sb.from('comment_likes').delete().match({user_id:uid,comment_id:id}))},
  /* profiles */
  async profile(k){const q=sb.from('profiles').select('*');return ok(await(UUID.test(k)?q.eq('id',k):q.eq('username_lc',k.toLowerCase())).maybeSingle())},
  async usernameFree(n){return!ok(await sb.from('profiles').select('id').eq('username_lc',n.toLowerCase()).maybeSingle())},
  async saveProfile(p){need();ok(await sb.from('profiles').update(p).eq('id',uid))},
  async stats(id){
   const[r,h,c]=await Promise.all([sb.from('ratings').select('album_id,track_id,score').eq('user_id',id),head('favorites','user_id',id),head('comments','user_id',id)]);
   const rows=ok(r),dist=[0,0,0,0,0];let tr=0,sum=0;
   rows.forEach(v=>{dist[v.score-1]++;sum+=v.score;if(v.track_id!=='')tr++});
   return{albums:new Set(rows.map(v=>v.album_id)).size,tracks:tr,hearts:h,comments:c,avg:rows.length?sum/rows.length:0,dist}},
  async rated(id){return ok(await sb.from('ratings').select('score,albums(*)').eq('user_id',id).eq('track_id','')).filter(x=>x.albums).map(x=>({...x.albums,score:x.score})).sort((a,b)=>b.score-a.score)},
  async songRatings(id){return ok(await sb.from('ratings').select('track_id,album_id,score').eq('user_id',id).neq('track_id','').order('score',{ascending:false}).limit(150))},
  async hearts(id){return ok(await sb.from('favorites').select('albums(*)').eq('user_id',id)).map(x=>x.albums).filter(Boolean)},
  async reviews(id){return withAlbums(ok(await sb.from('comments').select(CS).eq('user_id',id).order('created_at',{ascending:false}).limit(40)))},
  async social(id){
   const[a,b,c]=await Promise.all([head('follows','followee_id',id),head('follows','follower_id',id),uid?sb.from('follows').select('followee_id').eq('follower_id',uid).eq('followee_id',id):{data:[]}]);
   return{followers:a,following:b,isFollowing:!!(c.data||[]).length}},
  async follow(id,on){need();ok(on?await sb.from('follows').insert({followee_id:id}):await sb.from('follows').delete().match({follower_id:uid,followee_id:id}))},
  /* home */
  async top(){const d=ok(await sb.from('ratings').select('album_id,score,albums(*)').eq('track_id','').limit(1000));const m={};
   d.forEach(v=>{if(!v.albums)return;const x=m[v.album_id]=m[v.album_id]||{a:v.albums,s:0,n:0};x.s+=v.score;x.n++});
   return Object.values(m).map(x=>({...x.a,avg:x.s/x.n,n:x.n})).sort((a,b)=>b.avg-a.avg||b.n-a.n).slice(0,12)},
  async latest(){return withAlbums(ok(await sb.from('comments').select(CS).order('created_at',{ascending:false}).limit(6)))},
  async feed(){need();
   const f=ok(await sb.from('follows').select('followee_id').eq('follower_id',uid)).map(x=>x.followee_id);
   if(!f.length)return null;
   const[c,r]=await Promise.all([sb.from('comments').select(CS).in('user_id',f).order('created_at',{ascending:false}).limit(20),
    sb.from('ratings').select('score,created_at,albums(*),profiles(username)').in('user_id',f).eq('track_id','').order('created_at',{ascending:false}).limit(20)]);
   const rv=(await withAlbums(ok(c))).map(x=>({type:'review',t:x.t,name:x.name,album:x.album,body:x.body}));
   const rt=ok(r).filter(x=>x.albums).map(x=>({type:'rating',t:x.created_at,name:x.profiles?.username||'user',album:x.albums,score:x.score}));
   return[...rv,...rt].sort((a,b)=>new Date(b.t)-new Date(a.t)).slice(0,30)},
  /* lists */
  async lists(id){return ok(await sb.from('lists').select('id,title,description,list_items(added_at,albums(art))').eq('user_id',id).order('created_at',{ascending:false}))},
  async myLists(){need();return ok(await sb.from('lists').select('id,title,list_items(album_id)').eq('user_id',uid).order('created_at',{ascending:false}))},
  async list(id){return ok(await sb.from('lists').select('id,title,description,user_id,profiles(username),list_items(added_at,albums(*))').eq('id',id).maybeSingle())},
  async createList(title,description=''){need();return ok(await sb.from('lists').insert({title,description}).select('id').single()).id},
  async addToList(lid,a){need();await ensure(a);ok(await sb.from('list_items').insert({list_id:lid,album_id:a.id}))},
  async removeFromList(lid,aid){need();ok(await sb.from('list_items').delete().match({list_id:lid,album_id:aid}))},
  async deleteList(id){need();ok(await sb.from('lists').delete().eq('id',id))}
 }})();