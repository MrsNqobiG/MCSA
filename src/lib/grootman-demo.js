// G59: shared words for the grootman demo pages. Nothing here is a clinical value, and no page that uses it sends or keeps
// anything. Themes and rules are the operator's (612 list GM-02, GM-27); the task examples are goals.v0.json's own.
import goals from '../../config/goals.v0.json';
import i18n from '../../config/i18n.v0.json';

export const THEMES = ['Money and hustle', 'Fatherhood and relationships', 'Body and fitness', 'Skills and purpose'];
export const LANGUAGES = i18n.locales.map((l) => (l.id === 'EN' ? 'English' : l.id));
/** health and drinking examples stay out: a grootman's tasks are never about a man's health (Δ014) */
export const TASKS = goals.themes.filter((t) => t.id === 'money' || t.id === 'skills').flatMap((t) => t.starters).slice(0, 6);
export const RULES = [
  "You're an older brother, not a counsellor or a professional.",
  'You never handle a crisis alone. Point him to Help and tell the coordinator.',
  "You see only what he chooses to share. Never his journal or his check-ins.",
  'You start with three men at most.',
  'He can ask for another grootman at any time, without giving a reason.',
  "You can co-sign his goal. You can't change it or block it.",
  "Tasks are never about his health, and nothing starts until he accepts.",
  'If someone reports you, your role is paused while a person looks into it.',
  "A supervisor may read your conversation only after a report or a safety concern. The read is recorded and he's told."
];
export const MODULES = ['Boundaries', 'Spotting distress and handing it on', 'Talking safely about suicide', 'Violence at home: help first', 'Keeping his information private', 'The house rules', 'Co-signing goals', 'Guiding a crew huddle'];
