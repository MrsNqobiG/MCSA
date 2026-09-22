import type { PageServerLoad } from './$types';
import directory from '$lib/generated/directory.json';

/**
 * Resource directory read path (showcase addendum v2.3, X6). Public: no account, no consent, no
 * store access — it serves the file the human verification loop published
 * (tools/directory-verify.mjs import), so it is cacheable and survives a database outage.
 * A number is present in that file ONLY if a named human dialled it; this page cannot show one otherwise.
 */
type Field = { value: string | string[] | null; state: 'human-verified' | 'auto-accepted' };
type Rec = {
  id: string;
  organisation: string;
  serviceType: string | null;
  status: 'auto-accepted' | 'human-verified' | 'dead';
  fields: Record<string, Field>;
  numbers: { value: string; kind: 'voice' | 'whatsapp'; dialledOn: string; dialledBy: string }[];
  numberState: 'dialled' | 'not-dialled' | 'dead';
  sourceUrl: string;
  extractedAt: string;
  verifiedBy: string | null;
  verifiedAt: string | null;
};
const LABELS: Record<string, string> = { province: 'Province', languages: 'Languages', cost: 'Cost', hours: 'Hours', walkInOrReferral: 'Walk-in or referral' };
const safeUrl = (u: string) => (/^https?:\/\//.test(u) ? u : null); // allowlist (CLAUDE.md §4)
const list = (r: Rec, f: string) => {
  const v = r.fields[f]?.value;
  return Array.isArray(v) ? v : v ? [v] : [];
};

export const load: PageServerLoad = async ({ url, setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=3600' });
  const records = (directory.records as Rec[]).filter((r) => r.status !== 'dead');
  const province = url.searchParams.get('province') ?? '';
  const language = url.searchParams.get('language') ?? '';
  const shown = records.filter((r) => (!province || list(r, 'province').includes(province)) && (!language || list(r, 'languages').includes(language)));
  return {
    total: records.length,
    province,
    language,
    provinces: [...new Set(records.flatMap((r) => list(r, 'province')))].sort(),
    languages: [...new Set(records.flatMap((r) => list(r, 'languages')))].sort(),
    records: shown.map((r) => ({
      id: r.id,
      organisation: r.organisation,
      serviceType: r.serviceType,
      status: r.status,
      numberState: r.numberState,
      numbers: r.numbers.map((n) => ({
        value: n.value,
        kind: n.kind,
        href: n.kind === 'whatsapp' ? 'https://wa.me/' + n.value.replace(/\D/g, '').replace(/^0/, '27') : 'tel:' + n.value.replace(/[^\d+]/g, ''),
        dialledOn: n.dialledOn.slice(0, 10)
      })),
      fields: Object.entries(r.fields)
        .filter(([, f]) => f.value !== null)
        .map(([k, f]) => ({ label: LABELS[k] ?? k, value: Array.isArray(f.value) ? f.value.join(', ') : (f.value as string), state: f.state })),
      sourceUrl: safeUrl(r.sourceUrl),
      verifiedOn: r.verifiedAt ? r.verifiedAt.slice(0, 10) : null
    }))
  };
};
