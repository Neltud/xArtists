// Real player-visible option. Legacy gameplay checks exercise the same native
// controls through the explicit expanded HUD, never via direct state writes.
import assert from 'node:assert/strict';
export async function enableExtendedControls(page,{map=false}={}){
 const status=page.locator('#renderStatus');
 assert(await status.isVisible(),'real renderer status is a visible HUD affordance');
 if(await status.getAttribute('data-status-key')!=='rendered')return false;
 const summary=page.locator('#cityHudToolsSummary'),toggle=page.locator('#cityHudExtraActions');
 if(await toggle.getAttribute('aria-pressed')!=='true'){
  await summary.click();await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  await summary.click();
 }
 await page.locator('#city-play.expanded-native-actions').waitFor({state:'attached'});
 await page.locator('.play-dock > .play-more').waitFor({state:'attached'});
 assert.equal(await page.locator('#cityHudTools').evaluate(e=>e.open),false,'real player closes menu before native action');
 if(map){const button=page.locator('#cityGpsMapToggle');await button.waitFor({state:'visible'});if(await button.getAttribute('aria-pressed')!=='true')await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');}
 return true;
}

// Physical browser pointer helpers for the new non-overlapping native dock.
// A real mouse click, not DOM .click(), with visible canvas hit-test.
export async function focusWorld(page){
 const canvas=page.locator('#world');await canvas.scrollIntoViewIfNeeded();
 const rect=await canvas.boundingBox(),v=page.viewportSize();assert(rect&&v&&rect.width>0&&rect.height>0);
 const points=[[.5,.4],[.4,.4],[.6,.4],[.3,.5]].map(([x,y])=>({x:rect.x+rect.width*x,y:rect.y+rect.height*y}));
 const hit=await page.evaluate(points=>points.find(({x,y})=>document.elementFromPoint(x,y)===document.getElementById('world'))||null,points);
 assert(hit,'real camera must receive pointer focus');await page.mouse.click(hit.x,hit.y);
 assert(await page.evaluate(()=>!['BUTTON','A','SUMMARY','INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)),'movement focus not on a UI action');
}
export async function touchRect(page,selector){
 const control=page.locator(selector);await control.scrollIntoViewIfNeeded();const box=await control.boundingBox(),v=page.viewportSize();assert(box&&v&&box.width>=44&&box.height>=44&&box.x>=-1&&box.y>=-1&&box.x+box.width<=v.width+1&&box.y+box.height<=v.height+1,'real touch control fits viewport '+selector);return box;
}
