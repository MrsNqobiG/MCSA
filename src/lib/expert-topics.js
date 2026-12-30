import { topics } from '../../config/expert-topics.v0.json';

/** F344 (N49): the topics in the order men see them, and one of them picked. It runs on his phone over the list that is already there: what he picks is sent nowhere and kept nowhere. */
export const TOPICS = topics.map((t) => t.label);
/**
 * Only what the expert ticked himself: a profession is not a topic.
 * `man`: only those who ticked it themselves (F346); who left it open is never guessed.
 * @template {{ topics?: string[], man?: boolean }} E
 * @param {E[]} list @param {string} topic '' is anything @param {boolean} [man]
 */
export const withTopic = (list, topic, man = false) => (topic || man ? list.filter((e) => (!topic || e.topics?.includes(topic)) && (!man || e.man === true)) : list);
