'use strict';
const PressExport=(()=>{
// Adapted from the original single-sheet Type 0 PDF writer. Input is our own scene only.
function pdfFile(sheet){
 const mm=72/25.4,w=sheet.B*mm,h=sheet.D*mm,bleed=sheet.bleed*mm,enc=new TextEncoder(),bytes=s=>enc.encode(s),objs=[null],add=o=>objs.push(o)-1,stream=(meta,b)=>[bytes('<< '+meta+' /Length '+b.length+' >>\nstream\n'),b,bytes('\nendstream')];
 const fmt=n=>String(+Number(n).toFixed(10)),rgb=(hex,stroke=false)=>[1,3,5].map(k=>fmt(parseInt(hex.slice(k,k+2),16)/255)).join(' ')+(stroke?' RG':' rg');
 const cid=n=>n.toString(16).padStart(4,'0'),faces={};let cmds=[];
 const images=new Map();
 function faceFor(el){
 const key=el.getAttribute('data-face');
 if(!faces[key])faces[key]={...pressFonts[key],used:new Map(),id:'F'+(Object.keys(faces).length+1)};
 return faces[key]
 }
 function path(d){
 const a=d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g);let i=0,x=0,y=0,op;
 while(i<a.length){if(/^[a-z]$/i.test(a[i]))op=a[i++];let rel=op===op.toLowerCase(),c=op.toUpperCase();
 if(c==='Z'){cmds.push('h');continue}
 if(c==='Q'){
 const qx=+a[i++],qy=+a[i++],tx=+a[i++],ty=+a[i++];
 cmds.push([(x+2*qx)/3,(y+2*qy)/3,(tx+2*qx)/3,(ty+2*qy)/3,tx,ty].map(fmt).join(' ')+' c');x=tx;y=ty;continue}
 if(!'MLHV'.includes(c))throw Error('Đường vẽ không hỗ trợ');
 if(c!=='V')x=(rel?x:0)+Number(a[i++]);if(c!=='H')y=(rel?y:0)+Number(a[i++]);cmds.push(fmt(x)+' '+fmt(y)+(c==='M'?' m':' l'))}
 }
 function draw(el){
 const attr=k=>el.getAttribute(k),num=k=>Number(attr(k)||0),x=num('x'),y=num('y'),tag=el.localName;
 if(tag==='title')return;
 cmds.push('q');
 if(attr('data-clip'))cmds.push(attr('data-clip').split(' ').map(fmt).join(' ')+' re W n');
 if(attr('transform'))cmds.push(attr('transform').slice(7,-1).split(' ').map(fmt).join(' ')+' cm');
 if(tag==='image'){
 const src=attr('href');
 if(!images.has(src)){
 const b=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0));
 let i=2;
 while(i+9<b.length&&![192,193,194].includes(b[i+1]))i+=2+b[i+2]*256+b[i+3];
 if(i+9>=b.length)throw Error('Ảnh JPEG không hợp lệ');
 const ref=add(stream('/Type /XObject /Subtype /Image /Width '+(256*b[i+7]+b[i+8])+' /Height '+(256*b[i+5]+b[i+6])+' /BitsPerComponent 8 /ColorSpace /DeviceRGB /Filter /DCTDecode',b));
 images.set(src,{ref,key:'/I'+images.size})
 }
 cmds.push([num('width'),0,0,-num('height'),x,y+num('height')].map(fmt).join(' ')+' cm '+images.get(src).key+' Do')
 }else if(tag==='g'||tag==='svg'){for(let child of el.children)draw(child)}
 else if(tag==='text'){
 let f=faceFor(el),sz=num('font-size'),text='',advance=0;
 for(let c of el.textContent.normalize('NFC')){
 let code=c.codePointAt(0);if(!f.map[code])throw Error('Thiếu glyph PDF');
 let [gid,ww]=f.map[code];f.used.set(gid,[code,ww]);advance+=ww*sz/1000;text+=cid(gid)
 }
 let align=attr('text-anchor'),left=x-advance*(align==='middle'?.5:align==='end'?1:0),color=attr('fill')||'#503821',strong=attr('font-weight')==='700'&&!f.bold;
 cmds.push(rgb(color),rgb(color,true),'0.34 w','BT /'+f.id+' '+fmt(sz)+' Tf '+(strong?2:0)+' Tr 1 0 '+(attr('font-style')==='italic'?'.2':'0')+' -1 '+fmt(left)+' '+fmt(y)+' Tm <'+text+'> Tj ET')
 }else{
 let fill=attr('fill')&&attr('fill')!=='none',stroke=attr('stroke')&&attr('stroke')!=='none';
 if(fill)cmds.push(rgb(attr('fill')));if(stroke)cmds.push(rgb(attr('stroke'),true),(attr('stroke-width')||1)+' w');if(attr('stroke-dasharray'))cmds.push('['+attr('stroke-dasharray')+'] 0 d');
 if(tag==='rect')cmds.push([x,y,num('width'),num('height')].map(fmt).join(' ')+' re');
 if(tag==='path')path(attr('d'));
 if(tag==='circle'){let u=num('cx'),v=num('cy'),r=num('r');for(let i=0;i<20;i++)cmds.push(fmt(u+r*Math.cos(i*Math.PI/10))+' '+fmt(v+r*Math.sin(i*Math.PI/10))+(i?' l':' m'));cmds.push('h')}
 cmds.push(fill?(stroke?'B':'f'):stroke?'S':'n')
 }cmds.push('Q')
 }
 const contents=sheet.pages.map(({body})=>{
 cmds=['q',fmt(mm)+' 0 0 '+fmt(-mm)+' 0 '+fmt(h)+' cm'];
 let svg=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+body+'</svg>','image/svg+xml');if(svg.querySelector('parsererror'))throw Error('Lỗi dựng sơ đồ');draw(svg.documentElement);cmds.push('Q');
 return add(stream('',bytes(cmds.join('\n'))))
 });
 let resources=[];
 for(let f of Object.values(faces)){
 let b=Uint8Array.from(atob(f.data),c=>c.charCodeAt(0)),ff=add(stream('/Length1 '+b.length,b)),name='/'+f.name;
 let fd=add('<< /Type /FontDescriptor /FontName '+name+' /Flags 34 /FontBBox [-1200 -800 2500 1800] /ItalicAngle 0 /Ascent 1000 /Descent -350 /CapHeight 700 /StemV 90 /FontFile2 '+ff+' 0 R >>');
 let used=[...f.used].sort((a,b)=>a[0]-b[0]),cidFont=add('<< /Type /Font /Subtype /CIDFontType2 /BaseFont '+name+' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+fd+' 0 R /CIDToGIDMap /Identity /W ['+used.map(([g,[u,ww]])=>g+' ['+ww+']').join(' ')+'] >>');
 let cm='/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /DinhUnicode def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n';
 for(let i=0;i<used.length;i+=90){let a=used.slice(i,i+90);cm+=a.length+' beginbfchar\n'+a.map(([g,[u]])=>'<'+cid(g)+'> <'+cid(u)+'>').join('\n')+'\nendbfchar\n'}
 cm+='endcmap CMapName currentdict /CMap defineresource pop end end';
 let uc=add(stream('',bytes(cm))),fo=add('<< /Type /Font /Subtype /Type0 /BaseFont '+name+' /Encoding /Identity-H /DescendantFonts ['+cidFont+' 0 R] /ToUnicode '+uc+' 0 R >>');resources.push('/'+f.id+' '+fo+' 0 R')
 }
 const pages=add('');
 const xobjects=[...images.values()].map(({key,ref})=>key+' '+ref+' 0 R').join(' ');
 const media='[0 0 '+fmt(w)+' '+fmt(h)+']',trim='['+[bleed,bleed,w-bleed,h-bleed].map(fmt).join(' ')+']';
 const ids=contents.map(content=>add('<< /Type /Page /Parent '+pages+' 0 R /MediaBox '+media+' /TrimBox '+trim+' /BleedBox '+media+' /Resources << /XObject << '+xobjects+' >> /Font << '+resources.join(' ')+' >> >> /Contents '+content+' 0 R >>'));
 objs[pages]='<< /Type /Pages /Count '+ids.length+' /Kids ['+ids.map(id=>id+' 0 R').join(' ')+'] >>';
 const cat=add('<< /Type /Catalog /Pages '+pages+' 0 R >>');
 let chunks=[],offset=0,put=v=>{let b=typeof v==='string'?bytes(v):v;chunks.push(b);offset+=b.length},refs=['0000000000 65535 f '];put('%PDF-1.7\n%Đinh\n');
 for(let i=1;i<objs.length;i++){refs.push(String(offset).padStart(10,'0')+' 00000 n ');put(i+' 0 obj\n');if(Array.isArray(objs[i]))objs[i].forEach(put);else put(objs[i]);put('\nendobj\n')}
 put('xref\n0 '+objs.length+'\n'+refs.join('\n')+'\ntrailer\n<< /Size '+objs.length+' /Root '+cat+' 0 R >>\nstartxref\n'+offset+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'})
}


 function svg(sheet,page=0,guides=false){
 const {B,D,bleed,m,w,h,config,used}=sheet,{body,clip}=sheet.pages[page];
 const style=config.outline?'':used.map(k=>{
 const f=pressFonts[k];return '@font-face{font-family:'+f.name+';src:url(data:font/ttf;base64,'+f.data+') format("truetype")}'
 }).join('')+'text{font-kerning:none;font-variant-ligatures:none}';
 const guide=(d,col)=>'<rect x="'+d+'" y="'+d+'" width="'+(B-2*d)+'" height="'+(D-2*d)+'" fill="none" stroke="'+col+'" stroke-dasharray="5 3" stroke-width="1.5" vector-effect="non-scaling-stroke"/>';
 const license=config.outline?'':'<metadata>'+esc([...new Set(used.map(k=>pressFonts[k].license))].join('\n'))+'</metadata>';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+B+'mm" height="'+D+'mm" viewBox="0 0 '+B+' '+D+'">'+license+'<defs><style>'+style+'</style><clipPath id="window">'+PressLayout.rect(...clip,'#000000')+'</clipPath></defs>'+body+(guides?guide(bleed+m,'#0c978c')+(bleed?guide(bleed,'#dc524b'):''):'')+'</svg>'
 }
 function density(bytes,ppi){
 // Canvas defaults to 96 dpi. Replace its pHYs chunk without recompressing the image.
 const chunk=new Uint8Array(21),view=new DataView(chunk.buffer);
 view.setUint32(0,9);chunk.set([112,72,89,115],4);
 for(const n of [8,12])view.setUint32(n,Math.round(ppi/.0254));
 chunk[16]=1;let crc=-1;
 for(const b of chunk.slice(4,17)){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 view.setUint32(17,~crc);
 const chunks=[bytes.slice(0,33),chunk],raw=new DataView(bytes);
 for(let i=33;i<bytes.byteLength;){const end=i+raw.getUint32(i)+12;if(raw.getUint32(i+4)!==0x70485973)chunks.push(new Uint8Array(bytes,i,end-i));i=end}
 return new Blob(chunks,{type:'image/png'})
 }
 async function png(sheet){
 const img=new Image(),cv=document.createElement('canvas');
 [cv.width,cv.height]=sheet.pixels;
 img.src=URL.createObjectURL(new Blob([svg(sheet)],{type:'image/svg+xml'}));
 try{
 await img.decode();
 const ctx=cv.getContext('2d');if(!ctx)throw Error('Thiếu bộ nhớ canvas');
 ctx.drawImage(img,0,0,cv.width,cv.height);
 const blob=await new Promise(resolve=>cv.toBlob(resolve));
 if(!blob)throw Error('Không đủ bộ nhớ. Chọn PDF hoặc giảm PPI.');
 return density(await blob.arrayBuffer(),sheet.config.ppi)
 }finally{URL.revokeObjectURL(img.src);cv.width=cv.height=0}
 }
 async function file(sheet,data){
 switch(sheet.config.format){
 case 'pdf':return pdfFile(sheet);
 case 'svg':return new Blob([svg(sheet)],{type:'image/svg+xml;charset=utf-8'});
 case 'png':return png(sheet);
 case 'json':return new Blob([PressData.pack(data,sheet.config)],{type:'application/json'})
 }
 }
 function download(blob,name){
 const el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download=name;
 document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(el.href),30000)
 }
 return {file,svg,download}
})();
