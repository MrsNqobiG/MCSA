/**
 * L746: the text of a record with each well-formed random id (UUID) blanked, so a check that something was NOT
 * written reads only what we wrote. A random id is hex, so it can hold "4321", "1234" or "deaf" by chance.
 * Only a value or key that is a whole UUID is blanked; everything else, an id with anything added included, stays.
 */
export const withoutIds = (record: unknown): string =>
  JSON.stringify(record).replace(/"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"/g, '"<id>"');
