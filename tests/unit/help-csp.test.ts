import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import fs from 'node:fs';

/**
 * L359 (post-demo prompt, workstream 6 item 5; continuation row "/help sends no Content-Security-Policy"): the help card
 * gets a Content-Security-Policy as strict as the rest of the app, or stricter. It holds no script, so script-src is
 * 'none'; its one <style> block is allowed by its own hash (no 'unsafe-inline'); nothing may frame it, post from it or
 * load from elsewhere. The card itself does not change (no number, no byte): still under 50 KB, still no JavaScript.
 */
describe('/help Content-Security-Policy', () => {
  it('the response carries a strict CSP that allows exactly the card\'s own style block, and nothing else', async () => {
    const { GET } = await import('../../src/routes/help/+server');
    const res = await (GET as any)({});
    expect([res.headers.get('content-type'), res.headers.get('cache-control')]).toEqual(['text/html; charset=utf-8', 'public, max-age=86400, stale-while-revalidate=2592000']);
    const csp = res.headers.get('content-security-policy') ?? '';
    expect(csp.split('; '), 'every rule apart').toHaveLength(9);
    // the phone asks "has it changed?" with this: the card or its policy changing changes it
    expect(res.headers.get('etag')).toBe(`"${createHash('sha256').update(csp).update(fs.readFileSync('src/lib/generated/crisis-card.html', 'utf8')).digest('base64url').slice(0, 32)}"`);
    const html = await res.text();
    const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
    expect(styles.length).toBeGreaterThan(0);
    const hashes = styles.map((s) => `'sha256-${createHash('sha256').update(s.replace(/\r\n?/g, '\n'), 'utf8').digest('base64')}'`);
    const styleSrc = /style-src ([^;]+)/.exec(csp)?.[1].trim().split(/\s+/) ?? [];
    expect(styleSrc.sort(), "style-src is exactly the card's own style blocks").toEqual([...hashes].sort());
    // GC9 (CI, Firefox): Firefox asks for /favicon.ico by itself; 'none' turned that into a reported violation on the
    // help card. Same-origin only, never wider; the card itself holds no image.
    expect(csp).toContain("img-src 'self'");
    expect(html).not.toMatch(/<img|url\(/i);
    expect(csp).toContain("connect-src 'self'"); // never wider than our own origin
    for (const d of ["default-src 'none'", "script-src 'none'", "frame-ancestors 'none'", "form-action 'none'", "base-uri 'none'", "object-src 'none'"]) expect(csp).toContain(d);
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
    // the card is unchanged: no script, no inline style attribute or handler the policy would now block, still small
    expect(html).not.toMatch(/<script|\sstyle="|\son[a-z]+="/i);
    expect(Buffer.byteLength(html, 'utf8')).toBeLessThan(50 * 1024);
    expect(html).toBe(fs.readFileSync('src/lib/generated/crisis-card.html', 'utf8'));
  });
});
