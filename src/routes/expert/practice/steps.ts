/** PR-19 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧: made-up requests and what a professional does with them. What he types is not sent or kept. */
export type Step = { id: string; title: string; shown: string[]; does: string | null; next: string | null; tries?: string };
export const STEPS: Step[] = [
  { id: 'start', title: 'Two requests are waiting', shown: ['Tier 1, waiting 1 minute. Asked for help himself.', 'Tier 2, waiting 9 minutes. After a check-in.'], does: 'Tier 1 comes first. Claiming tells the others that you have him.', next: 'claimed', tries: 'Claim the Tier 1 request' },
  { id: 'claimed', title: 'He is yours, for a limited time', shown: ['The page shows until when. Before that, press "First contact made" or "Still with him".'], does: 'To read what he wrote, you say why. The reason is logged.', next: 'reason', tries: 'Open his messages' },
  { id: 'reason', title: 'Say why you need to read', shown: ['Every read is logged with the reason and your account. Too many reads in a short time are stopped and looked at.'], does: 'Write a short reason. Never put his words in it.', next: 'messages', tries: 'Read the messages' },
  { id: 'messages', title: 'Messages with a made-up man', shown: ['He wrote: "This is a practice message."'], does: 'Write to him. He sees "On-call professional", never your name.', next: 'contact', tries: 'Send a practice reply' },
  { id: 'contact', title: 'Now imagine your signal drops', shown: ['You did not press "First contact made", and the time ran out.'], does: 'On a real shift, the request goes back to the others so that he is not left waiting.', next: 'returned', tries: 'See what happens' },
  { id: 'returned', title: 'The request went back to the queue', shown: ['Your claim ran out. Another professional can take it now.'], does: 'If nobody has taken it, you can claim it again.', next: 'done', tries: 'Claim it again and make contact' },
  { id: 'done', title: 'Practice finished', shown: ['You claimed, gave a reason, read, wrote, and saw a claim run out.'], does: null, next: null }
];
