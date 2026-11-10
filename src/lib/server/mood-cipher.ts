import { encryptField, decryptField } from './crypto';

/**
 * L303 (found by the 10 Nov demo review): the mood was stored unpadded, so the ciphertext's size (28 bytes + the word)
 * said which mood it was. Every mood is padded with NUL bytes to one width before it is encrypted, and the padding is
 * stripped after; a row stored before this change has no padding, so it reads back unchanged. The field format itself
 * (crypto.ts v1) is untouched; the MCS2 format (L160) will carry the same padding when check-ins move to it.
 */
const WIDTH = 16; // bytes; every mood id is far shorter. A longer value is refused rather than stored at a telling size.

export function sealMood(moodId: string): Buffer {
  const bytes = Buffer.byteLength(moodId, 'utf8');
  if (bytes > WIDTH || moodId.includes('\0')) throw new Error('mood id does not fit the padded width');
  return encryptField(moodId + '\0'.repeat(WIDTH - bytes));
}

export function openMood(blob: Buffer): string {
  return decryptField(blob).replace(/\0+$/, '');
}
