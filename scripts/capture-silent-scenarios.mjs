import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import { mkdir, stat, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const course = pathToFileURL(resolve(process.argv[2] ?? 'dist/index.html')).href;
const out = resolve(process.argv[3] ?? 'evidence/recordings');
const size = { width: 1440, height: 900 };
await stat(new URL(course));
await mkdir(out, { recursive: true });

const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']});
const clips = [];
try {
  for (const [id, name, exercise] of [
    ['universe', '01-ai-universe', universe],
    ['prompt', '02-prompt-lab', prompt],
    ['agents', '03-multi-agent', agents],
  ]) {
    if (process.env.LIJING_RECORD_SCENE && id !== process.env.LIJING_RECORD_SCENE) continue;
    const context = await browser.newContext({
      viewport: size, offline: true, recordVideo: {dir: out, size}, reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    const exceptions = [];
    page.on('pageerror', error => exceptions.push(error.message));
    try {
      await page.goto(course + '#' + id);
      await installPointer(page);
      await exercise(page);
      assert.deepEqual(exceptions, []);
    } finally {
      await context.close();
    }
    const raw = await page.video().path();
    const mp4 = join(out, name + '.mp4');
    ff('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-preset', 'fast', '-crf', '17', '-movflags', '+faststart', mp4]);
    const media = JSON.parse(ff('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4]));
    assert.equal(media.streams.length, 1);
    assert.equal(media.streams[0].codec_type, 'video');
    assert.equal(media.streams[0].width, size.width);
    assert.equal(media.streams[0].height, size.height);
    assert.ok(+media.format.duration >= 8);
    clips.push({file: name + '.mp4', duration: Number(media.format.duration), width: size.width, height: size.height, audio: false});
    await unlink(raw);
    console.log(name + ' · ' + media.format.duration + ' s');
  }
  await writeFile(join(out, 'recordings.json'), JSON.stringify(clips, null, 2));
} finally {
  await browser.close();
}

function ff(command, args) {
  const result = spawnSync(command, args, {encoding: 'utf8', windowsHide: true});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + ' failed:\n' + result.stderr);
  return result.stdout;
}

async function installPointer(page) {
  await page.addStyleTag({content: [
    '#recording-pointer{position:fixed;opacity:0;z-index:2147483647;top:0;left:0;width:22px;height:22px;',
    'display:grid;place-items:center;color:#0b1822;background:#edf4f0;border:2px solid #0b1822;border-radius:50%;',
    'transform:translate(-50%,-50%);pointer-events:none;transition:width .22s,height .22s,background-color .22s}',
    '#recording-pointer.visible{opacity:1}',
    '#recording-pointer.press{width:32px;height:32px;background:#ffc47c}',
    '#recording-pointer::before{content:"";width:4px;height:4px;border-radius:50%;background:currentColor}',
  ].join('')});
  await page.evaluate(() => {
    const marker = document.createElement('div');
    marker.id = 'recording-pointer';
    marker.setAttribute('aria-hidden', 'true');
    document.body.append(marker);
    window.addEventListener('pointermove', (event) => {
      marker.style.left = event.clientX + 'px';
      marker.style.top = event.clientY + 'px';
      marker.classList.add('visible');
    });
    window.addEventListener('pointerdown', () => {
      marker.classList.add('press');
      setTimeout(() => marker.classList.remove('press'), 220);
    });
  });
}

async function show(page, locator, pause = 1450) {
  await locator.scrollIntoViewIfNeeded();
  await locator.hover();
  await page.waitForTimeout(280);
  await locator.click();
  await page.waitForTimeout(pause);
}

async function universe(page) {
  await page.locator('[data-atlas-mode="webgl"]').waitFor({timeout: 20000});
  await page.waitForTimeout(1550);
  const tasks = page.locator('[data-atlas-task]');
  await show(page, tasks.nth(1), 1700);
  await show(page, page.getByRole('button', {name: '重播路径'}), 1700);
  const canvas = page.locator('canvas');
  const priorView = await canvas.getAttribute('data-atlas-camera');
  await canvas.focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(1600);
  assert.notEqual(await canvas.getAttribute('data-atlas-camera'), priorView);
  await show(page, page.getByRole('button', {name: '重置视角'}), 1400);
  await show(page, tasks.nth(2), 2350);
  assert.equal(await tasks.nth(2).getAttribute('aria-pressed'), 'true');
}

async function prompt(page) {
  const editor = page.locator('textarea');
  await editor.waitFor();
  await page.waitForTimeout(1600);
  await show(page, page.getByRole('button', {name: '拆解结构'}), 1450);
  await show(page, page.getByRole('button', {name: '按案例生成'}), 1550);
  const generated = await editor.inputValue();
  assert.match(generated, /场地待确认/);
  await editor.hover();
  await editor.focus();
  await editor.press('Control+End');
  await editor.press('Enter');
  await page.keyboard.insertText('补充：交由活动负责人核对。');
  await page.waitForTimeout(850);
  await show(page, page.getByRole('button', {name: '保存为 B'}), 700);
  await show(page, page.getByRole('tab', {name: '版本对比'}), 1900);
  assert.match(await page.getByRole('tabpanel').textContent(), /交由活动负责人核对/);
  await show(page, page.getByRole('tab', {name: '质量检查'}), 1650);
  await show(page, page.getByRole('button', {name: '载入冲突反例'}), 1200);
  await show(page, page.getByRole('button', {name: '对照 R05'}), 1800);
  await show(page, page.getByRole('tab', {name: '模型样本'}), 2600);
}

async function agents(page) {
  const scene = page.locator('.agents');
  await scene.getByText('真实运行记录回放', {exact: true}).waitFor();
  await page.waitForTimeout(1600);
  const step = scene.getByRole('button', {name: '单步推进'});
  for (let seq = 1; seq <= 22; seq += 1) {
    if ([1, 6, 7, 9, 14, 16, 20, 22].includes(seq)) await show(page, step, seq === 20 ? 1900 : 980);
    else await step.click();
    assert.equal(await scene.locator('[data-agent-current]').getAttribute('data-agent-current'), String(seq));
  }
  assert.equal(await scene.getAttribute('data-agent-state'), 'accepted');
  await page.waitForTimeout(2100);
}