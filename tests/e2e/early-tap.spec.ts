import { test, expect } from '@playwright/test';
import { TARGETS } from './targets';

/**
 * K6 (18 Dec): before a page's code runs (a slow phone), a form whose send is done by that code is just the browser's
 * own form: a tap on its button, or Enter in a one-line field, reloads the page and what he typed is lost with no
 * message. Found on /journal (K5) and the avatar describe form (K6). This walks every member and public screen with
 * JavaScript OFF and fails on any form that could send itself that way. A form with method="POST" or an `action` sends to
 * the server and works without the code (sign-in, the expert claim form), so it is allowed. Staff pages need a sign-in this mode cannot do:
 * LISTED, not checked here.
 */
test.use({ javaScriptEnabled: false });

/** G51: message boxes on the app's first screens whose Send has the early-tap gap today. Not fixed here (they are on main, and
 *  their own change); listed so the list can only shrink: a new one fails, and so does one that is fixed but still listed. */
// F71: rally, dm, dm locked and session left the list: on this branch those screens are drawn only once their code is here (F61's
// late screens), so no box of theirs can be tapped before it.
const KNOWN_SILENT_SEND = ['room', 'sticker overlay'];

// G51: pages for one crew, post or tool are not in TARGETS; these are the ones a signed-out man can type on
const ONE_THING = ['/posts/demo-1/edit', '/better-man/tools/grounding/after', '/crews/crew-dads-gp/huddle', '/crews/crew-dads-gp/awards', '/crews/crew-dads-gp/awards/suggest'];

for (const t of [...TARGETS, ...ONE_THING.map((url) => ({ name: url, url }))]) {
  test(`no form can reload the page and lose his words before the code runs: ${t.name}`, async ({ page }) => {
    await page.goto(t.url);
    const risky = await page.$$eval('form:not([action]):not([method="post" i])', (forms) =>
      forms.flatMap((f, i) => {
        const buttons = [...f.querySelectorAll('button[type=submit], button:not([type]), input[type=submit]')] as HTMLButtonElement[];
        const enabled = buttons.filter((b) => !b.disabled);
        // with no submit button, Enter in a lone one-line field still sends the form (HTML implicit submission)
        const lines = f.querySelectorAll('input:not([type]), input[type=text], input[type=search], input[type=email], input[type=password], input[type=number], input[type=tel], input[type=url]');
        if (enabled.length) return [`form ${i}: button "${enabled[0].textContent?.trim()}" works before the code runs`];
        if (!buttons.length && lines.length === 1) return [`form ${i}: Enter in its one field sends it before the code runs`];
        return [];
      })
    );
    expect(risky).toEqual([]);
    // G51: a text box outside a form with a button right beside it. Tapped before the code runs it does nothing, silently.
    const silent = await page.$$eval('textarea, input:not([type]), input[type=text]', (boxes) =>
      boxes.flatMap((b) => {
        const beside = (b.closest('label') ?? b).parentElement;
        if (b.closest('form') || !beside || /^Search/.test(b.getAttribute('placeholder') ?? '')) return []; // a search has no send
        return [...beside.querySelectorAll('button')].filter((x) => !x.disabled).map((x) => `"${x.textContent?.trim() || x.getAttribute('aria-label')}" beside "${b.id || b.getAttribute('placeholder')}"`);
      })
    );
    expect(silent.length, silent.join('; ')).toBe(KNOWN_SILENT_SEND.includes(t.name) ? 1 : 0);
  });
}
