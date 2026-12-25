import cfg from '../../../../config/firesides.v0.json';

/** The same list the rooms use (src/lib/server/fireside-community.ts), so the two can never disagree. */
export const load = () => ({ rules: cfg.houseRules });
