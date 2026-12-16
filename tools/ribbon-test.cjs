const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {bundle,output,makeFixture}=require('./ribbon.cjs');
const file=p=>pathToFileURL(p).href;
bundle();
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true});
 const errors=[];
 try{
 const open=async (name,options={})=>{
 const p=await browser.newPage({offline:true,viewport:{width:1600,height:970},...options});
 p.setDefaultTimeout(6500);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('dialog',async d=>{if(d.type()==='alert')errors.push(d.message());await d.accept()});
 await p.goto(file(name));await p.evaluate(()=>document.fonts.ready);return p
 };
 const demo=await open(output+'/preview.html');
 assert(await demo.isVisible('#ribbonApply'));
 await demo.screenshot({path:output+'/xem-truoc.png'});
 await demo.click('#ribbonCancel');
 assert(!await demo.evaluate(()=>chart.ribbon||dirty));
 const p=await open('tmp/ribbon.html');
 const click=id=>p.click('#'+id),get=fn=>p.evaluate(fn);
 const reload=async()=>{await p.reload();await get(()=>document.fonts.ready)};
 const treeBytes=()=>get(()=>JSON.stringify(tree));
 const coords=()=>get(()=>Object.fromEntries(Object.entries(chart.pos).map(([id,[x,y]])=>[id,[+(x-chart.origin).toFixed(5),+(y-chart.originY).toFixed(5)]])));
 const drag=async(id,dx,dy)=>{
 const b=await p.locator('#v [data-p="'+id+'"]').boundingBox();
 const x=b.x+b.width/2,y=b.y+b.height/2;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:4});await p.mouse.up()
 };
 const download=async(id,target)=>{
 const [d]=await Promise.all([p.waitForEvent('download'),click(id)]);await d.saveAs(target)
 };
 const source=await treeBytes(),base=await coords(),colors=await get(()=>[...chart.colors]);
 assert.equal(source,JSON.stringify(makeFixture()));
 const old=await get(()=>{const data=PressData.capture(snapshot()),c=PressLayout.defaults(data);delete c.foldRibbon;return PressData.pack(data,c)});
 await click('ribbonStart');
 const first=await coords();
 assert.equal(first[10][1],first[20][1]);
 assert(await get(()=>chart.ribbon&&[1,2,3,4,5,6,7].every(i=>chart.centres[i].right<chart.centres[i+1].left)));
 assert(await get(()=>v.textContent.includes('Chưa rõ thông tin')&&v.textContent.includes('Hiệu Thanh Sơn')&&v.textContent.includes('Đời 2')));
 assert.deepEqual(await get(()=>[...chart.colors]),colors);
 const delta=first[90][1]-base[90][1];
 for(const t of makeFixture().filter(t=>t.level>=9))for(const {id} of t.members){
 assert.equal(first[id][0],base[id][0]);assert.equal(first[id][1]-base[id][1],delta)
 }
 assert(await get(()=>{const [x,y]=chart.ribbon.routes[9].at(-1);return x===chart.ribbon.positions[9][0]&&y===chart.ribbon.positions[9][1]-styleCard.h/2}));
 console.log('A. Left-to-right generations, long name, note, empty card, household, 8→9, colors and all lower coordinates OK');
 await drag(20,9,7);
 const moved=await coords();
 assert.notDeepEqual(moved[20],first[20]);assert.deepEqual(moved[90],first[90]);
 assert(await get(()=>!dirty&&!changes.length&&!historyStack.length&&!localStorage.getItem(storageName)));
 await click('ribbonCancel');assert.deepEqual(await coords(),base);assert.equal(await treeBytes(),source);
 await click('ribbonStart');await drag(20,9,7);await drag(40,-5,-4);
 const applied=await coords();await click('ribbonApply');
 assert.deepEqual(await coords(),applied);assert(await get(()=>dirty&&changes.length===1&&historyStack.length===1));
 await click('undo');assert.deepEqual(await coords(),base);
 await click('ribbonStart');await drag(20,9,7);await drag(40,-5,-4);await click('ribbonApply');
 assert.deepEqual(await coords(),applied);await reload();
 assert(await get(()=>recovered&&dirty&&changes.length===1&&chart.ribbon!==null));
 await click('commit');await reload();assert.deepEqual(await coords(),applied);
 assert.equal(await treeBytes(),source);
 await drag(20,-4,-2);assert(await get(()=>dirty&&changes.length===1));await click('undo');assert.deepEqual(await coords(),applied);
 console.log('B. Real pointer drags, isolated cancellation, one apply entry, undo, draft recovery, committed reload OK');
 await click('ribbonBack');await click('ribbonCancel');assert.deepEqual(await coords(),applied);
 await click('ribbonBack');await click('ribbonApply');assert.deepEqual(await coords(),base);
 await click('commit');await reload();assert.deepEqual(await coords(),base);
 await click('ribbonStart');assert.deepEqual(await coords(),applied);
 await click('ribbonApply');await click('commit');assert.equal(await treeBytes(),source);
 // Reparenting still needs a separate, explicit confirmation. Cancel it.
 await p.selectOption('#sort','parent');
 await get(()=>reviewMove(family(130),changeParent(family(130),110)));
 assert(await p.isVisible('#box'));await click('cancel');assert.equal(await treeBytes(),source);
 await p.selectOption('#sort','order');
 await p.selectOption('#filter','men');assert(await get(()=>!chart.ribbon&&visible.every(p=>p.sex===0&&p.lineage)));
 await p.selectOption('#filter','all');await get(()=>select(100));await click('isolate');
 assert(await get(()=>!chart.ribbon&&!view.some(t=>t.id===12)));await click('reset');
 assert.deepEqual(await coords(),applied);assert.equal(await treeBytes(),source);
 console.log('C. Vertical restoration, mode round-trip, parent confirmation, filter and branch boundaries OK');
 const savedWithShifts=await get(()=>{const data=PressData.capture(saved);return PressData.pack(data,PressLayout.defaults(data))});
 await click('ribbonStart');await click('ribbonStraight');assert.deepEqual(await coords(),first);
 await click('ribbonApply');await click('commit');
 await get(()=>select(10));
 await download('save',output+'/toan-cay.html');
 const copy=await open(output+'/toan-cay.html');
 assert.deepEqual(await copy.evaluate(()=>chart.ribbon.positions),await get(()=>chart.ribbon.positions));
 assert.deepEqual(await copy.evaluate(()=>[...chart.colors]),colors);
 await click('visibleSave');await click('htmlbtn');const [shared]=await Promise.all([p.waitForEvent('download'),p.click('#box button.primary')]);await shared.saveAs('tmp/share-band.html');
 const sharedPage=await open('tmp/share-band.html');assert.deepEqual(await sharedPage.evaluate(()=>chart.ribbon.positions),await get(()=>chart.ribbon.positions));
 await get(()=>select(100));await click('export');await p.selectOption('#range','down');await click('htmlbtn');
 const [branch]=await Promise.all([p.waitForEvent('download'),p.click('#box button.primary')]);await branch.saveAs('tmp/branch-band.html');
 const branchPage=await open('tmp/branch-band.html');assert(await branchPage.evaluate(()=>tree.length===3&&!chart.ribbon&&!styleCard.ribbon));
 await get(()=>select(10));
 const report=await get(async()=>{
 const data=PressData.capture(saved),config=PressLayout.defaults(data),s=await PressLayout.build(data,config,'16/12/2026');
 const matches=s.members.every(m=>{const [x,y]=chart.pos[m.id];return Math.abs(x-chart.origin-m.x-m.w/2)<.001&&Math.abs(y-chart.originY-m.y-m.h/2)<.001});
 const split=await PressLayout.build(data,{...config,foldRibbon:true},'16/12/2026');
 const part=await PressLayout.build(data,{...config,scope:'branch',root:10},'16/12/2026');
 const invalid=JSON.parse(saved);invalid[0][11].xy=invalid[0][10].xy;
 let overlap=false;try{await PressLayout.build(PressData.capture(JSON.stringify(invalid)),config,'')}catch(e){overlap=e.message.includes('Chồng khung')}
 const broken=JSON.parse(saved);broken[0][10].xy[1]=1700;
 const checks=await PressLayout.build(PressData.capture(JSON.stringify(broken)),config,'');
 return {matches,overlap,realWarning:checks.warnings.some(t=>t.includes('không nằm dưới')),members:s.members.length,edges:s.edges.length,subset:part.members.map(m=>m.id),namePt:s.namePt,foldPt:split.namePt,warnings:s.warnings,foldWarnings:split.warnings,folded:split.members.find(m=>m.id===50).y>split.members.find(m=>m.id===40).y}
 });
 console.log(report);assert(report.matches&&report.overlap&&report.realWarning&&report.folded);
 assert.equal(report.members,19);assert.equal(report.edges,16);assert.deepEqual(report.subset,[100,130,140]);
 assert(![...report.warnings,...report.foldWarnings].some(t=>/không nằm dưới|cắt ô/.test(t)));
 await click('publish');await p.waitForSelector('#output:enabled');await p.screenshot({path:output+'/xem-in.png'});
 await download('output',output+'/mot-hang-A0.pdf');
 await p.check('#pr-foldRibbon');await p.waitForSelector('#output:enabled');await download('output',output+'/hai-hang-A0.pdf');
 await p.uncheck('#pr-foldRibbon');
 for(const format of ['svg','json']){
 await p.selectOption('#pr-format',format);await p.waitForSelector('#output:enabled');await download('output',output+'/gia-pha.'+format)
 }
 await click('pressClose');assert.equal(await treeBytes(),source);
 const svg=await open(output+'/gia-pha.svg');
 assert(await svg.evaluate(()=>!document.querySelector('parsererror')&&document.documentElement.textContent.includes('Đời 8')&&document.querySelectorAll('text').length>35));
 const json=fs.readFileSync(output+'/gia-pha.json','utf8');
 await p.evaluate(s=>PressData.restore(s),old);assert.deepEqual(await coords(),base);
 await p.evaluate(s=>PressData.restore(s),json);assert.deepEqual(await coords(),first);
 await p.evaluate(s=>PressData.restore(s),savedWithShifts);assert.deepEqual(await coords(),applied);
 assert.equal(await treeBytes(),source);await click('commit');await reload();assert.deepEqual(await coords(),applied);
 console.log('D. HTML full/share/branch, PDF, SVG, both JSON generations, preflight and editor/export coordinates OK');
 const mobile=await open(output+'/preview.html',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await mobile.screenshot({path:output+'/dien-thoai.png'});
 assert(await mobile.evaluate(()=>m.scrollWidth>m.clientWidth&&chart.ribbon&&m.clientHeight>150));
 await mobile.tap('#ribbonApply');await mobile.tap('#commit');await mobile.reload();
 assert(await mobile.evaluate(()=>!dirty&&styleCard.ribbon.active&&chart.ribbon!==null));
 assert.deepEqual(errors,[]);console.log('E. Mobile viewport, horizontal scroll, apply/save/reload OK');
 fs.writeFileSync(output+'/kiem-tra.json',JSON.stringify({...report,lowerBlockShift:delta,sourcePreserved:true},null,2))
 }finally{await browser.close()}
})()
