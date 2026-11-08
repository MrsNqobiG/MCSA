# Synthetic CI credentials (public in .github/workflows/ci.yml; local PostgreSQL 16 only).
cd "$(git rev-parse --show-toplevel)" || exit 1
export AGE_POLICY=18_PLUS CLINICAL_RULES_MODE=demo AI_MODE=synthetic AI_PROVIDER=fake
export SESSION_SECRET=ci-session-secret-32-chars-minimum-x
export CLINICAL_FIELD_KEY=6a09e667f3bcc908b2fb1366ea957d3e3adec17512775099da2f590b0667322a
for p in OWNER:mcsa_owner:owner OPERATIONAL:mcsa_op:op CLINICAL:mcsa_cl:cl ANALYTICS:mcsa_an:an AUDIT:mcsa_au:au CHANNEL:mcsa_ch:ch MONITOR:mcsa_mon:mon; do
  k=${p%%:*}; r=${p#*:}; u=${r%%:*}; s=${r#*:}; export "PG_URL_$k=postgres://$u:ci-$s-pass@localhost:5432/${DB:-mcsa}"; done
export SEED_MOD_PASSPHRASE=local-mod-synthetic SEED_MFA_SECRET=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP
export NODE_OPTIONS=--max-old-space-size=3072
reset_db() {
  export DBN=${DB:-mcsa}
  node -e "const pg=require('pg');(async()=>{const c=new pg.Client({connectionString:'postgres://mcsa_owner:ci-owner-pass@localhost:5432/postgres'});await c.connect();await c.query('DROP DATABASE IF EXISTS '+process.env.DBN+' WITH (FORCE)');await c.query('CREATE DATABASE '+process.env.DBN+' OWNER mcsa_owner');await c.end()})().catch(e=>{console.error('reset_db: '+e.message);process.exit(1)})" || return 1
  npm run migrate --silent >/dev/null || return 1
  npm run provision:db --silent >/dev/null || return 1
  (node tools/seed-demo.mjs && node tools/seed-gbv-demo.mjs) >/dev/null || return 1
  rm -f data/audit-queue.jsonl
}
export RATE_LIMIT_MULTIPLIER=10
export ALERT_SENDER=fake
