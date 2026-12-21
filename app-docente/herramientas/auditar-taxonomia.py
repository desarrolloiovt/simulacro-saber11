#!/usr/bin/env python3
"""Audita que cada pregunta tenga competencia, afirmación, evidencia, categoría y
contenido coherentes con la taxonomía ICFES que usa la app."""
import json, io, collections, sys

L = "/media/iovalenciat/Datos5/01-Apps/App Prueba Saber"
tax = json.load(io.open(L + "/datos/taxonomia.json", encoding="utf-8"))
banco = json.load(io.open(L + "/datos/banco.json", encoding="utf-8"))

PRUEBAS = {p["id"]: p for p in tax["pruebas"]}

def mapa_taxonomia(pid):
    """Devuelve conjuntos válidos por prueba."""
    p = PRUEBAS.get(pid)
    if not p: return None
    comps = {}
    for c in p.get("competencias", []):
        evs = {}
        for a in c.get("afirmaciones", []):
            for e in a.get("evidencias", []):
                evs[str(e["id"])] = str(a["id"])
        comps[c["id"]] = {"afirmaciones": [str(a["id"]) for a in c.get("afirmaciones", [])], "evidencias": evs}
    cats = {}
    for c in p.get("categorias", []):
        cats[c["id"]] = {
            "items": [str(x) for x in (c.get("items") or [])],
            "genericos": [str(x) for x in (c.get("genericos") or [])],
            "no_genericos": [str(x) for x in (c.get("no_genericos") or [])],
        }
    return {"competencias": comps, "categorias": cats, "requiere_evidencia": bool(
        any(comps[c]["evidencias"] for c in comps))}

def main():
    fallos = []
    por_prueba = collections.Counter()
    for s in banco["situaciones"]:
        pid = s.get("prueba")
        por_prueba[pid] += 1
        m = mapa_taxonomia(pid)
        if not m:
            fallos.append((s["id"], "PRUEBA DESCONOCIDA", pid)); continue
        for q in (s.get("preguntas") or []):
            ref = "%s/%s" % (s["id"], q.get("id"))
            qp = q.get("prueba") or pid
            if qp != pid:
                fallos.append((ref, "LA PREGUNTA DECLARA OTRA PRUEBA", qp, pid))
            comp = q.get("competencia")
            if comp not in m["competencias"]:
                fallos.append((ref, "COMPETENCIA INVÁLIDA", comp, list(m["competencias"])))
                continue
            datos = m["competencias"][comp]
            ev = str(q.get("evidencia") or "")
            af = str(q.get("afirmacion") or "")
            if datos["evidencias"]:
                if ev not in datos["evidencias"]:
                    fallos.append((ref, "EVIDENCIA AJENA A LA COMPETENCIA", "%s(%s)" % (ev, comp), sorted(datos["evidencias"])))
                elif datos["evidencias"][ev] != af:
                    fallos.append((ref, "AFIRMACIÓN NO CORRESPONDE A LA EVIDENCIA", "%s/%s" % (af, ev),
                                   "debería ser %s" % datos["evidencias"][ev]))
            elif ev:
                fallos.append((ref, "EVIDENCIA EN UNA PRUEBA SIN EVIDENCIAS", ev, comp))
            cat = q.get("categoria")
            if m["categorias"] and cat not in m["categorias"]:
                fallos.append((ref, "CATEGORÍA INVÁLIDA", cat, list(m["categorias"])))
                continue
            if m["categorias"]:
                c = m["categorias"][cat]
                contenido = q.get("contenido")
                tipo = q.get("tipo_contenido")
                listas = []
                if c["genericos"] or c["no_genericos"]:
                    if contenido not in c["genericos"] and contenido not in c["no_genericos"]:
                        fallos.append((ref, "CONTENIDO AJENO A LA CATEGORÍA", "%s" % (contenido or "")[:60], cat))
                    elif tipo == "generico" and contenido not in c["genericos"]:
                        fallos.append((ref, "TIPO DECLARADO NO COINCIDE", "generico pero está en no_genericos", cat))
                    elif tipo == "no_generico" and contenido not in c["no_genericos"]:
                        fallos.append((ref, "TIPO DECLARADO NO COINCIDE", "no_generico pero está en genericos", cat))
                elif c["items"]:
                    if contenido not in c["items"]:
                        fallos.append((ref, "CONTENIDO AJENO A LA CATEGORÍA", "%s" % (contenido or "")[:60], cat))
    print("situaciones auditadas:", len(banco["situaciones"]), "| por prueba:", dict(sorted(por_prueba.items())))
    print("preguntas auditadas:", sum(len(s.get("preguntas") or []) for s in banco["situaciones"]))
    print("hallazgos:", len(fallos))
    resumen = collections.Counter(f[1] for f in fallos)
    for tipo, n in resumen.most_common():
        print("  %-45s %d" % (tipo, n))
    for f in fallos[:25]:
        print("   ", f)
    return fallos

if __name__ == "__main__":
    main()
