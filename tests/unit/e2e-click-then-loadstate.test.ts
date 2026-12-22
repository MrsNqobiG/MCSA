import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L728: a click that starts a page load, followed by `waitForLoadState(...)`, does not wait for the new page. The state
 * is already reached on the page being left, so the wait returns at once and the next step runs in a document the
 * browser is tearing down (WebKit: "Load failed", expert-view-claimed on mobile-safari, 19581e2). The helper that
 * waits for the new page's own load is `submitForm` in tests/e2e/targets.ts.
 */
export function clickThenLoadState(src: string): number[] {
  const lines = src.split('\n');
  const hits: number[] = [];
  for (let i = 0; i < lines.length - 1; i++) {
    if (/\.click\(\s*\)\s*;\s*(\/\/.*)?$/.test(lines[i]) && /^\s*await\s+[\w!.]+\.waitForLoadState\(/.test(lines[i + 1])) hits.push(i + 1);
  }
  return hits;
}

describe('e2e: no click followed by waitForLoadState (L728)', () => {
  it('the check finds the pattern, and not the helper', () => {
    expect(clickThenLoadState("  await b.click();\n  await ex.waitForLoadState('domcontentloaded');\n")).toEqual([1]);
    expect(clickThenLoadState("  await b.click(); // go\n  await ex!.waitForLoadState();\n")).toEqual([1]);
    expect(clickThenLoadState("  await submitForm(ex, b);\n  await ex.waitForLoadState('domcontentloaded');\n")).toEqual([]);
    expect(clickThenLoadState("  await b.click();\n  await expect(x).toBeVisible();\n")).toEqual([]);
  });

  it('no e2e spec waits for the old page after a click', () => {
    const dir = path.join('tests', 'e2e');
    const bad: string[] = [];
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.ts'))) {
      for (const line of clickThenLoadState(fs.readFileSync(path.join(dir, f), 'utf8'))) bad.push(`${f}:${line}`);
    }
    expect(bad, 'use submitForm (tests/e2e/targets.ts), which waits for the new page').toEqual([]);
  });
});
