// HP-32 Directory entry detail (first drafted by Gemini, batch 02; reviewed 19 Dec 2026). Reads the same published file
// as /directory (tools/directory-verify.mjs import). A number is shown only when a person dialled it.
import { error } from '@sveltejs/kit';
import directory from '$lib/generated/directory.json';

type Field = { value: string | string[] | null; state: 'human-verified' | 'auto-accepted' };
type DirRec = {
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

const LABELS: Record<string, string> = {
  province: 'Province',
  languages: 'Languages',
  cost: 'Cost',
  hours: 'Hours',
  walkInOrReferral: 'Walk-in or referral'
};

function safeHttpUrl(u: string): string | null {
  return /^https?:\/\//.test(u) ? u : null;
}

// the same link building as the directory list (src/routes/directory/+page.server.ts): only numbers a person dialled
function waHref(val: string): string {
  return 'https://wa.me/' + val.replace(/\D/g, '').replace(/^0/, '27');
}

export const load = ({ params, url }: { params: { id: string }; url: URL }) => {
  const records = directory.records as DirRec[];
  const found = records.find((r) => r.id === params.id && r.status !== 'dead');
  if (!found) error(404, 'Service not found');

  return {
    reported: url.searchParams.has('reported'), // L838
    record: {
      id: found.id,
      organisation: found.organisation,
      serviceType: found.serviceType,
      status: found.status,
      numberState: found.numberState,
      verifiedOn: found.verifiedAt ? found.verifiedAt.slice(0, 10) : null,
      sourceUrl: safeHttpUrl(found.sourceUrl),
      numbers: found.numberState !== 'dialled' ? [] : found.numbers.map((n) => ({
        value: n.value,
        kind: n.kind,
        href: n.kind === 'whatsapp' ? waHref(n.value) : `tel:${n.value.replace(/[^\d+]/g, '')}`,
        dialledOn: n.dialledOn.slice(0, 10)
      })),
      fields: Object.entries(found.fields)
        .filter(([, f]) => f.value !== null)
        .map(([k, f]) => ({
          label: LABELS[k] ?? k,
          value: Array.isArray(f.value) ? f.value.join(', ') : String(f.value),
          state: f.state
        }))
    }
  };
};
