# Agent Skills

五个可以单独使用的 AI 技能。读书时找到卡住的概念，写作时检查推理和人物动机，安装陌生技能前先看看它的目录和引用是否完整。

Five standalone skills for studying books, checking reasoning, understanding passages, reviewing Chinese fiction, and inspecting skill folders.

[下载单个技能](https://github.com/sunshaobo93/agent-skills/releases/latest) · [安装与使用](#install) · [试用示例](#examples) · [来源与边界](#credits)

## 先选一个技能

| 你想做什么 | 技能 | 会得到什么 |
|---|---|---|
| 用有限的时间学一本专业书 | [专业书学习](skills/professional-book-accelerator/SKILL.md) | 章节优先级、前置概念、针对卡点的练习和复习安排 |
| 判断一段推理是否成立 | [逻辑检测](skills/logic-detection/SKILL.md) | 冲突原句、缺失前提、影响范围和最小修改建议 |
| 读懂一句缺少上下文的话 | [阅读背景](skills/reading-context/SKILL.md) | 必要背景、事实与推断的区别，以及如何重新理解原句 |
| 判断小说这一章是否值得追读 | [小说六层审校](skills/novel-six-layer-writing-review/SKILL.md) | 设定、动机、情节与读感问题的位置和返修顺序 |
| 检查本地技能目录 | [技能静态检查](skills/check-skill-health/SKILL.md) | 入口、配置、链接和部分资源的问题清单，可输出 JSON |

<a id="install"></a>
## 安装与使用

1. 在 [Releases](https://github.com/sunshaobo93/agent-skills/releases/latest) 下载所需的 ZIP 并解压。也可以从仓库的 [skills](skills/) 目录选择一个完整子目录。
2. 先查看其中的 `SKILL.md`。将整个技能目录放入你使用的 AI 工具指定的技能目录，保留同级的 `agents`、`references` 或 `scripts`。已有同名技能时先比较版本。
3. 让工具重新加载技能。若支持用 `$技能名` 指定技能，可直接使用下面的示例。其他客户端可从技能选择器中打开对应项。

解压后的层级应类似 `logic-detection/SKILL.md`。四个阅读、写作与分析技能都可以从粘贴的文本开始。只有静态检查器需要本地 Node.js。阅读背景的公开资料查证取决于客户端是否提供检索工具。

<a id="examples"></a>
## 试用示例

### 1. 专业书学习 · `professional-book-accelerator`

只给目录时先规划路线。给出章节后可以拆解机制、生成练习。如果已经读过却讲不清楚，先找缺失的概念，再决定要不要重读。

> 用 $professional-book-accelerator 帮我学一本统计教材。我有 7 天，目标是独立判断一道题该用哪种抽样方法。目录依次是总体与样本、抽样方法、估计、假设检验。今天只有 30 分钟，先给我一个学习任务和一道自测题。

**可以检查**　它有没有根据目标取舍章节，是否把仅凭目录推断的内容标出来。

### 2. 逻辑检测 · `logic-detection`

适合检查需求、论证、故事时间线和程序行为。给出两条看似冲突的规则，看它能否找到结论成立的条件。

> 用 $logic-detection 对比两版需求。甲版规定“访客只能浏览”，又允许“访客不登录即可提交订单”。乙版允许“访客加入购物车”，但规定“提交订单前必须登录”。只做诊断，给出最小修法。

**可以检查**　甲版对同一身份授予了相互冲突的权限。乙版把加购和提交分开，两个条件可以同时成立。

### 3. 阅读背景 · `reading-context`

从一个段落切入，补足理解这句话所需的背景。支持离线解释，阅读小说时可以指定不剧透的范围。

> 用 $reading-context 离线解释“改革结束后，城里的粮价就降了”。仅凭这句话能知道什么？还缺什么证据，才能说降价是改革带来的？

**可以检查**　它应区分时间先后与因果关系，保留原文没有交代的年代、地点和改革内容。

### 4. 小说六层审校 · `novel-six-layer-writing-review`

按顺序检查硬伤与套话、设定连续性、人物动机、章节推进、追读动力和文风。短片段可先看轻量报告，长章可展开六层分析。

> 用 $novel-six-layer-writing-review 快速审校下面的片段，只提意见，保留原文。
>
> “早上八点，小宁按信上的地址赶到旧车站。中午十二点，邮差把那封信递给她。她这才第一次知道会面的地点。”

**可以检查**　先定位人物获得信息的时间冲突。若存在另一条消息来源，应指出需要补哪一笔，避免自行编造前情。

### 5. 技能静态检查 · `check-skill-health`

在可信的本地环境中使用 Node.js 22 或更高版本。以下命令从仓库根目录运行，检查同仓库的逻辑检测技能。

```sh
node skills/check-skill-health/scripts/check_skill_health.mjs ./skills/logic-detection --json
```

输出包含错误数、提示数和按序号排列的检查结果。退出码 `0` 表示所覆盖的检查没有发现问题，`1` 表示发现错误，`2` 表示输入或扫描不可用，`3` 表示有提示或跳过项。

检查器不会执行目标技能的命令，也不做在线接口探测。它只覆盖常见入口字段、部分 Markdown 链接、展示配置和脚本目录里的 JSON。源码语法、完整 YAML、运行行为与依赖安全需要另外核查。请阅读[检查范围与限制](skills/check-skill-health/references/coverage.md)。

<a id="credits"></a>
## 来源与边界

- 这些技能在 AI 辅助下开发。专业书学习的后续设计参考了 khazix-skills 的组织方式，详见[方法说明](skills/professional-book-accelerator/ATTRIBUTION.md)。
- 小说六层审校的后续改进参考了 Sepia v0.13.0，详见[来源说明](skills/novel-six-layer-writing-review/ATTRIBUTION.md)与[第三方许可](skills/novel-six-layer-writing-review/SEPIA-LICENSE.txt)。该许可仅对应标注的第三方来源。
- 对敏感材料，优先使用脱敏节选。阅读背景技能要求仅用公开概念检索。处理未公开原稿前，请确认所用客户端的数据处理方式与工具权限。
