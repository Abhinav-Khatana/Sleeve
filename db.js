const SB_URL='https://kpvfwjbmeffgemxxzywq.supabase.co',SB_KEY='sb_publishable_QP4TeXzpgSx2VHhDhIKigw_-jolGubo';
const sb=supabase.createClient(SB_URL,SB_KEY);
const DB=(()=>{
 let uid=null;
 const need=()=>{if(!uid)throw new Error('Sign in first')};
 const ok=r=>{if(r.error)throw r.error;return r.data};
 const ensure=async a=>ok(await sb.from('albums').upsert({id:a.id,name:a.name,artist:a.artist,art:a.art},{onConflict:'id',ignoreDuplicates:true}));
 const cm=x=>({id:x.id,body:x.body,t:x.created_at,name:x.profiles?.username||'user',own:x.user_id===uid});
 const CS='id,body,created_at,user_id,profiles(username)';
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
  async delComment(id){ok(await sb.from('comments').delete().eq('id',id))},
  async rated(){need();const d=ok(await sb.from('ratings').select('album_id,albums(*)').eq('user_id',uid));const m={};d.forEach(x=>{if(x.albums)m[x.album_id]=x.albums});return Object.values(m)},
  async hearts(){need();return ok(await sb.from('favorites').select('albums(*)').eq('user_id',uid)).map(x=>x.albums).filter(Boolean)}
 }})();
