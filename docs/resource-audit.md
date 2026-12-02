# 丽景社区 AI 实战公开课 V5 专业资源审计

核验日期为 2026-12-02（北京时间）。星数、许可证字段与最近推送来自 GitHub REST API。最近推送统一使用 UTC。“已执行”仅用于当前重制有工具输出的动作。候选条目与实际执行记录分别有据可查。

## 本机盘点

磁盘检出 119 个 SKILL.md 路径，其中 27 个出现在当前会话启用清单，92 个是系统或插件缓存文件。按路径计数，含同一 Skill 的不同插件版本。完整盘点附在同目录 TSV。Figma 的设计、Slides、Motion 和 Shader 指南出现在缓存中，本轮工具表未暴露 Figma 连接器。未检测到独立的本地模型监听端口或预装 Ollama、llama-server 命令。

本会话可用 Codex collaboration 工具，实际发起了三个相互隔离的执行任务。调用返回 /root/education、/root/visual、/root/agents。机内 CLI 版本 0.154.0。初始会话由 Codex 启动，未返回可验工作产物。正式执行见下方分工和实际调用记录。该工具的当前调用接口没有可选第三方 agent_type。本项目也核验了下列可独立运行的开源 Agent 项目。

现有基线为 V4 提交 67444fb4abecbe3e784d432a0c70b283419b4b1e。V4 的十页离线浏览器检查已重新运行通过。Three.js 图谱已有 WebGL2 和二维回退。V4 的提示词实验使用本地规则，V4 的指挥中心使用预设流程，两者分别保留其准确的教学标签。新版本单独交付。

| 资源和类型 | 许可证 | Stars | 最近推送 UTC | 实际安装、调用方式及本阶段状态 |
| --- | --- | ---: | --- | --- |
| [Superpowers](https://github.com/obra/superpowers) · Codex 工作流 Skill | MIT | 330839 | 2026-11-28 05:13:56 | 当前插件已启用。实际用技能发现及并行调度流程启动三个审计子任务。 |
| [OpenAI Skills](https://github.com/openai/skills) · Skill 目录 | 仓库无统一 SPDX，逐项核 | 29274 | 2026-10-28 17:31:41 | 通过 GitHub contents API 核验 playwright、playwright-interactive 等目录。目录本身供选型。 |
| [Anthropic frontend-design / webapp-testing](https://github.com/anthropics/skills/tree/6e83444ffacecd38b93d1be8381967de84a427f6/skills) · 设计和执行 Skill | 两项子目录均 Apache-2.0 | 203392 | 2026-12-01 23:11:29 | 固定提交读取 Skill 与许可证，研发采用项目内安装。视觉使用两轮设计复核，QA 使用原带 with_server.py 与 Playwright。 |
| [The Carpentries Lesson Development Training](https://github.com/carpentries/lesson-development-training) · 教学工作流 | 教学材料 CC BY 4.0 | 15 | 2026-11-24 00:21:02 | 使用正式逆向设计、形成性评估、课程分段和排演材料，由教学代理产出逐页讲法。 |
| [The Carpentries Instructor Training](https://github.com/carpentries/instructor-training) · 成人教学指南 | 教学材料 CC BY 4.0 | 189 | 2026-12-01 00:35:00 | 教学参考，按启发、练习和反馈安排课堂活动。 |
| [Three.js](https://github.com/mrdoob/three.js) · WebGL | MIT | 120037 | 2026-12-02 08:04:48 | 已在 V4 锁定 0.187.0，继续 npm ci 与 esbuild 单文件打包，用真实透视相机和几何体呈现空间。 |
| [GSAP](https://github.com/greensock/GSAP) · 动效 | GSAP Standard no-charge，专用条款 | 31658 | 2026-11-04 00:56:41 | npm view 已核验 3.15.1。成熟备选。 |
| [Anime.js](https://github.com/juliangarnier/anime) · 动效 | MIT | 75377 | 2026-12-01 17:48:12 | npm view 已核验 5.0.0。项目固定 5.0.0，实际用于镜头与路径播放。 |
| [reveal.js](https://github.com/hakimel/reveal.js) · HTML 演示 | MIT | 72657 | 2026-09-30 19:38:13 | npm i reveal.js。课堂演示参考。 |
| [Slidev](https://github.com/slidevjs/slidev) · HTML 演示 | MIT | 49712 | 2026-11-29 09:41:30 | npm init slidev。参考其课堂讲稿和演示工作流。 |
| [H5P Interactive Book](https://github.com/h5p/h5p-interactive-book) · 交互教学组件 | MIT | 32 | 2026-11-18 08:39:02 | 安装于支持 H5P 的宿主。交互教学参考，现有单文件发布不需宿主。 |
| [Prompt Engineering Guide](https://github.com/dair-ai/Prompt-Engineering-Guide) · 教研 | MIT | 80504 | 2026-03-11 20:09:13 | 参考任务、上下文、例子、输出和评估；属指导材料。 |
| [Agent Skills](https://github.com/agentskills/agentskills) · 规范 | Apache-2.0 | 27818 | 2026-11-04 19:47:27 | SKILL.md 规范和实际加载工作流的依据。 |
| [OpenAI Cookbook](https://github.com/openai/openai-cookbook) · 教研 | MIT | 77601 | 2026-12-01 19:19:23 | 查证模型输出、工具调用、提示词及 RAG 概念，选用文档，无付费端点调用。 |
| [Playwright](https://github.com/microsoft/playwright) · 浏览器 QA | Apache-2.0 | 101565 | 2026-12-02 05:52:57 | V4 已固定 1.65.1。实际跑过离线浏览器验证，V5 独立验收与录屏复用。 |
| [axe-core](https://github.com/dequelabs/axe-core) · 无障碍扫描 | MPL-2.0 | 7952 | 2026-12-01 19:02:51 | npm i -D @axe-core/playwright，留存实际扫描缺陷；人工复核键盘和图形。 |
| [FFmpeg](https://github.com/FFmpeg/FFmpeg) · 媒体工具 | 上游依构建选项采用 LGPL/GPL；API NOASSERTION | 68689 | 2026-12-02 06:54:31 | 本机 8.1.2 full build，经 Playwright 捕获后转码并验证声轨。 |
| [esbuild](https://github.com/evanw/esbuild) · 工具链 | MIT | 40228 | 2026-08-09 17:20:12 | 基线已锁 0.28.2，npm run build。 |

| Agent 运行项 | 许可证 | Stars | 最近推送 UTC | 安装、调用方式及阶段结论 |
| --- | --- | ---: | --- | --- |
| [LangGraph](https://github.com/langchain-ai/langgraph) · 编排与持久化 | MIT | 45693 | 2026-12-02 05:54:08 | uv 已装 1.2.25；StateGraph 与 interrupt 已实际运行，并保存 22 条编排记录。 |
| [llama.cpp](https://github.com/ggml-org/llama.cpp) · 推理运行时 | MIT | 136985 | 2026-12-02 07:19:35 | GitHub b12921 Windows Vulkan/CPU 构建均有 SHA-256。使用 llama-server 环回运行，已验证 AMD Vulkan、本机推理和模型工具请求。 |
| [Qwen3](https://github.com/QwenLM/Qwen3) · 模型 | 模型权重 Apache-2.0 | 27792 | 2026-01-09 03:05:47 | 官方 Qwen3-1.7B-Q8_0 GGUF 的元数据和 206 范围响应已实测。模型制品 1,834,426,016 字节。 |
| [CrewAI](https://github.com/crewAIInc/crewAI) · 编排框架 | MIT | 61424 | 2026-12-02 06:37:55 | uv pip install crewai，配置本地模型。备选。 |
| [smolagents](https://github.com/huggingface/smolagents) · Agent SDK | Apache-2.0 | 30628 | 2026-12-01 18:58:45 | uv pip install smolagents，使用 ToolCallingAgent 和本地 endpoint。备选。 |
| [AutoGen](https://github.com/microsoft/autogen) · Agent SDK | 仓库 SPDX CC-BY-4.0，实际代码许可需分项 | 61964 | 2026-11-12 10:19:36 | 可运行但现仓库已归档，本轮参考。 |
| [OpenAI Agents SDK](https://github.com/openai/openai-agents-python) · Agent SDK | MIT | 30980 | 2026-12-02 07:40:54 | 可接兼容本地端点，备选，本轮无付费模型调用。 |
| [Ollama](https://github.com/ollama/ollama) · 本地推理运行时 | MIT | 188800 | 2026-12-02 07:55:53 | Windows 官方安装，ollama serve / run。备选，现机无命令。 |
| [OpenCode](https://github.com/anomalyco/opencode) · 可独立执行的开发 Agent | MIT | 230546 | 2026-12-02 08:07:19 | 实际安装 opencode-ai@1.19.6 并以 opencode run 调用内置 plan Agent，配置本机模型，产出真实审校记录。 |
| [Pi](https://github.com/earendil-works/pi) · 可独立执行的开发 Agent | MIT | 125181 | 2026-12-02 07:07:13 | CLI/SDK 可执行任务，需模型适配。项目参考。 |

## 调度与专业交付

| 专业职责 | 调用机制与复核目标 |
| --- | --- |
| 教学研发与演讲叙事 | Codex 子任务 /root/curriculum，按 The Carpentries 逆向设计及形成性评价产出 45 分钟课程与逐页讲稿。 |
| 视觉艺术指导 | Codex 子任务 /root/art_lead，使用外部 frontend-design Skill 产出视觉设计决策、网格、概念和场景分镜。 |
| 三维技术 | /root/art_lead，基于 Three.js 的透视镜头、粒子与节点和回退场景。 |
| 动态视觉 | /root/art_lead，以镜头时序和可暂停时间轴表现教学层次，在减弱动画模式可操作。 |
| 交互开发 | /root/interaction，实现浏览器内任务对比和提示词操作，以及实时或留痕模式的交互证据。 |
| AI 教研与运行 | Codex 子任务 /root/local_engine 安装并实测运行框架与本地模型。另有 /root/technical_review 检核课程技术事实。实际模型端、编排及技术校验证据随研发记录提供。 |
| 独立验收 | /root/independent_qa 未参与实现，使用实际 Playwright、截图、axe 和录屏复核四类标准，用户给最终评分。 |

公网页可展示真实运行的留痕，浏览器中的重放应清楚标注来源及回放性质。教室的实时推理可用本机服务。在线和离线两种发布形态均不依赖付费模型。
