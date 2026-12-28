import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

// U7b/U8 (operator 8 Dec: "sound only after a confirmed action"): every tone is played by the host, inside the branch
// where the server said yes. A screen never plays one itself (the U7 send tone played on the tap: reviewer FAIL).
describe('sound: only after the server confirmed, never on help or crisis', () => {
  const app = readFileSync('src/lib/MockupApp.svelte', 'utf8').split('\n');
  it('only the host, the page of one conversation (F17) and the two pages with the switch (S1, and Fine-tune since F44) use the sound module', () => {
    const users = execSync("git grep -l 'sound.svelte' -- src", { encoding: 'utf8' }).trim().split('\n').sort();
    expect(users).toEqual(['src/lib/MockupApp.svelte', 'src/lib/screens/SettingsScreen.svelte', 'src/routes/messages/[id]/+page.svelte', 'src/routes/settings/phone-mode/mix/+page.svelte']);
    expect(readFileSync('src/routes/settings/phone-mode/mix/+page.svelte', 'utf8')).not.toMatch(/\bplay\(/);
  });
  it('every play() in the host sits right after a confirmed reply (r?.ok / res?.ok)', () => {
    const calls = app.map((l, i) => [l, i] as const).filter(([l]) => /\bplay\('/.test(l));
    expect(calls.map(([l]) => l.match(/play\('(\w+)'\)/)?.[1]).sort()).toEqual(['react', 'send']);
    for (const [line, i] of calls) {
      const before = [app[i - 2], app[i - 1], line.slice(0, line.indexOf('play('))].join('\n');
      expect(before, `play() at MockupApp.svelte:${i + 1}`).toMatch(/(r|res)\?\.ok/);
    }
  });
  it('the message tone (F17) plays only after the server took the message', () => {
    const page = readFileSync('src/routes/messages/[id]/+page.svelte', 'utf8').split('\n');
    const at = page.flatMap((l, i) => (/\bplay\('/.test(l) ? [i] : []));
    expect(at).toHaveLength(3); // F20: what waited and has gone, the one he just sent, and a sticker (L1133). Never for "not sent yet".
    expect(page[at[0]].trim()).toBe("if (w.sent.length) play('send');");
    expect(page[at[1]].trim()).toMatch(/^play\('send'\);/);
    expect(page[at[2]].trim()).toMatch(/^play\('send'\);/);
    for (const n of [at[1], at[2]]) expect(page[n - 1].trim()).toMatch(/^if \(r\.state === 'done'\) \{/);
    // and both words mean the server said ok (message-store.ts)
    const whole = readFileSync('src/lib/message-store.ts', 'utf8');
    const store = whole.slice(whole.indexOf('export const sendWaiting'), whole.indexOf('/** Before a newest page is read')); // F30 added blocks and reports above it; they play nothing
    expect(store).toMatch(/if \(r\.ok \|\| \(w\.kind === 'delete' && r\.reason === 'message_gone'\)\) \{\n\s+went\.done\.push\(id\);/);
    expect(store.match(/state: (r\.ok \? )?'done'(?! \|)/g)).toEqual(["state: r.ok ? 'done'", "state: 'done'"]);
    expect(store).toMatch(/went\.done\.includes\(id\)\) return \{ state: 'done'/);
  });
  it('no tone for joining a room (support-room membership can imply health status; review U8)', () => {
    expect(app.join('\n')).not.toMatch(/play\('join'\)/);
  });
  it('the reaction tone is for turning a reaction ON only', () => {
    expect(app.join('\n')).toMatch(/if \(r\?\.ok && on\) play\('react'\)/);
  });
});

// U8 (operator 8 Dec: "Roll it out", never on help, crisis or distress): the screens that carry the motion mark,
// exactly. Help and crisis are not in src/lib/screens at all; check-in, composer, rally, consent, privacy and staff
// screens are left still on purpose.
describe('motion mark: member screens only', () => {
  const marked = readdirSync('src/lib/screens').filter((f) => f.endsWith('.svelte'))
    .flatMap((f) => [...readFileSync('src/lib/screens/' + f, 'utf8').matchAll(/data-screen-label="([^"]+)" data-motion/g)].map((m) => m[1])).sort();
  it('is exactly the agreed list', () => {
    expect(marked).toEqual(['A0 Landing', 'A1 Role fork', 'A10 Room', 'A11 Room discovery', 'A14 Profile', 'A15 Member profile', 'A16 Search', 'A17 Saved', 'A18 Room settings', 'A19 DM list', 'A20 DM conversation', 'A22 Find an expert', 'A23 Expert profile', 'A24 Book a session', 'A25 My grootman', 'A26 Notifications', 'A4 Home feed', 'A6 Sticker picker', 'L1 Learn', 'L2 Lesson', 'S1 Settings']);
  });
  it('never a still screen', () => {
    for (const l of marked) expect(l).not.toMatch(/^(A2 |A2b|A5 |A7|A8|A9 |A12 |S2 |D\d|E\d)/);
  });
});
