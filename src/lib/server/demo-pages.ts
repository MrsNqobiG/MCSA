import { error } from '@sveltejs/kit';

/** One made-up screen. `ticks` must all be ticked, `choices` needs one pick and a `field` needs words before the button works, unless `optional`; `many` picks are his choice. */
export type Block = { h: string; text?: string[]; quote?: string; list?: string[]; rows?: string[][]; ticks?: string[]; choices?: string[]; many?: string[]; field?: string; long?: boolean; optional?: boolean };
type DemoPage = { code: string; group: string; title: string; lede: string; blocks: Block[]; act?: string; after?: string; notes?: string[]; link?: string[] };
export type DemoSet = { base: string; home: string[]; title: string; lede: string; pages: Record<string, DemoPage> };

/** G65: demo screens share one address per role. Their words stay on the server until one is opened, so no phone downloads
 *  them for nothing. With no page named, the list of them. The caller checks who may look, first. */
export function openDemo(set: unknown, slug: string | undefined) {
  const { base, home, title, lede, pages } = set as DemoSet;
  if (!slug) {
    const groups = new Map<string, string[][]>();
    for (const [s, p] of Object.entries(pages)) groups.set(p.group, [...(groups.get(p.group) ?? []), [s, p.title]]);
    return { base, home, title, lede, groups: [...groups], page: undefined };
  }
  if (!Object.hasOwn(pages, slug)) throw error(404, 'Not found');
  return { base, home, title, lede, groups: undefined, page: pages[slug] };
}
