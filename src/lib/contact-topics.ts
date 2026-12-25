/** F38 (ST-27): the four topics, in the design's words. `grootman` (F161, GM-30) is offered only when he comes from the grootman pages */
export const TOPICS = { broken: "Something's broken", person: 'A person', idea: 'An idea', other: 'Something else', grootman: 'Walking with a man' } as const;
export type Topic = keyof typeof TOPICS;
export const MAX_WORDS = 1000;
