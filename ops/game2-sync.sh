#!/bin/bash
# Install outside the document root. Only the static build branch is fetched.
set -euo pipefail
umask 077
base=/home/vietnamv3412/.game2-release
web=/home/vietnamv3412/game2
cd "$base"
exec 9>sync.lock
flock -n 9 || exit 0
test -d "$web" && test ! -L "$web" || exit 1
export PATH=/usr/local/cpanel/3rdparty/lib/path-bin:/usr/local/bin:/usr/bin:/bin
export GIT_SSH_COMMAND="ssh -i $base/key -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=15 -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$base/known_hosts"
remote=ssh://git@ssh.github.com:443/cuong9000/tran-ma-quan.git
branch=refs/heads/game2-build
ref=$(git ls-remote --exit-code "$remote" "$branch" | cut -f1)
[[ $ref =~ ^[a-f0-9]{40}$ ]]
if [[ -f deployed && $(cat deployed) == "$ref" && -s "$web/index.html" && -s "$web/game2-version.txt" ]]; then exit 0; fi
test -d build.git || git init -q --bare build.git
git --git-dir=build.git fetch -q --no-tags --depth=1 "$remote" "$branch"
stage=$(mktemp -d "$base/stage.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
git --git-dir=build.git archive FETCH_HEAD | tar -x -C "$stage"
cd "$stage"
test -s index.html
test -d assets
[[ $(cat game2-version.txt) =~ ^[a-f0-9]{40}$ ]]
# Keep the hosting configuration and old hashed assets for open browser tabs.
while IFS= read -r -d '' file; do
  [[ -f $file && ! -L $file ]]
  [[ $file =~ ^(assets/)?[a-zA-Z0-9_-]+\.(css|js|webp|wav|png|svg)$ || $file == index.html || $file == game2-version.txt || $file == pixelfx-LICENSE.txt ]]
done < <(find . -mindepth 1 ! -type d -printf '%P\0')
test ! -L "$web/assets"
install -d -m 755 "$web/assets"
publish(){
  install -m 644 "$1" "$base/pending"
  mv -fT "$base/pending" "$web/$1"
}
for file in assets/* *; do
  case "$file" in assets|index.html|game2-version.txt) continue ;; esac
  publish "$file"
done
publish index.html
publish game2-version.txt
git --git-dir="$base/build.git" rev-parse FETCH_HEAD > "$base/deployed"
printf '%s deployed %s\n' "$(date -u +%FT%TZ)" "$(cat game2-version.txt)"
