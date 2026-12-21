import { spawn } from 'node:child_process'
import { constants } from 'node:fs'
import type { Dirent } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  access,
  mkdir,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
} from 'node:path'
import type { Context } from '@deepseek-ai/cordis'

/** Stable Loader identity; must equal the package name the Client bundle uses. */
export const name = 'dsh-skill-cabinet'

/** The Host services this plugin cannot work without. */
export const inject = ['skills', 'workspaceRegistry', 'webServer']

type SkillScope = 'global' | 'plugin' | 'project'

interface WorkspaceInfo {
  id: string
  title: string
  path: string
}

interface SkillSummaryLike {
  name: string
  description: string
  whenToUse?: string
  path?: string
  source: string
  provider: string
}

interface SkillDefinitionLike extends SkillSummaryLike {
  content: string
}

interface SkillsLike {
  list(options?: { cwd?: string; signal?: AbortSignal }): Promise<SkillSummaryLike[]>
  get(
    name: string,
    options?: { cwd?: string; signal?: AbortSignal },
  ): Promise<SkillDefinitionLike | undefined>
}

interface WorkspaceRegistryLike {
  list(): Array<{ id: string; title: string; path: string }>
}

interface WebServerLike {
  register(
    route:
      | {
          kind: 'exact' | 'prefix'
          path: string
          resource: (request: Request, peer?: unknown) => Promise<Response>
        }
      | {
          kind: 'exact' | 'prefix'
          path: string
          handler: (request: IncomingMessage, response: ServerResponse) => void | Promise<void>
        },
  ): () => void
}

interface SkillEntry {
  id: string
  name: string
  description: string
  whenToUse?: string
  scope: SkillScope
  source: string
  provider?: string
  rank: number
  path?: string
  projectId?: string
  projectName?: string
  pluginName?: string
  official: boolean
  readonly: boolean
  valid: boolean
  mtimeMs?: number
  visibleIn: string[]
}

interface Catalog {
  workspaces: Array<WorkspaceInfo & { count: number }>
  skills: SkillEntry[]
  generatedAt: number
}

interface ParsedSkill {
  name: string
  description: string
  whenToUse?: string
  frontmatter: string
  body: string
  hasFrontmatter: boolean
  valid: boolean
}

interface ReadSkill {
  id: string
  path?: string
  name: string
  description: string
  whenToUse?: string
  content: string
  mtimeMs?: number
  readonly: boolean
  scope: SkillScope
  source: string
  projectId?: string
  projectName?: string
  pluginName?: string
  official: boolean
  valid: boolean
}

interface PackageInfo {
  packageDir: string
  packageName: string
  displayName: string
  official: boolean
}

const SKILL_FILE = 'SKILL.md'
const DSH_HOME = process.env.DSH_HOME?.trim() || join(homedir(), '.dsh')
const AGENTS_HOME = process.env.DSH_AGENTS_HOME?.trim() || join(homedir(), '.agents')
const GLOBAL_ROOTS = [
  { path: join(DSH_HOME, 'skills'), source: 'user-dsh', rank: 400 },
  { path: join(AGENTS_HOME, 'skills'), source: 'user-agents', rank: 500 },
] as const

/** JSON response helper shared by every route. */
function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

/** JSON failure helper: the Client shows `message` and branches on `code`. */
function fail(status: number, code: string, message: string): Response {
  return json({ ok: false, code, message }, status)
}

/** Read a JSON request body without letting malformed input throw past the route. */
async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text()
  if (text.trim() === '') return {}
  const value: unknown = JSON.parse(text)
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('请求体必须是 JSON 对象')
  }
  return value as Record<string, unknown>
}

/** A resource route answers GET/HEAD only; POST routes use this adapter. */
async function webRequestFromNode(request: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = []
  for await (const chunk of request) chunks.push(Buffer.from(chunk))
  const body = Buffer.concat(chunks)
  const headers = new Headers()
  for (const [key, value] of Object.entries(request.headers)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item)
    } else {
      headers.set(key, value)
    }
  }
  return new Request(`http://127.0.0.1${request.url || '/'}`, {
    method: request.method,
    headers,
    body: body.length === 0 ? undefined : body,
  })
}

async function writeWebResponse(response: Response, target: ServerResponse): Promise<void> {
  target.statusCode = response.status
  response.headers.forEach((value, key) => target.setHeader(key, value))
  target.end(Buffer.from(await response.arrayBuffer()))
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function validName(value: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,78}$/.test(value)
}

function rankOf(source: string): number {
  switch (source) {
    case 'project-dsh':
      return 100
    case 'project-agents':
      return 200
    case 'custom':
      return 300
    case 'user-dsh':
      return 400
    case 'user-agents':
      return 500
    default:
      return 600
  }
}

function isInside(root: string, target: string): boolean {
  const rel = relative(root, target)
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path, constants.F_OK)
    return true
  } catch {
    return false
  }
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

/** Both supported layouts collide on the same logical skill name. */
async function skillNameExists(root: string, name: string): Promise<boolean> {
  return (await pathExists(join(root, name))) || (await pathExists(join(root, `${name}.md`)))
}

/** Read one skill file into its frontmatter, body, and the two editable fields. */
function parseSkill(raw: string, fallbackName: string): ParsedSkill {
  const split = splitFrontmatter(raw)
  const values = parseFrontmatter(split.frontmatter)
  const name = (values.get('name') || fallbackName).trim()
  const description = (values.get('description') || '').trim()
  const whenToUse = values.get('whenToUse')?.trim()
  return {
    name,
    description,
    whenToUse,
    frontmatter: split.frontmatter,
    body: split.hasFrontmatter ? split.body.replace(/^\r?\n/, '') : split.body,
    hasFrontmatter: split.hasFrontmatter,
    valid: validName(name) && description !== '',
  }
}

function splitFrontmatter(raw: string): {
  frontmatter: string
  body: string
  hasFrontmatter: boolean
} {
  const text = raw.replace(/^\uFEFF/, '')
  const match = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text)
  if (match === null) return { frontmatter: '', body: text, hasFrontmatter: false }
  return {
    frontmatter: match[1],
    body: text.slice(match[0].length),
    hasFrontmatter: true,
  }
}

/** Parse the small YAML subset skill frontmatter uses, preserving unknown keys. */
function parseFrontmatter(frontmatter: string): Map<string, string> {
  const values = new Map<string, string>()
  const lines = frontmatter.split(/\r?\n/)
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (line.trim() === '' || /^\s/.test(line) || line.trimStart().startsWith('#')) continue
    const match = /^([A-Za-z0-9_-]+):[ \t]*(.*)$/.exec(line)
    if (match === null) continue
    const key = match[1]
    let value = match[2]
    if (/^[|>]/.test(value)) {
      const block: string[] = []
      const folded = value.startsWith('>')
      index += 1
      while (index < lines.length) {
        const next = lines[index]
        if (next.trim() !== '' && !/^\s/.test(next)) {
          index -= 1
          break
        }
        block.push(next)
        index += 1
      }
      value = parseBlock(block, folded)
    } else if (value.startsWith('"')) {
      let buffer = value
      while (!closedQuote(buffer, '"') && index + 1 < lines.length) {
        index += 1
        buffer += `\n${lines[index]}`
      }
      value = unquoteDouble(buffer)
    } else if (value.startsWith("'")) {
      let buffer = value
      while (!closedQuote(buffer, "'") && index + 1 < lines.length) {
        index += 1
        buffer += `\n${lines[index]}`
      }
      value = unquoteSingle(buffer)
    } else {
      value = stripComment(value).trim()
    }
    values.set(key, value)
  }
  return values
}

function parseBlock(lines: string[], folded: boolean): string {
  let indent = Number.POSITIVE_INFINITY
  for (const line of lines) {
    if (line.trim() === '') continue
    const match = /^(\s*)/.exec(line)
    indent = Math.min(indent, match === null ? 0 : match[1].length)
  }
  if (!Number.isFinite(indent)) indent = 0
  const normalized = lines.map((line) => line.slice(Math.min(indent, line.length)))
  const text = folded
    ? normalized.reduce((result, line) => {
        if (line.trim() === '') return `${result}\n`
        return result === '' || result.endsWith('\n') ? result + line : `${result} ${line}`
      }, '')
    : normalized.join('\n')
  return text.replace(/\n+$/, '')
}

function closedQuote(value: string, quote: string): boolean {
  let index = 1
  while (index < value.length) {
    if (quote === '"' && value[index] === '\\') {
      index += 2
      continue
    }
    if (value[index] === quote) {
      if (quote === "'" && value[index + 1] === "'") {
        index += 2
        continue
      }
      return true
    }
    index += 1
  }
  return false
}

function unquoteDouble(value: string): string {
  const text = value.trim()
  if (!text.startsWith('"')) return text
  const end = text.lastIndexOf('"')
  const inner = end > 0 ? text.slice(1, end) : text.slice(1)
  return inner
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\')
}

function unquoteSingle(value: string): string {
  const text = value.trim()
  if (!text.startsWith("'")) return text
  const end = text.lastIndexOf("'")
  const inner = end > 0 ? text.slice(1, end) : text.slice(1)
  return inner.replace(/''/g, "'")
}

function stripComment(value: string): string {
  let quote: string | null = null
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]
    if (quote !== null) {
      if (char === quote) quote = null
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      continue
    }
    if (char === '#' && (index === 0 || /\s/.test(value[index - 1]))) {
      return value.slice(0, index)
    }
  }
  return value
}

function quoteYaml(value: string): string {
  return JSON.stringify(value)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function formatScalar(value: string): string {
  return validName(value) ? value : quoteYaml(value)
}

function formatDescription(value: string): string {
  const normalized = value.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  if (!normalized.includes('\n')) return quoteYaml(normalized)
  const lines = normalized.split('\n').map((line) => `  ${line}`)
  return `|-\n${lines.join('\n')}`
}

/** Replace one top-level key while preserving every other frontmatter line. */
function replaceFrontmatterField(frontmatter: string, key: string, formatted: string): string {
  const lines = frontmatter.split(/\r?\n/)
  const start = lines.findIndex((line) => line.startsWith(`${key}:`))
  if (start === -1) {
    const addition = `${key}: ${formatted}`.split('\n')
    return [...lines, ...addition].join('\n')
  }
  let end = start + 1
  const first = lines[start].slice(key.length + 1).trim()
  if (/^[|>]/.test(first)) {
    while (end < lines.length && (lines[end].trim() === '' || /^\s/.test(lines[end]))) end += 1
  } else if (first.startsWith('"') || first.startsWith("'")) {
    const quote = first[0]
    let buffer = first
    while (!closedQuote(buffer, quote) && end < lines.length) {
      buffer += `\n${lines[end]}`
      end += 1
    }
  } else {
    while (end < lines.length && /^\s/.test(lines[end])) end += 1
  }
  const replacement = `${key}: ${formatted}`.split('\n')
  return [...lines.slice(0, start), ...replacement, ...lines.slice(end)].join('\n')
}

function composeSkill(
  name: string,
  description: string,
  body: string,
  existingFrontmatter = '',
): string {
  let frontmatter = existingFrontmatter
  frontmatter = replaceFrontmatterField(frontmatter, 'name', formatScalar(name))
  frontmatter = replaceFrontmatterField(frontmatter, 'description', formatDescription(description))
  const trimmed = frontmatter.trim()
  const bodyText = body.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trimEnd()
  return `---\n${trimmed}\n---\n\n${bodyText}\n`
}

/** Write through a temporary sibling, then rename, so a reader never sees half a file. */
async function writeAtomic(file: string, content: string): Promise<void> {
  const temp = join(dirname(file), `.${basename(file)}.${randomUUID()}.tmp`)
  try {
    await writeFile(temp, content, 'utf8')
    await rename(temp, file)
  } catch (error) {
    await rm(temp, { force: true }).catch(() => undefined)
    throw error
  }
}

function parsePackagePath(path: string): PackageInfo | null {
  const normalized = path.replace(/\\/g, '/')
  const marker = '/node_modules/'
  const index = normalized.lastIndexOf(marker)
  if (index === -1) return null
  const rest = normalized.slice(index + marker.length)
  const segments = rest.split('/')
  let packageName = segments[0] ?? ''
  if (packageName.startsWith('@') && segments[1] !== undefined) {
    packageName = `${packageName}/${segments[1]}`
  }
  if (packageName === '') return null
  const packageDir = `${normalized.slice(0, index + marker.length)}${packageName}`
  return {
    packageDir,
    packageName,
    displayName: packageName.split('/').pop() ?? packageName,
    official: packageName.startsWith('@deepseek-ai/'),
  }
}

async function inferPackage(path: string): Promise<PackageInfo | null> {
  const direct = parsePackagePath(path)
  if (direct !== null) return direct
  let directory = dirname(path)
  for (let depth = 0; depth < 8; depth += 1) {
    try {
      const packageJson = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8')) as {
        name?: unknown
      }
      if (typeof packageJson.name === 'string' && packageJson.name !== '') {
        return {
          packageDir: directory,
          packageName: packageJson.name,
          displayName: packageJson.name.split('/').pop() ?? packageJson.name,
          official: packageJson.name.startsWith('@deepseek-ai/'),
        }
      }
    } catch {
      // Keep walking: a skill directory is often nested below the package root.
    }
    const parent = dirname(directory)
    if (parent === directory) break
    directory = parent
  }
  return null
}

interface ScanOptions {
  scope: SkillScope
  source: string
  rank: number
  readonly: boolean
  project?: WorkspaceInfo
  plugin?: PackageInfo
}

/** Scan one root one level deep, matching the filesystem provider's discovery shape. */
async function scanRoot(root: string, options: ScanOptions): Promise<SkillEntry[]> {
  let entries: Dirent[]
  try {
    entries = await readdir(root, { withFileTypes: true })
  } catch {
    return []
  }
  const skills: SkillEntry[] = []
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    let file: string | undefined
    let fallbackName = entry.name
    if (entry.isDirectory()) {
      const candidate = join(root, entry.name, SKILL_FILE)
      if (!(await isFile(candidate))) continue
      file = candidate
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      if (entry.name === SKILL_FILE) continue
      file = join(root, entry.name)
      fallbackName = entry.name.slice(0, -3)
    }
    if (file === undefined) continue
    try {
      const [raw, info] = await Promise.all([readFile(file, 'utf8'), stat(file)])
      const parsed = parseSkill(raw, fallbackName)
      skills.push({
        id: file,
        name: parsed.name || fallbackName,
        description: parsed.description,
        whenToUse: parsed.whenToUse,
        scope: options.scope,
        source: options.source,
        rank: options.rank,
        path: file,
        projectId: options.project?.id,
        projectName: options.project?.title,
        pluginName: options.plugin?.displayName,
        official: options.plugin?.official ?? false,
        readonly: options.readonly,
        valid: parsed.valid,
        mtimeMs: info.mtimeMs,
        visibleIn: [],
      })
    } catch {
      // A malformed or unreadable file is omitted from this observation.
    }
  }
  return skills
}

function fromSummary(
  summary: SkillSummaryLike,
  options: {
    scope: SkillScope
    source: string
    rank: number
    readonly: boolean
    project?: WorkspaceInfo
    plugin?: PackageInfo
    fallbackPluginName?: string
    fallbackOfficial?: boolean
  },
): SkillEntry {
  return {
    id: summary.path ?? `runtime:${summary.name}:${options.fallbackPluginName ?? ''}`,
    name: summary.name,
    description: summary.description,
    whenToUse: summary.whenToUse,
    scope: options.scope,
    source: options.source,
    provider: summary.provider,
    rank: options.rank,
    path: summary.path,
    projectId: options.project?.id,
    projectName: options.project?.title,
    pluginName: options.plugin?.displayName ?? options.fallbackPluginName,
    official: options.plugin?.official ?? options.fallbackOfficial ?? false,
    readonly: options.readonly,
    valid: validName(summary.name) && summary.description !== '',
    mtimeMs: undefined,
    visibleIn: [],
  }
}

async function listWorkspaces(registry: WorkspaceRegistryLike): Promise<WorkspaceInfo[]> {
  try {
    return registry.list().map((workspace) => ({
      id: String(workspace.id),
      title: workspace.title,
      path: workspace.path,
    }))
  } catch {
    return []
  }
}

function workspacesOverlap(root: string, candidate: string): boolean {
  return isInside(root, candidate)
}

/** Build the flat catalog every Client view groups and filters locally. */
async function collectCatalog(skills: SkillsLike, workspaces: WorkspaceInfo[]): Promise<Catalog> {
  const entries = new Map<string, SkillEntry>()
  const add = (entry: SkillEntry): void => {
    if (entry.path !== undefined && entries.has(entry.path)) return
    if (entry.path === undefined && entries.has(entry.id)) return
    entries.set(entry.path ?? entry.id, entry)
  }

  await Promise.all(
    workspaces.map(async (workspace) => {
      for (const root of [
        { path: join(workspace.path, '.dsh', 'skills'), source: 'project-dsh', rank: 100 },
        { path: join(workspace.path, '.agents', 'skills'), source: 'project-agents', rank: 200 },
      ]) {
        const skillsHere = await scanRoot(root.path, {
          scope: 'project',
          source: root.source,
          rank: root.rank,
          readonly: false,
          project: workspace,
        })
        for (const entry of skillsHere) add(entry)
      }
    }),
  )

  for (const root of GLOBAL_ROOTS) {
    const skillsHere = await scanRoot(root.path, {
      scope: 'global',
      source: root.source,
      rank: root.rank,
      readonly: false,
    })
    for (const entry of skillsHere) add(entry)
  }

  // The registry contributes bundled plugin skills, runtime skills, and any
  // custom roots the filesystem provider was configured with.
  let summaries: SkillSummaryLike[] = []
  try {
    summaries = await skills.list({})
  } catch {
    summaries = []
  }
  for (const summary of summaries) {
    if (summary.path !== undefined && entries.has(summary.path)) continue
    if (summary.source === 'project-dsh' || summary.source === 'project-agents') {
      const workspace = workspaces.find(
        (candidate) => summary.path !== undefined && workspacesOverlap(candidate.path, summary.path),
      )
      if (workspace !== undefined) {
        add(
          fromSummary(summary, {
            scope: 'project',
            source: summary.source,
            rank: rankOf(summary.source),
            readonly: false,
            project: workspace,
          }),
        )
      }
      continue
    }
    if (summary.source === 'bundled' || summary.source === 'runtime') {
      const plugin = summary.path === undefined ? null : await inferPackage(summary.path)
      add(
        fromSummary(summary, {
          scope: 'plugin',
          source: summary.source,
          rank: 600,
          readonly: true,
          plugin: plugin ?? undefined,
          fallbackPluginName:
            summary.provider !== 'runtime' && summary.provider !== 'filesystem'
              ? summary.provider
              : summary.source === 'runtime'
                ? '运行时'
                : 'DSH 内置',
          fallbackOfficial: summary.source === 'bundled',
        }),
      )
      continue
    }
    if (
      summary.source === 'custom' ||
      summary.source === 'user-dsh' ||
      summary.source === 'user-agents'
    ) {
      add(
        fromSummary(summary, {
          scope: 'global',
          source: summary.source,
          rank: rankOf(summary.source),
          // Custom roots are user-configured but not necessarily writable from
          // this UI; keep them visible and read-only until we know their root.
          readonly: summary.source === 'custom',
        }),
      )
    }
  }

  // A bundled skill shadowed by a user skill is absent from `list({})`. Scan the
  // packages that still contributed an entry so the plugin group can show all
  // of that package's skills, not only the unshadowed winners.
  const packages = new Map<string, PackageInfo>()
  for (const entry of entries.values()) {
    if (entry.scope !== 'plugin' || entry.path === undefined) continue
    const plugin = await inferPackage(entry.path)
    if (plugin !== null) packages.set(plugin.packageDir, plugin)
  }
  for (const plugin of packages.values()) {
    for (const child of ['skills', 'own-skills']) {
      const skillsHere = await scanRoot(join(plugin.packageDir, child), {
        scope: 'plugin',
        source: 'bundled',
        rank: 600,
        readonly: true,
        plugin,
      })
      for (const entry of skillsHere) add(entry)
    }
  }

  // Effective visibility for one workspace: project roots outrank global roots,
  // which outrank bundled providers. Within the same rank the first candidate
  // wins, matching the provider-order tie-break the registry documents.
  //
  // This is computed from the flat catalog rather than `skills.list({ cwd })`
  // because the catalog intentionally includes shadowed candidates as well: the
  // "all" view needs them, while the project view needs their winner. Using the
  // flat catalog also keeps a malformed-but-editable project skill visible for
  // repair instead of silently dropping it from the management surface.
  const allEntries = [...entries.values()]
  for (const workspace of workspaces) {
    const candidates = allEntries
      .filter((entry) => entry.scope !== 'project' || entry.projectId === workspace.id)
      .sort((left, right) => {
        if (left.rank !== right.rank) return left.rank - right.rank
        return left.name.localeCompare(right.name)
      })
    const winners = new Set<string>()
    for (const entry of candidates) {
      if (!entry.valid) continue
      if (winners.has(entry.name)) continue
      winners.add(entry.name)
      if (!entry.visibleIn.includes(workspace.id)) entry.visibleIn.push(workspace.id)
    }
  }

  const sorted = [...entries.values()].sort((left, right) => {
    if (left.rank !== right.rank) return left.rank - right.rank
    return left.name.localeCompare(right.name)
  })
  const counts = new Map<string, number>()
  for (const entry of sorted) {
    if (entry.scope !== 'project' || entry.projectId === undefined) continue
    counts.set(entry.projectId, (counts.get(entry.projectId) ?? 0) + 1)
  }
  return {
    workspaces: workspaces.map((workspace) => ({
      ...workspace,
      count: counts.get(workspace.id) ?? 0,
    })),
    skills: sorted,
    generatedAt: Date.now(),
  }
}

async function writableRoots(workspaces: WorkspaceInfo[]): Promise<string[]> {
  const roots = GLOBAL_ROOTS.map((root) => root.path)
  for (const workspace of workspaces) {
    roots.push(join(workspace.path, '.dsh', 'skills'))
    roots.push(join(workspace.path, '.agents', 'skills'))
  }
  return roots
}

/** Resolve both sides before comparing, so a symlink cannot escape a writable root. */
async function writablePath(target: string, workspaces: WorkspaceInfo[]): Promise<boolean> {
  for (const root of await writableRoots(workspaces)) {
    try {
      const [realRoot, realTarget] = await Promise.all([realpath(root), realpath(target)])
      if (isInside(realRoot, realTarget)) return true
    } catch {
      // A missing root or target simply cannot authorize this path.
    }
  }
  return false
}

function entryMap(catalog: Catalog): {
  byId: Map<string, SkillEntry>
  byPath: Map<string, SkillEntry>
} {
  const byId = new Map<string, SkillEntry>()
  const byPath = new Map<string, SkillEntry>()
  for (const entry of catalog.skills) {
    byId.set(entry.id, entry)
    if (entry.path !== undefined) byPath.set(entry.path, entry)
  }
  return { byId, byPath }
}

async function readSkill(entry: SkillEntry, skills: SkillsLike, cwd?: string): Promise<ReadSkill> {
  if (entry.path !== undefined) {
    const [raw, info] = await Promise.all([readFile(entry.path, 'utf8'), stat(entry.path)])
    const parsed = parseSkill(raw, entry.name)
    return {
      id: entry.id,
      path: entry.path,
      name: parsed.name || entry.name,
      description: parsed.description,
      whenToUse: parsed.whenToUse,
      content: parsed.body,
      mtimeMs: info.mtimeMs,
      readonly: entry.readonly,
      scope: entry.scope,
      source: entry.source,
      projectId: entry.projectId,
      projectName: entry.projectName,
      pluginName: entry.pluginName,
      official: entry.official,
      valid: parsed.valid,
    }
  }
  const definition = await skills.get(entry.name, cwd === undefined ? undefined : { cwd })
  if (definition === undefined) throw new Error('找不到这个 skill 的定义')
  const parsed = parseSkill(definition.content, definition.name)
  return {
    id: entry.id,
    path: entry.path,
    name: definition.name,
    description: definition.description,
    whenToUse: definition.whenToUse,
    content: parsed.hasFrontmatter ? parsed.body : definition.content,
    readonly: true,
    scope: entry.scope,
    source: entry.source,
    projectId: entry.projectId,
    projectName: entry.projectName,
    pluginName: entry.pluginName,
    official: entry.official,
    valid: validName(definition.name) && definition.description !== '',
  }
}

interface RouteContext {
  skills: SkillsLike
  registry: WorkspaceRegistryLike
  workspaces: () => Promise<WorkspaceInfo[]>
  cache: {
    catalog?: Catalog
    byId: Map<string, SkillEntry>
    byPath: Map<string, SkillEntry>
    dirty: boolean
  }
  refresh: () => Promise<Catalog>
}

async function refreshCatalog(context: RouteContext): Promise<Catalog> {
  const workspaces = await context.workspaces()
  const catalog = await collectCatalog(context.skills, workspaces)
  const maps = entryMap(catalog)
  context.cache.catalog = catalog
  context.cache.byId = maps.byId
  context.cache.byPath = maps.byPath
  context.cache.dirty = false
  return catalog
}

async function ensureCatalog(context: RouteContext): Promise<Catalog> {
  if (context.cache.dirty || context.cache.catalog === undefined) return context.refresh()
  return context.cache.catalog
}

function resolveEntry(context: RouteContext, id: string, path: string): SkillEntry | undefined {
  if (id !== '') return context.cache.byId.get(id)
  if (path !== '') return context.cache.byPath.get(path)
  return undefined
}

async function handleCatalog(context: RouteContext): Promise<Response> {
  const catalog = await context.refresh()
  return json({ ok: true, ...catalog })
}

async function handleRead(request: Request, context: RouteContext): Promise<Response> {
  const url = new URL(request.url, 'http://127.0.0.1')
  const id = url.searchParams.get('id') ?? ''
  const path = url.searchParams.get('path') ?? ''
  const cwd = url.searchParams.get('cwd') ?? undefined
  await ensureCatalog(context)
  const entry = resolveEntry(context, id, path)
  if (entry === undefined) return fail(404, 'not-found', '这个 skill 不在当前目录里，请刷新列表')
  try {
    const skill = await readSkill(entry, context.skills, cwd === '' ? undefined : cwd)
    return json({ ok: true, skill })
  } catch (error) {
    return fail(500, 'read-failed', error instanceof Error ? error.message : String(error))
  }
}

async function handleRaw(request: Request, context: RouteContext): Promise<Response> {
  const url = new URL(request.url, 'http://127.0.0.1')
  const id = url.searchParams.get('id') ?? ''
  const path = url.searchParams.get('path') ?? ''
  await ensureCatalog(context)
  const entry = resolveEntry(context, id, path)
  if (entry === undefined) return fail(404, 'not-found', '这个 skill 不在当前目录里，请刷新列表')
  if (entry.path === undefined) return fail(400, 'no-file', '这个 skill 没有独立的文件')
  try {
    const [raw, info] = await Promise.all([readFile(entry.path, 'utf8'), stat(entry.path)])
    return json({ ok: true, path: entry.path, raw, mtimeMs: info.mtimeMs })
  } catch (error) {
    return fail(500, 'read-failed', error instanceof Error ? error.message : String(error))
  }
}

/** Hand a catalog-owned file to the OS default application without a shell. */
function launchFile(path: string): Promise<void> {
  const command =
    process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'explorer.exe'
        : 'xdg-open'
  return new Promise((resolve, reject) => {
    const child = spawn(command, [path], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    })
    child.once('error', reject)
    child.once('spawn', () => {
      child.unref()
      resolve()
    })
  })
}

async function handleOpenFile(request: Request, context: RouteContext): Promise<Response> {
  const body = await readBody(request)
  const id = stringValue(body.id)
  const path = stringValue(body.path)
  if (id === '' && path === '') return fail(400, 'no-path', '缺少文件路径')
  await ensureCatalog(context)
  const entry = resolveEntry(context, id, path)
  if (entry === undefined) return fail(404, 'not-found', '这个 skill 不在当前目录里，请刷新列表')
  if (entry.path === undefined) return fail(400, 'no-file', '这个 skill 没有独立的文件')
  if (!(await isFile(entry.path))) return fail(404, 'not-found', '文件已经不存在了')
  try {
    await launchFile(entry.path)
    return json({ ok: true, path: entry.path })
  } catch (error) {
    return fail(
      500,
      'open-failed',
      `系统无法打开这个文件：${error instanceof Error ? error.message : String(error)}`,
    )
  }
}

async function handleSave(request: Request, context: RouteContext): Promise<Response> {
  const body = await readBody(request)
  const id = stringValue(body.id)
  const path = stringValue(body.path)
  const name = stringValue(body.name).trim()
  const description = stringValue(body.description)
  const content = stringValue(body.content)
  const expectedMtimeMs = numberValue(body.expectedMtimeMs)
  const force = body.force === true
  if (!validName(name)) return fail(400, 'invalid-name', '名称必须是 kebab-case：小写字母、数字和连字符')
  if (description.length > 8000) return fail(400, 'description-too-long', '描述不能超过 8000 个字符')
  if (content.length > 400_000) return fail(400, 'content-too-long', '正文不能超过 400000 个字符')

  await ensureCatalog(context)
  const entry = resolveEntry(context, id, path)
  if (entry === undefined) return fail(404, 'not-found', '这个 skill 不在当前目录里，请刷新列表')
  if (entry.readonly) return fail(403, 'readonly', '官方或插件提供的 skill 是只读的，请先复制为自建')
  if (entry.path === undefined) return fail(400, 'no-file', '这个 skill 没有可编辑的文件')
  const workspaces = await context.workspaces()
  if (!(await writablePath(entry.path, workspaces))) {
    return fail(403, 'outside-root', '这个文件不在可写的 skill 目录里')
  }

  const current = await stat(entry.path)
  if (
    !force &&
    expectedMtimeMs !== undefined &&
    Math.abs(current.mtimeMs - expectedMtimeMs) > 1
  ) {
    return json(
      {
        ok: false,
        code: 'conflict',
        message: '文件在保存前被外部修改了',
        mtimeMs: current.mtimeMs,
      },
      409,
    )
  }

  const raw = await readFile(entry.path, 'utf8')
  const parsed = parseSkill(raw, entry.name)
  const updated = composeSkill(name, description, content, parsed.frontmatter)

  const oldName = basename(entry.path) === SKILL_FILE ? basename(dirname(entry.path)) : basename(entry.path, '.md')
  const isBundle = basename(entry.path) === SKILL_FILE
  let target = entry.path
  if (isBundle) {
    const parent = dirname(dirname(entry.path))
    target = join(parent, name, SKILL_FILE)
  } else {
    target = join(dirname(entry.path), `${name}.md`)
  }
  if (oldName !== name) {
    const root = isBundle ? dirname(dirname(entry.path)) : dirname(entry.path)
    if (await skillNameExists(root, name)) {
      return fail(409, 'name-exists', `目标 ${name} 已经存在`)
    }
  }

  try {
    await writeAtomic(entry.path, updated)
    if (oldName !== name) {
      const oldContainer = isBundle ? dirname(entry.path) : entry.path
      const newContainer = isBundle ? dirname(target) : target
      try {
        await rename(oldContainer, newContainer)
      } catch (error) {
        // The content was already written; put the old bytes back so the
        // directory name and frontmatter name cannot disagree silently.
        await writeAtomic(entry.path, raw).catch(() => undefined)
        throw error
      }
    }
    context.cache.dirty = true
    const info = await stat(target)
    return json({
      ok: true,
      id: target,
      path: target,
      name,
      mtimeMs: info.mtimeMs,
    })
  } catch (error) {
    return fail(500, 'save-failed', error instanceof Error ? error.message : String(error))
  }
}

async function targetRoot(
  body: Record<string, unknown>,
  workspaces: WorkspaceInfo[],
): Promise<{ root: string; scope: 'global' | 'project'; project?: WorkspaceInfo }> {
  const requested = stringValue(body.scope)
  if (requested === 'project') {
    const projectId = stringValue(body.projectId)
    const workspace = workspaces.find((candidate) => candidate.id === projectId)
    if (workspace === undefined) throw new Error('找不到目标项目')
    return {
      root: join(workspace.path, '.dsh', 'skills'),
      scope: 'project',
      project: workspace,
    }
  }
  return { root: join(DSH_HOME, 'skills'), scope: 'global' }
}

async function uniqueName(root: string, base: string): Promise<string> {
  if (!(await skillNameExists(root, base))) return base
  for (let index = 1; index < 50; index += 1) {
    const candidate = index === 1 ? `${base}-copy` : `${base}-copy-${index}`
    if (!(await skillNameExists(root, candidate))) return candidate
  }
  throw new Error('无法生成不冲突的副本名称')
}

async function handleCreate(request: Request, context: RouteContext): Promise<Response> {
  const body = await readBody(request)
  const name = stringValue(body.name).trim()
  const description = stringValue(body.description)
  const content = stringValue(body.content)
  if (!validName(name)) return fail(400, 'invalid-name', '名称必须是 kebab-case：小写字母、数字和连字符')
  if (description.length > 8000) return fail(400, 'description-too-long', '描述不能超过 8000 个字符')
  if (content.length > 400_000) return fail(400, 'content-too-long', '正文不能超过 400000 个字符')
  const workspaces = await context.workspaces()
  let target: { root: string; scope: 'global' | 'project'; project?: WorkspaceInfo }
  try {
    target = await targetRoot(body, workspaces)
  } catch (error) {
    return fail(400, 'bad-target', error instanceof Error ? error.message : String(error))
  }
  const directory = join(target.root, name)
  if (await skillNameExists(target.root, name)) return fail(409, 'name-exists', `${name} 已经存在`)
  let created = false
  try {
    await mkdir(target.root, { recursive: true })
    await mkdir(directory)
    created = true
    const file = join(directory, SKILL_FILE)
    await writeFile(file, composeSkill(name, description, content), { encoding: 'utf8', flag: 'wx' })
    context.cache.dirty = true
    return json({ ok: true, id: file, path: file, name })
  } catch (error) {
    if (created) await rm(directory, { recursive: true, force: true }).catch(() => undefined)
    return fail(500, 'create-failed', error instanceof Error ? error.message : String(error))
  }
}

async function handleCopy(request: Request, context: RouteContext): Promise<Response> {
  const body = await readBody(request)
  await ensureCatalog(context)
  const source = resolveEntry(context, stringValue(body.id), stringValue(body.path))
  if (source === undefined) return fail(404, 'not-found', '找不到要复制的 skill')
  const workspaces = await context.workspaces()
  let target: { root: string; scope: 'global' | 'project'; project?: WorkspaceInfo }
  try {
    target = await targetRoot(body, workspaces)
  } catch (error) {
    return fail(400, 'bad-target', error instanceof Error ? error.message : String(error))
  }
  const requestedName = stringValue(body.name).trim()
  const base = requestedName === '' ? source.name : requestedName
  if (!validName(base)) return fail(400, 'invalid-name', '名称必须是 kebab-case：小写字母、数字和连字符')
  let created: string | undefined
  try {
    const detail = await readSkill(source, context.skills)
    await mkdir(target.root, { recursive: true })
    const nameToUse = await uniqueName(target.root, base)
    const directory = join(target.root, nameToUse)
    await mkdir(directory, { recursive: false })
    created = directory
    const file = join(directory, SKILL_FILE)
    await writeFile(file, composeSkill(nameToUse, detail.description, detail.content), {
      encoding: 'utf8',
      flag: 'wx',
    })
    context.cache.dirty = true
    return json({ ok: true, id: file, path: file, name: nameToUse })
  } catch (error) {
    if (created !== undefined) await rm(created, { recursive: true, force: true }).catch(() => undefined)
    return fail(500, 'copy-failed', error instanceof Error ? error.message : String(error))
  }
}

/**
 * Register the read-only catalog plus the three write operations used by the
 * Client editor. Every route is exact-path and same-origin; the Host's Web
 * carrier admits the peer before the handler runs.
 */
export function apply(ctx: Context): void {
  const service = ctx as unknown as {
    skills?: SkillsLike
    workspaceRegistry?: WorkspaceRegistryLike
    webServer?: WebServerLike
    effect?: (factory: () => () => void) => () => void
  }
  if (
    service.skills === undefined ||
    service.workspaceRegistry === undefined ||
    service.webServer === undefined
  ) {
    return
  }
  const webServer = service.webServer
  const registry = service.workspaceRegistry
  const context: RouteContext = {
    skills: service.skills,
    registry,
    workspaces: () => listWorkspaces(registry),
    cache: {
      catalog: undefined,
      byId: new Map(),
      byPath: new Map(),
      dirty: true,
    },
    refresh: async () => refreshCatalog(context),
  }

  const registerResource = (
    path: string,
    resource: (request: Request) => Promise<Response>,
  ): void => {
    const route = (): (() => void) =>
      webServer.register({ kind: 'exact', path, resource })
    if (service.effect !== undefined) service.effect(route)
    else route()
  }

  const registerHandler = (
    path: string,
    handler: (request: IncomingMessage, response: ServerResponse) => Promise<void>,
  ): void => {
    const route = (): (() => void) =>
      webServer.register({ kind: 'exact', path, handler })
    if (service.effect !== undefined) service.effect(route)
    else route()
  }

  const post = (
    path: string,
    operation: (request: Request, context: RouteContext) => Promise<Response>,
    failureCode: string,
  ): void => {
    registerHandler(path, async (request, response) => {
      if (request.method !== 'POST') {
        await writeWebResponse(fail(405, 'method', '只支持 POST'), response)
        return
      }
      try {
        const webRequest = await webRequestFromNode(request)
        const result = await operation(webRequest, context)
        await writeWebResponse(result, response)
      } catch (error) {
        await writeWebResponse(
          fail(500, failureCode, error instanceof Error ? error.message : String(error)),
          response,
        )
      }
    })
  }

  registerResource('/api/dsh-skill-cabinet/catalog', (request) => {
    if (request.method !== 'GET') return Promise.resolve(fail(405, 'method', '只支持 GET'))
    return handleCatalog(context).catch((error) =>
      fail(500, 'catalog-failed', error instanceof Error ? error.message : String(error)),
    )
  })

  registerResource('/api/dsh-skill-cabinet/read', (request) => {
    if (request.method !== 'GET') return Promise.resolve(fail(405, 'method', '只支持 GET'))
    return handleRead(request, context).catch((error) =>
      fail(500, 'read-failed', error instanceof Error ? error.message : String(error)),
    )
  })

  registerResource('/api/dsh-skill-cabinet/raw', (request) => {
    if (request.method !== 'GET') return Promise.resolve(fail(405, 'method', '只支持 GET'))
    return handleRaw(request, context).catch((error) =>
      fail(500, 'read-failed', error instanceof Error ? error.message : String(error)),
    )
  })

  post('/api/dsh-skill-cabinet/save', handleSave, 'save-failed')
  post('/api/dsh-skill-cabinet/open', handleOpenFile, 'open-failed')
  post('/api/dsh-skill-cabinet/create', handleCreate, 'create-failed')
  post('/api/dsh-skill-cabinet/copy', handleCopy, 'copy-failed')
}
