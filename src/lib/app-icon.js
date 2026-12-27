// ST-24 (L1120): which name and icon his phone puts on the home screen. Kept on this phone only; static/hero-boot.js reads it as a page opens.
const ICON_KEY = 'mcsa.icon.v1';
/** @typedef {'mcsa' | 'plain'} AppIcon */
/** @returns {AppIcon} */
export const iconPicked = () => { try { return localStorage.getItem(ICON_KEY) === 'plain' ? 'plain' : 'mcsa'; } catch { return 'mcsa'; } };
/** Keeps it and gives this page the right one. False: this phone would not keep it, and nothing changed. @param {AppIcon} icon */
export function pickIcon(icon) {
  try { if (icon === 'plain') localStorage.setItem(ICON_KEY, icon); else localStorage.removeItem(ICON_KEY); } catch { return false; }
  if (iconPicked() !== icon) return false;
  const link = document.querySelector('link[rel="manifest"]');
  if (link) link.setAttribute('href', icon === 'plain' ? '/plain.webmanifest' : '/manifest.webmanifest');
  return true;
}
