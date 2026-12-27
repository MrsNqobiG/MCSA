import { createCipheriv, hkdfSync, randomBytes } from 'node:crypto';

/** A field value as the app seals it (MCS2, src/lib/server/crypto.ts), for the seed tools, which run without the app's code.
 *  tests/tier1/words-not-readable.test.ts opens one with the app, so the two can't drift. Demo and CI data only.
 *  @param {string} purpose @param {string} rowRef @param {string} text @param {Record<string, string | undefined>} env */
export function sealField(purpose, rowRef, text, env = process.env) {
  const id = env.FIELD_KEYS ? Number(env.FIELD_ACTIVE_KEY_ID) : 1;
  const hex = env.FIELD_KEYS ? env.FIELD_KEYS.split(',').find((p) => p.startsWith(`${id}:`))?.split(':')[1] : env.CLINICAL_FIELD_KEY;
  if (!hex) throw new Error('seal-field: no field key in the settings');
  const iv = randomBytes(12);
  if (env.FIELD_WRITE_FORMAT !== 'mcs2') { // the old form, as the app writes it until then
    const old = createCipheriv('aes-256-gcm', Buffer.from(env.CLINICAL_FIELD_KEY ?? hex, 'hex'), iv), words = Buffer.concat([old.update(text, 'utf8'), old.final()]);
    return Buffer.concat([iv, old.getAuthTag(), words]);
  }
  const c = createCipheriv('aes-256-gcm', Buffer.from(hkdfSync('sha256', Buffer.from(hex, 'hex'), 'mcsa-field-v2', purpose, 32)), iv);
  c.setAAD(Buffer.from(`mcsa:v2:${purpose}:${rowRef}`, 'utf8'));
  const ct = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([Buffer.from('MCS2', 'latin1'), Buffer.from([id]), iv, c.getAuthTag(), ct]);
}
