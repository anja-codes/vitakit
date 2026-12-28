import { cp, readFile, readdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { diff } from '../src/cli/plan'
import { CREDIT_CSS } from '../src/cli/migrations'
import { cli } from './support/cli'
import { emptyDirectory, exampleProject as project, readProjectFile as read, type FileChange } from './support/example'

describe('the diff of a planned edit', () => {
  it('shows each change with its context, not everything between two of them', () => {
    const before = ['a', 'groups: [', '  x,', '  y,', '  z,', '],', 'defaultGroup: x', 'b'].join('\n')
    const after = before.replace('groups', 'statuses').replace('defaultGroup', 'defaultStatus')
    expect(diff(before, after, 1)).toEqual(['    a', '  - groups: [', '  + statuses: [', '      x,', '    …', '    ],', '  - defaultGroup: x', '  + defaultStatus: x', '    b'])
  })
})

describe('finding the project', () => {
  it('walks up from a nested directory, and accepts --root', async () => {
    const root = await project()
    const nested = await cli(['status'], { cwd: join(root, 'content/pages') })
    expect(nested.code, nested.err).toBe(0)
    const explicit = await cli(['status', '--root', root], { cwd: tmpdir() })
    expect(explicit.out).toBe(nested.out)
  })

  it('prefers the nearest package depending on vitakit over a workspace root', async () => {
    const workspace = await emptyDirectory()
    await writeFile(join(workspace, 'package.json'), JSON.stringify({ devDependencies: { '@anja.codes/vitakit': '*' } }))
    const site = join(workspace, 'site')
    await cp(await project(), site, { recursive: true })
    const result = await cli(['status', '--json'], { cwd: join(site, 'content') })
    expect(JSON.parse(result.out).root).toBe(site)
  })

  it('explains what to do outside a project, while help still works', async () => {
    const outside = await emptyDirectory()
    const result = await cli(['status'], { cwd: outside })
    expect(result.code).toBe(1)
    expect(result.err).toMatch(/not inside a vitakit project.*--root/s)
    expect((await cli(['status', '--help'], { cwd: outside })).code).toBe(0)
    expect((await cli(['--version'], { cwd: outside })).out).toMatch(/^\d+\.\d+\.\d+\n$/)
  })
})

describe('usage errors', () => {
  it.each([
    [['frobnicate'], /unknown command "frobnicate"/],
    [['status', '--bogus'], /unknown option '--bogus'/],
    [['status', 'extra'], /unexpected argument "extra"/],
    [['explain'], /missing <name>/],
    [['list'], /"list" is now `pnpm vitakit eject --list`/],
    [['verify', '--out'], /--out/],
  ])('%s exits with 2', async (args, message) => {
    const result = await cli(args, { cwd: await project() })
    expect(result.code).toBe(2)
    expect(result.err).toMatch(message)
    expect(result.err).toMatch(/--help/)
  })

  it('leaves the fox out where the terminal is too narrow', async () => {
    const narrow = await cli([], { cwd: tmpdir(), columns: 60 })
    expect(narrow.out).toMatch(/^vitakit — /)
    expect((await cli([], { cwd: tmpdir(), columns: 61 })).out).toContain('one leap')
  })

  it('shows the installed version, read from the package', async () => {
    const { version } = JSON.parse(await readFile(join(process.cwd(), 'package.json'), 'utf8')) as { version: string }
    expect((await cli([], { cwd: tmpdir() })).out).toContain(`vitakit ${version}\n`)
    expect((await cli(['--version'], { cwd: tmpdir() })).out).toBe(`${version}\n`)
  })

  it('greets with the fox and lists the commands without arguments', async () => {
    const result = await cli([], { cwd: tmpdir() })
    expect(result.code).toBe(0)
    expect(result.out).toMatch(/^ {38}__\.\.--''\/\\ \/\\\n/)
    expect(result.out).toMatch(/ {20}\|  _\.-' {10}vitakit \d+\.\d+\.\d+\n/)
    expect(result.out).toContain('one leap, two landings:')
    for (const command of ['status', 'explain', 'validate', 'pdf', 'verify', 'eject']) expect(result.out).toContain(`  ${command}`)

    for (const args of [['help'], ['--help'], ['-h']]) {
      expect((await cli(args, { cwd: tmpdir() })).out).toBe(result.out)
    }
    const command = await cli(['help', 'status'], { cwd: tmpdir() })
    expect(command.out).toMatch(/^vitakit status — /)
    expect((await cli(['status', '--help'], { cwd: tmpdir() })).out).toBe(command.out)
  })
})

describe('status', () => {
  it('shows sections with where they appear, pages and documents', async () => {
    const result = await cli(['status'], { cwd: await project() })
    expect(result.code).toBe(0)
    expect(result.out).toMatch(/talks\s+3 entries\s+\/cv\/ \/\s+cv/)
    expect(result.out).toMatch(/employment\s+3 entries: 2 public, 1 cv\s+\/cv\/\s+cv/)
    expect(result.out).toContain('/  /cv/  /publications/  /research/   (all in the menu)')
    expect(result.out).toContain('cv-tex/cv.tex → not built yet')
    expect(result.out).toContain('No problems.')
  })

  it('reports a section shown nowhere as a fact, and problems separately, without entry contents', async () => {
    const root = await project({
      'content/referees.yml': '- { date: 2024, title: Prof. Secret Referee, visibility: private }\n',
      'schemas/referees.ts': `import { section, dateRange, text } from '${join(process.cwd(), 'src/index.ts')}'\nexport default section({ date: dateRange, title: text })\n`,
      'content/talks.yml': (source: string) => source.replace('  title: ', '  titel: '),
      'content/grants.yml': '- { date: 2024, title: A grant }\n',
    })
    const result = await cli(['status'], { cwd: root })
    expect(result.code).toBe(0)
    expect(result.out).toMatch(/ referees\s+1 entry: 1 private\s+–\s+–/)
    expect(result.out).toMatch(/✖ talks\s+3 entries, has problems\s+\/cv\/ \/\s+cv/)
    expect(result.out).toMatch(/\? grants\s+no schema yet/)
    expect(result.out).toMatch(/content\/talks\.yml: entry 1, title: .*\(\+1 more\)/)
    expect(result.out).toContain('2 problems')
    expect(result.out).not.toContain('Secret Referee')

    const json = JSON.parse((await cli(['status', '--json'], { cwd: root })).out)
    expect(json.sections.find((section: { id: string }) => section.id === 'referees')).toMatchObject({
      schema: { origin: 'local', file: 'schemas/referees.ts' },
      counts: { public: 0, cv: 0, private: 1 },
      website: [],
      pdf: [],
    })
    expect(JSON.stringify(json)).not.toContain('Secret Referee')
  })

  it('marks sections chosen in code as unknown rather than absent', async () => {
    const root = await project({
      'app/pages/list.vue': '<template><div><VitaSection v-for="id in ids" :key="id" :id="id" /></div></template>\n',
    })
    const result = await cli(['status'], { cwd: root })
    expect(result.out).toContain('app/pages/list.vue:1  <VitaSection :id="id">')
  })
})

describe('validate', () => {
  it('passes the scaffold', async () => {
    const result = await cli(['validate'], { cwd: await project() })
    expect(result.out, result.err).toContain('✓ 5 sections, 3 publications, 4 pages, 1 PDF document: no problems')
    expect(result.code).toBe(0)
  })

  it('collects problems from content, pages, documents and templates', async () => {
    const root = await project({
      'content/talks.yml': (source: string) => source.replace('  title: ', '  titel: '),
      'cv-tex/cv.tex': (source: string) => source.replace('\\vitasection[Teaching]{teaching}', '\\vitasection[Teaching]{teaching}\n\\vitasection{outreach}'),
      'cv-tex/cv.yml': (source: string) => `${source}  teaching:\n    where: { kind: lecture }\n`,
      'app/pages/cv.vue': (source: string) => source.replace(
        '<VitaSection id="teaching" title="Teaching" />',
        '<VitaSection id="teaching" title="Teaching" :where="{ kind: \'x\' }" />\n    <VitaSection id="teachng" />',
      ),
      'cv-tex/templates/talk.eta': 'unused',
      'cv-tex/templates/education.eta': '<% for (const i of it.entries) { %><%~ it.text(i.institution) %><% } %>',
    })
    const result = await cli(['validate'], { cwd: root })
    expect(result.code).toBe(1)
    const out = result.out
    expect(out).toMatch(/content\/talks\.yml\n\s+entry 1, title: /)
    expect(out).toMatch(/cv-tex\/cv\.tex:\d+\n\s+no section called "outreach"/)
    expect(out).toMatch(/cv-tex\/cv\.yml\n\s+sections\.teaching\.where\.kind: unknown field/)
    expect(out).toMatch(/app\/pages\/cv\.vue:30\n\s+where\.kind: teaching has no field "kind"/)
    expect(out).toMatch(/app\/pages\/cv\.vue:31\n\s+no section called "teachng"/)
    expect(out).toMatch(/cv-tex\/templates\/talk\.eta\n\s+no section is called "talk".*did you mean talks\.eta/)
    expect(out).toMatch(/cv-tex\/templates\/education\.eta\n\s+template education\.eta: text expects text or a number.*\(in cv-tex\/cv\.tex\)/)
    expect(out).not.toContain(root)

    const talks = await cli(['validate', 'talks'], { cwd: root })
    expect(talks.code).toBe(1)
    expect(talks.out).toContain('content/talks.yml')
    expect(talks.out).not.toContain('outreach')

    const json = JSON.parse((await cli(['validate', '--json'], { cwd: root })).out)
    expect(json.ok).toBe(false)
    expect(json.problems.length).toBeGreaterThanOrEqual(7)

    expect((await cli(['validate', 'nope'], { cwd: root })).err).toMatch(/no section called nope/)
  })
})

describe('explain', () => {
  it('a section: fields, pages, and why entries are missing from a PDF', async () => {
    const result = await cli(['explain', 'talks'], { cwd: await project() })
    expect(result.code).toBe(0)
    expect(result.out).toMatch(/schema\s+built-in/)
    expect(result.out).toMatch(/kind\s+one of invited, contributed, seminar, poster, outreach, optional/)
    expect(result.out).toMatch(/website\s+\/cv\/\s+app\/pages\/cv\.vue:\d+\s+<VitaSection title="Talks">/)
    expect(result.out).toMatch(/pdf\s+cv\s+cv-tex\/cv\.tex:\d+\s+\\vitasection\[Selected talks\]\{talks\}/)
    expect(result.out).toContain('template: vitakit\'s talks.eta')
    expect(result.out).toContain('1 of 3 entries (where kind: invited −2)')
  })

  it('a section without schema gets a starter', async () => {
    const result = await cli(['explain', 'grants'], { cwd: await project({ 'content/grants.yml': '- { date: 2024, title: A }\n' }) })
    expect(result.out).toMatch(/schema\s+none yet/)
    expect(result.out).toContain('export default section({')
    expect(result.out).not.toContain('Problems')
  })

  it('a document and a route', async () => {
    const root = await project()
    const document = await cli(['explain', 'cv'], { cwd: root })
    expect(document.out).toMatch(/includes\s+line \d+\s+employment\s+Employment\s+3 of 3 entries/)
    expect(document.out).toMatch(/talks\s+Selected talks\s+1 of 3 entries/)
    const route = await cli(['explain', '/research'], { cwd: root })
    expect(route.out).toMatch(/page\s+app\/pages\/\[\.\.\.slug\]\.vue \(shows Markdown pages\)/)
    expect(route.out).toMatch(/menu\s+in the menu/)
  })

  it('a copied document that still names the original', async () => {
    const root = await project()
    await cp(join(root, 'cv-tex/cv.tex'), join(root, 'cv-tex/application-eth.tex'))
    const result = await cli(['explain', 'application-eth'], { cwd: root })
    expect(result.out).toMatch(/settings\s+none \(no cv-tex\/application-eth\.yml\) · visibility: cv/)
    expect(result.out).toMatch(/cv-tex\/application-eth\.tex:\d+\n\s+\\vitadocument\{cv\} does not match the file name; expected \\vitadocument\{application-eth\}/)
    expect((await cli(['validate'], { cwd: root })).code).toBe(1)
  })

  it('asks which one when a section and a document share a name', async () => {
    const root = await project({ 'content/cv.yml': '[]\n', 'schemas/cv.ts': `import { section, text } from '${join(process.cwd(), 'src/index.ts')}'\nexport default section({ title: text })\n` })
    const result = await cli(['explain', 'cv'], { cwd: root })
    expect(result.code).toBe(2)
    expect(result.err).toContain('"cv" is a section and a PDF document; say which:\n  pnpm vitakit explain section cv\n  pnpm vitakit explain document cv')
    expect((await cli(['explain', 'document', 'cv'], { cwd: root })).out).toContain('includes')
    expect((await cli(['explain', 'section', 'cv'], { cwd: root })).out).toContain('content/cv.yml')
  })

  it('names what exists when nothing matches', async () => {
    const result = await cli(['explain', 'nope'], { cwd: await project() })
    expect(result.code).toBe(1)
    expect(result.err).toMatch(/nothing called "nope"; sections: education, .*; documents: cv/)
  })
})

describe('pdf and verify', () => {
  it('pdf --tex-only writes the generated files and says so', async () => {
    const root = await project()
    const result = await cli(['pdf', '--tex-only'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(result.out).toMatch(/^cv: wrote cv-tex\/generated\/cv\/ \(\d+ files\)\n$/)
    expect(await readdir(join(root, 'cv-tex/generated/cv'))).toContain('talks.tex')
    expect((await cli(['pdf', 'nope', '--tex-only'], { cwd: root })).err).toMatch(/no document matched nope/)
  })

  it('verify explains a missing build', async () => {
    const result = await cli(['verify'], { cwd: await project() })
    expect(result.code).toBe(1)
    expect(result.err).toMatch(/no generated site at .*build it first with `pnpm generate`/)
  })
})

describe('eject', () => {
  let root: string
  beforeAll(async () => { root = await project() })

  it('lists what can be taken over and what it affects', async () => {
    const result = await cli(['eject', '--list'], { cwd: root })
    expect(result.out).toMatch(/VitaSection\s+→ app\/components\/VitaSection\.vue\s+every section on every page/)
    expect(result.out).toMatch(/vitakit-cv\.cls\s+→ cv-tex\/vitakit-cv\.cls/)
  })

  it('writes nothing without confirmation, or on a dry run', async () => {
    const script = await cli(['eject', 'VitaSection'], { cwd: root })
    expect(script.code).toBe(1)
    expect(script.err).toMatch(/nothing written: confirm with --yes/)
    expect((await cli(['eject', 'VitaSection', '--dry-run'], { cwd: root })).out).toContain('+ app/components/VitaSection.vue')
    const declined = await cli(['eject', 'VitaSection'], { cwd: root, answers: ['n'] })
    expect(declined.out).toContain('Cancelled; nothing was written.')
    expect(existsSync(join(root, 'app/components/VitaSection.vue'))).toBe(false)
  })

  it('copies, refuses to overwrite, and replaces with a backup only with --force', async () => {
    expect((await cli(['eject', 'VitaSection'], { cwd: root, answers: [''] })).code).toBe(0)
    const path = join(root, 'app/components/VitaSection.vue')
    await writeFile(path, 'mine')
    const again = await cli(['eject', 'VitaSection', '--yes'], { cwd: root })
    expect(again.code).toBe(1)
    expect(again.err).toMatch(/already yours.*--force/)
    expect((await cli(['eject', 'vitasection', '--yes', '--force'], { cwd: root })).code).toBe(0)
    expect(await readFile(`${path}.backup`, 'utf8')).toBe('mine')
    expect(await readFile(path, 'utf8')).toContain('vita-section')
  })

  it('points section-specific requests to customize', async () => {
    const result = await cli(['eject', 'talks.eta'], { cwd: root })
    expect(result.err).toMatch(/cannot be ejected.*customize talks/s)
  })
})

describe('theme and layout', () => {
  const THEME = join(process.cwd(), 'src/themes/basic.css')
  const PACKAGED_LAYOUT = join(process.cwd(), 'src/runtime/layouts/classic.vue')
  const THEME_IMPORT = '@import "@anja.codes/vitakit/themes/basic.css";'
  const OWN_LAYOUT = '<template>\n  <main><slot /></main>\n</template>\n'
  /** A project from before themes were packaged: styles in main.css, a layout of its own. */
  const legacy = async () => project({
    'app/assets/css/main.css': `@import "tailwindcss";\n\n.vita-entry {\n  @apply py-2;\n}\n`,
    'app/layouts/default.vue': OWN_LAYOUT,
  })

  it('are vitakit\'s in a new project, and named by status', async () => {
    const root = await project()
    expect(await read(root, 'app/assets/css/main.css')).toContain(THEME_IMPORT)
    expect(existsSync(join(root, 'app/layouts/default.vue'))).toBe(false)
    const result = await cli(['status'], { cwd: root })
    expect(result.out).toMatch(/Theme\s+basic \(vitakit's\)\n/)
    expect(result.out).toMatch(/Layout\s+classic \(vitakit's\)\n/)
    const json = JSON.parse((await cli(['status', '--json'], { cwd: root })).out)
    expect(json.website).toEqual({ theme: { kind: 'packaged', name: 'basic' }, layout: { kind: 'packaged', name: 'classic', configured: true } })
  })

  it('are the project\'s own in a project from before themes, as if ejected', async () => {
    const result = await cli(['status'], { cwd: await legacy() })
    expect(result.out).toMatch(/Theme\s+your own, in app\/assets\/css\/main\.css\n/)
    expect(result.out).toMatch(/Layout\s+your own, app\/layouts\/default\.vue\n/)
    expect(result.out).toContain('No problems.')
  })

  it('name the default layout when nuxt.config.ts does not, and say when it cannot be read', async () => {
    const unset = await project({ 'nuxt.config.ts': source => source.replace(/\n {2}vitakit: \{[\s\S]*?\n {2}\},\n/, '\n') })
    expect((await read(unset, 'nuxt.config.ts'))).not.toContain('vitakit:')
    expect((await cli(['status'], { cwd: unset })).out).toMatch(/Layout\s+classic \(vitakit's, the default\)\n/)

    const dynamic = await project({ 'nuxt.config.ts': source => source.replace("layout: 'classic'", 'layout: process.env.LAYOUT') })
    expect((await cli(['status'], { cwd: dynamic })).out).toMatch(/Layout\s+cannot tell: nuxt\.config\.ts: vitakit\.layout is not written as a string\n/)
  })

  it('that do not exist are problems, before a build fails on them', async () => {
    const root = await project({
      'app/assets/css/main.css': source => source.replace('themes/basic.css', 'themes/bsaic.css'),
      'nuxt.config.ts': source => source.replace("layout: 'classic'", "layout: 'clasic'"),
    })
    const result = await cli(['validate'], { cwd: root })
    expect(result.code).toBe(1)
    expect(result.out).toMatch(/app\/assets\/css\/main\.css\n\s+there is no theme "bsaic"; the themes are "basic", "tundra"/)
    expect(result.out).toMatch(/nuxt\.config\.ts\n\s+vitakit\.layout: there is no layout "clasic"; the layouts are "centered", "classic"/)
  })

  it('eject theme copies the theme next to main.css and imports the copy instead', async () => {
    const root = await project()
    const before = await read(root, 'app/assets/css/main.css')
    expect((await cli(['eject', '--list'], { cwd: root })).out).toMatch(/theme\s+→ app\/assets\/css\/theme\.css\s+the whole design/)

    const result = await cli(['eject', 'theme', '--yes'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(result.out).toContain('+ app/assets/css/theme.css')
    expect(result.out).toContain('~ app/assets/css/main.css')
    expect(await read(root, 'app/assets/css/theme.css')).toBe(await readFile(THEME, 'utf8'))
    expect(await read(root, 'app/assets/css/main.css')).toBe(before.replace(THEME_IMPORT, '@import "./theme.css";'))
    expect((await cli(['status'], { cwd: root })).out).toMatch(/Theme\s+your own copy, app\/assets\/css\/theme\.css\n/)

    const again = await cli(['eject', 'theme', '--yes'], { cwd: root })
    expect(again.code).toBe(1)
    expect(again.err).toMatch(/app\/assets\/css\/theme\.css is already yours.*--force/)
    await writeFile(join(root, 'app/assets/css/theme.css'), 'mine')
    expect((await cli(['eject', 'theme', '--yes', '--force'], { cwd: root })).code).toBe(0)
    expect(await read(root, 'app/assets/css/theme.css.backup')).toBe('mine')
    expect(await read(root, 'app/assets/css/theme.css')).toBe(await readFile(THEME, 'utf8'))
  })

  it('eject theme leaves a stylesheet of the project\'s own alone, and says how to use vitakit\'s', async () => {
    const result = await cli(['eject', 'theme', '--yes', '--force'], { cwd: await legacy() })
    expect(result.code).toBe(1)
    expect(result.err).toContain('app/assets/css/main.css imports no vitakit theme: its styles are already your own. '
      + 'To use vitakit\'s instead, replace them with @import "@anja.codes/vitakit/themes/basic.css"; after @import "tailwindcss";')
  })

  it('eject layout writes the configured layout as app/layouts/default.vue', async () => {
    const root = await project()
    expect((await cli(['eject', '--list'], { cwd: root })).out).toMatch(/layout\s+→ app\/layouts\/default\.vue\s+header, menu and footer/)
    const result = await cli(['eject', 'layout', '--yes'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(result.out).toContain('vitakit.layout in nuxt.config.ts no longer matters')
    expect(await read(root, 'app/layouts/default.vue')).toBe(await readFile(PACKAGED_LAYOUT, 'utf8'))
    expect((await cli(['status'], { cwd: root })).out).toMatch(/Layout\s+your own, app\/layouts\/default\.vue\n/)

    const again = await cli(['eject', 'layout', '--yes'], { cwd: root })
    expect(again.err).toMatch(/app\/layouts\/default\.vue is already yours.*--force/)
  })

  it('eject layout replaces a layout of the project\'s own only with --force, keeping it as a backup', async () => {
    const root = await legacy()
    expect((await cli(['eject', 'layout', '--yes', '--force'], { cwd: root })).code).toBe(0)
    expect(await read(root, 'app/layouts/default.vue.backup')).toBe(OWN_LAYOUT)
    expect(await read(root, 'app/layouts/default.vue')).toBe(await readFile(PACKAGED_LAYOUT, 'utf8'))
  })

  it('eject layout does not guess when nuxt.config.ts cannot be read', async () => {
    const root = await project({ 'nuxt.config.ts': source => source.replace("layout: 'classic'", 'layout: process.env.LAYOUT') })
    const result = await cli(['eject', 'layout', '--yes'], { cwd: root })
    expect(result.code).toBe(1)
    expect(result.err).toContain('cannot tell which layout the site uses: nuxt.config.ts: vitakit.layout is not written as a string')
  })
})

describe('theme', () => {
  const THEME_IMPORT = (name: string) => `@import "@anja.codes/vitakit/themes/${name}.css";`

  it('lists the themes and layouts there are, each with what it looks like, and marks the ones in use', async () => {
    const root = await project()
    const result = await cli(['theme'], { cwd: root })
    expect(result.code).toBe(0)
    expect(result.out).toMatch(/●\s+basic\s+quiet and readable, Inter in dark grey on white, with blue links\./)
    expect(result.out).toMatch(/\n\s+tundra\s+icy blues on a dark header/)
    expect(result.out).toMatch(/●\s+classic\s+the name and the menu in a header/)
    const json = JSON.parse((await cli(['theme', '--json'], { cwd: root })).out)
    expect(json.themes.map((choice: { name: string }) => choice.name)).toEqual(['basic', 'tundra'])
    expect(json.themes.every((choice: { description: string }) => choice.description.length > 20)).toBe(true)
    expect(json.theme).toEqual({ kind: 'packaged', name: 'basic' })
    expect(json.layout).toEqual({ kind: 'packaged', name: 'classic', configured: true })
  })

  it('use changes the import in main.css and the PDF\'s palette, and says when there is nothing to change', async () => {
    const root = await project()
    const before = await read(root, 'app/assets/css/main.css')
    const preamble = await read(root, 'cv-tex/preamble.tex')
    const result = await cli(['theme', 'use', 'tundra', '--yes'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(await read(root, 'app/assets/css/main.css')).toBe(before.replace(THEME_IMPORT('basic'), THEME_IMPORT('tundra')))
    expect(await read(root, 'cv-tex/preamble.tex')).toBe(preamble.replace('\\vitapalette{basic}', '\\vitapalette{tundra}'))
    expect(result.out).toContain('gives the PDF the colours of "tundra"')
    expect((await cli(['theme'], { cwd: root })).out).toMatch(/●\s+tundra/)
    const again = await cli(['theme', 'use', 'tundra', '--layout', 'classic'], { cwd: root })
    expect(again.out).toContain('The site uses the theme "tundra" already.')
    expect(again.out).toContain('nuxt.config.ts sets the layout "classic" already.')
    expect(again.out).toContain('Nothing to write.')
  })

  it.each([
    [['theme', 'use', 'glacier'], 1, 'there is no theme "glacier"; the themes are "basic", "tundra"'],
    [['theme', 'use', '--layout', 'sidebar'], 1, 'there is no layout "sidebar"; the layouts are "centered", "classic"'],
    [['theme', 'use'], 2, 'which theme, or which layout?'],
    [['theme', 'tundra'], 2, 'unknown action "tundra"; did you mean `theme use tundra`?'],
    [['theme', '--layout', 'classic'], 2, '--layout goes with `use`'],
  ])('%j exits with %i', async (args, code, message) => {
    const result = await cli(args, { cwd: await project() })
    expect(result.code).toBe(code)
    expect(result.err).toContain(message)
  })

  it.each([
    ['a palette of its own', (source: string) => source.replace('\\vitapalette{basic}', '\\vitapalette{monochrome}')],
    ['no palette, from before palettes', (source: string) => source.replace('\\vitapalette{basic}', '% \\vitapalette{basic}')],
    ['two palettes', (source: string) => `${source}\\vitapalette{basic}\n`],
  ])('use leaves a PDF with %s its colours, and says how to get the theme\'s', async (_case, change) => {
    const root = await project({ 'cv-tex/preamble.tex': change })
    const preamble = await read(root, 'cv-tex/preamble.tex')
    const result = await cli(['theme', 'use', 'tundra', '--yes'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(await read(root, 'cv-tex/preamble.tex')).toBe(preamble)
    expect(result.out).toContain('The PDF keeps its own colours. For those of "tundra", put \\vitapalette{tundra} in cv-tex/preamble.tex, after any \\vitadesign.')
  })

  it('use says nothing of the PDF that has the theme\'s colours already, or a project without one', async () => {
    const chosen = await project({ 'cv-tex/preamble.tex': source => source.replace('\\vitapalette{basic}', '\\vitapalette{tundra}') })
    expect((await cli(['theme', 'use', 'tundra', '--yes'], { cwd: chosen })).out).not.toContain('PDF')
    const websiteOnly = await project({ 'cv-tex/preamble.tex': null })
    const result = await cli(['theme', 'use', 'tundra', '--yes'], { cwd: websiteOnly })
    expect(result.code, result.err).toBe(0)
    expect(result.out).not.toContain('PDF')
  })

  it('use replaces an ejected theme only with --force, and keeps the copy', async () => {
    const root = await project()
    await cli(['eject', 'theme', '--yes'], { cwd: root })
    const refused = await cli(['theme', 'use', 'tundra', '--yes'], { cwd: root })
    expect(refused.code).toBe(1)
    expect(refused.err).toContain('app/assets/css/main.css imports your own theme, app/assets/css/theme.css, from `eject theme`. --force imports vitakit\'s "tundra" instead')
    const forced = await cli(['theme', 'use', 'tundra', '--yes', '--force'], { cwd: root })
    expect(forced.code, forced.err).toBe(0)
    expect(forced.out).toContain('app/assets/css/theme.css is no longer imported')
    expect(await read(root, 'app/assets/css/main.css')).toContain(THEME_IMPORT('tundra'))
    expect(existsSync(join(root, 'app/assets/css/theme.css'))).toBe(true)
  })

  it('use leaves a stylesheet of the project\'s own alone, and says how', async () => {
    const root = await project({ 'app/assets/css/main.css': '@import "tailwindcss";\n\n.vita-entry {\n  @apply py-2;\n}\n' })
    const result = await cli(['theme', 'use', 'tundra', '--yes', '--force'], { cwd: root })
    expect(result.code).toBe(1)
    expect(result.err).toContain(`To use "tundra", replace them with ${THEME_IMPORT('tundra')} after @import "tailwindcss";`)
  })

  it('use --layout sets vitakit.layout where nuxt.config.ts has none, and says when a layout of the project\'s own wins', async () => {
    const root = await project({
      'nuxt.config.ts': source => source.replace(/\n {2}vitakit: \{[\s\S]*?\n {2}\},\n/, '\n'),
      'app/layouts/default.vue': '<template>\n  <slot />\n</template>\n',
    })
    const result = await cli(['theme', 'use', '--layout', 'classic', '--yes'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(await read(root, 'nuxt.config.ts')).toContain("  modules: ['@nuxt/fonts', '@anja.codes/vitakit/nuxt'],\n\n  vitakit: {\n    layout: 'classic',\n  },\n")
    expect(result.out).toContain('app/layouts/default.vue is your own layout, and wins over vitakit\'s: move it away to see "classic".')
  })

  it('use --layout prints what to set where nuxt.config.ts cannot be changed safely', async () => {
    const root = await project({ 'nuxt.config.ts': source => source.replace("layout: 'classic'", 'layout: process.env.LAYOUT') })
    const before = await read(root, 'nuxt.config.ts')
    const result = await cli(['theme', 'use', '--layout', 'classic', '--yes'], { cwd: root })
    expect(result.out).toContain("? nuxt.config.ts   cannot be changed safely (vitakit.layout is not written as a string); in defineNuxtConfig({ ... }), set:\n    vitakit: { layout: 'classic' },")
    expect(await read(root, 'nuxt.config.ts')).toBe(before)
  })
})

describe('migrate: vitakit\'s credit', () => {
  const NEW_COMMENT = '# Inline Markdown of your own, shown quietly at the bottom of every page,\n# beside vitakit\'s credit. For example:\n# footer: Last updated in December 2026.'
  const OLD_COMMENT = '# Inline Markdown, shown quietly at the bottom of every page.'
  /** profile.yml as `create` wrote it before the credit was a component, with `footer`. */
  const withFooter = (footer: string, comment = OLD_COMMENT) => (source: string) => source.replace(NEW_COMMENT, `${comment}\nfooter: ${footer}`)

  it('updates the old footer and preserves the Plain CV in the same migration', async () => {
    const root = await project({
      'content/profile.yml': withFooter('Built with [vitakit](https://vitakit.anja.codes/).'),
      'cv-tex/preamble.tex': '% My preamble\n',
    })
    const result = await cli(['migrate', '--yes'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(await read(root, 'content/profile.yml')).toContain(NEW_COMMENT)
    expect(await read(root, 'cv-tex/preamble.tex')).toContain('\\vitadesign{plain}')
    expect((await cli(['migrate', '--yes'], { cwd: root })).out).toContain('Nothing to write.')
  })

  it.each([
    ['since 0.5', 'Built with [vitakit](https://vitakit.anja.codes/).'],
    ['before', 'Built with [vitakit](https://github.com/anja-codes/vitakit).'],
  ])('replaces the credit create wrote %s with the layouts\' own, and changes nothing the second time', async (_when, footer) => {
    const root = await project({ 'content/profile.yml': withFooter(footer) })
    const config = await read(root, 'nuxt.config.ts')
    expect(await read(root, 'content/profile.yml')).toContain(`footer: ${footer}`)
    const result = await cli(['migrate', '--yes'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(result.out).toContain('The layouts show vitakit\'s credit themselves now')
    const profile = await read(root, 'content/profile.yml')
    expect(profile).toContain(NEW_COMMENT)
    expect(profile).not.toContain(OLD_COMMENT)
    expect(profile).not.toMatch(/^footer:/m)
    expect(await read(root, 'nuxt.config.ts')).toBe(config)
    expect((await cli(['migrate', '--yes'], { cwd: root })).out).toContain('Nothing to write.')
  })

  /** The layout and stylesheet create wrote before vitakit shipped them (0.2 to 0.5), in short. */
  const OLD_LAYOUT = '<template>\n  <main><slot /></main>\n  <footer>\n    <p>&copy; {{ profile.name }}</p>\n          <VitaMarkdown class="ml-auto text-xs text-neutral-400" :html="profile.footerHtml" />\n  </footer>\n</template>\n'
  const OLD_STYLES = '@import "tailwindcss";\n\n.vita-entry {\n  @apply py-2;\n}\n'

  it('puts the credit where the layout create wrote showed the footer, with its rules in a stylesheet of the project\'s own', async () => {
    const root = await project({
      'content/profile.yml': withFooter('Built with [vitakit](https://vitakit.anja.codes/).'),
      'app/layouts/default.vue': OLD_LAYOUT,
      'app/assets/css/main.css': OLD_STYLES,
    })
    const result = await cli(['migrate', '--yes'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(await read(root, 'app/layouts/default.vue')).toBe(OLD_LAYOUT.replace(
      '<VitaMarkdown class="ml-auto text-xs text-neutral-400" :html="profile.footerHtml" />',
      '<VitaCredit class="ml-auto text-xs text-neutral-400" />',
    ))
    expect(await read(root, 'app/assets/css/main.css')).toBe(`${OLD_STYLES}\n/* vitakit's credit in the footer: the fox leaping back over "vitakit"; added\n   by \`vitakit migrate\`, as vitakit's themes have it. */\n${CREDIT_CSS}\n`)
    expect(await read(root, 'content/profile.yml')).not.toMatch(/^footer:/m)
    expect(result.out).toContain('Your layout, app/layouts/default.vue, shows vitakit\'s credit now')
    expect((await cli(['migrate', '--yes'], { cwd: root })).out).toContain('Nothing to write.')
  })

  it('leaves a layout of the project\'s own alone, and the footer with it, where its footer line is not the one create wrote', async () => {
    const layout = OLD_LAYOUT.replace('text-neutral-400', 'text-neutral-500')
    const root = await project({
      'content/profile.yml': withFooter('Built with [vitakit](https://vitakit.anja.codes/).'),
      'app/layouts/default.vue': layout,
      'app/assets/css/main.css': OLD_STYLES,
    })
    const result = await cli(['migrate', '--yes'], { cwd: root })
    expect(result.out).toContain('Nothing to write.')
    expect(result.out).toContain('By hand: your footer in content/profile.yml is vitakit\'s credit, and app/layouts/default.vue is a layout of your own')
    expect(await read(root, 'app/layouts/default.vue')).toBe(layout)
    expect(await read(root, 'app/assets/css/main.css')).toBe(OLD_STYLES)
    expect(await read(root, 'content/profile.yml')).toContain('footer: Built with [vitakit](https://vitakit.anja.codes/).')
  })

  it('keeps a footer of the project\'s own, without the credit beside it, and changes nothing the second time', async () => {
    const root = await project({ 'content/profile.yml': withFooter('Last updated in *December*.') })
    const profile = await read(root, 'content/profile.yml')
    const result = await cli(['migrate', '--yes'], { cwd: root })
    expect(result.code, result.err).toBe(0)
    expect(await read(root, 'nuxt.config.ts')).toContain("    layout: 'classic',\n    credit: false,\n  },\n")
    expect(await read(root, 'content/profile.yml')).toBe(profile)
    expect(result.out).toContain('keeps the credit off (vitakit: { credit: false }); delete that line to show it.')
    expect((await cli(['migrate', '--yes'], { cwd: root })).out).toContain('Nothing to write.')
  })

  it.each([
    ['no footer', {}],
    ['credit set already', { 'content/profile.yml': withFooter('Built with [vitakit](https://vitakit.anja.codes/).'), 'nuxt.config.ts': (source: string) => source.replace("layout: 'classic',", "layout: 'classic',\n    credit: true,") }],
  ])('leaves a project with %s as it is', async (_case, changes) => {
    const root = await project(changes as Record<string, FileChange>)
    expect((await cli(['migrate', '--yes'], { cwd: root })).out).toContain('Nothing to write.')
  })

  it('says what to set where nuxt.config.ts cannot be changed safely', async () => {
    const root = await project({
      'content/profile.yml': withFooter('My own footer.'),
      'nuxt.config.ts': source => source.replace(/\n {2}vitakit: \{[\s\S]*?\n {2}\},\n/, '\n  ...base,\n'),
    })
    const result = await cli(['migrate', '--yes'], { cwd: root })
    expect(result.out).toContain("? nuxt.config.ts   cannot be changed safely (vitakit may be set by a spread or a computed key); to show only your footer, without vitakit's credit beside it, set:\n    vitakit: { credit: false },")
  })
})
