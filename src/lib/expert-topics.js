import { topics } from '../../config/expert-topics.v0.json';

/** F344 (N49): the topics in the order men see them, and one of them picked. It runs on his phone over the list that is already there: what he picks is sent nowhere and kept nowhere. */
export const TOPICS = topics.map((t) => t.label);
/**
 * Only what the expert ticked himself: a profession is not a topic.
 * @template {{ topics?: string[] }} E
 * @param {E[]} list @param {string} topic '' is anything
 */
export const withTopic = (list, topic) => (topic ? list.filter((e) => e.topics?.includes(topic)) : list);
