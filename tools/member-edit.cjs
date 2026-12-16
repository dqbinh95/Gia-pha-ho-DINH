// Run after tools/preview.cjs. All edits use the synthetic sample in an offline browser.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true});
 const errors=[];
 try{
  for(const width of [1440,390,320]){
   const mobile=width<700;
   const p=await browser.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:{width,height:mobile?844:920}});
   p.setDefaultTimeout(5000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('dialog',async d=>{if(d.type()==='alert')errors.push(d.message());await d.accept()});
   const press=s=>mobile?p.tap(s):p.click(s);
   await p.goto(pathToFileURL('output/preview.html').href);
   await p.evaluate(()=>document.fonts.ready);
   const initial=await p.evaluate(()=>({tree,pos:chart.pos}));
   if(mobile){
    await p.fill('#q','thu ha');await press('#next');
   }else await press('#v [data-p="31"]');
   assert.equal(await p.evaluate(()=>sel),31);
   if(width!==320)await p.screenshot({path:'output/member-'+width+'.png'});
   if(mobile)await p.locator('.memberActions').evaluate(el=>el.scrollLeft=el.scrollWidth);
   const button=p.getByRole('button',{name:'Sửa thông tin',exact:true});
   assert.match(await button.getAttribute('title'),/Phạm Thu Hà/);
   assert(await button.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }),'Edit action must be visible before scrolling at '+width);
   await press('#editMember');
   assert.equal(await p.inputValue('#edName'),'Phạm Thu Hà');
   if(width===1440)await p.screenshot({path:'output/member-dialog.png'});
   await p.fill('#edName','Hủy sửa');await press('#cancel');
   assert.deepEqual(await p.evaluate(()=>tree),initial.tree);
   await press('#editMember');await p.fill('#edName','Phạm Hà');await press('#box button.primary');
   assert.match(await p.textContent('#who'),/Phạm Hà/);
   await press('#undo');
   assert.deepEqual(await p.evaluate(()=>tree),initial.tree);
   await press('#editMember');await p.fill('#edNote','Ghi chú mẫu');await p.fill('#edBio','Tiểu sử mẫu');
   await press('#box button.primary');
   await press('#commit');await p.reload();
   assert(await p.evaluate(()=>person(31).note==='Ghi chú mẫu'&&!dirty));
   const target=initial.tree.flatMap(f=>f.members).find(m=>m.id===31);
   Object.assign(target,{note:'Ghi chú mẫu',bio:'Tiểu sử mẫu'});
   assert.deepEqual(await p.evaluate(()=>tree),initial.tree);
   assert.deepEqual(await p.evaluate(()=>chart.pos),initial.pos);
   await press('#isolate');assert(await button.isHidden());await press('#reset');
   await press('#ribbonStart');assert(await p.evaluate(()=>$('editMember').inert));
   await press('#ribbonApply');await press('#editMember');
   assert(await p.evaluate(()=>$('edName').value===person(sel).name));
   await press('#cancel');await p.close();
   console.log(width+'px edit, cancel, undo, save, reload, positions, branch and ribbon OK');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
