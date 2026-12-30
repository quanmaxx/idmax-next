const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const text=x=>esc(x).replaceAll('\n','<br>')
const href=x=>/^https:\/\/[^\s]+$/i.test(x)?esc(x):''
const visible=list=>list.filter(p=>!p.hidden&&!p.draft).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin))
const file=s=>/^(?:media\/|uploads\/)?[\w.-]+\.(webp|jpe?g|png)$/i.test(s)?'/'+s:''
const pageLink=(k,p)=>'/'+k+'/'+encodeURIComponent(p.id)
function html(db,kind,item,origin,pg=1,forceMotion=false){
const w=visible(db.work),n=visible(db.news),s=db.settings
const photo=(src,alt='',eager=false)=>'<img '+(eager?'':'loading="lazy" ')+(dimensions[src]?'width="'+dimensions[src][0]+'" height="'+dimensions[src][1]+'" ':'')+'src="'+file(src)+'" alt="'+esc(alt)+'">'
const cards=list=>'<div class="cards">'+list.map((p,i)=>`<a href="${pageLink('work',p)}">${photo(p.cover,p.title,i<3)}<b>${esc(p.title)}</b><span class="sector">${esc(p.category)}</span></a>`).join('')+'</div>'
const tags=p=>p.category.split('·').map(x=>'<small>'+esc(x)+'</small>').join('')
const date=p=>/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&!isNaN(Date.parse(p.date))?new Date(p.date).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}):esc(p.date||'IDMAX Branding')
const news=list=>list.map((p,i)=>`<a class="story" href="${pageLink('news',p)}">${photo(p.cover,p.title,i<2)}<div><div>${tags(p)}</div><h2>${esc(p.title)}</h2><span>${date(p)}</span></div></a>`).join('')
const blocks=x=>String(x||'').split(/\n\s*\n/).filter(Boolean).map(x=>x.startsWith('## ')?'<h2>'+esc(x.slice(3))+'</h2>':'<p>'+text(x).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/__(.+?)__/g,'<em>$1</em>')+'</p>').join('')
const logo='<a href="/"><img class="logo" src="/idmax-white.png" alt="IDMAX"></a>'
const tel=esc(s.phone.replace(/[^\d+]/g,'')),zalo=href(s.zalo)||'https://zalo.me/'+tel.replace(/^\+84/,'0')
const info=`<p>M &nbsp; <a href="tel:${tel}">${esc(s.phone)}</a><br>E &nbsp; <a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>`
const social='<div class="social">'+['Facebook','YouTube','Behance','Instagram'] .map(k=>href(s[k])?'<a href="'+href(s[k])+'">'+k+'</a>':'<span class="label">'+k+'</span>').join('')+'</div>'
const contact=`<div class="contactinfo">${logo}<p>${text(s.address)}</p><div class="contactrow"><a href="${zalo}" target="_blank" rel="noopener">${photo(s.qr,'Mở Zalo',true)}</a>${info}</div>${social}</div>`
const lines=value=>value.split('\n').map(line=>'<span>'+esc(line)+'</span>').join('')
let body=''
if(kind==='about'){
const brands=visible(db.logos).map(l=>{let im=photo(l.cover,l.title);return w.some(p=>p.id===l.link)?'<a href="/work/'+esc(l.link)+'">'+im+'</a>':'<div>'+im+'</div>'}).join('')
body=`<div class="film"><video ${forceMotion?"autoplay":""} muted playsinline loop preload="auto" poster="/hero-poster.webp" aria-hidden="true"><source src="/film-v9.mp4" type="video/mp4"><source src="/about-loop.webm" type="video/webm"></video><div>${logo}<span>LOGO EXPERT</span></div><button type="button" hidden class="motion-switch" aria-label="Bật hiệu ứng"></button></div>
<section class="intro"><h1>${text(s.intro)}</h1><p>${text(s.about)}</p></section>
<section class="mission"><h2>${lines(s.mission)}</h2><p>${text(s.purpose)}</p></section>
<section class="partners"><h2>Đối tác đồng hành</h2><div>${brands}</div></section>
<a class="cta" href="/contact"><strong>${lines(s.cta)}</strong></a>`
}else if(kind==='contact')body='<h1><img src="/build-icon.webp" alt="Let’s build your icon."></h1>'+contact
else if(kind==='404')body='<h1>404</h1><p>Trang này không còn ở đây.</p><a href="/">Xem dự án IDMAX</a>'
else if(!item){
 if(kind==='work')body='<h1 class="expert">LOGO EXPERT</h1>'+cards(w)
 else body='<h1>NEWS</h1>'+news(n.slice((pg-1)*5,pg*5))+'<div class="pagination">'+Array.from({length:Math.ceil(n.length/5)},(_,i)=>'<a '+(pg===i+1?'aria-current="page" ':'')+'href="/news?page='+(i+1)+'">'+(i+1)+'</a>').join('')+'</div>'
}else{
 const p=item,work=kind==='work',images=p.images||[]
 const gallery=(arr,count)=>'<div class="pictures c'+([1,2,3].includes(+count)?count:2)+'">'+arr.map((src,i)=>photo(src,p.title+' '+(i+1),i<2)).join('')+'</div>'
 const video=url=>{
 let id=url?.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)?.[1],v=url?.match(/vimeo\.com\/(\d+)/)?.[1]
 return id||v?'<iframe title="Video" loading="lazy" allowfullscreen src="'+(id?'https://www.youtube-nocookie.com/embed/'+id:'https://player.vimeo.com/video/'+v)+'"></iframe>':''}
 const more=(p.blocks||[]).map(b=>b.type==='image'?gallery(b.images,b.cols):b.type==='video'?video(b.content):'<div class="prose">'+blocks(b.content)+'</div>').join('')
 const classic=work&&p.id==='tuart'&&!p.cols&&images[0]==='media/hero.webp'&&['media/w7.webp','media/tuart-wall.webp'].includes(images[1])&&images[2]==='media/stage.webp'
 const sequence=classic?[images[0],'media/tuart-wall.webp',images[2]]:images.length?images:[p.cover]
 if(work)body=`<h1>${esc(p.title)}</h1><div class="lead"><div>${blocks(p.body)}</div><div><span>Client</span>${esc(p.client||p.title)}<span>Sector</span>${esc(p.category)}</div><div>${p.date?'<span>Published</span>'+date(p):''}</div></div>${p.cols?gallery(images.length?images:[p.cover],p.cols):'<div class="gallery">'+sequence.map((x,i)=>photo(x,p.title,i<1)).join('')+'</div>'}${p.after?'<div class="case">'+(classic?'<div>'+esc(p.title)+' RE–BRANDING</div>':'')+blocks(p.after)+'</div>':''}${classic&&images.length>3?gallery(images.slice(3),2):''}${more}`
 else body=`<h1 class="rule"><a href="/news">NEWS</a></h1><article><h1>${esc(p.title)}</h1><div class="meta">${date(p)} &nbsp; ${tags(p)}</div>${blocks(p.body.split('\n\n')[0])}${photo(p.cover,p.title,true)}${blocks(p.body.split('\n\n').slice(1).join('\n\n'))}${gallery(images,p.cols||1)}${more}</article>`
 const related=(work?w:n).filter(a=>a.id!==p.id).sort((a,b)=>Number(b.category.split(' · ')[0]===p.category.split(' · ')[0])-Number(a.category.split(' · ')[0]===p.category.split(' · ')[0])).slice(0,work?3:2)
 if(related.length)body+='<section class="related"><h2>'+(work?'RELATED WORK':'BÀI VIẾT LIÊN QUAN')+'</h2>'+(work?cards(related):news(related))+'</section>'
}
const title=esc(item?.seoTitle||item?.title||({work:'Logo Expert',about:'About',news:'News',contact:'Contact'}[kind]||'404'))+' | IDMAX'
const desc=esc(item?.seo||item?.body?.slice(0,158)||s.intro),url=origin+(item?pageLink(kind,item):kind==='work'?'/':'/'+kind+(pg>1?'?page='+pg:''))
return `<!doctype html><html lang="vi"${forceMotion?' class="motion-on"':''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${esc(url)}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${esc(origin)+file(item?.cover||w[0]?.cover||'idmax-white.png')}"><link rel="stylesheet" href="/styles-v9.css"><link rel="icon" href="/icon.svg"></head><body><header>${logo}<nav>${['work','about','news','contact'].map(k=>'<a '+(k===kind?'aria-current="page" ':'')+'href="/'+(k==='work'?'':k)+'">'+k+'</a>').join('')}</nav></header><main class="${kind} ${item?'detail':''}">${body}</main><footer><div>${logo}<p>${text(s.address)}</p><span>© ${new Date().getFullYear()} IDMAX</span><button hidden type="button" class="motion-switch" aria-label="Bật hiệu ứng"></button></div><div>${social}${info}</div></footer><a class="zalo" aria-label="Chat Zalo với IDMAX" href="${zalo}" rel="noopener" target="_blank" title="Chat Zalo với IDMAX">Zalo</a><button class="top" aria-label="Về đầu trang" hidden>↑</button><script defer src="/effects-v9.js"></script></body></html>`
}
