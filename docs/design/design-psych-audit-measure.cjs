// Design/psychology audit measurements. Read-only against the running preview server (https://localhost:4173).
const { chromium } = require('/home/user/wt-look/node_modules/playwright');
const fs = require('fs');
const OUT = __dirname;
const BASE = 'https://localhost:4173';
const MOCK = ['landing', 'role', 'popia', 'consent', 'avatar', 'home', 'composer', 'crisis', 'help', 'room', 'rooms',
  'rally', 'map', 'profile', 'member', 'search', 'saved', 'roomSettings', 'dms', 'dm', 'experts',
  'expertProfile', 'book', 'bigbro', 'notifs', 'learn', 'lesson', 'settings', 'privacy', 'pro1', 'pro2',
  'pro3', 'expert', 'session', 'health', 'mod', 'escalation'];
const TARGETS = [
  ...MOCK.map(s => ({ name: s, url: `/?screen=${s}` })),
  { name: 'checkin overlay', url: '/?screen=home&overlay=checkin' },
  { name: 'sticker overlay', url: '/?screen=room&overlay=sticker' },
  { name: 'dm locked', url: '/?screen=dm&dm=locked' },
  ...['/help', '/signin', '/recover', '/access', '/tools', '/tools/box', '/journal', '/goals', '/firesides', '/directory'].map(u => ({ name: u, url: u }))
];

function pageProbe() {
  const root = document.querySelector('[data-screen-label]') || document.body;
  const label = root.getAttribute && root.getAttribute('data-screen-label');
  const vis = el => {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || e.getAttribute('aria-hidden') === 'true' || e.hidden) return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  // the whole document is what he sees (tab bar, banners, help button are outside the screen root)
  const scope = document.body;
  const fonts = new Map(), lhs = new Map(), fams = new Set();
  const tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement; if (!el || !vis(el)) continue;
    if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
    const cs = getComputedStyle(el);
    const fs_ = parseFloat(cs.fontSize).toFixed(1);
    fonts.set(fs_, (fonts.get(fs_) || 0) + 1);
    const lh = cs.lineHeight === 'normal' ? 'normal' : (parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2);
    lhs.set(lh, (lhs.get(lh) || 0) + 1);
    fams.add(cs.fontFamily.split(',')[0].replace(/"/g, '').trim());
  }
  const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b] = m.slice(0, 3).map(v => { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return { L: 0.2126 * r + 0.7152 * g + 0.0722 * b, a: m[3] === undefined ? 1 : +m[3] }; };
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const pageBg = lum(getComputedStyle(root).backgroundColor);
  const bodyL = pageBg && pageBg.a > 0.5 ? pageBg.L : (lum(getComputedStyle(document.body).backgroundColor) || { L: 1 }).L;
  const sel = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=switch],[role=checkbox],[role=radio],[role=tab],[tabindex]:not([tabindex="-1"])';
  const controls = [...scope.querySelectorAll(sel)].filter(e => !e.disabled && vis(e));
  // a nested control (input inside label-wrapped button) counted once: drop controls whose ancestor is also a control
  const uniq = controls.filter(e => !controls.some(o => o !== e && o.contains(e)));
  const name = e => (e.getAttribute('aria-label') || e.innerText || e.value || e.getAttribute('title') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
  const small = [], primaries = [];
  const vh = innerHeight;
  for (const e of uniq) {
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    if (r.width < 48 || r.height < 48) {
      const inline = cs.display === 'inline' && e.closest('p,li');
      small.push(`${name(e)} [${e.tagName.toLowerCase()} ${Math.round(r.width)}x${Math.round(r.height)}${inline ? ' inline-in-text' : ''}]`);
    }
    const bg = lum(cs.backgroundColor);
    if (bg && bg.a > 0.6 && r.width >= 64 && r.height >= 36 && ratio(bg.L, bodyL) >= 3 && !/ibtn|tab/.test(e.className + '')) {
      primaries.push({ name: name(e), cls: (e.className + '').slice(0, 50), yPct: Math.round(((r.top + r.height / 2) / vh) * 100), w: Math.round(r.width), h: Math.round(r.height) });
    }
  }
  const text = (root.innerText || '').replace(/ /g, ' ');
  return {
    label, fonts: Object.fromEntries([...fonts].sort((a, b) => a[0] - b[0])), lineHeights: Object.fromEntries(lhs), families: [...fams],
    controls: uniq.length, primaries, small, text,
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    wideEls: [...document.querySelectorAll('body *')].filter(e => vis(e) && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('[style*="overflow"], .lk-scroll-x, [class*=chips], [class*=scroller]')).slice(0, 5).map(e => e.tagName.toLowerCase() + '.' + (e.className + '').split(' ')[0] + ' r=' + Math.round(e.getBoundingClientRect().right))
  };
}

function syll(w) { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; }
function readability(text) {
  const lines = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const sentences = [];
  for (const l of lines) for (const s of l.split(/(?<=[.!?])\s+/)) { const ws = s.match(/[A-Za-z'’]+/g); if (ws && ws.length) sentences.push({ s, words: ws }); }
  // FK over "real" sentences (>= 4 words) so lone labels/buttons don't fake a low grade
  const real = sentences.filter(x => x.words.length >= 4);
  const W = real.reduce((a, x) => a + x.words.length, 0), S = real.length, Y = real.reduce((a, x) => a + x.words.reduce((b, w) => b + syll(w), 0), 0);
  const fk = S ? 0.39 * (W / S) + 11.8 * (Y / W) - 15.59 : null;
  const longest = sentences.sort((a, b) => b.words.length - a.words.length)[0];
  return { fk: fk === null ? null : +fk.toFixed(1), sentences: S, words: W, longest: longest ? { words: longest.words.length, s: longest.s.slice(0, 220) } : null };
}
const DARK = /streak|don['’]t miss|last chance|you haven['’]t|only \d+ left|hurry|you missed|missed (a|your|yesterday)|come back|we miss you|don['’]t lose|you should|you must|failed to check|falling behind|weak|man up|be a man|real men|ashamed|shame|guilt|disappoint|lose your|before it['’]s too late|act now|limited time|\d+ (people|men) are (waiting|online)/gi;

(async () => {
  const b = await chromium.launch({ args: ['--ignore-certificate-errors'] });
  const results = [];
  for (const width of [375, 320]) {
    const ctx = await b.newContext({ viewport: { width, height: 812 }, ignoreHTTPSErrors: true, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    for (const t of TARGETS) {
      let r;
      try {
        const resp = await page.goto(BASE + t.url, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(300);
        r = await page.evaluate(pageProbe);
        r.status = resp && resp.status();
        if (width === 375) await page.screenshot({ path: `${OUT}/shots/${t.name.replace(/[^a-z0-9]+/gi, '_')}.png` });
      } catch (e) { r = { error: String(e).slice(0, 200) }; }
      if (r.text !== undefined) {
        r.read = readability(r.text);
        r.dark = [...new Set((r.text.match(DARK) || []).map(s => s.toLowerCase()))];
        // context lines for dark hits
        r.darkCtx = r.text.split(/\n/).filter(l => { DARK.lastIndex = 0; return DARK.test(l); }).map(l => l.trim().slice(0, 160));
        r.textLen = r.text.length;
        delete r.text;
      }
      results.push({ width, ...t, ...r });
      process.stdout.write(`${width} ${t.name} ok\n`);
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(results, null, 1));
})();
