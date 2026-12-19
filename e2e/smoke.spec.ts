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

// The top-level home enters Culture City. Its static game document deliberately has
// no React #root. Keep the React-shell contract on the explicit classic entry.
async function visitPublishedGameHome(page: Page) {
  const response = await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  expect(response?.status(), 'Public entry must respond with HTTP 200').toBe(200);
  await expect(page).toHaveURL(url => url.origin === new URL(BASE).origin && url.pathname === '/game/');
  await expect(page.locator('#world')).toBeAttached();
  await expect(page.locator('#renderStatus')).toContainText(/Ville 3D locale|WebGL indisponible/);
}

test.describe('xArtists published Pages — no wallet or transactions', () => {
  test.use({ reducedMotion: 'reduce' });

  test('home enters Culture City and its pre-visit menu can be opened', async ({ page }) => {
    await visitPublishedGameHome(page);
    const menu = page.locator('#city-directory');
    if (!(await menu.isVisible())) await page.locator('#menuToggle').click();
    await expect(menu).toBeVisible();
    await expect(page.locator('#mapTitle')).toBeVisible();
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
