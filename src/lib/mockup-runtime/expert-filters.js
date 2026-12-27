/**
 * A22 (L829): the buttons on "Find an expert" with REAL experts. Only what a profile really holds can filter: the languages the
 * expert ticked. The design's "Mental health", "Money" and "Family" have nothing behind them in a profile, so they are not shown;
 * a topic is never guessed from a profession.
 *
 * @param {{ handle: string, profession: string, languages?: string[] }[]} experts
 * @param {string | undefined} picked
 */
export function expertFilters(experts, picked) {
  const spoken = [...new Set(experts.flatMap((e) => e.languages ?? []))].sort((a, b) => a.localeCompare(b, 'en'));
  const on = picked !== undefined && spoken.includes(picked) ? picked : 'All';
  return {
    pills: ['All', ...spoken].map((label) => ({ label, on: label === on })),
    shown: on === 'All' ? experts : experts.filter((e) => (e.languages ?? []).includes(on))
  };
}
