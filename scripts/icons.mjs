#!/usr/bin/env node
/**
 * Write `src/runtime/icons.json`, the icons of the links in a profile, from the
 * platforms in `src/socials.ts`.
 *
 * The platforms' icons are Simple Icons (CC0 1.0), the fallback `link` is
 * Tabler's (MIT); both come from their Iconify packages, which are only dev
 * dependencies: the result is committed, and a project never fetches an icon.
 * Next to it, `icons.LICENSE.md`: where they come from, and Tabler's licence,
 * which goes with every copy (`licenses/tabler-icons.LICENSE`, as in Tabler's
 * repository; the Iconify package does not include it).
 *
 *   node scripts/icons.mjs [--check]
 *
 * `--check` fails when the committed file differs from what would be written.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import process from 'node:process'
import { FALLBACK_ICON, PLATFORMS } from '../src/socials.ts'

const require = createRequire(import.meta.url)
const target = fileURLToPath(new URL('../src/runtime/icons.json', import.meta.url))
const licenseTarget = fileURLToPath(new URL('../src/runtime/icons.LICENSE.md', import.meta.url))
const tablerLicense = fileURLToPath(new URL('./licenses/tabler-icons.LICENSE', import.meta.url))

function icon(set, name) {
  const data = set.icons[name] ?? (set.aliases?.[name] && set.icons[set.aliases[name].parent])
  if (!data) throw new Error(`${set.prefix} has no icon "${name}"`)
  return {
    body: data.body,
    ...(data.width ?? set.width) !== 24 ? { width: data.width ?? set.width } : {},
    ...(data.height ?? set.height) !== 24 ? { height: data.height ?? set.height } : {},
  }
}

const simpleIcons = require('@iconify-json/simple-icons/icons.json')
const tabler = require('@iconify-json/tabler/icons.json')
/** "Simple Icons 16.38.1 by Simple Icons Collaborators, CC0 1.0 (https://…)" */
function credit(name) {
  const info = require(`@iconify-json/${name}/info.json`)
  return `${info.name} ${info.version} by ${info.author.name}, ${info.license.title} (${info.license.url})`
}

const collection = {
  prefix: 'vitakit',
  info: {
    name: 'vitakit',
    license: {
      title: `Platforms: ${credit('simple-icons')}. "${FALLBACK_ICON}": ${credit('tabler')}.`,
    },
  },
  width: 24,
  height: 24,
  icons: {
    ...Object.fromEntries(PLATFORMS.map(platform => [platform.name, icon(simpleIcons, platform.simpleIcons ?? platform.name)])),
    [FALLBACK_ICON]: icon(tabler, 'link'),
  },
}

const written = `${JSON.stringify(collection, null, 2)}\n`
const license = [
  '# The icons in icons.json',
  '',
  'Written by `scripts/icons.mjs`; do not edit.',
  '',
  `The platforms' icons — ${PLATFORMS.map(platform => platform.label).join(', ')} — are from`,
  `${credit('simple-icons')}: dedicated to the public domain, with no conditions.`,
  'The logos remain trademarks of their owners; vitakit shows them only to link',
  'to a profile on the platform each one stands for, which implies no endorsement.',
  '',
  `The icon "${FALLBACK_ICON}" is from ${credit('tabler')}, under this licence:`,
  '',
  '```',
  (await readFile(tablerLicense, 'utf8')).trimEnd(),
  '```',
  '',
].join('\n')

if (process.argv.includes('--check')) {
  const stale = []
  if (await readFile(target, 'utf8').catch(() => '') !== written) stale.push('src/runtime/icons.json')
  if (await readFile(licenseTarget, 'utf8').catch(() => '') !== license) stale.push('src/runtime/icons.LICENSE.md')
  if (stale.length) {
    console.error(`${stale.join(' and ')} ${stale.length > 1 ? 'are' : 'is'} not what scripts/icons.mjs writes. Run \`node scripts/icons.mjs\`.`)
    process.exit(1)
  }
  console.log('src/runtime/icons.json and icons.LICENSE.md are up to date.')
} else {
  await writeFile(target, written)
  await writeFile(licenseTarget, license)
  console.log(`Wrote src/runtime/icons.json (${Object.keys(collection.icons).length} icons) and icons.LICENSE.md.`)
}
