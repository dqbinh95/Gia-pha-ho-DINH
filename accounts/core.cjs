'use strict'
const {randomBytes,randomUUID,createHash,timingSafeEqual}=require('node:crypto')
const {Buffer}=require('node:buffer')
const validate=require('../print/data.js')
const fonts=Object.fromEntries(['EB Garamond','Playfair Display','Cormorant Garamond','Arial','Georgia','Segoe UI'].map(f=>[f,true]))
const token=()=>randomBytes(32).toString('base64url')
const hash=s=>createHash('sha256').update(s).digest('base64url')
const hour=3600000,mb=1048576
function check(ok,msg='Thông tin chưa hợp lệ.',status=400){
 if(!ok)throw Object.assign(new Error(msg),{status})
}
function field(s,n=80){
 check(typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\x00-\x1f<>]/.test(s),'Kiểm tra lại thông tin đã nhập.')
 return s.trim()
}
function email(s){
 s=field(s,254).toLowerCase()
 check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s),'Địa chỉ email chưa hợp lệ.')
 return s
}
function handler({origin,home='/',googleId,googleSecret,get,all,run,transaction,assets,editor,setupHash,finishSetup=()=>{},derive,limitMB=16}){
 const secure=origin.startsWith('https://')
 check(new URL(origin).origin===origin&&(secure||/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)),'Cần HTTPS hoặc địa chỉ cục bộ.')
 const google=!!(googleId&&googleSecret)
function stateText(state){
 try{validate(state,fonts)}catch{check(false,'Kiểm tra lại thành viên, liên kết, tọa độ và kiểu chữ.')}
 const s=JSON.stringify(state)
 check(Buffer.byteLength(s)<=limitMB*mb,'Mỗi phiên bản tối đa '+limitMB+' MB.',413)
 return s
}
let hashes=0
async function passwordHash(password,salt=token()){
 check(typeof password==='string'&&password.length>=12&&password.length<=256,'Mật khẩu cần từ 12 đến 256 ký tự.')
 check(hashes<4,'Máy chủ bận, hãy thử lại sau.',429)
 hashes++
 try{
  const key=await derive(password,salt)
  return salt+':'+key.toString('base64url')
 }finally{hashes--}
}
 const adminReady=()=>!!get('SELECT id FROM users WHERE admin=1')
 const settings=()=>get('SELECT policy,quota FROM settings')
 const log=(uid,action,target='')=>run('INSERT INTO audit(stamp,uid,action,target) VALUES(?,?,?,?)',Date.now(),uid,action,target)
 const used='(SELECT coalesce(sum(length(CAST(state AS BLOB))),0) FROM trees WHERE owner=u.id)+(SELECT coalesce(sum(length(CAST(r.state AS BLOB))),0) FROM revisions r JOIN trees t ON r.tid=t.id WHERE t.owner=u.id)'
 const stats='SELECT u.id,u.email,u.name,u.admin,u.status,u.created,coalesce(u.quota,(SELECT quota FROM settings)) quota,('+used+') bytes,(SELECT count(*) FROM trees WHERE owner=u.id) total FROM users u'
 function quota(id){
  const u=get(stats+' WHERE u.id=?',id)
  check(u.bytes<=u.quota*mb,'Đã vượt dung lượng của chủ cây. Liên hệ quản trị viên.',413)
 }
 function access(uid,id,roles=['owner','editor','viewer']){
  const t=get("SELECT t.*,CASE WHEN t.owner=? THEN 'owner' ELSE m.role END role FROM trees t LEFT JOIN memberships m ON m.tid=t.id AND m.uid=? WHERE t.id=?",uid,uid,id)
  check(t&&roles.includes(t.role),'Không có quyền truy cập cây này.',403)
  return t
 }
 function readable(t){
  const state=JSON.parse(t.state)
  if(t.role==='viewer')for(const f of state[0])for(const p of f.members){delete p.photo;delete p.bio;p.note=''}
  return {...t,state}
 }
 function save(t,state,uid,version){
  const raw=stateText(state)
  return transaction(()=>{
   const now=Date.now()
   const change=run('UPDATE trees SET state=?,version=version+1,updated=? WHERE id=? AND version=?',raw,now,t.id,version)
   check(change.changes,'Cây đã được sửa ở phiên khác. Giữ bản nháp và mở lại cây để so sánh.',409)
   run('INSERT INTO revisions VALUES(?,?,?,?,?)',t.id,t.version,uid,now,t.state)
   run('DELETE FROM revisions WHERE tid=? AND version<=?',t.id,t.version-15)
   quota(t.owner);log(uid,'Lưu phiên bản '+(t.version+1),t.id)
   return {version:t.version+1,updated:now}
  })
 }
 function addUser(name,mail,password,googleSub,admin,activate){
  const {policy}=settings()
  check(admin||activate||policy!=='closed','Đăng ký đang tạm đóng.',403)
  check(!get('SELECT id FROM users WHERE email=?',mail),'Email đã được đăng ký. Hãy đăng nhập bằng phương thức ban đầu.',409)
  const id=randomUUID(),status=admin||activate||policy==='auto'?'active':'pending'
  run('INSERT INTO users(id,name,email,password,google,status,admin,created) VALUES(?,?,?,?,?,?,?,?)',id,name,mail,password,googleSub,status,+admin,Date.now())
  log(id,admin?'Khởi tạo quản trị viên':'Đăng ký',status)
  return {id,status}
 }
 const buckets=new Map()
 function limit(k,max){
  const now=Date.now()
  if(buckets.size>5000)for(const [k,v] of buckets)if(v.until<now)buckets.delete(k)
  let b=buckets.get(k)
  if(!b||now>b.until)buckets.set(k,b={n:0,until:now+10*60000})
  check(++b.n<=max,'Quá nhiều lần thử. Vui lòng chờ 10 phút.',429)
 }
 const name=secure?'__Host-giapha':'giapha'
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Frame-Options','DENY')
  const nonce=token()
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self' 'nonce-"+nonce+"'; img-src 'self' data: blob:; connect-src 'self' blob:; font-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
  function send(data,type='application/json',status=200){
   res.writeHead(status,{'Content-Type':type+'; charset=utf-8'})
   res.end(type==='application/json'?JSON.stringify(data):data)
  }
  const redirect=location=>{res.writeHead(303,{Location:location});res.end()}
  const cookie=(n,v,ttl)=>res.appendHeader('Set-Cookie',n+'='+v+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+ttl+(secure?'; Secure':''))
  const cookies=Object.fromEntries((req.headers.cookie||'').split(/;\s*/).map(x=>x.split('=')))
  const sid=hash(cookies[name]||'')
  function signIn(u){
   check(u.status!=='locked','Tài khoản bị khóa.',403)
   const secret=token()
   run('DELETE FROM sessions WHERE token=? OR expires<=?',sid,Date.now())
   run('INSERT INTO sessions VALUES(?,?,?)',hash(secret),u.id,Date.now()+12*hour)
   cookie(name,secret,12*3600)
   log(u.id,'Đăng nhập')
  }
  try{
   check(req.headers.host===new URL(origin).host,'Sai máy chủ.',403)
   const url=new URL(req.url,origin),route=url.pathname,method=req.method,post=method==='POST'
   if(route==='/favicon.ico'){res.writeHead(204);return res.end()}
   check(method==='GET'||post,'Phương thức không hỗ trợ.',405)
   if(!post&&assets.has(route))return send(assets.get(route),route.endsWith('.css')?'text/css':route.endsWith('.js')?'text/javascript':'text/html')
   if(google&&!post&&route==='/google'){
    const state=token(),verifier=token()
    run('DELETE FROM oauth WHERE expires<=?',Date.now())
    run('INSERT INTO oauth VALUES(?,?,?)',hash(state),verifier,Date.now()+600000)
    cookie(name+'oauth',state,600)
    return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:googleId,redirect_uri:origin+'/google/callback',response_type:'code',scope:'openid email profile',state,code_challenge:hash(verifier),code_challenge_method:'S256',prompt:'select_account'}))
   }
   if(google&&!post&&route==='/google/callback'){
    try{
     const state=url.searchParams.get('state'),code=url.searchParams.get('code')
     check(state&&code&&cookies[name+'oauth']===state)
     const entry=get('DELETE FROM oauth WHERE state=? AND expires>? RETURNING verifier',hash(state),Date.now())
     check(entry);cookie(name+'oauth','',0)
     const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',signal:AbortSignal.timeout(10000),body:new URLSearchParams({client_id:googleId,client_secret:googleSecret,code,code_verifier:entry.verifier,grant_type:'authorization_code',redirect_uri:origin+'/google/callback'})})
     check(r.ok);const {access_token}=await r.json()
     const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+access_token},signal:AbortSignal.timeout(10000)})
     check(profile.ok);const p=await profile.json()
     check(p.email_verified===true&&p.sub&&adminReady())
     const u=get('SELECT id,status FROM users WHERE google=?',p.sub)||addUser(field(p.name||p.email),email(p.email),null,p.sub,false,false)
     signIn(u);return redirect(home)
    }catch{return redirect(home+'?google=failed')}
   }
   let b={}
   if(post){
    check(req.headers.origin===origin&&req.headers['x-gia-pha']==='1'&&req.headers['content-type']==='application/json','Yêu cầu không hợp lệ.',403)
    const max=route.startsWith('/api/trees')?(limitMB+1)*mb:8192
    let length=0;const parts=[]
    for await(const part of req){length+=part.length;check(length<=max,'Dữ liệu quá lớn.',413);parts.push(part)}
    try{b=JSON.parse(Buffer.concat(parts).toString())}catch{check(false)}
    check(b&&typeof b==='object'&&!Array.isArray(b))
   }
   const user=get(stats+' JOIN sessions s ON u.id=s.uid WHERE s.token=? AND s.expires>? AND u.status!=?',sid,Date.now(),'locked')
   const uid=user?.id
   if(!post&&route==='/api/me')return send({user:user||null,google,ready:adminReady(),policy:settings().policy})
   if(post&&route==='/api/logout'){
    run('DELETE FROM sessions WHERE token=?',sid);cookie(name,'',0);return send({})
   }
   if(post&&['/api/register','/api/login','/api/setup'].includes(route)){
    limit(req.socket.remoteAddress,100)
    const mail=email(b.email);limit(mail,12)
    if(route==='/api/login'){
     const u=get('SELECT id,password,status FROM users WHERE email=?',mail)
     const guess=await passwordHash(b.password,u?.password?.split(':')[0])
     check(u?.password&&timingSafeEqual(Buffer.from(u.password),Buffer.from(guess)),'Email hoặc mật khẩu chưa đúng.',401)
     signIn(get('SELECT id,status FROM users WHERE id=?',u.id))
    }else{
     const admin=route==='/api/setup'
     if(admin)check(!adminReady()&&setupHash&&typeof b.key==='string'&&hash(b.key)===setupHash,'Liên kết khởi tạo không còn hiệu lực.',403)
     else check(adminReady(),'Chưa có quản trị viên.',403)
     const password=await passwordHash(b.password)
     const u=transaction(()=>{
      if(admin)check(!adminReady()&&setupHash&&typeof b.key==='string'&&hash(b.key)===setupHash,'Liên kết khởi tạo không còn hiệu lực.',403)
      else check(adminReady(),'Chưa có quản trị viên.',403)
      let activation=false
      if(b.key&&!admin){
       const link=get("DELETE FROM links WHERE token=? AND role='activate' AND email=? AND expires>? RETURNING id",hash(field(b.key)),mail,Date.now())
       check(link,'Kiểm tra địa chỉ email hoặc liên kết kích hoạt.',403)
       activation=true
      }
      return addUser(field(b.name),mail,password,null,admin,activation)
     })
     if(admin)finishSetup()
     signIn(u)
    }
    return send({})
   }
   if((!uid||user.status!=='active')&&route.startsWith('/tree/'))return redirect(home)
   check(uid,'Vui lòng đăng nhập lại.',401)
   check(user.status==='active','Tài khoản đang chờ duyệt.',403)
   if(post||req.headers['x-account'])check(req.headers['x-account']===uid,'Tài khoản đã thay đổi. Hãy tải lại trang.',409)
   const link=(mail,tid,role)=>{
    const secret=token()
    run('DELETE FROM links WHERE expires<=? OR (tid IS ? AND email=?)',Date.now(),tid,mail)
    run('INSERT INTO links VALUES(?,?,?,?,?,?)',hash(secret),randomUUID(),mail,tid,role,Date.now()+48*hour)
    log(uid,tid?'Mời '+role:'Tạo liên kết kích hoạt',tid||mail)
    return {url:origin+home+'#'+(tid?'invite':'activate')+'='+secret}
   }
   if(route==='/api/admin'){
    check(user.admin,'Cần quyền quản trị.',403)
    if(!post)return send({users:all(stats+' ORDER BY u.created DESC'),settings:settings(),logs:all('SELECT a.*,u.email FROM audit a LEFT JOIN users u ON u.id=a.uid ORDER BY a.id DESC LIMIT 100'),links:all('SELECT id,email,expires FROM links WHERE tid IS NULL AND expires>?',Date.now())})
    if(b.action==='settings'){
     check(['closed','manual','auto'].includes(b.policy)&&Number.isInteger(b.quota)&&b.quota>=1&&b.quota<=10000)
     run('UPDATE settings SET policy=?,quota=?',b.policy,b.quota);log(uid,'Cấu hình đăng ký',b.policy+' · '+b.quota+' MB')
    }else if(b.action==='activate'){
     const mail=email(b.email)
     check(!get('SELECT id FROM users WHERE email=?',mail),'Email đã có tài khoản.')
     return send(link(mail,null,'activate'))
    }else if(b.action==='cancel'){
     run('DELETE FROM links WHERE tid IS NULL AND id=?',field(b.id));log(uid,'Hủy kích hoạt',b.id)
    }else{
     const other=get('SELECT * FROM users WHERE id=? AND admin=0',field(b.id))
     check(other,'Không thể thay đổi quản trị viên.',403)
     if(b.action==='quota'){
      check(Number.isInteger(b.quota)&&b.quota>=1&&b.quota<=10000)
      run('UPDATE users SET quota=? WHERE id=?',b.quota,other.id)
      log(uid,'Đặt hạn mức '+b.quota+' MB',other.email)
     }else{
      check(['locked','active'].includes(b.action))
      run('UPDATE users SET status=? WHERE id=?',b.action,other.id)
      if(b.action==='locked')run('DELETE FROM sessions WHERE uid=?',other.id)
      log(uid,b.action==='locked'?'Khóa tài khoản':'Duyệt / mở khóa',other.email)
     }
    }
    return send({})
   }
   if(route==='/api/trees'){
    if(!post){
     const trees=all("SELECT t.id,t.title,t.version,t.updated,CASE WHEN t.owner=? THEN 'owner' ELSE m.role END role, (SELECT count(*) FROM json_each(t.state,'$[0]') f,json_each(f.value,'$.members')) people FROM trees t LEFT JOIN memberships m ON m.tid=t.id AND m.uid=? WHERE t.owner=? OR m.uid IS NOT NULL ORDER BY t.updated DESC",uid,uid,uid)
     const legacyId=user.admin?get('SELECT tid FROM legacy_copies WHERE uid=?',uid)?.tid:null
     return send({trees,legacyId:legacyId||null})
    }
    const id=randomUUID(),title=field(b.title)
    const legacy=b.source==='dinh:tree:local:v1'
    if(legacy)check(user.admin&&b.state,'Chỉ quản trị viên được nhập cây cũ.',403)
    let state=b.state
    if(!state){
     check([0,1,2].includes(b.sex))
     state=[[{id:1,up:null,level:1,members:[{id:1,name:field(b.root),lineage:true,note:'',sex:b.sex}]}],1,{w:248,h:148,font:'Playfair Display',size:20}]
    }
    const raw=stateText(state)
    transaction(()=>{
     if(legacy)check(!get('SELECT tid FROM legacy_copies WHERE uid=?',uid),'Đã tạo bản sao trước đó. Mở lại Cây của tôi để xem.',409)
     run('INSERT INTO trees VALUES(?,?,?,1,?,?)',id,uid,title,raw,Date.now())
     if(legacy)run('INSERT INTO legacy_copies VALUES(?,?)',uid,id)
     quota(uid);log(uid,'Tạo cây',id)
    })
    return send({id})
   }
   if(post&&route==='/api/accept'){
    const inv=get('SELECT * FROM links WHERE token=? AND email=? AND tid IS NOT NULL AND expires>?',hash(field(b.key)),user.email,Date.now())
    check(inv,'Lời mời đã hết hạn, bị thu hồi hoặc dành cho email khác.',403)
    transaction(()=>{
     run('INSERT OR REPLACE INTO memberships VALUES(?,?,?)',inv.tid,uid,inv.role)
     run('DELETE FROM links WHERE id=?',inv.id);log(uid,'Tham gia',inv.tid)
    })
    return send({id:inv.tid})
   }
   const match=/^\/(tree|api\/trees)\/([a-f0-9-]{36})(?:\/(share|history|restore|rename|check))?$/.exec(route)
   check(match,'Không tìm thấy trang.',404)
   const [,base,id,part]=match
   const t=access(uid,id)
   if(part==='check'&&!post)return send({uid,role:t.role,version:t.version})
   if(base==='tree'&&!post)return send(editor(readable(t),user,nonce),'text/html')
   if(!part&&!post)return send(readable(t))
   if(!part&&post){
    check(t.role!=='viewer','Bạn chỉ có quyền xem.',403)
    check(Number.isSafeInteger(b.version))
    return send(save(t,b.state,uid,b.version))
   }
   check(t.role==='owner','Chỉ chủ cây được thao tác.',403)
   if(part==='history'&&!post)return send({versions:all('SELECT r.version,r.stamp,u.name FROM revisions r JOIN users u ON u.id=r.uid WHERE tid=? ORDER BY version DESC',id)})
   if(part==='restore'&&post){
    check(Number.isSafeInteger(b.target)&&Number.isSafeInteger(b.version))
    const old=get('SELECT state FROM revisions WHERE tid=? AND version=?',id,b.target)
    check(old,'Phiên bản đã hết hạn.')
    return send(save(t,JSON.parse(old.state),uid,b.version))
   }
   if(part==='rename'&&post){
    run('UPDATE trees SET title=? WHERE id=?',field(b.title),id);log(uid,'Đổi tên cây',id)
    return send({})
   }
   check(part==='share','Không tìm thấy trang.',404)
   if(!post)return send({members:all('SELECT u.id,u.name,u.email,m.role FROM memberships m JOIN users u ON u.id=m.uid WHERE m.tid=?',id),links:all('SELECT id,role,email,expires FROM links WHERE tid=? AND expires>?',id,Date.now())})
   if(b.action==='invite'){
    const mail=email(b.email)
    check(mail!==user.email&&['viewer','editor'].includes(b.role),'Kiểm tra email người nhận.')
    check(!get('SELECT uid FROM memberships m JOIN users u ON u.id=m.uid WHERE m.tid=? AND u.email=?',id,mail),'Người này đã tham gia. Hãy đổi vai trò trực tiếp.')
    return send(link(mail,id,b.role))
   }
   const key=field(b.id)
   if(b.action==='cancel')run('DELETE FROM links WHERE tid=? AND id=?',id,key)
   else if(b.action==='revoke')run('DELETE FROM memberships WHERE tid=? AND uid=?',id,key)
   else{
    check(['viewer','editor'].includes(b.action))
    run('UPDATE memberships SET role=? WHERE tid=? AND uid=?',b.action,id,key)
   }
   log(uid,'Cập nhật quyền · '+b.action,id);return send({})
  }catch(e){
   if(!e.status)console.error('Lỗi máy chủ',e.code||e.name,e.stack?.split('\n')[1])
   send({error:e.status?e.message:'Máy chủ không thể xử lý yêu cầu.'},'application/json',e.status||500)
  }
 }
}
module.exports={handler,check,hash,token}
