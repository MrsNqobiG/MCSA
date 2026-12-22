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
