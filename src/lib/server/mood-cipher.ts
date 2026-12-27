import { open, openOrSay, seal } from './crypto';

/**
 * L303 (found by the 10 Nov demo review): the mood was stored unpadded, so the ciphertext's size (28 bytes + the word)
 * said which mood it was. Every mood is padded with NUL bytes to one width before it is encrypted, and the padding is
 * stripped after; a row stored before this change has no padding, so it reads back unchanged. The value is sealed
 * to its own check-in (MCS2) and carries the same padding.
 */
const WIDTH = 16; // bytes; every mood id is far shorter. A longer value is refused rather than stored at a telling size.

export function sealMood(checkinId: string, moodId: string): Buffer {
  const bytes = Buffer.byteLength(moodId, 'utf8');
  if (bytes > WIDTH || moodId.includes('\0')) throw new Error('mood id does not fit the padded width');
  return seal('clinical.checkin.mood', checkinId, moodId + '\0'.repeat(WIDTH - bytes));
}

export function openMood(checkinId: string, blob: Buffer): string {
  return open('clinical.checkin.mood', checkinId, blob).replace(/\0+$/, '');
}
/** For his own file: a mood that does not open says so, and the rest of the file still comes. */
export const openMoodOrSay = (checkinId: string, blob: Buffer): string => openOrSay('clinical.checkin.mood', checkinId, blob).replace(/\0+$/, '');
