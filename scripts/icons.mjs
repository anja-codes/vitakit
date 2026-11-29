#!/usr/bin/env node
/**
 * Write `src/runtime/icons.json`, the icons of the links in a profile, from the
 * platforms in `src/socials.ts`.
 *
 * The platforms' icons are Simple Icons (CC0 1.0), the fallback `link` is
 * Tabler's (MIT); both come from their Iconify packages, which are only dev
 * dependencies: the result is committed, and a project never fetches an icon.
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
if (process.argv.includes('--check')) {
  const committed = await readFile(target, 'utf8').catch(() => '')
  if (committed !== written) {
    console.error('src/runtime/icons.json is not what scripts/icons.mjs writes. Run `node scripts/icons.mjs`.')
    process.exit(1)
  }
  console.log('src/runtime/icons.json is up to date.')
} else {
  await writeFile(target, written)
  console.log(`Wrote src/runtime/icons.json (${Object.keys(collection.icons).length} icons).`)
}
