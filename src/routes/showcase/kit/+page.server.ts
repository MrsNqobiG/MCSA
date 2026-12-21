import { error, fail } from '@sveltejs/kit';
import { env } from '$lib/server/private-env.js'; // L722: Kit 3
import { showcaseOn } from '$lib/server/showcase';
import { readForm } from '$lib/server/forms';
import { schema } from './schema';

// K1: the kit's proof page (demo builds only, like the showcase): every kit part mounted once, under the app's real
// headers, so the CSP, axe and bundle checks see them. The form saves nothing: it proves validation and states only.


export const load = async () => {
  if (!showcaseOn(env)) error(404, 'Not found');
  return { form: await readForm(null, schema) };
};

export const actions = {
  default: async ({ request }) => {
    if (!showcaseOn(env)) error(404, 'Not found');
    const form = await readForm(request, schema);
    if (!form.valid) return fail(400, { form });
    return { form };
  }
};
