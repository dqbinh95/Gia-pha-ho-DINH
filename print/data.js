'use strict';
const PressData=(()=>{
 const local=()=>!locked&&(['localhost','127.0.0.1','[::1]'].includes(location.hostname)||location.protocol==='file:');
 function check(test,why='Dữ liệu không hợp lệ'){if(!test)throw Error(why)}
 const num=(n,min=0,max=1e7)=>Number.isFinite(n)&&n>=min&&n<=max;
 const id=n=>Number.isSafeInteger(n)&&n>=0&&n<1e12;
 const str=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\u0000-\u0008\u000b-\u001f\ufffe\uffff]/.test(s);
 const color=c=>typeof c==='string'&&/^#[\da-f]{6}$/i.test(c);
 function keys(x,names){check(x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).every(k=>names.split(' ').includes(k)),'Có trường không hỗ trợ trong dữ liệu')}
 function validate(state,allowedFonts=fonts){
 check(Array.isArray(state)&&state.length===3);
 const [a,selected,st]=state;
 check(Array.isArray(a)&&a.length>0&&a.length<=5000&&a.filter(t=>t.up===null).length===1,'Cần đúng một gốc và tối đa 5.000 gia đình');
 keys(st,'w h font size types lines ribbon views');
 const point=v=>Array.isArray(v)&&v.length===2&&v.every(n=>num(n,-2e6,2e6));
 if(st.views!==undefined){
 check(st.views&&Object.getPrototypeOf(st.views)===Object.prototype);
 for(const [key,moves] of Object.entries(st.views)){
 check(/^[hv]:(all|men|women|line|hideM|hideF):(all|\d+)$/.test(key)&&moves&&Object.getPrototypeOf(moves)===Object.prototype,'Sai phạm vi căn vị trí');
 for(const [key,xy] of Object.entries(moves))check(id(+key)&&String(+key)===key&&point(xy),'Sai vị trí đã căn')
 }
 }
 if(st.ribbon!==undefined){
 keys(st.ribbon,'active shifts anchor size');
 if(st.ribbon.size!==undefined)check(['compact','normal','large'].includes(st.ribbon.size),'Sai cỡ ô ngang');
 if(st.ribbon.anchor!==undefined)check(point(st.ribbon.anchor),'Sai điểm neo dải ngang');
 const {active,shifts}=st.ribbon;
 check(typeof active==='boolean'&&shifts&&Object.getPrototypeOf(shifts)===Object.prototype&&Object.keys(shifts).length<=5000,'Sai cấu hình dải ngang');
 for(const [key,point] of Object.entries(shifts)){
 check(id(+key)&&String(+key)===key&&Array.isArray(point)&&point.length===2&&num(point[0],-20,20)&&num(point[1],-24,24),'Sai tọa độ dải ngang')
 }
 }
 check(num(st.w,120,700)&&num(st.h,80,600)&&num(st.size,6,100)&&Object.hasOwn(allowedFonts,st.font),'Sai kiểu ô');
 if(st.types){
 keys(st.types,'level role name note');
 for(const t of Object.values(st.types)){
 keys(t,'color face px bold italic');
 check((t.color===undefined||color(t.color))&&(t.face===undefined||Object.hasOwn(allowedFonts,t.face))&&(t.px===undefined||num(t.px,6,100))&&['bold','italic'].every(k=>t[k]===undefined||typeof t[k]==='boolean'))
 }}
 if(st.lines){
 const l=st.lines;keys(l,'start width corner base palette dots rows');
 check(num(l.start,1,200)&&num(l.width,0.1,16)&&color(l.base)&&Array.isArray(l.palette)&&l.palette.length>0&&l.palette.length<=50&&l.palette.every(color)&&['soft','square'].includes(l.corner)&&typeof l.dots==='boolean'&&typeof l.rows==='boolean')
 }
 const map=new Map(a.map(t=>[t.id,t])),people=new Set();
 check(map.size===a.length,'Trùng ID gia đình');
 for(const t of a){
 keys(t,'id level up parentPerson members offset priority xy inheritedColor sourceLevel');
 const parent=map.get(t.up);
 check(id(t.id)&&Number.isInteger(t.level)&&num(t.level,1,200)&&Array.isArray(t.members)&&t.members.length>0&&t.members.length<=100,'Sai gia đình #'+t.id);
 check((t.up===null||parent?.level===t.level-1)&&(t.parentPerson==null||parent?.members.some(p=>p.id===t.parentPerson)),'Liên kết mồ côi #'+t.id);
 check((t.xy===undefined||Array.isArray(t.xy)&&t.xy.length===2&&t.xy.every(n=>num(n,-2e6,2e6)))&&(t.offset===undefined||num(t.offset,-2e6,2e6))&&(t.priority===undefined||id(t.priority))&&(t.inheritedColor===undefined||color(t.inheritedColor))&&(t.sourceLevel===undefined||num(t.sourceLevel,1,200)),'Sai tọa độ hoặc màu #'+t.id);
 for(const p of t.members){
 keys(p,'id name note sex lineage photo bio birth death');
 check(id(p.id)&&!people.has(p.id)&&[0,1,2].includes(p.sex)&&str(p.name,500)&&str(p.note,4000)&&(p.lineage===undefined||typeof p.lineage==='boolean')&&(p.bio===undefined||str(p.bio,300)),'Sai hoặc trùng thành viên #'+p.id);
 people.add(p.id);
 check(['birth','death'].every(k=>p[k]===undefined||Number.isInteger(p[k])&&num(p[k],1,9999)),'Sai năm #'+p.id);
 if(p.photo!==undefined)check(str(p.photo,1200000)&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(p.photo),'Ảnh phải là JPEG nhúng #'+p.id)
 }}
 check(people.size<=10000&&people.has(selected),'Sai thành viên đang chọn hoặc quá 10.000 người');
 return state
 }
 function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
 function capture(raw,balanced=false){
 const state=validate(JSON.parse(raw)),[a,,st]=state;
 const vertical=geometry(a,st,balanced);
 const band=ribbonPlan(a,st,vertical,false,balanced?st.views?.['h:all:all']:{});
 return freeze({state,balanced,positions:band?.positions||vertical})
 }
 function limit(data,c){
 const [all]=data.state,by=new Map(all.map(t=>[t.id,t])),ids=new Set(c.group);
 if(c.scope==='group')check(c.group.every(id=>by.has(id)),'Có gia đình chưa có trong nguồn này. Chọn bản nháp hoặc chọn lại nhóm.');
 if(c.scope==='branch'||c.scope==='path'){
 ids.clear();check(by.has(c.root),'Chọn lại gốc nhánh');ids.add(c.root);
 for(const t of [...all].sort((a,b)=>a.level-b.level))if(ids.has(t.up))ids.add(t.id);
 if(c.scope==='path')for(let t=by.get(c.root);t;t=by.get(t.up))ids.add(t.id)
 }
 const a=all.filter(t=>c.scope==='all'||(c.scope==='levels'?t.level>=c.from&&t.level<=c.to:ids.has(t.id)));
 check(a.length,'Phạm vi trống. Chọn nhóm hoặc khoảng đời khác.');
 const inside=new Set(a.map(t=>t.id)),above=new Set(),below=new Set();
 for(const t of all)if(t.up!==null&&inside.has(t.id)!==inside.has(t.up)){
 if(inside.has(t.id))above.add(t.id);else below.add(t.up)
 }
 return {a,above,below}
 }
 function pack(data,config){check(local(),'Chỉ sao lưu dữ liệu đầy đủ ở bản cục bộ có quyền sửa');return JSON.stringify({schema:'dinh-tree/1',data,config})}
 function unpack(raw){
 check(local()&&raw.length<=16000000,'Tệp quá lớn hoặc thiếu quyền');
 const obj=JSON.parse(raw);
 check(obj.schema==='dinh-tree/1'&&typeof obj.data?.balanced==='boolean','Sai phiên bản JSON');
 let data=capture(JSON.stringify(obj.data.state),obj.data.balanced);
 const matches=()=>JSON.stringify(data.positions)===JSON.stringify(obj.data.positions);
 // Old ribbon backups predate the size selector and used compact boxes.
 const band=obj.data.state[2].ribbon;
 if(!matches()&&band?.active&&band.size===undefined){
  band.size='compact';data=capture(JSON.stringify(obj.data.state),obj.data.balanced)
 }
 check(matches(),'Tọa độ không khớp');
 obj.config.foldRibbon??=false;
 PressLayout.validate(obj.config);
 return {data,config:obj.config}
 }
 function archive(method,value){
 check(!locked,'Bản chỉ xem');
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open(storageName+':publication',1);
 req.onerror=()=>reject(req.error);req.onupgradeneeded=()=>req.result.createObjectStore('versions',{keyPath:'id'});
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction('versions',method==='add'?'readwrite':'readonly'),store=tx.objectStore('versions');
 const op=method==='list'?store.getAllKeys():store[method](value);
 tx.oncomplete=()=>{db.close();resolve(op.result)};
 tx.onabort=()=>{db.close();reject(tx.error||Error('Lỗi ghi lịch sử'))}
 }
 })
 }
 const version=()=>new Date().toISOString()+'-'+crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
 async function restore(raw){
 const {data,config}=unpack(raw);
 await PressLayout.photos(data.state[0],true);
 check(!conflict&&localStorage.getItem(storageName)===cacheRaw,'Dữ liệu đã đổi, hãy sao lưu và mở lại');
 if(!confirm('Sao lưu trạng thái hiện tại vào lịch sử và thay bản nháp bằng dữ liệu này? Bấm Lưu thay đổi sau khi kiểm tra.'))return;
 const before=snapshot(),copy=capture(before,printView);
 await archive('add',{id:version(),backup:true,data:copy,config:PressLayout.defaults(copy)});
 check(before===snapshot()&&localStorage.getItem(storageName)===cacheRaw,'Đã có thay đổi, hủy khôi phục');
 savePoint('Khôi phục bản sao JSON');restoreSnapshot(JSON.stringify(data.state));printView=data.balanced;
 mode='all';scope=null;picked.clear();render();return config
 }
 return {capture,limit,validate,freeze,check,color,local,pack,unpack,archive,version,restore}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PressData.validate;
