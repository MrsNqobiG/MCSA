/** How long ago, in whole minutes, hours or days: rounded down, so a wait is never made to look longer than it is. @param {number} then @param {number} now */
export function ago(then, now) {
  const min = Math.max(0, Math.floor((now - then) / 60_000));
  const say = (/** @type {number} */ n, /** @type {string} */ unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`;
  return min < 1 ? 'less than a minute ago' : min < 60 ? say(min, 'minute') : min < 2880 ? say(Math.floor(min / 60), 'hour') : say(Math.floor(min / 1440), 'day');
}
