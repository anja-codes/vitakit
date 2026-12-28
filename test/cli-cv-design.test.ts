import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hasCommand, ROOT } from './support/project'
import { cli } from './support/cli'
import { exampleProject as project, readProjectFile as read } from './support/example'

const path = 'cv-tex/preamble.tex'
const old = `% Your styling lives here. The generated files only use the macros from
% vitakit-cv.cls, so redefining them changes the design without touching
% anything vitakit produces.

% Headings are written where a section is included, \\vitasection[Talks]{talks}.
% For one wording shared by every document that includes this preamble:
%   \\vitasectiontitle{talks}{Selected talks}
`
const migrate = (cwd: string) => cli(['migrate', '--yes'], { cwd })

describe('migrate the shared CV design', () => {
  it('previews the change, then names Plain once for all documents', async () => {
    const cwd = await project({
      [path]: old,
      'cv-tex/short.tex': '\\documentclass[nobib]{vitakit-cv}\n\\input{preamble}\n\\begin{document}\n\\end{document}\n',
    })
    const preview = await cli(['migrate', '--dry-run'], { cwd })
    expect(preview.code, preview.err).toBe(0)
    expect(preview.out).toContain('+ \\vitadesign{plain}')
    expect(preview.out).toContain('To try Folio')
    expect(await read(cwd, path)).toBe(old)
    const result = await migrate(cwd)
    expect(result.code, result.err).toBe(0)
    const updated = await read(cwd, path)
    expect(updated.match(/\\vitadesign\{plain\}/g)).toHaveLength(1)
    expect(updated).toContain('% \\vitapalette{tundra}')
    expect(updated).toContain('% Headings are written')
    expect((await migrate(cwd)).out).toContain('Nothing to write.')
    expect(await read(cwd, path)).toBe(updated)
  })

  it('puts the choice before overrides, preserving their bytes and ignoring comments', async () => {
    const custom = '% \\vitadesign{folio}\r\n\\definecolor{vitalink}{HTML}{662255}\r\n\\titleformat{\\section}{\\large}{}{0pt}{}'
    const cwd = await project({ [path]: `\uFEFF${custom}` })
    await migrate(cwd)
    const updated = await read(cwd, path)
    expect(updated.startsWith('\uFEFF%')).toBe(true)
    expect(updated).toContain('\\vitadesign{plain}\r\n')
    expect(updated.endsWith(custom)).toBe(true)
    expect(updated).not.toMatch(/(?<!\r)\n/)
  })

  it.skipIf(!hasCommand('pdflatex', ['--version']) || !hasCommand('pdftoppm'))('renders the same page before and after migration', async () => {
    const cwd = await project({
      [path]: `${old}\\definecolor{vitalink}{HTML}{662255}\n`,
      'cv-tex/cv.tex': String.raw`\documentclass[nobib]{vitakit-cv}
\input{preamble.tex}
\vitaname{Jane Doe}
\vitacontact{\href{https://example.org}{Website}}
\begin{document}
\vitaheader
\section{Teaching}
\begin{vitaentries}
\vitaentry{2025}{Algebra}{Lecture}
\end{vitaentries}
\end{document}`,
    })
    const render = () => {
      const dir = join(cwd, 'cv-tex')
      execFileSync('pdflatex', ['-halt-on-error', '-interaction=nonstopmode', 'cv.tex'], {
        cwd: dir, env: { ...process.env, TEXINPUTS: `${join(ROOT, 'src/tex')}${delimiter}` },
      })
      return execFileSync('pdftoppm', ['-singlefile', '-scale-to', '600', 'cv.pdf'], { cwd: dir })
    }
    const before = render()
    expect((await migrate(cwd)).out).toContain('+ \\vitadesign{plain}')
    expect(before.length).toBeGreaterThan(0)
    expect(render().equals(before)).toBe(true)
  })

  it('does not migrate a new scaffold away from Folio', async () => {
    const cwd = await project()
    expect(await read(cwd, path)).toMatch(/^\\vitadesign\{folio\}$/m)
    expect((await migrate(cwd)).out).toContain('Nothing to write.')
  })

  it.each(['\\vitadesign{plain}', '\\vitapalette{tundra}', '\\input{my-style.tex}'])('leaves %s alone', async (source) => {
    const cwd = await project({ [path]: source })
    expect((await migrate(cwd)).out).toContain('Nothing to write.')
    expect(await read(cwd, path)).toBe(source)
  })

  it('never updates an ejected class or adds unsupported commands to its preamble', async () => {
    const file = 'cv-tex/vitakit-cv.cls'
    const cwd = await project({ [path]: old, [file]: '% My class' })
    const result = await migrate(cwd)
    expect(result.out).toContain('vitakit eject vitakit-cv.cls --force')
    expect(await read(cwd, path)).toBe(old)
    expect(await read(cwd, file)).toBe('% My class')
  })

  it.each(['\\documentclass{article}', '\\documentclass{vitakit-cv}\\definecolor{vitalink}{HTML}{662255}', '\\documentclass{vitakit-cv}\\vitadesign{folio}'])('respects a variant with %s before the shared file', async (prefix) => {
    const cwd = await project({ [path]: old, 'cv-tex/variant.tex': `${prefix}\n\\input{preamble.tex}\n\\begin{document}\n\\end{document}` })
    expect((await migrate(cwd)).out).toContain('Nothing to write.')
    expect(await read(cwd, path)).toBe(old)
  })

  it('needs both a preamble and a document using it', async () => {
    const missing = await project({ [path]: null })
    expect((await migrate(missing)).out).toContain('Nothing to write.')
    expect(existsSync(join(missing, path))).toBe(false)
    const unused = await project({ [path]: old, 'cv-tex/cv.tex': null })
    expect((await migrate(unused)).out).toContain('Nothing to write.')
  })
})
