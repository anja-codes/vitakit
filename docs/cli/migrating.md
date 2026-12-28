# Updating vitakit

A new version of vitakit can change how a setting is written. Your content —
entries, pages, publications — keeps working; what may need changing is how a
page or a PDF uses vitakit. `vitakit migrate` makes those changes for you.

What changed in each version is in the [changelog](../changelog.md).

## Step by step

Commit your project first (or copy it), so that you can compare afterwards.

**1. Update the package.**

::: code-group

```bash [pnpm]
pnpm add @anja.codes/vitakit@latest
```

```bash [npm]
npm install @anja.codes/vitakit@latest
```

:::

**2. See what would change.** Nothing is written yet:

::: code-group

```bash [pnpm]
pnpm vitakit migrate --dry-run
```

```bash [npm]
npx vitakit migrate --dry-run
```

:::

Every change is shown as the lines it removes (`-`) and adds (`+`), file by
file, followed by notes: what now works differently, and what it could not
change for you.

**3. Make the changes.** Run it again without `--dry-run`; it asks before writing.

::: code-group

```bash [pnpm]
pnpm vitakit migrate
```

```bash [npm]
npx vitakit migrate
```

:::

**4. Do what it left for you.** Lines starting with **By hand** name a file, and
what to change in it — usually a file you wrote or copied yourself, which
`migrate` does not rewrite.

**5. Check.**

::: code-group

```bash [pnpm]
pnpm vitakit validate
```

```bash [npm]
npx vitakit validate
```

:::

`validate`, like every build, names anything that is still outdated, with the
file and line. Running `migrate` again is harmless: what is up to date stays as
it is.

## From vitakit 0.5

### The PDF

**Your CV keeps its original design**, even without running `migrate`. The
class still uses Plain unless you choose otherwise. New projects choose
[Folio](../pdf/styling.md#choosing-a-design) in `cv-tex/preamble.tex`.

For documents that load the shared preamble as in the scaffold, `migrate`
adds `\vitadesign{plain}` before your own styling, with examples of how to
change the colours. To try Folio, change `plain` to `folio`, rebuild the PDF
and check the page breaks. Change it back to undo.

The colours stay Plain's too. Once your site uses one of vitakit's themes,
`\vitapalette{basic}` or `\vitapalette{tundra}` below the design line gives the
PDF [the same colours](../pdf/styling.md#colours), and `vitakit theme use`
keeps them in step from then on.

Already chosen a design or palette? The preamble stays as it is. With an
unusual setup, leave it alone or put `\vitadesign{folio}` before your own
styling if your document uses the new class. If you have your own
`cv-tex/vitakit-cv.cls`, neither file is replaced. To get the new commands,
[update your copy](./eject.md) with `vitakit eject vitakit-cv.cls --force`
and compare it with the backup before reapplying your changes. Until then, the
build stops where a document or the preamble uses `\vitadesign` or
`\vitapalette`, and says so.

### The website

**What changed.** The website's design is a [theme](../website/styling.md#themes)
that vitakit ships — `basic` or `tundra` — and its header, menu and footer a
[layout](../website/styling.md#layouts) — `classic` or `centered`. The fonts and
the icons come with vitakit. The links in `content/profile.yml` can be
[icons](../content/profile-and-pages.md#links), and `<VitaProfile />` shows who
you are at the top of a page.

**What `migrate` does.** On the website, vitakit's credit is a
component now, `<VitaCredit />`, the fox and "Built with vitakit". If the
`footer` in `content/profile.yml` is still the credit the creator wrote, it
goes, and the credit takes its place: in your `app/layouts/default.vue`, the
line the creator wrote to show the footer becomes `<VitaCredit />`, and your
`main.css` gets the credit's rules at its end. If that line is not there
exactly — you changed it — `migrate` leaves the layout and the footer alone,
and says what to do by hand.

```
~ content/profile.yml   vitakit's credit is shown by the layout now, VitaCredit
  - # Inline Markdown, shown quietly at the bottom of every page.
  - footer: Built with [vitakit](https://vitakit.anja.codes/).
  + # Inline Markdown of your own, shown quietly at the bottom of every page,
  + # beside vitakit's credit. For example:
  + # footer: Last updated in December 2026.
```

A footer of your own stays, and `vitakit: { credit: false }` in
`nuxt.config.ts` keeps the credit from showing beside it; delete that line to
show both.

Nothing else changes by itself. Your `app/assets/css/main.css` and
`app/layouts/default.vue` were written into your project by the creator and
are yours; vitakit treats them as a theme and a layout of your own, as if
[ejected](./eject.md), and they win over its. `vitakit status` names them:
`Theme  your own, in app/assets/css/main.css`.

**If you want vitakit's**, one step at a time:

- **The theme.** Replace the styles in `main.css` with its import, and keep the
  rules you changed below it, where they win over the theme:

  ```css
  @import "tailwindcss";
  @import "@anja.codes/vitakit/themes/basic.css";

  /* your changes, e.g. */
  @theme {
    --color-primary: oklch(50% 0.15 30);
  }
  ```

  [Styling](../website/styling.md#tokens) lists the tokens a theme defines;
  `vitakit theme use tundra` changes the import later.

- **The layout.** Move `app/layouts/default.vue` out of `app/layouts/` — keep it
  until you no longer need it — and choose one:

  ::: code-group

  ```bash [pnpm]
  pnpm vitakit theme use --layout centered
  ```

  ```bash [npm]
  npx vitakit theme use --layout centered
  ```

  :::

  Without that line, the site uses `classic`. Both show your links as icons,
  and vitakit's credit in the footer.
  To keep a layout of your own and show the icons in it, add `<VitaSocials />`
  where they should be.

- **The links.** `{ label, url }` keeps working, and the PDF shows each link as
  before. A label is now optional: `- https://orcid.org/…` gets the ORCID icon
  on the website and shows the address in the PDF. `visibility: cv` keeps a
  link off the website, as for entries.

- **The profile.** The header of the scaffold's home page, written into your
  `app/pages/index.vue`, can become one line, `<VitaProfile />`. Your markup,
  `<VitaLinks>` included, keeps working as it is.

**What may look different.** Only what you switch, plus two details everywhere:
the problem banner while developing says "problems" rather than "content
problems", and every button shows the pointer cursor. vitakit now brings
`@nuxt/icon`, which registers an `<Icon>` component: a component of your own of
that name wins over it. If your project uses `@nuxt/icon` itself, list it after
`@anja.codes/vitakit/nuxt` in `modules` (see [icons](../website/components.md#icons)).

## From vitakit 0.3

**What changed.** An entry's fields are [typed by its section's
schema](../website/entries.md#types) on the website. In 0.3 they were all
`unknown`, so a component read them through `typeof` checks or casts to types
of its own.

**What `migrate` does.** A component that `vitakit customize --web` wrote is
typed for the sections it is shown with:

```
~ app/components/EducationSection.vue   its entries are typed by the schema of education
  - const props = defineProps<{ id?: string, entries?: Entry[], title?: string, where?: Where, limit?: number }>()
  + const props = defineProps<{ id: 'education', entries?: SectionEntries<'education'>, title?: string, where?: Where, limit?: number }>()
```

A component shown for several sections gets all of them,
`id: 'talks' | 'talks-public'`.

**By hand**, where `migrate` finds them:

- A component that is on no page with a literal `id`: type its `id` yourself.
- Casts of your own, such as `entry.thesis as Thesis`, keep working; `migrate`
  says where they are no longer needed. Without them,
  `entry.thesis.supervisor.url` reads as written.

**What may look different.** Nothing on the page. `pnpm check` may now fail
where a component reads a field its schema does not have, such as a misspelt
name: that line showed nothing before. The error names the field.

## From vitakit 0.2

**What changed.** In 0.2, a page chose its publications: `<VitaPublications
:groups="['preprint']" />`. Now that choice is a [publication
list](../content/publications.md#lists), declared once in
`content/publication-lists.yml`, and a page or a PDF only names the list. The
same list shows the same publications everywhere, and lists can do more: the
newest few, a selection by keyword, a year range, groups by year.

**What `migrate` does.** For a project scaffolded with 0.2 (shortened):

```
~ app/pages/publications.vue   VitaPublications shows all
  -     <VitaPublications class="mt-8" />
  +     <VitaPublications list="all" class="mt-8" />
~ cv-tex/cv.tex   shows the publication list all
  - \section{Publications}
  - \vitainput{publications}
  + \vitapublications[Publications]{all}
+ content/publication-lists.yml   declares all
    all:
      groupBy: status
```

Everything it changes:

| In 0.2 | Now |
|---|---|
| `<VitaPublications />` | `<VitaPublications list="all" />`, and the list `all: { groupBy: status }` |
| `<VitaPublications :groups="['preprint']" />` | `<VitaPublications list="preprint" />`, and a list of the preprints, grouped by status |
| `:headings="false"` | a list without groups: one list, newest first |
| `\section{Publications}` and `\vitainput{publications}` | `\vitapublications[Publications]{all}` |
| `publications: { groups: [...] }` in `cv-tex/<document>.yml` | a list, shown by that document's `\vitapublications` |
| `groups` and `defaultGroup` in `schemas/publications.ts` | `statuses` and `defaultStatus` |

The new lists are named after what they show (`all`, `preprint`,
`published-preprint`); rename one in `content/publication-lists.yml` and where it
is shown, if you like. Two things may look different afterwards, and `migrate`
says so where they apply:

- `:groups="['published', 'preprint']" :headings="false"` showed the published
  papers, then the preprints. The list is one list, newest first.
- In the PDF, publications come in the list's order, as on the website: newest
  first, and in the order of `publications.bib` within a year. biblatex sorted
  them by year and then author before, so two papers of the same year can swap.
  Each group is numbered from 1, as on the website, instead of continuing.
- `groups` in another order than the statuses showed the groups in that order. A
  list grouped by status shows them in the order of the statuses in
  `schemas/publications.ts`; reorder them there.

**New, if you like.** A new project shows its three newest publications on the
home page. To add that to yours:

::: code-group

```bash [pnpm]
pnpm vitakit add publication-list recent --limit 3 --page / --title "Recent publications"
```

```bash [npm]
npx vitakit add publication-list recent --limit 3 --page / --title "Recent publications"
```

:::

**By hand**, where `migrate` finds them:

- `usePublications()` in a page or component of your own: use
  `usePublicationList('all')` — or another list — instead.
- A copy of `VitaPublications.vue` (from `vitakit eject`): its props are now
  `list` and `title`. Compare it with vitakit's, or delete it to use vitakit's.
- A copy of the PDF template `cv-tex/templates/publications.eta`: vitakit's now
  prints one list, in its order. `vitakit customize publications --pdf --force`
  writes vitakit's, keeping yours next to it as a `.backup` to compare.
- The style of a list's heading, `<VitaPublications title>`, in
  `app/assets/css/main.css`. Your stylesheet is yours, so `migrate` does not
  change it; new projects have, after `.vita-publications__heading`:

  ```css
  .vita-publications__title {
    @apply text-xl font-semibold;
  }
  .vita-publications__title ~ .vita-publications__group .vita-publications__heading {
    @apply mt-4 text-base;
  }
  ```

  Without them, a list's heading is plain text, smaller than the headings of its
  groups.

**On the command line**, `vitakit explain cv --document` (and `--section`) is now
`vitakit explain document cv`, with the kind first as in `add`; a name alone
works as before.

## From vitakit 0.1

| 0.1 | now |
|---|---|
| `build:cv` script, `vitakit-build-cv` | `pdf` script, `vitakit pdf` |
| `--no-pdf` | `--tex-only` |
| `check:static` script, `vitakit-check` | `vitakit verify` |
| `vitakit list` | `vitakit eject --list` |
| `vitakit add <name>` | `vitakit add section <name>` |
| `vitakit eject <section>` (a schema) | `vitakit customize <section> --schema --copy` |
| `vitakit eject publications` | `vitakit customize publications` |
| `vitakit eject <section>.eta` | `vitakit customize <section> --pdf` |

In an existing project, change the scripts in `package.json` to
`"pdf": "vitakit pdf"` and
`"check": "pnpm typecheck && pnpm generate && vitakit verify"` (with npm:
`npm run typecheck && npm run generate && vitakit verify`).

In `content/`, nothing changes. In code of your own, a value of a **link**
field (an institution, a supervisor, `profile.affiliation`) is `{ label, url? }`;
read `.label` where 0.1 code read `.name`. A schema that imports `institution`
or `link` from `@anja.codes/vitakit` imports `linked` instead — see
[field types](../content/field-types.md#links).
