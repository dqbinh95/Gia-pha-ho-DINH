'use strict';
(()=>{
 if(locked)return;
 const P=PressLayout,D=PressData,E=PressExport;
 $('publish').hidden=false;
 const dlg=document.createElement('dialog');dlg.id='studio';document.body.append(dlg);
 let seq=0,timer;
 const labels=arr=>Object.fromEntries(arr.map(x=>[x,x]));
 function openStudio(){
 const savedRaw=saved,draftRaw=snapshot(),date=new Date(),stamp=date.toLocaleDateString('vi-VN');
 const raw={saved:savedRaw,draft:draftRaw};
 const changedBand=dirty&&JSON.stringify(styleCard.ribbon)!==JSON.stringify(JSON.parse(savedRaw)[2].ribbon);
 let source=changedBand?'draft':'saved',data,sheet,config,page=0,z=1,working=false;
 const capture=()=>{
 data=D.capture(raw[source],source==='draft'?printView:!savedTime&&!!$('seed').getAttribute('data-balanced'));
 const next=P.defaults(data);
 next.root=data.state[0].find(t=>t.members.some(p=>p.id===sel))?.id??next.root;
 next.group=[...picked];
 return next
 };
 try{config=capture()}catch(err){alert(err.message);return}
 const field=(key,title,items=null,extra='')=>{
 const value=config[key],type=typeof value==='boolean'?'checkbox':typeof value==='number'?'number':/^#/.test(value)&&['ink','bg','inner','edge'].includes(key)?'color':'text';
 const attr='data-key="'+key+'" id="pr-'+key+'"';
 if(type==='checkbox')return '<label class="tick"><input '+attr+' type="checkbox" '+(value?'checked':'')+'>'+title+'</label>';
 return '<label>'+title+(items?'<select '+attr+'>'+options(items,String(value))+'</select>':'<input type="'+type+'" '+attr+' '+extra+' '+(type==='number'?'step="any"':'maxlength="150"')+' value="'+esc(value)+'">')+'</label>'
 };
 const duo=(...items)=>'<div class="pair">'+items.join('')+'</div>';
 const section=(title,body,open='')=>'<details '+open+'><summary>'+title+'</summary><div>'+body+'</div></details>';
 const branches=()=>Object.fromEntries(data.state[0].map(t=>[t.id,'Đời '+t.level+' · '+esc(label(t.members[0]))+' #'+t.id]));
 const formats={pdf:'PDF vector',svg:'SVG độc lập',png:'PNG'};
 if(D.local())formats.json='JSON riêng tư';
 dlg.innerHTML='<div class="pressHead"><div><b>Xuất bản gia phả</b><small>Đinh tộc gia phả</small></div><button id="pressClose" aria-label="Đóng">Đóng ×</button></div>'+
 '<div class="workspace"><div class="settings">'+
 section('Nguồn và phạm vi',duo('<label>Nguồn<select id="prSource"><option value="saved">Bản đã lưu</option><option value="draft">Bản nháp</option></select></label>',field('format','Định dạng',formats))+
 field('scope','Phạm vi',{all:'Toàn bộ gia phả',path:'Chi · gồm đường tổ tiên',branch:'Nhánh · gồm con cháu',levels:'Khoảng số đời',group:'Vùng đã chọn · '+picked.size+' gia đình'})+field('root','Gia đình gốc',branches())+
 duo(field('from','Từ đời'),field('to','Đến đời'))+field('foldRibbon','In đời 1–8 thành hai hàng')+'<small id="sourceNote"></small>','open')+
 section('Giấy và tỷ lệ',duo(field('preset','Khổ xén',{...labels(Object.keys(P.papers)),custom:'Tùy chỉnh'}),field('layout','Bố cục',{fit:'Vừa trang',actual:'Giữ 1:1',tile:'Chia trang'}))+
 duo(field('width','Rộng (mm)'),field('height','Cao (mm)'))+
 duo(field('margin','Lề an toàn (mm)',null,'list="marginChoices"'),field('bleed','Tràn lề (mm)',labels(P.choices.bleed)))+
 '<datalist id="marginChoices">'+options(labels([10,15,20,30,50]))+'</datalist>'+
 duo(field('minPt','Cảnh báo tên (pt)'),field('overlap','Vùng ghép (mm)'),field('ppi','PPI',labels(P.choices.ppi)))+field('portrait','Xoay dọc')+'<small>1:1 quy đổi 96 px thành 25,4 mm.</small>','open')+
 section('Mẫu và màu sắc',field('theme','Mẫu in',labels(P.choices.theme))+
 duo(field('bg','Màu giấy'),field('ink','Màu chữ'),field('edge','Đường nối và khung'),field('inner','Viền phụ'),field('line','Nét nối (px)'),field('frame','Khung',{double:'Viền kép',single:'Viền đơn',none:'Không viền'}),field('ornament','Họa tiết'),field('paper','In nền')),'open')+
 section('Phông chữ và tiêu đề',field('title','Tiêu đề')+field('subtitle','Dòng họ')+field('footer','Chân trang / phiên bản')+P.roles.map((k,i)=>field(k+'Face',['Tiêu đề','Tên thành viên','Thông tin phụ'][i],P.faces)+duo(field(k+'Weight','Độ đậm',labels(P.choices[k+'Weight'])),field(k+'Size','Cỡ (px)'))).join('')+field('outline','Chuyển chữ thành đường nét'))+
 section('Thông tin hiển thị',duo(...Object.entries({names:'Họ tên',levels:'Số đời',years:'Năm sinh, mất',date:'Ngày cập nhật',photo:'Chân dung',bio:'Tiểu sử',mark:'Dấu tham khảo'}).map(([k,t])=>field(k,t)))+'<small>Ghi chú riêng chỉ dùng để đọc năm khi xác định được. Ảnh và tiểu sử lấy từ Sửa người.</small>')+
 section('Phiên bản và sao lưu','<button id="saveConfig">Lưu cấu hình</button><button id="getConfig">Nạp cấu hình</button><label>Lịch sử trên máy<select id="history"></select></label><button id="reloadFile">Tải lại tệp</button>'+(D.local()?'<button id="recover">Khôi phục phiên bản</button><label>Khôi phục từ JSON<input id="upload" type="file" accept=".json"></label>':'<small>Chỉ mở sao lưu JSON ở bản cục bộ có quyền sửa.</small>'))+
 '</div><div class="proof"><div class="pressTools"><b id="dimensions"></b><div><button id="prevPage">‹</button><span id="pageNo"></span><button id="nextPage">›</button></div><div><button id="zoomOut">−</button><button id="zoomFit">Vừa</button><button id="zoomIn">＋</button></div></div>'+
 '<div id="viewport"><div id="sheet"></div></div><div class="pressTools"><span id="stats"></span><label class="tick"><input id="guides" type="checkbox" checked>Lề an toàn</label></div>'+
 '<div id="checks" role="status"></div></div></div>'+
 '<div class="pressFoot"><span id="progress" role="status"></span><button id="recheck">Kiểm tra lại</button><button class="primary" id="output" disabled>Tải PDF vector</button></div>';
 const input=k=>$('pr-'+k),status=s=>$('progress').textContent=s;
 const set=(k,val)=>{config[k]=val;if(input(k)){if(typeof val==='boolean')input(k).checked=val;else input(k).value=val}};
 function fields(){
 const show=(k,condition)=>input(k).closest('label').hidden=!condition;
 show('root',['branch','path'].includes(config.scope));
 for(const k of ['from','to'])show(k,config.scope==='levels');
 for(const k of ['width','height'])show(k,config.preset==='custom');
 show('ppi',config.format==='png');show('overlap',config.layout==='tile');
 let band=false;
 if(data.state[2].ribbon?.active){
  try{band=D.limit(data,config).a.some(t=>t.level<=8)}catch{/* The preview reports invalid ranges and empty groups. */}
 }
 show('foldRibbon',band&&config.format!=='json');
 $('sourceNote').textContent=source==='draft'?'Nháp · không ghi vào lịch sử xuất bản.':(savedTime||'Bản gốc')+(dirty?' · Chưa gồm thay đổi đang sửa.':'');
 if(band)$('sourceNote').textContent+=' · Xếp ngang 8 đời đầu';
 else if(source==='saved'&&styleCard.ribbon?.active&&dirty)$('sourceNote').textContent+=' · Chọn Bản nháp để xem bố cục vừa áp dụng.';
 $('output').textContent='Tải '+formats[config.format]+(source==='draft'?' · nháp':'');
 }
 const zoomBy=val=>{
 if(sheet?.backupOnly)return;
 z=Math.max(.25,Math.min(64,val));
 const port=$('viewport'),s=$('sheet'),w=Math.max(1,Math.min(port.clientWidth-32,(port.clientHeight-32)*sheet.B/sheet.D));
 s.style.width=w*z+'px';s.style.height=w*z*sheet.D/sheet.B+'px'
 };
 function draw(){
 if(!sheet||sheet.backupOnly)return;
 $('pageNo').textContent=(page+1)+' / '+sheet.pages.length;
 $('prevPage').disabled=!page;$('nextPage').disabled=page===sheet.pages.length-1;
 $('sheet').innerHTML=E.svg(sheet,page,$('guides').checked);zoomBy(z)
 }
 let warnings=[];
 async function update(token){
 try{
 const current=await P.build(data,structuredClone(config),stamp);
 if(token!==seq)return;
 sheet=current;page=0;
 const s=sheet;
 $('dimensions').textContent=s.w+' × '+s.h+' mm'+(s.bleed?' + '+s.bleed+' mm tràn lề':'');
 $('stats').textContent=s.people+' người · '+s.edges.length+' liên kết đời · '+(Number.isFinite(s.namePt)?'Tên ≥ '+s.namePt.toFixed(1)+' pt · ':'')+'Chữ ≥ '+s.minPt.toFixed(1)+' pt'+(config.format==='png'?' · '+s.pixels.join(' × ')+' px':'');
 draw();
 if(!config.outline)await Promise.all(s.used.map(k=>document.fonts.load('16px '+pressFonts[k].name,'Đinh')));
 if(token!==seq)return;
 warnings=[...s.warnings];
 if(dirty)warnings.unshift(source==='draft'?'Đang xuất bản nháp chưa lưu.':'Có thay đổi chưa lưu, tệp sẽ dùng bản đã lưu.');
 if(conflict||writeFailed)warnings.unshift('Lỗi lưu hoặc xung đột trên máy.');
 if(source==='saved'&&conflict)throw Error('Tab khác đã đổi dữ liệu. Hãy tải bản nháp dự phòng và mở lại.');
 $('checks').className=warnings.length?'caution':'ok';
 $('checks').textContent=warnings.length?warnings.length+' cảnh báo\n'+warnings.join('\n'):'Đã kiểm tra bố cục, liên kết và ký tự. Hãy rà soát nội dung trước khi chia sẻ.';
 $('output').disabled=false;status(source==='draft'?'Không ghi lịch sử':'Lưu phiên bản trên máy khi tạo tệp')
 }catch(e){if(seq===token){sheet=null;$('sheet').innerHTML='';$('checks').className='problem';$('checks').textContent=e.message;status('Cần sửa trước khi tải');
 if(config.format==='json'&&D.local()&&config.scope==='all'&&!conflict){
 try{P.validate(config)}catch{return}
 warnings=['Bản in chưa hợp lệ. Chỉ sao lưu dữ liệu riêng tư.'];
 sheet={config:structuredClone(config),backupOnly:true};status(warnings[0]);$('output').disabled=false
 }
 }}
 }
 function refresh(){
 fields();clearTimeout(timer);const token=++seq;sheet=null;$('output').disabled=true;status('Đang kiểm tra…');
 $('dimensions').textContent=$('stats').textContent=$('checks').textContent='';$('sheet').innerHTML='';
 timer=setTimeout(()=>update(token),140)
 }
 function sync(){
 input('root').innerHTML=options(branches(),String(config.root));for(const [k,v] of Object.entries(config))set(k,v);refresh()
 }
 $('prSource').onchange=e=>{source=e.target.value;const base=capture();config.root=base.root;sync()};
 for(const el of dlg.querySelectorAll('[data-key]'))el.oninput=()=>{
 const k=el.dataset.key;config[k]=el.type==='checkbox'?el.checked:typeof config[k]==='number'?(el.value===''?NaN:+el.value):el.value;
 if(k==='preset'&&P.papers[config.preset]){const [w,h]=P.papers[config.preset];set('width',w);set('height',h)}
 if(k==='theme')['bg','ink','edge','inner'].forEach((a,i)=>set(a,P.themes[config.theme][i]));
 if(k==='format'&&config.format!=='pdf'&&config.layout==='tile')set('layout','fit');
 if(k==='format'&&config.format==='json')set('scope','all');
 refresh()
 };
 function run(action){return async()=>{
 if(working)return;working=true;
 dlg.querySelector('.workspace').inert=true;$('output').disabled=true;$('recheck').disabled=true;
 try{await action()}catch(e){status('Thử lại · '+e.message)}finally{working=false;dlg.querySelector('.workspace').inert=false;$('output').disabled=!sheet;$('recheck').disabled=false}
 }}
 const list=async()=>{
 const ids=await D.archive('list');
 $('history').innerHTML=ids.reverse().map(id=>'<option value="'+esc(id)+'">'+esc(new Date(id.slice(0,24)).toLocaleString('vi-VN'))+' · '+esc(id.split(' · ').slice(1).join(' · ')||'Sao lưu trước khôi phục')+'</option>').join('');
 $('reloadFile').disabled=!ids.length;if($('recover'))$('recover').disabled=!ids.length
 };
 $('output').onclick=run(async()=>{
 if(!sheet)return;
 if(warnings.length&&!confirm(warnings.slice(0,8).join('\n')+'\nĐã xem '+warnings.length+' cảnh báo và vẫn muốn tải?'))return;
 if(source==='saved'&&(conflict||localStorage.getItem(storageName)!==cacheRaw))throw Error('Bản lưu đã thay đổi');
 status('Đang tạo tệp…');
 const blob=await E.file(sheet,data),name='gia-pha-ho-dinh-'+date.getFullYear()+'-'+config.width+'x'+config.height+(source==='draft'?'-nhap':'')+'.'+config.format;
 if(source==='saved'){
 await D.archive('add',{id:D.version()+' · '+config.format.toUpperCase()+' · '+input('scope').selectedOptions[0].textContent,data,config:sheet.config,blob,name,stamp});await list()
 }
 E.download(blob,name);status(source==='saved'?'Đã lưu phiên bản và yêu cầu tải tệp.':'Đã yêu cầu tải bản nháp.')
 });
 const key=storageName+':print';
 $('saveConfig').onclick=run(()=>{P.validate(config);localStorage.setItem(key,JSON.stringify(config));status('Đã lưu cấu hình riêng')});
 $('getConfig').onclick=run(()=>{const c=JSON.parse(localStorage.getItem(key));if(c)c.foldRibbon??=false;P.validate(c);config=c;sync()});
 $('reloadFile').onclick=run(async()=>{
 const v=await D.archive('get',$('history').value);
 if(v.backup){E.download(new Blob([D.pack(v.data,v.config)],{type:'application/json'}),'sao-luu.json');return}
 E.download(v.blob,v.name);status('Đã yêu cầu tải '+v.name)
 });
 const recover=async raw=>{
 const c=await D.restore(raw);if(c){localStorage.setItem(key,JSON.stringify(c));dlg.close();$('status').textContent='Đã khôi phục thành bản nháp. Kiểm tra rồi lưu thay đổi. Cấu hình in có thể nạp lại.'}
 };
 if($('upload')){
 $('upload').onchange=run(async()=>{const f=$('upload').files[0];$('upload').value='';if(!f)return;D.check(f.size<=16000000,'Tối đa 16 MB');await recover(await f.text())});
 $('recover').onclick=run(async()=>{const v=await D.archive('get',$('history').value);await recover(D.pack(v.data,v.config))})
 }
 $('pressClose').onclick=()=>dlg.close();dlg.oncancel=e=>{if(working)e.preventDefault()};
 dlg.onclose=()=>{clearTimeout(timer);seq++;dlg.innerHTML='';window.removeEventListener('resize',draw)};
 $('recheck').onclick=refresh;$('guides').onchange=draw;
 $('nextPage').onclick=()=>{if(sheet?.pages&&page+1<sheet.pages.length){page++;draw()}};
 $('prevPage').onclick=()=>{if(sheet&&page){page--;draw()}};
 $('zoomIn').onclick=()=>sheet&&zoomBy(z*1.4);$('zoomOut').onclick=()=>sheet&&zoomBy(z/1.4);$('zoomFit').onclick=()=>sheet&&zoomBy(1);
 const port=$('viewport');let pan;
 port.onpointerdown=e=>{port.setPointerCapture(e.pointerId);pan=[e.clientX+port.scrollLeft,e.clientY+port.scrollTop]};
 port.onpointermove=e=>{if(pan&&port.hasPointerCapture(e.pointerId))port.scrollTo(pan[0]-e.clientX,pan[1]-e.clientY)};
 $('prSource').value=source;
 window.addEventListener('resize',draw);
 dlg.showModal();refresh();list().catch(()=>status('Không đọc được lịch sử trên máy.'))
 }
 $('publish').onclick=openStudio;
})();
