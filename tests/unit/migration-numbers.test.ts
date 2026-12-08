import { describe, it, expect } from 'vitest';
import { collisions } from '../../scripts/audit/migration-numbers.mjs';

/** L931: two branches each writing their own migration 0046 is caught before the merge, and blamed on the right branch. */
const w = (o: Record<string, string[]>) => new Map(Object.entries(o).map(([k, v]) => [k, new Set(v)]));
type C = { n: string; mine: boolean };

describe('migration-numbers collisions (L931)', () => {
  it('two different files with one number collide; this branch is to blame when it brings one of them', () => {
    const c = collisions(w({ '0046_purge.sql': ['wip/delete-keeps-ticket'], '0046_saved_posts.sql': ['this tree'] }), new Set(['0046_saved_posts.sql'])) as C[];
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ n: '0046', mine: true });
  });
  it('a collision with a file this branch only inherited from the target is not this branch\'s to fix', () => {
    const c = collisions(w({ '0040_room_prefs.sql': ['build/evidence', 'this tree'], '0040_audit_idx.sql': ['wip/staff-deny-default'] }), new Set()) as C[];
    expect(c[0]).toMatchObject({ n: '0040', mine: false });
  });
  it('the same file on many branches is not a collision', () => {
    expect(collisions(w({ '0045_grootman.sql': ['build/evidence', 'wip/x', 'this tree'] }), new Set(['0045_grootman.sql']))).toEqual([]);
  });
});
