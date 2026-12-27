import { openDemo } from '$lib/server/demo-pages';
import cfg from '../../../../config/men-demo.v0.json';
import type { PageServerLoad } from './$types';

/** G65: open to anyone, because every man, message and figure in them is made up. */
export const load: PageServerLoad = ({ params }) => openDemo(cfg, params.page);
