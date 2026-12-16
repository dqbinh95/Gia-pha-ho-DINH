// Run after preview.cjs. Check the SVG text that users see, not just the saved model or tooltip.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true});
 const errors=[];
 try{
  for(const width of [1440,390]){
   const mobile=width===390;
   const p=await browser.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:{width,height:mobile?844:920}});
   p.setDefaultTimeout(5000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('dialog',d=>d.accept());
   const press=s=>mobile?p.tap(s):p.click(s);
   const edit=()=>press('#editMember'),submit=()=>press('#box button.primary');
   const fields=()=>Promise.all(['birth','death','edNote'].map(k=>p.inputValue('#'+k)));
   const card=p.locator('#v [data-p="31"]');
   // Strip the scroll gutter, whose width depends on the zoom level and viewport.
   const positions=()=>p.evaluate(()=>Object.fromEntries(Object.entries(chart.pos)
    .map(([id,[x,y]])=>[id,[x-chart.origin,y-chart.originY]])));
   const check=async(expected,excluded=[])=>{
    const texts=[(await card.locator('text').allTextContents()).join(' '),await card.locator('title').textContent(),await p.textContent('#who')];
    for(const text of texts){
     for(const s of expected)assert(text.includes(s),s+' missing from '+text);
     for(const s of excluded)assert(!text.includes(s),s+' still in '+text);
    }
   };
   await p.goto(pathToFileURL('output/preview.html').href);
   await p.evaluate(()=>document.fonts.ready);
   const original=await p.evaluate(()=>{
    const target=person(31);
    delete target.birth;target.note='Trưởng nữ · 1936 – 2002';
    person(10).note='1930';person(10).birth=1931;
    render();select(31);
    return JSON.stringify(tree)
   });
   const vertical=await positions();
   assert.match((await p.locator('#v [data-p="10"] text').allTextContents()).join(' '),/Sinh 1931/);
   await check(['1936 – 2002','Trưởng nữ']);
   await edit();assert.deepEqual(await fields(),['1936','2002','Trưởng nữ']);
   await p.fill('#birth','1938');await p.fill('#death','2010');await p.fill('#edNote','Ghi chú mới');await submit();
   const updated=()=>check(['1938 – 2010','Ghi chú mới'],['1936','2002','Trưởng nữ']);
   await updated();await press('#undo');assert.equal(await p.evaluate(()=>JSON.stringify(tree)),original);
   await check(['1936 – 2002','Trưởng nữ']);
   await edit();await p.fill('#birth','1938');await p.fill('#death','2010');await p.fill('#edNote','Ghi chú mới');await submit();
   await p.reload();await updated();await press('#commit');await p.reload();await updated();
   assert.deepEqual(await positions(),vertical);
   await p.screenshot({path:'output/years-'+width+'.png'});
   await edit();assert.deepEqual(await fields(),['1938','2010','Ghi chú mới']);await press('#cancel');
   await press('#ribbonStart');await press('#ribbonApply');
   await p.evaluate(()=>select(31));await updated();
   const pos=await positions();
   await edit();await p.fill('#edNote','Đã sửa ghi chú');await p.fill('#death','2012');await submit();
   await check(['1938 – 2012','Đã sửa ghi chú'],['2010','Ghi chú mới']);
   await press('#commit');await p.reload();
   await check(['1938 – 2012','Đã sửa ghi chú'],['2010','Ghi chú mới']);
   assert.deepEqual(await positions(),pos);
   await p.screenshot({path:'output/ribbon-years-'+width+'.png'});
   const svg=await p.evaluate(async()=>{
    const data=PressData.capture(snapshot());
    return PressExport.svg(await PressLayout.build(data,PressLayout.defaults(data),'16/12/2026'))
   });
   assert(svg.includes('1938 – 2012')&&!svg.includes('Đã sửa ghi chú'));
   await edit();await p.fill('#birth','');await submit();
   await check(['Mất 2012'],['1938']);
   await edit();await p.fill('#death','');await p.fill('#edNote','');await submit();
   await press('#commit');await p.reload();
   await check(['Phạm Thu Hà'],['2012','1938','1936','2002','Đã sửa ghi chú']);
   await p.close();console.log(width+'px: years, notes, undo, draft, reload, positions, ribbon, SVG and clearing OK');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
