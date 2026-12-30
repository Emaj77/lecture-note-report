# lecture-note-report

把评测、横评、选型结论排成多页「讲义式测试报告」的 agent skill。每页是一张 1800×2400 的 PNG，适合发推特、小红书和公众号。

An agent skill that typesets benchmarks and comparisons into multi-page, lecture-note style report images (1800×2400 PNG, Chinese-first).

| 封面 | 正文 + 旁注 | 横评表 + 分组柱 |
|---|---|---|
| ![封面](examples/page-01.png) | ![章节页](examples/page-02.png) | ![横评页](examples/page-03.png) |

## 有什么

- 活字宋体标题、黄色荧光块、正文栏配右侧窄旁注栏、三线表
- 五种图表，数据写 JSON：散点前沿、横向条形、分组柱、能力剖面、决策树
- 页码、章节号、图表号、目录页码自动生成
- 渲染时自检溢出、留白和超出边距
- 另外生成一个 `share.html`，所有页放在同一个网页里，方便分享
- 自带插画「Emaj7 小人」：身体是一张吉他 Emaj7 和弦图，可以换成你自己的角色

## 安装

需要 Node.js 22 以上，以及 Chrome、Edge、Brave 等任一 Chromium 内核浏览器。没有 npm 依赖。

```bash
git clone https://github.com/Emaj77/lecture-note-report.git ~/.claude/skills/lecture-note-report
```

Codex 等其他 agent 放到各自的 skills 目录即可。然后对 agent 说：「把这份评测做成讲义式报告」。

## 不用 agent，直接渲染

```bash
cd ~/.claude/skills/lecture-note-report
cp template/report.html ~/my-report.html      # 改成你的内容
node scripts/render.mjs ~/my-report.html -o ~/my-report
```

边改边看加 `--serve`。组件写法见 [SKILL.md](SKILL.md)，字号、色值和版面数值见 [references/design-spec.md](references/design-spec.md)。

## 字体

首次渲染会下载汇文明朝体（Public Domain / CC0）和霞鹜文楷（OFL 1.1），约 77 MB，校验 SHA-256 后存到 `~/.cache/lecture-note-report/fonts`。仓库不含字体文件。

正文用 macOS 自带的宋体和 Charter。其他系统会换成 Noto Serif SC 等字体，换行会变，出图后要重新检查版面。目前只在 macOS 上测过。

## 致谢

版式参考 [@ameliax111 的 ASR 实测图](https://x.com/ameliax111/status/2137858700127998085)，由像素测量后重新实现，没有使用原图素材、署名和人物形象。示例中的数据也来自这组图，未经复测。

## 许可

[MIT](LICENSE)。字体按各自的许可使用。
