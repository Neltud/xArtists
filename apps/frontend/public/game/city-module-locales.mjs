import {CANONICAL,REVIEWED_ON,EN_HALLS,TRANSLATIONS} from './city-module-translations.mjs';
export const MODULE_LOCALES=Object.freeze(['fr','en','es','de','ru','uk','zh','ar']);
const normalize=value=>{const code=typeof value==='string'?value.toLowerCase().split('-')[0]:'';return MODULE_LOCALES.includes(code)?code:'en'};
const fallback=locale=>locale==='fr'?'fr':'en';
const get=(id,locale)=>Object.hasOwn(TRANSLATIONS,locale)&&Object.hasOwn(TRANSLATIONS[locale],id)?TRANSLATIONS[locale][id]:null;
const canonical=id=>typeof id==='string'&&Object.hasOwn(CANONICAL,id)?CANONICAL[id]:null;
export function localizedPlaceInfo(info,id,locale){
 if(!info)return null;
 locale=normalize(locale);const c=canonical(id),row=get(id,locale);
 const same=c&&info.reviewedOn===REVIEWED_ON&&['titleFr','titleEn','fr','en'].every(key=>info[key]===c.info[key])&&info.source?.name===c.source.name&&info.source?.url===c.source.url;
 if(same&&row)return {...info,title:row[0],text:row[1],locale};
 const used=fallback(locale);
 return {...info,title:info[used==='fr'?'titleFr':'titleEn'],text:info[used],locale:used};
}
export function localizedPurpose(purpose,id,locale){
 if(!Array.isArray(purpose)||purpose.length!==4)return null;
 locale=normalize(locale);const c=canonical(id),row=get(id,locale);
 if(c?.purpose&&purpose.every((v,i)=>v===c.purpose[i])&&row?.[2]&&row?.[3])return {purpose:row[2],warning:row[3],locale};
 const used=fallback(locale),index=used==='fr'?0:2;
 return {purpose:purpose[index],warning:purpose[index+1],locale:used};
}
export function localizedHallTitle(title,id,locale){
 locale=normalize(locale);const c=canonical(id),row=get(id,locale);
 if(c&&c.hall===title&&row?.[4])return {title:row[4],locale};
 if(c&&c.hall===title&&locale==='en'&&Object.hasOwn(EN_HALLS,id))return {title:EN_HALLS[id],locale};
 // Canonical source is French only. Never pretend stale or unknown titles are localized.
 return {title,locale:'fr'};
}
const labels={
 fr:['Utilité et repère du service','Repère pédagogique','Source : ','Repère pédagogique · reformulation originale, droits des sources réservés'],
 en:['Service purpose and context','Educational context','Source: ','Educational note · original paraphrase, source rights retained'],
 es:['Utilidad y contexto del servicio','Contexto educativo','Fuente: ','Nota educativa · paráfrasis original, derechos de las fuentes reservados'],
 de:['Zweck und Kontext des Dienstes','Bildungskontext','Quelle: ','Bildungshinweis · eigene Umschreibung, Quellenrechte vorbehalten'],
 ru:['Назначение и контекст сервиса','Образовательный контекст','Источник: ','Образовательная справка · оригинальный пересказ, права источников сохранены'],
 uk:['Призначення та контекст сервісу','Освітній контекст','Джерело: ','Освітня довідка · оригінальний переказ, права джерел збережено'],
 zh:['服务用途与背景','教育背景','来源：','教育说明 · 原创转述，保留来源权利'],
 ar:['غرض الخدمة وسياقها','سياق تعليمي','المصدر: ','ملاحظة تعليمية · إعادة صياغة أصلية، حقوق المصادر محفوظة'],
};
export function moduleLocaleLabels(locale){const [aria,context,source,note]=labels[normalize(locale)];return {aria,context,source,note}}

// A specialist's subject is the already reviewed local educational heading.
// This is an editorial topic, not a professional credential or payment capability.
export function moduleTopic(id,locale){const c=canonical(id);return c?localizedPlaceInfo({...c.info,source:c.source,reviewedOn:REVIEWED_ON},id,locale):null;}
