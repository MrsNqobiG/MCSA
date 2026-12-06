import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import cfg from '../../config/triage.v0.json';

/**
 * L402 (gate CS/correctness: the page hard-coded two buttons and named any other outcome "referred on" in its
 * confirmation). The close buttons and the confirm label now come from config: every outcome needs words, and the page
 * holds no outcome name of its own. ⟦CLINICIAN-UNSIGNED⟧ words; this only proves they are wired, not that they are right.
 */
describe('close outcomes come from config, with their words (L402)', () => {
  it('every outcome in closeOutcomes has a label, and nothing else does', () => {
    const labels = (cfg as unknown as { closeOutcomeLabels: Record<string, string> }).closeOutcomeLabels;
    expect(Object.keys(labels).sort()).toEqual([...cfg.closeOutcomes].sort());
    for (const v of Object.values(labels)) expect(v.trim().length).toBeGreaterThan(0);
  });
  it('the expert page names no outcome itself: it renders the config list and labels the confirmation from it', () => {
    const page = fs.readFileSync('src/routes/expert/+page.svelte', 'utf8');
    expect(page).toMatch(/\{#each data\.closeChoices as o \(o\.value\)\}/);
    expect(page).toMatch(/data\.closeChoices\.find\(\(o\) => o\.value === form\?\.confirmClose\?\.outcome\)\?\.label/);
    for (const o of cfg.closeOutcomes) expect(page, `no hard-coded "${o}"`).not.toContain(`value="${o}"`);
  });
});
