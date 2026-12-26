export type DailyConcept={date:string;titleFr:string;titleEn:string;themeFr:string;themeEn:string;conceptFr:string;conceptEn:string;status:'concept';imageStatus:'not_verified';editorialStatus:'not_approved'}
export function validateConceptArchive(rows:unknown):DailyConcept[]
export function searchConcepts(rows:DailyConcept[],query:string):DailyConcept[]
