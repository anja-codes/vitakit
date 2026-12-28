#!/usr/bin/env node
/**
 * Build the scaffolded example in every theme × layout combination, or one,
 * and check what a build alone would not:
 *
 *   - no font is downloaded: every theme bundles its fonts;
 *   - every class the layout writes is in the built CSS: the theme lets
 *     Tailwind see the layout, and defines the tokens it uses;
 *   - no CSS variable is used that nothing defines.
 *
 *   node scripts/check-themes.mjs                              every combination
 *   node scripts/check-themes.mjs --theme tundra --layout classic
 *   node scripts/check-themes.mjs --list                       the combinations, as JSON (for CI)
 *
 * Needs `pnpm build` first. The example is switched with `vitakit theme use`
 * and switched back afterwards, also when a check fails.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'
import { parseArgs } from 'node:util'

const root = fileURLToPath(new URL('..', import.meta.url))
const example = join(root, 'examples/scaffolded')
const names = (dir, extension) => readdirSync(join(root, dir)).filter(file => file.endsWith(extension)).map(file => file.slice(0, -extension.length)).sort()
const THEMES = names('src/themes', '.css')
const LAYOUTS = names('src/runtime/layouts', '.vue')

const { values } = parseArgs({ options: { theme: { type: 'string' }, layout: { type: 'string' }, list: { type: 'boolean' } } })
if (values.list) {
  console.log(JSON.stringify({ theme: THEMES, layout: LAYOUTS }))
  process.exit(0)
}
for (const [kind, name, known] of [['theme', values.theme, THEMES], ['layout', values.layout, LAYOUTS]]) {
  if (name !== undefined && !known.includes(name)) {
    console.error(`There is no ${kind} "${name}"; the ${kind}s are ${known.join(', ')}.`)
    process.exit(2)
  }
}
if (!existsSync(join(root, 'dist/nuxt.mjs'))) {
  console.error('dist/ is missing: run `pnpm build` first.')
  process.exit(2)
}

function run(command, args, cwd = example) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } })
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed:\n${(result.stdout + result.stderr).trim().split('\n').slice(-25).join('\n')}`)
  return result.stdout
}

/** The classes a layout writes: in `class`, and in the `*-class` attributes of transitions and links. */
function layoutClasses(layout) {
  const source = readFileSync(join(root, 'src/runtime/layouts', `${layout}.vue`), 'utf8')
  const template = source.slice(source.indexOf('<template>'))
  const classes = new Set()
  for (const match of template.matchAll(/\s(?:[\w-]+-)?class="([^"]*)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name && !name.startsWith('vita-')) classes.add(name)
  }
  return [...classes]
}

/** `lg:hidden` as it appears in a selector: `.lg\:hidden`. */
const selector = name => `.${name.replace(/[:/.[\]()%#,]/g, character => `\\${character}`)}`

function check(theme, layout) {
  const problems = []
  rmSync(join(example, '.output'), { recursive: true, force: true })
  run(process.execPath, [join(root, 'src/bin/vitakit.mjs'), 'theme', 'use', theme, '--layout', layout, '--yes'])
  run('pnpm', ['generate'])
  run(process.execPath, [join(root, 'src/bin/vitakit.mjs'), 'verify'])

  const fonts = join(example, '.output/public/_fonts')
  if (existsSync(fonts) && readdirSync(fonts).length) {
    problems.push(`@nuxt/fonts downloaded ${readdirSync(fonts).length} font file(s): a family the theme names is not bundled, or not recognized as bundled`)
  }

  const assets = join(example, '.output/public/_nuxt')
  const css = readdirSync(assets).filter(file => file.endsWith('.css')).map(file => readFileSync(join(assets, file), 'utf8')).join('\n')
  const missing = layoutClasses(layout).filter(name => !css.includes(selector(name)))
  if (missing.length) problems.push(`classes of the layout not in the CSS: ${missing.join(' ')}`)

  // Not defined in CSS, rightly: Tailwind's own (`--tw-`), UnoCSS's in Nuxt's
  // error pages (`--un-`), and what VitaIcon sets on the element itself.
  const elsewhere = name => name.startsWith('--tw-') || name.startsWith('--un-') || name === '--vita-icon'
  const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1]))
  const undefinedVars = [...new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map(match => match[1]))]
    .filter(name => !defined.has(name) && !elsewhere(name))
  if (undefinedVars.length) problems.push(`variables used but defined nowhere: ${undefinedVars.join(' ')}`)
  return problems
}

const combinations = THEMES.filter(theme => !values.theme || theme === values.theme)
  .flatMap(theme => LAYOUTS.filter(layout => !values.layout || layout === values.layout).map(layout => [theme, layout]))

const saved = Object.fromEntries(['app/assets/css/main.css', 'nuxt.config.ts', 'cv-tex/preamble.tex'].map(file => [file, readFileSync(join(example, file), 'utf8')]))
let failed = 0
try {
  for (const [theme, layout] of combinations) {
    const label = `${theme} × ${layout}`
    let problems
    try {
      problems = check(theme, layout)
    } catch (error) {
      problems = [error instanceof Error ? error.message : String(error)]
    }
    if (problems.length) failed++
    console.log(problems.length ? `✖ ${label}\n${problems.map(problem => `    ${problem.replace(/\n/g, '\n    ')}`).join('\n')}` : `✓ ${label}`)
  }
} finally {
  for (const [file, contents] of Object.entries(saved)) writeFileSync(join(example, file), contents)
}
console.log(`\n${combinations.length - failed} of ${combinations.length} combination(s) build and pass.`)
process.exit(failed ? 1 : 0)
