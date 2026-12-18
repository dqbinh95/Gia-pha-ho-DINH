import {DurableObject} from 'cloudflare:workers'
import {Buffer} from 'node:buffer'
import {scryptSync} from 'node:crypto'
import service from './core.cjs'
import render from './render.cjs'
import bundle from './generated.mjs'
import setupHash from './setup-hash.mjs'

const site='https://gia-pha-ho-dinh.dqbinh95.workers.dev'
const assets=new Map(bundle.assets)
const home='/tai-khoan'
const isLocal=origin=>/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)

export class FamilyRegistry extends DurableObject {
 constructor(ctx,env){
  super(ctx,env)
  this.origin=env.LOCAL_ORIGIN&&isLocal(env.LOCAL_ORIGIN)?env.LOCAL_ORIGIN:site
  const storage=ctx.storage,sql=storage.sql
  sql.exec(bundle.schema)
  const all=(q,...args)=>sql.exec(q,...args).toArray()
  const get=(q,...args)=>all(q,...args)[0]
  const run=(q,...args)=>{
   const result=sql.exec(q,...args)
   result.toArray()
   return {changes:result.rowsWritten}
  }
  this.handle=service.handler({
   origin:this.origin,home,assets,get,all,run,transaction:fn=>storage.transactionSync(fn),
   editor:render(bundle.editor),googleId:env.GOOGLE_CLIENT_ID,googleSecret:env.GOOGLE_CLIENT_SECRET,
   setupHash:isLocal(this.origin)?env.LOCAL_SETUP_HASH:setupHash,limitMB:6,
   derive:(password,salt)=>scryptSync(password,salt,32,{N:32768,r:8,p:3,maxmem:48*1024*1024})
  })
 }
 async fetch(request){
  const url=new URL(request.url)
  if(url.origin!==this.origin)return new Response('Sai địa chỉ.',{status:403})
  const req={
   url:url.pathname+url.search,method:request.method,headers:Object.fromEntries(request.headers),
   socket:{remoteAddress:request.headers.get('CF-Connecting-IP')||'unknown'},
   async *[Symbol.asyncIterator](){if(request.body)for await(const chunk of request.body)yield Buffer.from(chunk)}
  }
  req.headers.host=url.host
  const headers=new Headers()
  let response,status=200
  const res={
   setHeader:(key,val)=>headers.set(key,val),appendHeader:(key,val)=>headers.append(key,val),
   writeHead(code,extra={}){status=code;for(const [k,v] of Object.entries(extra))headers.set(k,v)},
   end(body){response=new Response(body,{status,headers})}
  }
  await this.handle(req,res)
  return response
 }
}

function publicTree(request,env){
 return env.ASSETS.fetch(request).then(response=>{
  if(response.status!==200||request.method==='HEAD')return response
  // Add the entrance after the original editor has built its toolbar.
  const result=new HTMLRewriter().on('body',{element(node){
   node.append(`<script>const entry=document.createElement('a');entry.href='/tai-khoan';entry.textContent='Tài khoản · Cây của tôi';entry.style.cssText='display:inline-block;color:#fff;background:#165744;font:600 14px system-ui;padding:10px 14px;border-radius:7px;text-decoration:none';document.querySelector('header .bar')?.prepend(entry)</script>`,{html:true})
  }}).transform(response)
  result.headers.delete('etag')
  result.headers.set('Cache-Control','no-cache')
  return result
 })
}

export default {
 async fetch(request,env){
  const url=new URL(request.url)
  if(url.pathname==='/favicon.ico')return new Response(null,{status:204})
  if(url.pathname==='/'||url.pathname==='/index.html')return publicTree(request,env)
  if(url.pathname===home+'/')return Response.redirect(url.origin+home+url.search,302)
  if(url.pathname!==home&&assets.has(url.pathname)){
   const type=url.pathname.endsWith('.css')?'text/css':'text/javascript'
   return new Response(assets.get(url.pathname),{headers:{'Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'}})
  }
  if(!/^\/(?:api\/|tree\/|google(?:$|\/)|tai-khoan$)/.test(url.pathname))return new Response('Không tìm thấy trang.',{status:404})
  if(url.origin!==site&&!(isLocal(url.origin)&&env.LOCAL_ORIGIN===url.origin))return new Response('Chỉ mở tài khoản trên trang chính.',{status:403})
  return env.FAMILY.getByName('registry-v1').fetch(request)
 }
}
