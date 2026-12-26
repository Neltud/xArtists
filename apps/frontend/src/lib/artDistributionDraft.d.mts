export type ArtDistributionInput={role:string;kind:string;stock:string;title:string;artist:string;medium:string;year:string;dimensions:string;condition:string;provenance:string;description:string;price:string;rightsConfirmed:boolean;channels:string[]}
export type DistributionChannel={id:string;name:string;workflow:string;policyUrl:string;reason:string;requiresExclusiveReservation:boolean;eligible:null;publication:'not_submitted'}
export type DistributionManifest={schema:string;status:'private_draft';listingEnabled:false;transactionEnabled:false;stock:{declared:string;physicalUnique:boolean;synchronized:false;hold:boolean};channels:DistributionChannel[];images:Array<{path:string;bytes:number;mime:string;sha256:string}>}
export declare const artDistributionChannels:Readonly<Record<string,{name:string;workflow:string;url:string}>>
export declare function artDistributionManifest(input:ArtDistributionInput):DistributionManifest
export declare function exportArtDistribution(input:ArtDistributionInput,files:File[]):Promise<{manifest:DistributionManifest;blob:Blob}>
