import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const base = process.env.LIJING_COURSE_URL ?? pathToFileURL(resolve('dist/index.html')).href;
const ids = ['brief', 'choose', 'universe', 'prompt-basics', 'prompt', 'factcheck', 'skill', 'agents', 'release', 'recap'];
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const scans = [];
try {
  const context = await browser.newContext({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
  const page = await context.newPage();
  for (const id of ids) {
    await page.goto(base + '#' + id);
    await page.locator('#slide-title').waitFor();
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    scans.push({
      id,
      violations: result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) })),
    });
  }
  await writeFile('evidence/accessibility-v5.json', JSON.stringify(scans, null, 2) + '\n');
  const issues = scans.filter(scan => scan.violations.length);
  console.log(JSON.stringify({ scanned: scans.length, issues }, null, 2));
  if (issues.length) process.exitCode = 1;
} finally {
  await browser.close();
}
