import type { MCSAAdapter } from './index';
import type { HomeData, Mood, Result } from '$contracts/app';
import { crisisLines } from '$lib/generated/crisis-lines';

const member = {
  handle: '@nomad_jozi',
  initials: 'NJ',
  note: 'A steady voice in the circle.',
  tone: 'ember' as const
};

const home: HomeData = {
  member: { handle: '@nomad_jozi', greeting: 'Good to see you, bru.' },
  checkIn: {
    dateLabel: 'THURSDAY · 07 NOV',
    prompt: 'What kind of day are you carrying?',
    // No mood is selected by default; the five-face scale is chosen by the man.
    savedLocally: false
  },
  nextMove: {
    label: 'Make the call you have been avoiding.',
    detail: 'Small moves count. You do not have to do the whole week today.'
  },
  membersNearby: [
    member,
    { handle: '@quiet_fire', initials: 'QF', note: 'Checks in twice.', tone: 'sand' },
    { handle: '@the_long_game', initials: 'LG', note: 'Learning out loud.', tone: 'olive' }
  ]
};

const result = <T>(data: T): Result<T> => ({ ok: true, data });

export const mockAdapter: MCSAAdapter = {
  async getHome() {
    return result(home);
  },
  async saveCheckIn(mood: Mood) {
    home.checkIn.mood = mood;
    home.checkIn.savedLocally = true;
    return { ok: true, data: home.checkIn, queued: true };
  },
  async getBrotherhood() {
    return result({
      circles: [
        { name: 'The Early Risers', detail: 'Showing up before the day gets loud.', members: 14 },
        { name: 'Side Hustle, Soft Landing', detail: 'Ambition without the sermon.', members: 28 },
        { name: 'The Long Game', detail: 'For the moves that take time.', members: 9 }
      ],
      posts: [
        {
          id: 'post-1',
          author: member,
          timeLabel: '18 MIN AGO',
          body: 'I finally asked for help instead of making a plan to hide. That was the move today.',
          replies: 6,
          topic: 'REAL TALK'
        },
        {
          id: 'post-2',
          author: { handle: '@mellow_monday', initials: 'MM', note: 'Makes room for the hard thing.', tone: 'copper' },
          timeLabel: 'YESTERDAY',
          body: 'What is one boundary you are practising this week?',
          replies: 11,
          topic: 'THE CHECK-IN'
        }
      ]
    });
  },
  async getGrowth() {
    return result({
      completedCount: 2,
      items: [
        { id: 'growth-1', title: 'Personal growth', description: 'Big goals, small steps.', prompt: 'What have you been meaning to make time for?', progress: 64, tone: 'ember' },
        { id: 'growth-2', title: 'Brotherhood', description: 'Find the guys you can be yourself with.', prompt: 'Who do you feel most like yourself around?', progress: 35, tone: 'copper' },
        { id: 'growth-3', title: 'Your next move', description: 'Bring the ambition; bring the honest version too.', prompt: 'What would you start with someone in your corner?', progress: 18, tone: 'olive' },
        { id: 'growth-4', title: 'Your wisdom', description: 'Share what life has taught you lately.', prompt: 'What is one thing you know now that you did not know then?', progress: 82, tone: 'sand' }
      ]
    });
  },
  async getMessages() {
    return result({
      threads: [
        { id: 'thread-1', participant: { handle: '@quiet_fire', initials: 'QF', note: 'Checks in twice.', tone: 'sand' }, preview: 'You said the hard thing. That counts.', timeLabel: '9:41', unread: true, messageCount: 8 },
        { id: 'thread-2', participant: { handle: '@the_long_game', initials: 'LG', note: 'Learning out loud.', tone: 'olive' }, preview: 'Linking you the thing we spoke about.', timeLabel: 'TUE', unread: false, messageCount: 4 },
        { id: 'thread-3', participant: { handle: '@grootman_s', initials: 'GS', note: 'A longer view.', tone: 'copper' }, preview: 'Take the pressure off the first step.', timeLabel: 'MON', unread: false, messageCount: 12 }
      ]
    });
  },
  async getProfile() {
    return result({
      handle: '@nomad_jozi',
      memberSince: 'Joined this circle in 2026',
      privacyNote: 'Your handle is yours. We do not need your whole story to stand with you.',
      preferences: [
        { label: 'Theme', value: 'Dark by default', detail: 'A warmer night around the fire.' },
        { label: 'Language', value: 'English · EN', detail: 'isiZulu, isiXhosa, Setswana and Afrikaans are coming.' },
        { label: 'Check-ins', value: 'A gentle nudge', detail: 'No streaks. No guilt. You decide when to show up.' }
      ]
    });
  },
  async getHelp() {
    return result({
      crisisCopy: 'If you might hurt yourself or someone else, or you cannot stay safe right now, please use the fastest safe option available to you.',
      lines: crisisLines.map((line) => ({ ...line, status: 'not yet checked' as const })),
      safetySteps: ['Move closer to another person if you can.', 'Put distance between you and anything you could use to hurt yourself.', 'Call local emergency support or go to the nearest emergency department.']
    });
  },
  async getStaff() {
    return result({
      activeReferrals: 8,
      followUps: 3,
      notes: [
        { label: 'Circle pulse', value: 'Steady', detail: 'Synthetic demo signal, not a clinical measure.' },
        { label: 'Open care paths', value: '4', detail: 'Placeholder count for a future verified workflow.' },
        { label: 'Last review', value: 'Today', detail: 'Demo data only.' }
      ]
    });
  }
};
