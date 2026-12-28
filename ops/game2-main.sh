#!/bin/bash
set -euo pipefail
umask 077
base=/home/vietnamv3412/.game2-release
web=/home/vietnamv3412/game2
cd "$base"
exec 9>main.lock
flock -n 9 || exit 0
export PATH=/opt/alt/alt-nodejs24/root/usr/bin:/usr/local/cpanel/3rdparty/lib/path-bin:/usr/local/bin:/usr/bin:/bin
export UV_THREADPOOL_SIZE=2 RAYON_NUM_THREADS=2 TOKIO_WORKER_THREADS=2 GOMAXPROCS=2 NODE_OPTIONS="--v8-pool-size=1 --max-old-space-size=768"
export GIT_SSH_COMMAND="ssh -i $base/key -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=15 -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$base/known_hosts"
remote=ssh://git@ssh.github.com:443/cuong9000/tran-ma-quan.git
trap 'echo "$(date -u +%FT%TZ) failed at line $LINENO" >&2' ERR
[[ -d $web && ! -L $web && ! -L $web/assets ]]
cd source
[[ $(git remote get-url origin) == "$remote" ]]
ref=$(git ls-remote --exit-code origin refs/heads/main | cut -f1)
[[ $ref =~ ^[0-9a-f]{40}$ ]]
if [[ -s $web/index.html && -f $web/game2-version.txt && $(cat "$web/game2-version.txt") == "$ref" ]]; then
  echo "$(date -u +%FT%TZ) current $ref" > "$base/status"
  exit 0
fi
echo "$(date -u +%FT%TZ) building $ref"
git fetch --depth=1 --no-tags origin main
[[ $(git rev-parse FETCH_HEAD) == "$ref" ]]
git checkout --detach "$ref"
timeout -k 5 120 npm ci --ignore-scripts --no-audit --no-fund
timeout -k 5 65 node_modules/.bin/vitest run --pool=threads --dir src --maxWorkers=1
timeout -k 5 65 node_modules/.bin/tsc --noEmit
timeout -k 5 65 node_modules/.bin/vite build
[[ $(git ls-remote --exit-code origin refs/heads/main | cut -f1) == "$ref" ]]
cd dist
[[ -s index.html && -d assets && ! -L assets ]]
printf '%s\n' "$ref" > game2-version.txt
for f in assets/* *; do
  [[ $f == assets ]] && continue
  [[ -f $f && ! -L $f ]]
  [[ $f =~ ^(assets/)?[a-zA-Z0-9_-]+\.(css|js|webp|wav|png|svg)$ || $f == index.html || $f == game2-version.txt ]]
done
install -d -m 755 "$web/assets"
publish(){
  install -m 644 "$1" "$base/pending"
  mv -fT "$base/pending" "$web/$1"
}
for f in assets/* *; do
  case "$f" in assets|index.html|game2-version.txt) continue ;; esac
  publish "$f"
done
publish index.html
publish game2-version.txt
echo "$(date -u +%FT%TZ) deployed $ref" | tee "$base/status"
