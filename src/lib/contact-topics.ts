/** F38 (ST-27): the four topics, in the design's words */
export const TOPICS = { broken: "Something's broken", person: 'A person', idea: 'An idea', other: 'Something else' } as const;
export type Topic = keyof typeof TOPICS;
export const MAX_WORDS = 1000;
