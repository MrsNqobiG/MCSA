import { describe, it, expect } from 'vitest';
import cfg from '../../config/notification-kinds.v0.json';
import why from '../../config/messages-safety.v0.json';

/** N32 (L1116): a new source of notifications must be given a switch, or be named as one that always comes through. */
describe('N32: every notification is either his to switch off or always sent', () => {
  it('names every source once', () => {
    const named = [...cfg.kinds.flatMap((k) => k.why), ...cfg.withoutSwitch];
    expect([...named].sort()).toEqual(Object.keys(why.ms24.sources).sort());
  });
  it('never offers to switch off a decision about him, a booking or a question he must answer', () => {
    for (const w of ['staff_notice', 'second_look', 'booking', 'booking_reminder', 'rally_ask', 'talk_ask', 'crew_move', 'contact']) expect(cfg.withoutSwitch).toContain(w);
  });
});
