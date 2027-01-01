import type { Receipt } from './server/receipts';

/** the same fact as in his data file (rights.ts) ⟦COPY-UNREVIEWED⟧ ⟦LAWYER⟧ */
export const UNSEEN = 'These are our words of that day. We do not know which words your phone showed.';

/** F35: a receipt as he keeps it, in plain text; made on his phone, sent nowhere */
export const asText = (r: Receipt): string => `Men's Conference SA: receipt ${r.n}\n${r.title}\nYour answer: ${r.status}\nWhen we got it: ${r.when} (South African time)\nWith: Men's Conference SA\nWording version: ${r.version}\n\nThe words we have for this answer:\n${r.wording}${r.unseen ? `\n\n${UNSEEN}` : ''}`;
export function saveFile(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
