import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { huddleActions, huddleLoad } from '$lib/server/staff-huddle-page';

const load_ = huddleLoad('moderators');
export const load: PageServerLoad = (e) => { requireStaff(e.locals, ['moderator'], 'moderator', { learning: true }); /* L972: his peers, not a live queue */ return load_(e); };
export const actions = huddleActions('moderators');
