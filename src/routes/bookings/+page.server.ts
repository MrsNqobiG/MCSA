import type { PageServerLoad } from './$types';

/** F502: this page keeps his list on his phone, so it opens only when MCSA answers; with no signal the kept list opens instead (/settings/kept). It reads the bookings itself. */
export const load: PageServerLoad = ({ setHeaders }) => { setHeaders({ 'cache-control': 'no-store' }); };
