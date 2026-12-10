import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');

const DEFAULT_URL = 'https://spendex-sync.zechengyu90.workers.dev';
const CONFIG = 'spendex_sync_config_v1';
const KEY = 'test-only-sync-key-for-browser-checks';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_EXECUTABLE || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--disable-background-networking', '--no-first-run']
});
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:8000/';

async function setup({ url = DEFAULT_URL, saved = null, width = 390, beforeUpload } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
  const calls = [], errors = [];
  // Intercept the entire Worker host so tests cannot contact the live ledger.
  await context.route(new URL(url).origin + '/**', async route => {
    const request = route.request();
    calls.push({ url: request.url(), authorization: request.headers().authorization, method: request.method() });
    const allowed = request.headers().authorization === 'Bearer ' + KEY;
    if (allowed && request.method() === 'PUT') await beforeUpload?.();
    await route.fulfill({
      status: allowed ? 200 : 401,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': new URL(base).origin },
      body: JSON.stringify(allowed ? { revision: 0, entries: {} } : { error: 'Unauthorized' })
    });
  });
  if (saved) {
    await context.addInitScript(({ config, name }) => {
      if (!localStorage.getItem(name)) localStorage.setItem(name, JSON.stringify(config));
    }, { config: saved, name: CONFIG });
  }
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install();
  await page.goto(base);
  return { context, page, calls, errors };
}

try {
  for (const width of [390, 1280]) {
    const upload = Promise.withResolvers();
    const { context, page, calls, errors } = await setup({ width, beforeUpload: () => upload.promise });
    await page.clock.fastForward(65000);
    assert.equal(calls.length, 0, 'New device must remain offline from sync until a key is saved');
    const syncButton = page.getByRole('button', { name: '☁ 云同步', exact: true });
    const dialog = page.getByRole('dialog', { name: '云同步' });
    await syncButton.click();
    await dialog.waitFor();
    assert.equal(await page.getByRole('button', { name: '断开云同步' }).count(), 0);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await syncButton.evaluate(button => button === document.activeElement), true);
    await syncButton.click();
    assert.equal(await page.locator('#sync-url').isVisible(), false);
    assert.equal(await page.locator('#sync-modal input:visible').count(), 1);
    await page.getByLabel('同步密钥', { exact: true }).fill('short');
    await page.locator('#sync-key').press('Enter');
    assert.match(await page.locator('#sync-status').innerText(), /至少 24 位/);
    assert.equal(calls.length, 0);
    await page.locator('#sync-key').fill('incorrect-sync-key-for-browser-checks');
    await page.locator('#sync-save').click();
    await page.getByText('同步失败：同步密钥不正确', { exact: true }).waitFor();
    await page.evaluate(() => saveRecords([{ id: 123, date: '2026-11-08', largeCat: 'B-食', smallCat: '饮食', amount: 10 }]));
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#sync-key').fill(KEY);
    await page.locator('#sync-save').click();
    await page.getByText('正在上传本机修改…', { exact: true }).waitFor();
    assert.equal(await page.locator('#sync-modal').isVisible(), true);
    upload.resolve();
    await page.locator('#sync-modal').waitFor({ state: 'detached' });
    assert.match(await page.locator('#cloud-sync-button').getAttribute('title'), /^已同步/);
    assert.ok(calls.some(call => call.method === 'PUT'));
    assert.equal(calls[0].url, DEFAULT_URL + '/sync');
    const saved = await page.evaluate(name => JSON.parse(localStorage.getItem(name)), CONFIG);
    assert.deepEqual(saved, { url: DEFAULT_URL, key: KEY });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    // Legacy-shaped config created above must resume automatically after reload.
    await page.reload();
    await page.waitForFunction(() => document.getElementById('cloud-sync-button').title.startsWith('已同步'));
    await page.getByRole('button', { name: '☁ 云同步', exact: true }).click();
    assert.equal(await page.locator('#sync-key').inputValue(), KEY);
    await page.locator('#sync-disconnect').click();
    assert.equal(await page.getByRole('button', { name: '断开云同步' }).count(), 0);
    const requestsAtDisconnect = calls.length;
    await page.evaluate(() => {
      saveRecords([{ id: 123, date: '2026-11-08', largeCat: 'B-食', smallCat: '饮食', amount: 10 }]);
      window.dispatchEvent(new Event('online'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.fastForward(65000);
    assert.equal(calls.length, requestsAtDisconnect, 'Disconnect must stop sync, including edit and interval triggers');
    assert.match(await page.locator('#sync-status').innerText(), /已断开/);
    assert.equal(await page.evaluate(name => localStorage.getItem(name), CONFIG), null);
    await page.reload();
    await page.clock.fastForward(65000);
    assert.equal(calls.length, requestsAtDisconnect, 'Disconnect must persist across reloads');
    assert.equal(await page.evaluate(() => getRecords().length), 1);
    assert.deepEqual(errors, []);
    await context.close();
  }

  const legacyURL = 'https://legacy-sync.example';
  const { context, page, calls, errors } = await setup({ url: legacyURL, saved: { url: legacyURL, key: KEY } });
  await page.waitForFunction(() => document.getElementById('cloud-sync-button').title.startsWith('已同步'));
  assert.equal(calls[0].url, legacyURL + '/sync');
  await page.getByRole('button', { name: '☁ 云同步', exact: true }).click();
  assert.equal(await page.locator('#sync-key').inputValue(), KEY);
  await page.locator('#sync-save').click();
  await page.locator('#sync-modal').waitFor({ state: 'detached' });
  assert.match(await page.locator('#cloud-sync-button').getAttribute('title'), /^已同步/);
  assert.equal(await page.evaluate(name => JSON.parse(localStorage.getItem(name)).url, CONFIG), legacyURL);
  assert.deepEqual(errors, []);
  await context.close();
  console.log('Sync browser checks passed: key validation, failure feedback, close after successful upload, default endpoint, existing configs, disconnected reloads, and mobile/desktop layouts.');
} finally {
  await browser.close();
}
