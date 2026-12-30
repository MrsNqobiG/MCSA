import { requireStaff } from '$lib/server/authz';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => { requireStaff(locals, ['moderator', 'admin'], 'moderator role'); };
