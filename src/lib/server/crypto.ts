import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { env } from './env';

/**
 * Field-level AES-256-GCM for the clinical store (Data-Lifecycle t4/t6).
 * Wire format: iv(12) || authTag(16) || ciphertext. The key lives only in
 * CLINICAL_FIELD_KEY (separate from DB credentials) and never reaches the database.
 * Never roll your own crypto — this is Node's built-in AES-GCM, standard layout.
 */
function key(): Buffer {
  const k = env().CLINICAL_FIELD_KEY;
  if (!k) throw new Error('CLINICAL_FIELD_KEY not configured');
  return Buffer.from(k, 'hex');
}

export function encryptField(plaintext: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]);
}

export function decryptField(blob: Buffer): string {
  const iv = blob.subarray(0, 12);
  const tag = blob.subarray(12, 28);
  const ct = blob.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
}
