// Produce an offline acceptance demo. No repository seed is copied into the bundle.
const fs=require('node:fs'),path=require('node:path');
const output='output/8-doi';
function makeFixture(){
 const a=[];
 function add(up,names,note='',xy){
 const id=a.length+1,level=up===null?1:a[up-1].level+1;
 a.push({id,up,level,parentPerson:up===null?undefined:up*10,xy,
 members:names.map((name,i)=>({id:id*10+i,name,note:i?'':note,sex:i,lineage:i===0}))});
 return id
 }
 add(null,['Đinh Nguyên An']);
 add(1,['Đinh Minh Hòa']);
 add(2,['']);
 add(3,['Đinh Đức Trường Giang']);
 add(4,['Đinh Tường Vân','Lê Ngọc Diệp']);
 add(5,[''],'Hiệu Thanh Sơn');
 add(6,['Đinh Hoài Nam']);
 add(7,['Đinh Hữu Lâm']);
 add(8,['Đinh Quang Hải','Vũ Nguyệt Minh'], '',[980,1910]);
 add(9,['Đinh Minh Sơn'],'',[335,2144]);
 add(9,['Đinh Hồng Phúc'],'',[955,2140]);
 add(9,['Đinh Bảo Châu'],'',[1550,2140]);
 add(10,['Đinh Vân Anh'],'',[160,2370]);
 add(10,['Đinh Tuấn Kiệt'],'',[475,2370]);
 add(11,['Đinh Hải Đăng'],'',[940,2376]);
 add(12,['Đinh Nhật Minh'],'',[1410,2370]);
 add(12,['Đinh Đức Anh'],'',[1720,2370]);
 a[2].offset=-18;a[2].priority=3;
 return a
}
function bundle(){
 const read=f=>fs.readFileSync(f,'utf8');
 const seed=makeFixture();
 const original=read('index.html');
 const page=original.replace(/(<script id="seed"[^>]*>)[\s\S]*?<\/script>/,(_,tag)=>tag+JSON.stringify(seed)+'</script>')
 .replace('Đinh tộc gia phả</h1>','Đinh tộc gia phả · Mẫu 11 đời</h1>');
 if(page===original||JSON.parse(page.match(/<script id="seed"[^>]*>(.*?)<\/script>/)[1]).length!==seed.length)throw Error('Fixture not installed');
 const html=page.replace(/<script src="(print\/[^"]+)"><\/script>/g,(_,file)=>'<script>'+read(file).replaceAll('</script','<\\/script')+'</script>')
 .replace(/<link rel="stylesheet" href="(print\/[^"]+)">/,(_,file)=>'<style>'+read(file)+'</style>')
 .replace(/<\/body><\/html>\s*$/,"<script>if(!dirty&&!savedTime)startRibbon(true)</script></body></html>");
 fs.mkdirSync(output,{recursive:true});
 fs.mkdirSync('tmp',{recursive:true});
 fs.writeFileSync(path.join(output,'preview.html'),html);
 fs.writeFileSync('tmp/ribbon.html',page.replaceAll('="print/','="../print/'));
}
if(require.main===module)bundle();
module.exports={makeFixture,bundle,output};
