# vitakit documentation

[Stable](https://vitakit.anja.codes/) follows the version installed by default
from npm. [Development](https://vitakit.anja.codes/dev/) follows `main` and
may describe features that have not been released. Use the version menu to
switch between the two sites.

Source of each part:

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

The preview discovers every packaged `themes/*.css` and `runtime/layouts/*.vue`
using the same names and defaults as the CLI. After adding a design, run
`pnpm build` and restart the preview. No registration is needed. The picker
uses each theme's `--color-ink`, `--color-primary` and `--color-paper` for its
swatch. For a custom layout thumbnail, optionally add an SVG path to `diagrams`
in [DesignPicker.vue](../examples/preview/app/components/DesignPicker.vue).

## Publishing the two channels

The [Docs workflow](../.github/workflows/docs.yml) runs on pushes to `main`
and again after the Release workflow succeeds. It builds the Git tag matching
both npm `latest` versions in a temporary worktree, then builds `main` under
`/dev/`. GitHub Pages receives **one artifact**. A GitHub Release is not required.

After a stable release, Docs waits for both npm `latest` tags to match the
release (up to 16 checks, 20 seconds apart). Prereleases use `next` and do
not change stable. If the checks or either build fail, the existing site stays
online. Rerun Docs on `main` once both npm versions are current.

Each build uses its own lockfile, package types and local search index. Only
stable publishes a sitemap. The live preview belongs to its channel: for
example, `/dev/preview/` shows the designs on `main`. Releases before the
preview was introduced have no preview.

To check the deployment locally, from a checkout with the release tags:

```sh
bash docs/scripts/build-pages.sh "$(mktemp -d)/site"
```

Use a fresh absolute output directory. An optional second argument such as
`/vitakit` simulates a project site. The current checkout stands in for `main`;
this command does not deploy anything.
