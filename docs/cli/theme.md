# theme

::: code-group

```bash [pnpm]
pnpm vitakit theme                          # the themes and layouts there are
pnpm vitakit theme use tundra               # how the site looks
pnpm vitakit theme use --layout classic     # where things are
```

```bash [npm]
npx vitakit theme                          # the themes and layouts there are
npx vitakit theme use tundra               # how the site looks
npx vitakit theme use --layout classic     # where things are
```

:::

A **theme** is how the site looks: colours, fonts, the styles of vitakit's
classes. A **layout** is where things are: the header, the menu, the footer.
Any theme works with any layout; see [styling](../website/styling.md) for what
each one looks like.

`vitakit theme` lists them, with what each looks like, and marks the ones the
site uses. `--json` prints the same as data.

`vitakit theme use <name>` changes the theme's import in
`app/assets/css/main.css`, and `--layout <name>` sets `vitakit.layout` in
`nuxt.config.ts`; both at once work too. As every command that writes, it shows
the change first and asks (`--yes` does not, `--dry-run` only shows it). Your
changes below the theme's import stay, and keep working with every theme. While
`pnpm dev` runs, the site follows by itself.

The PDF follows too: where `cv-tex/preamble.tex` chooses the palette of the
theme the site uses, say `\vitapalette{basic}`, `theme use tundra` changes it
to `\vitapalette{tundra}`, the PDF's [colours](../pdf/styling.md#colours) of
that theme. A preamble with a palette of its own, or none, keeps it; the command
says how to get the theme's.

When it cannot change a file for you, it says why and what to write:

| The project has | `theme use` |
|---|---|
| its own copy of a theme, from [`eject theme`](./eject.md) | asks for `--force`, then imports vitakit's theme instead; your copy stays, for you to compare or delete |
| styles of its own in `main.css`, from before vitakit shipped themes | changes nothing, and says which import to put in place of those styles |
| its own `app/layouts/default.vue` | sets the layout, and says that yours wins until you move it away |
| a `nuxt.config.ts` it cannot change safely, such as `layout: process.env.LAYOUT` | prints the line to set by hand |
| a `cv-tex/preamble.tex` with another palette than the site's theme, or none | leaves the PDF's colours alone, and says which `\vitapalette` gives it the theme's |

A new project can start with a theme and a layout of its choice, and its PDF
with the theme's palette:

::: code-group

```bash [pnpm]
pnpm create @anja.codes/vitakit my-site --theme tundra --layout classic
```

```bash [npm]
npm create @anja.codes/vitakit my-site -- --theme tundra --layout classic
```

:::
