/**
 * G17 (kit 3): the process environment, server-only (this file is under $lib/server, so kit refuses any
 * client import). Kit 3's `$env/dynamic/private` exposes only variables declared with defineEnvVars, so
 * it is no longer a view of the environment; kit 2's was process.env minus PUBLIC_ names, and the startup
 * schema in env.ts reads none of those, so reading process.env here keeps the behaviour exactly.
 * Tests replace this module with vi.doMock('$lib/server/process-env', ...).
 */
export const env: Record<string, string | undefined> = process.env;
