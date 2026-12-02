import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const sample = JSON.parse(await readFile('src/scenes/prompt-samples.json', 'utf8'));
assert.equal(sample.kind, 'local-model-capture');
const path = pathToFileURL(resolve('dist/index.html')).href + '#prompt';
const browser = await chromium.launch();
await mkdir('evidence', { recursive: true });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, offline: true });
  const page = await context.newPage();
  await page.goto(path);
  const tab = page.getByRole('tab', { name: '模型样本' });
  await tab.click({ timeout: 3000 });
  const panel = page.getByRole('tabpanel');
  assert.match(await panel.textContent(), /先前真实运行.*当前草稿/);
  assert.match(await panel.textContent(), /Qwen3-1\.7B/);
  for (const slot of ['A', 'B']) {
    assert.equal(await panel.locator('[data-sample-output="' + slot + '"]').textContent(), sample.runs[slot].output);
  }
  await page.screenshot({ path: 'evidence/v5-prompt-samples.png', fullPage: true });
  const source = panel.getByText('查看共用资料 R01–R05', { exact: true });
  await source.click();
  await page.locator('textarea').fill('共享修理日练习');
  assert.equal(await source.evaluate(summary => summary.parentElement.open), true);
  assert.equal(await panel.locator('[data-sample-output="A"]').textContent(), sample.runs.A.output);
  await page.locator('textarea').fill(sample.runs.A.prompt);
  await page.getByRole('tab', { name: '质量检查' }).click();
  await panel.getByRole('button', { name: '载入冲突反例' }).click();
  assert.match(await page.locator('textarea').inputValue(), /场地待确认[\s\S]*社区活动室/);
  assert.match(await panel.textContent(), /6 \/ 6/);
  await panel.getByRole('button', { name: '对照 R05' }).click();
  assert.match(await panel.textContent(), /R05.*场地待确认.*社区活动室/);
  await page.getByRole('button', { name: '撤回填入' }).click();
  assert.equal(await page.locator('textarea').inputValue(), sample.runs.A.prompt);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole('tab', { name: '模型样本' }).click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: 'evidence/v5-prompt-mobile.png', fullPage: true });
  console.log('离线 Prompt：两份真实原文、运行来源、反例 6/6 与资料核验、撤回、移动端通过。');
} finally {
  await browser.close();
}
