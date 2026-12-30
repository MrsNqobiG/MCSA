// Rooms whose posts and men are never searched, listed or named (L600). Its own file so that Home does not bring the search with it (L1122).
import gbv from '../../../config/gbv.v0.json';

/** @param {string} roomId */
export const SEARCH_HIDDEN_ROOMS = (roomId) => roomId === gbv.room.id || String(roomId).startsWith('fs-');
