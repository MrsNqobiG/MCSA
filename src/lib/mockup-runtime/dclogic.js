/**
 * DCLogic shim — the ~20 lines of the design-canvas runtime the mock-up's logic script
 * actually uses: `this.props`, `this.state`, `this.setState(objOrFn)`. Nothing else of
 * that runtime ships. `onChange` lets the Svelte host re-derive the view-model.
 */
export class DCLogic {
  /** @param {Record<string, unknown>} [props] */
  constructor(props = {}) {
    this.props = props;
    /** @type {(() => void) | null} */
    this.onChange = null;
  }

  /** @param {Record<string, unknown> | ((s: any) => Record<string, unknown>)} patch */
  setState(patch) {
    const next = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = { ...this.state, ...next };
    this.onChange?.();
  }
}
