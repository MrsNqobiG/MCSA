import { getPool } from './db';
import { approvalsWaiting } from './approvals';
import { bansWaiting } from './bans';
import { sessionsWaiting } from './booking-followups';
import { breakGlassWaiting } from './break-glass';
import { fundWaiting } from './brothers-fund';
import { contactWaiting } from './contact';
import { goodbyes } from './goodbye';
import { menWithoutGrootman } from './grootman-break';
import { menWaiting } from './grootman-match';
import { grootLooksWaiting } from './grootman-look';
import { warningLooksWaiting } from './grootman-warn';
import { eventsAlone } from './events';
import { incidentsOpen } from './incidents';
import { rightsLate, rightsOpen } from './rights-requests';
import { deletionsLate } from './deletion-progress';
import { log } from './log';
import { looksWaiting } from './role-removal';
import { RECHECK_DUE } from './staff-access';
import { rotaNos } from './rota';
import { swapsWaiting } from './rota-swaps';
import { cutsShort } from './power-cuts';
import { lessonsWaiting } from './pro-lessons';
import { partnersWaiting } from './partners';
import { studiesReady } from './studies';
import { talksWaiting } from './pro-talks';
import { reportsWaiting } from './transparency';
import { releasesWaiting } from './releases';
import { roomsAlone } from './work-left';

/** N62 (F234) — how many of each thing wait for an admin. Counts only: no names, no words. Each is counted on its own; one that fails is null ("we can't tell"), never 0. */
const count = async (sql: string): Promise<number> => (await getPool('operational').query(`SELECT count(*)::int AS n ${sql}`)).rows[0].n;
const COUNTS = {
  incidents: incidentsOpen,
  rights: rightsOpen,
  rightsLate,
  deletionsLate,
  breakGlass: async () => (await breakGlassWaiting()).n,
  breakGlassLate: async () => Number((await breakGlassWaiting()).late),
  bans: bansWaiting,
  approvals: async () => (await approvalsWaiting()) + (await reportsWaiting()),
  releases: releasesWaiting,
  checks: () => count(`FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id WHERE a.role = 'expert' AND a.expert_status = 'pending' AND p.submitted_at IS NOT NULL`), // who /verify lists
  rechecks: () => count(`FROM operational.accounts a WHERE ${RECHECK_DUE}`),
  looks: looksWaiting,
  alone: roomsAlone,
  rota: rotaNos,
  swaps: swapsWaiting,
  cuts: cutsShort,
  lessons: lessonsWaiting,
  partners: partnersWaiting,
  studies: studiesReady,
  events: eventsAlone,
  talks: talksWaiting,
  sessions: sessionsWaiting,
  contact: contactWaiting,
  fund: fundWaiting,
  men: menWaiting,
  resting: menWithoutGrootman,
  grootLooks: async () => (await grootLooksWaiting()) + (await warningLooksWaiting()),
  goodbyes: async () => (await goodbyes()).length
} satisfies Record<string, () => Promise<number>>;
export type Waits = Record<keyof typeof COUNTS | 'holds', number | null>;
/** `holds` is the page's own: only staff pages may read the decryption monitor (tests/tier1/decrypt-guard.test.ts) */
export async function waits(holds: () => Promise<number>): Promise<Waits> {
  const got = await Promise.all(Object.entries({ holds, ...COUNTS }).map(async ([k, run]) => { try { return [k, await run()]; } catch { log.error('admin_count_failed', { kind: k }); return [k, null]; } }));
  return Object.fromEntries(got) as Waits;
}
