# 丽景社区 AI 实战公开课 V5

[公开课件](https://yangsongbaofu-dot.github.io/lijing-ai-classroom-v5/) · [发布下载](https://github.com/yangsongbaofu-dot/lijing-ai-classroom-v5/releases/tag/v5.0.0)

45 分钟，十页。通过共享修理日练习选工具、写和比较提示词、复用 Skill、追踪 Agent 执行并作出发布决定。

- [45 分钟逐页讲稿](presenter-guide.md)
- [课程设计](docs/teaching-design.md)与[视觉方案](docs/art-direction.md)
- [资源审计](docs/resource-audit.md)与[实际调用记录](docs/skill-agent-execution.md)
- [独立验收报告](independent-review.md)与[交付验证](QA-report.md)

离线双击 index.html。目录可直达各页，方向键翻页，编辑或操作图谱时方向键交给当前控件。图谱用 WebGL2 呈现，浏览器缺少 WebGL2 时可用二维路径。提示词实验室可编辑和比较版本，模型样本来自一次本地实际推理。指挥中心的留痕模式从已经发生的执行事件逐条回放。

三段实际操作录屏在 evidence/recordings。视频用于交付和验收，可单独播放。课件无需在课堂播放录屏。

## 构建

需要 Node.js 22 或更新版本。运行 npm ci 和 npm run build，得到 dist/index.html。npm run build:prototype 构建三场景单文件。发布 HTML 内联脚本、样式和依赖许可。离线课堂无需安装 npm 依赖。测试和录屏说明见 [开发与核验](DEVELOPMENT.md)。

本机现场推理部分见 [运行说明](runtime/README.md)。本机模型权重和运行程序另行安装，课件和真实执行记录随 ZIP 提供。
