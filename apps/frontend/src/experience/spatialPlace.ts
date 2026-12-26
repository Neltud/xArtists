/** The three community places reuse canonical services. Never trust arbitrary place query strings. */
const reusedPlaces:Readonly<Record<string,string>>=Object.freeze({
 'civic-hall':'guide',
 'collective-gallery':'museum',
 'makers-house':'gallery-builder',
})
export function spatialPlace(serviceId:string,requested:string|null):string{
 return requested&&Object.prototype.hasOwnProperty.call(reusedPlaces,requested)&&reusedPlaces[requested]===serviceId?requested:serviceId
}
