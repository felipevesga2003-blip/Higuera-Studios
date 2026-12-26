#!/usr/bin/env bash
# Compila y publica la web de Higuera Studios en gh-pages (cuenta personal felipevesga2003-blip),
# conservando las vistas previas en v/. Usa el token de esa cuenta sin cambiar la cuenta activa de gh.
set -euo pipefail
cd "$(dirname "$0")/.."
npx astro build
TOKEN=$(gh auth token --user felipevesga2003-blip)
REMOTE="https://x-access-token:${TOKEN}@github.com/felipevesga2003-blip/Higuera-Studios.git"
TMP=$(mktemp -d)
if ! git clone -q --depth 1 --branch gh-pages "$REMOTE" "$TMP" 2>/dev/null; then
  # primera publicación: rama gh-pages nueva y vacía
  git -C "$TMP" init -q
  git -C "$TMP" checkout -q --orphan gh-pages
fi
find "$TMP" -mindepth 1 -maxdepth 1 ! -name .git ! -name v -exec rm -rf {} +
cp -r dist/. "$TMP/"
touch "$TMP/.nojekyll"
cd "$TMP"
git add -A
git -c user.name="$(git -C "$OLDPWD" config user.name)" -c user.email="$(git -C "$OLDPWD" config user.email)" commit -q -m "Publicar $(date '+%Y-%m-%d %H:%M')" || echo "sin cambios"
git push -q "$REMOTE" gh-pages
cd - >/dev/null
rm -rf "$TMP"
echo "Publicado: https://felipevesga2003-blip.github.io/Higuera-Studios/"
