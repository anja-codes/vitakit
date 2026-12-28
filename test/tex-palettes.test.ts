import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { copyFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hasCommand, project, ROOT } from './support/project'
import { themeColour } from './support/theme-colours'

const CLASS = join(ROOT, 'src/tex/vitakit-cv.cls')
const RELEASED = join(ROOT, 'test/fixtures/vitakit-cv-0.5.cls')

/** The palettes the class defines: name -> the six colours, in \vita@colours' order. */
function palettes(): Record<string, string[]> {
  const source = readFileSync(CLASS, 'utf8')
  return Object.fromEntries([...source.matchAll(/\\newcommand\{\\vita@palette@(\w+)\}\{\\vita@colours((?:\{[0-9A-F]{6}\}){6})\}/g)]
    .map(match => [match[1]!, [...match[2]!.matchAll(/[0-9A-F]{6}/g)].map(colour => colour[0])]))
}

describe('the palettes named after the website\'s themes', () => {
  const themes = readdirSync(join(ROOT, 'src/themes')).filter(file => file.endsWith('.css')).map(file => file.slice(0, -4))

  it('exist for every theme, besides plain and monochrome', () => {
    expect(Object.keys(palettes()).sort()).toEqual([...themes, 'monochrome', 'plain'].sort())
  })

  // The tokens' roles on the website: primary for the name and links, ink for
  // text and headings. The website draws borders in pale, which is too light
  // for a hairline on paper; faint is the theme's next step.
  it.each(themes)('%s has the colours of the theme', (theme) => {
    const token = (name: string) => themeColour(theme, `--color-${name}`)
    expect(palettes()[theme]).toEqual([token('primary'), token('ink'), token('primary'), token('ink'), token('muted'), token('faint')])
  })
})

// Exercise the class directly: no bibliography, latexmk or Biber required.
async function compile(preamble: string, { cls = CLASS, name = 'Jane Doe', files = {} as Record<string, string | Uint8Array> } = {}) {
  const root = await project({ ...files, 'sample.tex': String.raw`\documentclass[nobib]{vitakit-cv}
${preamble}
\vitaname{${name}}
\vitatagline{Researcher}
\vitacontact{\href{https://example.org}{Website}}
\begin{document}
\vitaheader
Some text with a \href{https://example.org}{link}.
\section{Teaching}
\begin{vitaentries}
\vitaentry{2025}{Algebra}{Lecture}
\vitanote{Summer term}
\vitaentry{2024--2025}{Analysis, with a title long enough to wrap onto a second line of the entry}{Seminar}
\end{vitaentries}
\section{Publications}
\subsection*{Published}
\begin{vitaentries}
\vitaentry{2023}{A paper}{Journal}
\end{vitaentries}
\newpage
\section{Talks}
\begin{vitaentries}
\vitaentry{2022}{A talk}{Conference}
\end{vitaentries}
\end{document}` })
  await copyFile(cls, join(root, 'vitakit-cv.cls'))
  const output = execFileSync('pdflatex', ['-halt-on-error', '-interaction=nonstopmode', 'sample.tex'], { cwd: root, encoding: 'utf8' })
  return { root, output }
}

/** A 1×1 PNG. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

/** Every page of the PDF, as PNG images. */
function pages(root: string): Buffer[] {
  execFileSync('pdftoppm', ['-r', '72', '-png', 'sample.pdf', 'page'], { cwd: root })
  return readdirSync(root).filter(file => /^page-\d+\.png$/.test(file)).sort().map(file => readFileSync(join(root, file)))
}

describe.skipIf(!hasCommand('pdflatex', ['--version']))('CV designs and colours', () => {
  it('keeps older documents plain and lets a palette or a single colour override the design', async () => {
    const { output } = await compile(String.raw`
\newcommand{\showcolour}[1]{\convertcolorspec{named}{#1}{HTML}\result\typeout{#1=\result}}
\showcolour{vitalink}
\vitadesign{folio}\showcolour{vitaheading}
\vitapalette{tundra}\showcolour{vitaprimary}
\vitapalette{monochrome}\showcolour{vitalink}
\vitapalette{plain}\showcolour{vitarule}
\definecolor{vitalink}{HTML}{662255}\showcolour{vitalink}`)
    expect(output).toContain('vitalink=1D4ED8')
    expect(output).toContain('vitaheading=171717')
    expect(output).toContain('vitaprimary=763671')
    expect(output).toContain('vitalink=000000')
    expect(output).toContain('vitarule=000000')
    expect(output).toContain('vitalink=662255')
  })

  it('can return to Folio after choosing Plain', async () => {
    const { output } = await compile(String.raw`
\vitadesign{plain}
\vitadesign{folio}
\convertcolorspec{named}{vitaprimary}{HTML}\result\typeout{name=\result}`)
    expect(output).toContain('name=0C60A3')
  })

  it('explains an unknown design', async () => {
    await expect(compile('\\vitadesign{folioo}')).rejects.toMatchObject({ stdout: expect.stringContaining("Unknown design 'folioo'") })
  })

  it('explains an unknown palette', async () => {
    await expect(compile('\\vitapalette{tundar}')).rejects.toMatchObject({ stdout: expect.stringContaining("Unknown palette 'tundar'") })
  })
})

// "Existing CVs keep Plain": the same pages as the class vitakit 0.5 shipped,
// pixel for pixel, with or without the design line migrate writes.
describe.skipIf(!hasCommand('pdflatex', ['--version']) || !hasCommand('pdftoppm'))('Plain', () => {
  it.each([
    ['without a design line', '', ''],
    ['with \\vitadesign{plain}', '', '\\vitadesign{plain}'],
    ['with a portrait', '\\vitaportrait{portrait.png}', '\\vitaportrait{portrait.png}'],
  ])('renders as in vitakit 0.5 %s', async (_case, released, current) => {
    const render = async (cls: string, preamble: string) => pages((await compile(preamble, { cls, files: { 'portrait.png': PNG } })).root)
    const before = await render(RELEASED, released)
    const after = await render(CLASS, current)
    expect(before).toHaveLength(2)
    expect(after.length).toBe(before.length)
    after.forEach((page, index) => expect(page.equals(before[index]!), `page ${index + 1}`).toBe(true))
  })

  it('no longer squeezes a name that wraps onto two lines, as 0.5 did', async () => {
    const name = 'Professor Dr. Johanna Maria Elisabeth Doe-Müller von und zu Langenname'
    const [before] = pages((await compile('', { cls: RELEASED, name })).root)
    const [after] = pages((await compile('', { name })).root)
    expect(after!.equals(before!)).toBe(false)
  })
})
