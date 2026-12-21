window.__ModuleLoader__.load({
  id: 'dsh-skill-cabinet',
  factory: (require) => {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React
    // DSH 0.2.3-alpha.2 turned ui-primitives into an `immediately` dynamic
    // package and made `<package>/client` its recommended specifier. The
    // package root keeps answering as a compatibility alias, so try the
    // current spelling first and fall back for older hosts.
    const clientPrimitives = (() => {
      for (const specifier of [
        '@deepseek-ai/dsh-client-ui-primitives/client',
        '@deepseek-ai/dsh-client-ui-primitives',
      ]) {
        try {
          const loaded = require(specifier)
          if (loaded !== null && loaded !== undefined) return loaded
        } catch {
          // Try the next spelling.
        }
      }
      return null
    })()
    const MarkdownText =
      clientPrimitives !== null && clientPrimitives.MarkdownText
        ? clientPrimitives.MarkdownText
        : null

    const NS = 'skill-cabinet'
    const PANEL_ID = 'skill-cabinet'
    const API = '/api/dsh-skill-cabinet'
    const LS_COLLAPSED = 'dsh-skill-cabinet:collapsed'
    const LS_WIDTH = 'dsh-skill-cabinet:left-width'
    const DEFAULT_WIDTH = 360
    const MIN_WIDTH = 280
    const MAX_WIDTH = 560

    const STRINGS = {
      zh: {
        'panel.label': 'Skills',
        'title': 'Skills',
        'subtitle.all': '{n} 个 skill，来自全局、插件和项目',
        'subtitle.project': '{n} 个可用 skill · {project}',
        'search.placeholder': '搜索 name、description 或路径',
        'search.clear': '清空搜索',
        'new': '新建 Skill',
        'project.label': '项目',
        'project.all': '全部项目',
        'group.global': '全局',
        'group.plugin': '插件',
        'group.project': '项目',
        'badge.official': '官方',
        'badge.readonly': '只读',
        'badge.invalid': '待修复',
        'badge.missing': '缺少描述',
        'empty.title': '还没有 skill',
        'empty.body': '在项目里创建一个，或从插件 skill 复制一份。',
        'empty.search': '没有匹配的 skill',
        'empty.searchBody': '试试别的关键词，或清空搜索。',
        'empty.project': '这个项目没有可用的 skill',
        'empty.projectBody': '切换项目，或创建一个新的项目 skill。',
        'detail.empty': '从左侧选择一个 skill',
        'detail.emptyBody': '查看描述、路径和正文；自建 skill 可以在这里编辑。',
        'detail.loading': '正在读取 skill…',
        'detail.failed': '读取失败',
        'detail.retry': '重试',
        'field.name': 'Name',
        'field.description': 'Description',
        'field.content': 'Content',
        'field.nameHint': '名称即目录名，使用 kebab-case。',
        'field.contentHint': '只编辑正文；保存时与 frontmatter 合并。',
        'view.label': '正文视图',
        'view.edit': '编辑',
        'view.source': '源码',
        'view.preview': '预览',
        'view.unsupported': '当前 DSH 版本不支持 Markdown 预览',
        'view.empty': '还没有正文',
        'md.copy': '复制',
        'md.copied': '已复制',
        'md.code': '代码',
        'md.wrap': '自动换行',
        'md.unwrap': '取消自动换行',
        'md.footnotes': '脚注',
        'readonly.title': '这个 skill 由插件提供',
        'readonly.body': '升级插件时会覆盖它。需要修改时，先复制为自建。',
        'readonly.copy': '复制为自建',
        'status.saved': '已保存',
        'status.saving': '保存中…',
        'status.dirty': '未保存 · {n} 处修改',
        'action.reset': '撤销',
        'action.save': '保存',
        'action.openFile': '打开文件',
        'open.title': '原文档',
        'open.dirty': '当前有未保存的修改；这里显示磁盘上的版本。',
        'open.copy': '复制内容',
        'open.copied': '原文档已复制',
        'open.copyFailed': '复制失败',
        'open.external': '用默认应用打开',
        'open.opening': '正在打开…',
        'open.loading': '读取中…',
        'open.launched': '已交给系统打开',
        'open.empty': '这个文件是空的',
        'save.title': '确认保存修改？',
        'save.body': '将写入以下文件：',
        'save.changes': '改动',
        'save.rename': '名称变了，目录会从 {old}/ 移到 {new}/。',
        'save.cancel': '取消',
        'save.confirm': '确认保存',
        'discard.title': '放弃未保存的修改？',
        'discard.body': '当前修改还没有保存。继续切换会丢失这些修改。',
        'discard.keep': '继续编辑',
        'discard.leave': '放弃修改',
        'conflict.title': '文件已被外部修改',
        'conflict.body': '保存前检测到文件在磁盘上发生了变化。重新加载会丢弃你的修改；覆盖保存会用当前编辑内容覆盖磁盘文件。',
        'conflict.reload': '重新加载',
        'conflict.overwrite': '覆盖保存',
        'create.title': '新建 Skill',
        'create.name': '名称',
        'create.description': '描述',
        'create.content': '正文',
        'create.location': '位置',
        'create.global': '全局 · ~/.dsh/skills',
        'create.project': '项目 · {project}',
        'create.cancel': '取消',
        'create.submit': '创建',
        'create.creating': '创建中…',
        'create.success': '已创建',
        'copy.title': '复制为自建',
        'copy.body': '复制一份到可编辑的目录；原插件 skill 不受影响。',
        'copy.name': '新名称',
        'copy.location': '位置',
        'copy.cancel': '取消',
        'copy.submit': '复制',
        'copy.copying': '复制中…',
        'copy.success': '已复制',
        'error.name': '名称必须是 kebab-case：小写字母、数字和连字符',
        'toast.reset': '已撤销修改',
        'toast.saved': '已保存',
        'menu.open': 'Skills',
        'source.global': '全局',
        'source.project': '项目',
        'source.plugin': '插件',
        'path.copy': '复制路径',
        'path.copied': '路径已复制',
        'path.copyFailed': '复制失败',
        'splitter.label': '调整列表宽度',
        'modal.close': '关闭',
        'runtime.path': '运行时 skill · 没有文件路径',
      },
      en: {
        'panel.label': 'Skills',
        'title': 'Skills',
        'subtitle.all': '{n} skills from global, plugins, and projects',
        'subtitle.project': '{n} available skills · {project}',
        'search.placeholder': 'Search name, description, or path',
        'search.clear': 'Clear search',
        'new': 'New Skill',
        'project.label': 'Project',
        'project.all': 'All projects',
        'group.global': 'Global',
        'group.plugin': 'Plugins',
        'group.project': 'Projects',
        'badge.official': 'Official',
        'badge.readonly': 'Read-only',
        'badge.invalid': 'Needs fix',
        'badge.missing': 'Missing description',
        'empty.title': 'No skills yet',
        'empty.body': 'Create one in a project, or copy a plugin skill.',
        'empty.search': 'No matching skills',
        'empty.searchBody': 'Try another keyword, or clear the search.',
        'empty.project': 'No usable skills in this project',
        'empty.projectBody': 'Switch projects, or create a project skill.',
        'detail.empty': 'Choose a skill on the left',
        'detail.emptyBody': 'See its description, path, and body; self-built skills are editable here.',
        'detail.loading': 'Reading skill…',
        'detail.failed': 'Could not read this skill',
        'detail.retry': 'Retry',
        'field.name': 'Name',
        'field.description': 'Description',
        'field.content': 'Content',
        'field.nameHint': 'The name is the directory name; use kebab-case.',
        'field.contentHint': 'Edit the body only; the frontmatter is merged on save.',
        'view.label': 'Content view',
        'view.edit': 'Edit',
        'view.source': 'Source',
        'view.preview': 'Preview',
        'view.unsupported': 'Markdown preview is unavailable in this DSH version',
        'view.empty': 'No content yet',
        'md.copy': 'Copy',
        'md.copied': 'Copied',
        'md.code': 'Code',
        'md.wrap': 'Wrap',
        'md.unwrap': 'Unwrap',
        'md.footnotes': 'Footnotes',
        'readonly.title': 'This skill comes from a plugin',
        'readonly.body': 'A plugin upgrade overwrites it. Copy it to a self-built skill before editing.',
        'readonly.copy': 'Copy as self-built',
        'status.saved': 'Saved',
        'status.saving': 'Saving…',
        'status.dirty': 'Unsaved · {n} changes',
        'action.reset': 'Reset',
        'action.save': 'Save',
        'action.openFile': 'Open file',
        'open.title': 'Original file',
        'open.dirty': 'You have unsaved changes; this is the version on disk.',
        'open.copy': 'Copy contents',
        'open.copied': 'Original file copied',
        'open.copyFailed': 'Could not copy',
        'open.external': 'Open in default app',
        'open.opening': 'Opening…',
        'open.loading': 'Reading…',
        'open.launched': 'Handed to the system',
        'open.empty': 'This file is empty',
        'save.title': 'Save these changes?',
        'save.body': 'The following file will be written:',
        'save.changes': 'Changes',
        'save.rename': 'The directory will move from {old}/ to {new}/.',
        'save.cancel': 'Cancel',
        'save.confirm': 'Save',
        'discard.title': 'Discard unsaved changes?',
        'discard.body': 'This draft has not been saved. Switching now loses those changes.',
        'discard.keep': 'Keep editing',
        'discard.leave': 'Discard',
        'conflict.title': 'The file changed on disk',
        'conflict.body': 'The file changed after you opened it. Reloading loses your draft; overwriting writes your current editor contents to disk.',
        'conflict.reload': 'Reload',
        'conflict.overwrite': 'Overwrite',
        'create.title': 'New skill',
        'create.name': 'Name',
        'create.description': 'Description',
        'create.content': 'Content',
        'create.location': 'Location',
        'create.global': 'Global · ~/.dsh/skills',
        'create.project': 'Project · {project}',
        'create.cancel': 'Cancel',
        'create.submit': 'Create',
        'create.creating': 'Creating…',
        'create.success': 'Created',
        'copy.title': 'Copy as self-built',
        'copy.body': 'Copy this skill into an editable root; the plugin skill stays untouched.',
        'copy.name': 'New name',
        'copy.location': 'Location',
        'copy.cancel': 'Cancel',
        'copy.submit': 'Copy',
        'copy.copying': 'Copying…',
        'copy.success': 'Copied',
        'error.name': 'The name must be kebab-case: lowercase letters, digits, and hyphens',
        'toast.reset': 'Changes reset',
        'toast.saved': 'Saved',
        'menu.open': 'Skills',
        'source.global': 'Global',
        'source.project': 'Project',
        'source.plugin': 'Plugin',
        'path.copy': 'Copy path',
        'path.copied': 'Path copied',
        'path.copyFailed': 'Could not copy',
        'splitter.label': 'Resize the list',
        'modal.close': 'Close',
        'runtime.path': 'Runtime skill · no file path',
      },
    }

    function translate(locale, key, vars) {
      const dict = STRINGS[locale] || STRINGS.zh
      const template = dict[key] ?? STRINGS.zh[key] ?? key
      if (vars === undefined) return template
      return template.replace(/\{(\w+)\}/g, (_, name) => {
        const value = vars[name]
        return value === undefined || value === null ? '' : String(value)
      })
    }

    function fallbackT(key, vars) {
      return translate('zh', key, vars)
    }

    const CSS = `
.sks-theme {
  --sks-bg: var(--dsw-alias-bg-base, #f5f2eb);
  --sks-surface: var(--dsw-alias-bg-layer-1, #fffdf8);
  --sks-surface-2: var(--dsw-alias-bg-layer-2, #f4f1ea);
  --sks-overlay: var(--dsw-alias-bg-overlay, #fffdf8);
  --sks-border: var(--dsw-alias-border-l1, #e4ded2);
  --sks-border-strong: var(--dsw-alias-border-l2, #d2ccc0);
  --sks-text: var(--dsw-alias-label-primary, #1b1b20);
  --sks-muted: var(--dsw-alias-label-secondary, #77736a);
  --sks-accent: var(--dsw-alias-brand-primary, #4c4bd4);
  --sks-warn: var(--dsw-alias-state-warn-primary, #b45309);
  --sks-error: var(--dsw-alias-state-error-primary, #d92d20);
  --sks-success: var(--dsw-alias-state-success-primary, #15803d);
  --sks-font: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --sks-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
}
.sks-root {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--sks-bg);
  color: var(--sks-text);
  font-family: var(--sks-font);
  font-size: 13px;
  line-height: 1.45;
  overflow: hidden;
}
.sks-root *, .sks-modal-overlay *, .sks-toast * { box-sizing: border-box; }
.sks-header { padding: 20px 24px 14px; border-bottom: 1px solid var(--sks-border); background: var(--sks-bg); }
.sks-head-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; flex-wrap: wrap; }
.sks-heading { min-width: 180px; }
.sks-title { margin: 0; font-size: 24px; line-height: 30px; font-weight: 650; letter-spacing: -0.01em; }
.sks-subtitle { margin: 3px 0 0; color: var(--sks-muted); font-size: 12px; line-height: 18px; }
.sks-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sks-select-wrap { display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 4px 0 9px; border: 1px solid var(--sks-border); border-radius: 8px; background: var(--sks-surface); color: var(--sks-muted); }
.sks-select-label { font-size: 11px; white-space: nowrap; }
.sks-select { max-width: 190px; height: 26px; border: 0; outline: 0; background: transparent; color: var(--sks-text); font: inherit; font-size: 12px; cursor: pointer; }
.sks-select option { color: #1b1b20; background: #fffdf8; }
.sks-search { display: flex; align-items: center; gap: 6px; width: 250px; height: 30px; padding: 0 8px; border: 1px solid var(--sks-border); border-radius: 8px; background: var(--sks-surface); color: var(--sks-muted); }
.sks-search:focus-within, .sks-select-wrap:focus-within { border-color: var(--sks-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--sks-accent) 16%, transparent); }
.sks-search input { flex: 1; min-width: 0; height: 26px; border: 0; outline: 0; background: transparent; color: var(--sks-text); font: inherit; font-size: 12px; }
.sks-search input::placeholder { color: var(--sks-muted); }
.sks-search input::-webkit-search-cancel-button,
.sks-search input::-webkit-search-decoration { display: none; }
.sks-search-clear, .sks-icon-btn { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--sks-muted); cursor: pointer; }
.sks-search-clear:hover, .sks-icon-btn:hover { background: var(--sks-surface-2); color: var(--sks-text); }
.sks-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 30px; padding: 0 11px; border: 1px solid var(--sks-border-strong); border-radius: 8px; background: var(--sks-surface); color: var(--sks-text); font: inherit; font-size: 12px; font-weight: 550; white-space: nowrap; cursor: pointer; transition: background-color .12s ease, border-color .12s ease, opacity .12s ease; }
.sks-btn:hover:not(:disabled) { background: var(--sks-surface-2); }
.sks-btn:disabled { opacity: .45; cursor: default; }
.sks-btn-primary { border-color: transparent; background: var(--sks-accent); color: #fff; }
.sks-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--sks-accent) 86%, #000); }
.sks-btn-ghost { border-color: transparent; background: transparent; color: var(--sks-muted); }
.sks-btn-ghost:hover:not(:disabled) { color: var(--sks-text); background: var(--sks-surface-2); }
.sks-btn-danger { border-color: transparent; background: var(--sks-error); color: #fff; }
.sks-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--sks-error) 86%, #000); }
.sks-body { display: flex; flex: 1; min-height: 0; }
.sks-list-pane { flex: 0 0 auto; min-width: 0; display: flex; flex-direction: column; background: var(--sks-surface); overflow: hidden; }
.sks-list-scroll { flex: 1; min-height: 0; overflow: auto; padding: 7px 0 14px; scrollbar-width: thin; overscroll-behavior: contain; }
.sks-group-head { display: flex; align-items: center; gap: 5px; width: 100%; height: 29px; padding: 0 10px; border: 0; background: transparent; color: var(--sks-muted); font: inherit; font-size: 11px; font-weight: 650; text-align: left; white-space: nowrap; cursor: pointer; }
.sks-group-head:hover { background: var(--sks-surface-2); color: var(--sks-text); }
.sks-group-head-top { height: 32px; margin-top: 2px; color: var(--sks-text); font-size: 11px; letter-spacing: .01em; }
.sks-group-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.sks-group-count { flex: none; color: var(--sks-muted); font-variant-numeric: tabular-nums; font-size: 10px; font-weight: 550; }
.sks-chevron { flex: none; color: var(--sks-muted); transition: transform .12s ease; }
.sks-skill-row { display: flex; align-items: flex-start; gap: 7px; width: calc(100% - 12px); margin: 2px 6px; padding: 8px 9px 8px 10px; border: 0; border-radius: 8px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.sks-skill-row:hover { background: var(--sks-surface-2); }
.sks-skill-row.is-selected { background: color-mix(in srgb, var(--sks-accent) 10%, transparent); box-shadow: inset 2px 0 0 var(--sks-accent); }
.sks-skill-row.is-selected .sks-skill-name { color: var(--sks-accent); }
.sks-skill-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sks-skill-name { font-size: 13px; line-height: 18px; font-weight: 600; color: var(--sks-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sks-skill-desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; color: var(--sks-muted); font-size: 11.5px; line-height: 16px; word-break: break-word; }
.sks-skill-flags { display: inline-flex; align-items: center; gap: 3px; flex: none; padding-top: 1px; color: var(--sks-muted); }
.sks-dot-warn { width: 6px; height: 6px; border-radius: 50%; background: var(--sks-warn); }
.sks-badge { display: inline-flex; align-items: center; gap: 3px; height: 18px; padding: 0 6px; border: 1px solid var(--sks-border); border-radius: 5px; background: var(--sks-surface-2); color: var(--sks-muted); font-size: 10px; line-height: 1; white-space: nowrap; }
.sks-badge-official { border-color: color-mix(in srgb, var(--sks-accent) 34%, var(--sks-border)); background: color-mix(in srgb, var(--sks-accent) 8%, transparent); color: var(--sks-accent); }
.sks-badge-readonly { border-color: var(--sks-border); color: var(--sks-muted); }
.sks-badge-warn { border-color: color-mix(in srgb, var(--sks-warn) 40%, var(--sks-border)); background: color-mix(in srgb, var(--sks-warn) 8%, transparent); color: var(--sks-warn); }
.sks-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; min-height: 220px; padding: 28px 24px; text-align: center; color: var(--sks-muted); }
.sks-empty-icon { display: flex; align-items: center; justify-content: center; width: 42px; height: 42px; margin-bottom: 3px; border: 1px solid var(--sks-border); border-radius: 12px; background: var(--sks-surface); color: var(--sks-accent); }
.sks-empty h2 { margin: 0; color: var(--sks-text); font-size: 14px; font-weight: 600; }
.sks-empty p { max-width: 300px; margin: 0; font-size: 12px; line-height: 18px; }
.sks-empty .sks-btn { margin-top: 7px; }
.sks-splitter { position: relative; flex: 0 0 7px; cursor: col-resize; touch-action: none; outline: none; }
.sks-splitter::after { content: ""; position: absolute; top: 0; bottom: 0; left: 3px; width: 1px; background: var(--sks-border); }
.sks-splitter:hover::after, .sks-splitter:focus-visible::after { left: 2px; width: 2px; background: var(--sks-accent); }
.sks-splitter-grip { position: absolute; top: 50%; left: 1px; width: 5px; height: 30px; margin-top: -15px; border-radius: 4px; background: transparent; }
.sks-splitter:hover .sks-splitter-grip { background: color-mix(in srgb, var(--sks-accent) 18%, transparent); }
.sks-editor-pane { flex: 1; min-width: 0; display: flex; flex-direction: column; background: var(--sks-bg); }
.sks-detail-head { padding: 16px 24px 12px; border-bottom: 1px solid var(--sks-border); background: var(--sks-surface); }
.sks-detail-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.sks-detail-actions { display: flex; align-items: center; justify-content: flex-end; gap: 7px; flex: none; flex-wrap: wrap; }
.sks-detail-title { margin: 0; font-size: 19px; line-height: 25px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sks-detail-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 7px; }
.sks-path-row { display: flex; align-items: center; gap: 6px; min-width: 0; margin-top: 8px; }
.sks-path { min-width: 0; max-width: 100%; padding: 2px 6px; border: 1px solid var(--sks-border); border-radius: 5px; background: var(--sks-surface-2); color: var(--sks-muted); font-family: var(--sks-mono); font-size: 10.5px; line-height: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sks-editor-scroll { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: auto; padding: 16px 24px 20px; scrollbar-width: thin; }
.sks-field { margin-bottom: 15px; flex: none; }
.sks-field-grow { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.sks-field-grow .sks-label-row { flex: none; }
.sks-field:last-child { margin-bottom: 0; }
.sks-label-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 5px; }
.sks-label-row.has-extra { align-items: center; }
.sks-label-side { display: flex; align-items: center; justify-content: flex-end; gap: 8px; min-width: 0; flex-wrap: wrap; }
.sks-label { color: var(--sks-muted); font-size: 11px; font-weight: 600; letter-spacing: .02em; }
.sks-hint { color: var(--sks-muted); font-size: 10.5px; line-height: 15px; }
.sks-view-switch { position: relative; display: inline-flex; align-items: center; align-self: center; flex: none; width: 104px; padding: 2px; border: 1px solid var(--sks-border); border-radius: 999px; background: var(--sks-surface-2); }
.sks-view-thumb { position: absolute; top: 2px; left: 2px; width: calc(50% - 2px); height: calc(100% - 4px); border-radius: 999px; background: var(--sks-surface); box-shadow: 0 1px 2px rgba(0,0,0,.12); pointer-events: none; transition: transform .16s ease; }
.sks-view-switch.is-preview .sks-view-thumb { transform: translateX(100%); }
.sks-view-switch button { position: relative; z-index: 1; flex: 1 1 0; min-width: 0; height: 18px; padding: 0; border: 0; border-radius: 999px; background: transparent; color: var(--sks-muted); font: inherit; font-size: 10.5px; font-weight: 550; line-height: 18px; cursor: pointer; }
.sks-view-switch button[aria-pressed="true"] { color: var(--sks-text); font-weight: 600; }
.sks-view-switch button:hover { color: var(--sks-text); }
.sks-view-switch button:focus-visible { outline: 2px solid var(--sks-accent); outline-offset: 1px; }
.sks-input, .sks-textarea { width: 100%; border: 1px solid var(--sks-border); border-radius: 8px; background: var(--sks-surface); color: var(--sks-text); font: inherit; font-size: 12.5px; line-height: 19px; padding: 8px 10px; outline: none; }
.sks-input:focus, .sks-textarea:focus { border-color: var(--sks-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--sks-accent) 14%, transparent); }
.sks-input[readonly], .sks-textarea[readonly] { color: var(--sks-muted); background: var(--sks-surface-2); }
.sks-textarea { resize: vertical; min-height: 64px; }
.sks-content-input { flex: 1 1 auto; min-height: 320px; resize: none; font-family: var(--sks-mono); font-size: 12px; line-height: 19px; tab-size: 2; white-space: pre; }
.sks-content-preview { flex: 1 1 auto; min-height: 320px; overflow: auto; padding: 14px 16px; border: 1px solid var(--sks-border); border-radius: 8px; background: var(--sks-surface); scrollbar-width: thin; }
.sks-content-preview-empty { display: flex; align-items: center; justify-content: center; color: var(--sks-muted); font-size: 12px; }
.sks-readonly { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 15px; padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--sks-warn) 35%, var(--sks-border)); border-radius: 8px; background: color-mix(in srgb, var(--sks-warn) 7%, transparent); }
.sks-readonly strong { display: block; margin-bottom: 2px; font-size: 12px; color: var(--sks-text); }
.sks-readonly p { margin: 0; color: var(--sks-muted); font-size: 11.5px; line-height: 17px; }
.sks-readonly .sks-btn { flex: none; }
.sks-editor-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 18px; border-top: 1px solid var(--sks-border); background: var(--sks-surface); }
.sks-status { min-width: 0; color: var(--sks-muted); font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sks-status.is-dirty { color: var(--sks-warn); }
.sks-foot-actions { display: flex; align-items: center; gap: 7px; flex: none; }
.sks-detail-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; padding: 30px; text-align: center; color: var(--sks-muted); }
.sks-detail-empty h2 { margin: 0; color: var(--sks-text); font-size: 15px; font-weight: 600; }
.sks-detail-empty p { max-width: 340px; margin: 0; font-size: 12px; line-height: 18px; }
.sks-loading { display: flex; flex-direction: column; gap: 8px; padding: 18px 20px; color: var(--sks-muted); font-size: 12px; }
.sks-skeleton-row { height: 44px; border-radius: 8px; background: linear-gradient(90deg, var(--sks-surface-2), var(--sks-surface), var(--sks-surface-2)); background-size: 200% 100%; animation: sks-shimmer 1.2s linear infinite; }
@keyframes sks-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.sks-error { margin: 16px 20px; padding: 12px; border: 1px solid color-mix(in srgb, var(--sks-error) 35%, var(--sks-border)); border-radius: 8px; background: color-mix(in srgb, var(--sks-error) 6%, transparent); color: var(--sks-error); font-size: 12px; line-height: 18px; }
.sks-modal-overlay { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgba(0,0,0,.36); }
.sks-modal { width: min(520px, 100%); max-height: min(86vh, 760px); display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--sks-border); border-radius: 14px; background: var(--sks-overlay); color: var(--sks-text); box-shadow: 0 22px 70px rgba(0,0,0,.25); }
.sks-modal-wide { width: min(620px, 100%); }
.sks-modal-doc { width: min(860px, 100%); }
.sks-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 16px 18px 12px; border-bottom: 1px solid var(--sks-border); }
.sks-modal-title { margin: 0; font-size: 16px; line-height: 22px; font-weight: 650; }
.sks-modal-sub { margin: 3px 0 0; color: var(--sks-muted); font-size: 11.5px; line-height: 17px; }
.sks-modal-body { overflow: auto; padding: 15px 18px; }
.sks-modal-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 11px 18px; border-top: 1px solid var(--sks-border); background: var(--sks-surface); }
.sks-form { display: flex; flex-direction: column; gap: 12px; }
.sks-form-error { margin: 0; color: var(--sks-error); font-size: 11.5px; line-height: 17px; }
.sks-note { margin: 0 0 10px; color: var(--sks-muted); font-size: 12px; line-height: 18px; }
.sks-modal-path { margin: 0 0 12px; padding: 7px 9px; border: 1px solid var(--sks-border); border-radius: 7px; background: var(--sks-surface-2); color: var(--sks-muted); font-family: var(--sks-mono); font-size: 10.5px; line-height: 16px; word-break: break-all; }
.sks-raw { margin: 0; max-height: min(60vh, 620px); overflow: auto; padding: 14px 16px; border: 1px solid var(--sks-border); border-radius: 9px; background: var(--sks-surface-2); color: var(--sks-text); font-family: var(--sks-mono); font-size: 12px; line-height: 19px; white-space: pre-wrap; word-break: break-word; }
.sks-change-list { display: flex; flex-wrap: wrap; gap: 5px; margin: 0 0 10px; }
.sks-change-chip { padding: 2px 7px; border: 1px solid var(--sks-border); border-radius: 5px; background: var(--sks-surface-2); color: var(--sks-text); font-size: 10.5px; }
.sks-warn-box { margin: 10px 0 0; padding: 8px 10px; border: 1px solid color-mix(in srgb, var(--sks-warn) 32%, var(--sks-border)); border-radius: 7px; background: color-mix(in srgb, var(--sks-warn) 7%, transparent); color: var(--sks-warn); font-size: 11.5px; line-height: 17px; }
.sks-toast { position: fixed; right: 20px; bottom: 20px; z-index: 1200; max-width: min(420px, calc(100vw - 40px)); padding: 10px 14px; border: 1px solid var(--sks-border); border-radius: 10px; background: var(--sks-overlay); color: var(--sks-text); box-shadow: 0 10px 34px rgba(0,0,0,.18); font-size: 12px; line-height: 18px; }
.sks-toast-ok { border-color: color-mix(in srgb, var(--sks-success) 40%, var(--sks-border)); }
.sks-toast-err { border-color: color-mix(in srgb, var(--sks-error) 45%, var(--sks-border)); color: var(--sks-error); }
.sks-toast-info { border-color: var(--sks-border-strong); }
.sks-btn:focus-visible, .sks-icon-btn:focus-visible, .sks-skill-row:focus-visible, .sks-group-head:focus-visible, .sks-input:focus-visible, .sks-textarea:focus-visible, .sks-content-preview:focus-visible, .sks-splitter:focus-visible { outline: 2px solid var(--sks-accent); outline-offset: 1px; }
@media (max-width: 860px) {
  .sks-header { padding: 16px 18px 12px; }
  .sks-head-top { flex-direction: column; align-items: stretch; gap: 11px; }
  .sks-head-actions { width: 100%; }
  .sks-search { flex: 1; width: auto; min-width: 180px; }
  .sks-select-wrap { max-width: 100%; }
  .sks-select { max-width: 150px; }
  .sks-title { font-size: 22px; line-height: 28px; }
  .sks-detail-head { padding: 14px 18px 10px; }
  .sks-detail-title-row { flex-wrap: wrap; }
  .sks-detail-actions { width: 100%; justify-content: flex-start; }
  .sks-editor-scroll { padding: 14px 18px 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .sks-skeleton-row { animation: none; }
  .sks-chevron { transition: none; }
  .sks-view-thumb { transition: none; }
}
`

    function installStyles() {
      const tag = document.createElement('style')
      tag.dataset.plugin = 'dsh-skill-cabinet'
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => tag.remove()
    }

    function api(path, options) {
      const request = options || {}
      const headers = {
        accept: 'application/json',
        ...(request.body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(request.headers || {}),
      }
      return fetch(`${API}/${path}`, { ...request, headers }).then(async (response) => {
        let body = null
        try {
          body = await response.json()
        } catch {
          body = null
        }
        if (!response.ok || (body !== null && body.ok === false)) {
          const error = new Error(
            body !== null && typeof body.message === 'string'
              ? body.message
              : `HTTP ${response.status}`,
          )
          error.status = response.status
          error.body = body
          throw error
        }
        return body
      })
    }

    function readCollapsed() {
      try {
        const value = JSON.parse(localStorage.getItem(LS_COLLAPSED) || '{}')
        return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {}
      } catch {
        return {}
      }
    }

    function readWidth() {
      try {
        const value = Number(localStorage.getItem(LS_WIDTH))
        if (!Number.isFinite(value)) return DEFAULT_WIDTH
        return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, value))
      } catch {
        return DEFAULT_WIDTH
      }
    }

    function projectPath(catalog, projectId) {
      if (catalog === null || catalog === undefined || projectId === '') return ''
      const workspace = (catalog.workspaces || []).find((candidate) => candidate.id === projectId)
      return workspace === undefined ? '' : workspace.path
    }

    function projectTitle(catalog, projectId) {
      if (catalog === null || catalog === undefined || projectId === '') return ''
      const workspace = (catalog.workspaces || []).find((candidate) => candidate.id === projectId)
      return workspace === undefined ? projectId : workspace.title
    }

    function compareSkill(left, right) {
      if (left.rank !== right.rank) return left.rank - right.rank
      return String(left.name).localeCompare(String(right.name))
    }

    function buildGroups(skills, workspaces, selectedProjectId, t) {
      const globalSkills = skills.filter((skill) => skill.scope === 'global').sort(compareSkill)
      const pluginSkills = skills.filter((skill) => skill.scope === 'plugin')
      const projectSkills = skills.filter((skill) => skill.scope === 'project')

      const pluginMap = new Map()
      for (const skill of pluginSkills) {
        const key = skill.pluginName || 'DSH 内置'
        if (!pluginMap.has(key)) {
          pluginMap.set(key, {
            kind: 'subgroup',
            key: `plugin:${key}`,
            title: key,
            official: skill.official === true,
            count: 0,
            children: [],
          })
        }
        const group = pluginMap.get(key)
        group.count += 1
        group.children.push({ kind: 'skill', key: skill.id, skill })
      }
      const pluginGroups = [...pluginMap.values()]
        .map((group) => ({
          ...group,
          children: group.children.sort((left, right) => compareSkill(left.skill, right.skill)),
        }))
        .sort((left, right) => {
          if (left.official !== right.official) return left.official ? -1 : 1
          return left.title.localeCompare(right.title)
        })

      const projectMap = new Map()
      for (const skill of projectSkills) {
        const key = skill.projectId || 'unknown'
        if (!projectMap.has(key)) {
          projectMap.set(key, {
            kind: 'subgroup',
            key: `project:${key}`,
            title: skill.projectName || key,
            official: false,
            count: 0,
            children: [],
          })
        }
        const group = projectMap.get(key)
        group.count += 1
        group.children.push({ kind: 'skill', key: skill.id, skill })
      }
      const workspaceOrder = new Map((workspaces || []).map((workspace, index) => [workspace.id, index]))
      const projectGroups = [...projectMap.values()]
        .map((group) => ({
          ...group,
          children: group.children.sort((left, right) => compareSkill(left.skill, right.skill)),
        }))
        .sort(
          (left, right) =>
            (workspaceOrder.get(left.key.slice('project:'.length)) ?? 999) -
            (workspaceOrder.get(right.key.slice('project:'.length)) ?? 999),
        )

      const groups = []
      const globalGroup =
        globalSkills.length === 0
          ? null
          : {
              kind: 'group',
              key: 'global',
              title: t('group.global'),
              count: globalSkills.length,
              children: globalSkills.map((skill) => ({ kind: 'skill', key: skill.id, skill })),
            }
      const pluginGroup =
        pluginGroups.length === 0
          ? null
          : {
              kind: 'group',
              key: 'plugin',
              title: t('group.plugin'),
              count: pluginSkills.length,
              children: pluginGroups,
            }
      const projectGroup =
        projectGroups.length === 0
          ? null
          : {
              kind: 'group',
              key: 'project',
              title: t('group.project'),
              count: projectSkills.length,
              children: projectGroups,
            }

      if (selectedProjectId !== '') {
        if (projectGroup !== null) groups.push(projectGroup)
        if (globalGroup !== null) groups.push(globalGroup)
        if (pluginGroup !== null) groups.push(pluginGroup)
      } else {
        if (globalGroup !== null) groups.push(globalGroup)
        if (pluginGroup !== null) groups.push(pluginGroup)
        if (projectGroup !== null) groups.push(projectGroup)
      }
      return groups
    }

    function flattenSkills(groups) {
      const result = []
      const walk = (nodes) => {
        for (const node of nodes || []) {
          if (node.kind === 'skill') result.push(node.skill)
          else if (node.children !== undefined) walk(node.children)
        }
      }
      walk(groups)
      return result
    }

    function skillDirectoryName(path, fallback) {
      if (typeof path !== 'string' || path === '') return fallback
      const parts = path.replace(/\\/g, '/').split('/')
      const last = parts[parts.length - 1] || ''
      if (last === 'SKILL.md') return parts[parts.length - 2] || fallback
      return last.replace(/\.md$/i, '') || fallback
    }

    function copyText(text) {
      if (navigator.clipboard !== undefined && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(text).then(
          () => true,
          () => fallbackCopy(text),
        )
      }
      return Promise.resolve(fallbackCopy(text))
    }

    function fallbackCopy(text) {
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand('copy')
        area.remove()
        return ok
      } catch {
        return false
      }
    }

    function ChevronIcon({ open, size = 11 }) {
      return h(
        'svg',
        {
          className: 'sks-chevron',
          width: size,
          height: size,
          viewBox: '0 0 16 16',
          fill: 'none',
          'aria-hidden': 'true',
          style: { transform: open ? 'rotate(90deg)' : 'rotate(0deg)' },
        },
        h('path', {
          d: 'M6 3.5L10.5 8 6 12.5',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )
    }

    function SearchIcon({ size = 14 }) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('circle', { cx: 7, cy: 7, r: 4.3, stroke: 'currentColor', strokeWidth: 1.5 }),
        h('path', {
          d: 'M10.2 10.2L13.5 13.5',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
        }),
      )
    }

    function PlusIcon({ size = 13 }) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: 'M8 3.2V12.8M3.2 8H12.8',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
        }),
      )
    }

    function CloseIcon({ size = 13 }) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: 'M4 4L12 12M12 4L4 12',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
        }),
      )
    }

    function LockIcon({ size = 11 }) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('rect', {
          x: 4,
          y: 7,
          width: 8,
          height: 6,
          rx: 1.5,
          stroke: 'currentColor',
          strokeWidth: 1.3,
        }),
        h('path', {
          d: 'M5.6 7V5.5a2.4 2.4 0 014.8 0V7',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
        }),
      )
    }

    function SparkIcon({ size = 26 }) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' },
        h('rect', {
          x: 4.5,
          y: 3.5,
          width: 11.5,
          height: 16,
          rx: 2.5,
          stroke: 'currentColor',
          strokeWidth: 1.5,
          opacity: 0.45,
        }),
        h('rect', {
          x: 8,
          y: 5.5,
          width: 11.5,
          height: 16,
          rx: 2.5,
          stroke: 'currentColor',
          strokeWidth: 1.5,
        }),
        h('path', {
          d: 'M11.5 10.5h5M11.5 14h5M11.5 17.5h3',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M18.2 2.3l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z',
          fill: 'currentColor',
        }),
      )
    }

    function PanelIcon({ size = 20, active = false }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': 'true',
          style: { color: active ? 'var(--dsw-alias-brand-primary)' : 'currentColor' },
        },
        h('rect', {
          x: 4.5,
          y: 3.5,
          width: 11.5,
          height: 16,
          rx: 2.5,
          stroke: 'currentColor',
          strokeWidth: 1.5,
          opacity: 0.45,
        }),
        h('rect', {
          x: 8,
          y: 5.5,
          width: 11.5,
          height: 16,
          rx: 2.5,
          stroke: 'currentColor',
          strokeWidth: 1.5,
        }),
        h('path', {
          d: 'M11.5 10.5h5M11.5 14h5M11.5 17.5h3',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M18.2 2.3l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z',
          fill: 'currentColor',
        }),
      )
    }

    function MenuIcon() {
      return h(PanelIcon, { size: 16 })
    }

    function Modal({ title, subtitle, children, footer, onClose, wide, doc }) {
      const dialogRef = useRef(null)
      const closeRef = useRef(onClose)
      closeRef.current = onClose
      useEffect(() => {
        const previous = document.activeElement
        const dialog = dialogRef.current
        if (dialog !== null) {
          const first = dialog.querySelector(
            'input, textarea, select, button, [href], [tabindex]:not([tabindex="-1"])',
          )
          if (first !== null && typeof first.focus === 'function') first.focus()
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            closeRef.current()
            return
          }
          if (event.key !== 'Tab' || dialog === null) return
          const items = [...dialog.querySelectorAll(
            'input, textarea, select, button, [href], [tabindex]:not([tabindex="-1"])',
          )].filter((item) => item.disabled !== true && item.offsetParent !== null)
          if (items.length === 0) return
          const first = items[0]
          const last = items[items.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          if (previous !== null && typeof previous.focus === 'function') previous.focus()
        }
      }, [])
      return ReactDOM.createPortal(
        h(
          'div',
          {
            className: 'sks-theme sks-modal-overlay',
            // DSH 0.2.2-rc.1+ only auto-excludes controls inside marked drag
            // rows. This full-page modal covers the header, so declare its own
            // no-drag region to keep clicks from dragging the Desktop window.
            'data-window-drag-exclude': true,
            onMouseDown: (event) => {
              if (event.target === event.currentTarget) onClose()
            },
          },
          h(
            'div',
            {
              ref: dialogRef,
              className: `sks-modal${wide === true ? ' sks-modal-wide' : ''}${doc === true ? ' sks-modal-doc' : ''}`,
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': title,
            },
            h(
              'div',
              { className: 'sks-modal-head' },
              h(
                'div',
                null,
                h('h2', { className: 'sks-modal-title' }, title),
                subtitle === undefined ? null : h('p', { className: 'sks-modal-sub' }, subtitle),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'sks-icon-btn',
                  onClick: onClose,
                  'aria-label': '关闭',
                  title: '关闭',
                },
                h(CloseIcon, { size: 13 }),
              ),
            ),
            h('div', { className: 'sks-modal-body' }, children),
            footer === undefined ? null : h('div', { className: 'sks-modal-foot' }, footer),
          ),
        ),
        document.body,
      )
    }

    function EmptyState({ title, body, action, icon }) {
      return h(
        'div',
        { className: 'sks-empty' },
        h('div', { className: 'sks-empty-icon' }, icon || h(SparkIcon, { size: 24 })),
        h('h2', null, title),
        body === undefined || body === '' ? null : h('p', null, body),
        action === undefined ? null : action,
      )
    }

    function Skeleton() {
      return h(
        'div',
        { className: 'sks-loading' },
        h('div', { className: 'sks-skeleton-row' }),
        h('div', { className: 'sks-skeleton-row' }),
        h('div', { className: 'sks-skeleton-row' }),
        h('div', { className: 'sks-skeleton-row' }),
      )
    }

    function buildMarkdownLabels(t) {
      return {
        code: {
          copyLabel: t('md.copy'),
          copiedLabel: t('md.copied'),
          toolbarLabels: {
            codeLabel: t('md.code'),
            wrapLabel: t('md.wrap'),
            unwrapLabel: t('md.unwrap'),
          },
        },
        footnotes: t('md.footnotes'),
      }
    }

    function MarkdownPreview({ t, text }) {
      const labels = useMemo(() => buildMarkdownLabels(t), [t])
      const source = typeof text === 'string' ? text : ''
      if (MarkdownText === null) {
        return h(
          'div',
          { className: 'sks-content-preview sks-content-preview-empty' },
          t('view.unsupported'),
        )
      }
      if (source.trim() === '') {
        return h(
          'div',
          { className: 'sks-content-preview sks-content-preview-empty' },
          t('view.empty'),
        )
      }
      return h(
        'div',
        {
          className: 'sks-content-preview',
          tabIndex: 0,
          role: 'region',
          'aria-label': t('view.preview'),
        },
        h(MarkdownText, { text: source, labels }),
      )
    }

    function ViewSwitch({ t, value, onChange, readOnly }) {
      const preview = value === 'preview'
      return h(
        'div',
        {
          className: `sks-view-switch${preview ? ' is-preview' : ''}`,
          role: 'group',
          'aria-label': t('view.label'),
        },
        h('span', { className: 'sks-view-thumb', 'aria-hidden': 'true' }),
        h(
          'button',
          {
            type: 'button',
            'aria-pressed': !preview,
            onClick: () => onChange('edit'),
          },
          t(readOnly === true ? 'view.source' : 'view.edit'),
        ),
        h(
          'button',
          {
            type: 'button',
            'aria-pressed': preview,
            onClick: () => onChange('preview'),
          },
          t('view.preview'),
        ),
      )
    }

    function Field({ label, hint, children, grow, extra }) {
      const side =
        hint === undefined && extra === undefined
          ? null
          : h(
              'div',
              { className: 'sks-label-side' },
              hint === undefined ? null : h('span', { className: 'sks-hint' }, hint),
              extra === undefined ? null : extra,
            )
      return h(
        'div',
        { className: `sks-field${grow === true ? ' sks-field-grow' : ''}` },
        h(
          'div',
          { className: `sks-label-row${extra === undefined ? '' : ' has-extra'}` },
          h('label', { className: 'sks-label' }, label),
          side,
        ),
        children,
      )
    }

    class PageBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }

      static getDerivedStateFromError(error) {
        return { error }
      }

      componentDidCatch(error, info) {
        console.error('[dsh-skill-cabinet] page crashed', error, info)
      }

      render() {
        if (this.state.error === null) return this.props.children
        const t = typeof this.props.t === 'function' ? this.props.t : fallbackT
        return h(
          'div',
          { className: 'sks-theme sks-root' },
          h(
            'div',
            { className: 'sks-error', style: { margin: '24px' } },
            h('div', null, t('detail.failed')),
            h(
              'pre',
              {
                style: {
                  margin: '8px 0 0',
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--sks-mono)',
                  fontSize: '11px',
                },
              },
              String(this.state.error && this.state.error.message ? this.state.error.message : this.state.error),
            ),
          ),
        )
      }
    }

    function PageEntry(props) {
      return h(PageBoundary, { t: props.t }, h(SkillStudioPage, props))
    }

    function SkillStudioPage(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT
      const [catalog, setCatalog] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [selectedProjectId, setSelectedProjectId] = useState('')
      const [selectedId, setSelectedId] = useState('')
      const [detail, setDetail] = useState(null)
      const [detailError, setDetailError] = useState('')
      const [loadingDetail, setLoadingDetail] = useState(false)
      const [draft, setDraft] = useState(null)
      const [original, setOriginal] = useState(null)
      const [search, setSearch] = useState('')
      const [collapsed, setCollapsed] = useState(readCollapsed)
      const [leftWidth, setLeftWidth] = useState(readWidth)
      const [modal, setModal] = useState(null)
      const [toast, setToast] = useState(null)
      const [saving, setSaving] = useState(false)
      const [openingDocument, setOpeningDocument] = useState(false)
      const [openingExternal, setOpeningExternal] = useState(false)
      const [contentView, setContentView] = useState('edit')
      const searchRef = useRef(null)
      const contentRef = useRef(null)
      const splitRef = useRef(null)
      const dirtyRef = useRef(false)
      const selectedProjectRef = useRef(selectedProjectId)
      const viewSkillIdRef = useRef('')

      const dirty = useMemo(() => {
        if (draft === null || original === null) return false
        return (
          draft.name !== original.name ||
          draft.description !== original.description ||
          draft.content !== original.content
        )
      }, [draft, original])
      dirtyRef.current = dirty
      selectedProjectRef.current = selectedProjectId

      const loadCatalog = useCallback(async () => {
        const body = await api('catalog')
        setCatalog(body)
        return body
      }, [])

      useEffect(() => {
        let alive = true
        setLoading(true)
        loadCatalog()
          .catch((error) => {
            if (alive) setLoadError(error.message)
          })
          .finally(() => {
            if (alive) setLoading(false)
          })
        return () => {
          alive = false
        }
      }, [loadCatalog])

      useEffect(() => {
        const apply = (projectId) => {
          if (typeof projectId !== 'string' || projectId === '') return
          pendingProjectId = null
          if (selectedProjectRef.current === projectId) return
          if (dirtyRef.current) {
            setModal({ kind: 'discard', next: { kind: 'project', id: projectId } })
            return
          }
          setSelectedProjectId(projectId)
          setSelectedId('')
          setDetail(null)
          setDraft(null)
          setOriginal(null)
          setDetailError('')
          viewSkillIdRef.current = ''
          setContentView('edit')
        }
        if (pendingProjectId !== null) apply(pendingProjectId)
        return subscribeProject(apply)
      }, [])

      useEffect(() => {
        try {
          localStorage.setItem(LS_COLLAPSED, JSON.stringify(collapsed))
        } catch {
          // A blocked storage area only loses the remembered fold state.
        }
      }, [collapsed])

      useEffect(() => {
        try {
          localStorage.setItem(LS_WIDTH, String(leftWidth))
        } catch {
          // A blocked storage area only loses the remembered width.
        }
      }, [leftWidth])

      useEffect(() => {
        if (toast === null) return undefined
        const timer = setTimeout(() => setToast(null), 3200)
        return () => clearTimeout(timer)
      }, [toast])

      useEffect(() => {
        const onKeyDown = (event) => {
          const mod = event.metaKey || event.ctrlKey
          if (mod && event.key.toLowerCase() === 'k') {
            event.preventDefault()
            if (searchRef.current !== null) searchRef.current.focus()
            return
          }
          if (mod && event.key.toLowerCase() === 's') {
            if (dirtyRef.current && detail !== null && detail.readonly !== true) {
              event.preventDefault()
              setModal({ kind: 'save' })
            }
          }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [detail])

      const baseSkills = useMemo(() => {
        if (catalog === null) return []
        return catalog.skills.filter((skill) => {
          if (selectedProjectId === '') return true
          if (skill.scope === 'project') {
            return (
              skill.projectId === selectedProjectId &&
              Array.isArray(skill.visibleIn) &&
              skill.visibleIn.includes(selectedProjectId)
            )
          }
          return Array.isArray(skill.visibleIn) && skill.visibleIn.includes(selectedProjectId)
        })
      }, [catalog, selectedProjectId])

      const visibleSkills = useMemo(() => {
        const query = search.trim().toLowerCase()
        if (query === '') return baseSkills
        return baseSkills.filter((skill) => {
          const haystack = [
            skill.name,
            skill.description,
            skill.path || '',
            skill.pluginName || '',
            skill.projectName || '',
          ]
            .join('\n')
            .toLowerCase()
          return haystack.includes(query)
        })
      }, [baseSkills, search])

      const groups = useMemo(
        () => buildGroups(visibleSkills, catalog === null ? [] : catalog.workspaces, selectedProjectId, t),
        [visibleSkills, catalog, selectedProjectId, t],
      )

      const flatSkills = useMemo(() => flattenSkills(groups), [groups])

      const loadSkill = useCallback(
        async (entry, options) => {
          const flags = options || {}
          if (flags.skipGuard !== true && dirtyRef.current) {
            setModal({ kind: 'discard', next: { kind: 'skill', entry } })
            return
          }
          setSelectedId(entry.id)
          setLoadingDetail(true)
          setDetailError('')
          setDetail(null)
          setDraft(null)
          setOriginal(null)
          try {
            const cwd = projectPath(catalog, selectedProjectId)
            const query = `id=${encodeURIComponent(entry.id)}${
              cwd === '' ? '' : `&cwd=${encodeURIComponent(cwd)}`
            }`
            const body = await api(`read?${query}`)
            const skill = body.skill
            const nextDraft = {
              name: skill.name,
              description: skill.description,
              content: skill.content,
            }
            setDetail(skill)
            setDraft(nextDraft)
            setOriginal(nextDraft)
            if (viewSkillIdRef.current !== skill.id) {
              viewSkillIdRef.current = skill.id
              setContentView(
                skill.readonly === true && MarkdownText !== null ? 'preview' : 'edit',
              )
            }
          } catch (error) {
            setDetailError(error.message)
          } finally {
            setLoadingDetail(false)
          }
        },
        [catalog, selectedProjectId],
      )

      useEffect(() => {
        if (catalog === null || selectedId !== '' || loadingDetail || detailError !== '') return
        const first = flatSkills[0]
        if (first !== undefined) loadSkill(first, { skipGuard: true })
      }, [catalog, selectedId, loadingDetail, detailError, flatSkills, loadSkill])

      const applyProject = useCallback((projectId) => {
        setSelectedProjectId(projectId)
        setSelectedId('')
        setDetail(null)
        setDraft(null)
        setOriginal(null)
        setDetailError('')
        viewSkillIdRef.current = ''
        setContentView('edit')
        setModal(null)
      }, [])

      const handleProjectChange = (event) => {
        const next = event.target.value
        if (next === selectedProjectId) return
        if (dirtyRef.current) {
          setModal({ kind: 'discard', next: { kind: 'project', id: next } })
          return
        }
        applyProject(next)
      }

      const openCreate = () => {
        if (catalog === null) return
        setModal({ kind: 'create' })
      }

      const openCopy = () => {
        if (detail === null) return
        setModal({ kind: 'copy', source: detail })
      }

      const openSave = () => {
        if (detail === null || detail.readonly === true || !dirty) return
        setModal({ kind: 'save' })
      }

      const openDocument = async () => {
        if (detail === null || detail.path === undefined) return
        setOpeningDocument(true)
        try {
          const body = await api(
            `raw?id=${encodeURIComponent(detail.id)}&path=${encodeURIComponent(detail.path)}`,
          )
          setModal({
            kind: 'document',
            path: typeof body.path === 'string' ? body.path : detail.path,
            raw: typeof body.raw === 'string' ? body.raw : '',
            dirty,
          })
        } catch (error) {
          setToast({ kind: 'err', text: error.message })
        } finally {
          setOpeningDocument(false)
        }
      }

      const openExternal = async () => {
        if (modal === null || modal.kind !== 'document') return
        setOpeningExternal(true)
        try {
          await api('open', {
            method: 'POST',
            body: JSON.stringify({ path: modal.path }),
          })
          setModal(null)
          setToast({ kind: 'ok', text: t('open.launched') })
        } catch (error) {
          setToast({ kind: 'err', text: error.message })
        } finally {
          setOpeningExternal(false)
        }
      }

      const resetDraft = () => {
        if (original === null) return
        setDraft({ ...original })
        setToast({ kind: 'info', text: t('toast.reset') })
      }

      const changedFields = useMemo(() => {
        if (draft === null || original === null) return []
        const fields = []
        if (draft.name !== original.name) fields.push(t('field.name'))
        if (draft.description !== original.description) fields.push(t('field.description'))
        if (draft.content !== original.content) fields.push(t('field.content'))
        return fields
      }, [draft, original, t])

      const save = async (force) => {
        if (detail === null || draft === null) return
        setSaving(true)
        try {
          const body = await api('save', {
            method: 'POST',
            body: JSON.stringify({
              id: detail.id,
              path: detail.path,
              name: draft.name,
              description: draft.description,
              content: draft.content,
              expectedMtimeMs: detail.mtimeMs,
              force: force === true,
            }),
          })
          const nextName = body.name || draft.name
          const nextDetail = {
            ...detail,
            id: body.id || detail.id,
            path: body.path || detail.path,
            name: nextName,
            description: draft.description,
            content: draft.content,
            mtimeMs: body.mtimeMs,
          }
          const nextDraft = { ...draft, name: nextName }
          setDetail(nextDetail)
          setDraft(nextDraft)
          setOriginal(nextDraft)
          setSelectedId(nextDetail.id)
          viewSkillIdRef.current = nextDetail.id
          setModal(null)
          setToast({ kind: 'ok', text: t('toast.saved') })
          try {
            const fresh = await loadCatalog()
            const entry = fresh.skills.find((candidate) => candidate.id === nextDetail.id)
            if (entry !== undefined) setSelectedId(entry.id)
          } catch {
            // The saved file is the source of truth; a failed refresh only means
            // the next explicit refresh will pick it up.
          }
        } catch (error) {
          if (error.body !== null && error.body !== undefined && error.body.code === 'conflict') {
            setModal({ kind: 'conflict' })
          } else {
            setToast({ kind: 'err', text: error.message })
          }
        } finally {
          setSaving(false)
        }
      }

      const reloadDetail = () => {
        if (detail === null) return
        setModal(null)
        loadSkill({ id: detail.id, name: detail.name }, { skipGuard: true })
      }

      const confirmDiscard = () => {
        const next = modal === null ? null : modal.next
        setModal(null)
        if (next === null || next === undefined) return
        if (next.kind === 'project') {
          applyProject(next.id)
        } else if (next.kind === 'skill' && next.entry !== undefined) {
          loadSkill(next.entry, { skipGuard: true })
        }
      }

      const submitCreate = async (values) => {
        const body = await api('create', {
          method: 'POST',
          body: JSON.stringify(values),
        })
        const fresh = await loadCatalog()
        if (values.scope === 'project' && typeof values.projectId === 'string') {
          setSelectedProjectId(values.projectId)
        }
        const entry = fresh.skills.find((candidate) => candidate.id === body.id)
        setModal(null)
        setToast({ kind: 'ok', text: t('create.success') })
        if (entry !== undefined) await loadSkill(entry, { skipGuard: true })
      }

      const submitCopy = async (values) => {
        const source = modal !== null && modal.source !== undefined ? modal.source : detail
        if (source === null || source === undefined) return
        const body = await api('copy', {
          method: 'POST',
          body: JSON.stringify({
            ...values,
            id: source.id,
            path: source.path,
          }),
        })
        const fresh = await loadCatalog()
        if (values.scope === 'project' && typeof values.projectId === 'string') {
          setSelectedProjectId(values.projectId)
        }
        const entry = fresh.skills.find((candidate) => candidate.id === body.id)
        setModal(null)
        setToast({ kind: 'ok', text: t('copy.success') })
        if (entry !== undefined) await loadSkill(entry, { skipGuard: true })
      }

      const onSplitterDown = (event) => {
        event.preventDefault()
        if (typeof event.currentTarget.setPointerCapture === 'function') {
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        splitRef.current = { startX: event.clientX, startWidth: leftWidth }
      }

      const onSplitterMove = (event) => {
        if (splitRef.current === null) return
        const maxByPane =
          contentRef.current === null
            ? MAX_WIDTH
            : Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, contentRef.current.clientWidth - 320))
        const next = Math.min(
          maxByPane,
          Math.max(MIN_WIDTH, splitRef.current.startWidth + event.clientX - splitRef.current.startX),
        )
        setLeftWidth(next)
      }

      const onSplitterUp = (event) => {
        if (splitRef.current === null) return
        splitRef.current = null
        if (
          typeof event.currentTarget.hasPointerCapture === 'function' &&
          typeof event.currentTarget.releasePointerCapture === 'function' &&
          event.currentTarget.hasPointerCapture(event.pointerId)
        ) {
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
      }

      const onSplitterKeyDown = (event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          const step = event.shiftKey ? 40 : 16
          setLeftWidth((current) =>
            Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, current + (event.key === 'ArrowRight' ? step : -step))),
          )
        } else if (event.key === 'Home') {
          event.preventDefault()
          setLeftWidth(DEFAULT_WIDTH)
        }
      }

      const toggleCollapse = (key) => {
        setCollapsed((current) => {
          const next = { ...current, [key]: !current[key] }
          return next
        })
      }

      const renderNode = (node, depth) => {
        if (node.kind === 'skill') {
          const skill = node.skill
          const selected = selectedId === skill.id
          return h(
            'button',
            {
              key: node.key,
              type: 'button',
              className: `sks-skill-row${selected ? ' is-selected' : ''}`,
              style: { paddingLeft: 10 + depth * 12 },
              onClick: () => loadSkill(skill),
              'aria-current': selected ? 'true' : undefined,
              title: skill.path || skill.name,
            },
            h(
              'span',
              { className: 'sks-skill-main' },
              h('span', { className: 'sks-skill-name' }, skill.name),
              h(
                'span',
                { className: 'sks-skill-desc' },
                skill.description === '' ? t('badge.missing') : skill.description,
              ),
            ),
            h(
              'span',
              { className: 'sks-skill-flags' },
              skill.readonly === true ? h(LockIcon, { size: 11 }) : null,
              skill.valid === false
                ? h('span', { className: 'sks-dot-warn', title: t('badge.invalid') })
                : null,
            ),
          )
        }
        const collapsedHere = search.trim() === '' && collapsed[node.key] === true
        return h(
          'div',
          { key: node.key },
          h(
            'button',
            {
              type: 'button',
              className: `sks-group-head${depth === 0 ? ' sks-group-head-top' : ''}`,
              style: { paddingLeft: 10 + depth * 12 },
              onClick: () => toggleCollapse(node.key),
              'aria-expanded': !collapsedHere,
            },
            h(ChevronIcon, { open: !collapsedHere, size: depth === 0 ? 12 : 10 }),
            h('span', { className: 'sks-group-title' }, node.title),
            node.official === true
              ? h('span', { className: 'sks-badge sks-badge-official' }, t('badge.official'))
              : null,
            h('span', { className: 'sks-group-count' }, node.count),
          ),
          collapsedHere
            ? null
            : h(
                'div',
                null,
                (node.children || []).map((child) => renderNode(child, depth + 1)),
              ),
        )
      }

      const subtitle =
        selectedProjectId === ''
          ? t('subtitle.all', { n: baseSkills.length })
          : t('subtitle.project', {
              n: baseSkills.length,
              project: projectTitle(catalog, selectedProjectId),
            })

      const projectOptions = (catalog === null ? [] : catalog.workspaces).map((workspace) =>
        h(
          'option',
          { key: workspace.id, value: workspace.id, title: workspace.path },
          `${workspace.title} (${workspace.count})`,
        ),
      )

      return h(
        'div',
        { className: 'sks-theme sks-root' },
        h(
          'header',
          { className: 'sks-header' },
          h(
            'div',
            { className: 'sks-head-top' },
            h(
              'div',
              { className: 'sks-heading' },
              h('h1', { className: 'sks-title' }, t('title')),
              h('p', { className: 'sks-subtitle' }, subtitle),
            ),
            h(
              'div',
              { className: 'sks-head-actions' },
              h(
                'label',
                { className: 'sks-select-wrap' },
                h('span', { className: 'sks-select-label' }, t('project.label')),
                h(
                  'select',
                  {
                    className: 'sks-select',
                    value: selectedProjectId,
                    onChange: handleProjectChange,
                    disabled: catalog === null,
                    'aria-label': t('project.label'),
                  },
                  h('option', { value: '' }, t('project.all')),
                  projectOptions,
                ),
              ),
              h(
                'div',
                { className: 'sks-search' },
                h(SearchIcon, { size: 13 }),
                h('input', {
                  ref: searchRef,
                  type: 'search',
                  value: search,
                  placeholder: t('search.placeholder'),
                  onChange: (event) => setSearch(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === 'Escape') {
                      event.stopPropagation()
                      setSearch('')
                    }
                  },
                  'aria-label': t('search.placeholder'),
                }),
                search === ''
                  ? null
                  : h(
                      'button',
                      {
                        type: 'button',
                        className: 'sks-search-clear',
                        onClick: () => setSearch(''),
                        'aria-label': t('search.clear'),
                        title: t('search.clear'),
                      },
                      h(CloseIcon, { size: 12 }),
                    ),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'sks-btn sks-btn-primary',
                  onClick: openCreate,
                  disabled: catalog === null,
                },
                h(PlusIcon, { size: 13 }),
                t('new'),
              ),
            ),
          ),
        ),
        h(
          'div',
          { className: 'sks-body', ref: contentRef },
          h(
            'div',
            { className: 'sks-list-pane', style: { flexBasis: `${leftWidth}px` } },
            h(
              'div',
              { className: 'sks-list-scroll', role: 'tree' },
              loading && catalog === null
                ? h(Skeleton)
                : loadError !== ''
                  ? h(
                      'div',
                      { className: 'sks-error' },
                      h('div', null, loadError),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'sks-btn',
                          style: { marginTop: '8px' },
                          onClick: () => {
                            setLoadError('')
                            setLoading(true)
                            loadCatalog()
                              .catch((error) => setLoadError(error.message))
                              .finally(() => setLoading(false))
                          },
                        },
                        t('detail.retry'),
                      ),
                    )
                  : groups.length === 0
                    ? h(EmptyState, {
                        title:
                          search.trim() !== ''
                            ? t('empty.search')
                            : selectedProjectId !== ''
                              ? t('empty.project')
                              : t('empty.title'),
                        body:
                          search.trim() !== ''
                            ? t('empty.searchBody')
                            : selectedProjectId !== ''
                              ? t('empty.projectBody')
                              : t('empty.body'),
                        action:
                          search.trim() !== ''
                            ? h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'sks-btn',
                                  onClick: () => setSearch(''),
                                },
                                t('search.clear'),
                              )
                            : catalog !== null
                              ? h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'sks-btn sks-btn-primary',
                                    onClick: openCreate,
                                  },
                                  h(PlusIcon, { size: 12 }),
                                  t('new'),
                                )
                              : null,
                      })
                    : groups.map((node) => renderNode(node, 0)),
            ),
          ),
          h(
            'div',
            {
              className: 'sks-splitter',
              role: 'separator',
              'aria-orientation': 'vertical',
              'aria-label': t('splitter.label'),
              tabIndex: 0,
              onPointerDown: onSplitterDown,
              onPointerMove: onSplitterMove,
              onPointerUp: onSplitterUp,
              onPointerCancel: onSplitterUp,
              onDoubleClick: () => setLeftWidth(DEFAULT_WIDTH),
              onKeyDown: onSplitterKeyDown,
            },
            h('span', { className: 'sks-splitter-grip' }),
          ),
          h(
            'div',
            { className: 'sks-editor-pane' },
            loadingDetail
              ? h(
                  'div',
                  { className: 'sks-detail-empty' },
                  h(SparkIcon, { size: 28 }),
                  h('h2', null, t('detail.loading')),
                )
              : detailError !== ''
                ? h(
                    'div',
                    { className: 'sks-detail-empty' },
                    h(SparkIcon, { size: 28 }),
                    h('h2', null, t('detail.failed')),
                    h('p', null, detailError),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'sks-btn',
                        onClick: () => {
                          if (selectedId !== '') loadSkill({ id: selectedId }, { skipGuard: true })
                        },
                      },
                      t('detail.retry'),
                    ),
                  )
                : detail === null || draft === null
                  ? h(
                      'div',
                      { className: 'sks-detail-empty' },
                      h(SparkIcon, { size: 30 }),
                      h('h2', null, t('detail.empty')),
                      h('p', null, t('detail.emptyBody')),
                    )
                  : h(
                      React.Fragment,
                      null,
                      h(
                        'div',
                        { className: 'sks-detail-head' },
                        h(
                          'div',
                          { className: 'sks-detail-title-row' },
                          h(
                            'div',
                            { style: { minWidth: 0 } },
                            h('h2', { className: 'sks-detail-title', title: detail.name }, detail.name),
                            h(
                              'div',
                              { className: 'sks-detail-meta' },
                              h(SourceBadge, { detail, t }),
                              detail.official === true
                                ? h(
                                    'span',
                                    { className: 'sks-badge sks-badge-official' },
                                    t('badge.official'),
                                  )
                                : null,
                              detail.readonly === true
                                ? h(
                                    'span',
                                    { className: 'sks-badge sks-badge-readonly' },
                                    t('badge.readonly'),
                                  )
                                : null,
                              detail.valid === false
                                ? h(
                                    'span',
                                    { className: 'sks-badge sks-badge-warn' },
                                    t('badge.invalid'),
                                  )
                                : null,
                            ),
                          ),
                          h(
                            'div',
                            { className: 'sks-detail-actions' },
                            detail.path === undefined
                              ? null
                              : h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'sks-btn',
                                    onClick: openDocument,
                                    disabled: openingDocument,
                                  },
                                  openingDocument ? t('open.loading') : t('action.openFile'),
                                ),
                            detail.readonly === true
                              ? h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'sks-btn',
                                    onClick: openCopy,
                                  },
                                  t('readonly.copy'),
                                )
                              : null,
                          ),
                        ),
                        h(
                          'div',
                          { className: 'sks-path-row' },
                          h(
                            'span',
                            {
                              className: 'sks-path',
                              title: detail.path || t('runtime.path'),
                            },
                            detail.path || t('runtime.path'),
                          ),
                          detail.path === undefined
                            ? null
                            : h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'sks-icon-btn',
                                  title: t('path.copy'),
                                  'aria-label': t('path.copy'),
                                  onClick: async () => {
                                    const ok = await copyText(detail.path)
                                    setToast({
                                      kind: ok ? 'info' : 'err',
                                      text: ok ? t('path.copied') : t('path.copyFailed'),
                                    })
                                  },
                                },
                                h(
                                  'svg',
                                  {
                                    width: 13,
                                    height: 13,
                                    viewBox: '0 0 16 16',
                                    fill: 'none',
                                    'aria-hidden': 'true',
                                  },
                                  h('rect', {
                                    x: 5,
                                    y: 5,
                                    width: 8,
                                    height: 8,
                                    rx: 1.5,
                                    stroke: 'currentColor',
                                    strokeWidth: 1.3,
                                  }),
                                  h('path', {
                                    d: 'M11 5V3.5A1.5 1.5 0 009.5 2h-6A1.5 1.5 0 002 3.5v6A1.5 1.5 0 003.5 11H5',
                                    stroke: 'currentColor',
                                    strokeWidth: 1.3,
                                  }),
                                ),
                              ),
                        ),
                      ),
                      h(
                        'div',
                        { className: 'sks-editor-scroll' },
                        detail.readonly === true
                          ? h(
                              'div',
                              { className: 'sks-readonly' },
                              h(
                                'div',
                                null,
                                h('strong', null, t('readonly.title')),
                                h('p', null, t('readonly.body')),
                              ),
                              h(
                                'button',
                                { type: 'button', className: 'sks-btn', onClick: openCopy },
                                t('readonly.copy'),
                              ),
                            )
                          : null,
                        h(
                          Field,
                          { label: t('field.name'), hint: t('field.nameHint') },
                          h('input', {
                            className: 'sks-input',
                            value: draft.name,
                            readOnly: detail.readonly === true,
                            onChange: (event) =>
                              setDraft((current) =>
                                current === null ? current : { ...current, name: event.target.value },
                              ),
                            spellCheck: false,
                          }),
                        ),
                        h(
                          Field,
                          { label: t('field.description') },
                          h('textarea', {
                            className: 'sks-textarea',
                            rows: 3,
                            value: draft.description,
                            readOnly: detail.readonly === true,
                            onChange: (event) =>
                              setDraft((current) =>
                                current === null
                                  ? current
                                  : { ...current, description: event.target.value },
                              ),
                          }),
                        ),
                        h(
                          Field,
                          {
                            label: t('field.content'),
                            hint: t('field.contentHint'),
                            grow: true,
                            extra:
                              MarkdownText === null
                                ? undefined
                                : h(ViewSwitch, {
                                    t,
                                    value: contentView,
                                    onChange: setContentView,
                                    readOnly: detail.readonly === true,
                                  }),
                          },
                          contentView === 'preview' && MarkdownText !== null
                            ? h(MarkdownPreview, { t, text: draft.content })
                            : h('textarea', {
                                className: 'sks-textarea sks-content-input',
                                value: draft.content,
                                readOnly: detail.readonly === true,
                                onChange: (event) =>
                                  setDraft((current) =>
                                    current === null
                                      ? current
                                      : { ...current, content: event.target.value },
                                  ),
                                spellCheck: false,
                              }),
                        ),
                      ),
                      h(
                        'div',
                        { className: 'sks-editor-foot' },
                        h(
                          'span',
                          { className: `sks-status${dirty ? ' is-dirty' : ''}` },
                          saving
                            ? t('status.saving')
                            : dirty
                              ? t('status.dirty', { n: changedFields.length })
                              : t('status.saved'),
                        ),
                        h(
                          'div',
                          { className: 'sks-foot-actions' },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'sks-btn',
                              onClick: resetDraft,
                              disabled: !dirty || saving,
                            },
                            t('action.reset'),
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'sks-btn sks-btn-primary',
                              onClick: openSave,
                              disabled: !dirty || saving || detail.readonly === true,
                            },
                            t('action.save'),
                          ),
                        ),
                      ),
                    ),
          ),
        ),
        modal !== null && modal.kind === 'discard'
          ? h(Modal, {
              title: t('discard.title'),
              onClose: () => setModal(null),
              footer: h(
                React.Fragment,
                null,
                h(
                  'button',
                  { type: 'button', className: 'sks-btn', onClick: () => setModal(null) },
                  t('discard.keep'),
                ),
                h(
                  'button',
                  { type: 'button', className: 'sks-btn sks-btn-danger', onClick: confirmDiscard },
                  t('discard.leave'),
                ),
              ),
            }, h('p', { className: 'sks-note' }, t('discard.body')))
          : null,
        modal !== null && modal.kind === 'save'
          ? h(Modal, {
              title: t('save.title'),
              subtitle: t('save.body'),
              onClose: () => {
                if (!saving) setModal(null)
              },
              footer: h(
                React.Fragment,
                null,
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'sks-btn',
                    onClick: () => setModal(null),
                    disabled: saving,
                  },
                  t('save.cancel'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'sks-btn sks-btn-primary',
                    onClick: () => save(false),
                    disabled: saving,
                  },
                  saving ? t('status.saving') : t('save.confirm'),
                ),
              ),
            },
            h('p', { className: 'sks-modal-path' }, detail === null ? '' : detail.path || detail.name),
            h(
              'div',
              { className: 'sks-change-list' },
              changedFields.map((field) =>
                h('span', { key: field, className: 'sks-change-chip' }, field),
              ),
            ),
            detail !== null && draft !== null && original !== null && draft.name !== original.name
              ? h(
                  'p',
                  { className: 'sks-warn-box' },
                  t('save.rename', {
                    old: skillDirectoryName(detail.path, detail.name),
                    new: draft.name,
                  }),
                )
              : null,
          )
          : null,
        modal !== null && modal.kind === 'document'
          ? h(
              Modal,
              {
                title: t('open.title'),
                subtitle: modal.path,
                doc: true,
                onClose: () => setModal(null),
                footer: h(
                  React.Fragment,
                  null,
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'sks-btn',
                      onClick: async () => {
                        const ok = await copyText(modal.raw)
                        setToast({
                          kind: ok ? 'info' : 'err',
                          text: ok ? t('open.copied') : t('open.copyFailed'),
                        })
                      },
                    },
                    t('open.copy'),
                  ),
                  h(
                    'button',
                    { type: 'button', className: 'sks-btn', onClick: () => setModal(null) },
                    t('modal.close'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'sks-btn sks-btn-primary',
                      onClick: openExternal,
                      disabled: openingExternal,
                    },
                    openingExternal ? t('open.opening') : t('open.external'),
                  ),
                ),
              },
              modal.dirty === true
                ? h('p', { className: 'sks-warn-box' }, t('open.dirty'))
                : null,
              modal.raw === ''
                ? h('p', { className: 'sks-note' }, t('open.empty'))
                : h('pre', { className: 'sks-raw' }, modal.raw),
            )
          : null,
        modal !== null && modal.kind === 'conflict'
          ? h(Modal, {
              title: t('conflict.title'),
              onClose: () => setModal(null),
              footer: h(
                React.Fragment,
                null,
                h(
                  'button',
                  { type: 'button', className: 'sks-btn', onClick: reloadDetail },
                  t('conflict.reload'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'sks-btn sks-btn-danger',
                    onClick: () => {
                      setModal(null)
                      save(true)
                    },
                    disabled: saving,
                  },
                  t('conflict.overwrite'),
                ),
              ),
            }, h('p', { className: 'sks-note' }, t('conflict.body')))
          : null,
        modal !== null && modal.kind === 'create' && catalog !== null
          ? h(CreateDialog, {
              t,
              workspaces: catalog.workspaces,
              defaultProjectId: selectedProjectId,
              onClose: () => setModal(null),
              onSubmit: submitCreate,
            })
          : null,
        modal !== null && modal.kind === 'copy' && catalog !== null
          ? h(CopyDialog, {
              t,
              source: modal.source,
              workspaces: catalog.workspaces,
              defaultProjectId: selectedProjectId,
              onClose: () => setModal(null),
              onSubmit: submitCopy,
            })
          : null,
        toast === null
          ? null
          : ReactDOM.createPortal(
              h(
                'div',
                {
                  className: `sks-theme sks-toast sks-toast-${toast.kind}`,
                  role: 'status',
                },
                toast.text,
              ),
              document.body,
            ),
      )
    }

    function SourceBadge({ detail, t }) {
      if (detail.scope === 'project') {
        return h(
          'span',
          { className: 'sks-badge' },
          `${t('source.project')} · ${detail.projectName || ''}`,
        )
      }
      if (detail.scope === 'plugin') {
        return h(
          'span',
          { className: 'sks-badge' },
          `${t('source.plugin')} · ${detail.pluginName || ''}`,
        )
      }
      return h('span', { className: 'sks-badge' }, t('source.global'))
    }

    function LocationSelect({ t, workspaces, value, onChange, includeGlobal = true }) {
      return h(
        'select',
        {
          className: 'sks-select',
          value,
          onChange: (event) => onChange(event.target.value),
          style: { width: '100%', maxWidth: 'none', height: '32px', padding: '0 8px', border: '1px solid var(--sks-border)', borderRadius: '8px', background: 'var(--sks-surface)' },
        },
        includeGlobal ? h('option', { value: 'global' }, t('create.global')) : null,
        workspaces.map((workspace) =>
          h(
            'option',
            { key: workspace.id, value: `project:${workspace.id}` },
            t('create.project', { project: workspace.title }),
          ),
        ),
      )
    }

    function CreateDialog({ t, workspaces, defaultProjectId, onClose, onSubmit }) {
      const [name, setName] = useState('')
      const [description, setDescription] = useState('')
      const [content, setContent] = useState('')
      const [contentView, setContentView] = useState('edit')
      const [location, setLocation] = useState(
        defaultProjectId === '' ? 'global' : `project:${defaultProjectId}`,
      )
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const submit = async (event) => {
        event.preventDefault()
        const cleanName = name.trim()
        if (!/^[a-z0-9][a-z0-9-]{0,78}$/.test(cleanName)) {
          setError(t('error.name'))
          return
        }
        setBusy(true)
        setError('')
        const isProject = location.startsWith('project:')
        try {
          await onSubmit({
            scope: isProject ? 'project' : 'global',
            projectId: isProject ? location.slice('project:'.length) : undefined,
            name: cleanName,
            description,
            content,
          })
        } catch (submitError) {
          setError(submitError.message)
        } finally {
          setBusy(false)
        }
      }
      return h(
        Modal,
        {
          title: t('create.title'),
          onClose: () => {
            if (!busy) onClose()
          },
          footer: h(
            React.Fragment,
            null,
            h(
              'button',
              { type: 'button', className: 'sks-btn', onClick: onClose, disabled: busy },
              t('create.cancel'),
            ),
            h(
              'button',
              {
                type: 'submit',
                form: 'sks-create-form',
                className: 'sks-btn sks-btn-primary',
                disabled: busy,
              },
              busy ? t('create.creating') : t('create.submit'),
            ),
          ),
        },
        h(
          'form',
          { id: 'sks-create-form', className: 'sks-form', onSubmit: submit },
          h(
            Field,
            { label: t('create.name'), hint: t('field.nameHint') },
            h('input', {
              className: 'sks-input',
              value: name,
              onChange: (event) => setName(event.target.value),
              placeholder: 'my-skill',
              spellCheck: false,
            }),
          ),
          h(
            Field,
            { label: t('create.description') },
            h('textarea', {
              className: 'sks-textarea',
              rows: 3,
              value: description,
              onChange: (event) => setDescription(event.target.value),
              placeholder: t('create.description'),
            }),
          ),
          h(
            Field,
            {
              label: t('create.content'),
              extra:
                MarkdownText === null
                  ? undefined
                  : h(ViewSwitch, {
                      t,
                      value: contentView,
                      onChange: setContentView,
                    }),
            },
            contentView === 'preview' && MarkdownText !== null
              ? h(MarkdownPreview, { t, text: content })
              : h('textarea', {
                  className: 'sks-textarea sks-content-input',
                  value: content,
                  onChange: (event) => setContent(event.target.value),
                  placeholder: '# Instructions\n\n...',
                  spellCheck: false,
                }),
          ),
          h(
            Field,
            { label: t('create.location') },
            h(LocationSelect, {
              t,
              workspaces,
              value: location,
              onChange: setLocation,
            }),
          ),
          error === '' ? null : h('p', { className: 'sks-form-error' }, error),
        ),
      )
    }

    function CopyDialog({ t, source, workspaces, defaultProjectId, onClose, onSubmit }) {
      const [name, setName] = useState(source.name || '')
      const [location, setLocation] = useState(
        defaultProjectId === '' ? 'global' : `project:${defaultProjectId}`,
      )
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const submit = async (event) => {
        event.preventDefault()
        const cleanName = name.trim()
        if (!/^[a-z0-9][a-z0-9-]{0,78}$/.test(cleanName)) {
          setError(t('error.name'))
          return
        }
        setBusy(true)
        setError('')
        const isProject = location.startsWith('project:')
        try {
          await onSubmit({
            scope: isProject ? 'project' : 'global',
            projectId: isProject ? location.slice('project:'.length) : undefined,
            name: cleanName,
          })
        } catch (submitError) {
          setError(submitError.message)
        } finally {
          setBusy(false)
        }
      }
      return h(
        Modal,
        {
          title: t('copy.title'),
          subtitle: t('copy.body'),
          onClose: () => {
            if (!busy) onClose()
          },
          footer: h(
            React.Fragment,
            null,
            h(
              'button',
              { type: 'button', className: 'sks-btn', onClick: onClose, disabled: busy },
              t('copy.cancel'),
            ),
            h(
              'button',
              {
                type: 'submit',
                form: 'sks-copy-form',
                className: 'sks-btn sks-btn-primary',
                disabled: busy,
              },
              busy ? t('copy.copying') : t('copy.submit'),
            ),
          ),
        },
        h(
          'form',
          { id: 'sks-copy-form', className: 'sks-form', onSubmit: submit },
          h(
            Field,
            { label: t('copy.name'), hint: t('field.nameHint') },
            h('input', {
              className: 'sks-input',
              value: name,
              onChange: (event) => setName(event.target.value),
              spellCheck: false,
            }),
          ),
          h(
            Field,
            { label: t('copy.location') },
            h(LocationSelect, {
              t,
              workspaces,
              value: location,
              onChange: setLocation,
            }),
          ),
          error === '' ? null : h('p', { className: 'sks-form-error' }, error),
        ),
      )
    }

    let pendingProjectId = null
    const projectListeners = new Set()

    function subscribeProject(listener) {
      projectListeners.add(listener)
      return () => {
        projectListeners.delete(listener)
      }
    }

    function openProject(ctx, projectId) {
      if (projectId === undefined || projectId === null || String(projectId) === '') return
      pendingProjectId = String(projectId)
      for (const listener of [...projectListeners]) {
        try {
          listener(pendingProjectId)
        } catch {
          // A mounted Client page must not break the shared menu.
        }
      }
      try {
        ctx.layout.selectPanel(PANEL_ID)
      } catch {
        // The main entry may not be registered yet; the pending id waits for it.
      }
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh: STRINGS.zh, en: STRINGS.en }))
      const localeT = ctx.locale.bind(NS)
      ctx.effect(() => installStyles())

      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 8,
            label: () => localeT('panel.label'),
            locale: NS,
          },
          PanelIcon,
        ),
      )

      ctx.slots.inject('main', () =>
        ctx.slots.register(
          {
            name: 'main',
            key: PANEL_ID,
            locale: NS,
          },
          PageEntry,
        ),
      )

      ctx.slots.inject('contextMenu.icon', () =>
        ctx.slots.register(
          {
            name: 'contextMenu.icon',
            key: PANEL_ID,
          },
          MenuIcon,
        ),
      )

      ctx.inject(['contextMenus'], (menuCtx) => {
        try {
          menuCtx.effect(() =>
            menuCtx.contextMenus.register({
              id: 'dsh-skill-cabinet.workspace',
              target: 'workspace',
              order: 60,
              resolve: (target) => [
                {
                  id: 'open-skills',
                  label: localeT('menu.open'),
                  icon: { key: PANEL_ID },
                  run: () => {
                    openProject(ctx, target?.workspaceId)
                  },
                },
              ],
            }),
          )
        } catch (error) {
          console.warn('[dsh-skill-cabinet] workspace menu entry unavailable', error)
        }
      })
    }

    const module = { exports: {} }
    module.exports.name = 'dsh-skill-cabinet-client'
    module.exports.inject = ['slots', 'locale', 'layout']
    module.exports.apply = apply
    return module.exports
  },
})
