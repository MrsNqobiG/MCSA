import AxeBuilder from '@axe-core/playwright';

/**
 * G66: the axe check every browser test uses. A button that has just been switched on fades in for 0.15 s, and on mobile
 * Safari axe measured its contrast half-way (CI, `2f211565` and `c5f4a8ba`). It now waits for running fades to end, then
 * measures what a man reads. Every rule stays on.
 */
export default class extends AxeBuilder {
  #page;
  constructor(o: ConstructorParameters<typeof AxeBuilder>[0]) { super(o); this.#page = o.page; }
  override async analyze() {
    await this.#page.evaluate(async () => { await Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished)); });
    return super.analyze();
  }
}
