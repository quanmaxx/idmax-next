import {worker,assets,bucket} from './local.mjs'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=fs.mkdtempSync('/tmp/idmax-')
const app=await worker(false),env={BUCKET:bucket(dir),ASSETS:assets,OWNER_EMAIL:"owner@example.org",SETUP_KEY:randomUUID()}
const base='https://test.invalid',email='owner@example.org'
let cookie=''
async function request(path,d,status=200,client=app,extra={}){
 let res=await client.fetch(new Request(base+path,{method:d?'POST':'GET',headers:{Origin:base,'X-IDMAX':'cms',Cookie:cookie,...extra},body:d?(d instanceof Buffer?d:JSON.stringify(d)):undefined}),env)
 const output=await res.text()
 assert.equal(res.status,status,path+' '+output.slice(0,160))
 if(res.headers.get('Set-Cookie'))cookie=res.headers.get('Set-Cookie').split(';')[0]
 return path.startsWith('/api/')?JSON.parse(output):output
}
const secret=Array(65).join('3'),main={email,secret}
await request('/api/state',null,401)
await request('/api/setup',main,403)
await request('/api/setup',{...main,key:env.SETUP_KEY})
const admin=cookie
await request('/api/setup',{...main,key:env.SETUP_KEY},403)
let doc=await request('/api/state'),live=doc.live
assert.equal(live.work.length,12);assert.equal(live.news.length,32)
const allNews=[]
for(let page=1;page<=7;page++){
 const out=await request('/news?page='+page)
 allNews.push(...Array.from(out.matchAll(/class="story" href="([^"]+)"/g),m=>m[1]))
}
assert.deepEqual(allNews,live.news.map(n=>'/news/'+n.id))
assert.equal(new Set(allNews).size,32)
for(const page of ['/','/about','/contact']){
 const out=await request(page)
 assert(out.includes('href="https://www.facebook.com/idmaxbranding/"'))
 assert(!out.includes('class="motion-switch">Bật'))
}
const about=await request('/about')
assert((await request('/about?motion=on')).includes('<video autoplay muted'))
assert((await request('/styles-v9.css')).includes('motion-switch'))
assert(!about.includes('data-original='))
assert(about.includes('motion-switch')&&about.includes('/film-v9.mp4'))
for(const path of ['/film-v9.mp4','/film-loop.webp','/about-loop.webm']){
 const media=await app.fetch(new Request(base+path),env)
 assert.equal(media.status,200)
 assert((await media.arrayBuffer()).byteLength>100000)
}
assert(about.includes('/about-loop.webm')&&about.includes('TURNING BRANDS</span>'))
for(const project of live.work){
 const page=await request('/work/'+project.id)
 assert(!page.includes('<details')&&!page.includes('Xem thêm hình ảnh dự án'))
 for(const src of project.images||[])assert(page.includes('src="/'+src+'"'),src)
}
assert((await request('/effects-v9.js')).includes('project-enter'))
for(let path of ['/','/about','/contact','/news','/news?page=2','/admin','/sitemap.xml',...['work','news'].flatMap(k=>live[k].map(p=>'/'+k+'/'+p.id))]){
 const out=await request(path)
 assert(!out.includes('WILLPOWER'))
 for(let [,url] of out.matchAll(/(?:href|src)="(\/[^"]+)"/g)){
 if(/\.(woff|webp|mp4|png|jpg|svg)$/.test(url))assert(fs.existsSync('web/public'+url),url)
 else await request(url)
 }}
await request('/work/willpower',null,404)
const co={email:'editor@example.org',secret,action:'add'}
await request('/api/users',co)
await request('/api/logout',{})
await request('/api/login',co);let editor=cookie
await request('/api/users',null,403)
const {key}=await request('/api/upload',fs.readFileSync('web/public/partner1.webp'))
live.logos.push({title:'New logo',id:'new',cover:key})
let x=await request('/api/publish',{rev:0,live})
assert((await request('/about')).includes(key))
await request('/api/publish',{rev:0,live},409)
let r={...live.work[0],title:'Draft name'}
await request('/api/save',{rev:1,kind:'work',record:r})
assert(!(await request('/')).includes(r.title))
assert((await request('/api/preview',{live:{...live,work:[r]},kind:'work',id:r.id})).html.includes(r.title))
cookie=admin;await request("/api/state",null,401);await request("/api/login",main)
await request('/api/users',{...co,action:'remove'})
await request('/api/revert',{rev:2,key:x.doc.history[0].key})
assert(!(await request('/about')).includes(key))
cookie=editor;await request('/api/state',null,401)
const hosted=await worker(true)
await request('/api/me',null,403,hosted)
assert((await request('/api/me',null,200,hosted,{'oai-authenticated-user-id':'sample','oai-authenticated-user-email':email})).privateSetup)
const legacy=structuredClone(live)
legacy.news=legacy.news.slice(0,16)
legacy.settings.Facebook=''
legacy.work[0].title='Existing project'
const previous={live:legacy,draft:{},rev:9,history:[]}
await env.BUCKET.put('cms/site.json',JSON.stringify(previous))
await request('/api/login',main)
const upgraded=await request('/api/state')
assert.equal(upgraded.live.news.length,32)
assert.equal(upgraded.live.work[0].title,'Existing project')
assert.equal(upgraded.live.settings.Facebook,'https://www.facebook.com/idmaxbranding/')
upgraded.live.news.pop()
await request('/api/publish',{rev:9,live:upgraded.live})
assert.equal((await request('/api/state')).live.news.length,31)
console.log('OK: 32 articles, 7 pages, migration, deletions, Facebook')
console.log('OK: routes, all article & project images, admin roles, uploads, 13th client, conflicts, private drafts and history')
fs.rmSync(dir,{recursive:true})
