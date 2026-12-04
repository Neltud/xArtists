// Local cultural progression and bounded interior layouts. No financial or wallet state.
export const quests={
 museum:{title:"Les formes du regard",question:"Quel mouvement artistique représente plusieurs points de vue dans une même composition ?",answers:["Le cubisme","Le pointillisme","Le fauvisme"],correct:0,explanation:"Le cubisme déconstruit la perspective unique, notamment chez Braque et Picasso."},
 "nft-factory":{title:"L'atelier des empreintes",question:"Quel procédé permet de comparer l'intégrité de deux fichiers numériques ?",answers:["Changer leur extension","Comparer leurs empreintes cryptographiques","Réduire leur taille"],correct:1,explanation:"Une empreinte cryptographique permet de détecter une modification ; elle ne certifie pas à elle seule la qualité ou l'auteur."},
 lia:{title:"L'oracle et la preuve",question:"Que doit faire un agent IA avant de présenter une information incertaine comme un fait ?",answers:["Inventer une source","Se fier à sa popularité","Vérifier ses sources et indiquer son incertitude"],correct:2,explanation:"Une réponse fiable distingue faits, hypothèses et limites des preuves."},
 dao:{title:"La cité délibère",question:"Quel principe réduit les conflits d'intérêts lors d'une décision collective ?",answers:["La transparence et des règles de vote explicites","L'absence de règles","Le secret sur les intérêts personnels"],correct:0,explanation:"La transparence des intérêts et des règles de décision favorise une gouvernance responsable."},
 legal:{title:"Les droits du créateur",question:"Posséder un NFT transfère-t-il automatiquement tous les droits d'auteur associés ?",answers:["Toujours","Non, les droits dépendent notamment des licences et contrats","Uniquement quand le NFT est rare"],correct:1,explanation:"Le transfert d'un jeton et le transfert de droits d'auteur sont distincts."}
};
const profiles={
 explore:{role:"Médiateur culturel",desk:"Table de curation",objects:[[-3,-2,2,1.3,1.4],[3,-2,2,1.3,1.4],[0,-5,2,1,1.4]]},
 create:{role:"Architecte numérique",desk:"Atelier de conception",objects:[[-3,-2,2,1,2],[3,-2,2,1,2],[0,-5,3,1,1.4]]},
 intelligence:{role:"Guide scientifique",desk:"Terminal de recherche",objects:[[-3,-2,1.6,2.4,1.6],[3,-2,1.6,2.4,1.6],[0,-5,2.8,1.2,1.5]]},
 finance:{role:"Médiateur économique",desk:"Comptoir d'information",objects:[[-3,-2,2.2,1.1,1.4],[3,-2,2.2,1.1,1.4],[0,-5,3,1.2,1.4]]},
 workspace:{role:"Agent d'accueil",desk:"Bureau des services",objects:[[-3,-2,2,1,1.7],[3,-2,2,1,1.7],[0,-5,3,1.2,1.4]]}
};
export function interiorFor(b){
 const p=profiles[b.group]||profiles.workspace;
 return {id:b.id,width:14,depth:16,height:4.7,role:p.role,desk:p.desk,objects:p.objects.map(([x,z,w,h,d])=>({x,z,w,h,d})),entry:{x:0,z:5.7},terminal:{x:0,z:1.6},quest:quests[b.id]||null};
}
export function insideBlocked(room,x,z,r=.55){
 return !Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>room.width/2-r||Math.abs(z)>room.depth/2-r||room.objects.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
}
export function insideMove(room,p,dx,dz){let {x,z}=p;if(!insideBlocked(room,x+dx,z))x+=dx;if(!insideBlocked(room,x,z+dz))z+=dz;return{x,z}}
export function nearTerminal(room,p){return Math.hypot(p.x-room.terminal.x,p.z-room.terminal.z)<=2.1}
export function freshProgress(){return {visited:[],solved:[]}}
export function readProgress(raw,ids){try{const p=JSON.parse(raw);return {visited:[...new Set((Array.isArray(p?.visited)?p.visited:[]).filter(id=>ids.includes(id)))],solved:[...new Set((Array.isArray(p?.solved)?p.solved:[]).filter(id=>Object.hasOwn(quests,id)&&ids.includes(id)))]}}catch{return freshProgress()}}
export function visit(progress,id,ids){if(ids.includes(id)&&!progress.visited.includes(id))progress.visited.push(id);return progress}
export function answer(progress,id,index){if(!Object.hasOwn(quests,id)||!progress.visited.includes(id)||quests[id].correct!==index)return false;if(!progress.solved.includes(id))progress.solved.push(id);return true}
export function xp(progress){return progress.visited.length*10+progress.solved.length*100}
export function cityLight(seconds){const phase=((seconds%240)+240)%240/240,day=.25+.75*(.5+.5*Math.cos((phase-.25)*Math.PI*2));return {day,hour:(6+24*phase)%24}}
export function pedestrians(seconds){return Array.from({length:15},(_,i)=>{const a=((seconds*(.8+(i%3)*.14)+i*18.7)%544+544)%544;return {x:-136+(a<=272?a:544-a),z:i%2?1.15:-1.15,color:[.45+(i%4)*.1,.42+(i%3)*.12,.8]}})}
