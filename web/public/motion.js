(()=>{
 const topButton=document.querySelector('.top')
 const video=document.querySelector('.film video')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 function update(){topButton.classList.toggle('on',scrollY>360)}
 topButton.hidden=false
 topButton.addEventListener('click',()=>window.scrollTo(0,0))
 window.addEventListener('scroll',update,{passive:true})
 window.addEventListener('pageshow',update)
 update()
 const root=document.documentElement
 const switches=document.querySelectorAll('.motion-switch')
 const film=video?.parentElement
 const requested=new URLSearchParams(location.search).get('motion')
 let preference=['on','off'].includes(requested)?requested:null
 try{
  if(preference) localStorage.setItem('idmax.motion',preference)
  else preference=localStorage.getItem('idmax.motion')
 }catch{}
 let enabled=false,timer
 function fallback(){
  if(video&&enabled&&!document.hidden){
   film.classList.remove('playing')
   film.classList.add('backup')
  }
 }
 function playback(){
  if(!video)return
  clearTimeout(timer)
  if(!enabled||document.hidden){
   film.classList.remove('playing','backup')
   video.pause()
   return
  }
  video.muted=true
  timer=setTimeout(fallback,2400)
  video.play().catch(fallback)
 }
 video?.addEventListener('playing',()=>{
  if(!enabled)return
  clearTimeout(timer)
  film.classList.add('playing')
  film.classList.remove('backup')
 })
 video?.addEventListener('error',fallback)
 video?.addEventListener('pause',fallback)
 video?.addEventListener('waiting',()=>{clearTimeout(timer);timer=setTimeout(fallback,1500)})
 function apply(){
  enabled=preference?preference==='on':!reduce.matches
  root.classList.toggle('motion-on',enabled)
  root.classList.toggle('motion-off',!enabled)
  for(const button of switches){
   button.hidden=false
   button.setAttribute('aria-label',enabled?'Dừng hiệu ứng':'Bật hiệu ứng')
  }
  playback()
 }
 for(const button of switches)button.addEventListener('click',()=>{
  preference=enabled?'off':'on'
  try{localStorage.setItem('idmax.motion',preference)}catch{}
  apply()
 })
 apply()
 document.addEventListener('visibilitychange',playback)
 window.addEventListener('pageshow',e=>{if(e.persisted)playback()})
 reduce.addEventListener?.('change',apply)
 if(!('IntersectionObserver' in window))return
 const groups='.intro,.mission,.cta,.partners h2,.partners>div>*,.cards a,.story,.related>h2,footer>div,.detail .gallery img,.detail .pictures img,.detail .case,.detail .prose,.detail article>img,.detail article>p,.detail article>h2,.detail article>.meta,.pagination,.detail iframe'
 const handle=entries=>{
  for(const {target,isIntersecting,boundingClientRect:r} of entries){
   const layer=target.matches('.intro,.mission,.cta')
   if(isIntersecting && (!layer || r.top<innerHeight*.7 && r.bottom>innerHeight*.2)){
    target.classList.remove('pending')
    target.classList.add('in-view')
    if(target.matches('.gallery img,.pictures img,article>img'))target.classList.add('project-enter')
   }else if((r.bottom<=0||r.top>=innerHeight-1)&& (layer||!target.getAnimations?.().some(a=>a.playState==="running"))){
    target.classList.remove('in-view','project-enter')
    if(layer)target.classList.add('pending')
   }
  }
 }
 const observer=new IntersectionObserver(handle)
 let layers
 function setLayers(){
 layers?.disconnect()
 layers=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   target.classList.remove('pending')
   target.classList.add('in-view')
  }
 },{rootMargin:'-'+Math.round(innerHeight*.2)+'px 0px -'+Math.round(innerHeight*.3)+'px 0px'})
 document.querySelectorAll(".intro,.mission,.cta").forEach(el=>layers.observe(el))
 }
 setLayers()
 window.addEventListener("resize",setLayers)
 document.querySelectorAll(groups).forEach(el=>{
  if(el.matches('.partners>div>*'))el.style.setProperty('--lag',(Array.from(el.parentElement.children).indexOf(el)%4)*95+'ms')
  if(el.matches('.intro,.mission,.cta')){
   el.classList.add('pending')
  }
  observer.observe(el)
 })
})()
