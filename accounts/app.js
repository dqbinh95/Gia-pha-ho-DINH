'use strict'
const $=id=>document.getElementById(id),root=$('root'),box=$('box')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const roles={owner:'Chủ cây',editor:'Người biên tập',viewer:'Người xem'}
const statusNames={pending:'Chờ duyệt',active:'Hoạt động',locked:'Đã khóa'}
const time=n=>new Date(n).toLocaleString('vi-VN')
const mb=n=>(n/1048576).toLocaleString('vi-VN',{maximumFractionDigits:2})
const btn=(key,label,cls='')=>'<button type="button" data-go="'+key+'" class="'+cls+'">'+label+'</button>'
const submit=label=>'<div class="error" role="alert"></div><button class="primary">'+label+'</button>'
const input=(label,name,type='text',extra='')=>'<label>'+label+'<input required name="'+name+'" type="'+type+'" '+extra+'></label>'
const sex='<label>Giới tính<select name="sex"><option value="2">Chưa rõ</option><option value="0">Nam</option><option value="1">Nữ</option></select></label>'
const emailBox=input('Email','email','email','autocomplete="email" maxlength="254"')
const roleSelect='<label>Vai trò<select name="role"><option value="viewer">Người xem</option><option value="editor">Người biên tập</option></select></label>'
const brand='<div class="brand"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="24" cy="24" r="21"/><path d="M24 45V10m0 26L10 23m14 7 12-13M24 22l-9-9m9 24 12-8"/><g fill="currentColor"><circle cx="24" cy="10" r="2"/><circle cx="15" cy="13" r="2"/><circle cx="10" cy="23" r="2"/><circle cx="36" cy="17" r="2"/><circle cx="36" cy="29" r="2"/></g></svg>Gia Phả</div>'
const art='<svg class="art" aria-hidden="true" viewBox="0 0 440 234" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M220 48v19H100v25m120-25h120v25M100 133v22H46v25m54-25h54v25m186-47v22h-54v25m54-25h54v25"/>'+[[220,26],[100,112],[340,112],[46,201],[154,201],[286,201],[394,201]].map(([x,y])=>'<g transform="translate('+x+' '+y+')"><rect x="-39" y="-21" width="78" height="42" rx="9" fill="currentColor" fill-opacity=".09"/><circle r="5" cy="-4"/><path d="M-10 10q10-16 20 0"/></g>').join('')+'</svg>'
let info,me,trees=[],mode='login',timer
const fragment=new URLSearchParams(location.hash.slice(1))
for(const k of ['setup','invite','activate'])if(fragment.has(k))sessionStorage.setItem(k,fragment.get(k))
const query=new URLSearchParams(location.search)
if(location.hash||location.search)history.replaceState({},'','/')
const key=k=>sessionStorage.getItem(k)
function toast(text){clearTimeout(timer);$('message').hidden=false;$('message').textContent=text;timer=setTimeout(()=>$('message').hidden=true,5000)}
function error(e){
 const target=document.querySelector('dialog[open] .error')||(!box.open&&root.querySelector('.login .error'))
 if(target)target.textContent=e.message
 else toast(e.message)
}
function ask(title,body,action,label){
 box.innerHTML='<form data-action="'+action+'"><h2>'+title+'</h2>'+body+submit(label)+btn('close','Hủy','plain')+'</form>'
 if(!box.open)box.showModal()
}
function showLink(url){
 box.innerHTML='<div class="stack"><h2>Liên kết đã sẵn sàng</h2><p>Gửi riêng cho đúng người nhận. Liên kết dùng một lần trong 48 giờ, chưa có email nào được gửi.</p><input aria-label="Liên kết" readonly id="url" value="'+esc(url)+'">'+(location.hostname==='127.0.0.1'?'<small>Địa chỉ chạy thử chỉ mở được trên máy này.</small>':'')+btn('copy','Sao chép liên kết','primary')+btn('close','Đóng')+'</div>'
 if(!box.open)box.showModal()
}
function auth(){
 const setup=!info.ready,activate=!!key('activate'),newUser=mode==='register'||activate||setup
 const invite=key('invite')
 const title=setup?'Khởi tạo quản trị viên':activate?'Kích hoạt tài khoản':newUser?'Tạo tài khoản':'Đăng nhập'
 const disabled=setup&&!key('setup')
 root.innerHTML='<div class="entry"><div class="story">'+brand+art+'<div><div class="over">Gia phả trực tuyến</div><h2>Lưu giữ câu chuyện của mỗi thế hệ.</h2><p>Tạo cây gia phả riêng, cùng người thân bổ sung từng nhánh và chuẩn bị bản in cho gia đình.</p></div></div><section class="login"><div class="over">'+(setup?'Thiết lập lần đầu':'Không gian gia đình')+'</div><h1>'+title+'</h1><p>'+(disabled?'Mở liên kết khởi tạo riêng trên máy chủ để thiết lập tài khoản đầu tiên.':setup?'Tạo tài khoản quản lý đăng ký và dung lượng. Bạn cũng có thể tạo cây riêng của mình.':activate?'Dùng đúng email quản trị viên đã chọn.':invite?'Đăng nhập bằng email nhận lời mời để tham gia cây.':newUser&&info.policy==='manual'?'Quản trị viên sẽ duyệt tài khoản sau khi đăng ký.':'Mở cây gia phả và tiếp tục từ lần lưu gần nhất.')+'</p>'+
 (!activate&&!setup&&info.policy!=='closed'?'<div class="tabs">'+btn('login','Đăng nhập',newUser?'':'on')+btn('register','Đăng ký',newUser?'on':'')+'</div>':'')+
 (disabled?'':'<form data-action="'+(setup?'setup':newUser?'register':'login')+'">'+(newUser?input('Họ và tên','name','text','autocomplete="name" maxlength="80"'):'')+emailBox+input('Mật khẩu','password','password','minlength="12" maxlength="256" autocomplete="'+(newUser?'new':'current')+'-password"')+(newUser?'<small>Ít nhất 12 ký tự. Hãy dùng mật khẩu riêng cho ứng dụng này.</small>':'')+submit(title)+'</form>')+
 (!setup&&!activate?(info.google?'<p></p><a class="btn" href="/google">Tiếp tục với Google</a>':'<p></p><small>Đăng nhập Google sẽ mở khi máy chủ được kết nối với Google.</small>'):'')+
 (activate||invite?btn('forget','Bỏ qua liên kết','plain'):'')+'</section></div>'
}
function shell(body,admin=false){
 root.innerHTML='<div class="layout"><aside class="side">'+brand+'<div class="over">Quản lý</div>'+btn('home','Cây của tôi',admin?'':'on')+(me.admin?btn('admin','Quản trị hệ thống',admin?'on':''):'')+'<div class="profile"><b>'+esc(me.name)+'</b><small>'+esc(me.email)+'</small></div>'+btn('logout','Đăng xuất')+'</aside><section class="content">'+body+'</section></div>'
}
function treeCard(t){
 return '<article class="card">'+art+'<span class="badge">'+roles[t.role]+'</span><h2>'+esc(t.title)+'</h2><small>'+t.people+' thành viên · Phiên bản '+t.version+'<br>'+time(t.updated)+'</small><div class="tools"><a class="btn primary" href="/tree/'+t.id+'">Mở cây →</a>'+(t.role==='owner'?btn('share:'+t.id,'Chia sẻ')+btn('manage:'+t.id,'Quản lý'):'')+'</div></article>'
}
async function home(){
 if(me.status==='pending'){
  shell('<div class="pane stack"><h1>Đang chờ duyệt</h1><p>Tài khoản '+esc(me.email)+' đã đăng ký. Khi được duyệt, bạn có thể tạo cây riêng hoặc nhận lời mời.</p>'+btn('reload','Kiểm tra trạng thái','primary')+'</div>');return
 }
 const data=await api('trees')
 trees=data.trees
 const legacy=me.admin&&location.pathname==='/tai-khoan'
 const original=legacy?'<div class="pane line"><div><b>Gia phả họ Đinh · Trang cũ</b><small>'+(data.legacyId?'Đã có bản riêng trong tài khoản. Hai bản lưu độc lập.':'Bản cũ lưu trên trình duyệt. Bạn có thể sao chép bản đã lưu vào tài khoản.')+'</small></div><div class="tools"><a class="btn" href="/" target="_blank" rel="noopener">Mở cây cũ</a>'+(data.legacyId?'<a class="btn primary" href="/tree/'+data.legacyId+'">Mở bản riêng</a>':btn('legacy','Lấy lại cây cũ','primary'))+'</div></div>':''
 const invitation=key('invite')?'<div class="strip line"><div><b>Bạn có lời mời tham gia gia phả</b><small>Dùng email '+esc(me.email)+' để xác nhận.</small></div><div class="tools">'+btn('accept','Nhận lời mời','primary')+btn('forget','Bỏ qua')+'</div></div>':''
 shell('<div class="line"><div><div class="over">Xin chào, '+esc(me.name)+'</div><h1>Cây của tôi</h1></div><div class="tools">'+btn('import','Nhập bản sao JSON')+btn('new','＋ Tạo cây mới','primary')+'</div></div>'+invitation+
 '<div class="strip line"><div><b>'+me.total+' cây sở hữu · '+trees.filter(t=>t.role!=='owner').length+' cây được mời</b><small>Cây mới mặc định riêng tư. Bạn chọn người được xem và chỉnh sửa.</small></div><small>Dung lượng '+mb(me.bytes)+' / '+me.quota+' MB</small></div>'+
 original+(trees.length?'<div class="grid">'+trees.map(treeCard).join('')+'</div>':legacy?'':'<div class="empty">'+art+'<h2>Bắt đầu từ một người</h2><p>Đặt tên cây, thêm người đầu tiên rồi nối các thế hệ trong gia đình.</p>'+btn('new','Tạo cây đầu tiên','primary')+'</div>'))
}
const legacyKey='dinh:tree:local:v1'
let pendingCopy
async function previewLegacy(){
 if(!me.admin||location.pathname!=='/tai-khoan')return
 pendingCopy=null
 const current=localStorage.getItem(legacyKey)
 let state,origin,hasDraft=false
 if(current!==null){
  try{
   const record=JSON.parse(current)
   state=JSON.parse(record.saved)
   if(!Array.isArray(state?.[0])||!state[0].length||!state[2])throw Error()
   origin='Bản đã lưu trên trình duyệt này'+(record.savedTime?' · '+esc(record.savedTime):'')
   hasDraft=!!record.draft
  }catch{throw Error('Không đọc được bản đã lưu. Dữ liệu gốc vẫn được giữ nguyên. Hãy mở cây cũ để kiểm tra.')}
 }else{
  const res=await fetch('/',{cache:'no-store'})
  const raw=(await res.text()).match(/<script id="seed"[^>]*>([\s\S]*?)<\/script>/)?.[1]
  if(!res.ok||!raw)throw Error('Không tìm thấy cây cũ.')
  const families=JSON.parse(raw)
  for(const f of families)f.members.forEach((p,i)=>{if(p.lineage===undefined)p.lineage=i===0})
  state=[families,families.find(f=>f.up===null).members[0].id,{w:248,h:148,font:'Playfair Display',size:20}]
  origin='Chỉ tìm thấy bản công khai. Nếu đã sửa ở máy hoặc trình duyệt khác, hãy hủy và mở lại trên thiết bị đó.'
 }
 const count=state[0].flatMap(f=>f.members).filter(p=>p.name).length
 const levels=Math.max(...state[0].map(f=>f.level))
 pendingCopy={state,current,count,levels}
 ask('Lấy lại gia phả họ Đinh','<p>'+origin+'</p><b>'+count+' thành viên · '+levels+' đời</b>'+(hasDraft?'<p class="pending">Có bản nháp chưa lưu. Bản sao sẽ bỏ qua thay đổi trong nháp và giữ nguyên nháp trên máy.</p>':'')+'<p>Tạo cây riêng trong tài khoản hiện tại trên Cloudflare, gồm hồ sơ, ảnh, ghi chú và bố cục. Cây cũ giữ nguyên.</p>','legacy',current===null?'Sao chép bản công khai':'Sao chép bản đã lưu')
}
const quotaInput=v=>input('Hạn mức (MB)','quota','number','min="1" max="10000" value="'+v+'"')
function rows(items,fn){return items.map(fn).join('')||'<small>Chưa có.</small>'}
function line(text,actions=''){return '<div class="row line"><div>'+text+'</div><div class="tools">'+actions+'</div></div>'}
async function admin(){
 const {users,links,settings,logs}=await api('admin')
 const userRow=u=>line('<b>'+esc(u.name)+'</b> <span class="badge '+u.status+'">'+(u.admin?'Quản trị viên':statusNames[u.status])+'</span><small>'+esc(u.email)+' · '+u.total+' cây · '+mb(u.bytes)+' / '+u.quota+' MB</small>',u.admin?'':btn('quota:'+u.id,'Hạn mức')+(u.status==='active'?'':btn('active:'+u.id,u.status==='pending'?'Duyệt':'Mở khóa','primary'))+(u.status==='locked'?'':btn('locked:'+u.id,'Khóa','danger')))
 shell('<div class="line"><h1>Quản trị hệ thống</h1>'+btn('activate','＋ Tạo tài khoản','primary')+'</div><div class="grid">'+[['Tài khoản',users.length],['Chờ duyệt',users.filter(u=>u.status==='pending').length],['Cây gia phả',users.reduce((s,u)=>s+u.total,0)]].map(([k,v])=>'<div class="card"><small>'+k+'</small><b class="stat">'+v+'</b></div>').join('')+'</div>'+
 '<section class="pane"><h2>Tài khoản</h2>'+rows(users,userRow)+'</section><section class="pane"><h2>Liên kết kích hoạt</h2>'+rows(links,l=>line(esc(l.email)+'<small>Hết hạn '+time(l.expires)+'</small>',btn('cancel:'+l.id,'Thu hồi')))+'</section>'+
 '<section class="pane"><h2>Cài đặt đăng ký</h2><form class="line" data-action="settings"><label>Đăng ký mới<select name="policy">'+Object.entries({manual:'Cần quản trị viên duyệt',auto:'Tự động duyệt',closed:'Tạm đóng đăng ký'}).map(([k,v])=>'<option value="'+k+'" '+(k===settings.policy?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+quotaInput(settings.quota)+submit('Lưu cài đặt')+'</form><small>Hạn mức mặc định áp dụng cho cây và 15 phiên bản gần nhất của mỗi cây. Có thể đặt riêng cho từng người.</small></section>'+
 '<section class="pane"><h2>Nhật ký gần đây</h2>'+rows(logs,l=>line(esc(l.action)+'<small>'+esc(l.email)+' · '+time(l.stamp)+'</small>',esc(l.target)))+'</section>',true)
}
async function share(id,url){
 const t=trees.find(t=>t.id===id),{members,links}=await api('trees/'+id+'/share')
 shell(btn('home','← Cây của tôi','plain')+'<h1>Chia sẻ & quyền</h1><p>'+esc(t.title)+'</p><section class="pane"><form data-action="invite:'+id+'"><h2>Mời người thân</h2>'+emailBox+roleSelect+'<small>Người xem chỉ thấy sơ đồ, tên, năm sinh và năm mất. Người biên tập có thể đọc và sửa cả thông tin riêng. Người nhận cần tài khoản đã được duyệt.</small>'+submit('Tạo liên kết mời')+'</form></section><section class="pane"><h2>Đã tham gia</h2>'+rows(members,u=>line(esc(u.name)+'<small>'+esc(u.email)+' · '+roles[u.role]+'</small>',btn('member:'+id+':'+u.id+':'+(u.role==='editor'?'viewer':'editor'),u.role==='editor'?'Chuyển sang xem':'Cho phép sửa')+btn('member:'+id+':'+u.id+':revoke','Thu hồi','danger')))+'</section><section class="pane"><h2>Lời mời chưa nhận</h2>'+rows(links,l=>line(esc(l.email)+'<small>'+roles[l.role]+' · Hết hạn '+time(l.expires)+'</small>',btn('member:'+id+':'+l.id+':cancel','Hủy mời')))+'</section>')
 if(url)showLink(url)
}
async function manage(id){
 const t=await api('trees/'+id),{versions}=await api('trees/'+id+'/history')
 shell(btn('home','← Cây của tôi','plain')+'<h1>'+esc(t.title)+'</h1><p>Phiên bản '+t.version+' · '+time(t.updated)+'</p><section class="pane"><form class="line" data-action="rename:'+id+'">'+input('Tên cây','title','text','maxlength="80" value="'+esc(t.title)+'"')+submit('Đổi tên')+'</form></section><section class="pane"><h2>Sao lưu riêng</h2><p>Bản JSON gồm dữ liệu đầy đủ, tọa độ và kiểu trình bày, có thể chứa ảnh và ghi chú riêng. Chỉ lưu ở nơi an toàn.</p>'+btn('backup:'+id,'Tải bản sao JSON')+'</section><section class="pane"><h2>Lịch sử lưu</h2><p>Khôi phục sẽ tạo phiên bản mới và lưu lại bản hiện tại.</p>'+rows(versions,v=>line('Phiên bản '+v.version+'<small>Được thay thế bởi '+esc(v.name)+' · '+time(v.stamp)+'</small>',btn('restore:'+id+':'+v.version+':'+t.version,'Khôi phục')))+'</section>')
}
async function refresh(){
 info=await api('me');me=info.user;accountId=me?.id||''
 if(!me)return auth()
 if(key('activate')){shell('<p>Bạn đang đăng nhập với '+esc(me.email)+'. Đăng xuất để dùng liên kết kích hoạt.</p>'+btn('forget','Bỏ qua liên kết'));return}
 if(me.status==='active'&&!key('invite')){
  const tab=query.get('tab'),id=query.get('id')
  if(tab==='admin'&&me.admin)return admin()
  if(['manage','share'].includes(tab)){
   trees=(await api('trees')).trees
   if(trees.some(t=>t.id===id&&t.role==='owner'))return tab==='manage'?manage(id):share(id)
  }
 }
 return home()
}
const titleBox=input('Tên gia phả','title','text','maxlength="80" placeholder="Gia phả họ Trần"')
async function go(code){
 const [k,id,target,action]=code.split(':')
 if(k==='login'||k==='register'){mode=k;auth()}
 if(k==='close'){pendingCopy=null;box.close()}
 if(k==='legacy')await previewLegacy()
 if(k==='copy'){try{await navigator.clipboard.writeText($('url').value);box.close();toast('Đã sao chép liên kết')}catch{$('url').select()}}
 if(k==='logout'){
  const activation=key('activate'),invite=key('invite')
  await api('logout',{});sessionStorage.clear()
  if(activation)sessionStorage.setItem('activate',activation)
  if(invite)sessionStorage.setItem('invite',invite)
  location.replace('/')
 }
 if(k==='forget'){sessionStorage.removeItem('activate');sessionStorage.removeItem('invite');location.replace('/')}
 if(k==='reload'||k==='home')location.replace('/')
 if(k==='admin')await admin()
 if(k==='share')await share(id)
 if(k==='manage')await manage(id)
 if(k==='accept'){const r=await api('accept',{key:key('invite')});sessionStorage.removeItem('invite');location.assign('/tree/'+r.id)}
 if(k==='new')ask('Tạo cây mới',titleBox+input('Người đầu tiên','root','text','maxlength="80"')+sex+'<small>Cây riêng tư. Chỉ bạn có quyền truy cập ban đầu.</small>','new','Tạo cây riêng')
 if(k==='import')ask('Nhập vào cây riêng mới',titleBox+input('Bản sao JSON','backup','file','accept=".json"')+'<small>Chỉ nhập dữ liệu bạn có quyền quản lý. Bản gốc được giữ nguyên.</small>','import','Kiểm tra bản sao')
 if(k==='activate')ask('Tạo tài khoản',emailBox+'<small>Tạo liên kết cho người nhận tự đặt mật khẩu. Tài khoản sẽ được duyệt sẵn khi kích hoạt.</small>',k,'Tạo liên kết kích hoạt')
 if(k==='quota')ask('Dung lượng riêng',quotaInput(100),code,'Lưu hạn mức')
 if(['active','locked','cancel'].includes(k)){
  if(k==='locked'&&!confirm('Khóa tài khoản và kết thúc các phiên đăng nhập?'))return
  await api('admin',{action:k,id});await admin()
 }
 if(k==='member'){
  if(!confirm('Cập nhật quyền truy cập của người này?'))return
  await api('trees/'+id+'/share',{action,id:target});await share(id)
 }
 if(k==='restore'&&confirm('Khôi phục phiên bản '+target+' thành bản mới?')){
  await api('trees/'+id+'/restore',{version:+action,target:+target});await manage(id)
 }
 if(k==='backup'){
  const t=await api('trees/'+id),a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({schema:'gia-pha/1',title:t.title,state:t.state})],{type:'application/json'}))
  a.download='gia-pha-v'+t.version+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
}
async function submitForm(form){
 const [k,id]=form.dataset.action.split(':'),o=Object.fromEntries(new FormData(form))
 if(k==='legacy'){
  if(!pendingCopy||pendingCopy.current!==localStorage.getItem(legacyKey))throw Error('Cây cũ đã thay đổi. Hãy hủy và kiểm tra lại.')
  const {state,count,levels}=pendingCopy
  const r=await api('trees',{source:legacyKey,title:'Gia phả họ Đinh',state})
  pendingCopy=null
  const saved=await api('trees/'+r.id)
  if(saved.role!=='owner'||JSON.stringify(saved.state)!==JSON.stringify(state))throw Error('Đã tạo bản riêng nhưng chưa xác nhận được dữ liệu. Mở Cây của tôi để kiểm tra.')
  box.innerHTML='<div class="stack"><h2>Đã đối chiếu bản sao</h2><b>'+count+' thành viên · '+levels+' đời</b><p>Dữ liệu và bố cục trên máy chủ khớp bản đã chọn. Cây cũ và bản nháp trên máy vẫn được giữ nguyên.</p><a class="btn primary" href="/tree/'+r.id+'">Mở cây trong tài khoản</a>'+btn('close','Đóng')+'</div>'
  info=await api('me');me=info.user;await home()
  return
 }
 if(['setup','register','login'].includes(k)){
  await api(k,{...o,key:k==='setup'?key('setup'):key('activate')})
  sessionStorage.removeItem('activate');sessionStorage.removeItem('setup')
  await refresh();return
 }
 if(k==='new'||k==='import'){
  const data={title:o.title,root:o.root,sex:+o.sex}
  if(k==='import'){
   if(o.backup.size>16*1048576)throw Error('Tệp quá 16 MB.')
   let raw
   try{raw=JSON.parse(await o.backup.text())}catch{throw Error('Tệp JSON không hợp lệ.')}
   data.state=raw.schema==='gia-pha/1'?raw.state:raw.schema==='dinh-tree/1'?raw.data?.state:null
   if(!Array.isArray(data.state?.[0]))throw Error('Cần bản sao gia phả định dạng JSON.')
   const count=data.state[0].reduce((n,t)=>n+t.members.length,0)
   if(!confirm('Nhập '+count+' người thuộc '+data.state[0].length+' hộ vào cây mới trên máy chủ?'))return
  }
  const r=await api('trees',data);location.assign('/tree/'+r.id);return
 }
 if(k==='invite'){const r=await api('trees/'+id+'/share',{action:k,...o});box.close();await share(id,r.url);return}
 if(k==='rename'){await api('trees/'+id+'/rename',o);await manage(id);toast('Đã đổi tên cây');return}
 const r=await api('admin',{action:k,id,...o,quota:+o.quota});box.close();await admin()
 if(r.url)showLink(r.url);else toast('Đã lưu cài đặt')
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-go]')
 if(target)go(target.dataset.go).catch(error)
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const b=e.target.querySelector('.primary')
 if(b.disabled)return
 b.disabled=true
 try{await submitForm(e.target)}catch(err){e.target.querySelector('.error').textContent=err.message}finally{b.disabled=false}
})
window.onpageshow=e=>{if(e.persisted)location.reload()}
window.addEventListener('hashchange',()=>location.reload())
window.addEventListener('focus',async()=>{
 if(!me)return
 try{const current=await api('me');if(current.user?.id!==me.id||current.user?.status!==me.status)location.reload()}catch{}
})
refresh().then(()=>{if(query.has('google'))toast('Không thể đăng nhập Google. Kiểm tra tài khoản và phương thức đăng ký.')}).catch(error)
