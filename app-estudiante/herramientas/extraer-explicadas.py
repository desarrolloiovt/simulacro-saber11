#!/usr/bin/env python3
"""Convierte los DOCX «Preguntas explicadas … Saber 11» del ICFES en ítems del banco.
Documentos con clave explícita, competencia, afirmación y explicación de la respuesta."""
import zipfile, re, json, os, io
from xml.etree import ElementTree as ET
from collections import Counter

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
BASE = "/media/iovalenciat/Datos5/02-Colegio/COLEGIO 2026/ICFES_DOCX/OTRA PREPACIÓN/Preguntas resueltas icfes"
WEB = "/media/iovalenciat/Datos5/01-Apps/simulacro-estudiante/web"
SALIDA = "/media/iovalenciat/Datos5/01-Apps/simulacro-estudiante/herramientas/icfes-explicadas.json"

DOCS = [("matematicas", "Preguntas explicadas matematicas Saber 11.docx"),
        ("lectura_critica", "Preguntas explicadas lectura critica Saber 11.docx"),
        ("sociales_ciudadanas", "Preguntas explicadas sociales y competencias ciudadanas Saber 11.docx"),
        ("ciencias_naturales", "Preguntas explicadas ciencias naturales Saber 11.docx"),
        ("ingles", "Preguntas explicadas ingles Saber 11 - 2019.docx")]

COMP = [("interpretaci", "interpretacion"), ("formulaci", "formulacion"), ("argumentaci", "argumentacion"),
        ("identificar", "identificar_ubicar_informacion"), ("relacionar", "relacionar_interpretar"),
        ("evaluar", "evaluar_reflexionar"), ("pensamiento social", "pensamiento_social"),
        ("interpretación y análisis", "interpretacion_perspectivas"),
        ("pensamiento reflexivo", "pensamiento_reflexivo_sistemico"),
        ("explicaci", "explicacion_fenomenos"), ("uso comprensivo", "uso_comprensivo"),
        ("indagaci", "indagacion"), ("ingl", "comprension_lectora")]

RUIDO = re.compile(r"^(·\s*pág\.\s*\d+\s*·|Figura\s+\d+\s*—\s*pág\.\s*\d+|Saber\s*11\.\.|Preguntas explicadas .*|"
                   r"Fuente: .*|EJEMPLOS DE PREGUNTAS:.*|DIFICULTAD (ALTA|MEDIA|BAJA)|RESPONDA LA[S]? PREGUNTA[S]?.*|"
                   r"Tomado de: .*)$", re.I)
FIN_EXPLICACION = re.compile(r"(Por tanto|Por consiguiente|En consecuencia|En conclusi|Sugerencias|¿Qué evalúa)", re.I)
FORMULA = re.compile(r"^[\s\d.,°=+x×÷/()\[\]{}<>√πΣα-ωΑ-Ω𝐀-𝐳-]+$")
OPC = re.compile(r"(?:(?<=^)|(?<=\s))([A-D])\.\s")

def bloques(ruta):
    z = zipfile.ZipFile(ruta)
    rels = {}
    try:
        for rel in ET.fromstring(z.read("word/_rels/document.xml.rels")):
            rels[rel.get("Id")] = rel.get("Target")
    except KeyError:
        pass
    salida = []
    for p in ET.fromstring(z.read("word/document.xml")).iter(W + "p"):
        t = "".join(x.text or "" for x in p.iter(W + "t")).strip()
        ims = [rels.get(b.get(R + "embed")) for b in p.iter(A + "blip")]
        ims = [os.path.basename(i) for i in ims if i]
        if t and not RUIDO.match(t) and not FORMULA.match(t):
            salida.append(("texto", t))
        for im in ims:
            salida.append(("img", im))
    return z, salida

def opciones_de(textos):
    piezas = OPC.split(" " + " ".join(textos))
    if len(piezas) < 9: return None
    ops = {}
    for i in range(1, len(piezas) - 1, 2):
        letra, valor = piezas[i], re.sub(r"\s+", " ", piezas[i + 1]).strip(" .")
        if letra not in ops and len(valor) > 1: ops[letra] = valor
    return ops if sorted(ops) == ["A", "B", "C", "D"] else None

def competencia(t):
    t = (t or "").lower()
    for k, v in COMP:
        if k in t: return v
    return ""

def sin_contaminacion(contexto):
    """Recorta la explicación de la pregunta anterior."""
    partes = contexto.split("\n")
    corte = 0
    for i, p in enumerate(partes):
        if FIN_EXPLICACION.search(p): corte = i + 1
    return "\n".join(partes[corte:]).strip()

def guardar_imgs(z, medias, prefijo):
    rutas, carpeta = [], os.path.join(WEB, "icfes-explicadas", prefijo)
    for k, m in enumerate(medias, start=1):
        try: datos = z.read("word/media/" + m)
        except KeyError: continue
        os.makedirs(carpeta, exist_ok=True)
        ext = m.rsplit(".", 1)[-1].lower()
        destino = os.path.join(carpeta, "img%d.%s" % (k, ext))
        open(destino, "wb").write(datos)
        rutas.append(os.path.relpath(destino, WEB))
    return rutas

def parsear(prueba, nombre):
    ruta = os.path.join(BASE, nombre)
    if not os.path.exists(ruta): return []
    z, bs = bloques(ruta)
    # segmentos que terminan en la clave
    segmentos, actual = [], []
    for tipo, valor in bs:
        if tipo == "texto" and (valor.startswith("Clave:") or re.match(r"^La respuesta correcta", valor, re.I)):
            segmentos.append((actual, valor)); actual = []
        else:
            actual.append((tipo, valor))
    items = []
    for n, (bloques_seg, cabecera) in enumerate(segmentos, start=1):
        m = re.search(r"Clave:\s*([A-D])", cabecera) or re.search(r"opci[oó]n\s+([A-D])", cabecera)
        if not m: continue
        textos = [v for t, v in bloques_seg if t == "texto"]
        opciones, corte = None, None
        for i in range(len(textos) - 1, -1, -1):
            ops = opciones_de(textos[i:])
            if ops: opciones, corte = ops, i; break
        if not opciones or corte is None or corte < 1: continue
        enunciado = re.sub(r"\s+", " ", textos[corte - 1]).strip()
        contexto = sin_contaminacion("\n".join(textos[:corte - 1]))
        contexto = re.sub(r"\s+", " ", contexto).strip()
        if len(enunciado) < 12 or len(contexto) < 25: continue
        imgs = [v for t, v in bloques_seg if t == "img"]
        # explicación: los bloques posteriores hasta la siguiente clave se toman del segmento siguiente
        items.append({"prueba": prueba, "clave": m.group(1), "enunciado": enunciado, "contexto": contexto,
                      "opciones": opciones, "competencia": competencia(cabecera),
                      "afirmacion_txt": (re.search(r"(?:Aﬁrmación|Afirmación):\s*(.+)", cabecera).group(1).strip()
                                         if re.search(r"(?:Aﬁrmación|Afirmación):", cabecera) else ""),
                      "medias": imgs, "justificacion": "", "cabecera": cabecera})
    # explicación = primeros párrafos del segmento siguiente que no sean opciones
    for i, it in enumerate(items):
        if i + 1 < len(items):
            seg = items[i + 1]
            continue
    return z, items

def justificaciones(prueba, nombre, items):
    """Recupera la explicación de cada pregunta desde el inicio del segmento siguiente."""
    ruta = os.path.join(BASE, nombre)
    if not items: return items
    z, bs = bloques(ruta)
    segmentos, actual = [], []
    for tipo, valor in bs:
        if tipo == "texto" and (valor.startswith("Clave:") or re.match(r"^La respuesta correcta", valor, re.I)):
            segmentos.append(actual); actual = []
        else:
            actual.append((tipo, valor))
    for i, it in enumerate(items):
        exp = ""
        # el texto de la explicación está al comienzo del segmento i+1
        if i < len(segmentos):
            textos = [v for t, v in segmentos[i] if t == "texto"] if i < len(segmentos) else []
            # descarta el bloque de opciones y el enunciado del segmento
            limpios = [t for t in textos if not OPC.search(" " + t)]
            exp = " ".join(limpios)[:1200]
        it["justificacion"] = re.sub(r"\s+", " ", exp).strip()
    return items

def main():
    todo = []
    for prueba, nombre in DOCS:
        r = parsear(prueba, nombre)
        if not r: continue
        z, items = r
        items = justificaciones(prueba, nombre, items)
        salida = []
        for n, it in enumerate(items, start=1):
            rutas = guardar_imgs(z, it["medias"], "%s-%02d" % (prueba, n))
            salida.append({"prueba": it["prueba"], "numero": n, "clave": it["clave"],
                           "competencia": it["competencia"], "afirmacion_txt": it["afirmacion_txt"],
                           "contexto": it["contexto"], "enunciado": it["enunciado"],
                           "opciones": it["opciones"], "justificacion": it["justificacion"],
                           "imagenes": rutas,
                           "fuente": "ICFES. Preguntas explicadas Saber 11 (%s), pregunta %d." % (prueba.replace("_", " "), n)})
        print("%-20s %2d ítems | justificación: %d | imagen: %d" %
              (prueba, len(salida), sum(1 for x in salida if len(x["justificacion"]) > 40), sum(1 for x in salida if x["imagenes"])))
        todo += salida
    print("\ntotal:", len(todo), "| por prueba:", dict(Counter(x["prueba"] for x in todo)))
    json.dump(todo, io.open(SALIDA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("escrito:", SALIDA)
    for x in todo:
        print("\n[%s] clave %s | %s" % (x["prueba"], x["clave"], x["enunciado"][:90]))
        print("   contexto:", x["contexto"][:90])
        print("   A:", x["opciones"]["A"][:60], "| B:", x["opciones"]["B"][:40])
        print("   just:", x["justificacion"][:90])

if __name__ == "__main__":
    main()
