'use strict'
const fs=require('node:fs'),path=require('node:path')
const assets=require('./assets.cjs')()
const editor=require('./template.cjs').html.replaceAll('/print/','/appprint/').replace('/appprint/fonts.js','/print/fonts.js')
const schema=fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8').replace(/^PRAGMA .*$/gm,'')
assets.delete('/print/fonts.js')
assets.delete('/home.html')
assets.set('/tai-khoan',assets.get('/'))
assets.delete('/')
for(const [key,value] of [...assets]){
 if(key.startsWith('/print/')){
  assets.set(key.replace('/print/','/appprint/'),value)
  assets.delete(key)
 }
}
assets.set('/app.js',assets.get('/app.js').replaceAll("location.replace('/')","location.replace('/tai-khoan')").replace("history.replaceState({},'','/')","history.replaceState({},'','/tai-khoan')"))
assets.set('/editor.js',assets.get('/editor.js').replaceAll('href="/?tab','href="/tai-khoan?tab').replaceAll('href="/"','href="/tai-khoan"').replaceAll("location.replace('/')","location.replace('/tai-khoan')"))
const code='export default '+JSON.stringify({editor,schema,assets:[...assets]})
if(code.includes('<script id=\\"seed\\" type=\\"application/json\\">['))throw Error('Refusing to bundle public records')
fs.writeFileSync(path.join(__dirname,'generated.mjs'),code)
const dest=path.join(__dirname,'../public')
fs.mkdirSync(path.join(dest,'print'),{recursive:true})
for(const name of ['index.html','print/data.js','print/export.js','print/layout.js','print/fonts.js','print/ui.js','print/studio.css',...fs.readdirSync(path.join(__dirname,'../print')).filter(n=>n.endsWith('-OFL.txt')).map(n=>'print/'+n)]){
 fs.copyFileSync(path.join(__dirname,'..',name),path.join(dest,name))
}
