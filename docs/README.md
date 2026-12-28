# vitakit documentation

Published at [vitakit.anja.codes](https://vitakit.anja.codes). Source of each
part:

| | |
|---|---|
| [Guide](./guide/concepts.md) | [tutorial](./guide/tutorial/index.md), [concepts](./guide/concepts.md), [how do I …?](./guide/how-do-i.md), [publishing](./guide/publishing.md), [privacy](./guide/privacy.md), [troubleshooting](./guide/troubleshooting.md) |
| [CLI](./cli/index.md) | the `vitakit` command |
| [Content](./content/index.md) | field types, built-in sections, profile and pages, publications, schemas |
| [Website](./website/index.md) | pages, sections, entries, styling, publications, components |
| [PDF](./pdf/index.md) | documents, variants, templates, styling, bibliography, building |

`pnpm docs:dev` serves the site locally; `pnpm docs:build` builds it, and
typechecks the TypeScript examples against the package.

The [live preview](../examples/preview/) at `/preview/` is a static Nuxt
site built alongside the docs. It uses the scaffold's pages with fictional
content and its own design switcher. `pnpm docs:dev` generates it once on
startup. To work on the preview itself with hot reload, run
`pnpm --filter ./examples/preview dev` from the repository root. To check a
project-site deployment, run `pnpm --filter ./docs build --base /vitakit/`.
