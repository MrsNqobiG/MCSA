import { test, expect, openFresh } from './signal';
import { appSaved } from './offline';

/** A man who has opened only Home, then loses his signal. These screens are fetched after Home, so only what the worker saved can bring them. */
test.use({ serviceWorkers: 'allow' });
for (const how of ['a tap on the open page', 'the app opened again'] as const)
  test(`no signal, only Home seen before: Your profile, Learn and a lesson open (${how})`, async ({ page, signal }) => {
    await page.goto('/?screen=home');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await appSaved(page);
    await signal.cut(page);
    const label = (name: string) => page.locator(`[data-screen-label="${name}"]`);
    if (how === 'the app opened again') await openFresh(page, '/?screen=home');
    await page.locator('.tabbar .tab', { hasText: 'You' }).click();
    await expect(label('A14 Profile')).toBeVisible();
    await page.locator('[data-action="goLearn"]').first().click();
    await expect(label('L1 Learn')).toBeVisible();
    await label('L1 Learn').locator('[data-action="tr.open"], [data-action="learnNext.go"]').first().click();
    await expect(label('L2 Lesson')).toBeVisible();
    await expect(page.locator('.wait')).toHaveCount(0);
    for (const s of ['profile', 'learn']) { await openFresh(page, `/?screen=${s}`); await expect(label(s === 'learn' ? 'L1 Learn' : 'A14 Profile')).toBeVisible(); }
  });
