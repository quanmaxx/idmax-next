import fs from 'node:fs'
const file=n=>fs.readFileSync((/^(admin\.|worker\.)/.test(n)?'cms/':'web/')+n,'utf8')
export const source=hosted=>[
 'const hosted='+hosted+';',
 'const motionScript='+JSON.stringify(fs.readFileSync('web/public/motion.js','utf8'))+',siteStyles='+JSON.stringify(fs.readFileSync('web/public/public.css','utf8'))+';',
 'const dimensions='+file('dimensions.json')+';',
 'const seed='+file('base.json')+';',
 'const adminHtml='+JSON.stringify(file('admin.html'))+',adminCode='+JSON.stringify(file('admin.js'))+';',
 file('render.js'),file('worker.js')
].join('\n')
if(process.argv[1].endsWith('build.mjs')){
const hosted=process.argv.includes('--site')
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js',source(hosted))
fs.cpSync('web/public','dist/client',{recursive:true})
if(hosted){fs.mkdirSync('dist/.openai',{recursive:true});fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')}
}
