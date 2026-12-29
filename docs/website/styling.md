# Styling

<script setup>
import { withBase } from 'vitepress'
</script>

<a :href="withBase('/preview/')" target="_self">Try the live preview</a>.
Open **Try designs** to switch themes and layouts on a fictional researcher's
site. Browse the CV, research and publications with your choice, or copy
the command under **Use this design on my site**.

The website's design is a **theme**, a stylesheet vitakit ships, written with
[Tailwind CSS](https://tailwindcss.com). Your `app/assets/css/main.css` imports it,
and everything you change goes below that import:

```css
@import "tailwindcss";
@import "@anja.codes/vitakit/themes/basic.css";

/* your changes */
@theme {
  --color-primary: oklch(50% 0.15 30);
}
```

vitakit's components only provide structure and class names; the theme decides
how they look, and your rules, coming after it, win. When vitakit improves the
theme, an update brings that to your site, along with what you changed.

## Themes

| Theme | Looks |
|---|---|
| `basic` | quiet and readable: Inter, dark grey on white, blue links |
| `tundra` | icy blues: a dark header, the profile on a band of ice, the name and headings in Fjord One, text in Source Sans 3, mulberry links, a steel bar under headings |

To use another theme, change its name in the import, or let
[`vitakit theme use <name>`](../cli/theme.md) do it; `vitakit theme` lists the
themes your installed vitakit has. Every theme defines the same
[tokens](#tokens) and styles the same [classes](#classes), so your changes
below the import keep working with any of them.

The PDF has a [palette](../pdf/styling.md#colours) of the same name for every
theme, in its colours; `vitakit theme use` switches it along with the theme.

## Tokens

The theme starts with design tokens. The layout, the pages and the theme's rules
use only these for colour and width: change a token below the import, and
everything using it follows. Tailwind turns each into utilities, so
`--color-muted` gives `text-muted`, `bg-muted` and `border-muted`, and
`--container-content` gives `max-w-content`.

| Token | Utility | What it colours or sizes |
|---|---|---|
| `--color-primary` | `text-primary` | links |
| `--color-ink` | `text-ink` | body text |
| `--color-muted` | `text-muted` | secondary text: entry details, notes, subtitles, the footer |
| `--color-subtle` | `text-subtle` | dates, figure captions |
| `--color-faint` | `text-faint` | the least important text, such as the footer credit |
| `--color-paper` | `bg-paper` | the page and the mobile menu |
| `--color-paper-muted` | `bg-paper-muted` | code, badges, hovered menu items |
| `--color-paper-hover` | `bg-paper-hover` | hovered badges |
| `--color-overlay` | `bg-overlay` | behind the open mobile menu |
| `--color-pale` | `border-pale` | borders: header, footer, tables, quotes |
| `--color-pale-subtle` | `divide-pale-subtle` | dividers between entries |
| `--color-header` | `bg-header` | the bar at the top of every page |
| `--color-header-ink` | `text-header-ink` | the site's name, the menu and its icons in that bar |
| `--container-content` | `max-w-content` | the width of the page, and of the header and footer in `classic` |
| `--container-wide` | `max-w-wide` | the width of the header in `centered`, wider than the page |
| `--font-sans` | `font-sans` | the default text font |
| `--font-serif` | `font-serif` | elements using `font-serif`: the system's serif in `basic`, Fjord One in `tundra` |
| `--font-display` | `font-display` | the name, in the header and the profile: Inter in `basic`; in `tundra` Fjord One, for every heading too |

When you add markup of your own, use these utilities rather than fixed colours
such as `text-neutral-600`, so it follows the tokens too.

## Classes

The theme styles the classes vitakit's components write. Restyle any of them
below the import:

```css
.vita-entry__title {
  @apply font-semibold;
}
```

| Class | Element |
|---|---|
| `vita-entry`, `vita-entry__date`, `vita-entry__title`, `vita-entry__meta`, `vita-entry__note` | one row of a section |
| `vita-section` | the list wrapping entries |
| `vita-date`, `vita-links` | a formatted date, a row of links |
| `vita-profile`, `vita-profile__avatar`, `vita-profile__name`, `vita-profile__role` (with `vita-profile__title`, `vita-profile__separator`, `vita-profile__affiliation`), `vita-profile__email` | who you are, at the top of the home page |
| `vita-socials`, `vita-socials__link`, `vita-socials__name` | the profile's links as icons; the names are only for screen readers unless you show them |
| `vita-icon` | an icon, in the colour and at the size of its text |
| `vita-credit`, `vita-credit__logo`, `vita-credit__text` | vitakit's credit in the footer: the fox, and "Built with vitakit" |
| `vita-site-name` | the site's name in the layout: its header and its menu |
| `vita-header` | the layout's header, e.g. `.vita-header .vita-socials__link` for the links in it |
| `vita-layout-classic`, `vita-layout-centered` | the whole page, in that layout: what to arrange differently in it |
| `vita-publications__title`, `vita-publications__group`, `vita-publications__heading`, `vita-bib`, `vita-badge` | a [publication list](./publications.md#classes) |
| `vita-prose` | rendered Markdown |
| `vita-issues` | the development-only problem banner |

`vita-section-group`, `vita-section-group__title` and `vita-section-group__subtitle`
are the section with its heading, as `<VitaSection title>` and grouped lists
write them.

## Taking the theme over

To change the theme wholesale rather than rule by rule, copy it into your
project:

::: code-group

```bash [pnpm]
pnpm vitakit eject theme   # -> app/assets/css/theme.css
```

```bash [npm]
npx vitakit eject theme   # -> app/assets/css/theme.css
```

:::

`main.css` then imports `./theme.css` instead, and your changes below it keep
working. The copy is yours: later improvements to vitakit's theme will not
reach it. Keep its line `@import "@anja.codes/vitakit/runtime/sources.css";`,
which lets Tailwind see the classes in vitakit's layout.

Projects created before vitakit shipped its theme have the styles in `main.css`
itself, as if ejected. They keep working unchanged; to use vitakit's theme
instead, replace those styles with the import above.

## Layouts

The header, the menu and the footer of every page are a **layout**, chosen in
`nuxt.config.ts`, by hand or with
[`vitakit theme use --layout <name>`](../cli/theme.md):

```ts
export default defineNuxtConfig({
  vitakit: { layout: 'classic' },
})
```

| Layout | Looks |
|---|---|
| `classic` | name and menu in a header above the page; a footer with your [links](../content/profile-and-pages.md#links) as icons; on small screens the menu opens from the side |
| `centered` | the name in the middle of the header, the menu to its left and your links as icons to its right; the profile centred, the portrait beside a large name; the footer centred; on small screens the menu, with the links, opens from the side |

Without `layout`, the site uses `classic`. While `pnpm dev` runs, saving
`nuxt.config.ts` restarts it by itself, so reload the page to see the new
layout. A name that does not exist fails the build; while developing, the site
keeps `classic` meanwhile and the problem banner names the layouts there are.

Layouts use only the [tokens](#tokens), so every layout follows every theme. To
change a layout's markup, copy it into your project:

::: code-group

```bash [pnpm]
pnpm vitakit eject layout   # -> app/layouts/default.vue
```

```bash [npm]
npx vitakit eject layout   # -> app/layouts/default.vue
```

:::

An `app/layouts/default.vue` of your own always wins over vitakit's; projects
created before vitakit shipped its layout have one. Each page is a file in
`app/pages/`: change the markup there directly. `vitakit status` shows which
theme and which layout the site uses.

## Fonts

Each theme brings its fonts with it — `basic` sets text in
[Inter](https://rsms.me/inter/), `tundra` in
[Source Sans 3](https://fonts.google.com/specimen/Source+Sans+3) with the name in
[Fjord One](https://fonts.google.com/specimen/Fjord+One). They are part of
vitakit and served from your site: neither a visitor's browser nor the build
fetches a font from anywhere, and a page loads only the character sets it uses.
In CSS they are called `"Inter"`, `"Source Sans"` and `"Fjord One"`, e.g. to use
`tundra`'s name font in `basic`: `--font-display: "Fjord One", serif;` below the
import, with `@import "@anja.codes/vitakit/themes/fonts/fjord-one.css";` above it.

To use another family, name it below the theme's import:

```css
@theme {
  --font-sans: "Source Sans 3", ui-sans-serif, system-ui, sans-serif;
}
```

The scaffold's `@nuxt/fonts` finds it and serves it from your site, too; it
downloads it from a font provider when the site is built.
