/**
 * The links in `content/profile.yml`: which platforms vitakit recognizes, how
 * a link may be written, and what the website and the PDF get of it.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadContent } from '../src/content'
import { formatZodIssues } from '../src/issues'
import { profileLink } from '../src/schemas'
import { FALLBACK_ICON, ICON_NAMES, PLATFORMS, recognize } from '../src/socials'
import { buildCv, readGenerated } from '../src/tex/build'
import { project, ROOT } from './support/project'

const link = (value: unknown) => {
  const parsed = profileLink.safeParse(value)
  if (!parsed.success) throw new Error(formatZodIssues(parsed.error))
  return parsed.data
}
const problem = (value: unknown) => {
  const parsed = profileLink.safeParse(value)
  return parsed.success ? undefined : formatZodIssues(parsed.error)
}

describe('recognizing a platform', () => {
  it.each([
    ['https://orcid.org/0000-0002-1825-0097', 'orcid'],
    ['https://www.github.com/jane', 'github'],
    ['https://scholar.google.de/citations?user=abc', 'googlescholar'],
    ['https://scholar.google.com/citations?user=abc', 'googlescholar'],
    ['https://papers.ssrn.com/sol3/cf_dev/AbsByAuth.cfm?per_id=1', 'ssrn'],
    ['https://twitter.com/jane', 'x'],
    ['https://youtu.be/abc', 'youtube'],
    ['https://dblp.uni-trier.de/pid/1/2.html', 'dblp'],
  ])('%s is %s', (url, name) => {
    expect(recognize(url)?.name).toBe(name)
  })

  it.each([
    'https://jane.example.org/',
    'https://notgithub.com/jane',
    'https://github.com.example.org/jane',
    'https://mathstodon.xyz/@jane',
    'mailto:jane@example.org',
    'not a url',
  ])('does not take %s for a known one', (url) => {
    expect(recognize(url)).toBeUndefined()
  })

  it('has an icon for every platform, and nothing else, as scripts/icons.mjs writes them', () => {
    const icons = JSON.parse(readFileSync(join(ROOT, 'src/runtime/icons.json'), 'utf8')) as { prefix: string, icons: Record<string, { body: string }> }
    expect(icons.prefix).toBe('vitakit')
    expect(Object.keys(icons.icons)).toEqual(ICON_NAMES)
    for (const icon of Object.values(icons.icons)) expect(icon.body).toMatch(/currentColor/)
  })

  it('lists the same platforms in the documentation', () => {
    const docs = readFileSync(join(ROOT, 'docs/content/profile-and-pages.md'), 'utf8')
    const table = docs.slice(docs.indexOf('<!-- platforms:start'), docs.indexOf('<!-- platforms:end -->'))
    const rows = [...table.matchAll(/^\| `([^`]+)` \| ([^|]+) \| ([^|]+) \|$/gm)].map(([, name, label, hosts]) => [name, label!.trim(), hosts!.trim()])
    expect(rows).toEqual([
      ...PLATFORMS.map(platform => [platform.name, platform.label, platform.hosts.join(', ')]),
      [FALLBACK_ICON, 'anything else', '—'],
    ])
  })
})

describe('a link', () => {
  it('may be a plain address: its text is the address, as the PDF always had it, and its name the platform', () => {
    expect(link('https://orcid.org/0000-0002-1825-0097')).toEqual({
      label: 'orcid.org/0000-0002-1825-0097',
      name: 'ORCID',
      url: 'https://orcid.org/0000-0002-1825-0097',
      icon: { name: 'orcid' },
      visibility: 'public',
    })
  })

  it('keeps a label as written, and as its name', () => {
    expect(link({ label: 'My ORCID', url: 'https://orcid.org/1' })).toMatchObject({ label: 'My ORCID', name: 'My ORCID', icon: { name: 'orcid' } })
    expect(link({ name: 'ORCID', url: 'https://orcid.org/1' })).toMatchObject({ label: 'ORCID', name: 'ORCID' })
  })

  it('gets the link icon, and its address as name, where vitakit knows no platform', () => {
    expect(link({ url: 'https://jane.example.org/' })).toMatchObject({ label: 'jane.example.org', name: 'jane.example.org', icon: { name: 'link' } })
  })

  it('may name an icon of vitakit\'s, which names it too', () => {
    expect(link({ url: 'https://mathstodon.xyz/@jane', icon: 'mastodon' })).toMatchObject({ label: 'mathstodon.xyz/@jane', name: 'Mastodon', icon: { name: 'mastodon' } })
  })

  it('may use an SVG of the project\'s', () => {
    expect(link({ label: 'Codeberg', url: 'https://codeberg.org/jane', icon: '/icons/codeberg.svg' })).toMatchObject({ name: 'Codeberg', icon: { src: '/icons/codeberg.svg' } })
  })

  it('says which icons there are when it names another', () => {
    expect(problem({ url: 'https://codeberg.org/jane', icon: 'codeberg' }))
      .toContain('icon: vitakit has no icon "codeberg"; it has orcid, googlescholar, arxiv,')
    expect(problem({ url: 'https://codeberg.org/jane', icon: 'codeberg' })).toContain('or name an SVG file below public/, such as /icons/codeberg.svg')
    expect(problem({ url: 'https://codeberg.org/jane', icon: '/icons/codeberg.png' })).toContain('icon: expected an SVG file below public/, such as /icons/bluesky.svg; got "/icons/codeberg.png"')
  })

  it('still must have an address', () => {
    expect(problem({ label: 'ORCID' })).toBeDefined()
    expect(problem('ORCID')).toBeDefined()
  })
})

describe('the links of a site', () => {
  const PROFILE = [
    'name: Jane Doe',
    'links:',
    '  - https://orcid.org/0000',
    '  - { url: https://arxiv.org/a/doe_j_1, visibility: cv }',
    '  - { label: Notes, url: https://notes.example.org/, visibility: private }',
    '  - { label: Codeberg, url: https://codeberg.org/jane, icon: /icons/codeberg.svg }',
    '',
  ].join('\n')

  it('on the website are the public ones, with an SVG of the project\'s below the base URL', async () => {
    const root = await project({ 'content/profile.yml': PROFILE, 'public/icons/codeberg.svg': '<svg/>' })
    const { profile, issues } = await loadContent(root, { baseURL: '/site/' })
    expect(issues).toEqual([])
    expect(profile.links.map(item => [item.name, item.icon])).toEqual([
      ['ORCID', { name: 'orcid' }],
      ['Codeberg', { src: '/site/icons/codeberg.svg' }],
    ])
  })

  it('name an SVG of the project\'s that is not there', async () => {
    const root = await project({ 'content/profile.yml': PROFILE })
    const { issues } = await loadContent(root, { strict: false })
    expect(issues).toEqual([{ where: 'content/profile.yml', message: 'links.3.icon: there is no public/icons/codeberg.svg' }])
  })

  it('in the PDF are as before for those a document may show, and the cv ones too', async () => {
    const root = await project({
      'content/profile.yml': PROFILE,
      'public/icons/codeberg.svg': '<svg/>',
      'cv-tex/cv.tex': '\\documentclass{vitakit-cv}\n\\begin{document}\n\\end{document}\n',
      'cv-tex/full.tex': '\\documentclass{vitakit-cv}\n\\begin{document}\n\\end{document}\n',
      'cv-tex/full.yml': 'visibility: private\n',
    })
    await buildCv({ rootDir: root, noPdf: true })
    const contact = async (document: string) => /\\vitacontact\{(.*)\}/.exec(await readGenerated(root, document, 'profile'))![1]
    expect(await contact('cv')).toBe('\\href{https://orcid.org/0000}{orcid.org/0000} \\quad \\href{https://arxiv.org/a/doe_j_1}{arxiv.org/a/doe\\_j\\_1} \\quad \\href{https://codeberg.org/jane}{Codeberg}')
    expect(await contact('full')).toContain('\\href{https://notes.example.org/}{Notes}')
  })
})
