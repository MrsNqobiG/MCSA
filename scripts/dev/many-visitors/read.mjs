// The figures of one run, or of several of the same kind together: node read.mjs <folder> [folder…]
import fs from 'node:fs';
const dirs = process.argv.slice(2), text = (d, f) => fs.readFileSync(`${d}/${f}`, 'utf8').trim(), by = {}, notes = [];
const part = (a, p) => (a.length ? (a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] / 1000).toFixed(1) : '-');
for (const d of dirs) {
  const s = JSON.parse(text(d, 'server.json')), men = ['newcomers', 'crowd1', 'crowd2'].map((f) => JSON.parse(text(d, f + '.json')));
  for (const m of men) for (const r of m.rec) { r.app = s.seen[r.from + ':' + r.port]; (by[r.kind] ??= []).push(r); }
  const door = text(d, 'door').split('\n').map((x) => parseInt(x, 16) || 0);
  notes.push(`${d.split('/').pop()}: dropped knocks ${text(d, 'dropped')}, most at the door ${Math.max(...door)}, app's processor ${Math.max(...s.busy)}%, its thread late ${s.late.sort((a, b) => a - b)[Math.floor(s.late.length * 0.99)]} ms, ${Math.round(s.rss / 1e6)} MB, ${text(d, 'ended')}; visitors late ${men.map((m) => m.late).join('/')} ms, busy ${men.map((m) => m.busy).join('/')}%`);
}
for (const [kind, all] of Object.entries(by)) {
  const ok = all.filter((r) => r.what === '200'), what = {}, long = all.map((r) => r.end - r.due), left = all.filter((r) => r.what === 'gave up');
  for (const r of all) what[r.what] = (what[r.what] ?? 0) + 1;
  const vain = left.filter((r) => r.app?.[1] > r.end).length, work = (rs) => rs.reduce((t, r) => t + (r.app?.[2] - r.app?.[1] || 0), 0);
  console.log(`${kind}: answered ${ok.length} of ${all.length} (${((100 * ok.length) / all.length).toFixed(1)}%) ${JSON.stringify(what)}; seconds middle/95/99/slowest ${[0.5, 0.95, 0.99, 1].map((p) => part(long, p)).join(' / ')}`
    + `; first knock lost ${((100 * all.filter((r) => !r.conn || r.conn - r.due > 900).length) / all.length).toFixed(1)}%; left before the app began, and it was done all the same: ${vain}${kind === 'home' ? `, ${((100 * work(left)) / work(all)).toFixed(1)}% of the time spent on Home` : ''}`);
}
for (const n of notes) console.log('  ' + n);
