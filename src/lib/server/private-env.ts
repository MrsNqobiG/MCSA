import * as declared from '$app/env/private';

/**
 * L722 (SvelteKit 3): the one place the app reads its private environment. Kit 3 serves it from `$app/env/private`,
 * holding only the variables declared in `src/env.ts`. Server code imports `env` from here, never from Kit directly,
 * so tests can swap the environment by mocking this one module (`vi.doMock('$lib/server/private-env.js', ...)`), as they
 * mocked `$env/dynamic/private` under Kit 2. Validation is not here: it is in `src/lib/server/env.ts`.
 */
export const env: Readonly<Record<string, string | undefined>> = declared as Readonly<Record<string, string | undefined>>;
