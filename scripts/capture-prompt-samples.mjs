import { readFile, writeFile } from 'node:fs/promises';

const scene = await readFile(new URL('../src/scenes/prompt.js', import.meta.url), 'utf8');
const weak = scene.match(/const weakDraft = '([^']+)'/u)?.[1];
const strong = [...(scene.match(/const caseDraft = \[([\s\S]*?)\]/u)?.[1] ?? '').matchAll(/'([^']+)'/gu)]
  .map(match => match[1]).join('\n');
if (!weak || !strong) throw new Error('Missing classroom prompt examples.');

const model = 'Qwen3-1.7B';
const endpoint = 'http://127.0.0.1:11435/v1/chat/completions';
const material = 'R01 周六14:00–15:30，面向40名居民；R02 4名志愿者，预算800元；R03 只接衣物与小型非电器；R04 不采集个人联系方式；R05 场地待确认。';
const settings = { temperature: 0, max_tokens: 360, chat_template_kwargs: { enable_thinking: false } };
const runs = {};
for (const [key, prompt] of Object.entries({ A: weak, B: strong })) {
  const request = {
    model, ...settings, messages: [
      { role: 'system', content: '你是写作助手。请用简体中文作答。共享修理日资料：' + material },
      { role: 'user', content: prompt },
    ],
  };
  const started = performance.now();
  const response = await fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error('Local model HTTP ' + response.status);
  const data = await response.json();
  const output = data.choices?.[0]?.message?.content?.trim();
  if (!output) throw new Error('Missing model output for ' + key);
  runs[key] = { prompt, output, id: data.id, durationMs: Math.round(performance.now() - started), usage: data.usage, finishReason: data.choices[0].finish_reason };
}
const evidence = { kind: 'local-model-capture', recordedAt: new Date().toISOString(), model, engine: 'llama.cpp b12921', material, settings, runs };
await writeFile(new URL('../src/scenes/prompt-samples.json', import.meta.url), JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify({model, A: runs.A, B: runs.B}, null, 2));
