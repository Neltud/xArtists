export const waveMission=Object.freeze({
 id:'museum:wing:hokusai-jp1847',station:'museum:wing:1',
 storageKey:'culture-city-observation-hokusai-v1',title:'Sous la vague',
 question:'Quel sommet japonais apparaît, tout petit, à l’horizon ?',
 choices:Object.freeze(['Le mont Asama','Le mont Fuji','Le mont Aso']),
 correct:1,
 hint:'Cherche le petit triangle enneigé entre les barques et la vague.',
 explanation:'C’est le mont Fuji. En le dessinant tout petit, Hokusai donne l’impression qu’il est très loin derrière la vague.'
});
export const isWaveStation=id=>id===waveMission.station;
export function answerWave(index,completed=false){
 if(completed)return {completed:true,earned:false};
 const correct=Number.isInteger(index)&&index===waveMission.correct;
 return {completed:correct,earned:correct};
}
