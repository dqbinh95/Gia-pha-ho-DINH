'use strict'
const fs=require('node:fs'),path=require('node:path')
const file=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
module.exports=()=>{
 const assets=new Map(['home.html','app.js','app.css','editor.js','editor.css','api.js','../print/studio.css','../print/data.js','../print/export.js','../print/layout.js','../print/ui.js','../print/fonts.js'].map(n=>['/'+n.replace('../',''),file(n)]))
 assets.set('/',assets.get('/home.html'))
 for(const key of ['/print/data.js','/print/ui.js','/print/layout.js']){
  assets.set(key,assets.get(key).replaceAll('localStorage','sessionStorage')
   .replace("await archive('add',","await PressData.archive('add',")
   .replace('Đinh tộc gia phả',"'+esc(document.title)+'")
   .replace("subtitle:'Dòng họ Đinh'","subtitle:document.title.slice(0,60)")
   .replace('gia-pha-ho-dinh-','gia-pha-').replace('Lịch sử trên máy','Bản xuất trong phiên này'))
 }
 assets.set('/faces.css',file('../index.html').match(/<style id="typefaces">([\s\S]*?)<\/style>/)[1])
 return assets
}
