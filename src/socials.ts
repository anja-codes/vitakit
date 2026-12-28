/**
 * The platforms vitakit knows for the links in `content/profile.yml`: each
 * one's label, its icon, and the addresses it is recognized by.
 *
 * A link to a known address needs only its URL; the label and the icon come
 * from here. Federated services (Mastodon) cannot be recognized from every
 * address, so a link names their icon: `icon: mastodon`. Everything else gets
 * the `link` icon and must have a label.
 *
 * The icons themselves are `runtime/icons.json`, written by
 * `scripts/icons.mjs` from this list; a test keeps the two in step, and the
 * table in docs/content/profile-and-pages.md.
 */

export interface Platform {
  /** Icon name, and what `icon:` in a link may say. */
  name: string
  /** How the link reads where it is text: in the PDF, and for screen readers. */
  label: string
  /** Hosts it is recognized by, without `www.`. A leading `*.` matches subdomains too. */
  hosts: string[]
  /** Its icon in Simple Icons, when the name differs. */
  simpleIcons?: string
}

export const PLATFORMS: readonly Platform[] = [
  { name: 'orcid', label: 'ORCID', hosts: ['orcid.org'] },
  { name: 'googlescholar', label: 'Google Scholar', hosts: ['scholar.google.com', 'scholar.google.*'] },
  { name: 'arxiv', label: 'arXiv', hosts: ['arxiv.org'] },
  { name: 'researchgate', label: 'ResearchGate', hosts: ['researchgate.net'] },
  { name: 'semanticscholar', label: 'Semantic Scholar', hosts: ['semanticscholar.org'] },
  { name: 'dblp', label: 'dblp', hosts: ['dblp.org', 'dblp.uni-trier.de'] },
  { name: 'inspire', label: 'INSPIRE', hosts: ['inspirehep.net'] },
  { name: 'ssrn', label: 'SSRN', hosts: ['ssrn.com', '*.ssrn.com'] },
  { name: 'scopus', label: 'Scopus', hosts: ['scopus.com'] },
  { name: 'osf', label: 'OSF', hosts: ['osf.io'] },
  { name: 'zenodo', label: 'Zenodo', hosts: ['zenodo.org'] },
  { name: 'github', label: 'GitHub', hosts: ['github.com'] },
  { name: 'gitlab', label: 'GitLab', hosts: ['gitlab.com'] },
  { name: 'huggingface', label: 'Hugging Face', hosts: ['huggingface.co'] },
  { name: 'linkedin', label: 'LinkedIn', hosts: ['linkedin.com'] },
  { name: 'mastodon', label: 'Mastodon', hosts: ['mastodon.social', 'mastodon.online'] },
  { name: 'bluesky', label: 'Bluesky', hosts: ['bsky.app'] },
  { name: 'x', label: 'X', hosts: ['x.com', 'twitter.com'] },
  { name: 'youtube', label: 'YouTube', hosts: ['youtube.com', 'youtu.be'] },
]

/** The icon of a link to anywhere else. */
export const FALLBACK_ICON = 'link'

/** Every icon a link may name: the platforms', and the fallback. */
export const ICON_NAMES: readonly string[] = [...PLATFORMS.map(platform => platform.name), FALLBACK_ICON]

function matches(host: string, pattern: string): boolean {
  if (pattern.startsWith('*.')) return host.endsWith(pattern.slice(1))
  if (pattern.endsWith('.*')) return host.startsWith(pattern.slice(0, -1))
  return host === pattern
}

/** The platform a URL belongs to, if vitakit knows it. */
export function recognize(url: string): Platform | undefined {
  let host: string
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return undefined
  }
  if (!host) return undefined
  return PLATFORMS.find(platform => platform.hosts.some(pattern => matches(host, pattern)))
}

/** The platform an icon name stands for. */
export function platformNamed(name: string): Platform | undefined {
  return PLATFORMS.find(platform => platform.name === name)
}
