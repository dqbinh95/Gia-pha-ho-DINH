'use strict'
;(()=>{
 accountId=cloud.uid
 const owner=cloud.role==='owner',viewer=cloud.role==='viewer'
 const roles={owner:'Chủ cây',editor:'Người biên tập',viewer:'Người xem'}
 const apiPath='trees/'+cloud.id
 // Never expose a previous user's browser print archive to a signed-in account.
 const archive=new Map()
 PressData.archive=async(method,value)=>{
  if(method==='list')return [...archive.keys()]
  if(method==='add'){archive.set(value.id,value);if(archive.size>5)archive.delete(archive.keys().next().value);return value.id}
  return archive.get(value)
 }
 PressData.local=()=>owner
 const app=$('app'),head=app.querySelector('header'),nav=app.querySelector('nav')
 const btn=(id,label)=>'<button id="'+id+'" type="button">'+label+'</button>'
 const link=(tab,label)=>'<a href="/?tab='+tab+'&amp;id='+cloud.id+'">'+label+'</a>'
 const group=(id,title)=>'<section id="'+id+'" hidden><h2>'+title+'</h2></section>'
 document.body.insertAdjacentHTML('afterbegin','<aside id="rail"><a href="/" class="logo">Gia Phả</a><small>LÀM VIỆC</small>'+btn('mapTab','Sơ đồ cây')+btn('peopleTab','Thành viên')+btn('layoutTab','Bố cục')+btn('styleTab','Kiểu hiển thị')+(owner?btn('printTab','In & xuất tệp'):'')+'<small>QUẢN LÝ</small>'+(owner?link('manage','Lịch sử & sao lưu')+link('share','Chia sẻ & quyền'):'')+'<a href="/">Cây của tôi</a><div class="account">'+esc(cloud.name)+'<div>'+roles[cloud.role]+'</div></div></aside><button id="shade" aria-label="Đóng trình đơn" hidden></button>')
 app.insertAdjacentHTML('beforeend','<div id="drawer" hidden>'+btn('closeDrawer','Đóng ×')+group('peoplePane','Thành viên')+group('layoutPane','Bố cục')+group('stylePane','Kiểu hiển thị')+group('printPane','In & xuất tệp')+group('filterPane','Bộ lọc và nhánh')+group('historyPane','Thay đổi')+'</div>')
 head.insertAdjacentHTML('afterbegin','<button id="fold" aria-label="Thanh chức năng" title="Đóng / mở thanh chức năng">☰</button>')
 head.querySelector('h1').title=document.title
 head.insertAdjacentHTML('beforeend','<span id="sync" role="status"></span>')
 nav.insertAdjacentHTML('beforeend',btn('filterTab','Bộ lọc')+btn('quickLayout','Bố cục')+btn('logBtn','Thay đổi'))
 const move=(to,...ids)=>ids.forEach(id=>$(to).append($(id)))
 move('layoutPane','ribbonStart','ribbonBack','sort','clearSpacing','pick','position','align')
 move('stylePane','custom','linksStyle','tracenone','traceup','tracedown','traceboth','legend')
 $('stylePane').insertAdjacentHTML('beforeend','<p class="colorKey"><b>Nam</b> <b>Nữ</b> <b>Chưa rõ</b></p><p>Đời và giới tính được ghi ở đầu từng ô. Viền xanh lá đánh dấu người đang chọn.</p>')
 move('filterPane','filters')
 move('historyPane','journal')
 move('printPane','visibleSave','export','save')
 $('printPane').insertAdjacentHTML('afterbegin','<p>Chọn phạm vi và kiểm tra bố cục trước khi tải. Bản sao HTML đầy đủ có thể chứa thông tin riêng.</p>'+btn('openStudio','Xuất bản PDF, SVG, PNG'))
 $('openStudio').onclick=()=>$('publish').click()
 $('publish').textContent='In & xuất tệp'
 $('edit').style.display='none'
 $('traceBar').style.display='none'
 head.append($('undo'),$('commit'),$('publish'))
 $('peoplePane').insertAdjacentHTML('beforeend','<input id="byName" aria-label="Tìm thành viên" placeholder="Tìm thành viên…"><div id="roster"></div>')
 function roster(){
  const q=norm($('byName').value)
  $('roster').innerHTML=visible.filter(p=>norm(label(p)).includes(q)).map(p=>'<button data-member="'+p.id+'">'+esc(label(p))+'<small>Đời '+family(p.id).level+' · '+['Nam','Nữ','Chưa rõ'][p.sex]+'</small></button>').join('')||'<p>Không có kết quả trong phạm vi đang xem.</p>'
 }
 $('byName').oninput=roster
 $('roster').onclick=e=>{
  const target=e.target.closest('[data-member]');if(!target)return
  closePane();select(+target.dataset.member)
 }
 const mobile=()=>innerWidth<=900
 $('board').insertAdjacentHTML('beforeend','<div id="zoomBox"></div>')
 function setZoomLocation(){
  if(innerWidth<=700)$('filterPane').append($('first'))
  else nav.insertBefore($('first'),$('fit'))
  for(const id of ['minus','pct','plus']){
   if(innerWidth<=700)$('zoomBox').append($(id))
   else nav.insertBefore($(id),$('filterTab'))
  }
 }
 setZoomLocation()
 window.addEventListener('resize',()=>{setZoomLocation();if(!mobile())menu(false)})
 function menu(open){document.body.classList.toggle('menu',open);$('shade').hidden=!open}
 function closePane(){
  $('drawer').hidden=true;menu(false)
  document.querySelectorAll('#rail button').forEach(b=>b.classList.toggle('on',b.id==='mapTab'))
 }
 $('fold').onclick=()=>{closePane();if(mobile())menu(true);else document.body.classList.toggle('slim')}
 $('shade').onclick=$('closeDrawer').onclick=$('mapTab').onclick=closePane
 $('mapTab').classList.add('on')
 const openPane=key=>{
  const target=$(key+'Pane')
  if(!target||ribbonPreview)return
  const wasOpen=!$('drawer').hidden&&!target.hidden
  closePane()
  if(wasOpen)return
  for(const section of $('drawer').querySelectorAll('section[id$="Pane"]'))section.hidden=section!==target
  $('drawer').hidden=false;$('drawer').scrollTop=0
  $('mapTab').classList.remove('on');$(key+'Tab')?.classList.add('on')
  if(key==='people'){roster();$('byName').focus()}
 }
 for(const key of ['people','layout','style','print','filter'])if($(key+'Tab'))$(key+'Tab').onclick=()=>openPane(key)
 $('logBtn').onclick=()=>openPane('history')
 $('quickLayout').onclick=()=>openPane('layout')
 for(const id of ['ribbonStart','ribbonBack','filter','isolate','reset','tracenone','traceup','tracedown','traceboth','pick','sort','align','custom','position','linksStyle','openStudio','visibleSave','export']){
  $(id).addEventListener(['filter','sort'].includes(id)?'change':'click',closePane)
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))closePane()})
 $('board').addEventListener('pointerdown',closePane)
 if(!owner)$('publish').style.display='none'
 if(viewer){for(const id of ['commit','logBtn','layoutTab','quickLayout'])$(id).style.display='none'}
 let busy=false,issue='',changedElsewhere=false
 const update=()=>{
  const sync=$('sync')
  if(viewer){sync.textContent='Chỉ xem';return}
  const message=issue||(busy?'Đang lưu…':changedElsewhere?'Có phiên bản mới':dirty?'Bản nháp · '+changes.length+' thay đổi':'Đã lưu · v'+cloud.version)
  sync.textContent=message;sync.title=message
  $('commit').disabled=busy||!dirty||conflict||changedElsewhere
  $('commit').inert=!!ribbonPreview
  $('journalTitle').textContent=message
  $('journalText').textContent=writeFailed?'Không lưu được nháp trong tab. Hãy lưu lên máy chủ.':dirty?'Nháp chỉ có trong tab này. Bấm Lưu thay đổi để lưu trên máy chủ.':'Đã lưu trên máy chủ.'
  $('discard').hidden=!dirty||busy
  $('review').hidden=true;$('activity').hidden=false
  $('activity').innerHTML=(dirty?changes:previousLog).slice().reverse().map(x=>'<p>'+esc(x.time)+' · '+esc(x.text)+'</p>').join('')
  $('undo').disabled=!historyStack.length
 }
 window.paintCloud=update
 $('sync').onclick=()=>{if(!viewer)openPane('history')}
 $('commit').onclick=async()=>{
  if(busy||!dirty||conflict||changedElsewhere||viewer||ribbonPreview)return
  const before=snapshot()
  issue='';busy=true;app.inert=true;$('rail').inert=true;update()
  try{
   const reply=await api(apiPath,{version:cloud.version,state:JSON.parse(before)})
   const oldKey=storageName
   cloud.version=reply.version;storageName='gp:'+accountId+':'+cloud.id+':'+cloud.version
   saved=before;savedTime=new Date(reply.updated).toLocaleString('vi-VN');previousLog=changes.slice(-20)
   dirty=false;historyStack=[];changes=[];recovered=false;pendingWrite=false;cacheRaw=null;writeFailed=false
   try{
    const config=sessionStorage.getItem(oldKey+':print')
    if(config)sessionStorage.setItem(storageName+':print',config)
    sessionStorage.removeItem(oldKey)
   }catch{}
   $('status').textContent='Đã lưu trên máy chủ · '+savedTime
  }catch(e){
   issue=e.message
   if(e.code===409)changedElsewhere=true
   $('status').textContent=issue
   if($('drawer').hidden)openPane('history')
  }finally{app.inert=false;$('rail').inert=false;busy=false;update()}
 }
 $('discard').onclick=()=>{
  if(!confirm('Bỏ bản nháp trong tab này và mở lại bản trên máy chủ?'))return
  sessionStorage.removeItem(storageName);window.onbeforeunload=null;location.reload()
 }
 $('historyPane').insertAdjacentHTML('beforeend',btn('draftCopy','Tải bản nháp JSON')+'<p>Giữ bản nháp riêng trước khi mở lại cây nếu người khác đã lưu trước bạn.</p>')
 $('draftCopy').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({schema:'gia-pha/1',title:document.title,state:JSON.parse(snapshot())})],{type:'application/json'}))
  a.download='ban-nhap-gia-pha.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 async function checkAccess(){
  if(busy)return
  try{
   const r=await api(apiPath+'/check')
   if(r.uid!==accountId||r.role!==cloud.role)return endAccess()
   if(r.version!==cloud.version&&!busy){changedElsewhere=true;issue='Có bản mới. Giữ bản nháp trước khi tải lại.';update()}
  }catch(e){if([401,403,409].includes(e.code))endAccess()}
 }
 function endAccess(){
  window.onbeforeunload=null;sessionStorage.removeItem(storageName)
  document.body.replaceChildren();location.replace('/')
 }
 window.addEventListener('pageshow',e=>{if(e.persisted)checkAccess()})
 window.addEventListener('focus',checkAccess)
 setInterval(checkAccess,20000)
 $('status').textContent=viewer?'Chỉ xem. Bạn có thể tìm kiếm, lọc và phóng to.':'Kéo ô để chỉnh vị trí. Kéo nền để di chuyển sơ đồ.'
 update()
 $('board').insertAdjacentHTML('beforeend','<div id="columns" aria-hidden="true"></div>')
 window.drawColumnLabels=()=>{
  const columns=$('columns')
  $('board').classList.toggle('hasBand',!!chart?.ribbon)
  if(!chart?.ribbon){columns.replaceChildren();return}
  const groups=new Map()
  for(const f of view){
   if(f.level>8||!chart.centres[f.id])continue
   if(!groups.has(f.level))groups.set(f.level,[])
   groups.get(f.level).push(chart.centres[f.id].x)
  }
  let labels='',last=-100
  for(const [n,xs] of [...groups.entries()].sort((a,b)=>a[0]-b[0])){
   const x=xs.reduce((a,b)=>a+b,0)/xs.length*scale-m.scrollLeft
   if(x<0||x>m.clientWidth||x-last<54)continue
   labels+='<span class="'+(family(sel)?.level===n?'here':'')+'" style="left:'+(m.offsetLeft+Math.max(28,Math.min(m.clientWidth-28,x)))+'px">Đời '+n+'</span>'
   last=x
  }
  columns.innerHTML=labels
 }
 const overview=()=>{
  if(!chart)return
  const width=chart.w-2*chart.padding
  zoom(Math.min(1.16,(m.clientWidth-34)/width,(m.clientHeight-42)/chart.h),chart.w/2,chart.h/2)
  window.drawColumnLabels()
 }
 $('fit').onclick=overview
 requestAnimationFrame(()=>{
  if(!chart)return
  if(innerWidth>900&&chart.w-2*chart.padding<2.35*m.clientWidth)overview()
  else if(chart.ribbon&&innerWidth<=700&&chart.pos[sel])zoom(.83,...chart.pos[sel])
  else if(chart.ribbon)fitRibbon()
  else select(sel,true,false)
 })
})()
