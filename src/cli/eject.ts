/**
 * Shared package files a project can take over.
 */
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { resolveAsset } from '../assets'
import { configuredLayout, cssImports, EJECTED_IMPORT, EJECTED_THEME, layoutOf, LOCAL_LAYOUT, STYLESHEET, themeOf } from '../design'
import { DEFAULT_LAYOUT, DEFAULT_THEME, layoutFile, THEME_IMPORT_PREFIX, themeNames } from '../layouts'
import { CommandError } from './command'
import type { Plan, PlanItem } from './plan'

export interface EjectableAsset {
  name: string
  /** Destination relative to the project root. */
  target: string
  /** What taking it over affects. */
  scope: string
  /** What to do after ejecting. */
  after: string
  /** What ejecting it writes. */
  plan: (root: string, options: { force: boolean }) => Promise<Plan>
}

const SCOPES: Record<string, string> = {
  VitaSection: 'every section on every page; prefer customize for one section',
  VitaEntry: 'every entry row of every section',
  VitaDate: 'every date on the website',
  VitaLinks: 'a row of links as text',
  VitaProfile: 'who you are, at the top of the home page',
  VitaSocials: 'the profile\'s links as icons, in the layout',
  VitaIcon: 'every icon: vitakit\'s and your own',
  VitaMarkdown: 'every Markdown page body',
  VitaIssues: 'the development error banner',
  VitaPublications: 'how a publication list is laid out: its headings and groups',
  VitaPublication: 'how each reference looks on the website',
}

/** Write `target` with `content`: a new file, or with `force` a replacement that keeps a backup. */
function write(root: string, target: string, content: string, reason: string, force: boolean): PlanItem {
  if (!existsSync(join(root, target))) return { kind: 'create', path: target, content, reason }
  if (!force) {
    throw new CommandError(`${target} is already yours. --force replaces it with vitakit's current version, keeping yours as a backup.`)
  }
  return { kind: 'replace', path: target, content, reason: "vitakit's current version; yours is kept next to it as a .backup" }
}

/** A packaged file taken over as it is. */
function copied(asset: Omit<EjectableAsset, 'plan'>, source: string): EjectableAsset {
  return {
    ...asset,
    plan: async (root, { force }) => ({ items: [write(root, asset.target, await readFile(source, 'utf8'), asset.scope, force)] }),
  }
}

/**
 * The theme `main.css` imports, copied next to it as `theme.css`, and the
 * import pointed at the copy. A theme ejected before is replaced only with
 * `--force`, by the packaged theme it was copied from.
 */
async function themePlan(root: string, { force }: { force: boolean }): Promise<Plan> {
  const theme = await themeOf(root)
  if (theme.kind === 'missing') throw new CommandError(`there is no ${STYLESHEET}, so no theme to take over`)
  if (theme.kind === 'own') {
    throw new CommandError(`${STYLESHEET} imports no vitakit theme: its styles are already your own. `
      + `To use vitakit's instead, replace them with @import "${THEME_IMPORT_PREFIX}${DEFAULT_THEME}.css"; after @import "tailwindcss";`)
  }
  const themes = resolveAsset('themes')
  if (theme.kind === 'ejected') {
    const copied = await readFile(join(root, EJECTED_THEME), 'utf8').catch(() => '')
    const named = /vitakit's theme "([\w-]+)"/.exec(copied)?.[1]
    const name = named && (await themeNames(themes)).includes(named) ? named : DEFAULT_THEME
    return { items: [write(root, EJECTED_THEME, await readFile(join(themes, `${name}.css`), 'utf8'), `the theme "${name}"`, force)] }
  }
  if (theme.problem) throw new CommandError(`${STYLESHEET}: ${theme.problem}`)

  const content = await readFile(join(themes, `${theme.name}.css`), 'utf8')
  const stylesheet = await readFile(join(root, STYLESHEET), 'utf8')
  const imported = cssImports(stylesheet).find(({ specifier }) => specifier === `${THEME_IMPORT_PREFIX}${theme.name}.css`)!
  return {
    items: [
      write(root, EJECTED_THEME, content, `the theme "${theme.name}", yours to change`, force),
      {
        kind: 'edit',
        path: STYLESHEET,
        before: stylesheet,
        after: `${stylesheet.slice(0, imported.start)}${EJECTED_IMPORT}${stylesheet.slice(imported.end)}`,
        reason: 'imports your copy instead',
      },
    ],
  }
}

/** The layout `vitakit.layout` names, as the project's `app/layouts/default.vue`. */
async function layoutPlan(root: string, { force }: { force: boolean }): Promise<Plan> {
  const layout = await layoutOf(root)
  if (layout.kind === 'unknown') {
    throw new CommandError(`cannot tell which layout the site uses: ${layout.reason}`)
  }
  let name: string
  if (layout.kind === 'packaged') {
    if (layout.problem) throw new CommandError(layout.problem)
    name = layout.name
  } else {
    // A layout of the project's own: replaced only with --force, by the configured one.
    const configured = await configuredLayout(root)
    name = (configured.ok && configured.value) || DEFAULT_LAYOUT
  }
  const file = await layoutFile(resolveAsset('runtime/layouts'), name)
  if (!file.ok) throw new CommandError(`vitakit.layout: ${file.reason}`)
  return { items: [write(root, LOCAL_LAYOUT, await readFile(file.file, 'utf8'), `the layout "${name}", yours to change`, force)] }
}

export async function ejectableAssets(): Promise<EjectableAsset[]> {
  const componentsDir = resolveAsset('runtime/components')
  const components = (await readdir(componentsDir)).filter(file => file.endsWith('.vue')).sort()
  return [
    {
      name: 'theme',
      target: EJECTED_THEME,
      scope: 'the whole design: tokens, and the styles of every vitakit class',
      after: `${EJECTED_THEME} is your theme from now on; ${STYLESHEET} imports it.`,
      plan: themePlan,
    },
    {
      name: 'layout',
      target: LOCAL_LAYOUT,
      scope: 'header, menu and footer of every page',
      after: `${LOCAL_LAYOUT} is your layout from now on; vitakit.layout in nuxt.config.ts no longer matters.`,
      plan: layoutPlan,
    },
    ...components.map(file => copied({
      name: basename(file, '.vue'),
      target: `app/components/${file}`,
      scope: SCOPES[basename(file, '.vue')] ?? 'the website',
      after: 'Your copy is used instead of vitakit\'s from now on.',
    }, join(componentsDir, file))),
    copied({
      name: 'publications.csl',
      target: 'content/publications.csl',
      scope: 'how publications.bib is formatted on the website (not the PDF)',
      after: 'Edit it, or replace it with any CSL style, e.g. from zotero.org/styles.',
    }, join(resolveAsset('styles'), 'vitakit-math.csl')),
    copied({
      name: 'vitakit-cv.cls',
      target: 'cv-tex/vitakit-cv.cls',
      scope: 'the LaTeX class of every PDF document; preamble.tex is usually enough',
      after: 'Every PDF document uses your copy from now on.',
    }, resolveAsset('tex/vitakit-cv.cls')),
  ]
}

export async function ejectPlan(root: string, asset: EjectableAsset, { force }: { force: boolean }): Promise<Plan> {
  return asset.plan(root, { force })
}
