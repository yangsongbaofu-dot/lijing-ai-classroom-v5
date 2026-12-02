# 本机 Agent 运行验证

时间为 2026-12-02（北京时间）。Windows x64 上验证 llama.cpp b12921 / 08dc1cea9 的 Vulkan 发行包与官方 Qwen3-1.7B-Q8_0 权重。预检记录列出软件版本、GPU 和两个发行包的 SHA-256。

- `llama-inference-smoke.json` 保存真实中文文案推理的请求、模型响应及耗时，HTTP 200，耗时 1546 ms。
- `llama-tool-smoke.json` 保存指定工具时的原生函数调用，模型返回 source_fact 工具及 location 参数，耗时 437 ms。
- `llama-parallel-smoke.json` 保存真实并行请求。未指定 tool_choice 的研究请求产生工具调用，起草请求返回文案。
- `../src/scenes/agent-replay.json` 保存运行 `c2d82d5918e44c37a865f3e62a1f3a12` 的原始 22 个编排事件。LangGraph 先运行模型规划，再并行起草与研究。研究 Agent 调用活动资料工具。规则查证退回人为注入的场地错误，模型重新起草。运行达到真人审批暂停点。验证脚本经真实 API 送入示教审批，交付保留场地待确认。
- 重复执行 `runtime/verify.py` 时运行 `e19edac0ef9b4cd9a47acadbd76f4068` 取得同样的审批及交付结果。
- 无故障注入运行 `60cda802787c411c89366419e4c6b636` 通过实际人工退回。提前审批被拒绝（409），非布尔故障开关和额外字段被拒绝（422），非本机 Origin 被拒绝（403）。

规则检查明确只覆盖当前社区案例的可观察字段与字数。模型输出仍可含需要人工判读的表述。审批与对外发布相互独立。
