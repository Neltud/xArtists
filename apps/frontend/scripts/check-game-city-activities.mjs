import assert from 'node:assert/strict'
import {waitForRead} from './check-game-poll.mjs'
import {freeParcels,buildings} from '../public/game/city-map.mjs'

const wait=(root,selector,hasText)=>root.locator(selector).filter({hasText}).waitFor({timeout:30000})
const focusIs=(root,selector)=>root.locator(selector).evaluate(el=>document.activeElement===el)

export async function checkCityActivities(browser,origin){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 try{
  await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
  const page=await context.newPage(),errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const activity=page.frameLocator('#serviceFrame')
  await page.goto(origin+'/game/?place=venues',{waitUntil:'domcontentloaded'})
  await wait(page,'#renderStatus','Ville 3D locale')
  await page.locator('#menuToggle').tap()
  await wait(page,'#count','1 / 48')
  assert.equal(await page.locator('#notebookArchitecture').isVisible(),false)
  assert.equal(await page.locator('.notebook-route').textContent(),'Sur place')
  assert(await page.locator('.notebook-route').isDisabled())
  const arcadeUrl=page.url()
  await page.locator('#notebookPlayArcade').tap()
  await activity.locator('#city').waitFor()
  await wait(activity,'#rep','0/3 missions')
  assert(await activity.locator('#standaloneNav').isHidden())
  assert(await page.locator('#serviceClassic').isHidden())
  await page.locator('#serviceClose').tap()
  await page.locator('#city-directory').waitFor()
  assert(await focusIs(page,'#notebookPlayArcade'))
  assert.equal(page.url(),arcadeUrl)

  await page.goto(origin+'/game/?place=makers-house',{waitUntil:'domcontentloaded'})
  await wait(page,'#renderStatus','Ville 3D locale')
  await page.locator('#menuToggle').tap()
  await wait(page,'#count','2 / 48')
  await page.locator('#notebookArchitecture').tap()
  await activity.locator('#theme').selectOption('ivory')
  await activity.locator('#saveDraft').tap()
  await wait(activity,'#draftStatus','Brouillon enregistré')
  const [exported]=await Promise.all([page.waitForEvent('download',{timeout:30000}),activity.locator('#export').tap()])
  assert.equal(exported.suggestedFilename(),'xartists-room.gltf')
  assert.equal(await exported.failure(),null)
  await page.locator('#serviceClose').tap()
  await page.locator('#city-directory').waitFor()
  assert(await focusIs(page,'#notebookArchitecture'))
  await page.locator('#notebookArchitecture').tap()
  await wait(activity,'#draftStatus','Brouillon local restauré')
  assert.equal(await activity.locator('#theme').inputValue(),'ivory')
  await page.locator('#serviceClose').tap()
  await page.locator('#city-directory').waitFor()
  const venues=buildings.find(b=>b.id==='venues')
  const route=page.getByRole('button',{name:'Itinéraire vers '+venues.name,exact:true})
  const scene=await page.locator('.stage').boundingBox(),drawer=await page.locator('#city-directory').boundingBox()
  assert(scene&&drawer&&(drawer.y>=scene.y+scene.height-1||scene.y>=drawer.y+drawer.height-1),'le carnet ne cache pas la scène')
  await route.tap()
  await page.locator('#city-directory').waitFor({state:'hidden'})
  await wait(page,'#navigationCue',venues.name)
  await page.locator('#leaveBuilding').tap()
  await wait(page,'#navigationCue',venues.name)
  await page.locator('#menuToggle').tap()
  await page.locator('#clearRoute').tap()
  await wait(page,'#waypoint','Aucune destination')
  assert(await focusIs(page,'#waypoint'))

  const [parcel]=freeParcels()
  const [x0,z0,x1,z1]=parcel.rect
  await page.addInitScript(({x,z})=>{
   if(window.top!==window||sessionStorage.getItem('city-activities-parcel'))return
   sessionStorage.setItem('city-activities-parcel','1')
   localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:{x,z},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}))
  },{x:(x0+x1)/2,z:(z0+z1)/2})
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'})
  await wait(page,'#enter','Concevoir')
  const cityUrl=page.url()
  await page.locator('#enter').tap()
  await activity.locator('#parcelId').waitFor()
  // The select is present in static HTML before the module populates its options.
  // Wait for the actual requested parcel, not just for the control to exist.
  await waitForRead(()=>activity.locator('#parcelId').inputValue(),value=>value===parcel.id,{label:'requested architecture parcel initialized'})
  assert.equal(await activity.locator('#parcelId').inputValue(),parcel.id)
  await page.locator('#serviceClose').tap()
  await waitForRead(()=>focusIs(page,'#enter'),Boolean,{label:'focus returned to street'})
  assert.equal(page.url(),cityUrl)
  assert(await focusIs(page,'#enter'))
  assert.deepEqual(errors,[])
 }finally{await context.close()}

 const fallback=await browser.newContext()
 try{
  await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:original.call(this,type,...args)}})
  const page=await fallback.newPage()
  await page.goto(origin+'/game/?place=venues',{waitUntil:'domcontentloaded'})
  await wait(page,'#renderStatus','WebGL indisponible')
  const maker=buildings.find(b=>b.id==='makers-house')
  await page.locator('#accessiblePlace').selectOption(maker.id)
  await page.locator('#accessibleVisit').click()
  await page.getByRole('button',{name:'Visite accessible : '+buildings.find(b=>b.id==='venues').name,exact:true}).click()
  assert.equal(await page.locator('#accessiblePlace').inputValue(),'venues')
  assert(await focusIs(page,'#accessibleVisit'))
  assert(new URL(page.url()).searchParams.get('place')==='makers-house','le bouton doit préparer la visite, pas déplacer le joueur')
 }finally{await fallback.close()}
 console.log('PASS city services: arcade, architecture, parcel, route, cancellation, focus and no-WebGL fallback')
}
