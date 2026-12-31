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
