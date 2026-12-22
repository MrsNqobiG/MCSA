#!/usr/bin/env node
/**
 * provenance — L86: a SLSA v1 provenance statement (in-toto Statement v1, predicate https://slsa.dev/provenance/v1)
 * for what CI built: the server bundle (build/, hashed file by file into one digest), the SBOM, and the lockfile
 * it was built from, with the commit, workflow and run that built them.
 *
 * UNSIGNED, and said so: this is SLSA Build Level 1 ("provenance exists"). Level 2 needs a signed attestation —
 * GitHub artifact attestations, which on a PRIVATE repository require GitHub Enterprise Cloud, or Sigstore keyless
 * signing, which writes the repository name and commit to a PUBLIC transparency log (an operator decision for a
 * private repo). Neither is done here.
 *
 * Usage (CI): node tools/provenance.mjs <out.json> <sbom.cdx.json>
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const [out, sbom] = process.argv.slice(2);
if (!out) { console.error('usage: node tools/provenance.mjs <out.json> [sbom.cdx.json]'); process.exit(2); }

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
/** one digest for a directory: sha256 over "sha256  relative/path\n" lines, sorted — reproducible, like sha256sum */
function dirDigest(dir) {
  const lines = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else lines.push(`${sha256(fs.readFileSync(p))}  ${path.relative(dir, p).replace(/\\/g, '/')}`);
    }
  };
  walk(dir);
  lines.sort();
  return { digest: sha256(lines.join('\n') + '\n'), files: lines.length };
}

const subject = [];
const buildDir = path.join(ROOT, 'build');
if (fs.existsSync(buildDir)) {
  const b = dirDigest(buildDir);
  subject.push({ name: `build/ (${b.files} files; digest over sorted per-file sha256 lines)`, digest: { sha256: b.digest } });
}
if (sbom && fs.existsSync(sbom)) subject.push({ name: 'sbom.cdx.json', digest: { sha256: sha256(fs.readFileSync(sbom)) } });
if (!subject.length) { console.error('provenance: nothing to describe (no build/ and no SBOM)'); process.exit(1); }

const env = process.env;
const statement = {
  _type: 'https://in-toto.io/Statement/v1',
  subject,
  predicateType: 'https://slsa.dev/provenance/v1',
  predicate: {
    buildDefinition: {
      buildType: 'https://github.com/MCSA/build/ci-yml@v1',
      externalParameters: { workflow: { ref: env.GITHUB_WORKFLOW_REF ?? null, repository: env.GITHUB_REPOSITORY ?? null }, commit: env.GITHUB_SHA ?? null },
      internalParameters: { nodeVersion: process.version, runnerOs: env.RUNNER_OS ?? null },
      resolvedDependencies: [
        { uri: `git+https://github.com/${env.GITHUB_REPOSITORY ?? 'unknown'}@${env.GITHUB_SHA ?? 'unknown'}`, digest: { gitCommit: env.GITHUB_SHA ?? null } },
        { uri: 'package-lock.json', digest: { sha256: sha256(fs.readFileSync(path.join(ROOT, 'package-lock.json'))) } }
      ]
    },
    runDetails: {
      builder: { id: env.GITHUB_SERVER_URL && env.GITHUB_REPOSITORY ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/.github/workflows/ci.yml` : 'local' },
      metadata: { invocationId: env.GITHUB_RUN_ID ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}/attempts/${env.GITHUB_RUN_ATTEMPT}` : null, startedOn: new Date().toISOString() }
    }
  },
  _note: 'UNSIGNED (SLSA Build L1). See tools/provenance.mjs for why it is not signed.'
};
fs.writeFileSync(out, JSON.stringify(statement, null, 2) + '\n');
console.log(`provenance: ${subject.length} subject(s), unsigned SLSA v1 statement → ${out}`);
