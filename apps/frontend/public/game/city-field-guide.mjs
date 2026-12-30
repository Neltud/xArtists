import {localMapProjection} from './city-exploration.mjs'

// A tap suggests a location. Only the explicit route button starts guidance.
export function pickPlace(places,player,width,height,x,y){
 const p=localMapProjection(player,width,height)
 let best=null,limit=12
 for(const b of places){
  const u=p.x(b.x),v=p.z(b.z)
  if(u<0||u>width||v<0||v>height)continue
  const distance=Math.hypot(x-u,y-v)
  if(distance<limit){best=b;limit=distance}
 }
 return best
}

export function mountGuide({places,player,inside,enabled,open,route,label,mission,copy}){
 const get=id=>document.getElementById(id)
 const make=(tag,parent)=>parent.appendChild(document.createElement(tag))
 const mini=get('miniMap'),drawer=get('city-directory')
 const box=document.createElement('section')
 box.id='fieldGuide'
 get('notebookContext').after(box)
 const line=make('div',box),select=make('select',line),go=make('button',line)
 const journal=make('div',box),detail=make('div',journal),title=make('strong',detail)
 const objective=make('small',detail),follow=make('button',journal)
 go.type=follow.type='button'
 let selected=''
 function sync(){
  const m=mission()
  title.textContent=m.progress
  objective.textContent=m.lesson
  follow.disabled=!m.next
  follow.textContent=get('journeyNext').textContent
  journal.hidden=!m.progress
  go.disabled=!select.value||inside()?.id===select.value
  go.textContent=copy()
  select.setAttribute('aria-label',get('notebookFind').textContent)
 }
 function refresh(){
  const options=places.map(b=>new Option(label(b),b.id)).sort((a,b)=>a.text.localeCompare(b.text))
  select.replaceChildren(new Option(get('notebookFind').textContent,''),...options)
  select.value=selected
  sync()
 }
 select.onchange=()=>{selected=select.value;sync()}
 go.onclick=()=>{
  const b=places.find(b=>b.id===select.value)
  if(b&&inside()?.id!==b.id)route(b)
 }
 follow.onclick=()=>get('journeyNext').click()
 const observer=new MutationObserver(()=>{if(!drawer.hidden)refresh()})
 observer.observe(drawer,{attributes:true,attributeFilter:['hidden']})

 get('notebookGameLanguage').addEventListener('change',refresh)

 if(!drawer.hidden)refresh()
 mini.tabIndex=0
 mini.setAttribute('aria-label',get('notebookFind').textContent+' · GPS')
 mini.setAttribute('role','button')
 mini.setAttribute('aria-haspopup','dialog')
 mini.setAttribute('aria-controls',drawer.id)
 function activate(event){
  if(!enabled())return
  const rect=mini.getBoundingClientRect()
  const pin=event&&!inside()&&rect.width&&rect.height?pickPlace(places,player,mini.width,mini.height,
    (event.clientX-rect.left)*mini.width/rect.width,(event.clientY-rect.top)*mini.height/rect.height):null
  selected=pin?.id||''
  open()
  refresh()
  ;(pin?go:select).focus({preventScroll:true})
  box.scrollIntoView({block:'center'})
 }
 mini.addEventListener('click',e=>activate(e.detail?e:null))
 mini.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!e.repeat)activate(null)}
 })
 return ()=>{if(!drawer.hidden)sync()}
}
