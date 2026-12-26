import {test} from 'node:test';
import assert from 'node:assert/strict';
import {libraryBooks,libraryThemes,libraryPortals,searchLibrary,editorialDraft,editorialFormats,rightsStatuses} from '../src/lib/libraryEditorial.mjs';
test('every curated record has a distinct genuine source link, original bibliographic metadata, no file or rights claim',()=>{
 assert.equal(libraryBooks.length,7);
 assert.equal(new Set(libraryBooks.map(b=>b.id)).size,7);
 assert.equal(new Set(libraryBooks.map(b=>b.href)).size,7);
 for(const b of libraryBooks){assert.match(b.href,/^https:\/\/www\.gutenberg\.org\/ebooks\/\d+$/);assert.equal(b.access,'link_only');assert(libraryThemes.includes(b.theme));assert(b.author&&b.title&&b.era&&b.language)}
 assert(libraryPortals.every(p=>new URL(p.href).protocol==='https:'));
});
test('search combines accent-insensitive author, title, keyword and shelf; no invented results',()=>{
 assert.equal(searchLibrary('leonard').length,1);assert.equal(searchLibrary('architecture','Architecture').length,2);
 assert.equal(searchLibrary('chine','Civilisations').length,1);assert.equal(searchLibrary('Verne','Arts').length,0);
 assert.equal(searchLibrary('inexistant').length,0);assert.equal(searchLibrary('','Not a theme').length,0);
});
const base={name:'Éditeur test',publisher:'Maison fictive',email:'test@example.com',title:'Catalogue de médiation',description:'Un projet de lecture et de médiation culturelle.',languages:'FR / EN',format:editorialFormats[0],rights:rightsStatuses[0],url:'https://example.com/catalogue'};
test('export is a private draft, cannot assert agreement or publication even if rights are declared',()=>{
 const r=editorialDraft({...base,publicListing:true,licenseGranted:true});assert(r.ok);assert.equal(r.draft.state,'draft_not_sent');assert.equal(r.draft.licenseGranted,false);assert.equal(r.draft.publicListing,false);assert.equal(r.draft.rights,'À vérifier');assert.equal(r.draft.url,base.url);
});
test('rejects missing data, arbitrary protocols, credentialed URLs and invalid formats',()=>{
 for(const bad of [{email:'bad'},{title:' '},{description:'short'},{format:'live'},{rights:'approved forever'},{url:'javascript:alert(1)'},{url:'http://example.com'},{url:'https://user:pass@example.com'}])assert(!editorialDraft({...base,...bad}).ok);
 assert(editorialDraft({...base,url:''}).ok);
});
