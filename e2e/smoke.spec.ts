import { test, expect, type Page } from '@playwright/test';

const BASE = (process.env.E2E_BASE_URL || 'https://xartists.art').replace(/\/+$/, '');

// Read-only checks of the deployed host, separate from the PR-local UX suite.
async function visitPublished(page: Page, path: string) {
  const response = await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  expect(response, `No HTTP response for ${path}`).not.toBeNull();
  expect(response!.status(), `Direct published route ${path} must return HTTP 200`).toBe(200);
  await expect(page.locator('#root')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Page unavailable/i })).toHaveCount(0);
}

// A bare public home must present the explicit mode chooser, before any game
// document or dApp shell. Choose French through the actual visible control for
// deterministic legacy City assertions; never auto-navigate around the chooser.
async function visitPublishedModeChooser(page: Page) {
  const response = await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  expect(response?.status(), 'Public entry must respond with HTTP 200').toBe(200);
  await expect(page).toHaveURL(url => url.origin === new URL(BASE).origin && url.pathname === '/');
  const chooser = page.locator('.mode-home');
  await expect(chooser).toBeVisible();
  await expect(page.locator('#world')).toHaveCount(0);
  await expect(page.locator('.xa-first-hero')).toHaveCount(0);
  const language = chooser.locator('select');
  await expect(language).toBeVisible();
  if (await language.inputValue() !== 'fr') await language.selectOption('fr');
  await expect(language).toHaveValue('fr');
  await expect(chooser.locator('.mode-home-game')).toHaveAttribute('href', '/game/?lang=fr');
  await expect(chooser.locator('.mode-home-dapp')).toHaveAttribute('href', '/?view=page&lang=fr');
  return chooser;
}

// Its static game document deliberately has no React #root. Preserve the
// renderer/menu assertions after the real trusted user choice.
async function visitPublishedGameHome(page: Page) {
  const chooser = await visitPublishedModeChooser(page);
  await chooser.locator('.mode-home-game').click();
  await expect(page).toHaveURL(url => url.origin === new URL(BASE).origin && url.pathname === '/game/' && url.searchParams.get('lang') === 'fr');
  await expect(page.locator('#world')).toBeAttached();
  await expect(page.locator('#renderStatus')).toContainText(/Ville 3D locale|WebGL indisponible/);
}


// Native Plan opens Explorer directly; Découverts remains a separate visible
// tab. Keep the two route checks in independent browser contexts so each
// can complete within the existing public smoke watchdog.
// On hosts without WebGL the explicit accessible visit selector is the
// supported alternative; renderer readiness is still checked above.
async function exercisePublishedHorizon(page: Page) {
  await visitPublishedGameHome(page);
  const menu = page.locator('#city-directory');
  if (!(await menu.isVisible())) await page.locator('#menuToggle').click();
  await expect(menu).toBeVisible();
  const before = page.url();
  const progress = await page.locator('#progress').textContent();
  const status = await page.locator('#renderStatus').textContent();
  const quickBookshop = page.locator('#cityQuickBookshop');
  if (status?.includes('Ville 3D locale')) {
    await expect(menu).toHaveAttribute('data-navigation-view', 'map');
    await expect(page.locator('#mapTitle')).toBeVisible();
    await expect(page.locator('#search')).toBeVisible();
    await expect(quickBookshop).toBeVisible();
    await expect(quickBookshop).toHaveText('Itinéraire · Librairie Horizon');
    await quickBookshop.click();
    await expect(menu).toBeHidden();
    await expect(page.locator('#navigationCue')).toBeVisible();
    await expect(page.locator('#navigationCue')).toContainText('Librairie Horizon');
    expect(page.url()).toBe(before);
    await expect(page.locator('#progress')).toHaveText(progress ?? '');
    await expect(page.locator('#serviceDialog')).toBeHidden();
    await page.locator('#menuToggle').click();
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('data-navigation-view', 'map');
  } else {
    expect(status).toContain('WebGL indisponible');
    await expect(quickBookshop).toBeHidden();
  }
}

// The legacy Find/search and locked-service route remain exercised from a
// fresh public entry, not from a previously selected Horizon destination.
async function exercisePublishedAcademy(page: Page) {
  await visitPublishedGameHome(page);
  const menu = page.locator('#city-directory');
  if (!(await menu.isVisible())) await page.locator('#menuToggle').click();
  await expect(menu).toBeVisible();
  const before = page.url();
  const progress = await page.locator('#progress').textContent();
  const status = await page.locator('#renderStatus').textContent();
  // Select Découverts by its visible tab before exercising the existing Find
  // action and the locked-service search and route/accessible visit branches.
  const notebook = page.locator('#notebookViews [data-notebook-view="notebook"]');
  await expect(notebook).toBeVisible();
  await notebook.click();
  await expect(menu).toHaveAttribute('data-navigation-view', 'notebook');
  await expect(notebook).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#mapTitle')).toBeHidden();
  const find = page.locator('#notebookFind');
  await expect(find).toBeVisible();
  await find.click();
  await expect(menu).toHaveAttribute('data-navigation-view', 'map');
  await expect(page.locator('#mapTitle')).toBeVisible();
  await expect(page.locator('#search')).toBeVisible();
  await expect(page.locator('#directory li[data-place-id]')).toHaveCount(48);
  await page.locator('#navigationAvailability').selectOption('undiscovered');
  await page.locator('#search').fill('academie sfumato');
  const row = page.locator('#directory li[data-place-id="academy"]');
  await expect(page.locator('#directory li[data-place-id]')).toHaveCount(1);
  await expect(row).toHaveAttribute('data-discovered', 'false');
  await expect(row.locator('.notebook-place')).toHaveCount(0);
  await expect(row).toContainText('service verrouillé');
  if (status?.includes('Ville 3D locale')) {
    await row.getByRole('button', { name: 'Itinéraire vers Académie Sfumato', exact: true }).click();
    await expect(menu).toBeHidden();
    await expect(page.locator('#navigationCue')).toContainText('Académie Sfumato');
    await page.locator('#menuToggle').click();
    await expect(row).toHaveAttribute('data-route-current', 'true');
  } else {
    expect(status).toContain('WebGL indisponible');
    await row.getByRole('button', { name: 'Visite accessible : Académie Sfumato', exact: true }).click();
    await expect(page.locator('#accessiblePlace')).toHaveValue('academy');
    await expect(page.locator('#accessibleTour')).toHaveAttribute('open', '');
    await expect(menu).toBeVisible();
  }
  expect(page.url()).toBe(before);
  await expect(page.locator('#progress')).toHaveText(progress ?? '');
  await expect(page.locator('#serviceDialog')).toBeHidden();
}

test.describe('xArtists published Pages — no wallet or transactions', () => {
  test.use({ reducedMotion: 'reduce' });

  test('home explicitly enters Culture City and its pre-visit menu opens Explorer', async ({ page }) => {
    await exercisePublishedHorizon(page);
  });

  test('desktop notebook Find and Academy route preserve locked services without a wallet', async ({ page }) => {
    await exercisePublishedAcademy(page);
  });

  test.describe('mobile guest menu', () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    test('mobile Plan opens Explorer and Horizon route without a wallet', async ({ page }) => {
      await exercisePublishedHorizon(page);
    });
    test('Explorer search and destination work without a wallet', async ({ page }) => {
      await exercisePublishedAcademy(page);
    });
  });

  test('the published chooser opens dApp and its header returns to the chooser', async ({ page }) => {
    const chooser = await visitPublishedModeChooser(page);
    await chooser.locator('.mode-home-dapp').click();
    await expect(page).toHaveURL(url => url.origin === new URL(BASE).origin && url.pathname === '/' && url.searchParams.get('view') === 'page' && url.searchParams.get('lang') === 'fr');
    await expect(page.locator('.xa-first-hero')).toBeVisible();
    await page.locator('.xa-header .xa-logo').click();
    await expect(page).toHaveURL(url => url.origin === new URL(BASE).origin && url.pathname === '/' && url.searchParams.get('lang') === 'fr' && !url.searchParams.has('view'));
    await expect(page.locator('.mode-home')).toBeVisible();
  });

  test('explicit classic home still renders the application shell', async ({ page }) => {
    await visitPublished(page, '/?view=page');
    await expect(page.locator('.xa-first-hero')).toBeVisible();
  });

  for (const route of [
    { path: '/marketplace/?lang=fr&view=page', heading: /^(Découvrir|Discover)$/i },
    { path: '/auction/?view=page', heading: /Salle des enchères|Auction room/i },
    { path: '/finance/tro/sale/?view=page', heading: null },
  ]) {
    test(`direct ${route.path} returns 200 and renders its page`, async ({ page }) => {
      await visitPublished(page, route.path);
      if (route.heading) {
        await expect(page.getByRole('heading', { name: route.heading })).toBeVisible();
      } else {
        // Verify the deployed token route during either side of the workspace rollout.
        await expect(page.locator('#tro-hero-title')).toBeVisible();
        await expect(page.getByText(/Bridge Solana : désactivé|Bridge et vente directe fermés|Bridge and direct sale closed/i).first()).toBeVisible();
      }
    });
  }

  test('published NFT Factory loads all three creator steps without lazy CSS failure', async ({ page }) => {
    await visitPublished(page, '/create/nft-factory/?lang=fr&view=page');
    const steps = page.getByRole('navigation', { name: 'Étapes de création NFT' });
    await expect(steps.getByRole('button', { name: /1\. Créer/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: '1. Imaginez votre collection' })).toBeVisible();
    await steps.getByRole('button', { name: /2\. Vérifier/ }).click();
    await expect(page.getByRole('heading', { name: '2. Vérifiez votre œuvre' })).toBeVisible();
    await steps.getByRole('button', { name: /3\. Publier/ }).click();
    await expect(page.getByRole('heading', { name: '3. Préparez votre publication' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Page unavailable/i })).toHaveCount(0);
  });

  test('published Creator Studio loads the creation workflow', async ({ page }) => {
    await visitPublished(page, '/create/studio/?lang=fr&view=page');
    await expect(page.locator('#xa-studio-mint')).toBeVisible();
  });

  test('published marketplace loads without presuming any static Drive media is an NFT', async ({ page }) => {
    await visitPublished(page, '/marketplace/?lang=fr&view=page');
    await expect(page.locator('#xa-featured-title')).toBeVisible();
    await expect(page.locator('main h1')).toHaveCount(1);
    const catalogue = page.locator('.xa-market-depth');
    await expect(catalogue).not.toHaveAttribute('open', '');
    await expect(page.locator('.xa-market-grid')).toBeHidden();
    await catalogue.locator(':scope > summary').click();
    await expect(catalogue).toHaveAttribute('open', '');
    await expect(page.locator('.xa-market-grid')).toBeVisible();
    await expect(page.locator('.xa-market-grid__heading h2')).toBeVisible();
    await expect(page.locator('.xa-market-grid__filters')).toBeVisible();
  });

  test('published build stamp is available (not a PR SHA assertion)', async ({ request }) => {
    const response = await request.get(`${BASE}/build-info.json`);
    expect(response.status()).toBe(200);
    const stamp = await response.json();
    expect(stamp.source_sha).toMatch(/^[a-f0-9]{40}$/);
    await test.info().attach('published-build-info', {
      body: JSON.stringify(stamp, null, 2), contentType: 'application/json',
    });
  });

  test('home has no unhandled application or chunk-loading errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await visitPublishedGameHome(page);
    await visitPublished(page, '/?view=page');
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    // Keep listening briefly for deferred/lazy-module errors after rendering.
    await page.waitForTimeout(2000);
    expect(errors.filter(message => !/ResizeObserver loop/i.test(message))).toEqual([]);
  });
});
