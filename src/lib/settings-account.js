// Reviewed 19 Dec 2026 from Gemini batch 11. Reduced to the copy (config/settings-account.v0.json), used by the goodbye
// screen (reviewed in another group). Gemini's helpers were dropped with their screens: they validated nothing on the
// server (passphrase, deletion "re-confirm", sponsor codes) or carried the rejected "six stores" design (account
// deletion). The BM-27 awards helpers went with the awards screens, dropped in another group.
import cfg from '../../config/settings-account.v0.json';

export const SETTINGS_ACCOUNT = cfg;
