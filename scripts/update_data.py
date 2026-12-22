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

# ---------------------------------------------------------------------
# Versión pública: sin datos personales ni referencias en primera persona
# o a «Muse». Se aplica en cada conversión, así que las actualizaciones
# diarias mantienen la web genérica aunque la Page cambie.
# ---------------------------------------------------------------------
def generic_my_car(data):
    old = {str(r.get("label", "")): r for r in data.get("MY_CAR", []) if isinstance(r, dict)}
    hw_req = next((r for r in data.get("REQUIREMENTS", []) if str(r.get("label", "")).lower() == "hardware"), {})
    out = [
        {"label": "Si tienes un Model 3 o Model Y con HW4",
         "value": "Los coches con HW4 (AI4) o posterior son los que podrán usar Tesla Assisted Driving. "
                  "Según Corriere della Sera (citado por TAD Tracker), los Model 3 fabricados desde finales de 2023 llevan HW4. "
                  "Puedes comprobar el hardware de tu coche en Controles › Software › Información adicional del vehículo.",
         "src": (old.get("Hardware") or {}).get("src") or ["tad"]},
        {"label": "Si tu coche tiene HW3",
         "value": "Los coches HW3 quedan fuera del despliegue actual. Hoy tienen “Tesla Assisted Driving Basic” y FSD v14 Lite no está en Europa, "
                  "así que no hay fecha para ellos.",
         "src": hw_req.get("src") or ["rdwnov", "rdw16", "ev"]},
    ]
    for lab in ("Hoy", "Cuándo"):
        if lab in old:
            out.append({"label": lab, "value": old[lab].get("value", ""), "src": old[lab].get("src", [])})
    return out

REPLACEMENTS = [
    (r"\s*Muse mencionaba también el 24 dic\.", ""),
    (r"proceden del informe de Muse y no las he verificado de forma independiente",
     "proceden de un informe de terceros y no están verificadas de forma independiente"),
    (r"\s*La fecha del 11 dic es la que da Muse; el artículo que encontré es del 12 dic\.",
     " El artículo que la recoge está fechado el 12 dic."),
    (r"no he encontrado", "no se ha encontrado"),
    (r"no las he verificado", "no están verificadas"),
]
# Frases sueltas en primera persona o con «Muse» que no tengan regla propia: se eliminan.
PERSONAL = re.compile(r"\b(Muse|encontré|he verificado|mi coche|mi Model|en mi caso|Highland)\b", re.I)

def clean_text(t):
    for pat, rep in REPLACEMENTS:
        t = re.sub(pat, rep, t)
    if PERSONAL.search(t):
        parts = re.split(r"(?<=\.)\s+", t)
        t = " ".join(p for p in parts if not PERSONAL.search(p))
    return t.strip()

def walk(x, keep=False):
    """Limpia los textos, pero no los identificadores de fuente (listas «src» ni claves)."""
    if isinstance(x, str):
        return x if keep or x.startswith("http") else clean_text(x)
    if isinstance(x, list):
        return [walk(i, keep) for i in x]
    if isinstance(x, dict):
        return {k: walk(v, keep or k == "src") for k, v in x.items()}
    return x

def sanitize(data):
    data["MY_CAR"] = generic_my_car(data)
    data = walk(data)
    # La fuente «muse» se cita como informe de terceros, sin nombrarla.
    muse = data.get("SOURCES", {}).get("muse")
    if isinstance(muse, dict):
        muse["title"] = "Informe de terceros sobre el despliegue del FSD en Europa y España"
        muse["site"] = "Informe de terceros"
    return data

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
    data = sanitize(data)
    missing = [k for k in KEYS if data.get(k) in (None, "", [], {})]
    if missing:
        sys.exit("Faltan claves: " + ", ".join(missing))
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2); f.write("\n")
    print("OK ->", out, "(%d claves)" % len(data))

main()
