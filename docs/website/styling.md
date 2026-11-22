# Styling

The design of the website is one file, `app/assets/css/main.css`, using
[Tailwind CSS](https://tailwindcss.com). vitakit's components only provide
structure and class names; how they look is decided there.

`app/assets/css/main.css` starts with design tokens:

```css
@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-serif: "Lora", ui-serif, Georgia, serif;
  --color-primary: oklch(48% 0.13 250);
  --color-ink: var(--color-neutral-900);
  --color-muted: var(--color-neutral-600);
  /* … */
}
```

The layout, the pages and the rules below use only these tokens for colour and
width: change a token, and everything using it follows. Tailwind turns each into
utilities, so `--color-muted` gives `text-muted`, `bg-muted` and `border-muted`,
and `--container-content` gives `max-w-content`.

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
| `--container-content` | `max-w-content` | the width of the header, the content and the footer |
| `--font-sans` | `font-sans` | the default text font |
| `--font-serif` | `font-serif` | elements using `font-serif`; the scaffold does not use it by default |

When you add markup of your own, use these utilities rather than fixed colours
such as `text-neutral-600`, so it follows the tokens too. Projects created
with an earlier vitakit have only the font and `--color-primary` tokens: their
files keep working unchanged.

Below that, the same file styles the classes vitakit components emit. They are yours
to restyle; the components only provide structure.

| Class | Element |
|---|---|
| `vita-entry`, `vita-entry__date`, `vita-entry__title`, `vita-entry__meta`, `vita-entry__note` | one row of a section |
| `vita-section` | the list wrapping entries |
| `vita-date`, `vita-links` | a formatted date, a row of links |
| `vita-publications__title`, `vita-publications__group`, `vita-publications__heading`, `vita-bib`, `vita-badge` | a [publication list](./publications.md#classes) |
| `vita-prose` | rendered Markdown |
| `vita-issues` | the development-only problem banner |

`vita-section-group`, `vita-section-group__title` and `vita-section-group__subtitle`
are the section with its heading, as `<VitaSection title>` and grouped lists
write them.

The page layout — header, menu, footer — is `app/layouts/default.vue`, and each
page is a file in `app/pages/`: change the markup there directly.

## Fonts

The scaffold loads its fonts with `@nuxt/fonts`, which finds the families named
in the CSS and serves them from your site. Change `--font-sans` to another
family and it is loaded the same way.
