'use strict';
const pressFonts={};
let loadingFonts;
async function loadPressFonts(){
 const bytes=Uint8Array.from(atob(pressFontPack),c=>c.charCodeAt(0));
 const decoded=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
 Object.assign(pressFonts,await new Response(decoded).json())
}
const PressLayout=(()=>{
 const {check,color}=PressData;
 const papers={A4:[297,210],A3:[420,297],A2:[594,420],A1:[841,594],A0:[1189,841],'1.5 m':[1500,1000],'2 m':[2000,1200],'3 m':[3000,1500]};
 const themes={
 'Cổ truyền':['#fcf8ed','#742822','#96723f','#ceb88d'],
 'Trang nghiêm':['#641f25','#f9df9c','#d5af64','#ae8045'],
 'Tinh giản':['#ffffff','#272727','#909090','#cbcbcb'],
 'Thư tịch':['#f0e3c9','#523725','#987a53','#c4ac82']};
 const faces={C:'Cormorant Garamond',P:'Playfair Display',E:'EB Garamond',N:'Noto Serif'};
 const choices={format:['pdf','svg','png','json'],scope:['all','path','branch','levels','group'],preset:[...Object.keys(papers),'custom'],layout:['fit','actual','tile'],theme:Object.keys(themes),frame:['double','single','none'],ppi:[150,300,600],bleed:[0,3,5,10]};
 const roles=['title','name','info'];
 for(const k of roles){choices[k+'Face']=Object.keys(faces);choices[k+'Weight']=[500,600,700]}
 function defaults(data){
 const [a,id,style={size:20}]=data.state;
 return {format:'pdf',preset:'A0',width:1189,height:841,portrait:false,margin:20,bleed:0,layout:'fit',overlap:10,minPt:10,ppi:300,foldRibbon:false,
 theme:'Cổ truyền',bg:'#fcf8ed',ink:'#742822',edge:'#96723f',inner:'#ceb88d',line:2,frame:'double',ornament:true,paper:true,
 title:'GIA PHẢ',subtitle:'Dòng họ Đinh',titleSize:42,nameSize:style.size,infoSize:typeFor(style,'note').px,titleFace:'C',nameFace:'P',infoFace:'E',titleWeight:600,nameWeight:600,infoWeight:500,
 names:true,levels:true,years:true,date:true,photo:false,bio:false,mark:false,outline:false,footer:'',scope:'all',root:a.find(t=>t.members.some(p=>p.id===id)).id,from:Math.min(...a.map(t=>t.level)),to:Math.max(...a.map(t=>t.level)),group:[]}
 }
 function validate(c){
 const ref=defaults({state:[[{level:1,id:1,members:[{id:1}]}],1]});
 check(c&&Object.keys(c).length===Object.keys(ref).length&&Object.keys(ref).every(k=>typeof c[k]===typeof ref[k]&&(typeof c[k]!=='number'||Number.isFinite(c[k]))&&(typeof c[k]!=='string'||c[k].length<=150&&!/[\u0000-\u001f]/.test(c[k]))),'Cấu hình không hợp lệ');
 for(const [k,v] of Object.entries(choices))check(v.includes(c[k]),'Tùy chọn sai: '+k);
 check(Array.isArray(c.group)&&c.group.length<=5000&&c.group.every(Number.isSafeInteger)&&Number.isSafeInteger(c.root),'Sai nhóm');
 check([c.bg,c.ink,c.edge,c.inner].every(color),'Sai mã màu');
 check(c.line>=.2&&c.line<=12&&roles.every(k=>c[k+'Size']>=6&&c[k+'Size']<=100)&&c.minPt>0&&c.minPt<=200,'Kiểm tra độ dày nét, cỡ chữ và ngưỡng cảnh báo');
 check(c.margin>=0&&c.overlap>=0&&c.width>0&&c.height>0&&Math.max(c.width,c.height)+2*c.bleed<=5050,'Khổ dương, tối đa 5.050 mm kể cả tràn lề');
 check(Math.min(c.width,c.height)-2*c.margin>30,'Lề quá lớn hoặc giấy quá nhỏ');
 check(c.layout!=='tile'||(c.overlap>=1&&c.overlap<Math.min(c.width,c.height)-2*c.margin-15&&c.format==='pdf'),'Chia trang cần PDF và vùng ghép hợp lệ');
 check(c.format!=='json'||(PressData.local()&&c.scope==='all'),'JSON đầy đủ chỉ dành cho toàn cây trên máy có quyền sửa')
 }
 async function photos(a,enabled){
 const result=new Map();if(!enabled)return result;
 let total=0;
 for(const p of a.flatMap(t=>t.members))if(p.photo){
 total+=p.photo.length;check(total<16000000,'Quá nhiều ảnh');
 // Reject excessive JPEG dimensions before allocating a decoded bitmap.
 const bytes=atob(p.photo.split(',')[1]),u=i=>bytes.charCodeAt(i)*256+bytes.charCodeAt(i+1);
 let i=2;
 while(i+9<bytes.length&&![192,193,194].includes(bytes.charCodeAt(i+1)))i+=2+u(i+2);
 check(i+9<bytes.length&&u(i+5)<=720&&u(i+7)<=720,'Sai kích thước JPEG #'+p.id);
 const img=new Image();img.src=p.photo;
 try{await img.decode()}catch{throw Error('Không đọc được ảnh #'+p.id)}
 check(img.width<=720&&img.height<=720,'Ảnh quá lớn #'+p.id);
 const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;
 cv.getContext('2d').drawImage(img,0,0);
 result.set(p.id,{src:cv.toDataURL('image/jpeg',.94),w:img.width,h:img.height})
 }
 return result
 }
 const rect=(x,y,w,h,fill,stroke='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const path=(d,c,w)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
 const transform=(x,y,s=1,v=s)=>'matrix('+[s,0,0,v,x,y].join(' ')+')';
 function typesetter(c,warnings,used){
 return (raw,k,size,x,y,max,who)=>{
 const text=raw.normalize('NFC').replace(/\s+/g,' ').trim();if(!text)return {html:'',px:Infinity};
 let key=c[k+'Face']+c[k+'Weight'],f=pressFonts[key];
 if(!f||[...text].some(ch=>!f.map[ch.codePointAt(0)])){
 key='N'+c[k+'Weight'];f=pressFonts[key];warnings.add('Dùng Noto Serif · '+who)
 }
 const chars=[...text].map(ch=>{
 const glyph=f?.map[ch.codePointAt(0)];check(glyph,'Thiếu ký tự “'+ch+'” · '+who);return glyph
 });
 used.add(key);
 const advance=chars.reduce((sum,g)=>sum+g[1],0)/1000,px=Math.min(size,max/(advance+.15));
 check(px>0&&Number.isFinite(px),'Tràn chữ · '+who);
 if(px<size*.72)warnings.add('Chữ phải thu nhỏ · '+who);
 let left=x-advance*px/2,html='';
 if(c.outline){
 for(const [gid,width,d] of chars){
 if(d)html+='<path transform="'+transform(left,y,px/f.units,-px/f.units)+'" fill="'+c.ink+'" d="'+d+'"/>';
 left+=width*px/1000
 }
 }else html='<text font-family="'+f.name+'" data-face="'+key+'" font-size="'+px+'" fill="'+c.ink+'" x="'+left+'" y="'+y+'">'+esc(text)+'</text>';
 return {html,px}
 }
 }
 function years(p){
 if(p.birth||p.death)return memberDetails(p).years;
 const m=p.note.match(/^\s*(?:sinh(?: năm)?\s*:?\s*)?(\d{4})(?:\s*[-–—]\s*(\d{4}))?\s*$/i);
 return m?m.slice(1).filter(Boolean).join(' – '):''
 }
 const sensitive=s=>/@|(?:\d[\s.+-]*){8}|địa chỉ|điện thoại|https?:|www\.|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}/i.test(s);
 async function build(data,c,stamp){
 validate(c);
 try{await (loadingFonts??=loadPressFonts())}catch{loadingFonts=null;throw Error('Không đọc được bộ phông. Hãy mở bản đầy đủ trong trình duyệt mới.')}
 const {a,above,below}=PressData.limit(data,c),[all,,st]=data.state;
 const horizontal=st.ribbon?.active&&a.some(t=>t.level<=8);
 const band=horizontal?ribbonPlan(all,st,geometry(all,st,data.balanced),c.foldRibbon,data.balanced?st.views?.['h:all:all']:{}):null;
 const colors=band?branchColors(all,all,st):null;
 const branchInk=t=>colors&&t.level>=(st.lines?.start??lineDefaults.start)?colors.get(t.id):c.edge;
 const pics=await photos(a,c.photo),warnings=new Set(),used=new Set(),text=typesetter(c,warnings,used);
 const blocks=[],links=[],members=[],edges=[],cuts=[],lines=[],notes=[];
 const pos=band?.positions||data.positions,by=new Map(a.map(t=>[t.id,t])),parents=new Set(a.map(t=>t.up));
 let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity,minName=Infinity,minText=Infinity;
 const bounds=(x,y)=>{xmin=Math.min(x,xmin);xmax=Math.max(x,xmax);ymin=Math.min(y,ymin);ymax=Math.max(y,ymax)};
 const emit=(...args)=>{const run=text(...args);minText=Math.min(minText,run.px);if(args[1]==='name')minName=Math.min(minName,run.px);return run.html};
 const bg=c.paper?c.bg:'#ffffff';
 if(c.outline)warnings.add('Chữ đã chuyển thành đường nét, không tìm kiếm hoặc chọn được.');
 if(c.bio||c.photo)warnings.add('Đang bật thông tin cá nhân. Kiểm tra quyền chia sẻ.');
 if(!c.names)warnings.add('Đang ẩn họ tên.');
 if(!c.paper&&c.theme==='Trang nghiêm')warnings.add('Nên đổi màu chữ tối trên giấy trắng.');
 if(c.format==='json')warnings.add('JSON chứa toàn bộ dữ liệu riêng tư, kể cả ghi chú và ảnh.');
 if([c.title,c.subtitle,c.footer].some(sensitive))warnings.add('Kiểm tra thông tin riêng tư ở tiêu đề hoặc chân trang.');
 const connect=(x,y,u,v,t)=>{
 const mid=(y+v)/2;
 const id=t.id;
 links.push(path('M'+x+' '+y+' V'+mid+' H'+u+' V'+v,branchInk(t),c.line));
 lines.push([x,y,x,mid,id],[x,mid,u,mid,id],[u,mid,u,v,id])
 };
 for(const t of a){
 const compact=!!band&&t.level<=8;
 const {w:W,h:H}=band?.boxes[t.id]||st;
 const [cx,cy]=pos[t.id],y=cy-H/2,own=t.members.length*(W+20)-20;
 if(!compact&&t.members.length%2===0){
 if(by.has(t.up)||above.has(t.id))links.push(path('M'+cx+' '+y+' V'+cy,c.edge,c.line));
 if(parents.has(t.id)||below.has(t.id))links.push(path('M'+cx+' '+cy+' V'+(cy+H/2),c.edge,c.line))
 }
 if(by.has(t.up)){
 const route=band?.routes[t.id];
 edges.push([t.up,t.id,t.parentPerson]);
 if(route){
 links.push(path(ribbonLink(route),branchInk(t),c.line));
 route.forEach(([x,y],i)=>{
 bounds(x,y);if(i)lines.push([...route[i-1],x,y,t.id])
 })
 }else{
 const [px,py]=pos[t.up];connect(px,py+H/2,cx,y,t);
 if(py+H/2>=y)warnings.add('Con không nằm dưới cha mẹ · #'+t.id)
 }
 }
 for(const [set,dir] of [[above,-1],[below,1]])if(set.has(t.id)){
 if(compact&&(dir<0||t.level<8)){
 const sx=cx+dir*own/2,ex=sx+dir*14;
 links.push(path('M'+sx+' '+cy+' H'+ex+' M'+(ex-dir*5)+' '+(cy-5)+' L'+ex+' '+cy+' L'+(ex-dir*5)+' '+(cy+5),c.edge,c.line));
 bounds(ex,cy);cuts.push(t.id);continue
 }
 const sy=cy+dir*H/2,ey=sy+dir*20;
 links.push(path('M'+cx+' '+sy+' V'+ey+' M'+(cx-5)+' '+(ey-dir*5)+' L'+cx+' '+ey+' L'+(cx+5)+' '+(ey-dir*5),c.edge,c.line));
 bounds(cx,ey);cuts.push(t.id)
 }
 for(const [i,p] of t.members.entries()){
 const x=cx-own/2+i*(W+20),mid=x+W/2,who='#'+p.id;
 bounds(x,y);bounds(x+W,y+H);
 members.push({id:p.id,x,y,w:W,h:H,family:t.id});
 if(i)links.push(path('M'+(x-20)+' '+cy+' H'+x,c.edge,c.line));
 let s=rect(x,y,W,H,bg,c.frame==='none'?'none':branchInk(t),2);
 if(c.frame==='double')s+=rect(x+6,y+6,W-12,H-12,'none',c.inner,1);
 const photo=pics.get(p.id),pw=photo?Math.min(W*.25,H*.55):0,tx=mid+(pw?pw/2+3:0),tw=W-32-(pw?pw+6:0);
 if(photo){
 const k=pw/Math.max(photo.w,photo.h),w=photo.w*k,h=photo.h*k;
 s+='<image x="'+(x+13+(pw-w)/2)+'" y="'+(cy-h/2)+'" width="'+w+'" height="'+h+'" href="'+photo.src+'"/>';
 notes.push([p.id,k])
 }
 const rawName=compact?ribbonName(p):label(p);
 const name=sensitive(rawName)?'Đã ẩn thông tin':rawName,info=[c.levels?'Đời '+t.level:'',c.years?years(p):''].filter(Boolean).join('  ·  ');
 if(compact&&c.names&&rawName===memberDetails(p).note)warnings.add('Dùng ghi chú làm tên hiển thị · '+who+' · kiểm tra trước khi chia sẻ.');
 if(!p.name)warnings.add('Ô chưa có tên '+who);
 if(c.names&&sensitive(rawName))warnings.add('Ẩn tên có thông tin riêng tư '+who);
 if(c.bio&&sensitive(p.bio||''))warnings.add('Kiểm tra thông tin riêng tư '+who);
 if(c.years&&!years(p)&&/\d{4}/.test(p.note))warnings.add('Chưa xác định năm từ ghi chú '+who);
 const runs=[];
 if(info)runs.push([info,'info',c.infoSize]);
 if(c.names)for(const line of compact?ribbonRows(name):[name])runs.push([line,'name',c.nameSize]);
 if(c.bio&&p.bio)runs.push([p.bio,'info',c.infoSize]);
 if(compact)for(const run of runs)run[2]=Math.min(100,run[2]*ribbonFontScale(st));
 const heights=runs.map(r=>r[2]*1.65),sum=heights.reduce((a,b)=>a+b,0),fit=Math.min(1,(H-26)/sum);
 let top=cy-sum*fit/2;
 for(const [j,[str,key,sz]] of runs.entries()){
 const px=sz*fit;
 s+=emit(str,key,px,tx,top+px*1.16,tw,who);top+=heights[j]*fit;
 if(j===0&&info&&runs.length>1&&c.ornament)s+=path('M'+(tx-tw*.28)+' '+top+' H'+(tx-4)+' M'+(tx+4)+' '+top+' H'+(tx+tw*.28)+' M'+tx+' '+(top-2.6)+' l2.6 2.6 -2.6 2.6 -2.6 -2.6 Z',c.inner,1)
 }
 if(!runs.length&&!photo)throw Error('Ô trống '+who+' · bật lại trường hiển thị');
 blocks.push(s)
 }
 }
 // Sweep by left edge for collisions. Test the three segments of each parent link.
 const sorted=[...members].sort((a,b)=>a.x-b.x);
 for(const [i,b] of sorted.entries()){
 for(let j=i+1;j<sorted.length&&sorted[j].x<b.x+b.w;j++){
 const d=sorted[j];check(b.y+b.h<=d.y||d.y+d.h<=b.y,'Chồng khung #'+b.id+' và #'+d.id)
 }}
 for(const [x,y,u,v,id] of lines){
 const l=Math.min(x,u),r=Math.max(x,u),t=Math.min(y,v),b=Math.max(y,v);
 for(const box of sorted){
 if(box.x>=r)break;
 if(box.x+box.w>l&&box.y<b&&box.y+box.h>t)warnings.add('Đường nối gia đình #'+id+' cắt ô #'+box.id)
 }}
 const width=Math.max(500,xmax-xmin+64),factor=Math.max(1,Math.min(6,width/1500)),head=(c.titleSize*1.65+70)*factor;
 const height=ymax-ymin+head+44+52*factor;
 const hdr=emit(c.title,'title',c.titleSize*factor,width/2,(c.titleSize*1.2+12)*factor,width-50,'tiêu đề')+
 emit(c.subtitle,'title',26*factor,width/2,head-24*factor,width-50,'dòng họ');
 const flourish=c.ornament?[-1,1].map(dir=>{
 const x=width/2,y=head-2*factor;
 return '<g transform="'+transform(x,y,dir*factor,factor)+'">'+path('M0 0 l7 -5 7 5 -7 5 Z M14 0 H125 M21 0 Q30 -14 42 0 Q54 12 64 0 M37 0 Q44 -8 51 0 M71 0 l5 -4 5 4 -5 4 Z',c.edge,1.3)+'</g>'
 }).join(''):'';
 const footer=[c.mark?'BẢN THAM KHẢO':'',c.date?'Cập nhật '+stamp:'',c.footer].filter(Boolean).join(' · ');
 const scene=hdr+flourish+'<g transform="'+transform((width-xmax-xmin)/2,head+22-ymin)+'">'+links.join('')+blocks.join('')+'</g>'+
 emit(footer,'info',16*factor,width/2,height-23*factor,width-48,'chân trang');
 const [w,h]=c.portrait?[c.height,c.width]:[c.width,c.height],bleed=c.bleed,m=c.margin,B=w+2*bleed,D=h+2*bleed;
 const tile=c.layout==='tile',aw=w-2*m-8,ah=h-2*m-(tile?15:8);
 const fit=Math.min(aw/width,ah/height),k=c.layout==='fit'?fit:25.4/96;
 check(tile||k<=fit+1e-9,'Tràn khổ ở tỷ lệ 1:1. Chọn vừa trang hoặc chia trang.');
 const count=(n,space)=>tile?1+Math.ceil(Math.max(0,n*k-space)/(space-c.overlap)):1;
 const cols=count(width,aw),rows=count(height,ah);
 check(cols*rows<=120&&cols*rows*scene.length<75000000,'Quá nhiều trang. Chọn giấy lớn hơn hoặc thu hẹp nhánh.');
 const namePt=minName*k*72/25.4;
 if(namePt<c.minPt){
 const target=c.minPt*25.4/(minName*72);
 warnings.add('Tên dưới '+c.minPt+' pt. Gợi ý giấy ít nhất '+Math.ceil(width*target+2*m+8)+' × '+Math.ceil(height*target+2*m+8)+' mm hoặc chọn nhánh.')
 }
 for(const [id,ratio] of notes){const ppi=25.4/(ratio*k);if(ppi<300)warnings.add('Ảnh #'+id+' chỉ đạt '+Math.floor(ppi)+' PPI')}
 const pixels=[B,D].map(n=>Math.round(n*c.ppi/25.4));
 if(c.format==='png')check(Math.max(...pixels)<=16384&&pixels[0]*pixels[1]<=64000000,'PNG '+pixels.join(' × ')+' px vượt 64 MP hoặc cạnh 16.384 px. Giảm PPI, chọn giấy nhỏ hoặc PDF vector.');
 const pages=[],inset=bleed+m,ox=inset+4,oy=inset+4;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
 const x=ox+(cols===1?(aw-width*k)/2:-i*(aw-c.overlap)),y=oy+(rows===1?(ah-height*k)/2:-j*(ah-c.overlap));
 let body=c.paper?rect(0,0,B,D,c.bg):'';
 if(c.ornament){
 for(const d of [.5,1.8])body+=rect(inset+d,inset+d,w-2*(m+d),h-2*(m+d),'none',d<1?c.edge:c.inner,d<1?.55:.22);
 for(const l of [inset+2.4,B-inset-2.4])for(const t of [inset+2.4,D-inset-2.4])body+=rect(l-1.6,t-1.6,3.2,3.2,bg,c.edge,.4)+rect(l-.75,t-.75,1.5,1.5,c.edge)
 }
 const clip=[ox,oy,aw,ah];
 if(tile){
 body+=emit('Trang '+(pages.length+1)+'/'+cols*rows+'  ·  Hàng '+(j+1)+'  Cột '+(i+1)+'  ·  Ghép '+c.overlap+' mm','info',3.2,B/2,D-inset-5,aw,'số trang');
 for(const [tx,ty,sx,sy] of [[ox,oy,1,1],[ox+aw,oy,-1,1],[ox,oy+ah,1,-1],[ox+aw,oy+ah,-1,-1]])body+=path('M'+(tx+sx*3)+' '+ty+' H'+tx+' V'+(ty+sy*3),c.edge,.25)
 }
 body+='<g clip-path="url(#window)" data-clip="'+clip.join(' ')+'"><g transform="'+transform(x,y,k)+'">'+scene+'</g></g>';
 pages.push({body,clip})
 }
 return PressData.freeze({pages,B,D,w,h,m,bleed,k,used:[...used],warnings:[...warnings],namePt,minPt:minText*k*72/25.4,pixels,members,edges,cuts,people:size(a),groups:a.length,config:c})
 }
 return {papers,themes,faces,roles,choices,defaults,validate,build,photos,rect}
})();
