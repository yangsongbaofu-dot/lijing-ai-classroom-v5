import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const base = pathToFileURL(resolve(process.argv[2] ?? 'dist/index.html')).href + '#universe';
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  const stage = page.locator('[data-atlas-mode="webgl"]');
  const canvas = stage.locator('canvas');
  assert.equal(await canvas.getAttribute('data-atlas-projection', { timeout: 5000 }), 'perspective');
  const replay = page.getByRole('button', { name: '重播路径' });
  await replay.click();
  await page.waitForFunction(() => document.querySelector('.universe__stage').dataset.atlasMotion === 'playing');
  await page.waitForFunction(() => document.querySelector('.universe__stage').dataset.atlasMotion === 'settled');
  const priorView = await canvas.getAttribute('data-atlas-camera');
  await canvas.focus();
  await page.keyboard.press('ArrowLeft');
  assert.notEqual(await canvas.getAttribute('data-atlas-camera'), priorView);
  await page.getByRole('button', { name: '核实场地' }).click();
  await page.getByRole('button', { name: '公开来源' }).click();
  await page.getByRole('heading', { name: '公开来源' }).waitFor();
  await page.getByRole('button', { name: '返回推荐路径' }).click();
  assert.equal(await page.getByRole('button', { name: '核实场地' }).getAttribute('aria-pressed'), 'true');
  assert.deepEqual(errors, []);
  await page.waitForFunction(() => document.querySelector('.universe__stage').dataset.atlasMotion === 'settled');
  await page.screenshot({ path: 'evidence/v5-universe-projection.png', fullPage: true });
  await page.close();

  const reduced = await browser.newPage({ viewport: { width: 360, height: 800 }, offline: true, reducedMotion: 'reduce' });
  await reduced.goto(base);
  await reduced.getByRole('button', { name: '整理排班' }).click();
  assert.equal(await reduced.locator('.universe__stage').getAttribute('data-atlas-motion'), 'settled');
  assert.equal(await reduced.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await reduced.screenshot({ path: 'evidence/v5-universe-mobile.png', fullPage: true });
  await reduced.close();

  const fallback = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args);
    };
  });
  await fallback.goto(base);
  await fallback.locator('[data-atlas-mode="2d"]').waitFor();
  await fallback.getByRole('button', { name: '整理排班' }).click();
  await fallback.getByRole('button', { name: '结构化表格' }).click();
  await fallback.getByRole('heading', { name: '结构化表格' }).waitFor();
  await fallback.screenshot({ path: 'evidence/v5-universe-fallback.png', fullPage: true });
  await fallback.close();
  console.log('AI 数字宇宙透视、单次时间轴、键盘、节点、360px 减弱动效及二维回退已通过。');
} finally {
  await browser.close();
}