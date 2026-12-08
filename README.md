# 产品设计 Skills

用于需求设计、线框原型、需求评审和 UI/UX 设计的四个 Codex 技能。

## 目录规则

```text
skills/<分类>/<skill-name>/
├── SKILL.md
├── agents/       # 可选：界面配置
├── assets/       # 可选：模板与静态资源
├── scripts/      # 可选：辅助脚本和验证
└── references/   # 可选：参考文档
```

| 分类 | 内容 |
| --- | --- |
| `product` | 需求、原型、评审、产品流程 |
| `design` | 视觉设计、设计系统、交互设计 |
| `engineering` | 开发、测试、代码审查、运维 |
| `data` | 数据分析、报表、指标 |
| `productivity` | 个人工作流、文档与效率工具 |

一个 skill 只放在最贴近主要用途的分类中，不跨分类复制。新增分类时同步修改目录校验脚本和本表。

## Skills 目录

| Skill | 分类 | 用途 |
| --- | --- | --- |
| [requirement-review-wireframe](skills/product/requirement-review-wireframe/SKILL.md) | `product` | Figma 风格的需求标注工作台；支持单页、多页、超过 20 页的目录搜索，以及显示／隐藏标注 |
| [product-design-workflow](skills/product/product-design-workflow/SKILL.md) | `product` | 团队需求设计与评审流程；按变更分流，衔接精简 PRD、灰度原型、结构确认与最终评审，支持进度恢复和局部变更 |
| [wireframe](skills/product/wireframe/SKILL.md) | `product` | 页面结构、灰度线框图和可点击原型 |
| [ui-ux-pro-max](skills/design/ui-ux-pro-max/SKILL.md) | `design` | UI/UX 设计参考，涵盖配色、排版、组件和交互，搜索脚本需要 Python 3 |

`wireframe` 来自 [Design with Intent](https://github.com/ghaida/intent)（CC0 1.0）。`ui-ux-pro-max` 源自 [Next Level Builder](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)（MIT）。许可证随对应目录提供。`ui-ux-pro-max` 保留了安装版中的测试文件，其中目录生成、更新和相关性评估的维护测试需要上游仓库中的配套脚本。

## 安装

1. 克隆本仓库，把需要的整个技能文件夹（例如 `skills/product/product-design-workflow/`）复制到 `~/.agents/skills/`。项目专用的技能可以放到该项目根目录的 `.agents/skills/`。
2. 在 Codex 中输入 `$product-design-workflow` 选择技能。如果没有出现，重启 Codex 后再试。[Codex 安装说明](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills)

`product-design-workflow` 附带需求审查员和原型验收员两个可选角色。[角色配置说明](skills/product/product-design-workflow/references/review-and-validation.md)

## 快速开始：需求评审标注线框图

安装 `requirement-review-wireframe` 后，将需求文档、现有页面源码或截图提供给 Codex，并输入：

```text
使用 $requirement-review-wireframe，为附件中的需求制作 HTML 评审原型。
保留现有产品布局，按实际涉及的页面组织目录；给变更点添加独立编号标注，
支持点击定位及隐藏／显示标注。交付 HTML 和完整资源，并说明已验证的交互。
```

预期得到可在浏览器打开的评审工作台；业务接口和数据保存不由这个 skill 自动提供。“Figma 风格”描述界面布局，交付格式为 HTML。

![两页需求评审示例：左侧页面目录、中间产品画布、右侧需求标注](skills/product/requirement-review-wireframe/assets/examples/service-settings.png)

查看 [使用与维护指南](skills/product/requirement-review-wireframe/references/usage-and-maintenance.md)，或下载仓库后在浏览器打开 [正式示例 HTML](skills/product/requirement-review-wireframe/assets/examples/service-settings.html)。GitHub 文件页用于查看源码，不直接运行原型。

## 后续更新

1. 在 `skills/<分类>/<skill-name>/` 内新增或修改 skill；目录名与 `SKILL.md` 的 `name` 保持一致。
2. 新增或移动 skill 时更新上面的目录索引；模板、脚本、参考资料跟随所属 skill。
3. 预览草稿、截图草稿、旧版备份留在本地，不混入发布目录。作为正式资源的示例和图片应放在对应 skill 内。
4. 明确暂存需要发布的路径，运行 `python3 scripts/check_layout.py`，再运行所改 skill 的专项检查。
5. 检查暂存差异后提交、推送；GitHub Actions 会检查所有已跟踪文件的分类与目录结构。

根目录仅保留仓库级说明和管理文件。目录检查会在 CI 中报告违规；如需禁止不合规内容合并，还需在 GitHub 分支保护中将 `Check repository layout` 设置为必需检查。
