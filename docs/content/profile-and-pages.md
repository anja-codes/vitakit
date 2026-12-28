# Profile and pages

## `content/profile.yml`

The only file that is not a CV section: who you are, plus the shape of the site.

| Field         | Type                    | Required | Notes                                                                                                                 |
| ------------- | ----------------------- | -------- | --------------------------------------------------------------------------------------------------------------------- |
| `name`        | text                    | yes      | Site header, page titles and CV header                                                                                |
| `title`       | text                    | no       | e.g. `Postdoctoral Researcher`                                                                                        |
| `affiliation` | link                    | no       |                                                                                                                       |
| `email`       | email                   | no       |                                                                                                                       |
| `links`       | list of links           | no       | ORCID, GitHub, arXiv, …: icons on the website, text in the PDF; see [links](#links)                                   |
| `summary`     | text                    | no       | One or two sentences for metadata; not rendered on the page — prose belongs in `content/pages/index.md`               |
| `url`         | http(s) URL             | no       | Where the site is published, e.g. `https://jane.github.io/site/`. The PDF needs it to link [paths on the site](./field-types.md#web-addresses) |
| `avatar`      | path                    | no       | Below `public/`, e.g. `/img/portrait.jpg`. A PDF shows it only when it [asks for a portrait](../pdf/index.md#portrait) |
| `nav`         | list of `{ label, to }` | no       | Navigation; explicit, so wording and order are yours                                                                  |
| `footer`      | text                    | no       | Your own inline Markdown at the bottom of each page                                |
| `credit`      | boolean                 | no       | Show the fox and “Built with vitakit”. Off if omitted; new projects set it to `true`. |

The footer text and credit are independent. For example, to show your own
text without the fox, edit `content/profile.yml`:

```yaml
footer: Last updated in *December*.
credit: false
```

Navigation is not derived from your pages: adding a page does not change the
menu (`vitakit add page` adds the entry for you).

### Links

Your profiles elsewhere — ORCID, Google Scholar, GitHub, a blog. The website
shows them as icons (the `classic` layout in its footer), the PDF as text in its
header.

```yaml
links:
  - https://orcid.org/0000-0002-1825-0097                     # recognized: the ORCID icon
  - https://github.com/jane
  - { url: https://arxiv.org/a/doe_j_1, visibility: cv }      # only in the PDF
  - { url: https://mathstodon.xyz/@jane, icon: mastodon }     # Mastodon, on any server
  - { label: Blog, url: https://jane.example.org/ }           # anything else: the link icon
  - { label: Codeberg, url: https://codeberg.org/jane, icon: /icons/codeberg.svg }
```

| Field | Notes |
|---|---|
| `url` | required; a plain address is the same as `{ url: … }` |
| `label` | the link's text in the PDF, and its name on the website. Without it, the PDF shows the address — what a printed page needs — and the website names the platform, e.g. "ORCID". `name` works as well |
| `icon` | one of vitakit's icons below, for an address it does not recognize; or an SVG of your own below `public/`, e.g. `/icons/codeberg.svg`. It is drawn in the colour of the text, like vitakit's |
| `visibility` | `public` (the default) everywhere; `cv` only in PDF documents; `private` only in documents with `visibility: private` ([selection options](../pdf/index.md#selection-options)) — as for CV entries |

vitakit recognizes these by their address, and has their icons:

<!-- platforms:start: written from src/socials.ts; a test compares them -->
| Icon | Platform | Recognized at |
|---|---|---|
| `orcid` | ORCID | orcid.org |
| `googlescholar` | Google Scholar | scholar.google.com, scholar.google.* |
| `arxiv` | arXiv | arxiv.org |
| `researchgate` | ResearchGate | researchgate.net |
| `semanticscholar` | Semantic Scholar | semanticscholar.org |
| `dblp` | dblp | dblp.org, dblp.uni-trier.de |
| `inspire` | INSPIRE | inspirehep.net |
| `ssrn` | SSRN | ssrn.com, *.ssrn.com |
| `scopus` | Scopus | scopus.com |
| `osf` | OSF | osf.io |
| `zenodo` | Zenodo | zenodo.org |
| `github` | GitHub | github.com |
| `gitlab` | GitLab | gitlab.com |
| `huggingface` | Hugging Face | huggingface.co |
| `linkedin` | LinkedIn | linkedin.com |
| `mastodon` | Mastodon | mastodon.social, mastodon.online |
| `bluesky` | Bluesky | bsky.app |
| `x` | X | x.com, twitter.com |
| `youtube` | YouTube | youtube.com, youtu.be |
| `link` | anything else | — |
<!-- platforms:end -->

Anything else gets the `link` icon. The icons are bundled with your site — no
icon is fetched from anywhere when someone visits it. To show a platform vitakit
does not know, use an SVG of your own as above, or ask for it to be added.

The platforms' logos are from [Simple Icons](https://simpleicons.org) (CC0) and
remain trademarks of their owners; the `link` icon is from
[Tabler Icons](https://tabler.io/icons) (MIT). Both licences ship with vitakit,
in `runtime/icons.LICENSE.md`.

## `content/pages/*.md`

The file name is the route: `research.md` → `/research/`, `index.md` → `/`.

```md
---
title: Research
description: Analytic combinatorics.
order: 10
---

Prose, $mathematics$, tables and images.
```

| Front matter  | Type     | Required | Notes                                           |
| ------------- | -------- | -------- | ----------------------------------------------- |
| `title`       | formatted text | yes |                                           |
| `description` | text     | no       | Meta description and page lead                  |
| `route`       | path     | no       | Override the file-name route, e.g. `/about/me/` |
| `order`       | integer  | no       | Sort order; defaults to `100`                   |

Body Markdown supports GFM (tables, strikethrough, task lists), `$inline$` and
`$$display$$` mathematics, and images from `public/`. Write paths as if the site
were served from `/`: root-relative links and assets such as `[CV](/cv/)` or
`/img/tree.svg` are rewritten for the deployment base URL, so they work both locally
and under `user.github.io/repo/`. That covers Markdown links and images as well as
raw HTML — `href`, `src`, `srcset`, `poster`, `<object data>` and form actions.
Relative paths (`img/tree.svg`) and full URLs are left alone.

A page that should also show sections needs a Vue page next to its Markdown;
see [pages and routes](../website/index.md).
