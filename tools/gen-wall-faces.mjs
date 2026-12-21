#!/usr/bin/env node
/**
 * gen-wall-faces — small WebP copies (102 px: 34 px drawn, 3x screens) of the faces on the first screen's wall, made
 * from the art already in static/avatars. The list is read from the mock-up's own logic, never retyped. Run by hand
 * when the art changes; needs ImageMagick's `convert`. tests/unit/wall-faces.test.ts holds the result to its size.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const logic = fs.readFileSync('src/lib/mockup/logic.js', 'utf8');
const list = logic.match(/const FACES = \[([\s\S]*?)\];/)?.[1];
if (!list) throw new Error('the FACES list was not found in src/lib/mockup/logic.js');
const faces = [...list.matchAll(/A\((\d+)\)|R\('(avatars\/parts\/[\w-]+\.png)'\)/g)].map((m) => (m[1] ? `avatars/a${m[1]}.png` : m[2]));
fs.mkdirSync('static/avatars/wall', { recursive: true });
for (const f of faces) {
  const out = `static/avatars/wall/${f.split('/').pop()?.replace('.png', '.webp')}`;
  execFileSync('convert', [`static/${f}`, '-resize', '102x102>', '-strip', '-quality', '78', out]);
}
console.log(`gen-wall-faces: ${faces.length} faces`);
