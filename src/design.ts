/**
 * Which theme and which layout a project uses, read from its files: the
 * imports of `app/assets/css/main.css`, `vitakit.layout` in `nuxt.config.ts`,
 * and whether `app/layouts/default.vue` exists.
 *
 * Projects created before themes were packaged have the styles in `main.css`
 * itself and a layout of their own: both read as "your own", as if ejected.
 */
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { resolveAsset } from './assets'
import { nuxtConfigOption } from './edit/typescript'
import { DEFAULT_LAYOUT, layoutNames, THEME_IMPORT_PREFIX, themeNames } from './layouts'

export const STYLESHEET = 'app/assets/css/main.css'
/** Where `vitakit eject theme` writes the theme, next to the stylesheet importing it. */
export const EJECTED_THEME = 'app/assets/css/theme.css'
export const LOCAL_LAYOUT = 'app/layouts/default.vue'
/** How `main.css` imports the ejected theme. */
export const EJECTED_IMPORT = './theme.css'
const CONFIG_FILES = ['nuxt.config.ts', 'nuxt.config.mts', 'nuxt.config.js', 'nuxt.config.mjs']

export type ThemeState
  /** `main.css` imports a theme from the package. */
  = | { kind: 'packaged', name: string, problem?: string }
  /** `main.css` imports `./theme.css`, a copy from `vitakit eject theme`. */
    | { kind: 'ejected', file: string }
  /** `main.css` imports no theme: its styles are its own. */
    | { kind: 'own', file: string }
    | { kind: 'missing' }

export type LayoutState
  /** No layout of the project's own: the packaged one `vitakit.layout` names. */
  = | { kind: 'packaged', name: string, configured: boolean, problem?: string }
  /** `app/layouts/default.vue`, which wins over any packaged layout. */
    | { kind: 'own', file: string }
  /** `vitakit.layout` is set in a way that cannot be read without running Nuxt. */
    | { kind: 'unknown', reason: string }

/** One `@import` of a stylesheet: what it names, and where it is. */
export interface CssImport {
  specifier: string
  start: number
  end: number
}

/** The `@import`s of a stylesheet, outside comments, in order. */
export function cssImports(source: string): CssImport[] {
  // Blank out comments, keeping offsets, so that a commented import is no import.
  const code = source.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, ' '))
  const found: CssImport[] = []
  for (const match of code.matchAll(/@import\s+(?:url\(\s*)?(["'])([^"']+)\1/g)) {
    const start = match.index + match[0].length - match[2]!.length - 1
    found.push({ specifier: match[2]!, start, end: start + match[2]!.length })
  }
  return found
}

/** The packaged theme an import names, if it names one. */
export function packagedThemeName(specifier: string): string | undefined {
  if (!specifier.startsWith(THEME_IMPORT_PREFIX) || !specifier.endsWith('.css')) return undefined
  return specifier.slice(THEME_IMPORT_PREFIX.length, -'.css'.length)
}

export async function themeOf(root: string): Promise<ThemeState> {
  const source = await readFile(join(root, STYLESHEET), 'utf8').catch(() => undefined)
  if (source === undefined) return { kind: 'missing' }
  const imports = cssImports(source)
  for (const { specifier } of imports) {
    const name = packagedThemeName(specifier)
    if (name === undefined) continue
    const available = await themeNames(resolveAsset('themes'))
    return available.includes(name)
      ? { kind: 'packaged', name }
      : { kind: 'packaged', name, problem: `there is no theme "${name}"; the themes are ${available.map(other => `"${other}"`).join(', ')}` }
  }
  if (imports.some(({ specifier }) => specifier === EJECTED_IMPORT)) return { kind: 'ejected', file: EJECTED_THEME }
  return { kind: 'own', file: STYLESHEET }
}

/** `vitakit.layout` in the project's Nuxt config, as written. */
export async function configuredLayout(root: string): Promise<{ ok: true, value: string | undefined, file?: string } | { ok: false, reason: string }> {
  for (const file of CONFIG_FILES) {
    const source = await readFile(join(root, file), 'utf8').catch(() => undefined)
    if (source === undefined) continue
    const option = nuxtConfigOption(source, 'vitakit', 'layout')
    return option.ok ? { ok: true, value: option.value, file } : { ok: false, reason: `${file}: ${option.reason}` }
  }
  return { ok: true, value: undefined }
}

export async function layoutOf(root: string): Promise<LayoutState> {
  if (existsSync(join(root, LOCAL_LAYOUT))) return { kind: 'own', file: LOCAL_LAYOUT }
  const configured = await configuredLayout(root)
  if (!configured.ok) return { kind: 'unknown', reason: configured.reason }
  const name = configured.value ?? DEFAULT_LAYOUT
  const available = await layoutNames(resolveAsset('runtime/layouts'))
  return {
    kind: 'packaged',
    name,
    configured: configured.value !== undefined,
    ...available.includes(name)
      ? {}
      : { problem: `vitakit.layout: there is no layout "${name}"; the layouts are ${available.map(other => `"${other}"`).join(', ')}` },
  }
}

/** The theme's line in `status`. */
export function describeTheme(theme: ThemeState): string {
  switch (theme.kind) {
    case 'packaged': return `${theme.name} (vitakit's)`
    case 'ejected': return `your own copy, ${theme.file}`
    case 'own': return `your own, in ${theme.file}`
    case 'missing': return `none: no ${STYLESHEET}`
  }
}

/** The layout's line in `status`. */
export function describeLayout(layout: LayoutState): string {
  switch (layout.kind) {
    case 'packaged': return `${layout.name} (vitakit's${layout.configured ? '' : ', the default'})`
    case 'own': return `your own, ${layout.file}`
    case 'unknown': return `cannot tell: ${layout.reason}`
  }
}


export interface Choice {
  name: string
  /** What its file says of itself: the first paragraph of its header. */
  description: string
}

/** The first paragraph of a file's header after `"<name>":`, as one line. */
function ownDescription(source: string, name: string): string {
  const start = source.indexOf(`"${name}":`)
  if (start === -1) return ''
  const lines: string[] = []
  for (const line of source.slice(start + name.length + 3).split('\n')) {
    const text = line.replace(/^\s*\*\s?/, '').trim()
    if (!text || text.startsWith('*/') || text === '/') break
    lines.push(text.replace(/\*\/\s*$/, '').trim())
  }
  return lines.join(' ').trim()
}

/** The themes vitakit ships, and what each looks like. */
export async function themeChoices(): Promise<Choice[]> {
  const dir = resolveAsset('themes')
  return Promise.all((await themeNames(dir)).map(async name =>
    ({ name, description: ownDescription(await readFile(join(dir, `${name}.css`), 'utf8'), name) })))
}

/** The layouts vitakit ships, and what each is like. */
export async function layoutChoices(): Promise<Choice[]> {
  const dir = resolveAsset('runtime/layouts')
  return Promise.all((await layoutNames(dir)).map(async name =>
    ({ name, description: ownDescription(await readFile(join(dir, `${name}.vue`), 'utf8'), name) })))
}

/** The preamble PDF documents share, where `\vitapalette{<name>}` chooses their colours. */
export const PREAMBLE = 'cv-tex/preamble.tex'

/** The `\vitapalette{…}` of a preamble, outside comments, in order: the name and where it is. */
export function pdfPalettes(source: string): { name: string, start: number, end: number }[] {
  // Blank out comments, keeping offsets: everything from an unescaped `%`.
  const code = source.replace(/(^|[^\\])(%.*)/gm, (_match, before: string, comment: string) => before + ' '.repeat(comment.length))
  return [...code.matchAll(/\\vitapalette\s*\{([\w-]+)\}/g)].map((match) => {
    const start = match.index + match[0].lastIndexOf('{') + 1
    return { name: match[1]!, start, end: start + match[1]!.length }
  })
}

/**
 * The preamble choosing the palette `name` instead of `from`: only where it
 * has one `\vitapalette`, naming `from`, so the PDF followed the site's theme.
 */
export function choosingPalette(preamble: string, from: string, name: string): string | undefined {
  const palettes = pdfPalettes(preamble)
  if (palettes.length !== 1 || palettes[0]!.name !== from) return undefined
  return `${preamble.slice(0, palettes[0]!.start)}${name}${preamble.slice(palettes[0]!.end)}`
}

/** `main.css` importing the packaged theme `name` where it imports `from` (a packaged theme or `./theme.css`). */
export function importingTheme(stylesheet: string, from: string, name: string): string | undefined {
  const imported = cssImports(stylesheet).find(({ specifier }) => specifier === from)
  if (!imported) return undefined
  return `${stylesheet.slice(0, imported.start)}${THEME_IMPORT_PREFIX}${name}.css${stylesheet.slice(imported.end)}`
}
