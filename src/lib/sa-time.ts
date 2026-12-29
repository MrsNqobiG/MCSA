/** one way to write a moment in South African time */
export const FMT_DATE_TIME = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', dateStyle: 'medium', timeStyle: 'short' });
/** a day, for a moment in time */
export const FMT_DAY = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'long', year: 'numeric' });
/** a day written YYYY-MM-DD, as words */
export const dayOf = (iso: string) => FMT_DAY.format(new Date(`${iso}T12:00:00+02:00`));
/** today in South Africa and `n` days on, as YYYY-MM-DD */
export const dayFromNow = (n: number) => new Date(Date.now() + 2 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
/** "Sunday 27 December, 16:00": for a day he has to be somewhere */
export const WEEKDAY_WHEN = new Intl.DateTimeFormat('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Johannesburg' });
/** "Sunday 27 December" */
export const WEEKDAY = new Intl.DateTimeFormat('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Johannesburg' });
/** a day and a time, for a moment in time */
export const WHEN = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
