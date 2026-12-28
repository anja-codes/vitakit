import { execFileSync } from 'node:child_process'
import { copyFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hasCommand, project, ROOT } from './support/project'

// Exercise the class directly: no bibliography, latexmk or Biber required.
async function compile(preamble: string) {
  const root = await project({ 'sample.tex': String.raw`\documentclass[nobib]{vitakit-cv}
${preamble}
\vitaname{Jane Doe}
\vitatagline{Researcher}
\vitacontact{\href{https://example.org}{Website}}
\begin{document}
\vitaheader
\section{Teaching}
\begin{vitaentries}
\vitaentry{2025}{Algebra}{Lecture}
\vitanote{Summer term}
\end{vitaentries}
\end{document}` })
  await copyFile(join(ROOT, 'src/tex/vitakit-cv.cls'), join(root, 'vitakit-cv.cls'))
  return execFileSync('pdflatex', ['-halt-on-error', '-interaction=nonstopmode', 'sample.tex'], { cwd: root, encoding: 'utf8' })
}

describe.skipIf(!hasCommand('pdflatex', ['--version']))('CV designs and colours', () => {
  it('keeps older documents plain and lets a palette or a single colour override the design', async () => {
    const output = await compile(String.raw`
\newcommand{\showcolour}[1]{\convertcolorspec{named}{#1}{HTML}\result\typeout{#1=\result}}
\showcolour{vitalink}
\vitadesign{folio}\showcolour{vitaheading}
\vitapalette{tundra}\showcolour{vitaprimary}
\vitapalette{monochrome}\showcolour{vitalink}
\vitapalette{plain}\showcolour{vitarule}
\definecolor{vitalink}{HTML}{662255}\showcolour{vitalink}`)
    expect(output).toContain('vitalink=1D4ED8')
    expect(output).toContain('vitaheading=214D72')
    expect(output).toContain('vitaprimary=763671')
    expect(output).toContain('vitalink=000000')
    expect(output).toContain('vitarule=000000')
    expect(output).toContain('vitalink=662255')
  })

  it('can return to Folio after choosing Plain', async () => {
    const output = await compile(String.raw`
\vitadesign{plain}
\vitadesign{folio}
\convertcolorspec{named}{vitaprimary}{HTML}\result\typeout{name=\result}`)
    expect(output).toContain('name=153E63')
  })

  it('explains an unknown design', async () => {
    await expect(compile('\\vitadesign{folioo}')).rejects.toMatchObject({ stdout: expect.stringContaining("Unknown design 'folioo'") })
  })

  it('explains an unknown palette', async () => {
    await expect(compile('\\vitapalette{tundar}')).rejects.toMatchObject({ stdout: expect.stringContaining("Unknown palette 'tundar'") })
  })
})
