# 字号调节（font-tuner）

DSH 插件：给对话正文和左侧工作区/会话列表各提供一条放大滑块。

- 对话字号：100%–180%，乘在「设置 → 外观 → 字号」之上。
- 左侧列表字号：100%–160%，整体缩放左侧列表。

控制项在「插件 → 字号调节」页面里，改动即时保存到 profile 配置。

## 安装

从 GitHub 安装（推荐）：在 profile 的 `package.json` 里加一行

```json
"@local/font-tuner": "github:zhanghui67/dsh-font-tuner"
```

然后在 profile 目录执行 `pnpm install`，或在「插件 → 添加插件」里填 `github:zhanghui67/dsh-font-tuner`。

本机开发时也可以用 link 指向本目录，此时目录不能删，删掉插件就失效。

## 存档说明

- 保存字段：`chatFontScale`、`sidebarScale`。
- 只在 Web 客户端生效，不写 localStorage。

## 目录

- `index.js`：Host 半边，声明两个 volatile 配置字段。
- `client.js`：浏览器半边，注入两条样式并渲染滑块。
- `cordis.patch.yml`：插入 Host 行。
- `locale/`：中英文标题与描述。
- `docs/DETAIL.md`：插件详情页内容。

## 许可

MIT。
