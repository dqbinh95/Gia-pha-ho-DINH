// Test both download dialogs and reopen the files in separate, offline sessions.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {bundle,makeFixture,output}=require('./ribbon.cjs');
bundle();
const sample=makeFixture(),out='output/filtered';
fs.mkdirSync(out,{recursive:true});
sample[2].members[0].name='Đinh Ngọc Mai';
sample[2].members[0].sex=1;
sample[5].members[0].name='Đinh Thanh Sơn';
sample[15].members[0].sex=1;
const shifts={2:[11,6],3:[4,2],4:[-6,-4]};
const html=fs.readFileSync(output+'/preview.html','utf8')
 .replace(JSON.stringify(makeFixture()),()=>JSON.stringify(sample))
 .replace('<script id="seed"',()=>'<script id="seed" data-style=\''+JSON.stringify({w:248,h:148,font:'Playfair Display',size:20,ribbon:{active:true,shifts}})+'\'')
 .replace('if(!dirty&&!savedTime)startRibbon(true)',"$('filter').value='men';$('filter').onchange();fitRibbon()");
fs.writeFileSync(out+'/preview.html',html);
const expected=sample.flatMap(t=>t.members).filter(p=>p.lineage&&p.sex===0).map(p=>p.id);
const hidden=sample.flatMap(t=>t.members).filter(p=>!expected.includes(p.id)).map(p=>p.name);
(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true}),errors=[];
 try{
  const open=async(file,mobile=false)=>{
   const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1640,height:935}});
   p.setDefaultTimeout(5500);p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(file).href);await p.evaluate(()=>document.fonts.ready);
   return p
  };
  const p=await open(out+'/preview.html');
  const check=async page=>{
   assert.deepEqual(await page.evaluate(()=>visible.map(p=>p.id).sort((a,b)=>a-b)),expected);
   assert(await page.evaluate(()=>!!chart.ribbon&&view.filter(t=>t.level<=8).every(t=>
    t.up===null||chart.centres[t.id].left>chart.centres[t.up].right)));
   assert(await page.evaluate(()=>chart.ribbon.routes[9].at(-1)[1]===chart.ribbon.positions[9][1]-styleCard.h/2));
   assert(!await page.locator('#v [data-p="30"]').count());
   assert.equal(await page.locator('#v [data-p]').count(),expected.length);
   assert(await page.isHidden('#editMember'));
   return page.evaluate(()=>chart.ribbon.positions)
  };
  const positions=await check(p);
  assert.equal(positions[2][1]-positions[1][1],6);
  assert.equal(positions[4][1]-positions[1][1],-4);
  assert.equal(positions[3][1],positions[1][1]);
  await p.click('#fit');await p.screenshot({path:out+'/screen.png'});
  const download=async(fmt,branch=false)=>{
   await p.click(branch?'#export':'#visibleSave');
   if(branch)await p.selectOption('#kind','men');
   await p.click('#'+fmt+'btn');
   if(fmt==='pdf')await p.selectOption('#paper','A0');
   assert.match(await p.textContent('#formatInfo'),/Giữ dải ngang/);
   assert.equal(await p.locator('#preview [data-p]').count(),expected.length);
   const file=out+'/'+(branch?'branch':'nam-dinh')+'.'+fmt;
   const [d]=await Promise.all([p.waitForEvent('download'),p.click('#box button.primary')]);
   await d.saveAs(file);
   if(fmt==='pdf')return;
   const raw=fs.readFileSync(file,'utf8');
   for(const name of hidden)assert(!raw.includes(name));
   const q=await open(file);
   if(fmt==='html'){
    assert(await q.evaluate(()=>locked&&$('publish').hidden&&!dirty&&!tree.some(t=>t.xy||t.offset)));
    assert.deepEqual(await check(q),positions);
    assert.deepEqual(await q.evaluate(()=>styleCard.ribbon.shifts),{2:[11,6],4:[-6,-4]});
    await q.reload();assert.deepEqual(await check(q),positions)
   }else{
    assert.equal(await q.locator('[data-p]').count(),expected.length);
    const points=await q.evaluate(()=>Array.from(document.querySelectorAll('g[data-p]'),g=>{
     const box=g.querySelector('rect'),{e,f}=g.transform.baseVal.getItem(0).matrix;
     return [+g.dataset.family,e+box.width.baseVal.value/2,f+box.height.baseVal.value/2]
    }));
    const [,x,y]=points[0],ref=positions[points[0][0]];
    for(const [id,u,v] of points)assert.deepEqual([u-x,v-y],[positions[id][0]-ref[0],positions[id][1]-ref[1]])
   }
   await q.close()
  };
  for(const fmt of ['html','svg','pdf'])await download(fmt);
  await p.selectOption('#filter','all');await p.click('#first');
  await download('html',true);
  for(const mode of ['line','women','hideM','hideF','men']){
   await p.selectOption('#filter',mode);
   assert(await p.evaluate(()=>chart.ribbon&&Object.keys(chart.pos).length===visible.length))
  }
  await p.click('#reset');
  assert.equal(await p.evaluate(()=>JSON.stringify(tree)),JSON.stringify(sample));
  assert.deepEqual(await p.evaluate(()=>styleCard.ribbon.shifts),shifts);
  assert(await p.evaluate(()=>!dirty&&!localStorage.getItem(storageName)));
  await p.click('#ribbonBack');await p.click('#ribbonApply');await p.selectOption('#filter','men');
  assert(await p.evaluate(()=>!chart.ribbon));
  const mobile=await open(out+'/preview.html',true);assert.deepEqual(await check(mobile),positions);
  await mobile.tap('#visibleSave');assert.match(await mobile.textContent('#formatInfo'),/Giữ dải ngang/);
  assert.deepEqual(errors,[]);
  console.log('Filtered preview and downloads OK:',expected.length,'visible,',hidden.length,'excluded')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
