# dsh-skill-cabinet

给 DeepSeek Harness 加一个真正的 **Skills 管理页**：按全局、插件、项目三种来源浏览 skill，切到某个项目查看它实际可用的 skill，并直接创建或编辑自建 skill。

npm：[`dsh-skill-cabinet`](https://www.npmjs.com/package/dsh-skill-cabinet) · GitHub：[kevinxcw/dsh-skill-cabinet](https://github.com/kevinxcw/dsh-skill-cabinet)

## 为什么需要它

DSH 的 skill 分散在项目目录、用户目录、插件包和运行时注册表里。平时要么记路径，要么用 `/` 菜单逐个试；想知道“这个项目到底能用哪些 skill”，没有一个总览。

`dsh-skill-cabinet` 把这些来源收进一个整页界面：列表负责找，右侧负责改，保存前确认写入哪个文件。官方和插件 skill 只读，避免升级时被覆盖。

## 你会得到什么

| 入口 | 作用 |
| --- | --- |
| 左侧栏 **Skills** | 打开整页 Skill 工作室，默认展示全部 skill |
| 工作区项目右侧 **⋯ → Skills** | 打开同一页，并把项目选择器预选到该项目 |
| 全局 / 插件 / 项目 三段分组 | 每组、每个插件、每个项目都可以折叠 |
| 项目选择器 | 选中后只显示该项目可用的 skill；本项目的排最前，其余按覆盖优先级排列 |
| 右侧编辑器 | 编辑 Name、Description、正文；正文区可在「编辑 / 预览」间切换，预览用 DSH 自带 Markdown 渲染器在本地渲染；底部保存并二次确认 |
| 打开文件 | 在页内弹出磁盘上的原始 `SKILL.md`（含 frontmatter），也可以交给系统默认应用打开 |
| 只读 skill | 显示来源和路径，提供「复制为自建」 |

正文预览读取的是当前草稿，不经过 Host 接口；「打开文件」读取的是磁盘上的原始 `SKILL.md`（含 frontmatter），两者分工不同。只读 skill 默认进预览，切到「源码」可查看原始文本；自建 skill 默认进编辑。切换按钮在同一个 skill 内保留手动选择。

页面大致长这样：

```text
┌ Skills ──────────────────────────────────────────────┐
│ 项目 [全部项目 ⌄]   [搜索 name / description / 路径]  [+ 新建 Skill] │
├──────────────────────┬───────────────────────────────┤
│ 全局 (2)             │ guizang-ppt-skill             │
│ 插件 (6)             │ 插件 · dsh-guizang-design     │
│   官方               │ /Users/.../SKILL.md           │
│   dsh-guizang-design │                               │
│ 项目 (10)            │ Name        [...............] │
│   ChronoEvolveBench  │ Description [...............] │
│   MyDSHPlugins       │ Content     [编辑|预览]       │
│                      │             [...............] │
│                      │                     [撤销][保存] │
└──────────────────────┴───────────────────────────────┘
```

## 快速开始

### 先决条件

- DeepSeek Harness `0.3.0-rc.4`
- 插件目录：`plugins/dsh-skill-cabinet`
- 推荐在 Desktop profile 或独立的 web profile 中试用

### 安装

从 npm 安装：

```sh
dsh plugin --profile <profile> add dsh-skill-cabinet
```

从本地目录安装（开发时使用 `link:`）：

```sh
dsh plugin --profile <profile> add link:<path-to-this-package>
```

例如插件就在工作区的 `plugins/dsh-skill-cabinet`，把 `<path-to-this-package>` 换成它的绝对路径。如果 `dsh` 不在 PATH，在 macOS Desktop 上可以使用应用自带的 CLI：

```sh
"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" \
  plugin --profile <profile> add link:<path-to-this-package>
```

安装后刷新页面；如果 Host 侧没有热更新，重启一次 DSH。左侧栏出现 **Skills** 即安装成功。

### 第一次使用

1. 点击左侧栏 **Skills**。
2. 在顶部项目选择器里选择项目，确认列表只剩该项目可用的 skill。
3. 点一个自建 skill，改 Description 或正文；正文右上角可在「编辑 / 预览」间切换。
4. 点右下角 **保存**，在确认框里核对路径和改动，再确认写入。

## 数据与写入边界

### 读取

- `<project>/.dsh/skills`
- `<project>/.agents/skills`
- `~/.dsh/skills`（跳过 `.system`）
- `~/.agents/skills`
- 已安装插件包里的 `skills/`、`own-skills/`
- `ctx.skills` 注册表中的运行时 skill

项目列表来自 DSH 的 workspace registry，不是当前目录扫描。

### 写入

只允许写以下根目录里的自建 skill：

- `<project>/.dsh/skills`
- `<project>/.agents/skills`
- `~/.dsh/skills`
- `~/.agents/skills`

官方和插件提供的 skill 一律只读。修改前先「复制为自建」，副本会落到项目或全局的自建目录。

写入使用临时文件 + rename；保存前检查文件 `mtime`。如果文件在编辑器打开后被外部修改，会提示「重新加载 / 覆盖保存」，不会静默覆盖。

「打开文件」先通过 Host 的 `/raw` 接口读取当前条目的完整文件，再在页内弹窗展示；弹窗里的「用默认应用打开」通过固定系统命令（macOS `open`、Windows `explorer.exe`、Linux `xdg-open`）交给系统，不经过 shell，也不接受目录外的路径。

正文预览用 DSH 客户端自带的 `MarkdownText` 渲染，不经过 Host，也不引入新的 Markdown 依赖；支持标题、列表、表格、代码块、脚注等常用语法。预览态只读，切回「编辑」才能修改。相对路径图片暂不解析，会显示 alt 文本；远程图片由浏览器直接加载。

### 不做什么

- 不执行 skill，不启动 shell 命令；Host 侧不访问网络
- 正文预览在浏览器本地渲染；如果正文包含远程图片，浏览器会按 Markdown 原文加载图片
- 「打开文件」只把当前列表里的文件交给系统默认应用，不执行文件内容；不会接受列表外的任意路径
- 不读取凭据、环境变量或 Session 内容
- 不修改 DSH 安装目录
- 不修改插件包里的 skill

## 有效 skill 的计算方式

选中项目时，列表按以下优先级从上往下排列：

1. 项目 `.dsh/skills`（100）
2. 项目 `.agents/skills`（200）
3. 自定义目录（300）
4. 用户 `~/.dsh/skills`（400）
5. 用户 `~/.agents/skills`（500）
6. 插件 / 随包 / 运行时（600）

同名 skill 只保留优先级最高的一条；被覆盖的不会出现在该项目的可用列表里。没有选择项目时展示全部条目，包括被覆盖的候选，方便排查。

这个顺序与 DSH 文件系统 provider 的默认 rank 一致，但项目视图是本插件根据本地目录和注册表计算的“管理视图”，不是某个 Agent preset 的实时运行结果；preset 额外注入的运行时 skill 会以运行时条目出现。

## 配置

没有配置字段。`cordis.patch.yml` 只插入一行：

```yaml
- insert:
    - id: dsh-skill-cabinet
      name: dsh-skill-cabinet
```

如果按 `id` 覆盖这一行，注意 patch 会整行替换，不会深合并。

## 兼容性

| 项目 | 值 |
| --- | --- |
| DSH | `0.3.0-rc.4`（`engines.dsh`） |
| Host + Client | 两者都有 |
| Client 平台 | `web` |
| 已验证环境 | macOS Desktop，DSH `0.3.0-rc.4` |
| Cordis peer | `~4.2.1` |

Host 改动需要重启 DSH；Client 改动通常刷新页面或等 HMR。升级 DSH 后要同步修改 `engines.dsh` 和 peer 依赖。

DSH `0.2.3-alpha.2` 起 React 升到 19，`ui-primitives`、`ui-slots`、`ui-dockkit` 变成 `immediately: true` 的动态插件包。插件优先 `require('@deepseek-ai/dsh-client-ui-primitives/client')`，旧版本回退到包根，两种写法在浏览器里都由同一个基线模块作答。

## 排错

| 症状 | 原因 | 修复 |
| --- | --- | --- |
| 左侧栏没有 Skills | 插件未安装、被禁用，或 Client 没刷新 | 在 web profile 里用 `dsh --profile <profile> --dump-config` 确认行；Desktop profile 由 Electron 独占，改看插件列表或 `<profile>/package.json`。刷新页面或重启 |
| DSH 升级后入口消失 | `engines.dsh` 与运行时版本不一致，profile 启动时会跳过整个 bundle（插件管理器里会显示 incompatible-version） | 把 `engines.dsh` 改成 `dsh --version` 的精确版本，重新构建后在插件管理里关闭再启用该 bundle，或重启 DSH |
| 页面能开但列表为空 | 该 profile 没有 skill provider，或目录不存在 | 在项目里创建 `.dsh/skills/<name>/SKILL.md`，刷新 |
| 项目选择器里没有某个项目 | 项目未注册为 DSH workspace | 先在 DSH 里打开一次该目录 |
| 工作区 ⋯ 菜单没有 Skills | 当前组合没有挂载 context menu 服务，或 Client 未刷新 | 确认 profile 包含 `@deepseek-ai/dsh-client-ui-context-menu`；刷新页面 |
| 保存按钮不可点 | skill 是官方/插件只读，或没有未保存修改 | 只读 skill 先「复制为自建」 |
| 保存报「目标已存在」 | 同名目录或同名 `.md` 已存在 | 换一个 kebab-case 名称 |
| 保存报冲突 | 编辑期间文件被外部修改 | 重新加载，或确认后用「覆盖保存」 |
| 名称输入被拒绝 | 名称不是 kebab-case | 只用小写字母、数字和连字符 |
| 正文没有「编辑 / 预览」开关 | 当前 DSH 版本没有可用的 `MarkdownText` baseline 模块 | 升级到兼容版本；插件会自动退回纯文本编辑 |
| 预览里的相对图片不显示 | 相对路径图片没有经过 Host 文件路由 | 当前显示 alt 文本；远程图片可直接显示 |

## 开发

```sh
cd plugins/dsh-skill-cabinet
pnpm install
pnpm run build
pnpm run typecheck
node --check src/client.js
```

构建产物：

- `lib/index.js`：Host 入口，注册 `/api/dsh-skill-cabinet/*` 路由
- `lib/client.js`：Client loader bundle，注册侧栏入口、主页面和工作区菜单项

本地安装：

```sh
dsh plugin --profile <profile> add link:<path-to-this-package>
```

发布前检查：

```sh
pnpm pack --dry-run
```

`files` 应包含 `lib`、`cordis.patch.yml`、`locale/*.json`、`icon.svg`、`README.md` 和 `LICENSE`。

## 许可证

MIT，见 [LICENSE](./LICENSE)。
