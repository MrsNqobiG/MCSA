import AxeBuilder from '@axe-core/playwright';

/**
 * L761: every accessibility check runs inside the page it checks. axe normally ends each check in a second, blank tab, and in
 * Firefox that tab sometimes never answered: the test then ran out its two minutes. The rules and the answers are the same. The
 * one thing lost is frames from other sites; the app has no frames (tests/unit/no-frames.test.ts).
 * Loaded once by playwright.config.ts, which every worker reads, so no test has to ask for it.
 */
const analyze = AxeBuilder.prototype.analyze;
AxeBuilder.prototype.analyze = function () { this.setLegacyMode(); return analyze.call(this); };
