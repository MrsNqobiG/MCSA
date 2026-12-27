import base from './playwright.config';
const url = 'http://localhost:4173';
export default { ...base, use: { ...base.use, baseURL: url }, webServer: { command: 'node build/index.js', url, reuseExistingServer: false, timeout: 60_000, env: { HOST: '127.0.0.1', PORT: '4173', ORIGIN: url, ALERT_SENDER: 'fake', RATE_LIMIT_MULTIPLIER: '10' } } };
