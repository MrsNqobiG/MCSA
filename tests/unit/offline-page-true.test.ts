import { expect, test } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

/** G101: the "What works with no signal" page says what the app does now, and every claim added here names the browser test that proves it. */
const page = readFileSync('static/works-offline.html', 'utf8');
const list = (title: string) => page.split(`<h2>${title}</h2>`)[1]!.split('</ul>')[0]!.replace(/<[^>]+>/g, '');
const PROOF: [string, string, string][] = [
  ['A post', 'tests/e2e/post-offline.spec.ts', 'posted with no signal: Home says it waits'],
  ['it goes when you next open the app', 'tests/e2e/post-offline.spec.ts', 'in Battery saver a waiting post does not go the moment signal is back'],
  ['A private message', 'tests/e2e/dm.spec.ts', 'with no signal he sees his last inbox, writes and deletes'],
  ['Blocking, muting and reporting', 'tests/e2e/protect-offline.spec.ts', 'he blocks, mutes and reports with no signal'],
  ['Your journal', 'tests/e2e/journal.spec.ts', 'the journal opens, saves and lists with no signal']
];

test('what waits on the phone is under "Works with no signal", each with a browser test behind it', () => {
  for (const [words, file, title] of PROOF) {
    expect(list('Works with no signal')).toContain(words);
    expect(existsSync(file) && readFileSync(file, 'utf8').includes(title), `${file}: ${title}`).toBe(true);
  }
});
test('it no longer says a post or a private message needs signal to be sent', () => {
  expect(list('Needs signal')).not.toMatch(/sending a post or a message/);
  expect(list('Needs signal')).toMatch(/Fireside or crew chat/); // these do not wait: the words stay on the screen to try again
});
