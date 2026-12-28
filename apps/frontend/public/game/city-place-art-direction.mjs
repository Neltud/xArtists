// Original art direction per canonical service building. Pigments only:
// no imported textures, new geometry, collisions, lights or service claims.
const rgb=hex=>Object.freeze(hex.match(/../g).map(v=>parseInt(v,16)/255));
const rows=[
 [
  "world-rights",
  "Archives de pierre et bronze",
  "9a8873",
  "bb9b67",
  "f5d6a5"
 ],
 [
  "app",
  "Atrium accessible",
  "d0c7b5",
  "507d83",
  "d7f0f8"
 ],
 [
  "maison",
  "Salon de collection",
  "c3ae99",
  "81536f",
  "f6c6ab"
 ],
 [
  "daily",
  "Imprimerie urbaine",
  "8d8176",
  "ad6957",
  "ffd6b0"
 ],
 [
  "museum",
  "Galerie de calcaire",
  "c7bda8",
  "ad9168",
  "ffdfb8"
 ],
 [
  "auction",
  "Salon des expertises",
  "c0a682",
  "b98c46",
  "ffe0a6"
 ],
 [
  "rwa",
  "Réserve minérale",
  "887d71",
  "a69a86",
  "e4dcc7"
 ],
 [
  "market",
  "Arcade des collectionneurs",
  "c4a982",
  "b18a51",
  "ffd6a2"
 ],
 [
  "tours",
  "Rotonde des cartes",
  "b7c1b2",
  "508b8a",
  "c7edf6"
 ],
 [
  "analytics",
  "Observatoire des données",
  "8296a0",
  "6b9db2",
  "c2eaff"
 ],
 [
  "editions",
  "Bibliothèque de pierre",
  "cbbda3",
  "9e7950",
  "ffe1b9"
 ],
 [
  "venues",
  "Stade des Trois Lunes",
  "e2d9bf",
  "a99375",
  "f6efc4"
 ],
 [
  "studio",
  "Atelier de matières",
  "94816e",
  "6f99a9",
  "d0efff"
 ],
 [
  "gallery-builder",
  "Galerie de maquettes",
  "c1b8c5",
  "9c79aa",
  "e5d7ff"
 ],
 [
  "nft-factory",
  "Manufacture numérique",
  "707e88",
  "7097a3",
  "c3f4f6"
 ],
 [
  "twin",
  "Double laboratoire",
  "7b9aa0",
  "76b3bb",
  "c1f0ff"
 ],
 [
  "academy",
  "Académie Sfumato",
  "ccc2a8",
  "8f7050",
  "ffdab0"
 ],
 [
  "ads",
  "Maison des médias",
  "93839d",
  "b584a2",
  "f6d5f0"
 ],
 [
  "lia",
  "Tour des observations",
  "657a95",
  "799bbd",
  "c4dfff"
 ],
 [
  "agents",
  "Agence de coordination",
  "817d99",
  "8da2c8",
  "d5e5ff"
 ],
 [
  "command",
  "Centre de contrôle",
  "5c707b",
  "81a89d",
  "c0f1e4"
 ],
 [
  "lightning",
  "Centrale des éclairs",
  "747d8e",
  "a29c69",
  "d6f1ff"
 ],
 [
  "lab",
  "Laboratoire expérimental",
  "758e97",
  "7eb4bc",
  "b9efff"
 ],
 [
  "simulation",
  "Rotonde des scénarios",
  "8990a8",
  "9697bf",
  "d5d9ff"
 ],
 [
  "entities",
  "Institut des connexions",
  "6e8b81",
  "6ca99c",
  "c2f5e8"
 ],
 [
  "trading",
  "Bourse de pierre sombre",
  "9c8c69",
  "b39a63",
  "f9d99d"
 ],
 [
  "tro",
  "Tour des protocoles",
  "867b8c",
  "a58bb4",
  "e2d5ff"
 ],
 [
  "tro-crosschain",
  "Portail des réseaux",
  "91a39f",
  "7aa9af",
  "ccefff"
 ],
 [
  "staking",
  "Institut des validateurs",
  "b3a58f",
  "b9a170",
  "ffe2a8"
 ],
 [
  "liquidity",
  "Place des réserves",
  "a8b5a8",
  "7ca295",
  "d2eddf"
 ],
 [
  "hatom",
  "Banque Hatom",
  "b7a688",
  "ac8f5a",
  "ffe0b6"
 ],
 [
  "burnify",
  "Atelier thermique",
  "977d6e",
  "b47855",
  "ffca9b"
 ],
 [
  "dao",
  "Palais des délibérations",
  "d4c4a5",
  "ad7d40",
  "ffdda0"
 ],
 [
  "sale",
  "Pavillon des offres",
  "bca995",
  "b18c74",
  "ffe2c8"
 ],
 [
  "tip",
  "Maison du mécénat",
  "c3b2a1",
  "ad8a9b",
  "ffd5cf"
 ],
 [
  "wallet",
  "Maison de sécurité",
  "899f97",
  "5e9d8b",
  "b9f1d8"
 ],
 [
  "portfolio",
  "Galerie personnelle",
  "b0a7b3",
  "9a82a9",
  "e9d8f8"
 ],
 [
  "packs",
  "Maison des services",
  "a1b1b8",
  "789eb6",
  "c4e9ff"
 ],
 [
  "account",
  "Hôtel des habitants",
  "b8bca7",
  "7e9378",
  "f1eed3"
 ],
 [
  "identity",
  "Registre des attestations",
  "a4a19a",
  "899ba1",
  "d6e8eb"
 ],
 [
  "payments",
  "Trésorerie des reçus",
  "b3a18a",
  "a78a58",
  "ffe0b4"
 ],
 [
  "history",
  "Archives des activités",
  "ad9b89",
  "aa836c",
  "f5d2b7"
 ],
 [
  "status",
  "Observatoire de disponibilité",
  "94a9af",
  "6c9fb4",
  "c3ebff"
 ],
 [
  "legal",
  "Palais de justice",
  "bcb7aa",
  "9e9a86",
  "f2e7d2"
 ],
 [
  "guide",
  "Office des découvertes",
  "b9c3aa",
  "8ba576",
  "e3f4c5"
 ],
 [
  "civic-hall",
  "Forum des habitants",
  "b3b5a2",
  "8d9b7e",
  "e5edcb"
 ],
 [
  "collective-gallery",
  "Galerie des voisins",
  "b5a6bf",
  "a27eae",
  "ebd6ff"
 ],
 [
  "makers-house",
  "Atelier des prototypes",
  "a79079",
  "9f9970",
  "f6e1ba"
 ]
];
export const PLACE_ART_DIRECTION=Object.freeze(Object.fromEntries(rows.map(([id,concept,stone,trim,lamp],index)=>[id,Object.freeze({concept,stone:rgb(stone),trim:rgb(trim),lamp:rgb(lamp),ornament:.88+index*.12/(rows.length-1)})])));
export const artDirection=id=>typeof id==='string'&&Object.hasOwn(PLACE_ART_DIRECTION,id)?PLACE_ART_DIRECTION[id]:null;
// Keep dedicated architectural material authorships and special scenes intact.
export const BESPOKE_EXTERIORS=Object.freeze(['museum','venues','dao','editions','academy','hatom']);
export function blendArt(base,accent,weight){return base.map((v,i)=>Math.max(0,Math.min(1,v*(1-weight)+accent[i]*weight)));}
