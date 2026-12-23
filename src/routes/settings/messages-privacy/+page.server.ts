import dm from '../../../../config/dm.v0.json';

/** The one number the page names; the rest of the DM config stays on the server. */
export const load = () => ({ minPosts: dm.unlock.minPosts });
