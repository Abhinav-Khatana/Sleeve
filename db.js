const SB_URL='https://kpvfwjbmeffgemxxzywq.supabase.co',SB_KEY='sb_publishable_QP4TeXzpgSx2VHhDhIKigw_-jolGubo';
const sb=supabase.createClient(SB_URL,SB_KEY);
const DB=(()=>{
 let uid=null;
 const need=()=>{if(!uid)throw new Error('Sign in first')};
 const ok=r=>{if(r.error)throw r.error;return r.data};
 const ensure=async a=>ok(await sb.from('albums').upsert({id:a.id,name:a.name,artist:a.artist,art:a.art},{onConflict:'id',ignoreDuplicates:true}));
 const CS='id,body,created_at,user_id,album_id,profiles(username)';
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
   return{ratings:mine,avg,fav:!!(f.data||[]).length,comments:(c.data||[]).map(cm)}},
  async rate(a,k,n,was){need();await ensure(a);
   if(was===n){ok(await sb.from('ratings').delete().match({user_id:uid,album_id:a.id,track_id:k}));return 0}
   ok(await sb.from('ratings').upsert({user_id:uid,album_id:a.id,track_id:k,score:n},{onConflict:'user_id,album_id,track_id'}));return n},
  async fav(a,on){need();await ensure(a);
   ok(on?await sb.from('favorites').insert({album_id:a.id}):await sb.from('favorites').delete().match({user_id:uid,album_id:a.id}))},
  async addComment(a,body){need();await ensure(a);return cm(ok(await sb.from('comments').insert({album_id:a.id,body}).select(CS).single()))},
  async editComment(id,body){need();ok(await sb.from('comments').update({body}).eq('id',id))},
  async delComment(id){ok(await sb.from('comments').delete().eq('id',id))},
  /* profiles */
  async profile(id){return ok(await sb.from('profiles').select('*').eq('id',id).maybeSingle())},
  async saveProfile(p){need();ok(await sb.from('profiles').update(p).eq('id',uid))},
  async stats(id){
   const[r,h,c]=await Promise.all([sb.from('ratings').select('album_id,track_id,score').eq('user_id',id),head('favorites','user_id',id),head('comments','user_id',id)]);
   const rows=ok(r),dist=[0,0,0,0,0];let tr=0,sum=0;
   rows.forEach(v=>{dist[v.score-1]++;sum+=v.score;if(v.track_id!=='')tr++});
   return{albums:new Set(rows.map(v=>v.album_id)).size,tracks:tr,hearts:h,comments:c,avg:rows.length?sum/rows.length:0,dist}},
  async rated(id){return ok(await sb.from('ratings').select('score,albums(*)').eq('user_id',id).eq('track_id','')).filter(x=>x.albums).map(x=>({...x.albums,score:x.score})).sort((a,b)=>b.score-a.score)},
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
  async latest(){return withAlbums(ok(await sb.from('comments').select(CS).order('created_at',{ascending:false}).limit(6)))}
 }})();