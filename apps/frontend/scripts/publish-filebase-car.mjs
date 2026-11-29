import {open,readFile,stat} from 'node:fs/promises'
import {parseArgs} from 'node:util'
import {inspectPilotCar,publishPilotCar,MAX_CAR_BYTES} from './lib/filebase-car-pilot.mjs'
try{
 const {values}=parseArgs({options:{
  archive:{type:'string'},manifest:{type:'string'},publish:{type:'boolean'},
  'confirm-root':{type:'string'},receipt:{type:'string'},help:{type:'boolean',short:'h'}
 }})
 if(values.help){
  console.log('Offline: node scripts/publish-filebase-car.mjs --archive collection.car --manifest collection.json')
  console.log('Publish: add --publish --confirm-root CID --receipt NEW-RECEIPT.json; FILEBASE_IPFS_TOKEN from secure environment')
 }else{
  if(!values.archive||!values.manifest)throw new Error('Provide --archive and --manifest')
  if((await stat(values.archive)).size>MAX_CAR_BYTES||(await stat(values.manifest)).size>2*1024*1024)throw new Error('Pilot size limit exceeded')
  const bytes=await readFile(values.archive),manifest=JSON.parse(await readFile(values.manifest,'utf8'))
  if(!values.publish){
   console.log(JSON.stringify({...await inspectPilotCar(bytes,manifest),status:'offline_only',public_read_verified:false,persistence_verified:false},null,2))
  }else{
   if(!values.receipt||!values['confirm-root'])throw new Error('Explicit root and a new receipt path required')
   const recordAttempt=async receipt=>{
    const f=await open(values.receipt,'wx',0o600)
    try{await f.writeFile(JSON.stringify(receipt,null,2)+'\n');await f.sync()}finally{await f.close()}
   }
   const result=await publishPilotCar(bytes,manifest,{token:process.env.FILEBASE_IPFS_TOKEN,confirmRoot:values['confirm-root'],recordAttempt})
   // The original immutable attempt receipt is retained even after success.
   // stdout is the separate provider observation, not public availability.
   console.log(JSON.stringify(result,null,2))
  }
 }
}catch(error){
 console.error(error.message)
 process.exitCode=1
}
