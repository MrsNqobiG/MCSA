import cfg from '../../../../../config/man-power-how.v0.json';

/** Only the rules he reads; the notes stay on the server. */
export const load = () => ({ dailyCap: cfg.dailyCap, earns: cfg.earns, never: cfg.never });
