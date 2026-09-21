import type { PageServerLoad } from './$types';
import { LANG, type LangId } from '$lib/generated/lang';

/**
 * A0 Landing. Language is chosen with plain links (?lang=…) and rendered on the
 * server, so the three-language switcher works with JavaScript disabled and costs
 * no client JS. No account, no personal data (NODE A1) — the choice is not stored.
 */
const IDS = Object.keys(LANG) as LangId[];

export const load: PageServerLoad = ({ url }) => {
  const asked = url.searchParams.get('lang');
  const lang: LangId = IDS.includes(asked as LangId) ? (asked as LangId) : 'EN';
  return {
    lang,
    t: LANG[lang],
    langs: IDS.map((id) => ({ id, label: id, active: id === lang }))
  };
};
