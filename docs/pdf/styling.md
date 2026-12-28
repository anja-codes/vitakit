# Styling

The look of every document is `cv-tex/preamble.tex`, which is yours. Fonts,
margins, colours and spacing are ordinary LaTeX there: anything you would put in
a preamble works.

```tex
% cv-tex/preamble.tex
\usepackage{libertinus}
\geometry{margin=2cm}
```

## Choosing a design

**New projects** use **Folio**: the name in the colour of the website's theme,
small-cap section headings and a thin line whose stronger part spans the date
column.

![Folio: the name, contact details and first three academic appointments](./folio.webp)

Prefer **Plain**, the original CV with bold headings and a simple black line?
Change `folio` to `plain` in `cv-tex/preamble.tex` and rebuild the PDF:

```tex
\vitadesign{plain}
```

![Plain: the same CV with black headings and blue links](./plain.webp)

**Existing projects** keep Plain even without a `\vitadesign` line. To try
Folio, put `\vitadesign{folio}` before your styling commands, or change
`plain` to `folio` if `vitakit migrate` has added the line for you.

Nothing here changes your website. If you have an older copy of `cv-tex/vitakit-cv.cls`,
it still takes precedence, and the build stops where the preamble uses a command
it lacks: `vitakit eject vitakit-cv.cls --force` gets the current class and
keeps yours as a backup.

## Colours

A palette sets every colour at once. Put `\vitapalette` **after** any
`\vitadesign` line: a design brings its own palette, `basic` for Folio and
`plain` for Plain, which would replace yours.

| Palette | Colours |
|---|---|
| `basic` | the website's theme `basic`: dark grey, with the name and links in blue |
| `tundra` | the website's theme `tundra`: aubergine, with the name and links in mulberry and slate for details |
| `monochrome` | black and greys, for printing without colour |
| `plain` | Plain's: black, grey dates and blue links |

The palettes named after a website theme have its colours, so the PDF and the
site match. A new project starts with the palette of the theme it was created
with, and [`vitakit theme use`](../cli/theme.md) changes the palette along with the
theme while the two match:

```tex
\vitapalette{tundra}
```

To change just one colour, use `\definecolor` **after** the palette, or on its
own. Write six hexadecimal digits without the `#`:

```tex
\definecolor{vitalink}{HTML}{175A91}
```

| Colour | Used for | From the website's token |
|---|---|---|
| `vitaprimary` | Your name and the strong part of Folio’s line | `--color-primary` |
| `vitaheading` | Section headings | `--color-ink` |
| `vitalink` | URLs and internal links | `--color-primary` |
| `vitaink` | Body text | `--color-ink` |
| `vitamuted` | Position and affiliation, dates, notes | `--color-muted` |
| `vitarule` | Line below the header | `--color-faint`; the site's borders, `--color-pale`, are too light for a hairline on paper |

The palettes take the theme's colours as vitakit ships them: changing a
[token](../website/styling.md#tokens) in `main.css` does not reach the PDF. For
that, set the same colour with `\definecolor` here.

## The macros

Generated files use only a few [macros](./index.md#macros) of vitakit's
document class, so redefining those in `preamble.tex` changes how every entry
and heading is typeset, without touching anything vitakit writes:

```tex
% the title in small caps, the details on the next line
\renewcommand{\vitaentry}[3]{\item[#1]\textsc{#2}\par{\small #3}}
```

| Macro | Typesets |
|---|---|
| `\vitaentry{date}{title}{details}` | one entry: the date in the margin column, then title and details |
| `\vitanote{text}` | a further line of an entry |
| `\vitaheader` | name, position and contact line, and the [portrait](./index.md#portrait) if the document has one |
| `\vitasectiontitle{section}{Heading}` | a section's heading in every document that includes this preamble |

## Publication lists

A list grouped by status (or year, or any field) heads each group the way
biblatex heads a bibliography with `heading=subbibliography`, as a
`\subsection*`. The list's own heading, `\vitapublications[Publications]{all}`,
is a `\section`. To change the groups' headings, redefine that heading in
`preamble.tex`:

```tex
% the groups' headings (Published, Preprints, …) in italics
\defbibheading{subbibliography}[\refname]{\subsection*{\normalfont\itshape #1}}
```

Anything can go around `#1`: `\small`, `\itshape`, `\color{vitamuted}`, a
`\vspace`. Only the groups' headings change; a `\subsection` in your own prose
keeps its look. How each reference is formatted is the
[bibliography style](./bibliography.md)'s.

## Taking over the class

For changes the macros do not reach — the page layout, how sections are
headed, which packages are loaded — copy the class into your project:

::: code-group

```bash [pnpm]
pnpm vitakit eject vitakit-cv.cls   # -> cv-tex/vitakit-cv.cls
```

```bash [npm]
npx vitakit eject vitakit-cv.cls   # -> cv-tex/vitakit-cv.cls
```

:::

It is yours from then on, and every document uses it: later improvements to the
class in vitakit will not reach you. To change how one section's entries are
written, rather than how they look, change its [template](./templates.md).

## Characters

Under pdfLaTeX, the class uses the T1 font encoding and Latin Modern, so names
and places such as „Łódź" or „Győr" typeset. LuaLaTeX and XeLaTeX use Unicode
fonts of their own.

**Do not edit `cv-tex/generated/`.** Everything there — the section files, the
profile header and the copy of the class — is rewritten on every build. A file
of yours in `cv-tex/` always wins over the generated one: it comes first in the
LaTeX search path.
