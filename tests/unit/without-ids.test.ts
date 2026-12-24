import { describe, it, expect } from 'vitest';
import { withoutIds } from '../helpers/without-ids';

const ID = '8b78831c-2c43-4d6f-9674-774321dd1e7f'; // the ticket id that turned main red on 23 Dec 2026
const delay = /4321|queued|offline_queue|heavy/;

describe('L746: a random id is not something we wrote', () => {
  it('the id from main holds "4321" and no longer trips the check', () => {
    const rows = [{ event_type: 'ticket.created', meta: { ticketId: ID } }];
    expect(JSON.stringify(rows)).toMatch(delay); // what the old check read
    expect(withoutIds(rows)).not.toMatch(delay);
  });
  it('a real leak is still seen, beside that id, as a number, as words, as a key, or joined to an id', () => {
    for (const meta of [{ ticketId: ID, seconds: 4321 }, { ticketId: ID, note: 'late by 4321' }, { ticketId: ID, '4321': true }, { ticketId: `${ID}:4321` }, { ticketId: '4321' }, { ticketId: ID, mood: 'heavy' }])
      expect(withoutIds([{ event_type: 'ticket.created', meta }]), JSON.stringify(meta)).toMatch(delay);
  });
});
