import { createHash } from 'node:crypto';
import cfg from '../../../config/clinical-rules.v0.json';

/**
 * N71 (F229) — which rules and words a clinician has signed. Read from the files the app really runs on, so the version is never out of date.
 * Nothing here signs, and nothing about a man is read. A signature holds only while the file is word for word what was signed.
 */
// the newest version of each file; the list of files lives in the config, and the test holds the two together
const FILES = import.meta.glob<Record<string, unknown>>(['/config/*.v*.json', '!/config/*.superseded.json', '!/config/screens-612*', '!/config/plan-tracker*', '!/config/gemini-batches*'], { eager: true, import: 'default' });
export interface Signature { file: string; by: string; on: string; words: string }
export interface RuleSet { name: string; what: string; group: string; file: string; mark: string; state: 'unsigned' | 'signed' | 'changed'; by: string | null; on: string | null }

const version = (path: string) => Number(/\.v(\d+)\.json$/.exec(path)?.[1] ?? -1);
/** a short mark of the exact words, the same on every machine */
export const markOf = (words: unknown) => createHash('sha256').update(JSON.stringify(words)).digest('hex').slice(0, 16);

export function clinicalStatus(files: Record<string, unknown> = FILES, signed: readonly Signature[] = cfg.signed): RuleSet[] {
  return cfg.sets.map((s) => {
    const path = Object.keys(files).filter((p) => new RegExp(`/${s.file}\\.v\\d+\\.json$`).test(p)).sort((a, b) => version(b) - version(a))[0];
    if (!path) throw new Error(`clinical-status: no file for ${s.file}`); // a missing rule is never shown as fine
    const file = path.split('/').pop()!, mark = markOf(files[path]);
    // the last signature for any version of it: one for an older version counts as changed, never as signed
    const sig = signed.filter((x) => x.file.startsWith(`${s.file}.v`)).at(-1);
    return { name: s.name, what: s.what, group: s.group, file, mark, state: !sig ? 'unsigned' : sig.file === file && sig.words === mark ? 'signed' : 'changed', by: sig?.by ?? null, on: sig?.on ?? null };
  });
}
export const GROUPS = Object.entries(cfg.groups).map(([id, name]) => ({ id, name }));
