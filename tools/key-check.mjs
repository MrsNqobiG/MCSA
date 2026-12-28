// L942: asks keyProblems() (src/lib/server/field-reseal.ts) for the release step, in a process of its own: the settings are read once per process, and the release
// step gives this one the database owner's address, because the store logins may not have this release's passwords yet. Prints counts only.
const k = await (await import('../build/tools/field-reseal.mjs')).keyProblems();
console.log(JSON.stringify({ missing: k.missing.length, wrong: k.wrong.length, oldFormat: k.oldFormat, unchecked: k.unchecked, badEntries: k.badEntries, noKey: k.noKey }));
process.exit(0); // the check leaves database connections open
