const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve('output/preview.html')).href;
(async()=>{
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true}),errors=[];
try{
 const ctx=await browser.newContext({offline:true,viewport:{width:1400,height:950}});
 const page=async(context=ctx)=>{
 const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 p.on('dialog',async d=>{if(d.type()==='alert')errors.push(d.message());await d.accept()});
 await p.goto(url);await p.evaluate(()=>document.fonts.ready);return p
 };
 const p=await page();
 const model=await p.evaluate(async()=>{
 const D=PressData,P=PressLayout,E=PressExport,raw=snapshot(),data=D.capture(raw),base=P.defaults(data),stamp='16/12/2026';
 const build=(c={},d=data)=>P.build(d,{...base,...c},stamp);
 function ok(b,msg){if(!b)throw Error(msg)}
 async function rejects(fn,msg){try{await fn()}catch(e){ok(e.message.includes(msg),e.message+' ≠ '+msg);return}throw Error('Expected '+msg)}
 const sample=await build();ok(Object.isFrozen(data.state[0][0])&&Object.isFrozen(sample.pages[0]),'frozen');
 const scopes=[['all',17,13],['branch',6,4],['path',8,5],['levels',5,0],['group',3,1]];
 for(const [scope,n,count] of scopes){
 const s=await build({scope,root:1,from:3,to:3,group:[1,4]});
 ok(s.members.length===n&&s.edges.length===count&&(scope==='all'||s.cuts.length),'scope '+scope);
 ok(s.members.every(b=>JSON.stringify(b)===JSON.stringify(sample.members.find(a=>a.id===b.id))),'shift '+scope);
 const svg=E.svg(s);ok(!svg.includes('<button')&&svg.includes('data:font/ttf;')&&svg.includes('viewBox='),'offline svg')
 }
 const test='Đđ ă â ê ô ơ ư ệ ỡ ừ ẩ ỵ ắ ộ Đa\u0323\u0306ng';
 for(const key of Object.keys(pressFonts)){
 const s=await build({title:test,titleFace:key[0],titleWeight:+key.slice(1)});
 ok(s.used.includes(key)&&s.pages[0].body.includes(test.normalize('NFC')),'Vietnamese '+key)
 }
 ok((await build({title:'Ω'})).warnings.some(t=>t.includes('Noto')),'fallback');
 await rejects(()=>build({title:'🐲'}),'Thiếu ký tự');
 await rejects(()=>build({layout:'actual',width:180,height:120}),'Tràn khổ');
 await rejects(()=>build({width:0}),'Khổ dương');
 await rejects(()=>build({format:'png'}),'64 MP');
 await rejects(()=>build({format:'png',width:4500,ppi:150}),'16.384');
 await rejects(()=>build({scope:'group'}),'trống');
 ok((await build({minPt:90})).warnings.some(t=>t.includes('Tên dưới')),'font size');
 let a=JSON.parse(raw);
 a[0][1].xy=[...data.positions[2]];
 await rejects(()=>build({},D.capture(JSON.stringify(a))),'Chồng khung');
 a=JSON.parse(raw);a[0][1].up=9999;await rejects(()=>D.capture(JSON.stringify(a)),'mồ côi');
 a=JSON.parse(raw);a[0][1].parentPerson=321;await rejects(()=>D.capture(JSON.stringify(a)),'mồ côi');
 a=JSON.parse(raw);a[0][0].members[0].photo='https://private.invalid/';
 await rejects(()=>D.capture(JSON.stringify(a)),'JPEG');
 a=JSON.parse(raw);a[0][0].members[0].name='<script>alert("a")</script>';
 a[0][0].members[0].note='01/11/1999 · 0901234567 · Hà Nội';a[0][0].members[0].bio='abc@example.com';
 const share=JSON.stringify(shareTree(a[0]));ok(!/0901234567|example.com|01\/11/.test(share),'legacy share');
 const safe=E.svg(await build({},D.capture(JSON.stringify(a))));
 ok(safe.includes('&lt;script&gt;')&&!/<script>|0901234567|abc@example|01\/11/.test(safe),'escape');
 const pack=D.pack(data,base);ok(JSON.stringify(D.unpack(pack).data)===JSON.stringify(data),'round trip');
 await rejects(()=>D.unpack(pack.replace('dinh-tree/1','bad')),'phiên bản');
 const bad=JSON.parse(pack);bad.data.state[2].types={name:{color:'" onload="alert(1)'}};
 await rejects(()=>D.unpack(JSON.stringify(bad)),'Dữ liệu');
 for(const [theme,[bg,ink,edge,inner]] of Object.entries(P.themes)){
 const s=await build({theme,bg,ink,edge,inner,line:4,frame:'single',nameFace:'N',nameWeight:700});
 ok(s.pages[0].body.includes(bg)&&s.pages[0].body.includes(ink)&&s.pages[0].body.includes(edge)&&s.used.includes('N700'),'theme')
 }
 const lean=await build({ornament:false,paper:false,frame:'none'});
 ok(!lean.pages[0].body.includes(base.bg)&&!lean.pages[0].body.includes(base.inner),'no ornament');
 a=JSON.parse(raw);a[0].at(-1).xy=[-90000,800];
 const wide=await build({},D.capture(JSON.stringify(a)));
 ok(wide.members.length===17&&wide.members.at(-1).x===-90124&&wide.k>0&&wide.warnings.length,'wide');
 ok(snapshot()===raw,'mutation');
 locked=true;await rejects(()=>D.pack(data,base),'quyền');await rejects(()=>D.archive('list'),'chỉ xem');locked=false;
 return 'KT05/07/08/09/11/12/14/15/17 model OK'
 });
 console.log(model);
 const click=id=>p.click('#'+id),save=async()=>{await click('commit');assert(await p.evaluate(()=>!dirty&&!writeFailed&&!conflict));await p.reload();await p.evaluate(()=>document.fonts.ready)};
 const submit=()=>p.click('#box button.primary');
 const before=await p.evaluate(()=>snapshot());
 await click('publish');await p.waitForSelector('#output:enabled');await p.selectOption('#pr-theme','Thư tịch');await p.waitForSelector('#output:enabled');await click('pressClose');
 assert.equal(await p.evaluate(()=>snapshot()),before);
 await click('add');await p.fill('#nm','Đinh Mẫu Mới');await submit();
 const id=await p.evaluate(()=>sel);assert(await p.evaluate(()=>dirty&&changes.length===1));
 await save();assert(await p.evaluate(id=>family(id).parentPerson===0&&person(id).name==='Đinh Mẫu Mới',id));
 await click('edit');await p.fill('#edName','Đinh Đã Sửa');await p.fill('#birth','1995');await submit();await save();
 assert(await p.evaluate(id=>person(id).name==='Đinh Đã Sửa'&&person(id).birth===1995,id));
 await click('del');await submit();await click('undo');assert(await p.evaluate(id=>!!family(id),id));
 await click('del');await submit();await save();assert(await p.evaluate(id=>!family(id),id));
 console.log('KT01 add/edit/delete/reload/undo OK');
 await p.selectOption('#sort','free');
 for(const scale of [.75,1,1.5]){
 const s=await p.evaluate(z=>{select(100);zoom(z,...chart.pos[100]);return family(100).xy.slice()},scale);
 const r=await p.locator('#v [data-p="100"]').boundingBox();
 await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.mouse.move(r.x+r.width/2+24*scale,r.y+r.height/2,{steps:5});await p.mouse.up();
 const after=await p.evaluate(()=>family(100).xy);
 assert.equal(after[0]-s[0],24);assert.equal(after[1],s[1]);
 await click('undo')
 }
 await p.evaluate(()=>select(90));await click('pick');await p.evaluate(()=>select(100));await click('position');
 await p.fill('#coord1','820');await p.selectOption('#arrange','row');await p.selectOption('#step','10');await submit();
 assert(await p.evaluate(()=>family(90).xy[1]===820&&family(100).xy[1]===820&&gridStep===10&&gridMove(chart.origin+45,chart.originY+10,3,1).delta===5));
 await save();assert(await p.evaluate(()=>family(100).xy[1]===820&&family(90).xy[1]===820));
 await p.evaluate(()=>{select(90);picked.add(family(100).id);picked.add(family(120).id)});await click('position');await p.selectOption('#arrange','spaceX');await submit();
 assert(await p.evaluate(()=>family(90).xy[0]+family(120).xy[0]===2*family(100).xy[0]));await click('undo');
 await p.evaluate(()=>{select(90);picked.add(family(40).id)});await click('position');await p.fill('#coord0','148');await p.selectOption('#arrange','col');await submit();
 assert(await p.evaluate(()=>family(90).xy[0]===family(40).xy[0]));await save();
 await p.evaluate(()=>{select(90);applyMove(family(90),changeParent(family(90),50));render()});await save();
 assert(await p.evaluate(()=>family(90).parentPerson===50));console.log('KT02 zoom/grid/row/column/distribution/reparent OK');
 await p.evaluate(()=>{window.oldWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')}});
 await click('edit');await p.fill('#edName','Đinh Bản Nháp');await submit();await click('commit');
 assert(await p.evaluate(()=>dirty&&writeFailed&&person(sel).name==='Đinh Bản Nháp'&&(()=>{const ev={preventDefault(){this.warn=true}};window.onbeforeunload(ev);return ev.warn})() ));
 await p.evaluate(()=>{Storage.prototype.setItem=window.oldWrite});
 await click('publish');await p.waitForSelector('#output:enabled');
 assert(!(await p.locator('#sheet').innerText()).includes('Đinh Bản Nháp'));
 await p.selectOption('#prSource','draft');await p.waitForSelector('#output:enabled');assert((await p.locator('#sheet').innerText()).includes('Đinh Bản Nháp'));
 async function output(btn,file){
 const [dl]=await Promise.all([p.waitForEvent('download'),click(btn)]);await dl.saveAs(file)
 }
 await output('output','tmp/draft.pdf');assert.equal(await p.evaluate(async()=> (await PressData.archive('list')).length),0);
 await click('pressClose');await save();
 assert(await p.evaluate(()=>person(sel).name==='Đinh Bản Nháp'));
 await click('edit');await p.fill('#edName','Đinh Phục Hồi');await submit();await p.reload();
 assert(await p.evaluate(()=>dirty&&recovered&&person(sel).name==='Đinh Phục Hồi'));await click('discard');await submit();
 console.log('KT03 write failure, retry, beforeunload, draft recovery OK');
 const original=await p.evaluate(()=>PressData.pack(PressData.capture(saved),PressLayout.defaults(PressData.capture(saved))));
 for(const n of [1,2]){
 if(n===2){await click('edit');await p.fill('#edName','Đinh Mẫu Hai');await submit();await save()}
 await click('publish');await p.waitForSelector('#output:enabled');
 await output('output','tmp/v'+n+'.pdf');await click('pressClose')
 }
 assert(!fs.readFileSync('tmp/v1.pdf').equals(fs.readFileSync('tmp/v2.pdf')));
 await click('publish');await p.waitForSelector('#output:enabled');
 await p.getByText('Phiên bản và sao lưu',{exact:true}).click();
 await p.selectOption('#history',{index:1});await output('reloadFile','tmp/replay.pdf');
 assert(fs.readFileSync('tmp/v1.pdf').equals(fs.readFileSync('tmp/replay.pdf')));await click('pressClose');
 const restored=await p.evaluate(async raw=>{
 const before=snapshot(),confirmFn=window.confirm;window.confirm=()=>false;await PressData.restore(raw);
 const cancel=snapshot()===before;window.confirm=confirmFn;await PressData.restore(raw);
 const list=await PressData.archive('list'),backup=await PressData.archive('get',list.at(-1));
 return [cancel,dirty,JSON.stringify(backup.data.state)===before,snapshot()===JSON.stringify(JSON.parse(raw).data.state)]
 },original);
 assert(restored.every(Boolean));await save();console.log('KT15/16 confirm + backup + byte-exact v1 replay OK');
 await p.fill('#q','thu ha');await click('next');assert.equal(await p.evaluate(()=>sel),31);
 await click('isolate');await click('reset');await p.selectOption('#filter','men');await p.selectOption('#filter','all');await click('fit');
 const tab=await page();await click('edit');await p.fill('#edName','Đinh Xung Đột');await submit();await tab.waitForFunction(()=>conflict);
 await tab.close();console.log('KT19 desktop + conflict OK');
 const mob=await browser.newContext({offline:true,isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
 const m=await page(mob);await m.fill('#q','thu ha');await m.tap('#next');assert.equal(await m.evaluate(()=>sel),31);
 await m.tap('#add');await m.fill('#nm','Đinh Mẫu Nhỏ');await m.tap('#box button.primary');
 await m.tap('#edit');await m.fill('#edName','Đinh Di Động');await m.tap('#box button.primary');await m.tap('#commit');await m.reload();
 assert(await m.evaluate(()=>person(sel).name==='Đinh Di Động'));
 await m.selectOption('#sort','free');
 const r=await m.locator('#v [data-p="'+await m.evaluate(()=>sel)+'"]').boundingBox();
 const x=r.x+r.width/2,y=r.y+r.height/2;
 const cdp=await mob.newCDPSession(m);
 for(const [type,dx] of [['touchStart',0],['touchMove',20],['touchEnd',20]])await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y}]});
 await m.waitForFunction(()=>dirty);await m.tap('#commit');await m.tap('#del');await m.tap('#box button.primary');await m.tap('#commit');
 await m.tap('#publish');await m.waitForSelector('#output:enabled');await m.screenshot({path:'output/mobile.png'});
 assert.deepEqual(errors,[]);console.log('KT19 mobile touch drag + search/add/edit/delete/commit OK')
}finally{await browser.close()}
})()
