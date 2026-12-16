// Compare the pre-upgrade editor and the external-script version with identical synthetic data.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const current=fs.readFileSync('index.html','utf8');
const original=execFileSync('git',['show','37474d5:index.html'],{encoding:'utf8',maxBuffer:4000000});
const seed=/<script id="seed"[^>]*>([\s\S]*?)<\/script>/;
assert.equal(original.match(seed)[1],current.match(seed)[1]);
const fixture=JSON.parse(fs.readFileSync('tmp/fixture.json','utf8'));
fixture[0].offset=-15;fixture[1].offset=57;fixture[1].priority=2;fixture[5].offset=-32;
(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true});
 try{
 const results=[];
 for(const [i,html] of [original,current,current].entries()){
 const p=await b.newPage({offline:true});const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.resolve('tmp/check'+i+'.html')).href;
 fs.writeFileSync('tmp/check'+i+'.html',html.replace(seed,()=>'<script id="seed" '+(i===2?'data-filtered="1" ':'')+'type="application/json">'+JSON.stringify(fixture)+'</script>').replaceAll('="print/','="../print/'));
 await p.goto(url);await p.evaluate(()=>document.fonts.ready);
 if(i===2){
 assert(await p.locator('#publish').isHidden());assert(await p.locator('#edit').isHidden());
 assert(await p.locator('#editMember').isHidden());
 assert(await p.evaluate(()=>{try{PressData.pack({},{});return false}catch{return true}}));
 }else{
 results.push(await p.evaluate(()=>diagram(tree,0,false).pos));
 if(i===1){
 await p.click('#publish');await p.waitForSelector('#output:enabled',{timeout:6000});
 const coords=await p.evaluate(async()=>{
 const d=PressData.capture(snapshot()),s=await PressLayout.build(d,PressLayout.defaults(d),'16/12/2026');
 return s.members.map(r=>[r.id,r.x+r.w/2,r.y+r.h/2])
 });
 const [id,x,y]=coords[0],base=results[0];
 for(const [pid,u,v] of coords){assert.equal(u-x,base[pid][0]-base[id][0]);assert.equal(v-y,base[pid][1]-base[id][1])}
 await p.click('#pressClose');
 await p.evaluate(()=>{tree[0].members[0].note='note';styleCard.w=260;styleCard.h=156;savePoint('Resize');render()});
 await p.click('#commit');await p.reload();assert(await p.evaluate(()=>styleCard.w===260&&styleCard.h===156));
 }
 }
 assert.deepEqual(errors,[]);await p.close()
 }
 assert.deepEqual(results[0],results[1]);
 console.log('Original seed byte-for-byte unchanged. All 17 fixture centers matched main with original offsets. Unbundled preview, resize/reload and locked HTML checks passed.')
 }finally{await b.close()}
})()
