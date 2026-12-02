# Skill 与 Agent 实际调用记录

| 记录项 | 调用与实际输出 |
| --- | --- |
| 本机盘点 | PowerShell 与 ripgrep 扫描 `~/.codex/skills`、插件缓存。119 个路径，27 个会话可用，92 个为磁盘文件或缓存。逐项结果见 [installed-skills.tsv](installed-skills.tsv)。 |
| GitHub 元数据 | 使用 `gh api repos/OWNER/REPO` 提取许可、Stars 与 pushed_at，许可例外对照项目原文件。见 [resource-audit.md](resource-audit.md)。 |
| 基线 | 在独立 V5 副本运行 `npm ci`、`npm run build`、`npm run verify`。原十页、三种宽度、导航和原有交互通过。 |
| Superpowers | 技能发现、并行调度、设计和实现计划用于阶段流转，设计工作由会话中实际分派的子代理承担。 |
| Skill Installer | 固定提交 `6e83444ffacecd38b93d1be8381967de84a427f6`，Python 下载遇到 TLS EOF 后以 `--method git` 成功安装 Anthropic `frontend-design` 与 `webapp-testing` 到 `vendor/skills`。 |
| Frontend Design Skill | /root/art_lead 切实执行两轮设计、基线对照与关键镜头设计。成果 [art-direction.md](art-direction.md)。 |
| The Carpentries 教学工作流 | /root/curriculum 使用上游逆向设计、目标、形成性评价、案例叙事方法。成果 [teaching-design.md](teaching-design.md) 与 [逐页讲稿](../presenter-guide.md)。 |
| Web Application Testing Skill | 实际执行原附 `with_server.py --help`，并使用其启动与停止环回 HTTP 服务器，`curl.exe` 返回 200。最终验收见独立报告。 |

初始隔离任务 /root/education、/root/visual、/root/agents 在调用已返回后未提交可验成果，后续改用 /root/curriculum、/root/art_lead 和 /root/local_engine 执行任务。专业子任务的机制为 Codex collaboration 的独立执行会话。上游 Skill 与教学资料独立提供其流程。

没有发起外部付费模型 API 调用。真实运行记录以本地推理和编排软件输出为准。

| 专业任务 | 实际派单与交付 |
| --- | --- |
| 教学与叙事 | /root/curriculum 将 The Carpentries 目标、形成性评价和案例叙事工作流转成十页教学设计及逐页讲稿。 |
| 视觉 / WebGL / 动效 | /root/art_lead 执行两轮视觉设计，通过 Three.js 透视渲染与 Anime.js 时间轴完成工作台。Playwright 通过重播、节点、键盘、减弱动效和 2D 回退。 |
| 交互实验 | /root/interaction 实现可编辑 Prompt A/B、原样本、可执行反例，实测规则命中后仍能查出 R05 冲突。样本 HTTP 调用记录与脚本随包。 |
| Agent 运行 | /root/local_engine 下载并哈希校验 llama.cpp b12921 与 Qwen3-1.7B，运行真实 LangGraph 与端到端测试。由 /root/agent_ui 接入课件交互。 |
| AI 技术教研 | /root/technical_review 独立复跑并查对上游规范。见 [专业内容复核](ai-technical-check.md)。 |
| 独立质量验收 | /root/independent_qa 使用 Playwright、axe、片段观察及独立 API 检查。见 [独立报告](../independent-review.md)。 |

额外调用 OpenCode 1.19.6 内置 plan Agent，使用本机 llama.cpp 和受限只读工具，实际执行三次读取，找到两处问题并漏掉一处场地误报。原始 JSONL、调用说明与人工核对随包。 [OpenCode 调用证据](../evidence/opencode-review.md)

真实 Agent 回放有 22 个事件，记录模型请求编号、资料工具返回、课堂错误注入、改稿、LangGraph 审批中断和后续交稿。该份回放的批准由验证脚本在暂停点通过接口提交。现场实时模式可由课堂操作人员在浏览器提交审批。 [端到端运行证据](../evidence/agent-runtime-verification.md)