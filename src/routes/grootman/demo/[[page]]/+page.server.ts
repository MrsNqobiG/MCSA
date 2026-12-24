import { openDemo } from '$lib/server/demo-pages';
import cfg from '../../../../../config/grootman-demo.v0.json';
import type { PageServerLoad } from './$types';

/** G65: open to anyone, like the other grootman demos: every man, message and figure in them is made up. */
export const load: PageServerLoad = ({ params }) => openDemo(cfg, params.page);
