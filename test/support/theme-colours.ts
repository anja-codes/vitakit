/**
 * The colours of a website theme as hex, for comparing them with the PDF's
 * palettes. Resolves what the themes use: `#rrggbb`, `oklch()`, `var()` and
 * `color-mix(in oklab, …)`, computed as a browser does.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './project'

/** Tailwind's colours that a theme refers to, from tailwindcss/theme.css (v4). */
const TAILWIND: Record<string, string> = {
  '--color-white': '#fff',
  '--color-neutral-100': 'oklch(97% 0 none)',
  '--color-neutral-200': 'oklch(92.2% 0 none)',
  '--color-neutral-300': 'oklch(87% 0 none)',
  '--color-neutral-400': 'oklch(70.8% 0 none)',
  '--color-neutral-500': 'oklch(55.6% 0 none)',
  '--color-neutral-600': 'oklch(43.9% 0 none)',
  '--color-neutral-900': 'oklch(20.5% 0 none)',
}

type Lab = [number, number, number]

const toLinear = (c: number) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
const fromLinear = (c: number) => c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055

function hexToLab(hex: string): Lab {
  const digits = hex.length === 4 ? [...hex.slice(1)].map(d => d + d).join('') : hex.slice(1)
  const [r, g, b] = [0, 2, 4].map(i => toLinear(Number.parseInt(digits.slice(i, i + 2), 16) / 255)) as Lab
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ]
}

function labToHex([L, a, b]: Lab): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ].map(c => Math.round(Math.min(1, Math.max(0, fromLinear(c))) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()
}

/** Split at top-level commas: `a, mix(b, c)` -> `a`, `mix(b, c)`. */
function args(text: string): string[] {
  const parts = ['']
  let depth = 0
  for (const character of text) {
    if (character === ',' && depth === 0) parts.push('')
    else {
      if (character === '(') depth++
      if (character === ')') depth--
      parts[parts.length - 1] += character
    }
  }
  return parts.map(part => part.trim())
}

/** The custom properties a theme defines, in `:root` and `@theme`, without comments. */
function properties(theme: string): Record<string, string> {
  const css = readFileSync(join(ROOT, 'src/themes', `${theme}.css`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  return Object.fromEntries([...css.matchAll(/^\s*(--[\w-]+)\s*:\s*([^;]+);/gm)].map(match => [match[1]!, match[2]!.trim()]))
}

/** A colour token of a website theme, e.g. `--color-primary`, as `RRGGBB`. */
export function themeColour(theme: string, token: string): string {
  const defined = { ...TAILWIND, ...properties(theme) }
  const lab = (value: string): Lab => {
    value = value.trim()
    const variable = /^var\((--[\w-]+)\)$/.exec(value)
    if (variable) {
      const resolved = defined[variable[1]!]
      if (resolved === undefined) throw new Error(`${theme}: ${variable[1]} is not defined here; add it to TAILWIND`)
      return lab(resolved)
    }
    if (value.startsWith('#')) return hexToLab(value)
    const oklch = /^oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+|none)\)$/.exec(value)
    if (oklch) {
      const [L, C, H] = [Number(oklch[1]) / 100, Number(oklch[2]), oklch[3] === 'none' ? 0 : Number(oklch[3])]
      return [L, C * Math.cos(H * Math.PI / 180), C * Math.sin(H * Math.PI / 180)]
    }
    const mix = /^color-mix\(in oklab,(.*)\)$/.exec(value)
    if (mix) {
      // Two colours, each with an optional percentage; a missing one is the rest.
      const [first, second] = args(mix[1]!).map((part) => {
        const match = /^(.*?)(?:\s+([\d.]+)%)?$/.exec(part)!
        return { colour: lab(match[1]!), share: match[2] === undefined ? undefined : Number(match[2]) / 100 }
      }) as [{ colour: Lab, share?: number }, { colour: Lab, share?: number }]
      const p = first.share ?? 1 - (second.share ?? 0.5)
      return first.colour.map((c, i) => c * p + second.colour[i]! * (1 - p)) as Lab
    }
    throw new Error(`${theme}: cannot read the colour ${value}`)
  }
  const value = defined[token]
  if (value === undefined) throw new Error(`${theme} defines no ${token}`)
  return labToHex(lab(value))
}
