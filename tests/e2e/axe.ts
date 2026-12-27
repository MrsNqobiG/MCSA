import AxeBuilder from '@axe-core/playwright';

/**
 * G66: the axe check every browser test uses. A button that has just been switched on fades in for 0.15 s, and on mobile
 * Safari axe measured its contrast half-way (CI, `2f211565` and `c5f4a8ba`). It now waits for running fades to end, then
 * measures what a man reads. Every rule stays on.
 * G76: axe then opened a second, blank page only to add up its results, and in Firefox on CI that page sometimes never
 * answered (three branches, 24 and 25 Dec). On a page with no frames, axe now does the whole check in the page itself:
 * the same rules on the same page. A page with a frame in it still gets the full, frame-by-frame check. That part is now in
 * axe-in-page.ts (L761), for every test.
 */
export default class extends AxeBuilder {
  #page;
  constructor(o: ConstructorParameters<typeof AxeBuilder>[0]) { super(o); this.#page = o.page; }
  override async analyze() {
    await this.#page.evaluate(async () => { await Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished)); });
    return super.analyze();
  }
}
