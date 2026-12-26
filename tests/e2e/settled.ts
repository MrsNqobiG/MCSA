import type { Page } from '@playwright/test';

/**
 * The screen as it stands: a screen eases in (opacity) and its rows arrive after it, and a lazy screen starts doing so only once
 * its code is there, so one look for running animations can come too early (mobile Safari in CI: half-faded text failed contrast
 * on a different screen each run). This waits until the page has no finite animation running on three looks in a row, 60 ms apart;
 * a late screen still on its way does not count as quiet. It gives up after 4 s and lets the check speak.
 */
export async function settled(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const running = () => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity);
    const end = Date.now() + 4000;
    for (let quiet = 0; quiet < 3 && Date.now() < end;) {
      const now = running();
      // a screen still being fetched ("Getting this page…") is not the screen as it stands: in CI on Safari the real one arrived and
      // began to fade just after three quiet looks (the same 12 titles failed contrast on two late screens, 23 Dec)
      if (document.querySelector('.wait > .lk-note[role="status"]')) { quiet = 0; await new Promise((r) => setTimeout(r, 60)); }
      else if (now.length) { quiet = 0; await Promise.race([Promise.all(now.map((a) => a.finished.catch(() => null))), new Promise((r) => setTimeout(r, 1000))]); }
      else { quiet++; await new Promise((r) => setTimeout(r, 60)); }
    }
  });
}
