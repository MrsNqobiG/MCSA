import walls from '../../config/walls.v0.json';

/** a goal's own words, cut to what a win may hold */
export const winFrom = (t: string): string => { const max = walls.wins.maxLength; return t.length > max ? t.slice(0, max - 1) + '…' : t; };
