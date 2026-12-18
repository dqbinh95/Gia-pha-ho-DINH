'use strict'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c')
module.exports=html=>(t,u,nonce)=>{
 const [families,selected,style]=t.state
 const account={id:t.id,uid:u.id,name:u.name,role:t.role,version:t.version,selected}
 const seed='<script type="application/json" id="account">'+json(account)+'</script><script id="seed" type="application/json" data-style="'+esc(json(style))+'" '+(t.role==='viewer'?'data-filtered="true"':'')+'>'+json(families)+'</script>'
 return html.replace('<script id="logic">','<script id="logic" nonce="'+nonce+'">').replace('<!--TITLE-->',()=>esc(t.title)).replace('<!--PRIVATE_TREE-->',()=>seed)
}
