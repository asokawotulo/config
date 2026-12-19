#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
root=$PWD
version=$(defaults read "/Applications/T3 Code (Nightly).app/Contents/Info" CFBundleShortVersionString)
tag="v$version"
cache="$root/.build"
if [[ ! -d "$cache/.git" ]]; then
  git clone --depth 1 --branch "$tag" https://github.com/pingdotgg/t3code.git "$cache"
fi
if ! git -C "$cache" rev-parse --verify --quiet "refs/tags/$tag" >/dev/null; then
  git -C "$cache" fetch --depth 1 origin "refs/tags/$tag:refs/tags/$tag"
fi
# Keep local edits to the cache out of the build. Only apply the reviewed patches.
work=$(mktemp -d "$root/.work.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
git -C "$cache" archive "$tag" | tar -x -C "$work"
cd "$work"
# Isolate the upstream prepare hook from the parent config repository.
git init --quiet
git apply --no-index "$root"/patches/*.patch
pnpm --filter './apps/web...' --filter './packages/**...' install --frozen-lockfile
cd apps/web
node_modules/.bin/vp test run threadDetailsItems.test.ts contextWindow.test.ts
node_modules/.bin/vp build
test -s dist/index.html
mkdir -p "$root/dist"
# Publish the entry point last so T3 only reloads once the new assets are ready.
rsync -a --exclude=/index.html dist/ "$root/dist/"
cp dist/index.html "$root/.index.tmp"
mv "$root/.index.tmp" "$root/dist/index.html"
printf 'Ready for T3 Code %s in %s/dist\n' "$version" "$root"
