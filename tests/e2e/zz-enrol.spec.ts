import { test, expect } from '@playwright/test';
import { signInAsSyntheticAdmin } from './targets';
test.describe.configure({ mode: 'parallel' });
for (let i = 0; i < 120; i++) test(`enrol ${i}`, async ({ page }) => { expect(await signInAsSyntheticAdmin(page)).toBeTruthy(); });
