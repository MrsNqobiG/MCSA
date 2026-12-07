import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// review U7 (FAIL, fixed): the send tone played on the tap, before the server had taken the message (a refused or failed
// send still made the "sent" sound). It now plays only inside the confirmed branch of the host's sendDm.
describe('U7 sound: a send tone only for a message the server took', () => {
  const app = readFileSync('src/lib/MockupApp.svelte', 'utf8');
  const dm = readFileSync('src/lib/screens/DmScreen.svelte', 'utf8');
  it('A20 itself never plays a sound', () => { expect(dm).not.toMatch(/\bplay\(/); });
  it("the host plays 'send' once, right after r?.ok in sendDm", () => {
    expect(app.match(/play\('send'\)/g)?.length).toBe(1);
    expect(app).toMatch(/sendDm: async[^\n]*\n[^\n]*?if \(r\?\.ok\) \{ play\('send'\);/);
  });
  it('only the A4 feed, the host (for a confirmed send) and S1 Settings use the sound: never help or crisis', async () => {
    const { execSync } = await import('node:child_process');
    const users = execSync("git grep -l 'sound.svelte' -- src", { encoding: 'utf8' }).trim().split('\n').sort();
    expect(users).toEqual(['src/lib/MockupApp.svelte', 'src/lib/screens/HomeScreen.svelte', 'src/lib/screens/SettingsScreen.svelte']);
  });
});
