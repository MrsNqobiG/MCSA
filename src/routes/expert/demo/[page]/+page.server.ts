import { error, redirect } from '@sveltejs/kit';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import cfg from '../../../../../config/expert-demo.v0.json';
import type { PageServerLoad } from './$types';

type Block = { h: string; text?: string[]; quote?: string; list?: string[]; rows?: string[][]; choices?: string[]; field?: string; long?: boolean };
export type DemoPage = { code: string; title: string; lede: string; blocks: Block[]; act?: string; after?: string; notes?: string[]; link?: string[] };
const PAGES = new Map(Object.entries(cfg.pages as Record<string, DemoPage>));

/** G62: eleven professional demos on one address. Their words stay on the server until a verified professional opens one, so no phone downloads them for nothing. */
export const load: PageServerLoad = ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  requireStaff(locals, ['expert'], 'verified expert role');
  const page = PAGES.get(params.page);
  if (!page) throw error(404, 'Not found');
  return { slug: params.page, page };
};
