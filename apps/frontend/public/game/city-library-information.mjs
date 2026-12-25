// Bibliographic metadata only, derived from the exact classic library catalogue.
// No books, covers, provider requests, entitlement or rights/availability claims.
const THEMES=new Set(['Arts','Architecture','Civilisations','Littérature','Techniques']);
const plain=(v,max)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[<>\u0000-\u001f\u007f]|https?:|www\./i.test(v);
export function parseLibraryCatalogue(books){
 if(!Array.isArray(books)||!books.length||books.length>100)return null;
 const ids=new Set(),urls=new Set(),themes=new Set();let selected;
 for(const row of books){
  if(!row||!plain(row.id,60)||ids.has(row.id)||typeof row.href!=='string'||!/^https:\/\/www\.gutenberg\.org\/ebooks\/[1-9]\d{0,7}$/.test(row.href)||urls.has(row.href)||row.source!=='Project Gutenberg'||row.access!=='link_only'||!THEMES.has(row.theme)||!plain(row.title,140)||!plain(row.author,120)||!plain(row.era,70)||!['FR','EN'].includes(row.language))return null;
  ids.add(row.id);urls.add(row.href);themes.add(row.theme);
  if(row.id==='leonardo')selected=row;
 }
 selected??=books[0];
 return Object.freeze({schema:'library-display/v1',count:books.length,themes:themes.size,title:selected.title,author:selected.author,era:selected.era,language:selected.language});
}
export function libraryInformationContent(row){
 const heading='BIBLIOTHÈQUE / LECTURES',source='Catalogue xArtists · liens Project Gutenberg',tone='#e8c782';
 if(row?.schema!=='library-display/v1'||!Number.isInteger(row.count)||row.count<1||row.count>100||!Number.isInteger(row.themes)||row.themes<1||row.themes>Math.min(row.count,THEMES.size)||!plain(row.title,140)||!plain(row.author,120)||!plain(row.era,70)||!['FR','EN'].includes(row.language))return {heading,lines:['Répertoire indisponible'],caption:'Aucun catalogue local validé',source,tone};
 return {heading,lines:[row.title,row.author+' · '+row.language,row.count+' notices · '+row.themes+' thèmes'],caption:'Liens de lecture · date non renseignée',source,tone};
}
