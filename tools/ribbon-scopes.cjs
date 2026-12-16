// Run after tools/ribbon.cjs. Use an isolated client and synthetic data only.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const out='output/8-doi';
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true});
 const errors=[];
 try{
  const open=async file=>{
   const p=await browser.newPage({offline:true,viewport:{width:1560,height:960}});
   p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(8000);
   await p.goto(pathToFileURL(file).href);await p.evaluate(()=>document.fonts.ready);return p
  };
  const p=await open('tmp/ribbon.html'),click=id=>p.click('#'+id);
  const download=async(selector,name)=>{
   const [d]=await Promise.all([p.waitForEvent('download'),p.click(selector)]);
   await d.saveAs(out+'/'+name)
  };
  const sizes=()=>p.evaluate(()=>[chart.ribbon.width,chart.ribbon.height]);
  // Make all six membership filters non-empty on this path.
  await p.evaluate(()=>{person(40).sex=1;person(150).sex=1;render()});
  const seed=await p.textContent('#seed');
  const before=await p.evaluate(()=>JSON.stringify(tree));
  await click('ribbonStart');assert.deepEqual(await sizes(),[280,164]);
  await p.selectOption('#ribbonSize','compact');assert.deepEqual(await sizes(),[216,112]);
  await p.selectOption('#ribbonSize','large');assert.deepEqual(await sizes(),[336,197]);
  await click('ribbonCancel');assert(await p.evaluate(()=>!dirty&&!chart.ribbon));
  await click('ribbonStart');await click('ribbonApply');
  for(const id of [10,20,40,70]){await p.evaluate(id=>select(id),id);await click('pick')}
  await p.evaluate(()=>select(110));
  await click('publish');await p.waitForSelector('#output:enabled');
  assert.equal(await p.inputValue('#prSource'),'draft');
  assert.match(await p.textContent('#sourceNote'),/ngang/);
  await p.selectOption('#pr-scope','group');await p.waitForSelector('#output:enabled');
  assert.match(await p.textContent('#sourceNote'),/ngang/);
  await p.selectOption('#pr-scope','all');
  await p.selectOption('#prSource','saved');await p.waitForSelector('#output:enabled');
  assert.equal(await p.inputValue('#prSource'),'saved');
  await click('pressClose');await click('commit');await p.reload();await p.evaluate(()=>document.fonts.ready);
  await p.evaluate(()=>select(110));await click('export');
  for(const mode of ['men','women','line','hideM','hideF','all']){
   await p.selectOption('#kind',mode);
   assert.match(await p.textContent('#formatInfo'),/Giữ dải ngang/);
   assert(await p.evaluate(()=>document.querySelectorAll('#preview [data-p]').length>0))
  }
  await click('cancel');
  const save=async(id,fmt,tag,range='path')=>{
   await click(id);if(id==='export')await p.selectOption('#range',range);
   assert.equal(await p.inputValue('#kind'),'all');
   await click(fmt+'btn');if(fmt==='pdf')await p.selectOption('#paper','A0');
   const count=await p.locator('#preview [data-p]').count();
   assert.match(await p.textContent('#formatInfo'),/Giữ dải ngang/);
   const file=tag+'.'+fmt;await download('#box button.primary',file);
   if(fmt==='pdf'){assert(fs.statSync(out+'/'+file).size>10000);return}
   const q=await open(out+'/'+file);
   assert.equal(await q.locator('[data-p]').count(),count);
   assert(await q.evaluate(()=>{
    const cards=[...document.querySelectorAll('[data-p]')].filter(g=>+g.dataset.family<=8)
     .sort((a,b)=>Number(a.dataset.family)-Number(b.dataset.family));
    const first=cards[0],last=cards.at(-1);
    return cards.length>1&&first.querySelector('rect').width.baseVal.value>=280&&
     first.transform.baseVal.getItem(0).matrix.e<last.transform.baseVal.getItem(0).matrix.e&&
     first.transform.baseVal.getItem(0).matrix.f===last.transform.baseVal.getItem(0).matrix.f
   }));
   if(fmt==='html'){
    await q.reload();await q.evaluate(()=>document.fonts.ready);
    assert(await q.evaluate(()=>!!chart.ribbon&&!tree.some(t=>t.id===12)));
    await q.click('#visibleSave');assert.match(await q.textContent('#formatInfo'),/Giữ dải ngang/)
   }
   await q.close()
  };
  for(const fmt of ['pdf','html','svg'])await save('export',fmt,'tat-ca-theo-chi');
  await click('isolate');assert.deepEqual(await sizes(),[280,164]);
  await save('visibleSave','html','nhanh-dang-xem');await click('reset');
  await p.evaluate(()=>select(40));await save('export','svg','tu-doi-bon','down');
  await p.evaluate(()=>select(110));await click('export');await p.selectOption('#range','down');
  assert.doesNotMatch(await p.textContent('#formatInfo'),/Giữ dải ngang/);await click('cancel');
  const report=await p.evaluate(async()=>{
   const data=PressData.capture(saved),base=PressLayout.defaults(data),out={};
   for(const scope of ['all','branch','path','levels','group']){
    const config={...base,scope,root:scope==='branch'?4:11,from:2,to:7,group:[1,2,4,7]};
    const s=await PressLayout.build(data,config,'16/12/2026');
    const early=s.members.filter(m=>m.family<=8).sort((a,b)=>a.family-b.family);
    out[scope]=early.length>1&&early.every(m=>m.w===280&&m.h===164&&m.y===early[0].y)&&early.at(-1).x>early[0].x
   }
   const old=JSON.parse(saved);old[2].ribbon.size='compact';
   const legacy=JSON.parse(PressData.pack(PressData.capture(JSON.stringify(old)),base));delete legacy.data.state[2].ribbon.size;
   out.legacy=PressData.unpack(JSON.stringify(legacy)).data.state[2].ribbon.size==='compact';
   legacy.data.positions[1][0]+=10;try{PressData.unpack(JSON.stringify(legacy))}catch(e){out.validation=e.message.includes('Tọa độ')}
   return out
  });
  console.log(report);assert(Object.values(report).every(Boolean)&&report.validation);
  await click('ribbonStart');await p.selectOption('#ribbonSize','large');await click('ribbonApply');await click('commit');
  await p.reload();assert.deepEqual(await sizes(),[336,197]);await p.evaluate(()=>select(110));
  await save('export','html','o-rat-lon');
  assert.equal(await p.textContent('#seed'),seed);
  assert.equal(await p.evaluate(()=>JSON.stringify(tree)),before);
  assert.deepEqual(errors,[]);console.log('All filters, full membership exports, isolated and partial branches, source, sizes, persistence OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
