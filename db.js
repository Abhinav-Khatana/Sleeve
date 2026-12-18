const SB_URL='https://kpvfwjbmeffgemxxzywq.supabase.co',SB_KEY='sb_publishable_QP4TeXzpgSx2VHhDhIKigw_-jolGubo';
const sb=supabase.createClient(SB_URL,SB_KEY);
const DB=(()=>{
 let uid=null,blk=new Set();
 const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const need=()=>{if(!uid)throw new Error('Sign in first')};
 const ok=r=>{if(r.error)throw r.error;return r.data};
 const albumRow=a=>({id:a.id,name:a.name,artist:a.artist,art:a.art});
 const ensure=async a=>ok(await sb.from('albums').upsert(albumRow(a),{onConflict:'id',ignoreDuplicates:true}));
 const PF='profiles!user_id(username,avatar_url)';
 const CS='id,body,created_at,user_id,album_id,'+PF;
 const cm=x=>({id:x.id,body:x.body,t:x.created_at,uid:x.user_id,name:x.profiles?.username||'user',av:x.profiles?.avatar_url,own:x.user_id===uid,album_id:x.album_id});
 const rm=x=>({id:x.id,cid:x.comment_id,body:x.body,t:x.created_at,uid:x.user_id,name:x.profiles?.username||'user',av:x.profiles?.avatar_url,own:x.user_id===uid});
 const cnt=async q=>(await q).count||0;
 const head=(t,col,id)=>cnt(sb.from(t).select('*',{count:'exact',head:true}).eq(col,id));
 const withAlbums=async c=>{if(!c.length)return[];const al=ok(await sb.from('albums').select('*').in('id',[...new Set(c.map(x=>x.album_id))]));const m=Object.fromEntries(al.map(a=>[a.id,a]));return c.map(x=>({...cm(x),album:m[x.album_id]})).filter(x=>x.album)};
 return{
  async setUser(id){uid=id;blk=new Set();if(id)try{blk=new Set(ok(await sb.from('blocks').select('blocked_id').eq('blocker_id',id)).map(x=>x.blocked_id))}catch{}},
  isBlocked:id=>blk.has(id),
  async album(id){
   const[r,c,f]=await Promise.all([
    sb.from('ratings').select('track_id,score,user_id').eq('album_id',id),
    sb.from('comments').select(CS).eq('album_id',id).order('created_at',{ascending:false}),
    uid?sb.from('favorites').select('album_id').eq('album_id',id).eq('user_id',uid):{data:[]}]);
   const mine={},avg={};
   (r.data||[]).forEach(v=>{if(v.user_id===uid)mine[v.track_id]=v.score;const s=avg[v.track_id]=avg[v.track_id]||[0,0];s[0]+=v.score;s[1]++});
   const cs=(c.data||[]).filter(x=>!blk.has(x.user_id));let lk=[],rp=[];
   if(cs.length){const ids=cs.map(x=>x.id);
    [lk,rp]=await Promise.all([sb.from('comment_likes').select('comment_id,user_id').in('comment_id',ids),sb.from('replies').select('id,comment_id,body,created_at,user_id,'+PF).in('comment_id',ids).order('created_at')]).then(a=>[a[0].data||[],(a[1].data||[]).filter(x=>!blk.has(x.user_id))])}
   return{ratings:mine,avg,fav:!!(f.data||[]).length,comments:cs.map(x=>({...cm(x),likes:lk.filter(l=>l.comment_id===x.id).length,liked:lk.some(l=>l.comment_id===x.id&&l.user_id===uid),replies:rp.filter(y=>y.comment_id===x.id).map(rm)}))}},
  async rate(a,k,n,was){need();await ensure(a);
   if(was===n){ok(await sb.from('ratings').delete().match({user_id:uid,album_id:a.id,track_id:k}));return 0}
   ok(await sb.from('ratings').upsert({user_id:uid,album_id:a.id,track_id:k,score:n},{onConflict:'user_id,album_id,track_id'}));return n},
  async myRatings(ids){if(!uid||!ids.length)return[];return ok(await sb.from('ratings').select('album_id,score').eq('user_id',uid).eq('track_id','').in('album_id',ids))},
  async fav(a,on){need();await ensure(a);
   ok(on?await sb.from('favorites').insert({album_id:a.id}):await sb.from('favorites').delete().match({user_id:uid,album_id:a.id}))},
  async bulkSave(list){need();ok(await sb.from('albums').upsert(list.map(albumRow),{onConflict:'id',ignoreDuplicates:true}));ok(await sb.from('favorites').upsert(list.map(a=>({user_id:uid,album_id:a.id})),{onConflict:'user_id,album_id',ignoreDuplicates:true}))},
  async addComment(a,body){need();await ensure(a);return{...cm(ok(await sb.from('comments').insert({album_id:a.id,body}).select(CS).single())),likes:0,liked:false,replies:[]}},
  async editComment(id,body){need();ok(await sb.from('comments').update({body}).eq('id',id))},
  async delComment(id){ok(await sb.from('comments').delete().eq('id',id))},
  async like(id,on){need();ok(on?await sb.from('comment_likes').insert({comment_id:id}):await sb.from('comment_likes').delete().match({user_id:uid,comment_id:id}))},
  async reply(cid,body){need();return rm(ok(await sb.from('replies').insert({comment_id:cid,body}).select('id,comment_id,body,created_at,user_id,'+PF).single()))},
  async delReply(id){ok(await sb.from('replies').delete().eq('id',id))},
  async report(t,id,r){need();ok(await sb.from('reports').insert({target_type:t,target_id:String(id),reason:(r||'').slice(0,300)}))},
  async block(id,on){need();ok(on?await sb.from('blocks').insert({blocked_id:id}):await sb.from('blocks').delete().match({blocker_id:uid,blocked_id:id}));on?blk.add(id):blk.delete(id)},
  /* profiles */
  async profile(k){const q=sb.from('profiles').select('*');return ok(await(UUID.test(k)?q.eq('id',k):q.eq('username_lc',k.toLowerCase())).maybeSingle())},
  async usernameFree(n){return!ok(await sb.from('profiles').select('id').eq('username_lc',n.toLowerCase()).maybeSingle())},
  async saveProfile(p){need();ok(await sb.from('profiles').update(p).eq('id',uid))},
  async upload(path,blob){need();const{error}=await sb.storage.from('media').upload(`${uid}/${path}`,blob,{upsert:true,contentType:'image/jpeg'});if(error)throw error;return sb.storage.from('media').getPublicUrl(`${uid}/${path}`).data.publicUrl+'?v='+Date.now()},
  async pin(cid){need();ok(await sb.from('profiles').update({pinned_comment:cid}).eq('id',uid))},
  async pinned(p){if(!p.pinned_comment)return null;const c=ok(await sb.from('comments').select(CS).eq('id',p.pinned_comment).maybeSingle());return c?(await withAlbums([c]))[0]||null:null},
  async stats(id){
   const[r,h,c]=await Promise.all([sb.from('ratings').select('album_id,track_id,score').eq('user_id',id),head('favorites','user_id',id),head('comments','user_id',id)]);
   const rows=ok(r),dist=[0,0,0,0,0];let tr=0,sum=0;
   rows.forEach(v=>{dist[Math.ceil(v.score)-1]++;sum+=v.score;if(v.track_id!=='')tr++});
   return{albums:new Set(rows.map(v=>v.album_id)).size,tracks:tr,hearts:h,comments:c,avg:rows.length?sum/rows.length:0,dist}},
  async rated(id){return ok(await sb.from('ratings').select('score,albums(*)').eq('user_id',id).eq('track_id','')).filter(x=>x.albums).map(x=>({...x.albums,score:x.score})).sort((a,b)=>b.score-a.score)},
  async songRatings(id){return ok(await sb.from('ratings').select('track_id,album_id,score').eq('user_id',id).neq('track_id','').order('score',{ascending:false}).limit(150))},
  async hearts(id){return ok(await sb.from('favorites').select('albums(*)').eq('user_id',id)).map(x=>x.albums).filter(Boolean)},
  async reviews(id){return withAlbums(ok(await sb.from('comments').select(CS).eq('user_id',id).order('created_at',{ascending:false}).limit(40)))},
  async activity(id){
   const[r,c,l]=await Promise.all([sb.from('ratings').select('score,created_at,albums(*)').eq('user_id',id).eq('track_id','').order('created_at',{ascending:false}).limit(25),
    sb.from('comments').select(CS).eq('user_id',id).order('created_at',{ascending:false}).limit(25),
    sb.from('lists').select('id,title,created_at').eq('user_id',id).order('created_at',{ascending:false}).limit(10)]);
   const rv=await withAlbums(ok(c));
   return[...ok(r).filter(x=>x.albums).map(x=>({type:'rating',t:x.created_at,album:x.albums,score:x.score})),...rv.map(x=>({type:'review',t:x.t,album:x.album,body:x.body})),...ok(l).map(x=>({type:'list',t:x.created_at,id:x.id,title:x.title}))].sort((a,b)=>new Date(b.t)-new Date(a.t)).slice(0,30)},
  async social(id){
   const[a,b,c]=await Promise.all([head('follows','followee_id',id),head('follows','follower_id',id),uid?sb.from('follows').select('followee_id').eq('follower_id',uid).eq('followee_id',id):{data:[]}]);
   return{followers:a,following:b,isFollowing:!!(c.data||[]).length}},
  async follow(id,on){need();ok(on?await sb.from('follows').insert({followee_id:id}):await sb.from('follows').delete().match({follower_id:uid,followee_id:id}))},
  async followers(id){return ok(await sb.from('follows').select('profiles!follower_id(id,username,avatar_url)').eq('followee_id',id).limit(200)).map(x=>x.profiles).filter(Boolean)},
  async following(id){return ok(await sb.from('follows').select('profiles!followee_id(id,username,avatar_url)').eq('follower_id',id).limit(200)).map(x=>x.profiles).filter(Boolean)},
  /* people */
  async findPeople(q){return ok(await sb.from('profiles').select('id,username,avatar_url').ilike('username','%'+q.replace(/[%_]/g,'')+'%').limit(10))},
  async taste(id){const r=ok(await sb.rpc('taste_with',{other:id}));return r[0]||{common:0,match:null}},
  async suggest(){need();
   const fl=new Set(ok(await sb.from('follows').select('followee_id').eq('follower_id',uid)).map(x=>x.followee_id));
   let m=[];try{m=ok(await sb.rpc('taste_matches'))}catch{}
   const out=m.filter(x=>!fl.has(x.user_id)&&!blk.has(x.user_id)).map(x=>({id:x.user_id,username:x.username,match:x.match,common:x.common}));
   if(out.length<8){const ps=ok(await sb.from('profiles').select('id,username,avatar_url').neq('id',uid).order('created_at',{ascending:false}).limit(25));
    ps.forEach(p=>{if(out.length<8&&!fl.has(p.id)&&!blk.has(p.id)&&!out.some(o=>o.id===p.id))out.push({id:p.id,username:p.username,avatar_url:p.avatar_url})})}
   return out},
  /* notifications */
  async unread(){if(!uid)return 0;return cnt(sb.from('notifications').select('*',{count:'exact',head:true}).eq('user_id',uid).eq('read',false))},
  async markRead(){need();ok(await sb.from('notifications').update({read:true}).eq('user_id',uid).eq('read',false))},
  async notifs(){need();
   const n=ok(await sb.from('notifications').select('id,type,album_id,comment_id,created_at,read,actor:profiles!actor_id(username,avatar_url)').eq('user_id',uid).order('created_at',{ascending:false}).limit(40)).filter(x=>x.actor);
   const ids=[...new Set(n.map(x=>x.album_id).filter(Boolean))],al=ids.length?ok(await sb.from('albums').select('id,name,art').in('id',ids)):[],m=Object.fromEntries(al.map(a=>[a.id,a]));
   return n.map(x=>({...x,album:m[x.album_id]}))},
  /* home */
  async top(){const d=ok(await sb.from('ratings').select('album_id,score,albums(*)').eq('track_id','').limit(1000));const m={};
   d.forEach(v=>{if(!v.albums)return;const x=m[v.album_id]=m[v.album_id]||{a:v.albums,s:0,n:0};x.s+=v.score;x.n++});
   return Object.values(m).map(x=>({...x.a,avg:x.s/x.n,n:x.n})).sort((a,b)=>b.avg-a.avg||b.n-a.n).slice(0,12)},
  async latest(){return(await withAlbums(ok(await sb.from('comments').select(CS).order('created_at',{ascending:false}).limit(8)))).filter(x=>!blk.has(x.uid)).slice(0,6)},
  async feed(){need();
   const f=ok(await sb.from('follows').select('followee_id').eq('follower_id',uid)).map(x=>x.followee_id);
   if(!f.length)return null;
   const[c,r]=await Promise.all([sb.from('comments').select(CS).in('user_id',f).order('created_at',{ascending:false}).limit(20),
    sb.from('ratings').select('score,created_at,albums(*),'+PF).in('user_id',f).eq('track_id','').order('created_at',{ascending:false}).limit(20)]);
   const rv=(await withAlbums(ok(c))).map(x=>({type:'review',t:x.t,name:x.name,album:x.album,body:x.body}));
   const rt=ok(r).filter(x=>x.albums).map(x=>({type:'rating',t:x.created_at,name:x.profiles?.username||'user',album:x.albums,score:x.score}));
   return[...rv,...rt].sort((a,b)=>new Date(b.t)-new Date(a.t)).slice(0,30)},
  /* lists */
  async lists(id){return ok(await sb.from('lists').select('id,title,description,list_items(added_at,albums(art))').eq('user_id',id).order('created_at',{ascending:false}))},
  async myLists(){need();return ok(await sb.from('lists').select('id,title,list_items(album_id)').eq('user_id',uid).order('created_at',{ascending:false}))},
  async list(id){return ok(await sb.from('lists').select('id,title,description,user_id,profiles!user_id(username),list_items(added_at,albums(*))').eq('id',id).maybeSingle())},
  async createList(title,description=''){need();return ok(await sb.from('lists').insert({title,description}).select('id').single()).id},
  async addToList(lid,a){need();await ensure(a);ok(await sb.from('list_items').insert({list_id:lid,album_id:a.id}))},
  async removeFromList(lid,aid){need();ok(await sb.from('list_items').delete().match({list_id:lid,album_id:aid}))},
  async deleteList(id){need();ok(await sb.from('lists').delete().eq('id',id))}
 }})();