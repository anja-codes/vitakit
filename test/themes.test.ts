/**
 * The themes vitakit ships: each is a complete theme, so any of them works
 * with any layout and with a project's overrides.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT } from './support/project'
import { CREDIT_CSS } from '../src/cli/migrations'

const THEMES = join(ROOT, 'src/themes')
const themes = readdirSync(THEMES).filter(file => file.endsWith('.css')).map(file => file.slice(0, -4))
const source = (theme: string) => readFileSync(join(THEMES, `${theme}.css`), 'utf8')

/** The tokens of a theme's `@theme` block, in order. */
function tokens(theme: string): string[] {
  const block = /@theme\s*\{([\s\S]*?)\n\}/.exec(source(theme))?.[1] ?? ''
  return [...block.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map(match => match[1]!)
}

/** The classes a theme styles. */
function classes(theme: string): Set<string> {
  const code = source(theme).replace(/\/\*[\s\S]*?\*\//g, '')
  return new Set([...code.matchAll(/\.(vita-[\w-]+)/g)].map(match => match[1]!))
}

describe('the themes', () => {
  it('are basic and tundra', () => {
    expect(themes).toEqual(['basic', 'tundra'])
  })

  it.each(themes)('%s defines every token basic does', (theme) => {
    // In basic's order; a theme may set Tailwind's own tokens besides, such as text sizes.
    expect(tokens(theme).filter(token => tokens('basic').includes(token))).toEqual(tokens('basic'))
  })

  it.each(themes)('%s styles every class basic does', (theme) => {
    expect([...classes('basic')].filter(name => !classes(theme).has(name))).toEqual([])
  })

  it.each(themes)('%s lets Tailwind see vitakit\'s layouts, and keeps its element rules below utilities', (theme) => {
    expect(source(theme)).toContain('@import "@anja.codes/vitakit/runtime/sources.css";')
    expect(source(theme)).toMatch(/@layer base \{\s*body \{/)
  })

  it.each(themes)('%s has the credit\'s rules that `migrate` gives a stylesheet of a project\'s own', (theme) => {
    expect(source(theme)).toContain(CREDIT_CSS)
  })

  it.each(themes)('%s shows the pointer on every button', (theme) => {
    expect(source(theme)).toMatch(/button:not\(:disabled\),\s*\[role="button"\]:not\(:disabled\) \{\s*cursor: pointer;/)
  })

  it.each(themes)('%s bundles every font it names, so nothing is fetched', (theme) => {
    const named = [...source(theme).matchAll(/^\s*--font-[\w-]+:\s*"([^"]+)"/gm)].map(match => match[1]!)
    const bundled = [...source(theme).matchAll(/@import "@anja\.codes\/vitakit\/themes\/fonts\/([\w-]+\.css)";/g)]
      .flatMap(([, file]) => [...readFileSync(join(THEMES, 'fonts', file!), 'utf8').matchAll(/font-family: "([^"]+)"/g)].map(match => match[1]!))
    expect(named.length).toBeGreaterThan(0)
    expect(named.filter(family => !bundled.includes(family))).toEqual([])
  })

  it('bundle fonts under names @nuxt/fonts recognizes after minification: none ends in a digit', () => {
    const families = readdirSync(join(THEMES, 'fonts')).filter(file => file.endsWith('.css'))
      .flatMap(file => [...readFileSync(join(THEMES, 'fonts', file), 'utf8').matchAll(/font-family: "([^"]+)"/g)].map(match => match[1]!))
    expect(families.length).toBeGreaterThan(0)
    expect(families.filter(family => /\d$/.test(family))).toEqual([])
  })

  it('are all a layout needs: it uses no fixed colours, only the tokens', () => {
    const dir = join(ROOT, 'src/runtime/layouts')
    for (const file of readdirSync(dir)) {
      const markup = readFileSync(join(dir, file), 'utf8')
      const fixed = /\b(?:bg|text|border|ring|divide|from|to|via|fill|stroke|outline|decoration)-(?:white|black|neutral|gray|slate|zinc|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)\b/g
      expect(markup.match(fixed) ?? [], file).toEqual([])
    }
  })
})
