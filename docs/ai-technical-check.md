# 丽景社区 AI 实战公开课 V5 技术复核

复核日期为 2026 年 12 月 2 日（北京时间）。复核人员为未参与实现的 Codex 技术教研子代理。实际读取课程设计、逐页讲稿、单文件场景源、上游规范和真实执行记录。单独复跑本地端到端验证，完成 22 个事件及交付，返回编号 `deeb665e36fa45edae592506f167cee9`。另用正常模式创建运行 ad7d3529689d4f0790daa6c17ed3371f，到暂停点送入退回决定。16 个事件最终返回 returned，未注入故障，publish 为 false。两次验证通过环回端点执行，未使用外部付费接口。

| 复核项目 | 证据与结论 | 课堂准确表述 |
| --- | --- | --- |
| 语言模型与事实 | 提示词实验室内置样本实际来自 llama.cpp b12921 的 Qwen3-1.7B。两次使用同一 R01–R05 资料及温度 0，运行编号分别为 `chatcmpl-NxNnAyVoSx04rZB8NtAYsZIHPKlJEbAT` 和 `chatcmpl-MzNSMWuOUELwbrBjFhaYRMTfeGKV5rzp`。A 生成了资料未支持的报名信息和小家电，B 保留场地待确认但把已知事实也列为待确认。两次输出均按原文显示。 | 实验对比两份提示词样本。结构完整、温度为零或保留未知项，都不能保证模型答复满足全部验收条件。 [样本](../src/scenes/prompt-samples.json) [实验室](../src/scenes/prompt.js#L261) |
| RAG 和检索 | 上游案例把匹配到的知识库资料用于生成。数字宇宙展示证据路线。实际 Agent 的研究节点只有本课资料工具 `source_fact`，返回案例内 R01–R05。它把返回值交给模型写依据简报。 | 用图谱说明先找资料、再带资料生成的原理。实际流程演示受限的本地资料查询和工具回执，无实时搜索或向量库。公告可给线索，场地管理方确认本次可用性。 [案例设计](teaching-design.md#L44) [研究代码](../runtime/workflow.py#L116) [上游 RAG 示例](https://github.com/openai/openai-cookbook/blob/dfd760b4de0bd175b51ad05b9b5260c36dfea09c/examples/How_to_combine_GPT4o_with_RAG_Outfit_Assistant.ipynb) |
| 规则命中与事实核对 | Prompt 6/6 衡量六项文本检查，故意载入同时包含「场地待确认」和「社区活动室」的反例仍可全命中。手工对照 R05 揭示语义冲突。Agent 审核同样是按可检测字符串实施课堂规则，`len(compact)` 对全部稿件剔除空白后计数，标题仍计入。实样正文 71 字，含标题及格式标记合计 79 字。 | 把格式规则当作提示。交审仍需人工核对材料、正文实际长度和已知与未知项。 [Prompt 规则与反例](../src/scenes/prompt.js#L187) [Agent 检查](../runtime/workflow.py#L164) |
| Skill 工作包 | Agent Skills 规范要求目录内有 `SKILL.md`，YAML 元数据至少包含 `name` 与 `description`。提供的 `skill-template.md` 有输入、步骤、核查和用例，是给同事或模型的课堂模板。第 7 页实际运行场地字段相等检查。 | 对应程序的工作包应由支持的宿主加载。课堂练的是复用步骤与用例，模板可以从交付材料取用。 [课堂模板](../skill-template.md) [课堂小练](../src/course.js#L96) [Agent Skills 规范](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/docs/specification.mdx) |
| 编排、并行、工具 | 留痕事件 2、6、8、11、16 有真实模型响应编号。6 显示受角色指令约束的原生工具请求，7 记录程序执行，11 记录模型依据工具结果写出的简报。两支线确实在同一 LangGraph 步骤并行执行。事件 2 的自然语言建议让文案参考研究员结果，代码实际给起草角色同一案例资料并在审核前等待两支线完成。 | 模型建议分工，已设定的 LangGraph 依赖决定哪些角色并行。研究侧使用受限课堂资料工具，起草侧读取已知组织材料，两条产出在审核处汇合。 [编排代码](../runtime/workflow.py#L198) [执行留痕](../src/scenes/agent-replay.json) |
| 注入错误和真实返工 | 事件 8 原始稿已经保留「场地待确认」。启用课堂故障注入后，事件 9 才把它替成活动室，随后审核事件 14 返回 R05 错误，事件 16 是本机模型重新生成，事件 19 记录再检查通过。 | 原稿、教学注入和模型修订是三个各有来源的动作。回放会保留每个事件的原始类别与时间。 [注入代码](../runtime/workflow.py#L153) [执行留痕](../src/scenes/agent-replay.json) |
| 真实执行、回放和最后审批 | 可用 `InMemorySaver` 和同一 `thread_id` 暂停与恢复。验证实际到达 `awaiting-approval`，随后由测试 HTTP 请求提交审批，最终 `publish=false`，第二次提交返回 409。回放中记录的是上一次已完成的请求。实时课堂可由现场操作者提交演练审批。 | 无论回放还是现场，审批结果仅代表稿件演练，地点待确认时继续暂缓发布。若回放来源是端到端测试，应标明测试送入审批决定，避免误记为此前有人点击。 [复跑脚本](../runtime/verify.py#L36) [本地运行说明](../runtime/README.md#L30) [LangGraph 中断文档](https://docs.langchain.com/oss/python/langgraph/interrupts) |

已提请整合负责人核对的发布界面事项：让第 7 页讲稿使用实际的模板位置或做成可离线下载；让第 8 页的回放注明审批来源；让讲稿准确区分模型分工建议与程序依赖。上述核对以最终构建和独立浏览器复审为准。
