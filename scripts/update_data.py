#!/usr/bin/env python3
"""Convierte las constantes de la Page de Grok Bot en data.json.

Uso:
  python3 scripts/update_data.py canvas_source.tsx [data.json]

El fichero de entrada es el código fuente de la Page (salida de ReadCanvas).
Se extrae el bloque de constantes (desde 'const UPDATED' hasta antes de
los componentes), se evalúa con Node >= 22.18 (quita los tipos TypeScript)
y se escribe un JSON con las mismas claves que las constantes.
"""
import json, re, subprocess, sys, tempfile, os

KEYS = ["UPDATED","NEXT_UPDATE","HERO","KEY_FACTS","SCENARIOS","ANCHORS","STEPS","LEGAL_NOTES",
        "COUNTRIES","CERT_NOTE","ROLLOUT","ROLLOUT_NOTE","STATEMENTS","NOT_SAID","SPAIN",
        "SPAIN_UNKNOWN","REQUIREMENTS","MY_CAR","EARLIER","LATER","WATCH","CONCLUSION","SOURCES"]

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = open(sys.argv[1], encoding="utf-8").read()
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "data.json")
    start = src.index("const UPDATED")
    m = re.search(r"^// =+\n// Componentes", src[start:], re.M)
    end = start + (m.start() if m else src.index("function Src", start))
    block = src[start:end]
    js = block + "\nconsole.log(JSON.stringify({" + ",".join(KEYS) + "}));\n"
    with tempfile.NamedTemporaryFile("w", suffix=".ts", delete=False, encoding="utf-8") as f:
        f.write(js); path = f.name
    try:
        res = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", path],
                             capture_output=True, text=True, check=True)
    finally:
        os.unlink(path)
    data = json.loads(res.stdout)
    missing = [k for k in KEYS if data.get(k) in (None, "", [], {})]
    if missing:
        sys.exit("Faltan claves: " + ", ".join(missing))
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2); f.write("\n")
    print("OK ->", out, "(%d claves)" % len(data))

main()
