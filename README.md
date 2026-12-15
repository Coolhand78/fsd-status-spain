# Seguimiento personal: ¿Cuándo llega Tesla Assisted Driving a España?

Web estática (sin framework ni paso de compilación) que refleja la Page de Grok Bot del mismo nombre.
Es un proyecto personal e independiente; no es una web oficial de Tesla ni está afiliada a Tesla, Inc.

**Web publicada:** https://coolhand78.github.io/fsd-status-spain/

## Cómo funciona

- `index.html`, `style.css` y `app.js` descargan `data.json` al abrir la página y dibujan las 12 secciones
  (resumen, datos clave, escenarios, anclas, pasos, países, declaraciones, España, requisitos, qué mueve la fecha,
  investigación abierta y conclusión) más la lista de fuentes.
- Modo claro y oscuro (automático, con botón manual) y diseño pensado para el móvil.
- Los textos que contienen «sin confirmar», «estimación», «sin publicar», etc. se marcan con una etiqueta.
- **Para actualizar la web solo hay que sustituir `data.json`.** El esquema son las constantes de la Page:
  `UPDATED, NEXT_UPDATE, HERO, KEY_FACTS, SCENARIOS, ANCHORS, STEPS, LEGAL_NOTES, COUNTRIES, CERT_NOTE, ROLLOUT,
  ROLLOUT_NOTE, STATEMENTS, NOT_SAID, SPAIN, SPAIN_UNKNOWN, REQUIREMENTS, MY_CAR, EARLIER, LATER, WATCH, CONCLUSION, SOURCES`.

## Actualización diaria

1. Leer la Page con ReadCanvas y guardar el código fuente en un fichero, por ejemplo `/tmp/canvas_source.tsx`.
2. Ejecutar:

```bash
scripts/refresh.sh /tmp/canvas_source.tsx
```

Esto convierte las constantes en `data.json` (`scripts/update_data.py`, necesita Python 3 y Node 22.18 o superior),
hace commit solo si hay cambios y sube a `main` con `GITHUB_FSD_TOKEN`. GitHub Pages republica en uno o dos minutos.

Solo conversión, sin subir: `python3 scripts/update_data.py /tmp/canvas_source.tsx data.json`.

## Prueba local

```bash
python3 -m http.server 8000   # y abrir http://localhost:8000
python3 scripts/check.py      # opcional: Playwright, errores de JS y capturas
```
