import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { huddleActions, huddleLoad } from '$lib/server/staff-huddle-page';

const load_ = huddleLoad('pros');
export const load: PageServerLoad = (e) => { requireStaff(e.locals, ['expert'], 'expert'); return load_(e); };
export const actions = huddleActions('pros');
