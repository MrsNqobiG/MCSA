export type Result<T> =
  | { ok: true; data: T; queued?: boolean }
  | { ok: false; error: { code: string; message: string } };

export type Mood = 'heavy' | 'low' | 'okay' | 'good' | 'strong';

export interface Member {
  handle: string;
  initials: string;
  note: string;
  tone: 'ember' | 'sand' | 'copper' | 'olive';
}

export interface CheckIn {
  dateLabel: string;
  prompt: string;
  mood?: Mood;
  savedLocally: boolean;
}

export interface FeedPost {
  id: string;
  author: Member;
  timeLabel: string;
  body: string;
  replies: number;
  topic: string;
}

export interface GrowthItem {
  id: string;
  title: string;
  description: string;
  prompt: string;
  progress: number;
  tone: 'ember' | 'copper' | 'olive' | 'sand';
}

export interface MessageThread {
  id: string;
  participant: Member;
  preview: string;
  timeLabel: string;
  unread: boolean;
  messageCount: number;
}

export interface CrisisLine {
  name: string;
  what: string;
  number: string;
  href: string;
  age: number;
  pending?: boolean;
  status: 'not yet checked';
}

export interface HomeData {
  member: { handle: string; greeting: string };
  checkIn: CheckIn;
  nextMove: { label: string; detail: string };
  membersNearby: Member[];
}

export interface BrotherhoodData {
  circles: { name: string; detail: string; members: number }[];
  posts: FeedPost[];
}

export interface GrowthData {
  items: GrowthItem[];
  completedCount: number;
}

export interface MessagesData {
  threads: MessageThread[];
}

export interface ProfileData {
  handle: string;
  memberSince: string;
  privacyNote: string;
  preferences: { label: string; value: string; detail: string }[];
}

export interface HelpData {
  crisisCopy: string;
  lines: CrisisLine[];
  safetySteps: string[];
}

export interface StaffData {
  activeReferrals: number;
  followUps: number;
  notes: { label: string; value: string; detail: string }[];
}
