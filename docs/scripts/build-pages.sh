#!/usr/bin/env bash
# Run from the repository root with Git tags available. Both versions need
# their own dependencies and dist/ for Twoslash and the static Nuxt preview.
set -euo pipefail

site=${1:?expected a fresh absolute output directory}
base=${2:-}
if [[ $site != /* || -e $site ]]; then
  echo "Refusing to overwrite an existing or relative directory: $site" >&2
  exit 1
fi

# A pushed tag can still be building (or have failed); a GitHub Release is
# optional. Only promote versions that both default npm installs deliver.
version=$(npm view @anja.codes/vitakit dist-tags.latest --workspaces=false)
creator=$(npm view @anja.codes/create-vitakit dist-tags.latest --workspaces=false)
if [[ ! $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ || $version != "$creator" ]]; then
  echo "No common stable npm release: vitakit=$version, create-vitakit=$creator" >&2
  exit 1
fi

release=$(mktemp -d)
git worktree add --detach "$release" "refs/tags/v$version"
trap 'git worktree remove --force "$release"' EXIT

build() (
  echo "Building $1 from $(git rev-parse --short HEAD) at $2"
  pnpm install --frozen-lockfile
  pnpm build
  VITE_DOCS_CHANNEL=$1 VITE_DOCS_STABLE=$version pnpm --filter ./docs build --base "$2" --outDir "$3"
)

(
  cd "$release"
  node scripts/release.mjs check "v$version"
  # v0.5.0 predates the channel switch. Add only its link, in this disposable
  # checkout, without borrowing unreleased pages or the new theme from main.
  if [[ $version == 0.5.0 ]]; then
    sed -i '/{ text: "Changelog", link: "\/changelog" }/i\          { text: "Development (main)", link: "/dev/", target: "_self" },' docs/.vitepress/config.ts
  fi
  build stable "$base/" "$site"
)
build dev "$base/dev/" "$site/dev"

# Catch a missing switch, a wrong base or accidental indexing before publishing.
grep -Fq "href=\"$base/dev/\"" "$site/index.html"
grep -Fq "Stable (v$version)" "$site/dev/index.html"
grep -Fq 'name="robots" content="noindex"' "$site/dev/index.html"
grep -Fq "href=\"$base/dev/preview/\"" "$site/dev/index.html"
test -f "$site/dev/preview/index.html"
test -f "$site/sitemap.xml"
test ! -e "$site/dev/sitemap.xml"
