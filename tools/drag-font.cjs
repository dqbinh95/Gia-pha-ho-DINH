// Run after preview.cjs. Exercise real pointer events against the offline 11-generation sample.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {bundle}=require('./ribbon.cjs');
bundle();
(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true}),errors=[];
 try{
 for(const mobile of [false,true]){
  const ctx=await b.newContext({offline:true,viewport:mobile?{width:390,height:844}:{width:1480,height:950},isMobile:mobile,hasTouch:mobile});
  const p=await ctx.newPage(),touch=mobile&&await ctx.newCDPSession(p);
  p.on('pageerror',err=>errors.push(err.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(6000);
  const get=fn=>p.evaluate(fn),press=id=>mobile?p.tap('#'+id):p.click('#'+id);
  const ready=()=>get(()=>document.fonts.ready);
  const filter=mode=>p.selectOption('#filter',mode);
  const reload=async()=>{await press('commit');assert(await get(()=>!dirty&&!writeFailed));await p.reload();await ready()};
  const coords=()=>get(()=>Object.fromEntries(Object.entries(chart.pos).map(([key,[x,y]])=>[key,[x-chart.origin,y-chart.originY]])));
  const select=id=>p.evaluate(id=>{select(id);zoom(1,...chart.pos[id])},id);
  const drag=async(id,dx,dy)=>{
   await select(id);
   const r=await p.locator('#v [data-p="'+id+'"]').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
   if(mobile){
    for(const [type,k] of [['touchStart',0],['touchMove',.5],['touchMove',1],['touchEnd',1]])
     await touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+k*dx,y:y+k*dy}]})
   }else{
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:5});await p.mouse.up()
   }
   await p.waitForFunction(()=>dirty&&!lift);
   assert(await get(()=>!writeFailed&&!conflict))
  };
  const move=async(id,dx,dy)=>{
   const before=await coords(),family=await p.evaluate(id=>family(id).members.map(p=>p.id),id);
   await drag(id,dx,dy);
   const after=await coords();
   for(const [key,[x,y]] of Object.entries(before)){
    const own=family.includes(+key);
    assert(Math.abs(after[key][0]-x-(own?dx:0))<1.1&&Math.abs(after[key][1]-y-(own?dy:0))<1.1,
     JSON.stringify({mobile,id,key,old:[x,y],now:after[key],dx,dy}))
   }
   return after
  };
  await p.goto(pathToFileURL('tmp/ribbon.html').href);await ready();
  assert.equal(await p.inputValue('#sort'),'free');
  const original=await coords();
  await move(110,26,12);await press('undo');assert.deepEqual(await coords(),original);
  await filter('men');const men=await move(110,32,15);await reload();await filter('men');
  assert.deepEqual(await coords(),men);await press('reset');assert.deepEqual(await coords(),original);
  await press('ribbonStart');await press('ribbonApply');await reload();
  await move(20,10,6);
  await move(90,32,16);
  const full=await move(120,35,14);await reload();assert.deepEqual(await coords(),full);
  assert(await get(()=>{const data=PressData.capture(snapshot()),config=PressLayout.defaults(data);
   return JSON.stringify(data.positions)===JSON.stringify(chart.ribbon.positions)&&!!PressData.unpack(PressData.pack(data,config))}));
  await p.selectOption('#sort','order');await filter('men');assert.equal(await p.inputValue('#sort'),'free');
  await move(20,-8,-6);await move(90,-18,12);const subset=await move(110,30,9);
  await reload();await filter('men');assert.deepEqual(await coords(),subset);
  await press('visibleSave');await press('htmlbtn');
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#box button.primary')]);
  const copy='tmp/drag-'+mobile+'.html';await file.saveAs(copy);
  const q=await ctx.newPage();await q.goto(pathToFileURL(copy).href);await q.evaluate(()=>document.fonts.ready);
  assert.deepEqual(await q.evaluate(()=>chart.ribbon.positions),await get(()=>chart.ribbon.positions));
  assert(await q.evaluate(()=>locked&&sorting==='off'&&Object.keys(styleCard.views).length===1));
  await q.close();
  await press('reset');assert.deepEqual(await coords(),full);
  await p.selectOption('#sort','order');await filter('men');await press('reset');
  assert.equal(await p.inputValue('#sort'),'order');await p.selectOption('#sort','free');
  await select(110);await press('isolate');await move(110,17,12);await press('undo');await press('reset');
  assert.deepEqual(await coords(),full);
  await select(20);await press('custom');
  assert.equal(await p.getAttribute('#rsize','max'),'64');
  await p.locator('#rsize').press('End');assert.equal(await p.textContent('#nsize'),'64 px');
  await p.click('#box button.primary');await p.click('#box button.primary');
  await reload();
  assert(await get(()=>styleCard.size===64&&PressLayout.defaults(PressData.capture(snapshot())).nameSize===64));
  const check=await get(()=>{
   const size=id=>parseFloat(v.querySelector('[data-p="'+id+'"] text[font-weight="700"]').getAttribute('font-size'));
   const overflow=[...v.querySelectorAll('[data-p]')].filter(g=>{
    const rect=g.querySelector('rect').getBBox();
    return [...g.querySelectorAll('text')].some(t=>{const r=t.getBBox();return r.x<0||r.x+r.width>rect.width||r.y<0||r.y+r.height>rect.height})
   }).map(g=>g.dataset.p);
   return {early:size(20),late:size(110),overflow}
  });
  assert(check.early>20&&check.late>32,JSON.stringify(check));assert.deepEqual(check.overflow,[]);
  await select(110);await p.screenshot({path:'output/drag-font-'+mobile+'.png'});
  await ctx.close();console.log(mobile?'Touch':'Mouse','drag, saved positions, filtered HTML, undo, 64px type OK',check)
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
