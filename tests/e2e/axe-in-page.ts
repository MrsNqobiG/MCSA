import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * L761: every accessibility check runs inside the page it checks. axe normally ends each check in a second, blank tab, and in
 * Firefox that tab sometimes never answered: the test then ran out its two minutes. The rules and the answers are the same. The
 * one thing lost is frames from other sites; the app has no frames (tests/unit/no-frames.test.ts). A page that does have a
 * frame still gets axe's own frame-by-frame check (G76, tests/e2e/axe-tool.spec.ts).
 * Loaded once by playwright.config.ts, which every worker reads, so no test has to ask for it.
 */
const analyze = AxeBuilder.prototype.analyze;
AxeBuilder.prototype.analyze = function () { this.setLegacyMode((Reflect.get(this, 'page') as Page).frames().length === 1); return analyze.call(this); };
