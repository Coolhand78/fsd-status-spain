#!/usr/bin/env bash
# Regenera data.json desde el código fuente de la Page y lo sube a GitHub.
# Uso: scripts/refresh.sh /ruta/a/canvas_source.tsx
# Requiere la variable de entorno GITHUB_FSD_TOKEN (no se imprime nunca).
set -euo pipefail
SRC="${1:?Uso: refresh.sh canvas_source.tsx}"
cd "$(dirname "$0")/.."
python3 scripts/update_data.py "$SRC" data.json
git add data.json
if git diff --cached --quiet; then echo "Sin cambios en data.json"; exit 0; fi
git -c user.name="Viper" -c user.email="viper@users.noreply.github.com" commit -q -m "Actualiza datos $(TZ=Europe/Madrid date '+%Y-%m-%d %H:%M')"
git push -q "https://x-access-token:${GITHUB_FSD_TOKEN}@github.com/Coolhand78/fsd-status-spain.git" HEAD:main
echo "Publicado"
