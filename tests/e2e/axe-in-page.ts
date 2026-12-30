import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { settled } from './settled';

/**
 * L761: every accessibility check runs inside the page it checks. axe normally ends each check in a second, blank tab, and in
 * Firefox that tab sometimes never answered: the test then ran out its two minutes. The rules and the answers are the same. The
 * one thing lost is frames from other sites; the app has no frames (tests/unit/no-frames.test.ts). A page that does have a
 * frame still gets axe's own frame-by-frame check (G76, tests/e2e/axe-tool.spec.ts).
 * L779: and it reads the screen as it stands, never half-way through a fade: a colour read mid-fade failed one run now and then with
 * nothing wrong in the app. A real fault is still there once the screen is still. After 6 s it scans anyway.
 * Loaded once by playwright.config.ts, which every worker reads, so no test has to ask for it.
 */
const analyze = AxeBuilder.prototype.analyze;
AxeBuilder.prototype.analyze = async function () {
  const { page } = this as unknown as { page: Page };
  let timer: NodeJS.Timeout | undefined;
  await Promise.race([settled(page), new Promise((ok) => { timer = setTimeout(ok, 6000); })]).finally(() => clearTimeout(timer));
  this.setLegacyMode(page.frames().length === 1);
  return analyze.call(this);
};
