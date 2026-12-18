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

for (const t of TARGETS) {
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
  });
}
