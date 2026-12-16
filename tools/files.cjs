const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,args:['--enable-precise-memory-info']});
try{
 const p=await browser.newPage({viewport:{width:1420,height:960},offline:true});
 p.on('pageerror',e=>console.error(e));p.setDefaultTimeout(12000);
 await p.goto(pathToFileURL(path.resolve('output/preview.html')).href);
 await p.click('#publish');await p.waitForSelector('#output:enabled');await p.evaluate(()=>document.fonts.ready);
 await p.screenshot({path:'output/preview.png'});
 const get=async (file,options={},kind='normal')=>{
 const [download,report]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.evaluate(async({file,options,kind})=>{
 const before=snapshot(),start=performance.now(),ram=performance.memory?.usedJSHeapSize;
 let a=JSON.parse(before);
 if(kind==='big'){
 a[0]=Array.from({length:1023},(_,i)=>({id:i,up:i===0?null:Math.floor((i-1)/2),level:Math.floor(Math.log2(i+1))+1,members:[{id:i,name:'Đinh Mẫu '+i,sex:0,note:''}]}));a[1]=0
 }
 if(kind==='photo'){
 const cv=document.createElement('canvas');cv.width=48;cv.height=55;cv.getContext('2d').fillRect(0,0,48,55);a[0][0].members[0].photo=cv.toDataURL('image/jpeg')
 }
 const data=PressData.capture(JSON.stringify(a)),c={...PressLayout.defaults(data),...options,format:file.split('.').at(-1)};
 const sheet=await PressLayout.build(data,c,new Date().toLocaleDateString('vi-VN'));
 const blob=await PressExport.file(sheet,data);
 if(before!==snapshot())throw Error('mutated source');
 PressExport.download(blob,file.split('/').at(-1));
 return {file,bytes:blob.size,ms:Math.round(performance.now()-start),nodes:sheet.members.length,edges:sheet.edges.length,mb:[ram,performance.memory?.usedJSHeapSize].map(n=>Math.round(n/1048576)),warnings:sheet.warnings.slice(0,3),pages:sheet.pages.length}
 },{file,options,kind})]);
 await download.saveAs(file);console.log(JSON.stringify(report));reports.push(report)
 };
 const reports=[];
 await get('output/pdf/A0.pdf');
 for(const [width,height] of [[2000,1200],[3000,1500]])await get('output/pdf/'+width+'mm.pdf',{preset:'custom',width,height});
 await get('output/gia-pha.svg');await get('output/gia-pha.json');
 await get('output/pdf/outline.pdf',{outline:true});
 const themes=await p.evaluate(()=>PressLayout.themes);
 for(const [theme,tag] of [['Trang nghiêm','trang-nghiem'],['Tinh giản','tinh-gian'],['Thư tịch','thu-tich']]){
 const [bg,ink,edge,inner]=themes[theme];await get('output/pdf/'+tag+'.pdf',{theme,bg,ink,edge,inner})
 }
 const papers=await p.evaluate(()=>PressLayout.papers);
 for(const [preset,[width,height]] of Object.entries(papers))for(const portrait of [false,true]){
 await get('tmp/'+preset+'-'+Number(portrait)+'.pdf',{width,height,preset,portrait,bleed:portrait?5:0})
 }
 await get('output/pdf/ghep-A4.pdf',{layout:'tile',width:297,height:210,preset:'A4',bleed:3});
 await get('tmp/photo.pdf',{photo:true},'photo');
 await get('tmp/large.pdf',{},'big');
 for(const ppi of [150,300,600])await get(ppi===300?'output/A4-300.png':'tmp/'+ppi+'.png',{width:297,height:210,preset:'A4',ppi});
 await p.goto(pathToFileURL(path.resolve('output/gia-pha.svg')).href);
 assert.equal(await p.locator('text').count(),37);assert.equal(await p.locator('parsererror').count(),0);
 await p.evaluate(()=>document.fonts.ready);assert(await p.evaluate(()=>[...document.fonts].every(f=>f.status==='loaded')&&document.fonts.size===3));
 fs.writeFileSync('output/metrics.json',JSON.stringify(reports,null,2));
}finally{await browser.close()}
})()
