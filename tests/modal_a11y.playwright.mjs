/**
 * Accessible-dialog interaction test.
 *
 * Not part of `npm run verify` (that gate is server-less and deterministic).
 * Run manually against a running build:
 *
 *   npm run build && npx next start -p 3211 &
 *   BASE_URL=http://localhost:3211 node tests/modal_a11y.playwright.mjs
 *
 * Requires Playwright + a Chromium install. Exits non-zero on any failed check.
 */
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const results = [];
const check = (name, pass) => { results.push([name, pass]); console.log((pass ? 'PASS' : 'FAIL') + ' · ' + name); };

const inDialog = (page, label) =>
  page.evaluate((l) => {
    const d = document.querySelector(`[role="dialog"][aria-label="${l}"]`);
    return !!d && d.contains(document.activeElement);
  }, label);
const present = (page, label) =>
  page.evaluate((l) => !!document.querySelector(`[role="dialog"][aria-label="${l}"]`), label);

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();

// Onboarding modal — opened via ?help=1
await page.goto(BASE + '/?help=1', { waitUntil: 'load' });
await page.waitForTimeout(1500);
check('onboarding present', await present(page, 'Welcome to ROADMAP'));
check('initial focus inside', await inDialog(page, 'Welcome to ROADMAP'));
let trapped = true;
for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); if (!(await inDialog(page, 'Welcome to ROADMAP'))) trapped = false; }
check('focus trapped (Tab x10)', trapped);
await page.keyboard.press('Shift+Tab');
check('focus inside after Shift+Tab', await inDialog(page, 'Welcome to ROADMAP'));
check('background scroll locked', await page.evaluate(() => getComputedStyle(document.body).overflow === 'hidden'));
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
check('Escape closes onboarding', !(await present(page, 'Welcome to ROADMAP')));
check('scroll unlocked after close', await page.evaluate(() => getComputedStyle(document.body).overflow !== 'hidden'));

// Command palette — opened via Ctrl+K
await page.mouse.click(640, 400);
await page.keyboard.press('Control+k');
await page.waitForTimeout(500);
check('palette opens (Ctrl+K)', await present(page, 'Search countries'));
check('palette initial focus inside', await inDialog(page, 'Search countries'));
let palTrap = true;
for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); if (!(await inDialog(page, 'Search countries'))) palTrap = false; }
check('palette focus trapped (Tab x6)', palTrap);
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
check('Escape closes palette', !(await present(page, 'Search countries')));

await browser.close();
const failed = results.filter(([, p]) => !p);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
