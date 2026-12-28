/**
 * The contract between the build (Node) and the app (Vue).
 *
 * Everything with an `Html` suffix is trusted markup produced at build time;
 * render it with `v-html`. Nothing here is a Zod schema: schemas describe what
 * a user may *write*, these types describe what a component *receives*.
 */

/** How widely an entry may be shown. */
export type Visibility = 'public' | 'cv' | 'private'

/** A calendar point with the precision the user actually wrote. */
export interface DatePoint {
  /** ISO-ish source: `2024`, `2024-03`, or `2024-03-15`. */
  raw: string
  year: number
  month?: number
  day?: number
  /** Sort key: always comparable across precisions. */
  sortKey: string
}

/** A point in time or a span, normalised from what the user wrote. */
export interface DateRange {
  from: DatePoint
  /** Absent for a single date or an ongoing range; see `ongoing`. */
  to?: DatePoint
  /** True when the user wrote `to: present`. */
  ongoing: boolean
  /** Whether the source was a single date rather than a range. */
  point: boolean
}

/**
 * Intermediate form of a `richText` field, before rendering.
 *
 * Internal: it exists only between validation and `renderRichFields`, never in
 * a `VitakitContent`. `vitakit verify` fails the build if one reaches the output.
 * Read rich fields with `richSource` / `richHtml` instead of inspecting shapes.
 */
export interface RichTextMarker {
  __vitakitRich: string
}

/** A field that went through the Markdown/KaTeX renderer. */
export interface RichText {
  /** The Markdown source, for plain-text contexts such as `title` attributes. */
  text: string
  /** Rendered inline HTML; use with `v-html`. */
  html: string
}

/** A label that may link: an institution, a funder, a person. See `linked`. */
export interface Linked {
  label: string
  url?: string
}

/** A label that always links. */
export interface Link extends Linked {
  url: string
}

/** One of the links in the profile, with its label and icon resolved. */
export interface ProfileLink extends Link {
  /**
   * What the link is called where only its icon shows: the label as written,
   * else the platform (`ORCID`), else the address. `label` is its text.
   */
  name: string
  /**
   * An icon of vitakit's (`{ name: 'github' }`), or an SVG of the project's
   * (`{ src: '/icons/sky.svg' }`, with the site's base URL).
   */
  icon: { name: string } | { src: string }
  /** The website only ever gets `public` links; the PDF filters by its document. */
  visibility: Visibility
}

/** Fields every section entry has, whatever else its schema adds. */
export interface EntryBase {
  /** Stable identity for `v-for` keys: the source file plus the index. */
  id: string
  visibility: Visibility
}

/** A validated entry of an arbitrary section. */
export type Entry = EntryBase & Record<string, unknown>

/** A link after a reference: DOI, arXiv, MR, zbMATH, or a badge of your own. */
export interface PublicationBadge {
  /** The BibTeX field it comes from, e.g. `doi`. */
  field: string
  /** The identifier as matched, e.g. `10.1000/xyz` or `2301.00001`. */
  value: string
  label: string
  /** Ready to use: root-relative URLs already carry the base path. */
  url: string
  /** The badge's `className`; `vita-badge` for the built-in ones. */
  className?: string
}

/** One formatted reference. */
export interface Publication {
  /** Citation key in the .bib file. */
  key: string
  /**
   * The reference as the citation style formats it, title linked, formulas
   * typeset; without the badges. Sanitized HTML.
   */
  html: string
  /** Where the title links to, if anywhere (already in `html`). */
  titleUrl?: string
  badges: PublicationBadge[]
  /**
   * The BibTeX fields listed under `fields` in `schemas/publications.ts`, as
   * written in the .bib file, where the entry has them.
   */
  fields: Record<string, string>
}

/** One group of a publication list, e.g. its preprints or its 2024 papers. */
export interface PublicationGroup {
  /** Made from the list name, `recent-1`; safe as an HTML id and in LaTeX. */
  id: string
  /** The group's heading; none for the single group of an ungrouped list. */
  label?: string
  count: number
  /**
   * In the list's order. Formatted together, so numbering and year suffixes
   * (2024a, 2024b) are right within the group.
   */
  entries: Publication[]
}

/**
 * A list declared in `content/publication-lists.yml`, selected, sorted,
 * grouped and formatted at build time. An ungrouped list is one group
 * without a label.
 */
export interface PublicationList {
  count: number
  groups: PublicationGroup[]
}

export interface Page {
  /** Route path, with leading and trailing slash: `/`, `/research/`. */
  route: string
  title: string
  /** Rendered inline Markdown; math allowed. */
  titleHtml: string
  description?: string
  order: number
  /** Rendered Markdown body. */
  bodyHtml: string
  /** Set only in development, when the page could not be built. */
  error?: string
}

export interface Profile {
  name: string
  title?: string
  affiliation?: Linked
  email?: string
  links: ProfileLink[]
  /** Short plain-text description used for page metadata, not rendered. */
  summary?: string
  /**
   * Where the website is published, e.g. `https://jane.example.org/`. Links
   * to paths on the site (`/slides/talk.pdf`) need it to work in the PDF.
   */
  url?: string
  avatar?: string
  /** Navigation entries, as written. */
  nav: Link[]
  /** Rendered inline Markdown, or an empty string. */
  footerHtml: string
  /** Show the fox and “Built with vitakit” in the website footer. */
  credit: boolean
}

/** A problem in content or settings, reported in the browser during development. */
export interface ContentIssue {
  /** The file it belongs to, e.g. `content/talks.yml`. */
  where: string
  message: string
}

/**
 * Section id -> its entries' type. Empty here; a project's
 * `.nuxt/vitakit/sections.d.ts` adds one key per `content/<id>.yml`, from its
 * schema, so that `useSection('talks')` is typed by `schemas/talks.ts`.
 */
// eslint-disable-next-line ts/no-empty-object-type -- filled by declaration merging
export interface VitakitSections {}

/** The entries of a section: typed by its schema when the section is known. */
export type SectionEntries<Id extends string> = Id extends keyof VitakitSections ? VitakitSections[Id][] : Entry[]

/** Everything compiled from `content/`, as the app sees it. */
export interface VitakitContent {
  profile: Profile
  pages: Page[]
  /** Section id -> validated, sorted, visibility-filtered entries. */
  sections: Record<string, Entry[]>
  /** List name -> its publications, as `content/publication-lists.yml` declares. */
  publications: Record<string, PublicationList>
  /** Always empty in a production build, which fails instead. */
  issues: ContentIssue[]
}

/**
 * A path on the site before it is resolved: `{ __vitakitPath }`. Internal, like
 * `RichTextMarker`; components receive a string.
 */
interface SitePathMarkerShape {
  __vitakitPath: string
}

/**
 * A value as a component receives it: rendered text instead of its marker,
 * resolved paths instead of theirs, at any depth.
 */
export type Rendered<T>
  = T extends RichTextMarker ? RichText
    : T extends SitePathMarkerShape ? string
      : T extends DateRange ? DateRange
        : T extends readonly (infer Item)[] ? Rendered<Item>[]
          : T extends object ? { [Key in keyof T]: Rendered<T[Key]> }
            : T

/**
 * One entry of a section, as `useSection` and the slots of `VitaSection` see
 * it, from the section's schema: `SectionEntry<typeof schema>`.
 */
export type SectionEntry<Schema extends { _zod: { output: readonly unknown[] } }>
  = Flat<Rendered<Schema['_zod']['output'][number]> & EntryBase>

/** One object type instead of an intersection: readable on hover, and assignable to `Entry`. */
type Flat<T> = { [Key in keyof T]: T[Key] }
