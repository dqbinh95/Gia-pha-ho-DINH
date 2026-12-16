// Bundle the actual app with a synthetic tree, never the repository data.
const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const people=[
 [null,1,'Đinh Minh Khôi','Vũ Ngọc Liên'],
 [0,2,'Đinh Trường An','Lê Cẩm Tú'],
 [0,2,'Đinh Ánh Dương'],
 [0,2,'Đinh Hoàng Phúc','Phạm Thu Hà'],
 [1,3,'Đinh Bảo Châu'],[1,3,'Đinh Khánh Vân'],[2,3,'Đinh Tường Vy'],
 [3,3,'Đinh Đức Thắng'],[3,3,'Đinh Quỳnh Hương'],
 [4,4,'Đinh Nhã Uyên'],[5,4,'Đinh Ha\u0309i Đăng'],[6,4,'Đinh Thảo Nguyên'],[7,4,'Đinh Gia Hân'],[8,4,'Đinh Nhật Minh']
];
const fixture=people.map(([up,level,...names],id)=>({id,up,level,parentPerson:up===null?undefined:up*10,
 members:names.map((name,i)=>({id:id*10+i,name,sex:i||+(id%3===2),birth:1900+29*(level-1)+2*(id%4)+i,death:level===1?1981+i:undefined,note:'',lineage:!i}))}));
const html=read('index.html')
 .replace(/(<script id="seed"[^>]*>)[\s\S]*?<\/script>/,(_,tag)=>tag+JSON.stringify(fixture)+'</script>')
 .replace(/<script src="(print\/[^"]+)"><\/script>/g,(_,p)=>'<script>'+read(p).replaceAll('</script','<\\/script')+'</script>')
 .replace(/<link rel="stylesheet" href="(print\/[^"]+)">/,(_,p)=>'<style>'+read(p)+'</style>')
 .replace('Đinh tộc gia phả</h1>','Đinh tộc gia phả · Mẫu thử</h1>');
fs.mkdirSync('output/pdf',{recursive:true});
fs.mkdirSync('tmp',{recursive:true});
fs.writeFileSync('output/preview.html',html);
fs.writeFileSync('tmp/fixture.json',JSON.stringify(fixture));
