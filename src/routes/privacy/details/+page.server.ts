import type { PageServerLoad } from './$types';

/** F500: this page keeps what he pressed on his phone (Waiting.svelte), so it opens only when MCSA answers: it is not one of the pages saved on the phone. The page reads who can see his details itself. */
export const load: PageServerLoad = ({ setHeaders }) => { setHeaders({ 'cache-control': 'no-store' }); };
