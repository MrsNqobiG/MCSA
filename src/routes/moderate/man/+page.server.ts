import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { memberPanel } from '$lib/server/member-panel';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, ['moderator', 'admin'], 'moderator role');
/** MD-10 (L981). Read only: whatever is done to a man starts from a report. Opening the page looks nobody up. */
export const load: PageServerLoad = ({ locals, setHeaders }) => { setHeaders({ 'cache-control': 'no-store' }); staff(locals); return { needsWhy: true }; };
const Ask = z.object({ name: z.string().trim().min(1).max(64), why: z.string().trim().min(1).max(200) });
export const actions: Actions = {
  // his name and the reason travel in the form's body: an address is kept by the browser and by whoever hosts the app
  default: async ({ locals, request }) => {
    const me = staff(locals), f = await request.formData(), kept = { name: String(f.get('name') ?? '').slice(0, 65), why: String(f.get('why') ?? '').slice(0, 201) }, p = Ask.safeParse(kept);
    if (!p.success) return fail(400, { ...kept, man: null, message: 'Write his name and why you look him up. Nobody was looked up.' });
    try {
      const r = await memberPanel(me, p.data.name, p.data.why);
      return r === 'too_many' ? fail(429, { ...kept, man: null, message: 'You looked up many men in a short time. Wait a while. If you need more now, ask an admin.' }) : { ...kept, man: r, message: r ? null : 'No man here has that name now.' };
    } catch { return fail(503, { ...kept, man: null, message: 'This could not be loaded. Try again in a moment.' }); }
  }
};
