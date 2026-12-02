# 丽景社区 AI 实战公开课 V5 实施与验收

课程设计基于 The Carpentries 的逆向设计与形成性评价，视觉按已锁定版本的 Frontend Design Skill 完成两轮评估。研发由 Codex 的实际协作接口分派。任务、产出、命令与分支均可追踪。设计依据见 [teaching-design.md](teaching-design.md) 与 [art-direction.md](art-direction.md)。

## 交付接口

| 领域 | 拥有的文件 | 可单独验证的结果 |
| --- | --- | --- |
| 课程与叙事 | `src/course.js`、`presenter-guide.md`、`docs/teaching-design.md` | 十页共 45 分钟。案例事实、动手操作、形成性评价、留给人的决策一致。 |
| 三维与动效 | `src/scenes/universe.js`、`src/scenes/universe.css` | 真实 WebGL2 视角位移、三条任务路径、可重播时间轴、键盘、减弱动效和二维回退。 |
| Prompt 实验 | `src/scenes/prompt.js`、`src/scenes/prompt.css` | 同一材料做 A/B，可拆解、修改、检查和比较，规则检查与模型样本有明确来源。 |
| Agent 工作流 | `runtime/`、`src/scenes/agents.js`、`src/scenes/agents.css` | 本地执行产生实际模型输出、受限资料工具调用、并行、审核退回及人工中断；公开与离线可按真实事件回放。 |
| 整合与部署 | 构建、发布及录屏脚本、依赖许可证、发布入口 | 本地文件离线打开，浏览器操作录制三段无声 MP4，压缩包含源码和材料。 |
| 独立验收 | `independent-review.md` 与测试证据 | 独立代理跑浏览器检查、真实模式复核与画面评审，按教学、视觉、动效、技术逐项报告。 |

## 执行顺序

1. 在研发前保存资源审计、实测基线与两轮设计。
2. 先开工 WebGL 与动效，再按场景契约并行完成实验交互和 Agent 集成。
3. 课堂案例只使用该活动资料。模型输出视为待核的内容，审批不会执行外部发布。
4. 每个核心功能至少实测一个正常路径与一个关键替代路径。对涉及真实推理的证据核验事件、模型、工具及审批来源。
5. 整合后运行 Node 构建、Playwright、无障碍扫描和核心录屏，独立评审先解决会影响课堂操作的缺陷。
6. 同一发布 HTML 用于公网和离线，实时场景仅在本地运行服务打开时出现。分别核验匿名 HTTP、文件模式，以及 ZIP 内实际条目与哈希。
