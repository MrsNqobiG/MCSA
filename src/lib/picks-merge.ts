/** F260 (X-11): his picks, changed on two phones. `was` is what this phone started from, `mine` what it has now, `now` what is saved.
 *  A change made on one phone only is kept, a pick taken off stays off, and two different provinces are his to choose (`clash`). */
export interface Picks { province: string | null; languages: string[] }
export function mergePicks(was: Picks, mine: Picks, now: Picks): Picks & { clash: boolean } {
  const clash = mine.province !== was.province && now.province !== was.province && mine.province !== now.province;
  return {
    clash, province: mine.province === was.province ? now.province : mine.province,
    languages: [...new Set([...now.languages.filter((l) => mine.languages.includes(l) || !was.languages.includes(l)), ...mine.languages.filter((l) => !was.languages.includes(l))])]
  };
}
export const samePicks = (a: Picks, b: Picks) => a.province === b.province && a.languages.length === b.languages.length && a.languages.every((l) => b.languages.includes(l));
