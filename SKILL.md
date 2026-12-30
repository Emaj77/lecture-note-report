---
name: lecture-note-report
description: "把评测、横评、选型、实测类内容排成多页「讲义式测试报告」图片（每页 1800×2400 PNG，3:4，适合推特/小红书/公众号连图）：活字宋体大标题加黄色荧光块、正文栏配右侧窄旁注栏、三线表、黑白灰黄图表、Emaj7 和弦小人插画、自动页码，成品发布到 FoldRender 给链接。用户说「讲义式报告」「测试报告图」「评测长图」「横评做成图」「选型报告出图」「做成推特那种多页图」「lecture note report」「把实测结果做成 3:4 连图」时使用。要一页可滚动的网页解释用 answer-me-with-html；只要一张架构图或流程图用 show-me；要幻灯片用 PPT 类 skill。"
---

# 讲义式测试报告

产出一组 1800×2400 的 PNG：一页封面（标题、主图、摘要、目录），加若干章节页（正文、图表或表格、旁注、本章重点）。交付时发布到 FoldRender，给用户一个链接。

和 `answer-me-with-html` 的区别：那个出**一页网页**，给人在浏览器里读懂一件事；这个出**多页固定尺寸图片**，用来发布评测和选型结论。

## 流程

命令里的 `$SKILL` 是本文件所在目录，先设好，例如 `SKILL=~/.claude/skills/lecture-note-report`。

1. **定内容。** 先列出结论、每章要回答的问题、手里的数字和来源。通常 3–6 页：封面 1 页，每章 1 页，最后一章放决策树或落地清单。数字不够支撑一页就少出一页。
2. **复制模板**到工作目录（不要在 skill 目录里改）：
   ```bash
   cp $SKILL/template/report.html ./report.html
   ```
   写法可参照成品 `examples/asr-report.html`。
3. **填内容。** 只改 HTML。`<body>` 上的 `data-report`（页眉）和 `data-author`（署名）要换成用户自己的；没给署名就问，或保留占位并说明。
4. **渲染**：
   ```bash
   node $SKILL/scripts/render.mjs report.html -o out
   ```
   得到 `out/page-01.png`……和 `out/share.html`。退出码 0 正常；2 表示图已生成但有「排版警告」，按提示删字或补内容后重渲；1 表示失败。
   页数减少时，旧的 `page-NN.png` 不会自动删除。
5. **逐页打开 PNG 看一遍。** 自检能发现溢出和大片留白，发现不了图表标签互相重叠、孤字、错数。
6. **发布到 FoldRender，每次交付都做。** 渲染时会同时生成 `out/share.html`（所有页嵌在一个文件里，附全文）：
   ```bash
   foldrender publish out/share.html
   ```
   - 把打印的链接和 PNG 路径一起给用户，并运行 `foldrender open <链接>`。
   - 新页面默认私有，只有用户本人能看。用户说了要给谁看，再用 `foldrender share <链接> --link`（有链接就能看）、`--public` 或 `+登录名` 放开；不要自行公开。
   - 改完重渲后，对同一个文件再发布一次，链接不变。不同报告用不同的工作目录。
   - 标题取自 HTML 的 `<title>`，发布前改成报告名。页面里不要有密钥或不该外传的数据。
   - 没装、没登录或发布失败：按 `foldrender-artifacts` skill 处理；仍不行就说明原因，照常交付 PNG。

边改边看用 `--serve`，在浏览器打开它打印的地址。直接双击 HTML 不会有样式。

## 组件

| 要放什么 | 写法 |
|---|---|
| 封面 / 章节页 | `<section class="page cover">` / `<section class="page chapter" id="c1" data-short="页脚短标题">` |
| 正文 + 旁注 | `.row` 里放一个主块和一个 `.side`；整页宽的表或图直接放进 `.flow` |
| 旁注 | `<div class="note"><b>小标题</b> 内容</div>`，句点自动加 |
| 荧光重点 | `<mark>`；标题里用 `<span class="hl">` |
| 图题 / 表题 | `<div class="cap">`；表题加 `data-kind="table"` 并放在表上方 |
| 表格推荐行 | `<tr class="best">`，每格内容包一层 `<span>` |
| 引文对照 | `.quote.good`（黄）与 `.quote`（灰），错词用 `<u>` |
| 步骤 | `<ol class="steps">` |
| 本章重点 | `.takeaway`，最多两行 |
| 插画 | `data-doodle="point/think/look"`；默认是「Emaj7 小人」（身体是 Emaj7 和弦图）；换成自己的角色就去掉该属性，里面放 `<img>` |
| 图表 | `<div class="chart" data-type="…">` 内放 JSON |

图表类型：`scatter`（散点 + 前沿线，可用对数横轴）、`hbar`（横向条形）、`gbar`（分组柱，每组**最低值**自动加粗，适合错误率）、`profile`（能力剖面，每列最高自动标黄）、`tree`（决策树）。前两种和后两种在 `template/report.html` 有示例，`gbar` 在 `examples/asr-report.html`。

页码 `n / N`、章节号、图表号、目录页码都由 `report.js` 生成，**不要手写**。

## 内容规则

- 标题写判断句，不写「概述」「背景」。章标题最多二十字。
- 一章只标一处黄色，加表格里最多一处。黄色只表示「结论」或「推荐」。
- 主文讲结论和数字，条件、口径、例外放旁注。
- 图题写结论，不写「某某对比图」。
- 不编造数据。不是自己测的，在封面的说明里写来源，也不要写「我们实测」。能力剖面的分值要能说清怎么来的。
- 不要用原推作者的署名和人物形象。

要改样式或核对数值，读 `references/design-spec.md`，里面有色值、字号、间距、字体许可和与原图的差异。

## 环境

- Node 22 以上，和任一 Chromium 内核浏览器（自动查找 Chrome、Edge、Brave、ego lite；其他用 `CHROME_PATH` 指定）。
- 首次渲染自动下载汇文明朝体和霞鹜文楷（约 77 MB，校验 SHA-256）到 `~/.cache/lecture-note-report/fonts`。离线机器把三个文件拷过去即可，也可用 `LNR_FONT_DIR` 指定目录。
- 正文的 Charter 和宋体是 macOS 自带。其他系统会换成别的宋体，换行会变，要先装 Noto Serif SC 并重新检查版面。
