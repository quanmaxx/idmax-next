'use strict'
const $=id=>document.getElementById(id),el=(tag,txt='')=>{let e=document.createElement(tag);e.textContent=txt;return e}
const msg=t=>{$('flash').textContent=t;clearTimeout(msg.timer);msg.timer=setTimeout(()=>$('flash').textContent='',5400)}
let user,state,k='work',item,dirty=false,busy=false,mode,setup=false
const names={work:'Dự án',news:'Bài viết',logos:'Logo khách hàng',settings:'About & Liên hệ'}
const clone=structuredClone,root=$('fields'),actions=$('actions')
async function api(path,d){
 const opts={headers:{'X-IDMAX':'cms'}}
 if(d!==undefined){opts.method='POST';opts.body=d instanceof Blob?d:JSON.stringify(d);if(!(d instanceof Blob))opts.headers['Content-Type']='application/json'}
 const res=await fetch('/api/'+path,opts)
 const out=await res.json()
 if(!res.ok)throw Error(out.error||'Lỗi kết nối')
 return out
}
async function run(f){
 if(busy)return;busy=true
 try{await f()}catch(e){msg(e.message)}finally{busy=false}
}
function btn(box,label,f,cls=''){
 let b=el('button',label);b.type='button';b.className=cls;b.onclick=()=>run(f);box.append(b);return b
}
async function hash(mail,pw){
 if(pw.length<12)throw Error('Mật khẩu cần ít nhất 12 ký tự.')
 let enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits'])
 let a=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode('idmax-v1:'+mail.trim().toLowerCase())},key,256)
 return Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('')
}
async function start(){
 const r=await api('me');setup=r.setup
 if(r.me)return openDesk(r.me)
 $('signin').hidden=false
 if(setup){
 $('welcome').textContent='Tạo mật khẩu quản trị';$('enter').textContent='Khởi tạo tài khoản chính'
 $('help').textContent='Dùng email chủ website và đặt mật khẩu riêng từ 12 ký tự. Chỉ cần thực hiện một lần.'
 if(r.ownerEmail){$('email').value=r.ownerEmail;$('email').readOnly=true}
 $('pass').autocomplete='new-password';$('confirmField').hidden=false;$('keyField').hidden=r.privateSetup
 }
}
$('signin').onsubmit=e=>{e.preventDefault();run(async()=>{
 $('enter').disabled=true
 try{let email=$('email').value.trim(),pw=$('pass').value
 if(setup&&pw!==$('confirmPass').value)throw Error('Hai mật khẩu không khớp.')
 const r=await api(setup?'setup':'login',{email,secret:await hash(email,pw),key:$('setupKey').value})
 $('signin').reset();await openDesk(r.me)
 }catch(e){$('error').textContent=e.message}finally{$('enter').disabled=false}
})}
function allowed(){return !dirty||confirm('Bỏ thay đổi chưa lưu?')}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
$('logout').onclick=()=>run(async()=>{if(allowed()){await api('logout',{});dirty=false;location.reload()}})
$('home').onclick=()=>window.open('/','_blank','noopener')
async function openDesk(me){
 state=await api('state');user=me;$('identity').textContent=me.email+(me.owner?' · Chủ website':' · Biên tập')
 $('signin').hidden=true;$('desk').hidden=false;$('history').hidden=!user.owner
 for(let key of Object.keys(names)){let b=btn($('tabs'),names[key],()=>{if(allowed()){k=key;$('query').value='';first()}});b.dataset.key=key}
 first()
}
function first(){edit(k==='settings'?state.live.settings:records()[0])}
const draftId=id=>k+':'+id
function records(){
 let a=state.live[k]||[]
 return [...Object.entries(state.draft).filter(([key,v])=>key.startsWith(k+':')&&!a.some(p=>p.id===v.id)).map(x=>x[1]),...a]
}
const sorted=arr=>arr.sort((a,b)=>Number(!!b.pin)-Number(!!a.pin))
const popup=el('div')
popup.className='options'
popup.hidden=true
popup.id='row-options'
popup.setAttribute('role','group')
document.body.append(popup)
let trigger
function closeOptions(restore=false){
 popup.hidden=true
 trigger?.setAttribute('aria-expanded','false')
 if(restore)trigger?.focus({preventScroll:true})
 trigger=null
}
document.addEventListener('pointerdown',e=>{
 if(trigger&&!popup.contains(e.target)&&!trigger.contains(e.target))closeOptions()
})
document.addEventListener('focusin',e=>{
 if(trigger&&!popup.contains(e.target)&&!trigger.contains(e.target))closeOptions()
})
document.addEventListener('keydown',e=>{if(trigger&&e.key==='Escape')closeOptions(true)})
window.addEventListener('resize',()=>closeOptions())
window.addEventListener('scroll',e=>{if(trigger&&!popup.contains(e.target))closeOptions()},true)
function openRecord(rec){
 if(!allowed())return
 edit(rec)
 if(matchMedia('(max-width:860px)').matches)$('editor').scrollIntoView({block:'start'})
}
function options(anchor,rec,idx){
 if(trigger===anchor)return closeOptions()
 closeOptions()
 trigger=anchor
 anchor.setAttribute('aria-expanded','true')
 popup.replaceChildren()
 popup.setAttribute('aria-label','Tùy chọn '+rec.title)
 const action=(title,fn,cls)=>btn(popup,title,()=>{closeOptions(true);return fn()},cls)
 action('Chỉnh sửa',()=>openRecord(rec))
 action('Nhân bản',()=>{
  if(!allowed())return
  const copy=clone(rec);copy.id=crypto.randomUUID();copy.title+=' (bản sao)';copy.pin=false
  edit(copy);dirty=true
  if(matchMedia('(max-width:860px)').matches)$('editor').scrollIntoView()
 })
 if(idx>0)action('Đưa lên đầu',()=>move(rec.id,-Infinity))
 action(idx<0?'Xóa bản nháp':'Xóa',()=>{
  if(dirty)throw Error('Hãy lưu thay đổi trước khi xóa.')
  if(!confirm('Xóa “'+rec.title+'”'+(idx>=0&&state.draft[draftId(rec.id)]?' và bản nháp đi kèm':'')+'?'))return
  const live=clone(state.live)
  if(idx>=0)live[k].splice(idx,1)
  return commit('publish',{live,clear:draftId(rec.id)},item?.id===rec.id?live[k][Math.min(idx,live[k].length-1)]?.id:item?.id)
 },'danger')
 popup.hidden=false
 const r=anchor.getBoundingClientRect(),h=popup.offsetHeight
 popup.style.left=Math.max(8,Math.min(innerWidth-popup.offsetWidth-8,r.right-popup.offsetWidth))+'px'
 popup.style.top=Math.max(8,r.bottom+h+10>innerHeight?r.top-h-4:r.bottom+4)+'px'
 popup.firstChild.focus({preventScroll:true})
}
function rowActions(row,rec,idx){
 const tools=el('div');tools.className='row-controls';row.append(tools)
 function control(icon,label,fn){
  const b=btn(tools,icon,fn)
  b.title=label;b.setAttribute('aria-label',label+' · '+rec.title)
  return b
 }
 const more=control('⋯','Tùy chọn',()=>options(more,rec,idx))
 more.setAttribute('aria-expanded','false')
 more.setAttribute('aria-controls',popup.id)
 const arrows=el('div');arrows.className='arrows';tools.append(arrows)
 for(const [icon,label,delta] of [['↑','Lên',-1],['↓','Xuống',1]]){
  const b=control(icon,label,()=>move(rec.id,delta))
  arrows.append(b)
  b.disabled=idx<0||idx+delta<0||idx+delta>=state.live[k].length
  if(idx<0)b.title='Xuất bản trước khi sắp xếp'
 }
}
function list(){
 closeOptions()
 const data=state.live
 $('stats').textContent=['work','news','logos'].map(key=>data[key].filter(p=>!p.hidden).length+' '+names[key].toLowerCase()).join('    ·    ')+'   ·   '+Object.keys(state.draft).length+' bản nháp'
 for(let b of $('tabs').children)b.className=b.dataset.key===k?'on':''
 const box=$('entries'),offset=box.scrollTop;box.replaceChildren();$('orderHelp').hidden=k==='settings'
 $('query').hidden=$('add').hidden=k==='settings'
 if(k==='settings')return
 $('add').textContent='+ Thêm '+names[k].toLowerCase()
 for(let a of records()){
 const rec=state.draft[draftId(a.id)]||a
 if(!(rec.title+' '+rec.category).toLowerCase().includes($('query').value.toLowerCase()))continue
 const idx=data[k].findIndex(x=>x.id===a.id)
 const row=el('div');row.className='entry'+(mode==='edit'&&item?.id===a.id?' current':'')
 row.dataset.id=a.id;box.append(row)
 const b=btn(row,'',()=>openRecord(rec),'entry-open')
 rowActions(row,rec,idx)
 if(rec.cover){let img=new Image();img.draggable=false;img.alt='';img.src='/'+rec.cover;b.append(img)}
 const l=el('span',rec.title);l.append(el('small',(a.pin?'Đã ghim · ':'')+(state.draft[draftId(a.id)]?'Có nháp':a.hidden?'Đã ẩn':a.category||'Đang hiện')));b.append(l)
 if(idx<0)continue
 b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',a.id)
 row.ondragover=e=>{e.preventDefault();row.classList.add('dragover')};row.ondragleave=()=>row.classList.remove('dragover')
 row.ondrop=e=>{e.preventDefault();row.classList.remove('dragover');const id=e.dataTransfer.getData('text/plain');run(()=>move(id,a.id))}
 }
 box.scrollTop=offset
}
$('add').onclick=()=>{if(!busy&&allowed())edit()}
$('query').oninput=list
function field(box,obj,key,label,type='text',options=null){
 const l=el('label',label),i=el(options?'select':type==='area'?'textarea':'input')
 if(options)for(const [val,t] of Object.entries(options))i.add(new Option(t,val))
 else if(type!=='area')i.type=type
 if(type==='checkbox')i.checked=!!obj[key];else i.value=obj[key]??''
 if(type==='password'){i.autocomplete='new-password';i.minLength=12}
 i.oninput=()=>{obj[key]=type==='checkbox'?i.checked:i.value;dirty=true}
 l.append(i);box.append(l);return i
}
async function upload(f){
 if(!/^image\/(png|jpeg|webp)$/.test(f.type))throw Error('Chọn ảnh JPG, PNG hoặc WebP.')
 const img=await createImageBitmap(f),ratio=Math.min(1,2200/Math.max(img.width,img.height)),c=el('canvas')
 c.width=Math.round(img.width*ratio);c.height=Math.round(img.height*ratio)
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
 const blob=await new Promise(r=>c.toBlob(r,'image/webp',.91))
 return (await api('upload',blob)).key
}
function pictures(box,obj,key,label,single=false){
 const l=el('label',label),i=el('input');i.type='file';i.multiple=!single;i.accept='image/png,image/jpeg,image/webp';l.append(i);box.append(l)
 i.onchange=()=>run(async()=>{
 $('editor').inert=true
 try{for(let f of i.files){msg('Đang tối ưu và tải ảnh…');let src=await upload(f);if(single)obj[key]=src;else{obj[key].push(src);if(!item.cover)item.cover=src}dirty=true}msg('Ảnh đã tải lên. Hãy lưu nội dung.')}
 finally{$('editor').inert=false;draw()}
 })
 const arr=single?(obj[key]?[obj[key]]:[]):obj[key]
 arr.forEach((src,j)=>{const row=el('div');row.className='thumb';const im=new Image();im.src='/'+src;row.append(im);box.append(row)
 if(single)return
 reorder(row,arr,j)
 btn(row,'Làm bìa',()=>{item.cover=src;changed()})
 })
}
function changed(){dirty=true;const y=scrollY;draw();scrollTo(0,y)}
function reorder(row,a,i){
 if(i)btn(row,'Lên',()=>{a.splice(i-1,0,...a.splice(i,1));changed()})
 if(i<a.length-1)btn(row,'Xuống',()=>{a.splice(i+1,0,...a.splice(i,1));changed()})
 btn(row,'Gỡ',()=>{a.splice(i,1);changed()},'danger')
 row.draggable=true;row.ondragstart=e=>{e.stopPropagation();e.dataTransfer.setData('text/plain','row:'+i)}
 row.ondragover=e=>e.preventDefault()
 row.ondrop=e=>{e.preventDefault();e.stopPropagation();const t=e.dataTransfer.getData('text/plain');if(/^row:\d+$/.test(t)&&+t.slice(4)<a.length){a.splice(i,0,...a.splice(+t.slice(4),1));changed()}}
}
function edit(a,keepPosition=false){
 mode='edit';dirty=false;item=clone(a&&(state.draft[draftId(a.id)]||a)||{id:crypto.randomUUID(),title:'',category:'',body:'',date:new Date().toLocaleDateString('sv-SE').slice(0,k==='work'?4:10),cover:'',images:[]})
 list();draw();if(!keepPosition)scrollTo(0,0)
}
function section(t){root.replaceChildren();actions.replaceChildren();$('heading').textContent=t}
function prose(box,obj,key,label){
 const i=field(box,obj,key,label,'area'),row=el('div');row.className='tools';box.append(row)
 for(const [title,left,right] of [['Tiêu đề phụ','\n\n## ','\n\n'],['In đậm','**','**'],['In nghiêng','__','__']])btn(row,title,()=>{i.setRangeText(left+(i.value.slice(i.selectionStart,i.selectionEnd)||'Nội dung')+right,i.selectionStart,i.selectionEnd,'end');i.oninput();i.focus()})
}
function draw(){
 const a=item,existing=k!=='settings'&&state.live[k].find(p=>p.id===a.id)
 section(names[k])
 if(k==='settings'){
 for(let [key,title] of Object.entries({intro:'Tiêu đề giới thiệu',about:'Giới thiệu',mission:'Thông điệp',purpose:'Mục đích',cta:'Lời mời liên hệ',phone:'Điện thoại',email:'Email liên hệ',address:'Địa chỉ',zalo:'Liên kết Zalo',Facebook:'Facebook',YouTube:'YouTube',Instagram:'Instagram',Behance:'Behance'}))field(root,a,key,title,['about','intro'].includes(key)?'area':'text')
 pictures(root,a,'qr','Mã QR Zalo',true)
 }else{
 if(state.draft[draftId(a.id)]){root.append(el('p','Đang sửa bản nháp. Trang công khai chưa thay đổi.'));btn(root,'Bỏ bản nháp',()=>discard(false))}
 field(root,a,'title',k==='logos'?'Tên khách hàng':'Tiêu đề')
 if(k==='logos')field(root,a,'link','Liên kết dự án','text',{'':'Không liên kết',...Object.fromEntries(state.live.work.map(x=>[x.id,x.title]))})
 else{
 field(root,a,'category',k==='work'?'Lĩnh vực':'Chuyên mục')
 if(k==='work')field(root,a,'client','Khách hàng')
 field(root,a,'date',k==='news'?'Ngày đăng':'Năm thực hiện',k==='news'?'date':'text')
 }
 pictures(root,a,'cover',k==='logos'?'Logo khách hàng':'Ảnh bìa',true)
 if(k!=='logos'){
 prose(root,a,'body','Nội dung chính')
 root.append(el('p','Cách đoạn bằng một dòng trống. Tiêu đề phụ bắt đầu bằng ## và dấu cách.'))
 field(root,a,'cols','Bố cục bộ ảnh','text',{'':'Theo mẫu gốc',1:'Một cột',2:'Hai cột',3:'Ba cột'})
 pictures(root,a,'images','Thư viện ảnh')
 if(k==='work')field(root,a,'after','Câu chuyện sau bộ ảnh','area')
 a.blocks??=[]
 for(let [i,b] of a.blocks.entries()){
 const part=el('div');part.className='part';root.append(part)
 if(b.type==='image'){field(part,b,'cols','Số cột','text',{1:'1',2:'2',3:'3'});pictures(part,b,'images','Ảnh')}
 else if(b.type==='video')field(part,b,'content','Liên kết YouTube hoặc Vimeo')
 else prose(part,b,'content','Văn bản')
 let bar=el('div');bar.className='tools';part.append(bar);reorder(bar,a.blocks,i)
 }
 let bar=el('div');bar.className='tools';root.append(bar)
 for(let [type,t] of [['text','Văn bản'],['image','Hình ảnh'],['video','Video']])btn(bar,'+ '+t,()=>{a.blocks.push({type,content:'',images:[],cols:1});changed()})
 field(root,a,'seoTitle','Tiêu đề SEO (tùy chọn)');field(root,a,'seo','Mô tả SEO (tùy chọn)')
 }
 field(root,a,'pin','Ghim lên trước','checkbox');field(root,a,'hidden','Ẩn trên website','checkbox')
 if(existing){
 const bar=el('div');bar.className='tools';root.append(bar)
 for(let [t,v] of [['Đưa lên đầu',-Infinity],['Lên',-1],['Xuống',1]])btn(bar,t,()=>move(a.id,v))
 btn(bar,'Nhân bản',()=>{let b=clone(a);b.id=crypto.randomUUID();b.title+=' (bản sao)';b.pin=false;edit(b);dirty=true})
 btn(bar,'Xóa',()=>discard(true),'danger')
 }
 btn(actions,'Lưu nháp',()=>commit('save',{kind:k,record:item},item.id))
 }
 btn(actions,'Xem trước',async()=>{let r=await api('preview',{live:candidate(),kind:k,id:a.id});document.querySelector('iframe').srcdoc=r.html;document.querySelector('dialog').showModal()})
 btn(actions,'Xuất bản',()=>commit('publish',{live:candidate(),clear:draftId(a.id)},a.id),'primary')
}
function candidate(){const m=clone(state.live);if(k==='settings')m.settings=item;else{const list=m[k],i=list.findIndex(x=>x.id===item.id);if(i===-1)list.unshift(item);else list[i]=item;sorted(list)}return m}
async function commit(action,body,id,keepPosition=false){
 $('desk').inert=true
 try{
 let r=await api(action,{rev:state.rev,...body});state=r.doc;dirty=false
 if(k!=='settings'&&id)edit(records().find(x=>x.id===id),keepPosition);else first()
 msg((action==='save'?'Đã lưu nháp.':'Đã cập nhật website.')+r.note)
 }finally{$('desk').inert=false}
}
async function move(id,to){
 if(dirty)throw Error('Hãy lưu nội dung trước khi đổi thứ tự.')
 const m=clone(state.live),arr=m[k],i=arr.findIndex(x=>x.id===id),j=typeof to==='string'?arr.findIndex(x=>x.id===to):Math.min(arr.length-1,Math.max(0,i+to))
 if(i<0||j<0)throw Error('Hãy xuất bản trước khi sắp xếp.')
 if(i===j)return
 arr[i].pin=!!arr[j].pin;arr.splice(j,0,...arr.splice(i,1));await commit('publish',{live:m},id,true)
 const row=Array.from($('entries').children).find(x=>x.dataset.id===id)
 row?.scrollIntoView({block:'nearest'})
 if(row&&typeof to==='number'){
  const controls=row.querySelectorAll('.arrows button')
  const next=controls[to<0?0:1]
  ;(next.disabled?row.querySelector('.row-controls button'):next).focus({preventScroll:true})
 }
}
function discard(full){
 if(!confirm(full?'Xóa mục này và cả bản nháp?':'Bỏ bản nháp?'))return
 let m=clone(state.live);if(full)m[k]=m[k].filter(x=>x.id!==item.id)
 return commit('publish',{live:m,clear:draftId(item.id)})
}
$('editor').onsubmit=e=>e.preventDefault()
$('close').onclick=()=>document.querySelector('dialog').close()
$('account').onclick=()=>run(accounts)
async function accounts(){
 if(!allowed())return
 mode='users';dirty=false;section('Tài khoản');scrollTo(0,0)
 if(user.owner){
 const users=await api('users')
 for(let u of users){
 let row=el('div');row.className='thumb';row.append(el('span',u.email+(u.owner?' · Chủ website':'')));root.append(row)
 if(!u.owner){
 btn(row,'Đặt lại mật khẩu',()=>{email.value=u.email;email.readOnly=true;add.textContent='Lưu mật khẩu mới';pw.focus()})
 btn(row,'Thu hồi',async()=>{if(confirm('Thu hồi quyền của '+u.email+'?')){await api('users',{email:u.email,action:'remove'});await accounts()}},'danger')}
 }
 let f={},email=field(root,f,'email','Email biên tập viên','email'),pw=field(root,f,'pass','Mật khẩu riêng, từ 12 ký tự','password')
 const add=btn(root,'Thêm tài khoản',async()=>{await api('users',{action:email.readOnly?'reset':'add',email:email.value,secret:await hash(email.value,pw.value)});dirty=false;await accounts();msg('Đã lưu tài khoản.')},'primary')
 root.append(el('p','Biên tập viên được sửa nội dung, không được quản lý tài khoản.'))
 }
 const obj={};root.append(el('h2','Đổi mật khẩu của tôi'))
 field(root,obj,'old','Mật khẩu hiện tại','password');field(root,obj,'next','Mật khẩu mới','password')
 btn(actions,'Đổi mật khẩu',async()=>{await api('password',{email:user.email,current:await hash(user.email,obj.old||''),secret:await hash(user.email,obj.next||'')});dirty=false;location.reload()})
}
$('history').onclick=()=>{if(!allowed())return;dirty=false;mode='history';section('20 phiên bản gần nhất');scrollTo(0,0)
 if(!state.history.length)root.append(el('p','Chưa có thay đổi.'))
 for(let h of state.history){let row=el('div');row.className='thumb';row.append(el('span','Bản '+h.rev+' · '+new Date(h.time).toLocaleString('vi-VN')));root.append(row);btn(row,'Khôi phục',()=>{if(confirm('Khôi phục toàn bộ nội dung về phiên bản này?'))return commit('revert',{key:h.key})})}}
start().catch(e=>msg(e.message))
