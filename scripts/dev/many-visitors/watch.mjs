// Loaded into the server under test (run.sh): when each connection reached the app, when its request began and ended, how late
// the thread was and how busy the processor. Written to WATCH_OUT on SIGUSR2.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url), http = require('node:http'), net = require('node:net');
const now = () => performance.timeOrigin + performance.now(), who = (s) => s.remoteAddress?.replace('::ffff:', '') + ':' + s.remotePort;
const seen = {}, late = [], busy = [];
let last = now(), cpu = process.cpuUsage(), at = now();
setInterval(() => { const t = now(); late.push(Math.round(t - last - 20)); last = t; }, 20).unref();
setInterval(() => { const used = process.cpuUsage(cpu), t = now(); busy.push(Math.round((used.user + used.system) / 10 / (t - at))); cpu = process.cpuUsage(); at = t; }, 1000).unref();
const emit = http.Server.prototype.emit;
http.Server.prototype.emit = function (event, a, b) {
  if (event === 'connection') seen[a.key = who(a)] = [now()];
  else if (event === 'request') { const k = seen[a.socket.key]; if (k?.length === 1) { k[1] = now(); b.on('close', () => { k[2] = now(); }); } }
  return emit.call(this, event, a, b);
};
if (process.env.BACKLOG) {
  const listen = net.Server.prototype.listen;
  net.Server.prototype.listen = function (o, ...rest) { return listen.call(this, typeof o === 'object' ? { ...o, backlog: Number(process.env.BACKLOG) } : o, ...rest); };
}
process.on('SIGUSR2', () => fs.writeFileSync(process.env.WATCH_OUT, JSON.stringify({ seen, late, busy, rss: process.memoryUsage().rss })));
