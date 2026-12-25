import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** L759: the image scan is required, and each finding we accept has a reason, an end date, and stays true of the image. */
const entries = (y: string) => y.split(/^  - (?=id:)/m).slice(1);
const list = entries(fs.readFileSync('.trivyignore.yaml', 'utf8'));
const runtime = fs.readFileSync('Dockerfile', 'utf8').split(/^FROM /m).pop()!.replace(/^#.*$/gm, '');

describe('accepted scan findings', () => {
  it('each has a reason and an end date', () => {
    for (const e of list) { expect(e).toMatch(/^    statement: \S/m); expect(e).toMatch(/^    expired_at: \d{4}-\d{2}-\d{2}$/m); }
    expect(entries('vulnerabilities:\n  - id: A\n  - id: B\n')).toHaveLength(2);
  });
  it('CVE-2026-146838 (glibc, yi_US locale only): the image it was checked against, with no locale set or added', () => {
    if (!list.some((e) => e.startsWith('id: CVE-2026-146838'))) return; // no longer accepted: nothing to hold
    expect(runtime).not.toMatch(/\b(LANG|LANGUAGE|LC_\w+|LOCPATH)\b|locale/i);
    expect(runtime, 'a new base image: read its layers for locale files, then update this digest').toContain('@sha256:985b7a195968208e02e7af9713e0941b395b71a0cc861f218991076a73a28533');
  });
});
