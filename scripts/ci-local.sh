#!/usr/bin/env sh
# Réplica local de la CI. No instala nada: el repositorio no tiene dependencias.
set -eu
cd "$(dirname "$0")/.."
node scripts/check-syntax.mjs
node scripts/check-local-only.mjs
node scripts/make-icons.mjs --check
node --test
node scripts/build-modalities.mjs
node scripts/check-packages.mjs
echo "CI local: verde"
