import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const trace = JSON.parse(await readFile('src/scenes/agent-replay.json', 'utf8'));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 720 } });
  await page.goto(pathToFileURL(resolve('dist/index.html')).href + '#agents');
  const scene = page.locator('.agents');
  await scene.getByText('真实运行记录回放', { exact: true }).waitFor({ timeout: 2000 });
  assert.equal(await scene.getByRole('button', { name: '本机实时' }).count(), 0);
  const next = scene.getByRole('button', { name: '单步推进' });
  for (const event of trace.events) {
    await next.click();
    assert.equal(await scene.locator('[data-agent-current]').getAttribute('data-agent-current'), String(event.seq));
    assert.match(await scene.locator('[data-agent-evidence]').textContent(), new RegExp(event.detail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    if (event.kind === 'interrupt') assert.equal(await scene.getAttribute('data-agent-state'), 'awaiting-approval');
  }
  assert.equal(await scene.getAttribute('data-agent-state'), 'accepted');
  assert.match(await scene.locator('[data-agent-evidence]').textContent(), /暂缓/);
  await scene.locator('[data-agent-event="7"]').click();
  assert.match(await scene.locator('[data-agent-evidence]').textContent(), /R05/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  console.log('真实回放 22 条事件、现场与回放隔离、审批暂停、交付和证据回查通过');
} finally {
  await browser.close();
}
