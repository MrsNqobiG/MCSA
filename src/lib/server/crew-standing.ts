import { onBreak } from './grootman-break';
import { paused } from './grootman-pause';

/** F201. SQL: this account may stand by as a crew's backup now. @param id an SQL expression, never a value */
export const STANDS = (id: string) => `(EXISTS (SELECT 1 FROM operational.mentorship g WHERE g.grootman_id = ${id} AND g.status = 'active') AND NOT ${onBreak(id)} AND NOT ${paused(id)})`;
