# dsh-skill-cabinet

给 DeepSeek Harness 加一个真正的 **Skills 管理页**：按全局、插件、项目三种来源浏览 skill，切到某个项目只看它实际可用的 skill，并直接新建或编辑自建 skill。

[npm](https://www.npmjs.com/package/dsh-skill-cabinet) · [GitHub](https://github.com/kevinxcw/dsh-skill-cabinet) · [问题反馈](https://github.com/kevinxcw/dsh-skill-cabinet/issues)

![dsh-skill-cabinet 主界面：左侧按全局、插件、项目分组列出 skill，右侧编辑 release-notes 的 Name、Description 和 Markdown 正文](https://raw.githubusercontent.com/kevinxcw/dsh-skill-cabinet/main/docs/assets/skills-overview.png)

## 安装

需要 DeepSeek Harness `0.3.0-rc.5`。`engines.dsh` 声明为 `^0.3.0-rc.5`，允许同一 0.3 版本线的稳定版，不会自动接受 0.4 的预发布版本。

```sh
dsh plugin --profile <profile> add dsh-skill-cabinet
```

把 `<profile>` 换成要安装的 profile（Desktop 通常是 `desktop`，Web 是 `web`）。装好后刷新页面；Host 侧如果没有热更新，重启一次 DSH。左侧栏出现 **Skills** 即安装成功。

<details>
<summary><code>dsh</code> 不在 PATH？要从本地目录安装？怎么卸载？</summary>

DeepSeek Harness Desktop 自带 CLI，位于应用包内的 `Contents/Resources/runtime/cli/bin/dsh`。在 Finder 里右键 DeepSeek Harness →「显示包内容」即可找到它；先把这个路径加入 PATH，再运行上面的命令。

本地开发用 `link:` 安装，不要用 `file:`：

```sh
dsh plugin --profile <profile> add link:<path-to-this-package>
```

卸载：

```sh
dsh plugin --profile <profile> remove dsh-skill-cabinet
```

卸载不会删除你已经写入的 `SKILL.md`。

</details>

## 功能一览

| 场景 | 怎么用 |
| --- | --- |
| 找 skill | 点左侧栏 **Skills** 打开整页；可按名称、description 或路径搜索 |
| 看某个项目能用什么 | 在顶部项目选择器里选项目；同名 skill 只保留优先级最高的一条 |
| 改自建 skill | 在右侧改 Name、Description 和正文，点 **保存** 并在确认框里核对写入路径 |
| 写 Markdown | 正文区切到 **预览**，用 DSH 自带的 `MarkdownText` 在本地渲染；自建 skill 默认进编辑，只读 skill 默认进预览 |
| 复制只读 skill | 官方和插件提供的 skill 只读；点 **复制为自建**，在原位生成可编辑副本 |
| 看原始文件 | 点 **打开文件** 在页内查看磁盘上的 `SKILL.md`（含 frontmatter），也可以交给系统默认应用 |
| 从工作区打开 | 工作区右侧 **⋯ → Skills** 会打开同一页，并把项目选择器预选到该项目 |

![在正文区切到预览后，api-changelog 的 Markdown 被本地渲染为标题、列表和段落](https://raw.githubusercontent.com/kevinxcw/dsh-skill-cabinet/main/docs/assets/skills-preview.png)

第一次用：打开 **Skills** → 选一个项目 → 点左侧的自建 skill → 在「编辑 / 预览」之间切换 → 点右下角 **保存**，在确认框里再次确认。

DSH 的 skill 分散在项目目录、用户目录、插件包和运行时注册表里。这个插件把它们收进一个整页界面：列表负责找，右侧负责改，保存前确认写入哪个文件；官方和插件 skill 保持只读，避免升级时被覆盖。

## 来源与优先级

选中项目时，同名 skill 只保留优先级最高的一条；被覆盖的不会出现在该项目的可用列表里。没有选择项目时展示全部候选，方便排查覆盖关系。

| 顺序 | 来源 | rank |
| --- | --- | --- |
| 1 | 项目 `.dsh/skills` | 100 |
| 2 | 项目 `.agents/skills` | 200 |
| 3 | 自定义目录 | 300 |
| 4 | 用户 `~/.dsh/skills`（跳过 `.system`） | 400 |
| 5 | 用户 `~/.agents/skills` | 500 |
| 6 | 插件 / 随包 / 运行时 | 600 |

这个顺序与 DSH 文件系统 provider 的默认 rank 一致。项目视图是本插件根据本地目录和注册表计算的**管理视图**，不是某个 Agent preset 的实时运行结果；preset 额外注入的运行时 skill 会以运行时条目出现。项目列表来自 DSH 的 workspace registry，不会扫描任意目录。

## 权限与安全

### 读取

- 项目：`<project>/.dsh/skills`、`<project>/.agents/skills`
- 用户：`~/.dsh/skills`（跳过 `.system`）、`~/.agents/skills`
- 已安装插件包里的 `skills/`、`own-skills/`
- `ctx.skills` 注册表中的运行时 skill

### 写入

只允许写以下根目录里的自建 skill：

- `<project>/.dsh/skills`
- `<project>/.agents/skills`
- `~/.dsh/skills`
- `~/.agents/skills`

官方和插件提供的 skill 一律只读；要修改，先「复制为自建」。写入使用临时文件 + rename，保存前检查文件 `mtime`。如果文件在编辑器打开后被外部修改，会提示「重新加载 / 覆盖保存」，不会静默覆盖。

「打开文件」通过 Host 的 `/raw` 接口读取当前条目的完整文件；弹窗里的「用默认应用打开」只调用固定的系统命令（macOS `open`、Windows `explorer.exe`、Linux `xdg-open`），不经过 shell，也不接受列表外的路径。

### 不会做的事

- 不执行 skill，也不为用户内容启动 shell 命令；Host 侧不访问网络
- 不读取凭据或 Session 内容
- 不修改 DSH 安装目录，也不修改插件包里的 skill
- 正文预览在浏览器本地渲染；如果 skill 正文包含远程图片，浏览器会按 Markdown 原文直接加载
- 相对路径图片暂不解析，会显示 alt 文本

## 配置

没有配置字段。`package.json` 的 `dsh.bundle.patch` 指向 `cordis.patch.yml`，这个包因此可以作为 DSH bundle 安装；该文件只插入一行：

```yaml
- insert:
    - id: dsh-skill-cabinet
      name: dsh-skill-cabinet
```

如果要按 `id` 覆盖这一行，注意 patch 会整行替换 `config`，不会深合并。

## 兼容性

| 项目 | 值 |
| --- | --- |
| DSH | `^0.3.0-rc.5`（`engines.dsh`） |
| 组成 | Host + Client |
| Client 平台 | `web` |
| 已验证环境 | macOS Desktop，DSH `0.3.0-rc.5` |
| Cordis peer | `~4.2.1` |

Host 改动需要重启 DSH；Client 改动通常刷新页面或等 HMR。升级 DSH 后，确认当前版本是否在 `engines.dsh` 范围内、Cordis peer 是否仍匹配，并重新构建验证；跨越不兼容的版本线时先更新本表。

## 排错

| 症状 | 原因 | 修复 |
| --- | --- | --- |
| 左侧栏没有 Skills | 插件未安装、被禁用，或 Client 没有刷新 | 用 `dsh --profile <profile> --dump-config` 确认插件行；在插件管理器启用 bundle；刷新页面或重启 |
| DSH 升级后入口消失 | `engines.dsh` 的 SemVer 范围不包含运行时版本，profile 会跳过整个 bundle | 按新版本更新范围与 peer 依赖，重新构建并验证；在插件管理里关闭再启用，或重启 DSH |
| 页面能开但列表为空 | 当前 profile 没有 skill provider，或目录不存在 | 在项目里创建 `.dsh/skills/<name>/SKILL.md` 后刷新 |
| 项目选择器里没有某个项目 | 项目未注册为 DSH workspace | 先在 DSH 里打开一次该目录 |
| 工作区 ⋯ 菜单没有 Skills | 当前组合没有挂载 context menu 服务，或 Client 没有刷新 | 确认 profile 包含 `@deepseek-ai/dsh-client-ui-context-menu`；刷新页面 |
| 保存按钮不可点 | skill 是官方 / 插件只读，或没有未保存修改 | 只读 skill 先「复制为自建」 |
| 保存报「目标已存在」 | 同名目录或同名 `.md` 已存在 | 换一个 kebab-case 名称 |
| 保存提示冲突 | 编辑期间文件被外部修改 | 重新加载，或确认后用「覆盖保存」 |
| 名称输入被拒绝 | 名称不是 kebab-case | 只用小写字母、数字和连字符 |
| 正文没有「编辑 / 预览」开关 | 当前 DSH 版本没有可用的 `MarkdownText` 模块，已退回纯文本编辑 | 升级到兼容版本 |
| 预览里的相对图片不显示 | 相对路径图片没有经过 Host 文件路由 | 目前显示 alt 文本；远程图片可直接显示 |

## 开发

在插件仓库根目录执行：

```sh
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

发布前检查打包内容：

```sh
pnpm pack --dry-run
```

`files` 应包含 `lib`、`cordis.patch.yml`、`locale/*.json`、`icon.svg`、`README.md` 和 `LICENSE`。

## 许可证

MIT，见 [LICENSE](./LICENSE)。
