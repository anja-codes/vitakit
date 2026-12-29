import { deepStrictEqual } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_LAYOUT, DEFAULT_THEME, layoutNames, themeNames, THEME_IMPORT_PREFIX } from '../../src/layouts'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url)).replaceAll('\\', '/')

// Generate static imports so Vite bundles each design and fails on missing files.
function registry(kind: string, names: string[], initial: string, specifier: (name: string) => string, type: string) {
  if (!names.includes(initial)) throw new Error(`Missing default ${kind}: ${initial}`)
  const ordered = [initial, ...names.filter(name => name !== initial)]
  const entries = ordered.map((name, i) => `[${JSON.stringify(name)}, ${kind}${i}]`)
  return [
    ...ordered.map((name, i) => `import ${kind}${i} from ${JSON.stringify(specifier(name))}`),
    `export const ${kind}s = new Map<string, ${type}>([${entries.join(', ')}])`,
  ].join('\n')
}

// Use the CLI's discovery functions and defaults. Each theme needs a separate
// Tailwind entry so the preview can replace the whole stylesheet at once.
export async function writeDesigns(buildDir: string) {
  const themes = await themeNames(path('../../dist/themes'))
  const layouts = await layoutNames(path('../../dist/runtime/layouts'))
  // Catch stale or incomplete package builds in local development and CI.
  deepStrictEqual(themes, await themeNames(path('../../src/themes')), 'Themes out of sync: run pnpm build')
  deepStrictEqual(layouts, await layoutNames(path('../../src/runtime/layouts')), 'Layouts out of sync: run pnpm build')
  // Use real files: Nuxt's dev server also links virtual CSS templates as
  // global stylesheets, even when imported as strings with ?inline.
  const dir = join(buildDir, 'preview')
  await mkdir(dir, { recursive: true })
  for (const name of themes) {
    await writeFile(join(dir, `${name}.css`), [
      '@import "tailwindcss";',
      `@import "${THEME_IMPORT_PREFIX}${name}.css";`,
      `@source "${path('../scaffolded/app/pages')}";`,
    ].join('\n'))
  }
  await writeFile(join(dir, 'designs.ts'), [
    registry('theme', themes, DEFAULT_THEME, name => `./${name}.css?inline`, 'string'),
    registry('layout', layouts, DEFAULT_LAYOUT, name => `@anja.codes/vitakit/runtime/layouts/${name}.vue`, "import('vue').Component"),
    `export const defaultTheme = '${DEFAULT_THEME}'`,
    `export const defaultLayout = '${DEFAULT_LAYOUT}'`,
  ].join('\n'))
}
