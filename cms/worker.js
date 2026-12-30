const utf=new TextEncoder(),token=()=>crypto.randomUUID()+crypto.randomUUID()
const response=(body,type='text/html; charset=utf-8',status=200,headers={})=>new Response(body,{status,headers:{'content-type':type,'cache-control':'private,no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin',...headers}})
const json=(x,code=200,h)=>response(JSON.stringify(x),'application/json',code,h)
const fail=(why,code=400)=>{throw json({error:why},code)}
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',utf.encode(s)))
const equal=(x,y)=>{if(!x||!y||x.length!==y.length)return false;let d=0;for(let i=0;i<x.length;i++)d|=x.charCodeAt(i)^y.charCodeAt(i);return d===0}
async function derive(pass,salt){
 const k=await crypto.subtle.importKey('raw',utf.encode(pass),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:utf.encode(salt)},k,256))
}
const initial=()=>({live:seed,draft:{},rev:0,history:[],edition:2027})
// Merge once on upgrades, keeping edited records and any new drafts intact.
function edition2027(doc){
 if(doc.edition===2027)return doc
 const used=new Set(doc.live.news.map(n=>n.id))
 for(const article of seed.news.slice(16,32)){
  if(!used.has(article.id)&&!doc.draft['news:'+article.id])doc.live.news.push(article)
 }
 doc.live.settings.Facebook=seed.settings.Facebook
 doc.edition=2027
 return doc
}
const read=async (b,key,fallback)=>{const o=await b.get(key);return {tag:o?.etag,val:o?await o.json():fallback}}
const write=async(b,key,obj,tag)=>{if(!await b.put(key,JSON.stringify(obj),{onlyIf:tag?{etagMatches:tag}:{etagDoesNotMatch:'*'}}))fail('Dữ liệu vừa được cập nhật. Tải lại để kiểm tra phiên bản mới.',409)}
const cleanUser=a=>({email:a.email,owner:a.owner})
function validate(m){
 const str=x=>typeof x==='string'
 const photo=s=>str(s)&&!!file(s)
 if(!m||!m.settings||!Object.keys(seed.settings).every(k=>str(m.settings[k]))||!photo(m.settings.qr))fail('Thiếu thông tin liên hệ.')
 for(let k of ['work','news','logos']){
 let list=m[k]
 if(!Array.isArray(list)||new Set(list.map(a=>a.id)).size!==list.length)fail('Trùng nội dung.')
 for(let a of list){
 if(!str(a.id)||!/^[a-z0-9-]{1,80}$/.test(a.id)||!str(a.title)||!a.title.trim()||!photo(a.cover))fail('Cần có tiêu đề và ảnh bìa.')
 if(k==='logos')continue
 if(!str(a.body)||!str(a.category)||!a.category.trim()||!Array.isArray(a.images)||!a.images.every(photo)||(a.date&&!str(a.date))||(a.after&&!str(a.after)))fail('Kiểm tra nội dung, chuyên mục và ảnh.')
 if(a.blocks&&(!Array.isArray(a.blocks)||a.blocks.some(b=>b.type==='image'?(!Array.isArray(b.images)||!b.images.every(photo)):!str(b.content))))fail('Kiểm tra các khối nội dung.')
 }}
}
const snapshot=m=>({...m,...Object.fromEntries(['work','news','logos'].map(k=>[k,visible(m[k])]))})
async function syncGithub(env,doc,rev){
 if(!env.GITHUB_TOKEN||!env.GITHUB_REPO)return ''
 const url='https://api.github.com/repos/'+env.GITHUB_REPO+'/contents/idmax/published.json'
 const headers={Authorization:'Bearer '+env.GITHUB_TOKEN,'User-Agent':'IDMAX-CMS','Content-Type':'application/json'}
 try{
 const old=await fetch(url,{headers})
 if(!old.ok&&old.status!==404)throw Error()
 let data=utf.encode(JSON.stringify(snapshot(doc))),raw=''
 for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192))
 const put=await fetch(url,{method:'PUT',headers,body:JSON.stringify({message:'IDMAX v'+rev,content:btoa(raw),sha:old.ok?(await old.json()).sha:undefined})})
 if(!put.ok)throw Error()
 return ' Đã đồng bộ nội dung GitHub.'
 }catch{return ' Chưa đồng bộ được GitHub. Kiểm tra quyền kho lưu trữ.'}
}
async function api(req,env,path,url){
 const b=env.BUCKET,verb=req.method
 if(!b)fail('Chưa gắn kho dữ liệu.',503)
 if(verb!=='GET'&&(verb!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('x-idmax')!=='cms'))fail('Từ chối yêu cầu.',403)
 const previewOwner=String(env.OWNER_EMAIL||"").trim().toLowerCase()
 const account=req.headers.get('oai-authenticated-user-id')
 if(hosted&&!account)fail('Cần mở bản xem thử bằng tài khoản chủ sở hữu.',403)
 const {val:users,tag:ut}=await read(b,'auth/accounts',[])
 const ownerAccess=hosted&&account&&req.headers.get('oai-authenticated-user-email')?.toLowerCase()===previewOwner
 const sid=(req.headers.get('Cookie')||'').match(/(?:^|; *)__Host-idmax=([a-f0-9-]{72})/)?.[1]
 const sk=sid?'auth/session/'+await digest(sid):''
 const session=sk?(await read(b,sk,null)).val:null
 const user=session&&session.until>Date.now()&&users.find(a=>a.id===session.id&&session.v===a.v&&(!hosted||session.viewer===account))
 const cookie=(value,seconds)=>({'Set-Cookie':'__Host-idmax='+value+'; Max-Age='+seconds+'; Path=/; HttpOnly; Secure; SameSite=Strict'})
 if(path==='me'&&verb==='GET')return json({setup:!users.length,privateSetup:!!ownerAccess,ownerEmail:ownerAccess?previewOwner:undefined,me:user?cleanUser(user):null})
 if(path==='logout'&&verb==='POST'){if(sk)await b.delete(sk);return json({},200,cookie('',0))}
 if(!user&&!['setup','login'].includes(path))fail('Vui lòng đăng nhập lại.',401)
 if(path==='upload'&&verb==='POST'){
 const data=await req.arrayBuffer(),u=new Uint8Array(data)
 if(u.length>4800000||String.fromCharCode(...u.slice(0,4))!=='RIFF'||String.fromCharCode(...u.slice(8,12))!=='WEBP')fail('Chọn ảnh WebP dưới 4,8 MB.')
 const key='uploads/'+crypto.randomUUID()+'.webp'
 await b.put(key,data);return json({key})
 }
 const d=verb==='POST'?await req.json():{}
 const email=String(d.email||'').trim().toLowerCase(),secret=String(d.secret||'')
 const make=async owner=>{
 if(!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||email.length>190||!/^[a-f0-9]{64}$/.test(secret))fail('Kiểm tra email và mật khẩu.')
 const salt=token()
 return {email,salt,hash:await derive(secret,salt),v:token(),owner,id:crypto.randomUUID()}
 }
 if((path==='setup'||path==='login')&&verb==='POST'){
 const rateKey='auth/limits/'+await digest((req.headers.get('cf-connecting-ip')||account||'local'))
 let {val:attempt,tag}=await read(b,rateKey,null)
 if(!attempt||attempt.until<Date.now())attempt={n:0,until:Date.now()+600000}
 if(attempt.n>=8)fail('Vui lòng thử lại sau 10 phút.',429)
 attempt.n++;await write(b,rateKey,attempt,tag)
 let a=users.find(x=>x.email===email)
 if(path==='setup'){
 if(email!==previewOwner||users.length||!(hosted?ownerAccess:env.SETUP_KEY?.length>=24&&equal(d.key,env.SETUP_KEY)))fail('Chỉ chủ website được khởi tạo tài khoản.',403)
 a=await make(true);await write(b,'auth/accounts',[a],ut)
 }else{
 let hash=await derive(secret,a?.salt||token())
 if(!a||!equal(hash,a.hash))fail('Email hoặc mật khẩu chưa đúng.',401)
 }
 await b.delete(rateKey)
 const t=token()
 await b.put('auth/session/'+await digest(t),JSON.stringify({id:a.id,v:a.v,until:Date.now()+43200000,viewer:hosted?account:null}))
 return json({me:cleanUser(a)},200,cookie(t,43200))
 }
 if(!user)fail('Chưa đăng nhập.',401)
 if(path==='users'){
 if(!user.owner)fail('Cần tài khoản chính.',403)
 if(verb==='POST'){
 const old=users.find(a=>a.email===email)
 if(old?.owner)fail('Không thể thay đổi tài khoản chính tại đây.')
 if(d.action==='remove'){if(!old)fail('Không tìm thấy tài khoản.');users.splice(users.indexOf(old),1)}
 else if(d.action==='add'){if(old)fail('Email đã có tài khoản.');users.push(await make(false))}
 else if(d.action==='reset'&&old)users.splice(users.indexOf(old),1,await make(false))
 else fail('Không thể cập nhật.')
 await write(b,'auth/accounts',users,ut)
 }
 return json(users.map(cleanUser))
 }
 if(path==='password'&&verb==='POST'){
 if(email!==user.email||!equal(await derive(String(d.current||''),user.salt),user.hash))fail('Mật khẩu hiện tại chưa đúng.')
 users.splice(users.indexOf(user),1,await make(user.owner));await write(b,'auth/accounts',users,ut);await b.delete(sk);return json({},200,cookie('',0))
 }
 const {val:doc,tag:et}=await read(b,'cms/site.json',initial())
 edition2027(doc)
 if(path==='state'&&verb==='GET')return json(doc)
 if(path==='preview'&&verb==='POST'){
 validate(d.live)
 const item=d.live[d.kind]?.find?.(p=>p.id===d.id)
 if(!['work','news','logos','settings'].includes(d.kind))fail('Không hợp lệ.')
 return json({html:html(d.live,['logos','settings'].includes(d.kind)?'about':d.kind,item,url.origin)})
 }
 if(!['publish','save','revert'].includes(path)||verb!=='POST')fail('Không tìm thấy.',404)
 if(doc.rev!==d.rev)fail('Có thay đổi mới. Tải lại trang trước khi ghi.',409)
 if(path==='save'){
 if(!['work','news','logos'].includes(d.kind)||!d.record?.title||!/^[a-z0-9-]+$/.test(d.record.id))fail('Thiếu tiêu đề.')
 doc.draft[d.kind+':'+d.record.id]=d.record
 }else{
 if(path==='revert'&&!user.owner)fail('Cần tài khoản chính.',403)
 if(path==='revert'&&!doc.history.some(h=>h.key===d.key))fail('Không có phiên bản này.')
 const next=path==='revert'?(await read(b,d.key,null)).val:d.live
 validate(next)
 const key='history/'+crypto.randomUUID()
 await b.put(key,JSON.stringify(doc.live))
 doc.history=[{key,time:new Date().toISOString(),rev:doc.rev},...doc.history].slice(0,20)
 doc.live=next
 }
 if(d.clear)delete doc.draft[d.clear]
 doc.rev++
 await write(b,'cms/site.json',doc,et)
 return json({doc,note:path==='save'?'':await syncGithub(env,doc.live,doc.rev)})
}
async function route(req,env){
 const url=new URL(req.url),path=url.pathname.replace(/\/+$/,'')||'/'
 if(path.startsWith('/api/'))return api(req,env,path.slice(5),url)
 if(path==='/admin'||path==='/admin.html')return response(adminHtml,'text/html; charset=utf-8',200,{'X-Robots-Tag':'noindex','X-Frame-Options':'SAMEORIGIN'})
 if(path==='/effects-v9.js')return response(motionScript,'text/javascript; charset=utf-8')
 if(path==='/styles-v9.css')return response(siteStyles,'text/css; charset=utf-8')
 if(path==='/motion.js')return env.ASSETS.fetch(req)
 if(path==='/admin.js')return response(adminCode,'text/javascript; charset=utf-8')
 if(/^\/(media\/|fonts\/)?[\w.-]+\.(png|webp|jpg|svg|woff|css|webm|mp4)$/i.test(path))return env.ASSETS.fetch(req)
 const state=env.BUCKET?(await read(env.BUCKET,'cms/site.json',initial())).val:initial(),db=snapshot(edition2027(state).live)
 if(/^\/uploads\/[a-f0-9-]+\.webp$/.test(path)){
 if(!JSON.stringify(db).includes(path.slice(1))){
 const r=await api(req,env,'me',url)
 if(!(await r.json()).me)return response('404','text/plain',404)
 }
 const obj=await env.BUCKET.get(path.slice(1))
 return obj?response(obj.body,'image/webp'):response('404','text/plain',404)
 }
 if(path==='/robots.txt')return response('User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: '+url.origin+'/sitemap.xml','text/plain')
 if(path==='/sitemap.xml')return response('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/','/about','/news','/contact',...db.work.map(x=>pageLink('work',x)),...db.news.map(x=>pageLink('news',x))].map(x=>'<url><loc>'+esc(url.origin+x)+'</loc></url>').join('')+'</urlset>','application/xml')
 let page=path.replace(/^\//,'').replace(/\.html$/,'').replace(/^(work|news)-/,'$1/')
 let [kind,id,extra]=page.split('/')
 if(!kind||kind==='index')kind='work'
 let item=id&&['work','news'].includes(kind)?db[kind].find(p=>p.id===id):null
 if(extra!==undefined||!['work','news','about','contact'].includes(kind)||id&&!item)kind='404'
 let pg=Math.min(Math.max(1,parseInt(url.searchParams.get('page'))||1),Math.max(1,Math.ceil(db.news.length/5)))
 return response(html(db,kind,kind==='404'?null:item,url.origin,pg,url.searchParams.get("motion")==="on"),'text/html; charset=utf-8',kind==='404'?404:200)
}
export default {async fetch(req,env){try{return await route(req,env)}catch(e){return e instanceof Response?e:json({error:'Không thể xử lý. Kiểm tra dữ liệu và kết nối kho lưu trữ.'},500)}}}
