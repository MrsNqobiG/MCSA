/**
 * phone-mark.ts — this phone's signed-in life: a random marker, on this phone only, that log-out clears (private-store.js).
 * Take it before asking the server who he is: the answer counts only if the marker is still the same when it comes, so
 * nobody logged out in between. On its own, so Home can take it before the stores are loaded (G94).
 */
export const MARK = 'mcsa.journal.mark.v1';
export const marked = (): string | null => { try { return localStorage.getItem(MARK); } catch { return null; } };
export const mark = (): string | null => { try { if (!marked()) localStorage.setItem(MARK, crypto.randomUUID()); } catch { /* storage is blocked */ } return marked(); };
