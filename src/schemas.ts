/**
 * Built-in schemas, one per `content/<name>.yml`.
 *
 * All are exported individually so a user can extend one in `schemas/<name>.ts`:
 *
 * ```ts
 * import { schemas, z } from '@anja.codes/vitakit'
 * export default schemas.teaching.extend({ evaluationScore: z.number().optional() })
 * ```
 *
 * `.extend()` works because each is an array of strict objects; extending the
 * element type is done through `extendSection` below, which keeps the array
 * wrapper in place.
 */
import { absoluteUrl, linked, text, url, urlLabel, visibility, z } from './primitives'
import { isSitePath, type SitePathMarker } from './site-paths'
import type { Visibility } from './shared/types'
import { FALLBACK_ICON, ICON_NAMES, platformNamed, recognize } from './socials'

// One file per section, so that `vitakit customize <section> --schema --copy` can copy the
// definition itself rather than a paraphrase of it.
import education from './schemas/education'
import employment from './schemas/employment'
import teaching from './schemas/teaching'
import talks from './schemas/talks'
import supervision from './schemas/supervision'

export { education, employment, teaching, talks, supervision }

/**
 * One of the links in the profile: ORCID, GitHub, a personal page.
 *
 * ```yaml
 * links:
 *   - https://orcid.org/0000-0002-1825-0097          # icon recognized
 *   - { url: https://arxiv.org/a/doe_j_1, visibility: cv }        # only in the PDF
 *   - { url: https://mathstodon.xyz/@jane, icon: mastodon }      # icon named
 *   - { label: Blog, url: https://jane.example.org/ }            # icon: link
 *   - { label: Bluesky, url: https://bsky.app/…, icon: /icons/sky.svg }   # an SVG in public/
 * ```
 *
 * `label` is the link's text, as in the PDF: as written, or the address
 * itself, which is what a printed page needs. `name` is what an icon on the
 * website is called for screen readers: the label as written, the platform
 * when vitakit knows it (`src/socials.ts`), or the address. `name` is
 * accepted for `label`, as in `linked`.
 */
export const profileLink = z.union([
  url.transform(value => ({ url: value })),
  z.strictObject({
    url,
    label: text.optional(),
    name: text.optional(),
    icon: text.optional(),
    visibility,
  }),
]).transform((value, context) => {
  const given = value as { url: string | SitePathMarker, label?: string, name?: string, icon?: string, visibility?: Visibility }
  const platform = typeof given.url === 'string' ? recognize(given.url) : undefined

  let icon: { name: string } | { src: string }
  if (given.icon === undefined) icon = { name: platform?.name ?? FALLBACK_ICON }
  else if (given.icon.startsWith('/')) {
    if (!isSitePath(given.icon) || !/\.svg$/i.test(given.icon)) {
      context.addIssue({ code: 'custom', path: ['icon'], message: `expected an SVG file below public/, such as /icons/bluesky.svg; got "${given.icon}"` })
      return z.NEVER
    }
    icon = { src: given.icon }
  } else if (ICON_NAMES.includes(given.icon)) icon = { name: given.icon }
  else {
    context.addIssue({ code: 'custom', path: ['icon'], message: `vitakit has no icon "${given.icon}"; it has ${ICON_NAMES.join(', ')}, or name an SVG file below public/, such as /icons/${given.icon}.svg` })
    return z.NEVER
  }

  const written = given.label ?? given.name
  const label = written ?? urlLabel(given.url)
  const name = written ?? platform?.label ?? ('name' in icon ? platformNamed(icon.name)?.label : undefined) ?? label
  return { label, name, url: given.url, icon, visibility: given.visibility ?? 'public' }
})

export const profile = z.strictObject({
  name: text,
  title: text.optional(),
  affiliation: linked.optional(),
  email: z.string().trim().email().optional(),
  /** ORCID, GitHub, a personal page: see `profileLink`. */
  links: z.array(profileLink).default([]),
  /**
   * One or two sentences for metadata: the page description and social
   * previews. Prose belongs in `content/pages/index.md`, which is where a
   * reader sees it -- this is deliberately not rendered on the page.
   */
  summary: text.optional(),
  /**
   * Where the website is published, e.g. `https://jane.example.org/` or
   * `https://jane.github.io/site/`. The PDF needs it to link paths on the site
   * such as `/slides/talk.pdf`; the website itself does not.
   */
  url: absoluteUrl.optional(),
  /** Path below `public/`, e.g. `/img/portrait.jpg`. */
  avatar: text.startsWith('/').optional(),
  /** Navigation, in the order it should appear. */
  nav: z.array(z.strictObject({ label: text, to: text })).default([]),
  /** Footer line; inline Markdown. */
  footer: text.optional(),
  /** Show the vitakit credit only when explicitly enabled. */
  credit: z.boolean().default(false),
})

export const page = z.strictObject({
  title: text,
  description: text.optional(),
  route: text.regex(/^\/(?:[a-z0-9-]+\/)*$/, 'expected a route like /research/').optional(),
  order: z.number().int().default(100),
})

/** Every built-in section, keyed by its `content/<name>.yml` file name. */
export const schemas = {
  education,
  employment,
  teaching,
  talks,
  supervision,
} as const

export type BuiltinSection = keyof typeof schemas

/**
 * Extend a built-in section's *entry* shape, keeping the array wrapper.
 *
 * ```ts
 * export default extendSection(schemas.teaching, { evaluationScore: z.number().optional() })
 * ```
 */
export function extendSection<Base extends z.ZodObject, Shape extends z.ZodRawShape>(
  base: z.ZodArray<Base>,
  shape: Shape,
): z.ZodArray<z.ZodObject<z.util.Extend<Base['shape'], Shape>, Base['_zod']['config']>> {
  return z.array(base.element.extend(shape)) as never
}
