# -*- coding: utf-8 -*-
"""Auditoría del banco: fracciones, enunciados genéricos, integridad de opciones, claves y duplicados."""
import json, re, collections, os, sys, unicodedata

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BANCO = os.path.join(RAIZ, "datos", "banco.json")
TAX = os.path.join(RAIZ, "datos", "taxonomia.json")

GENERICOS = [
    "Selecciona la opción que responde correctamente lo que plantea la situación.",
    "De acuerdo con la situación, ¿cuál de las opciones es la correcta?",
    "Elige la opción que completa correctamente lo planteado en la situación.",
    "¿Cuál de las opciones responde correctamente lo que se plantea en la situación?",
    "Selecciona, entre las opciones, la que responde correctamente lo que plantea la situación.",
]
UNIDADES = {"m", "s", "h", "kg", "g", "cm", "mm", "km", "min", "L", "mL", "K", "J", "W", "V", "A", "N", "Pa", "mol", "ºC", "°C", "km/h", "m/s", "g/mL", "t/ha", "ind/mL", "kPa/K", "J/(kg"}

def sinacento(s):
    s = unicodedata.normalize("NFD", s or "")
    return "".join(c for c in s if unicodedata.category(c) != "Mn").lower().strip()

def textos_de(s):
    """Devuelve [(ruta, texto)] de todos los campos visibles de la situación."""
    out = [("contexto", s.get("contexto") or ""), ("titulo", s.get("titulo") or "")]
    if s.get("recurso"):
        out.append(("recurso.contenido", s["recurso"].get("contenido") or ""))
        out.append(("recurso.pie", s["recurso"].get("pie") or ""))
    for i, p in enumerate(s.get("preguntas", []), 1):
        out.append(("p%d.enunciado" % i, p.get("enunciado") or ""))
        out.append(("p%d.justificacion" % i, p.get("justificacion") or ""))
        for l, v in (p.get("opciones") or {}).items():
            out.append(("p%d.opcion_%s" % (i, l), v or ""))
        for l, v in (p.get("distractores") or {}).items():
            out.append(("p%d.distractor_%s" % (i, l), v or ""))
    return out

def auditar():
    banco = json.load(open(BANCO))
    tax = json.load(open(TAX))
    pruebas = {p["id"]: p for p in tax["pruebas"]}
    hallazgos = collections.defaultdict(list)

    for s in banco["situaciones"]:
        sid = s["id"]
        textos = textos_de(s)
        # ---------- A. fracciones ----------
        for ruta, t in textos:
            if not isinstance(t, str) or "frac" not in t:
                continue
            for m in re.finditer(r"\\frac", t):
                resto = t[m.start():]
                # llaves balanceadas y contenido no vacío
                mm = re.match(r"\\frac\{([^{}]*)\}\{([^{}]*)\}", resto)
                if not mm:
                    hallazgos["A1 \\frac mal formado"].append((sid, ruta, resto[:60]))
                elif not mm.group(1).strip() or not mm.group(2).strip():
                    hallazgos["A2 \\frac vacío"].append((sid, ruta, resto[:60]))
            # fracciones numéricas sin convertir
            for m in re.finditer(r"(?<![\w/\\])(\d{1,4})\s*/\s*(\d{1,4})(?![\w/])", t):
                if len(m.group(1)) == 4 and len(m.group(2)) == 4:
                    continue
                hallazgos["A3 fracción sin construir"].append((sid, ruta, m.group(0)))
            # fracciones dentro de unidades
            for m in re.finditer(r"\\frac\{([^{}]+)\}\{([^{}]+)\}", t):
                num, den = m.group(1).strip(), m.group(2).strip()
                if (num + "/" + den) in UNIDADES or (num in UNIDADES and den in UNIDADES):
                    hallazgos["A4 fracción en unidad"].append((sid, ruta, m.group(0)))
        # ---------- B. enunciados genéricos ----------
        for i, p in enumerate(s.get("preguntas", []), 1):
            e = (p.get("enunciado") or "").strip()
            es_ingles = (p.get("prueba") or s.get("prueba")) == "ingles"
            if e in GENERICOS:
                hallazgos["B1 enunciado genérico"].append((sid, "p%d" % i, e[:60]))
            if len(e) < 25 and not es_ingles:
                hallazgos["B2 enunciado muy corto"].append((sid, "p%d" % i, e))
            if e and e[0].islower() and not es_ingles:
                hallazgos["B3 enunciado empieza en minúscula"].append((sid, "p%d" % i, e[:50]))
            if sinacento(e) == sinacento(s.get("contexto") or ""):
                hallazgos["B4 enunciado igual al contexto"].append((sid, "p%d" % i, ""))
            if e and not re.search(r"[?:]$", e) and len(e) > 200 and not es_ingles:
                hallazgos["B5 enunciado largo sin cierre de pregunta"].append((sid, "p%d" % i, e[-40:]))
            if re.search(r"(?:(?<=^)|(?<=\s))[ABCD]\.\s", e):
                hallazgos["B6 opciones incrustadas en el enunciado"].append((sid, "p%d" % i, e[:90]))
            if re.search(r"dm2\s+dm2|\b(Figura|Tabla)\b\s*\d?\s*(?=[A-Z][a-z]?\s+[A-Z])", e):
                hallazgos["B7 rótulos de figura en el enunciado"].append((sid, "p%d" % i, e[:90]))
        # ---------- C. integridad ----------
        if len(s.get("contexto") or "") < 90:
            hallazgos["C1 contexto corto"].append((sid, "", "%d car." % len(s.get("contexto") or "")))
        for i, p in enumerate(s.get("preguntas", []), 1):
            ops = p.get("opciones") or {}
            letras = sorted(ops)
            esperadas = {3: ["A", "B", "C"], 4: ["A", "B", "C", "D"]}.get(len(letras))
            if letras != esperadas:
                hallazgos["C2 opciones incompletas"].append((sid, "p%d" % i, "".join(letras)))
            vals = [v.strip() for v in ops.values() if isinstance(v, str)]
            if len(vals) >= 2 and len(set(vals)) < len(vals):
                hallazgos["C3 opciones repetidas"].append((sid, "p%d" % i, ""))
            if any(not v for v in vals):
                hallazgos["C4 opción vacía"].append((sid, "p%d" % i, ""))
            if p.get("clave") not in ops:
                hallazgos["C5 clave fuera de las opciones"].append((sid, "p%d" % i, str(p.get("clave"))))
            if len(p.get("justificacion") or "") < 20:
                hallazgos["C6 justificación corta"].append((sid, "p%d" % i, ""))
            img = p.get("imagen") or {}
            if img.get("datos") and not os.path.exists(os.path.join(RAIZ, img["datos"])):
                hallazgos["C7 imagen inexistente"].append((sid, "p%d" % i, img["datos"]))
        # ---------- D. duplicados ----------
        for i, p in enumerate(s.get("preguntas", []), 1):
            pass
    # duplicados de enunciado en todo el banco
    vistos = collections.defaultdict(list)
    for s in banco["situaciones"]:
        for i, p in enumerate(s.get("preguntas", []), 1):
            e = sinacento(p.get("enunciado") or "")
            if len(e) > 40 and e not in [sinacento(g) for g in GENERICOS]:
                vistos[e].append("%s/p%d" % (s["id"], i))
    for e, donde in vistos.items():
        if len(donde) > 1:
            hallazgos["D1 enunciado duplicado"].append((donde[0], "", "%d veces: %s" % (len(donde), ", ".join(donde[1:3]))))
    # duplicados con la misma situación (enunciado + contexto) pero estímulo distinto
    grupos = collections.defaultdict(list)
    for s in banco["situaciones"]:
        for i, p in enumerate(s.get("preguntas", []), 1):
            grupos[(sinacento(p.get("enunciado") or ""), sinacento(s.get("contexto") or ""))].append(s["id"])
    iguales = [v for v in grupos.values() if len(v) > 1]
    if iguales:
        hallazgos["D2 mismo ítem con estímulo distinto (informativo)"].append(
            (iguales[0][0], "", "%d grupos; ejemplo: %s" % (len(iguales), ", ".join(iguales[0][:3]))))

    print("situaciones auditadas:", len(banco["situaciones"]), "| preguntas:", sum(len(s["preguntas"]) for s in banco["situaciones"]))
    total = 0
    for k in sorted(hallazgos):
        v = hallazgos[k]
        total += len(v)
        print("\n%s: %d" % (k, len(v)))
        for x in v[:8]:
            print("    ", x)
        if len(v) > 8:
            print("     ... (%d más)" % (len(v) - 8))
    print("\nTOTAL DE HALLAZGOS:", total)
    return hallazgos

if __name__ == "__main__":
    auditar()
