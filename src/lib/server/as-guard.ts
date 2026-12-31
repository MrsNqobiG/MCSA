import { createHash } from 'node:crypto';

/** F498: something kept on a phone carries the short mark of the man who pressed it (src/lib/private-wipe.js tagOf, made the same way). If somebody
 *  else is signed in there by now, nothing of it is read or saved. With nobody signed in the page itself says so. */
export const markOf = (handle: string): string => createHash('sha256').update('mcsa-whose|' + handle.toLowerCase()).digest('hex').slice(0, 16);
export const anotherMans = (mark: string | null, handle: string | undefined): boolean => mark !== null && handle !== undefined && mark !== markOf(handle);
