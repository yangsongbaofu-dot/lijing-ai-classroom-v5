# 丽景社区 AI 实战公开课 V5 教学设计

受众是社区居民和志愿者。参与者具备使用手机和阅读社区公告的经验，课中可用纸笔、小组讨论或观看投影完成任务。课堂不要求注册 AI 账号。学员作为共享修理日筹备小组，要在 45 分钟内把一份可追溯的招募材料交给活动负责人。

## 从结课表现倒推内容

| 学习目标 | 课堂上的证据 | 讲师怎样即时调整 |
| --- | --- | --- |
| 依据任务和风险，为写稿、核实、排班选工具，并说出各自的验收标准 | 3–10 分钟三选一回答。答出工具、输入和至少一条判断标准 | 答「都用聊天机器人」时，让学员给出负责人确认记录或检查一人的重叠班次，再复投票 |
| 用同一资料设计 A/B 提示词，找出 A 的风险，并用资料判断 B 的输出能否交审 | 14–25 分钟提交一句保留未知项的边界，找对模拟稿中的三处风险，保留一条正确事实 | 把「结构齐全」当作「内容正确」时，举出已写输出长度条件但正文实际超长的例子，回到成品和资料 |
| 说明何时复用 Skill、何时委托 Agent，以及什么时候必须由人处理 | 25–40 分钟用同一检查过一正一反，标出一条工具返回和一条模型输出，并说出场地确认人 | 把回放误判为现场推理时，查运行标签和运行编号。把稿件通过误判为可发布时，追问来访者去哪儿 |

## 共用案例资料

课堂资料编号为 R01–R05，用作讲稿与来源标注。来源是本课自带案例，后续界面可以显示相同编号。所有人名、活动和日期语境用于课堂演练。

| 编号 | 可查事实 | 使用方式 |
| --- | --- | --- |
| R01 | 周六 14:00–15:30，面向 40 名居民 | 招募稿与校验 |
| R02 | 4 名志愿者，预算 800 元 | 内部筹备和排班 |
| R03 | 只接衣物与小型非电器 | 明确服务范围 |
| R04 | 不采集个人联系方式 | 不要求手机号等信息 |
| R05 | 活动场地待确认 | 发布前向场地方确认地点、可用时段和到场方式 |

交审包包含标题、120 字以内的居民招募正文、事实对照、待确认事项和负责人决定。课堂约定正式招募须有居民可到达的地点。场地未决时可批准文案并暂缓发布。

## 教学节拍

| 页 ID | 时间 | 学员动作与可展示产物 |
| --- | --- | --- |
| brief | 00–03 | 对真实行动需要投票，指出 R05，确定交审材料 |
| choose | 03–06 | 匹配模型、资料检索、表格和人工确认，说明各自的验收方法 |
| universe | 06–10 | 切换起草、核验和排班路径。能从工具找到证据或可执行检查 |
| prompt-basics | 10–14 | 补任务、对象、事实、边界、输出和验收，为未知场地写硬要求 |
| prompt | 14–20 | 同一资料做 A/B，读改动与规则提示，用冲突或篇幅反例验收 |
| factcheck | 20–25 | 逐句查 R01、R03、R04、R05，修三句并保留一句 |
| skill | 25–30 | 同一检查先通过、再拦截，随后替换已由人确认的场地字段 |
| agents | 30–38 | 查看计划、分工、工具、模型产物、审核、实际干预及交付 |
| release | 38–40 | 在「稿件可交审」和「已具备发布条件」两道关口作决定 |
| recap | 40–45 | 写一张工作卡给本人下一次同类社区任务，互读并修订 |

## 概念与实例的对应

语言模型根据给定上下文生成文字。训练数据、现有上下文和工具返回值应分开看。任务有稳定规则或数字时，表格或规则更容易复查。RAG 把检索获得的资料片段提供给模型生成回答，课堂通过「找回资料、核对片段、再起草」说明基本思路；图谱本身为教学示意，具体 Agent 工具是否采用检索增强由对应执行记录判断。找到旧公告只能为核实 R05 提供线索，场地管理方做本次可用性的确认。

提示词给出目标、约束和验收方式，模型生成结果可能变化。实验室用结构解析与文本规则反馈编辑质量，A/B 校对关注变更前后可以检查的条目。技能可携带输入、操作步骤、校验方法及示例，在支持的宿主中还可带脚本或资源。Agent 可以根据目标和上下文使用受限工具与移交结果。任意写稿及对照脚本的能力范围由实际日志说明，审批和值班负责人各自独立。

现场运行、留痕回放和预设模拟分别识别。现场运行用新运行编号、模型服务响应和实际工具返回确认。留痕回放展示先前真实执行所得的过程与产物。预设模拟用来讲解操作或验证判断题。各模式均指向 R01–R05 和人工处理 R05 的责任。

## 专业工作流应用记录

实际通过 GitHub Contents API 检阅 The Carpentries Lesson Development Training 提交 2eb8eb7e5163f64c4f4b9e3b07bf38ae4c350a12 的 Lesson Design、Defining Lesson Objectives、Formative Assessment 和 Example Data and Narrative。先写三项可观察目标，再写课堂表现及反馈，随后将同一真实工作形态映射到十页。课程保持原 10/15/15/5 分钟，为学员采集四类证据：选型回答、Prompt A/B、事实核对和发布判断。形成性评价从判断题延伸到小组说明和一分钟离场工作卡。请在上课前计时走查一次，按讲稿的短路径控制第 8 页的等待时间。现场学习效果待首次授课记录。

方法参考及致谢 [The Carpentries，Lesson Design](https://github.com/carpentries/lesson-development-training/blob/2eb8eb7e5163f64c4f4b9e3b07bf38ae4c350a12/episodes/lesson-design.md)、[Objectives](https://github.com/carpentries/lesson-development-training/blob/2eb8eb7e5163f64c4f4b9e3b07bf38ae4c350a12/episodes/objectives.md)、[Formative Assessment](https://github.com/carpentries/lesson-development-training/blob/2eb8eb7e5163f64c4f4b9e3b07bf38ae4c350a12/episodes/formative-assessment.md)、[Narrative](https://github.com/carpentries/lesson-development-training/blob/2eb8eb7e5163f64c4f4b9e3b07bf38ae4c350a12/episodes/narrative.md)。教学方法来自 CC BY 4.0 资料，社区案例、讲稿和课堂评价以本项目任务为基础编写。

## 技术引文

课堂术语以三个可复核来源为准。OpenAI Cookbook 的案例展示检索资料如何进入生成流程。本课只采用其架构说明。检索到相关文字后，仍须检查它能否证明本次活动的事实。 [OpenAI Cookbook，RAG 教程](https://github.com/openai/openai-cookbook/blob/dfd760b4de0bd175b51ad05b9b5260c36dfea09c/examples/How_to_combine_GPT4o_with_RAG_Outfit_Assistant.ipynb)

可被兼容宿主发现的 Agent Skill 使用目录和带元数据的 SKILL.md，可附脚本、参考资料和素材。第 7 页的工作包模板以复用教学为目标，界面的小实验运行可观察的场地核查规则。 [Agent Skills 开放规范](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/docs/specification.mdx)

LangGraph 的 interrupt 向调用方暴露审批信息，靠检查点和运行编号恢复对应执行，再用 Command 传回人作出的决定。课堂用它解释审批如何与模型调用分开。实际调用须由具体运行事件与产物验证。 [LangGraph，中断和恢复](https://docs.langchain.com/oss/python/langgraph/interrupts)

