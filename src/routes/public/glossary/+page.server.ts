import info from '../../../../config/public-info.v0.json';
import type { Answer } from '$lib/components/AnswerList.svelte';

/** Only what he reads is sent: the proof lines and notes stay on the server. */
export const load = () => ({ items: (info.glossary as (Answer & { proof: string })[]).map(({ proof: _proof, ...shown }) => shown) });
