// Read-only chapter catalog derived from the canonical in-game heist story.
// This module does not invent dialogue, voices, audio, or rendered video files.
import {heistShots,HEIST_DURATION,HEIST_PRESENTATION,heistShotAt} from './city-heist-story.mjs';

export const HEIST_FILM_ID='braise-archivist';
export const HEIST_FILM_CHAPTERS=Object.freeze((()=>{
 let start=0;
 return heistShots.map((shot,index)=>{
  const chapter=Object.freeze({
   id:shot.id,number:index+1,start,end:start+shot.duration,
   duration:shot.duration,place:shot.place,space:shot.space,
   actors:shot.actors,description:shot.cue
  });
  start+=shot.duration;
  return chapter;
 });
})());
export const HEIST_FILM_METADATA=Object.freeze({
 id:HEIST_FILM_ID,title:'Braise et l’Archiviste',
 duration:HEIST_DURATION,chapters:HEIST_FILM_CHAPTERS.length,
 type:'in-engine-cinematic',videoExportAvailable:false,
 dialogueAvailable:HEIST_PRESENTATION.dialogue,
 voiceAvailable:HEIST_PRESENTATION.voices,
 musicAvailable:HEIST_PRESENTATION.music,
 readOnly:true
});
export function heistFilmChapterAt(seconds){
 const {shot}=heistShotAt(seconds);
 return HEIST_FILM_CHAPTERS.find(chapter=>chapter.id===shot.id);
}
export function heistFilmSeekTarget(chapterId){
 return HEIST_FILM_CHAPTERS.find(chapter=>chapter.id===chapterId)?.start??null;
}
