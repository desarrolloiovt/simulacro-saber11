#!/usr/bin/env python3
"""Extrae las preguntas del cuadernillo oficial ICFES 2014 (ejemplo de preguntas).
Detecta el canal entre columnas para no mezclar preguntas y cruza cada ítem con
la tabla de respuestas del propio cuadernillo."""
import re, subprocess, sys, json
from collections import Counter

PDF = "/media/iovalenciat/Datos5/02-Colegio/COLEGIO 2026/ICFES/OTRA PREPACIÓN/Banco de Preguntas/ICFES 2014.pdf"
DESTINO = "/media/iovalenciat/Datos5/01-Apps/simulacro-estudiante/herramientas/icfes-2014.json"

MARCAS = [("PRUEBA DE MATEMÁTICAS", "matematicas"),
          ("PRUEBA DE LECTURA CRÍTICA", "lectura_critica"),
          ("PRUEBA DE SOCIALES Y CIUDADANAS", "sociales_ciudadanas"),
          ("PRUEBA DE CIENCIAS NATURALES", "ciencias_naturales"),
          ("PRUEBA DE INGLÉS", "ingles")]
RUIDO = re.compile(r"^(Publicación Prueba Saber 11|Prueba Saber 11|Matemáticas\s+\d+|Lectura Crítica\s+\d+|"
                   r"Sociales y Ciudadanas\s+\d+|Ciencias Naturales\s+\d+|Inglés\s+\d+|\d{1,3})\s*$")

def paginas_layout():
    txt = subprocess.run(["pdftotext", "-layout", PDF, "-"], capture_output=True, text=True, check=True).stdout
    return txt.split("\f")

def canal(lineas):
    """Índice del canal central entre columnas, o None si la página es de una columna."""
    filas = [l for l in lineas if l.strip()]
    if len(filas) < 6: return None
    ancho = max(len(l) for l in filas)
    if ancho < 50: return None
    limites = range(int(ancho * 0.30), int(ancho * 0.70))
    libre = [c for c in limites if all(len(l) <= c or l[c] == " " for l in filas)]
    if not libre: return None
    # agrupa columnas libres contiguas y toma el grupo más ancho
    grupos, ini = [], libre[0]
    for a, b in zip(libre, libre[1:]):
        if b != a + 1:
            grupos.append((ini, a)); ini = b
    grupos.append((ini, libre[-1]))
    ini, fin = max(grupos, key=lambda g: g[1] - g[0])
    return (ini + fin) // 2 if fin - ini >= 6 else None

def texto_pagina(lineas):
    g = canal(lineas)
    if g is None:
        return "\n".join(lineas)
    izq = "\n".join(l[:g] for l in lineas)
    der = "\n".join(l[g:] for l in lineas)
    return izq + "\n" + der

def limpiar(texto):
    salida = []
    for l in texto.split("\n"):
        s = l.strip()
        if not s or RUIDO.match(s): continue
        salida.append(s)
    return "\n".join(salida)

def claves(completo):
    tabla = {}
    for m in re.finditer(r"(?m)^\s*(\d{1,3})\s+(N/A|[A-D])\s+(\d{1,3})\s+(N/A|[A-D])\s+(\d{1,3})\s+(N/A|[A-D])\s*$", completo):
        for i in (0, 2, 4):
            tabla[int(m.group(i + 1))] = m.group(i + 2)
    return tabla

def main():
    paginas = [limpiar(texto_pagina(p.split("\n"))) for p in paginas_layout()]
    completo = "\n".join(paginas)
    tabla = claves(completo)
    print("claves en la tabla:", len(tabla), file=sys.stderr)

    actual, items = None, []
    for pagina in paginas:
        cabecera = " ".join(pagina.split())
        for marca, pid in MARCAS:
            if marca in cabecera.upper():
                actual = pid
        if actual is None: continue
        piezas = re.split(r"(?m)^\s*(\d{1,3})\.\s+", pagina)
        for i in range(1, len(piezas) - 1, 2):
            items.append({"prueba": actual, "numero": int(piezas[i]), "cuerpo": piezas[i + 1]})

    unicos = {}
    for it in items:
        n = it["numero"]
        if n in unicos:
            unicos[n]["cuerpo"] += "\n" + it["cuerpo"]
        else:
            unicos[n] = it
    print("bloques:", len(unicos), file=sys.stderr)

    salida, descartados = [], []
    for num in sorted(unicos):
        it = unicos[num]
        clave = tabla.get(num, "N/A")
        if clave == "N/A":
            descartados.append((num, "sin clave (pregunta abierta o no listada)")); continue
        cuerpo = re.sub(r"\n{2,}", "\n", it["cuerpo"]).strip()
        partes = re.split(r"(?m)^\s*([A-D])\.\s+", "\n" + cuerpo)
        if len(partes) < 9:
            partes = re.split(r"\s([A-D])\.\s", " " + re.sub(r"\s+", " ", cuerpo))
        if len(partes) < 9:
            descartados.append((num, "opciones no detectadas")); continue
        stem = partes[0].strip()
        opciones = {}
        for j in range(1, len(partes) - 1, 2):
            opciones[partes[j]] = re.sub(r"\s+", " ", partes[j + 1]).strip()
        if sorted(opciones) != ["A", "B", "C", "D"] or any(len(v) < 3 for v in opciones.values()):
            descartados.append((num, "opciones incompletas")); continue
        lineas = [l for l in stem.split("\n") if l.strip()]
        corte = len(lineas)
        for idx in range(len(lineas) - 1, -1, -1):
            if "?" in lineas[idx] or re.search(r"(afirmar|concluir|correcto|incorrecto|falso|verdadero)\s*$", lineas[idx], re.I):
                corte = idx + 1; break
        enunciado = re.sub(r"\s+", " ", " ".join(lineas[corte - 1:])).strip()
        contexto = re.sub(r"\s+", " ", " ".join(lineas[:corte - 1])).strip()
        if len(enunciado) < 15:
            descartados.append((num, "enunciado muy corto")); continue
        salida.append({
            "prueba": it["prueba"], "numero": num, "clave": clave,
            "contexto": contexto or "Lee con atención la siguiente situación y responde.",
            "enunciado": enunciado, "opciones": opciones,
            "fuente": "ICFES. Cuadernillo de prueba Saber 11.° 2014, ejemplo de preguntas, posición %d." % num,
        })
    print("ítems válidos:", len(salida), "| descartados:", len(descartados), file=sys.stderr)
    print("por prueba:", dict(Counter(x["prueba"] for x in salida)), file=sys.stderr)
    print("primeros descartes:", descartados[:8], file=sys.stderr)
    json.dump(salida, open(DESTINO, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("escrito:", DESTINO, file=sys.stderr)

if __name__ == "__main__":
    main()
