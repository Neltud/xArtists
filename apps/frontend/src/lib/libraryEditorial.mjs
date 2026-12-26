// Bibliographic facts and direct reader links only. No copyrighted covers,
// files, ingestion, sublicensing or partner affiliation.
export const libraryThemes=Object.freeze(['Tous','Arts','Architecture','Civilisations','Littérature','Techniques']);
const book=(id,title,author,era,language,theme,summary,gutenberg)=>Object.freeze({id,title,author,era,language,theme,summary,source:'Project Gutenberg',href:'https://www.gutenberg.org/ebooks/'+gutenberg,access:'link_only'});
export const libraryBooks=Object.freeze([
 book('leonardo','Les carnets de Léonard de Vinci','Léonard de Vinci','Renaissance','EN','Arts','Observer, dessiner et relier les sciences à la création.',5000),
 book('vitruvius','Les dix livres d’architecture','Vitruve','Iᵉʳ siècle av. J.-C.','EN','Architecture','Comprendre la conception des villes, des édifices et des matériaux.',20239),
 book('ruskin','The Seven Lamps of Architecture','John Ruskin','1849','EN','Architecture','Réfléchir au rôle de l’artisanat et du détail dans l’architecture.',35898),
 book('confucius','Les Entretiens de Confucius','Confucius et la tradition confucéenne','Antiquité chinoise','EN','Civilisations','Une porte d’entrée vers l’éthique, l’éducation et la vie collective de la Chine ancienne.',3330),
 book('wollstonecraft','A Vindication of the Rights of Woman','Mary Wollstonecraft','1792','EN','Civilisations','Un texte historique sur l’éducation et l’égalité des femmes.',3420),
 book('verne','Le Tour du monde en quatre-vingts jours','Jules Verne','1872','FR','Techniques','Explorer les transports, les itinéraires et l’imaginaire du voyage.',46541),
 book('tagore','Gitanjali','Rabindranath Tagore','1910','EN','Littérature','Poésie bengalie dans la traduction anglaise de l’auteur.',7164),
]);
export const libraryPortals=Object.freeze([
 Object.freeze({name:'Gallica · Bibliothèque nationale de France',href:'https://gallica.bnf.fr/selections/fr/html/les-selections-de-gallica',description:'Parcours thématiques, manuscrits, livres, cartes et archives.'}),
 Object.freeze({name:'Europeana',href:'https://www.europeana.eu/en',description:'Explorer les collections patrimoniales européennes et les droits propres à chaque document.'}),
 Object.freeze({name:'Project Gutenberg',href:'https://www.gutenberg.org/',description:'Catalogue de livres numériques avec conditions de réutilisation selon le pays.'}),
]);
const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function searchLibrary(query='',theme='Tous'){
 const q=fold(query).split(/\s+/).filter(Boolean);
 if(!libraryThemes.includes(theme))return [];
 return libraryBooks.filter(b=>(theme==='Tous'||b.theme===theme)&&q.every(word=>fold([b.title,b.author,b.era,b.language,b.theme,b.summary].join(' ')).includes(word)));
}
export const editorialFormats=Object.freeze(['Livre d’artiste','Exposition de livres 3D','Rencontre / médiation','Catalogue d’exposition','Coédition']);
export const rightsStatuses=Object.freeze(['À vérifier','Je représente le titulaire des droits','Autorisation écrite disponible','Domaine public vérifié dans les territoires concernés']);
const trim=(x,max)=>typeof x==='string'?x.trim().slice(0,max):'';
export function editorialDraft(fields){
 const name=trim(fields?.name,100),publisher=trim(fields?.publisher,120),email=trim(fields?.email,254),title=trim(fields?.title,160),description=trim(fields?.description,1800),languages=trim(fields?.languages,100),format=fields?.format,rights=fields?.rights;
 const rawUrl=trim(fields?.url,500);let url='';
 if(rawUrl){try{const u=new URL(rawUrl);if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.'))throw Error();url=u.href;}catch{return {ok:false,error:'Le lien public doit être une adresse HTTPS valide.'};}}
 if(!name||!publisher||!title||description.length<20||!languages)return {ok:false,error:'Renseignez le nom, la maison, un titre, les langues et une présentation de 20 caractères minimum.'};
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return {ok:false,error:'Renseignez une adresse professionnelle valide.'};
 if(!editorialFormats.includes(format)||!rightsStatuses.includes(rights))return {ok:false,error:'Sélectionnez un format et l’état des droits.'};
 return {ok:true,draft:Object.freeze({schema:'xartists.editorial-proposal.v1',state:'draft_not_sent',name,publisher,email,title,description,languages,format,rights,url,licenseGranted:false,publicListing:false})};
}
