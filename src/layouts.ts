/**
 * The layouts and themes vitakit ships, by name.
 *
 * A layout is `runtime/layouts/<name>.vue`, chosen with `vitakit.layout` in
 * `nuxt.config.ts`; a theme is `themes/<name>.css`, chosen by the import in a
 * project's stylesheet. Shared by the Nuxt module and the CLI, so both agree
 * on what exists.
 */
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

/** The layout a project gets without `vitakit.layout`. */
export const DEFAULT_LAYOUT = 'classic'

/** The theme new projects import. */
export const DEFAULT_THEME = 'basic'

/** Where projects import a packaged theme from: `<prefix><name>.css`. */
export const THEME_IMPORT_PREFIX = '@anja.codes/vitakit/themes/'

async function names(dir: string, extension: string): Promise<string[]> {
  return (await readdir(dir))
    .filter(file => file.endsWith(extension))
    .map(file => file.slice(0, -extension.length))
    .sort()
}

/** The names of the layouts in `dir` (`runtime/layouts`). */
export const layoutNames = (dir: string): Promise<string[]> => names(dir, '.vue')

/** The names of the themes in `dir` (`themes`). */
export const themeNames = (dir: string): Promise<string[]> => names(dir, '.css')

/** The file of a layout, or a message naming the layouts there are. */
export async function layoutFile(dir: string, name: string): Promise<{ ok: true, file: string } | { ok: false, reason: string }> {
  const available = await layoutNames(dir)
  if (available.includes(name)) return { ok: true, file: join(dir, `${name}.vue`) }
  return { ok: false, reason: `there is no layout "${name}"; the layouts are ${available.map(other => `"${other}"`).join(', ')}` }
}
