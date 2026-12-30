// Reuse the game's own controls. This menu never changes visits or grants access.
const panel=document.getElementById('city-directory')
const labels={
 fr:['Missions','Carte mondiale','Commerces','Arsenal','Profil','Visite accessible','Retour aux services'],
 en:['Missions','World map','Shops','Arsenal','Profile','Accessible tour','Back to services'],
 de:['Missionen','Weltkarte','Geschäfte','Arsenal','Profil','Barrierefreie Tour','Zurück zu Diensten'],
 es:['Misiones','Mapa mundial','Tiendas','Arsenal','Perfil','Visita accesible','Volver a servicios'],
 ru:['Задания','Карта мира','Магазины','Арсенал','Профиль','Доступный тур','К услугам'],
 uk:['Завдання','Карта світу','Крамниці','Арсенал','Профіль','Доступний тур','До послуг'],
 zh:['任务','世界地图','商店','装备库','个人资料','无障碍参观','返回服务'],
 ar:['المهام','خريطة العالم','المتاجر','الترسانة','الملف الشخصي','جولة ميسّرة','العودة إلى الخدمات']
}
if(panel){
 const byId=id=>document.getElementById(id)
 const language=byId('notebookGameLanguage')
 const menu=byId('cityQuickServices')
 const targets=['cityJourneys','heritageAtlasOpen','cityShops','cityRelics','playerProgressPanel','accessibleTour']
 const returns=[]
 const shortcuts=targets.map((id,i)=>{
  const section=byId(id)
  const button=document.createElement('button')
  button.type='button'
  button.setAttribute('aria-controls',id)
  menu.append(button)
  if(i===1){
   button.onclick=()=>{
    panel.querySelector('[data-notebook-view="map"]').click()
    section.focus()
    section.click()
   }
   return button
  }
  const back=document.createElement('button')
  back.type='button'
  back.className='city-quick-return'
  back.onclick=()=>{
   button.focus({preventScroll:true})
   button.scrollIntoView({block:'center'})
  }
  returns.push(back)
  if(section.tagName==='DETAILS')section.querySelector('summary').after(back)
  else byId('journeySelect').after(back)
  button.onclick=()=>{
   if(section.tagName==='DETAILS')section.open=true
   if(i===0)byId('notebookRoutes').click()
   else {
    const summary=section.querySelector('summary')
    summary.focus({preventScroll:true})
    summary.scrollIntoView({block:'center'})
   }
  }
  return button
 })
 function translate(){
  const words=labels[language.value]||labels[document.documentElement.lang]||labels.fr
  shortcuts.forEach((button,i)=>{button.textContent=words[i]})
  returns.forEach(button=>{button.textContent=words[6]})
 }
 const services=panel.querySelector('[data-notebook-view="services"]')
 services.addEventListener('click',()=>{translate();panel.scrollTop=0})
 language.addEventListener('change',translate)
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 translate()
}
