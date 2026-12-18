'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const {chromium}=require('playwright')
const worker=process.env.TEST_WORKER==='1'
const port=Number(process.env.TEST_PORT||(worker?4195:4194)),origin='http://127.0.0.1:'+port
const home=worker?origin+'/tai-khoan':origin
const output='output/tai-khoan/'
fs.mkdirSync(output,{recursive:true})
fs.mkdirSync('tmp',{recursive:true})
const dir=fs.mkdtempSync('tmp/acct-check-')
const app=require('./server.cjs')
const {server,setup}=worker?{setup:'fixture-only'}:app({origin,dir})
const password='Kiểm thử '+require('node:crypto').randomUUID()
const state=[JSON.parse(fs.readFileSync('tmp/fixture.json','utf8')),0,{w:248,h:148,font:'Playfair Display',size:20}]
let browser
const errors=[]
function client(){
 let cookie='',id=''
 const call=async(route,data,status=200)=>{
  const r=await fetch(origin+'/api/'+route,{method:data?'POST':'GET',headers:{cookie,origin,'x-gia-pha':'1','x-account':id,'content-type':'application/json'},body:data?JSON.stringify(data):undefined})
  const v=await r.json()
  if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  if(route==='me')id=v.user?.id
  assert.equal(r.status,status,route+' '+v.error+' '+r.status)
  return v
 }
 return call
}
async function check(){
 if(server)await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve))
 if(worker){
  const root=await (await fetch(origin)).text()
  assert(root.includes('/tai-khoan'))
  assert.equal(root.match(/<script id="seed"[^>]*>(.*?)<\/script>/)[1],fs.readFileSync('index.html','utf8').match(/<script id="seed"[^>]*>(.*?)<\/script>/)[1])
  for(const path of ['/accounts/server.cjs','/tmp/fixture.json','/.git/config','/accounts/worker.mjs'])assert.notEqual((await fetch(origin+path)).status,200)
 }
 const a=client(),u=client(),v=client(),w=client()
 const email='minhan@example.com'
 await a('setup',{name:'Minh An',email,password,key:setup})
 await a('me')
 await a('setup',{name:'Minh An',email,password,key:setup},403)
 await u('register',{name:'Hà Anh',email:'ha@example.com',password})
 const uid=(await u('me')).user.id
 await u('trees',null,403)
 await a('admin',{action:'active',id:uid})
 await u('trees',{title:'Bản cũ',state,source:'dinh:tree:local:v1'},403)
 await u('admin',null,403)
 await a('admin',{action:'settings',policy:'closed',quota:100})
 await w('register',{name:'An',email:'an@example.com',password},403)
 const activation=await a('admin',{action:'activate',email:'vy@example.com'})
 await v('register',{name:'Vy',email:'vy@example.com',password,key:activation.url.split('=')[1]})
 assert.equal((await v('me')).user.status,'active')
 await a('admin',{action:'settings',policy:'auto',quota:100})
 await w('register',{name:'An',email:'an@example.com',password})
 assert.equal((await w('me')).user.status,'active')
 await a('admin',{action:'settings',policy:'manual',quota:100})
 const {id}=await u('trees',{state,title:'Gia phả mẫu'})
 const route='trees/'+id
 await a(route,null,403);await v(route,null,403)
 const after=structuredClone(state)
 after[0][0].members[0].note='Ghi chú riêng'
 after[0][0].members[0].bio='Tiểu sử riêng'
 after[0][0].xy=[112,442]
 await u(route,{version:1,state:after})
 await u(route,{version:1,state},409)
 await u(route,{version:2,state:[]},400)
 const link=await u(route+'/share',{action:'invite',role:'viewer',email:'vy@example.com'})
 const key=link.url.split('=')[1]
 await w('accept',{key},403);await v('accept',{key});await v('accept',{key},403)
 assert(!JSON.stringify(await v(route)).includes('riêng'))
 await v(route,{version:2,state},403)
 await v(route+'/history',null,403)
 const member=(await u(route+'/share')).members[0]
 await u(route+'/share',{action:'editor',id:member.id})
 assert.deepEqual((await v(route)).state,after)
 await v(route,{version:2,state})
 await u(route+'/restore',{version:3,target:2})
 assert.deepEqual((await u(route)).state,after)
 await u(route+'/share',{action:'revoke',id:member.id});await v(route,null,403)
 await a('admin',{action:'locked',id:uid});await u('trees',null,401)
 await a('admin',{action:'active',id:uid});await u('trees',null,401)
 await u('login',{email:'ha@example.com',password})
 assert.deepEqual((await u(route)).state,after)
 await a('trees',{state,title:'Gia phả họ Đinh · Mẫu'})
 await a('trees',{title:'Gia phả họ Vũ',root:'Vũ Bình An',sex:1})
 console.log('Account, approval, activation, invitations, role isolation, conflicts, history and lock OK')
 browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true})
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.setDefaultTimeout(5000)
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
 p.on('dialog',d=>d.accept())
 const shot=async name=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:output+name+'.png'})}
 const click=s=>p.locator(s).first().click()
 const go=k=>click('[data-go="'+k+'"]')
 await p.goto(home);await p.waitForSelector('[name=email]');await shot('dang-nhap')
 await p.fill('[name=email]',email);await p.fill('[name=password]',password);await click('form .primary')
 await p.waitForSelector('.card');await shot('cay-cua-toi')
 if(worker){
  await go('legacy');await p.waitForSelector('text=Sao chép bản công khai');await go('close')
  const sample=structuredClone(after)
  sample[0][1].members[0].note='Ghi chú trên máy'
  const draft=structuredClone(sample);draft[0][0].xy[0]-=147
  const raw=JSON.stringify({saved:JSON.stringify(sample),draft:JSON.stringify(draft),savedTime:'Hôm qua',log:[],undo:[]})
  await p.evaluate(s=>localStorage.setItem('dinh:tree:local:v1',s),raw)
  await go('legacy');await p.waitForSelector('text=Sao chép bản đã lưu')
  assert((await p.textContent('dialog')).includes('bỏ qua thay đổi trong nháp'))
  await click('dialog .primary')
  await p.waitForSelector('text=Đã đối chiếu bản sao')
  const copied=(await a('trees')).legacyId
  assert.deepEqual((await a('trees/'+copied)).state,sample)
  assert.equal(await p.evaluate(()=>localStorage.getItem('dinh:tree:local:v1')),raw)
  await a('trees',{state,title:'Bản trùng',source:'dinh:tree:local:v1'},409)
  await v('trees/'+copied,null,403)
  await go('close');await p.reload()
  await p.waitForSelector('text=Mở bản riêng')
  assert.equal(await p.locator('[data-go=legacy]').count(),0)
  console.log('Saved state exact, draft skipped and preserved, private and duplicate blocked')
 }
 await go('admin');await p.waitForSelector('[name=policy]');await shot('quan-tri')
 await go('home');await go('new')
 await p.fill('[name=title]','Cây thử');await p.fill('[name=root]','Nguyễn An');await p.selectOption('[name=sex]','1')
 await click('dialog .primary');await p.waitForSelector('#rail')
 await click('#editMember');await p.fill('#birth','1950');await p.fill('#edNote','Ghi chú mới');await click('#box button.primary')
 await click('#commit');await p.waitForFunction(()=>!dirty&&cloud.version===2)
 await p.reload();assert.equal(await p.evaluate(()=>tree[0].members[0].note),'Ghi chú mới')
 await p.goto(home)
 await p.locator('.card').filter({hasText:'Gia phả họ Đinh · Mẫu'}).locator('a').click()
 await p.waitForSelector('#rail');await click('#fit');await shot('so-do')
 await p.evaluate(()=>{select(10);zoom(1,...chart.pos[10])})
 const rect=await p.locator('#v [data-p="10"]').boundingBox()
 const x=rect.x+rect.width/2,y=rect.y+rect.height/2
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+39,y+42,{steps:6});await p.mouse.up()
 await p.waitForFunction(()=>dirty&&!lift)
 const position=await p.evaluate(()=>family(10).xy)
 assert(position)
 await click('#commit');await p.waitForFunction(()=>!dirty&&cloud.version===2)
 await p.reload();await p.waitForSelector('#rail')
 assert.deepEqual(await p.evaluate(()=>family(10).xy),position)
 console.log('Drag, save, reload OK')
 await click('#layoutTab');await click('#ribbonStart');await click('#ribbonApply');await click('#commit')
 await p.waitForFunction(()=>!dirty&&cloud.version===3)
 await p.reload();await p.waitForSelector('#rail');assert(await p.evaluate(()=>styleCard.ribbon.active))
 await shot('xep-ngang')
 await click('#publish');await p.waitForSelector('#output:enabled')
 const download=p.waitForEvent('download',{timeout:20000});await click('#output')
 const f=await download;await f.saveAs(output+'mau.pdf')
 assert.equal(fs.readFileSync(output+'mau.pdf').subarray(0,4).toString(),'%PDF')
 await click('#pressClose')
 await p.setViewportSize({width:390,height:844});await p.reload();await p.waitForSelector('#rail',{state:'attached'})
 await shot('dien-thoai')
 await click('#fold');await click('#peopleTab');await click('#roster button')
 await click('#editMember');await p.fill('#edName','Tên thử');await click('#box button.primary');await click('#commit')
 await p.waitForFunction(()=>!dirty&&cloud.version===4);await p.reload()
 assert.equal(await p.evaluate(()=>tree[0].members[0].name),'Tên thử')
 await click('#add');await p.fill('#nm','Người mới');await click('#box button.primary')
 await click('#commit');await p.waitForFunction(()=>!dirty&&cloud.version===5)
 await p.reload();assert.equal(await p.evaluate(()=>size(tree)),18)
 await p.goto(home);await go('logout');await go('register')
 await p.fill('[name=name]','Nguyễn Bình');await p.fill('[name=email]','binh@example.com');await p.fill('[name=password]',password)
 await click('form .primary');await p.waitForSelector('text=Đang chờ duyệt')
 const pending=(await a('admin')).users.find(u=>u.email==='binh@example.com')
 await a('admin',{action:'active',id:pending.id});await go('reload');await p.waitForSelector('[data-go=new]')
 const invitation=await u(route+'/share',{action:'invite',role:'viewer',email:'binh@example.com'})
 await p.goto(home+'?join=1#invite='+invitation.url.split('=')[1]);await go('accept');await p.waitForSelector('#rail',{state:'attached'})
 assert(await p.locator('#editMember').isHidden());assert(await p.locator('#commit').isHidden())
 assert(!await p.evaluate(()=>JSON.stringify(tree).includes('Ghi chú riêng')))
 await p.goto(home);await go('logout')
 assert.deepEqual(errors,[])
 console.log('Editor, layout, print, mobile and persistence OK')
}
check().catch(async e=>{
 console.error(e);process.exitCode=1
 if(browser)for(const c of browser.contexts())for(const p of c.pages())await p.screenshot({path:output+'failure.png'}).catch(()=>{})
}).finally(async()=>{await browser?.close();server?.close()})
