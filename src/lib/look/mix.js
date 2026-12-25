// F44 (ST-02): only the fine-tune page needs this, so Home does not carry it
import { look, saved, tellAll } from './mode.svelte.js';
import { partsOf, setMode } from '../phone-mode.js';

/** ST-02: one part of his mode, his way. @param {keyof import('../phone-mode.js').Parts} part @param {boolean} on @returns {string} */
export function choosePart(part, on) {
  const mix = { ...look.mix, [part]: on };
  if (partsOf(look.mode)[part] === on) delete mix[part];
  look.mix = mix;
  const ok = setMode(look.mode, undefined, undefined, mix);
  tellAll();
  return saved(ok);
}
