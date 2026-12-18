'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {DatabaseSync}=require('node:sqlite')
const {argon2}=require('node:crypto')
const {promisify}=require('node:util')
const {handler,check,hash,token}=require('./core.cjs')
const editor=require('./template.cjs')
const file=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
function app({dir,origin,googleId,googleSecret}){
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const db=new DatabaseSync(path.join(dir,'family.sqlite'))
 db.exec(file('schema.sql'))
 const get=(sql,...a)=>db.prepare(sql).get(...a),all=(sql,...a)=>db.prepare(sql).all(...a),run=(sql,...a)=>db.prepare(sql).run(...a)
 const transaction=fn=>{
  db.exec('BEGIN IMMEDIATE')
  try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}
 }
 const adminReady=()=>!!get('SELECT id FROM users WHERE admin=1')
 const bootstrapPath=path.join(dir,'setup.key')
 if(!adminReady()&&!fs.existsSync(bootstrapPath))fs.writeFileSync(bootstrapPath,token(),{mode:0o600,flag:'wx'})
 const setup=adminReady()?null:fs.readFileSync(bootstrapPath,'utf8')
 const derive=(password,salt)=>promisify(argon2)('argon2id',{message:password,nonce:salt,parallelism:1,memory:32768,passes:3,tagLength:32})
 const server=http.createServer(handler({origin,googleId,googleSecret,get,all,run,transaction,editor,derive,assets:require('./assets.cjs')(),setupHash:setup&&hash(setup),finishSetup:()=>fs.rmSync(bootstrapPath,{force:true})}))
 server.on('close',()=>db.close())
 return {server,setup}
}
module.exports=app
if(require.main===module){
 const port=Number(process.env.PORT||4187),origin=process.env.APP_ORIGIN||'http://127.0.0.1:'+port
 const dir=path.resolve(process.env.APP_DATA||path.join(process.env.LOCALAPPDATA||require('node:os').homedir(),'GiaPha','preview'))
 check(!origin.startsWith('https:')||process.env.APP_DATA,'Cần chỉ định thư mục dữ liệu riêng.')
 const {server,setup}=app({dir,origin,googleId:process.env.GOOGLE_CLIENT_ID,googleSecret:process.env.GOOGLE_CLIENT_SECRET})
 server.listen(port,'127.0.0.1',()=>{
  console.log('Gia Phả',origin)
  if(setup)console.log('Khóa khởi tạo dùng một lần ở',path.join(dir,'setup.key'))
 })
}
