import type { PageServerLoad } from './$types';

/** F505: this page needs four answers from MCSA before it can open, so its scripts are not saved on his phone. What he shares with no signal still waits and goes by itself. */
export const load: PageServerLoad = ({ setHeaders }) => { setHeaders({ 'cache-control': 'no-store' }); };
