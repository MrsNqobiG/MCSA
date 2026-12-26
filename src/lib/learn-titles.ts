/** F254 (A16): one line of the public list search looks through on the phone. */
export interface Title { kind: string; title: string; sub: string; about: string; href: string }
/** Every word he typed must be there, in any order. */
export function matching(list: Title[], typed: string): Title[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  return words.length ? list.filter((l) => { const all = `${l.title} ${l.sub} ${l.about} ${l.kind}`.toLowerCase(); return words.every((w) => all.includes(w)); }) : [];
}
