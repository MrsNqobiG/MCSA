import { describe, it, expect } from 'vitest';
import lexicon from '../../config/lexicon.v2.json';
import alerting from '../../config/alerting.v0.json';
import gbv from '../../config/gbv.v0.json';
import notifCfg from '../../config/notifications.v0.json';
import { ROOMS } from '../../src/lib/mockup/logic.js';
import { hrefFor, lines, roomForLine, LOCK_SCREEN_LINE } from '../../src/lib/server/notifications';

/**
 * L143 — worklist #29 (A2-P1-15, WP-6, S-051, S-103). Nothing that could reach a lock screen may say a man asked for
 * help, was flagged, or is in a sensitive room (operator accessibility addendum E8: "Assume he is not alone"; canonical
 * 24 Oct: "nothing private on the lock screen"). Every line is listed below BY KEY, so a new line in `lines` fails this
 * file until it has been added here and checked. Matrix: docs/security/lock-screen-matrix.md.
 */
const BANNED = /\b(crisis|ticket|tickets|help|flag|flagged|flags|distress|review|reviewed|safe|unsafe|suicide|suicidal)\b/i;
const phrases = Object.values(lexicon.categories).flatMap((c) => c.en as string[]).map((p) => p.toLowerCase());

const clean = (text: string) => {
  expect(text, text).not.toMatch(BANNED);
  for (const p of phrases) expect(text.toLowerCase(), `lexicon phrase in: ${text}`).not.toContain(p);
};

const allRooms = [...(ROOMS as { id: string; name: string }[]).map((r) => ({ id: r.id, name: r.name, sensitive: false })), { id: gbv.room.id, name: gbv.room.name, sensitive: gbv.room.sensitive === true }];
const neverNamed = allRooms.filter((r) => r.sensitive || notifCfg.roomsNeverNamed.includes(r.id));

/** every line, with the widest arguments it can be given */
const samples: Record<keyof typeof lines, () => string[]> = {
  respect: () => allRooms.map((r) => lines.respect(3, roomForLine(r))),
  reply: () => allRooms.map((r) => lines.reply('Thabo_Rise', roomForLine(r))),
  helpful: () => [lines.helpful()],
  talkAsked: () => [lines.talkAsked('Thabo_Rise')],
  talkYes: () => [lines.talkYes('Thabo_Rise')],
  message: () => [lines.message('Thabo_Rise')],
  shoutout: () => [lines.shoutout('Thabo_Rise')],
  contact: () => [lines.contact()],
  fund: () => [lines.fund()],
  grootAway: () => [lines.grootAway('Thabo_Rise')],
  grootBack: () => [lines.grootBack('Thabo_Rise')],
  taskSet: () => [lines.taskSet('Thabo_Rise')], taskYes: () => [lines.taskYes('Thabo_Rise')], taskNo: () => [lines.taskNo('Thabo_Rise')], taskDone: () => [lines.taskDone('Thabo_Rise')], taskConfirmed: () => [lines.taskConfirmed('Thabo_Rise')],
  checkInAsked: () => [lines.checkInAsked('Thabo_Rise')], checkInYes: () => [lines.checkInYes('Thabo_Rise')], checkInOff: () => [lines.checkInOff('Thabo_Rise')], checkInSoon: () => [lines.checkInSoon()],
  grootStepped: () => [lines.grootStepped('Thabo_Rise')],
  grootPaused: () => [lines.grootPaused()], grootOpenAgain: () => [lines.grootOpenAgain()],
  banAsked: () => [lines.banAsked()], banLook: () => [lines.banLook()], banDecided: () => [lines.banDecided()], banned: () => [lines.banned()], banOver: () => [lines.banOver()], banLookAnswered: () => [lines.banLookAnswered()],
  supervisionGiven: () => [lines.supervisionGiven()], supervisionEnded: () => [lines.supervisionEnded()], supervisionFlag: () => [lines.supervisionFlag()], supervisionTime: () => [lines.supervisionTime()],
  partnerLive: () => [lines.partnerLive()], partnerBack: () => [lines.partnerBack()], partnerOff: () => [lines.partnerOff()],
  nameShown: () => [lines.nameShown()], nameBack: () => [lines.nameBack()],
  rotaSwapDone: () => [lines.rotaSwapDone()], rotaSwapNo: () => [lines.rotaSwapNo()], rotaSwapOver: () => [lines.rotaSwapOver()], rotaSwapOpen: () => [lines.rotaSwapOpen()], rotaSwapGone: () => [lines.rotaSwapGone()],
  workLeft: () => [lines.workLeft('1 open incident, 2 crews')],
  registerChecked: () => [lines.registerChecked()], notesLeft: () => [lines.notesLeft()], incidentYours: () => [lines.incidentYours()], studyOpened: () => [lines.studyOpened()], releaseAsked: () => [lines.releaseAsked()], releaseDone: () => [lines.releaseDone()],
  detailsAsked: () => [lines.detailsAsked()], detailsShared: () => [lines.detailsShared()], incidentOpened: () => [lines.incidentOpened()], questionRead: () => [lines.questionRead()], powerCut: () => [lines.powerCut()], lessonApproved: () => [lines.lessonApproved()], lessonBack: () => [lines.lessonBack()], lessonDown: () => [lines.lessonDown()], talkReturned: () => [lines.talkReturned()], talkPlanned: () => [lines.talkPlanned()], thanked: () => [lines.thanked()], lessonLive: () => [lines.lessonLive()], rotaAsked: () => [lines.rotaAsked()], rotaOff: () => [lines.rotaOff()], rotaNo: () => [lines.rotaNo()], grootWarned: () => [lines.grootWarned()], grootWarnLookAsked: () => [lines.grootWarnLookAsked()], grootWarnLookAnswered: () => [lines.grootWarnLookAnswered()], grootLookAsked: () => [lines.grootLookAsked()], grootLookAnswered: () => [lines.grootLookAnswered()], grootRoleEnded: () => [lines.grootRoleEnded()], roleEnded: () => [lines.roleEnded()], roleStopped: () => [lines.roleStopped()], stopLifted: () => [lines.stopLifted()], journalAsked: () => [lines.journalAsked()], journalAnswer: () => [lines.journalAnswer()], toolsSent: () => [lines.toolsSent()], roleTaken: () => [lines.roleTaken()], roleGiven: () => [lines.roleGiven()], staffLeaving: () => [lines.staffLeaving()], staffThanks: () => [lines.staffThanks()], breakGlass: () => [lines.breakGlass()], lookAsked: () => [lines.lookAsked()], lookAnswered: () => [lines.lookAnswered()], approvalAsked: () => [lines.approvalAsked()], approvalDone: () => [lines.approvalDone()], eventOff: () => [lines.eventOff('Braai at the park')], grootOver: () => [lines.grootOver('Thabo_Rise')],
  grootEnded: () => [lines.grootEnded('Thabo_Rise')], grootPaired: () => [lines.grootPaired('Thabo_Rise')], grootPairedHis: () => [lines.grootPairedHis('Thabo_Rise')],
  grootChoice: () => [lines.grootChoice('Thabo_Rise')],
  grootOffer: () => [lines.grootOffer()], grootOfferHis: () => [lines.grootOfferHis()], grootNoMatch: () => [lines.grootNoMatch()], grootStillLooking: () => [lines.grootStillLooking()],
  goalNews: () => [lines.goalNews('Thabo_Rise')],
  weeklyAsked: () => [lines.weeklyAsked('Thabo_Rise')],
  backAsked: () => [lines.backAsked('Thabo_Rise')],
  backed: () => [lines.backed('Thabo_Rise')],
  stepDone: () => [lines.stepDone('Thabo_Rise')],
  backTweak: () => [lines.backTweak('Thabo_Rise')],
  backPassed: () => [lines.backPassed('Thabo_Rise')],
  welcome: () => [lines.welcome('Thabo_Rise')],
  challengeInvite: () => [lines.challengeInvite()],
  challengeStarted: () => [lines.challengeStarted()],
  challengeDone: () => [lines.challengeDone()],
  rallyOpened: () => [lines.rallyOpened()],
  rallyAsk: () => [lines.rallyAsk()],
  crewOpen: () => [lines.crewOpen()],
  crewDeclined: () => [lines.crewDeclined()],
  crewFound: () => [lines.crewFound()],
  missedYou: () => [lines.missedYou()],
  linkupOff: () => [lines.linkupOff('Sat, 09 Jan, 10:00')],
  linkupOn: () => [lines.linkupOn('Sat, 09 Jan, 10:00')],
  crewOffer: () => [lines.crewOffer()],
  staffNotice: () => [lines.staffNotice()],
  secondLook: () => [lines.secondLook()],
  bookingConfirmed: () => [lines.bookingConfirmed('Dr Mokoena', 'Thursday', '7pm')],
  bookingDeclined: () => [lines.bookingDeclined('Dr Mokoena'), lines.bookingDeclined('Dr Mokoena', 'Dr_Demo')],
  bookingMoved: () => [lines.bookingMoved('Thabo_Rise', 'Thursday', '7pm')],
  bookingCalledOff: () => [lines.bookingCalledOff('Dr_Demo', 'Thursday', '7pm'), lines.bookingCalledOff('Dr_Demo', 'Thursday', '7pm', 'Dr Mokoena')],
  bookingGone: () => [lines.bookingGone('Thursday', '7pm')],
  bookingCancelled: () => [lines.bookingCancelled('Thabo_Rise', 'Thursday', '7pm')],
  freeSession: () => [lines.freeSession()],
  bookingSoon: () => [lines.bookingSoon()],
  bookingNotMet: () => [lines.bookingNotMet('Dr_Demo', 'Thu 18', '10:00')],
  bookingOffered: () => [lines.bookingOffered('Dr_Demo', 'Thu 18, 10:00', 'Fri 19, 14:00')],
  bookingOfferTaken: () => [lines.bookingOfferTaken('Thabo_Rise', 'Fri 19', '14:00')],
  bookingRequested: () => [lines.bookingRequested('Thabo_Rise', 'Thursday', '7pm')],
  notesAsked: () => [lines.notesAsked()],
  qualityAsked: () => [lines.qualityAsked()],
  qualityAnswered: () => [lines.qualityAnswered()],
  handoverNote: () => [lines.handoverNote()],
  handoverPassed: () => [lines.handoverPassed()],
  notesAnswered: () => [lines.notesAnswered()],
  questionAsked: () => [lines.questionAsked()],
  questionLeft: () => [lines.questionLeft()],
  questionAnswered: () => [lines.questionAnswered()],
  verified: () => [lines.verified()],
  declined: () => [lines.declined()], moreAsked: () => [lines.moreAsked()], inviteWrong: () => [lines.inviteWrong()], passOnAsked: () => [lines.passOnAsked()], passedToYou: () => [lines.passedToYou()], sideAsked: () => [lines.sideAsked()], lookedAgain: () => [lines.lookedAgain()], editsAnswered: () => [lines.editsAnswered()], sideGiven: () => [lines.sideGiven()], sideClosed: () => [lines.sideClosed()], postHeld: () => [lines.postHeld()], postLive: () => [lines.postLive()]
};

describe('roomForLine: a room is named only if naming it reveals nothing', () => {
  it('names an ordinary room', () => {
    expect(roomForLine({ id: 'father', name: 'Fatherhood', sensitive: false })).toBe('Fatherhood');
  });
  it('never names a room marked sensitive, whatever its id', () => {
    expect(roomForLine({ id: 'anything', name: 'Secret Room', sensitive: true })).toBeNull();
  });
  it('the sensitive room in the config is really sensitive, so the case above is the real one', () => {
    expect(gbv.room.sensitive).toBe(true);
    expect(roomForLine({ id: gbv.room.id, name: gbv.room.name, sensitive: true })).toBeNull();
  });
  it('never names a room whose name states special personal information (config/notifications.v0.json)', () => {
    expect(notifCfg.roomsNeverNamed.length).toBeGreaterThan(0);
    for (const id of notifCfg.roomsNeverNamed) {
      const r = allRooms.find((x) => x.id === id);
      expect(r, `${id} is not a room`).toBeTruthy();
      expect(roomForLine(r!)).toBeNull();
    }
  });
});

describe('every notification line', () => {
  it('this file covers every line in `lines`, so a new line cannot arrive unchecked', () => {
    expect(Object.keys(samples).sort()).toEqual(Object.keys(lines).sort());
  });

  for (const key of Object.keys(samples) as (keyof typeof lines)[]) {
    it(`${key}: no crisis, ticket, help, flag or lexicon term`, () => {
      for (const text of samples[key]()) clean(text);
    });
  }

  it('a line about a post in a never-named room reads whole and does not carry the room', () => {
    for (const r of neverNamed) {
      expect(lines.respect(3, roomForLine(r))).toBe('3 majita have your back on your post.');
      expect(lines.reply('Thabo_Rise', roomForLine(r))).toBe('Thabo_Rise answered your post.');
    }
  });

  it('no line anywhere carries a never-named room', () => {
    const all = (Object.keys(samples) as (keyof typeof lines)[]).flatMap((k) => samples[k]());
    for (const r of neverNamed) for (const text of all) expect(text.toLowerCase()).not.toContain(r.name.toLowerCase());
  });

  it('an ordinary room keeps the design sentence', () => {
    expect(lines.respect(2, 'Fatherhood')).toBe('2 majita have your back on your Fatherhood post.');
    expect(lines.reply('Thabo_Rise', 'Fatherhood')).toBe('Thabo_Rise answered your post in Fatherhood.');
  });
});

describe('what may reach a lock screen', () => {
  it('the alert to on-call staff names no man, ticket or reason', () => {
    clean(alerting.alertText);
    clean(alerting.testText); // SG4
    clean(alerting.alertTextMany.replace('{n}', '3'));
    for (const r of allRooms) expect(alerting.alertText.toLowerCase()).not.toContain(r.name.toLowerCase());
  });
  it('the one line the first push or SMS sender may use is fixed and says nothing (S-051)', () => {
    clean(LOCK_SCREEN_LINE);
    expect(LOCK_SCREEN_LINE).toBe(notifCfg.lockScreenLine);
    for (const r of allRooms) expect(LOCK_SCREEN_LINE.toLowerCase()).not.toContain(r.name.toLowerCase());
  });
});

it('F216: a notice about his Fireside request opens his requests, and carries no id in the address', () => {
  expect(hrefFor('fireside_request', 'b0c1d2e3-0000-4000-8000-000000000000')).toBe('/firesides/request');
});
