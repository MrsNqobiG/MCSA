const MONTHS = ['January to March', 'April to June', 'July to September', 'October to December'];
/** '2026-Q3' → "July to September 2026" (N69, N78) */
export const quarterName = (q: string): string => `${MONTHS[Number(q.slice(6)) - 1]} ${q.slice(0, 4)}`;
