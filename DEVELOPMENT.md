# 开发与核验

1. 运行 `npm ci`、`npm run build`、`npm run build:prototype`。
2. 首次运行 Chromium 测试可用 `npx playwright install chromium`。运行 `npm run verify`、`node scripts/verify-universe-v5.mjs` 及 `node scripts/verify-accessibility.mjs`。
3. 当本机 llama.cpp 服务已在 127.0.0.1:11435 提供 Qwen3-1.7B 时，`node scripts/capture-prompt-samples.mjs` 可重录模型示例。源码内有实际记录，普通构建不要求启动模型。
4. 使用 `node scripts/capture-silent-scenarios.mjs` 生成 1440×900 录屏。需要 FFmpeg、ffprobe。
5. 上传前复制 dist/index.html 到项目根目录。通过 `python scripts/package.py` 生成并验证交付 ZIP。

本机实时 Agent 安装与运行见 [运行说明](runtime/README.md)。V5 使用单独的项目版本，V4 历史版本可从其仓库取得。
