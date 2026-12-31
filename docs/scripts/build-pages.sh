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
# Immediately after publishing, both lookups can still agree on the OLD
# version. Wait for the triggering stable tag, not main's package.json.
# Prereleases publish under `next` and must not move stable.
expected=
attempts=1
if [[ ${RELEASE_TAG:-} =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  expected=${RELEASE_TAG#v}
  attempts=16
fi

latest() {
  npm view "@anja.codes/$1" dist-tags.latest --workspaces=false --prefer-online --fetch-retries=0 --fetch-timeout=10000
}

for ((i = 1; i <= attempts; i++)); do
  version=$(latest vitakit) || version=unavailable
  creator=$(latest create-vitakit) || creator=unavailable
  if [[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && $version == "$creator" && ( -z $expected || $version == "$expected" ) ]]; then
    break
  fi
  echo "npm latest ($i/$attempts): vitakit=$version, create-vitakit=$creator; expected ${expected:-a common stable version}" >&2
  if (( i == attempts )); then
    echo "Not deploying. Rerun Docs on main once both npm versions are current." >&2
    exit 1
  fi
  sleep 20
done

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
