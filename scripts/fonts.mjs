#!/usr/bin/env node
/**
 * Write `src/themes/fonts/`: the fonts the themes use, bundled with vitakit so
 * that neither a site's visitors nor its build fetch a font from anywhere.
 *
 * For each family: its WOFF2 files, one per character set (and style), copied
 * from its Fontsource package (a dev dependency); `<name>.css` with an
 * `@font-face` per file, which a theme imports; and `<name>.LICENSE.txt`.
 * A browser downloads only the character sets a page needs (`unicode-range`).
 *
 *   node scripts/fonts.mjs [--check]
 *
 * `--check` fails when the committed files differ from what would be written.
 */
import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

const require = createRequire(import.meta.url)
const target = fileURLToPath(new URL('../src/themes/fonts/', import.meta.url))

/** The families, and which of each package's files a theme needs. */
const FAMILIES = [
  {
    name: 'inter',
    family: 'Inter',
    package: '@fontsource-variable/inter',
    // Variable: every weight in one file per character set and style.
    variable: true,
    styles: ['normal', 'italic'],
    file: (subset, style) => `inter-${subset}-wght-${style}.woff2`,
  },
  {
    name: 'source-sans-3',
    // Not "Source Sans 3": a name ending in a digit is minified to `Source Sans \33`
    // in @font-face but not in a token, and @nuxt/fonts, comparing the two,
    // would fetch the font it already has. Same font, same files.
    family: 'Source Sans',
    package: '@fontsource-variable/source-sans-3',
    variable: true,
    styles: ['normal', 'italic'],
    file: (subset, style) => `source-sans-3-${subset}-wght-${style}.woff2`,
  },
  {
    name: 'fjord-one',
    family: 'Fjord One',
    package: '@fontsource/fjord-one',
    // One weight only: a theme sets it in that weight, not a faked bold.
    variable: false,
    styles: ['normal'],
    file: subset => `fjord-one-${subset}-400-normal.woff2`,
  },
]

/** Every file `src/themes/fonts/` should hold: name -> contents. */
async function files() {
  const result = new Map()
  for (const font of FAMILIES) {
    const dir = join(require.resolve(`${font.package}/package.json`), '..')
    const { version } = require(`${font.package}/package.json`)
    const subsets = require(`${font.package}/unicode.json`)
    // A variable font covers the weights of its axis; a static one its only weight.
    const metadata = require(`${font.package}/metadata.json`)
    const weight = font.variable ? `${metadata.variable.wght.min} ${metadata.variable.wght.max}` : metadata.weights.join(' ')
    const faces = []
    for (const style of font.styles) {
      for (const [subset, range] of Object.entries(subsets)) {
        const file = font.file(subset, style)
        result.set(file, await readFile(join(dir, 'files', file)))
        faces.push([
          '@font-face {',
          `  font-family: "${font.family}";`,
          `  font-style: ${style};`,
          `  font-weight: ${weight};`,
          '  font-display: swap;',
          `  src: url("./${file}") format("woff2");`,
          `  unicode-range: ${range};`,
          '}',
        ].join('\n'))
      }
    }
    result.set(`${font.name}.css`, Buffer.from([
      `/* ${font.family}, bundled with vitakit: ${font.package} ${version}, SIL Open Font License 1.1 (${font.name}.LICENSE.txt).`,
      '   Written by scripts/fonts.mjs; do not edit. */',
      '',
      faces.join('\n\n'),
      '',
    ].join('\n')))
    result.set(`${font.name}.LICENSE.txt`, await readFile(join(dir, 'LICENSE')))
  }
  return result
}

const wanted = await files()
if (process.argv.includes('--check')) {
  const present = existsSync(target) ? (await readdir(target)).sort() : []
  const stale = [...new Set([...present, ...wanted.keys()])].filter(name =>
    !wanted.has(name) || !present.includes(name))
  for (const [name, contents] of wanted) {
    if (present.includes(name) && !(await readFile(join(target, name))).equals(contents)) stale.push(name)
  }
  if (stale.length) {
    console.error(`src/themes/fonts/ is not what scripts/fonts.mjs writes (${stale.join(', ')}). Run \`node scripts/fonts.mjs\`.`)
    process.exit(1)
  }
  console.log(`src/themes/fonts/ is up to date (${wanted.size} files).`)
} else {
  await rm(target, { recursive: true, force: true })
  await mkdir(target, { recursive: true })
  for (const [name, contents] of wanted) await writeFile(join(target, name), contents)
  console.log(`Wrote src/themes/fonts/ (${wanted.size} files).`)
}
