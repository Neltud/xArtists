import { test, expect } from '@playwright/test'

const address = 'erd1l453hd0gt5gzdp7czpuall8ggt2dcv5zwmfdf3sd3lguxseux2fsmsgldz'

for (const width of [360,1280]) {
  test('Sentinel read-only session '+width,async ({page})=>{
    await page.setViewportSize({width,height:820})
    let changed=false
    const methods:string[]=[]
    await page.route('https://*.multiversx.com/**',async route=>{
      const url=new URL(route.request().url())
      methods.push(route.request().method())
      const headers={'access-control-allow-origin':'*'}
      if(url.pathname==='/accounts') return route.fulfill({headers,json:[{address,balance:'12000000000000000000'}]})
      if(url.pathname==='/network/status/4294967295') return route.fulfill({headers,json:{code:'successful',data:{status:{erd_epoch_number:21}}}})
      if(url.pathname!=='/address/'+address+'/guardian-data') return route.abort()
      const guardianData=changed ? {guarded:false,pendingGuardian:{address,activationEpoch:25}}
        : {guarded:true,activeGuardian:{address,activationEpoch:15}}
      return route.fulfill({headers,json:{code:'successful',data:{guardianData}}})
    })
    await page.goto('/game/sentinel/index.html')
    const field=page.locator('#account')
    await field.fill(address)
    await page.locator('form button').click()
    await expect(page.locator('#result')).toContainText('Protection activée')
    await page.locator('#watch').click()
    await expect(page.locator('#watchlist li')).toHaveCount(1)
    changed=true
    await page.locator('form button').click()
    await expect(page.locator('#result')).toContainText('4 époque')
    await expect(page.locator('#events')).toContainText('Protection désactivée')
    await page.locator('#accounts').click()
    await expect(page.locator('#rows meter')).toHaveJSProperty('value',100)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.screenshot({path:'artifacts/ux-mobile/sentinel-'+width+'.png',fullPage:true})
    await page.locator('#forget').click()
    await expect(field).toHaveValue('')
    await expect(page.locator('#watchlist li')).toHaveCount(0)
    await expect(page.locator('#monitor')).toBeHidden()
    expect(methods).toEqual(['GET','GET','GET','GET'])
  })
}
