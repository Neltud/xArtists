import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../public/game/',import.meta.url);
const html=readFileSync(new URL('index.html',root),'utf8');
const css=readFileSync(new URL('city-interface.css',root),'utf8');
const js=readFileSync(new URL('city.mjs',root),'utf8');
test('floating film controls are present, accessible and wired',()=>{
 for(const id of ['filmSkyControls','filmPause','filmBack','filmNext','filmPosition','filmExit']){
  assert.match(html,new RegExp('id="'+id+'"'));
  assert.ok(js.includes("$('"+id+"')"),id+' not connected');
 }
 assert.match(html,/aria-label="Commandes du film"/);
 assert.match(css,/#filmSkyControls\[hidden\]/);
 assert.match(css,/safe-area-inset-top/);
 assert.match(js,/heistFilmClock\(film.clock,now,!!film.paused\)/);
 assert.match(js,/film.clock=\{elapsed:next.start,last:performance.now\(\)\}/);
});
