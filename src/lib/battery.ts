import { readMix, readMode } from './phone-mode.js';

// ST-03 (G36): this phone's battery, read on the phone only and never sent. Many browsers do not share it (null).
export type Battery = { percent: number; charging: boolean };
const LOW_AT = 20;
export const isLow = (b: Battery) => !b.charging && b.percent <= LOW_AT;

export async function readBattery(nav: unknown = globalThis.navigator): Promise<Battery | null> {
  try {
    const b = await (nav as { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery?.();
    return b && Number.isFinite(b.level) ? { percent: Math.round(b.level * 100), charging: b.charging === true } : null;
  } catch {
    return null;
  }
}

const NO = 'mcsa.low.v1';
/** ST-03 (F44): calls `offer` once a visit when the battery is low, he is not saving it already, and he never said "don't ask again" */
export async function whenLow(offer: () => void, nav: unknown = globalThis.navigator): Promise<void> {
  const b = await (nav as { getBattery?: () => Promise<EventTarget & { level: number; charging: boolean }> }).getBattery?.().catch(() => null);
  if (!b) return;
  const look = async () => {
    const now = await readBattery(nav);
    try {
      if (!now || !isLow(now) || (readMode() === 'saver' && !Object.keys(readMix()).length) || localStorage.getItem(NO) || sessionStorage.getItem(NO)) return;
      sessionStorage.setItem(NO, '1');
    } catch { return; } // it could not be remembered, so it would ask again and again
    offer();
  };
  b.addEventListener('levelchange', () => void look());
  await look();
}
export const neverAgain = () => { try { localStorage.setItem(NO, 'no'); } catch { /* storage is blocked: then it is never offered */ } };
