import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { BUSY_HTML } from '../../src/lib/server/busy-page';
/** N81 (F261): what a man sees when his request was put aside. */
describe('the busy page', () => {
  it('leads to help first, then says what happened, then lets him try again; it runs nothing and loads nothing', () => {
    const at = ['href="/help"', '<h1>', 'href="">'].map((s) => BUSY_HTML.indexOf(s)); expect(at.every((n) => n > 0)).toBe(true); expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(BUSY_HTML).not.toMatch(/<script|<style|style=|<img|<link|\son[a-z]+=/i);
  });
  it('is the page the server sends', () => { expect(readFileSync('src/hooks.server.ts', 'utf8')).toContain('new Response(BUSY_HTML, { status: 503'); });
});
