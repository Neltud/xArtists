import type { ArtCollectionDraft, ArtMetadata } from './artCollectionPaper.mjs'
import { MAX_LOCAL_COLLECTION_BYTES, MAX_LOCAL_COLLECTION_EDITIONS } from './collectionArchive.mjs'

const SIZE=768
const palettes:Record<string,string[]> = {
  Midnight:['#100c2b','#493c92','#a9a0f4'], Iris:['#251448','#8655c5','#f2caff'],
  Copper:['#281b26','#b66e56','#ffe0aa'], Dawn:['#f5c5b8','#d57c9a','#275d54'],
  Dusk:['#11172d','#536c82','#d6c6dd'], Graphite:['#17181b','#888c92','#efeeea'],
  Chalk:['#eee9df','#a5a09a','#25272b'],
}
const accent:Record<string,string>={Silver:'#dce3f3',Electric:'#b6f766',Gold:'#ffd078'}
const requireThat=(valid:unknown)=>{if(!valid)throw new Error('factory_render_invalid_template')}
function randomFor(seed:string){
  let state=2166136261
  for(let i=0;i<seed.length;i++)state=Math.imul(state^seed.charCodeAt(i),16777619)>>>0
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}
const trait=(edition:ArtMetadata,name:string)=>edition.attributes.find(a=>a.trait_type===name)?.value || ''
function ellipse(ctx:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,angle=0){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill()
}

/** Template-only original procedural rendering. No external images, text or AI.
 * The design is seeded; PNG encoding may differ between browser engines.
 */
export function drawFactoryEdition(ctx:CanvasRenderingContext2D,art:ArtCollectionDraft,edition:ArtMetadata){
  requireThat(art.mode==='template'&&['chromatic','botanical','monochrome'].includes(art.template||'')&&
    /^[a-f0-9]{64}$/.test(art.planDigest)&&Number.isSafeInteger(edition.edition)&&edition.edition>=1)
  const template=art.template
  const background=trait(edition,template==='chromatic'?'Background':template==='botanical'?'Atmosphere':'Surface')
  const colors=palettes[background]
  requireThat(colors)
  const random=randomFor(art.planDigest+':'+edition.edition+':'+template)
  ctx.save()
  try{
    ctx.setTransform(1,0,0,1,0,0)
    ctx.clearRect(0,0,SIZE,SIZE)
    const gradient=ctx.createLinearGradient(0,0,SIZE,SIZE)
    gradient.addColorStop(0,colors[0]);gradient.addColorStop(1,colors[1])
    ctx.fillStyle=gradient;ctx.fillRect(0,0,SIZE,SIZE)
    if(template==='chromatic'){
      const shape=trait(edition,'Geometry'), tone=accent[trait(edition,'Accent')]
      requireThat(['Circles','Triangles','Orbit'].includes(shape)&&tone)
      for(let i=0;i<24;i++){
        const x=90+random()*588,y=90+random()*588,r=22+random()*120
        ctx.globalAlpha=.22+random()*.56;ctx.fillStyle=i%3===0?tone:colors[2]
        if(shape==='Circles')ellipse(ctx,x,y,r,r)
        else if(shape==='Triangles'){
          const a=random()*Math.PI*2
          ctx.beginPath()
          for(let j=0;j<3;j++){
            const t=a+j*Math.PI*2/3,px=x+Math.cos(t)*r,py=y+Math.sin(t)*r
            if(j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)
          }
          ctx.closePath();ctx.fill()
        }else{
          ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=2+random()*8
          ctx.beginPath();ctx.ellipse(x,y,r,r*.32,random()*Math.PI,0,Math.PI*2);ctx.stroke()
        }
      }
    }else if(template==='botanical'){
      const flora=trait(edition,'Flora'),texture=trait(edition,'Texture')
      requireThat(['Iris Flower','Fern','Lotus'].includes(flora)&&['Paper','Oil Paint'].includes(texture))
      ctx.globalAlpha=texture==='Paper'?.10:.20
      ctx.fillStyle=colors[2]
      for(let i=0;i<600;i++){
        const x=random()*SIZE,y=random()*SIZE
        ctx.fillRect(x,y,texture==='Paper'?1+random()*2:3+random()*9,texture==='Paper'?1:2+random()*4)
      }
      ctx.globalAlpha=.84;ctx.strokeStyle=colors[2];ctx.lineWidth=4
      for(let i=0;i<7;i++){
        const x=110+random()*548,y=210+random()*260
        ctx.beginPath();ctx.moveTo(x,690);ctx.quadraticCurveTo(x-70,y+120,x,y);ctx.stroke()
        if(flora==='Fern'){
          for(let j=0;j<7;j++){
            const yy=y+j*27
            ctx.fillStyle=j%2?colors[0]:colors[2]
            ellipse(ctx,x-28,yy,37,11,-.7);ellipse(ctx,x+28,yy,37,11,.7)
          }
        }else{
          const petals=flora==='Lotus'?10:5
          for(let j=0;j<petals;j++){
            const a=j*Math.PI*2/petals
            ctx.fillStyle=j%2?colors[2]:'#e4c4db'
            ellipse(ctx,x+Math.cos(a)*31,y+Math.sin(a)*31,flora==='Lotus'?43:35,16,a)
          }
          ctx.fillStyle='#f0c67a';ellipse(ctx,x,y,10,10)
        }
      }
    }else{
      const gesture=trait(edition,'Gesture'),mood=trait(edition,'Mood')
      requireThat(['Contour','Brushstroke'].includes(gesture)&&['Quiet','Bold'].includes(mood))
      ctx.strokeStyle=colors[2];ctx.lineCap='round'
      const count=mood==='Bold'?32:15
      for(let i=0;i<count;i++){
        const x=70+random()*628,y=70+random()*628
        ctx.lineWidth=gesture==='Contour'?1+random()*3:7+random()*22
        ctx.globalAlpha=.18+random()*.65
        ctx.beginPath();ctx.moveTo(x,y)
        ctx.bezierCurveTo(x-160+random()*320,y-150,x+160-random()*320,y+120,70+random()*628,70+random()*628)
        ctx.stroke()
      }
    }
    ctx.globalAlpha=.75;ctx.strokeStyle=colors[2];ctx.lineWidth=1.5
    ctx.strokeRect(24,24,SIZE-48,SIZE-48)
  }finally{ctx.restore()}
}

export async function renderFactoryTemplateFiles(art:ArtCollectionDraft,{signal,onProgress}:{signal?:AbortSignal;onProgress?:(done:number,total:number)=>void}={}):Promise<File[]>{
  requireThat(art.mode==='template'&&art.quantity>=1&&art.quantity<=MAX_LOCAL_COLLECTION_EDITIONS&&art.editions.length===art.quantity)
  const canvas=document.createElement('canvas');canvas.width=SIZE;canvas.height=SIZE
  const ctx=canvas.getContext('2d')
  if(!ctx)throw new Error('factory_render_canvas_unavailable')
  const files:File[]=[];let total=0
  try{
    for(const [index,edition] of art.editions.entries()){
      signal?.throwIfAborted()
      requireThat(edition.edition===index+1)
      drawFactoryEdition(ctx,art,edition)
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value&&value.type==='image/png'?resolve(value):reject(new Error('factory_render_png_failed')),'image/png'))
      signal?.throwIfAborted()
      total+=blob.size
      if(total>MAX_LOCAL_COLLECTION_BYTES||blob.size>16*1024*1024)throw new Error('collection_local_capacity')
      files.push(new File([blob],'edition-'+String(edition.edition).padStart(4,'0')+'.png',{type:'image/png'}))
      onProgress?.(files.length,art.quantity)
      // Let mobile browsers process cancellation and progress between images.
      await new Promise<void>(resolve=>setTimeout(resolve,0))
    }
    return files
  }finally{canvas.width=0;canvas.height=0}
}
