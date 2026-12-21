#!/usr/bin/env python3
"""Auditoría independiente de los ítems de estadística: recalcula cada respuesta
desde los datos del gráfico y verifica la aritmética de las justificaciones.
No reutiliza el verificador del generador, para no heredar sus sesgos."""
import json, re, statistics, sys

RUTA = "/media/iovalenciat/Datos5/01-Apps/App Prueba Saber/herramientas/geogebra/items-estadistica.json"

def a_num(txt):
    m = re.search(r"(-?\d[\d.,]*)", str(txt))
    if not m: return None
    s = m.group(1)
    # formato colombiano: 2.500,50 -> 2500.50 ; 9,2 -> 9.2
    if "," in s and "." in s: s = s.replace(".", "").replace(",", ".")
    else: s = s.replace(",", ".")
    try: return float(s)
    except ValueError: return None

def esperado(d):
    """Respuesta correcta calculada desde los datos (implementación propia)."""
    t, p = d["tipo"], d["pregunta"]
    if t == "barras":
        v = d["valores"]; cs = d["categorias"]
        if p == "max": return max(v), "num+cat", cs[v.index(max(v))]
        if p == "min": return min(v), "num+cat", cs[v.index(min(v))]
        if p == "total": return sum(v), "num", None
        if p == "promedio": return round(sum(v) / len(v), 2), "num", None
        if p == "rango": return max(v) - min(v), "num", None
        if p == "mediana": return statistics.median(v), "num", None
        if p == "moda": return statistics.mode(v), "num", None
        if p == "diferencia_extremos": return max(v) - min(v), "num", None
        if p == "diferencia_indices": return abs(v[d["j"]] - v[d["i"]]), "num", None
        if p == "variacion_porcentual": return round((v[d["j"]] - v[d["i"]]) / v[d["i"]] * 100, 2), "num", None
        if p == "desviacion_max": return round(max(v) - sum(v) / len(v), 2), "num", None
    if t == "histograma":
        f = d["frecuencias"]; cl = d["clases"]
        if p == "leer_clase": return f[d["indice"]], "num", None
        if p == "clase_con_frecuencia": return d["frecuencia"], "cat", cl[f.index(d["frecuencia"])]
        if p == "total": return sum(f), "num", None
        if p == "moda_clase": return max(f), "cat", cl[f.index(max(f))]
        if p == "moda_clase_frecuencia": return max(f), "num", None
        if p == "cola_superior": return sum(f[d["desde"]:]), "num", None
        if p == "porcentaje_hasta": return round(sum(f[:d["indice"] + 1]) / sum(f) * 100, 2), "num", None
        if p == "porcentaje_hasta_indice": return sum(f[:d["indice"] + 1]), "num", None
        if p == "porcentaje_desde": return round(sum(f[d["indice"]:]) / sum(f) * 100, 2), "num", None
        if p == "proporcion_desde": return round(sum(f[d["indice"]:]) / sum(f), 2), "num", None
        if p == "frecuencia_relativa": return round(f[d["indice"]] / sum(f), 4), "num", None
        if p == "acumulada_hasta": return sum(f[:d["indice"] + 1]), "num", None
        if p == "clase_mediana":
            acum = 0
            for i, x in enumerate(f):
                acum += x
                if acum >= sum(f) / 2: return acum, "cat", cl[i]
        if p == "clase_percentil":
            acum = 0
            for i, x in enumerate(f):
                acum += x
                if acum >= sum(f) * d["percentil"] / 100: return acum, "cat", cl[i]
    if t == "puntos":
        f = d["frecuencias"]; cs = d["categorias"]
        if p == "leer": return f[d["indice"]], "num", None
        if p == "total": return sum(f), "num", None
        if p == "moda": return max(f), "cat", cs[f.index(max(f))]
        if p == "cola_superior": return sum(f[d["desde"]:]), "num", None
        if p == "promedio_ponderado":
            return round(sum(float(c) * x for c, x in zip(cs, f)) / sum(f), 2), "num", None
        if p == "mediana_ponderada":
            acum = 0
            for c, x in zip(cs, f):
                acum += x
                if acum >= sum(f) / 2: return acum, "cat", c
    if t == "linea":
        v = d["valores"]
        if p == "rango": return max(v) - min(v), "num", None
        if p == "promedio": return round(sum(v) / len(v), 2), "num", None
        if p == "diferencia_extremos": return abs(v[-1] - v[0]), "num", None
        if p == "mayor_salto":
            s = [v[i + 1] - v[i] for i in range(len(v) - 1)]
            i = s.index(max(s))
            return max(s), "par", (d["categorias"][i], d["categorias"][i + 1])
        if p == "variacion_porcentual": return round((v[d["j"]] - v[d["i"]]) / v[d["i"]] * 100, 2), "num", None
    if t == "caja":
        c = d["caja"]
        if p == "mediana": return c["med"], "num", None
        if p == "ric": return c["q3"] - c["q1"], "num", None
        if p == "rango": return c["max"] - c["min"], "num", None
        if p == "maximo": return c["max"], "num", None
        if p == "central": return (c["q1"], c["q3"]), "dos", (c["q1"], c["q3"])
        if p == "porcentaje_q1": return 25, "num", None
        if p == "media_simetrica": return c["med"], "num", None
    if t == "dispersion":
        xs, ys = d["xs"], d["ys"]
        if p == "tendencia": return ys[-1] > ys[0], "bool", (ys[-1] > ys[0])
        if p == "razon_cambio": return round((ys[-1] - ys[0]) / (xs[-1] - xs[0]), 3), "num", None
        if p == "prediccion": return ys[-1] + (ys[-1] - ys[0]) / (xs[-1] - xs[0]) * 2, "num", None
    return None, "?", None

def cuentas_de(texto):
    """Extrae afirmaciones aritméticas simples de una justificación y las evalúa."""
    fallos = []
    t = texto.replace("×", "*").replace("−", "-").replace("÷", "/").replace("²", "^2").replace("³", "^3")
    # sumas: a + b + c = d
    for m in re.finditer(r"((?:\d[\d.,]*\s*\+\s*)+\d[\d.,]*)\s*=\s*(\d[\d.,]*)", t):
        sumandos = [a_num(x) for x in m.group(1).split("+")]
        total = a_num(m.group(2))
        if None not in sumandos and total is not None and abs(sum(sumandos) - total) > 0.02:
            fallos.append(("suma", m.group(0), round(sum(sumandos), 2)))
    # productos: a * b = c
    for m in re.finditer(r"(\d[\d.,]*)\s*\*\s*(\d[\d.,]*)\s*=\s*(\d[\d.,]*)", t):
        if m.start() > 0 and t[m.start() - 1] in "+": continue      # parte de una suma
        if "+" in t[max(0, m.start() - 30):m.start()]: continue    # cadena con sumandos
        a, b, c = a_num(m.group(1)), a_num(m.group(2)), a_num(m.group(3))
        if None not in (a, b, c) and abs(a * b - c) > 0.02:
            fallos.append(("producto", m.group(0), round(a * b, 2)))
    # divisiones: a / b = c
    for m in re.finditer(r"(\d[\d.,]*)\s*/\s*(\d[\d.,]*)\s*=\s*(\d[\d.,]*)", t):
        if "+" in t[max(0, m.start() - 30):m.start()]: continue
        a, b, c = a_num(m.group(1)), a_num(m.group(2)), a_num(m.group(3))
        if None not in (a, b, c) and b and abs(a / b - c) > 0.02:
            fallos.append(("división", m.group(0), round(a / b, 3)))
    # restas: a - b = c
    for m in re.finditer(r"(\d[\d.,]*)\s*-\s*(\d[\d.,]*)\s*=\s*(\d[\d.,]*)", t):
        a, b, c = a_num(m.group(1)), a_num(m.group(2)), a_num(m.group(3))
        if None not in (a, b, c) and abs(a - b - c) > 0.02:
            fallos.append(("resta", m.group(0), round(a - b, 2)))
    return fallos

def main():
    items = json.load(open(RUTA, encoding="utf-8"))
    hallazgos = []
    for it in items:
        d = it["datos"]
        clave = it["clave_resp"]
        opciones = it["opciones"]
        correcta_txt = it["respuesta_correcta"]
        # 1) la clave debe apuntar al texto de la respuesta
        if opciones.get(clave) != correcta_txt:
            hallazgos.append((it["clave"], "CLAVE NO COINCIDE", opciones.get(clave), correcta_txt))
        # 2) recálculo independiente
        valor, tipo, extra = esperado(d)
        if tipo == "?":
            hallazgos.append((it["clave"], "PREGUNTA SIN MODELO", d["pregunta"], ""))
        elif tipo == "num":
            n = a_num(correcta_txt)
            tolerancia = 0.6 if "aproximad" in correcta_txt.lower() else max(0.02, abs(valor) * 0.005)
            if n is None or abs(n - valor) > tolerancia:
                hallazgos.append((it["clave"], "RESPUESTA ≠ DATOS", correcta_txt, valor))
        elif tipo == "num+cat":
            n = a_num(correcta_txt)
            if extra.lower() not in correcta_txt.lower() or n is None or abs(n - valor) > 0.02:
                hallazgos.append((it["clave"], "CATEGORÍA/VALOR ≠ DATOS", correcta_txt, (extra, valor)))
        elif tipo == "cat":
            if extra.lower() not in correcta_txt.lower():
                hallazgos.append((it["clave"], "CLASE ≠ DATOS", correcta_txt, extra))
        elif tipo == "par":
            if not (extra[0].lower() in correcta_txt.lower() and extra[1].lower() in correcta_txt.lower()):
                hallazgos.append((it["clave"], "PAR DE DÍAS ≠ DATOS", correcta_txt, extra))
        elif tipo == "dos":
            nums = [n for n in (a_num(x) for x in re.findall(r"\d[\d.,]*", correcta_txt)) if n is not None]
            if not all(float(e) in nums for e in extra):
                hallazgos.append((it["clave"], "EXTREMOS ≠ DATOS", correcta_txt, extra))
        elif tipo == "bool":
            creciente = any(w in correcta_txt.lower() for w in ("aumenta", "mayor", "creciente", "sube"))
            if creciente != extra:
                hallazgos.append((it["clave"], "TENDENCIA ≠ DATOS", correcta_txt, extra))
        # 3) aritmética de la justificación
        for f in cuentas_de(it["justificacion"]):
            hallazgos.append((it["clave"], "ARITMÉTICA: " + f[0], f[1], f[2]))
        # 4) opciones únicas y textuales
        vals = list(opciones.values())
        if len(set(vals)) != 4:
            hallazgos.append((it["clave"], "OPCIONES REPETIDAS", vals, ""))
        if any(not isinstance(v, str) for v in vals):
            hallazgos.append((it["clave"], "OPCIÓN NO TEXTUAL", vals, ""))
        # 5) el enunciado debe pedir algo que exista en la gráfica
        enun = it["enunciado"]
        if d["tipo"] == "histograma":
            for clase in re.findall(r"(\d+)\s*-\s*(\d+)\s*(?:kg|°C|m³|puntos|horas|minutos|libros)?", enun):
                etiqueta = "%s-%s" % clase
                if etiqueta not in " ".join(d["clases"]):
                    hallazgos.append((it["clave"], "EL ENUNCIADO CITA UNA CLASE INEXISTENTE", etiqueta, d["clases"]))
        if d["tipo"] == "dispersion" and "relación" in enun and d["pregunta"] != "tendencia":
            hallazgos.append((it["clave"], "DISPERSIÓN SIN TENDENCIA", enun[:50], d["pregunta"]))
        # 6) distractores con motivo
        if len(it["distractores"]) != 3:
            hallazgos.append((it["clave"], "DISTRACTORES SIN MOTIVO", len(it["distractores"]), 3))
        # 6b) el motivo del distractor debe corresponder al valor de esa opción
        tipicos = {}
        t_, p_ = d["tipo"], d["pregunta"]
        if t_ == "barras":
            v = d["valores"]
            tipicos = {"máximo": max(v), "mínimo": min(v), "suma": sum(v), "total": sum(v),
                       "promedio": round(sum(v) / len(v), 2)}
        if t_ in ("histograma", "puntos"):
            f = d["frecuencias"]
            tipicos = {"suma": sum(f), "total": sum(f), "mayor": max(f), "más alta": max(f)}
        if t_ == "caja":
            c = d["caja"]
            tipicos = {"tercer cuartil": c["q3"], "primer cuartil": c["q1"], "mediana": c["med"],
                       "máximo": c["max"], "mínimo": c["min"]}
        parciales = ("solo", "dos", "tres", "de más", "partes", "en lugar", "olvida")
        for letra, motivo in it["distractores"].items():
            valor_op = a_num(opciones.get(letra, ""))
            if valor_op is None: continue
            if any(x in motivo.lower() for x in parciales): continue   # sumas/inferencias parciales: válidas
            if d["pregunta"] in ("porcentaje_q1", "central"): continue  # preguntas de porcentaje o de rango
            if "Entre" in str(opciones.get(letra, "")): continue        # opciones expresadas como rango
            for palabra, val in tipicos.items():
                if palabra in motivo.lower() and abs(valor_op - float(val)) > 0.02:
                    hallazgos.append((it["clave"], "MOTIVO NO CORRESPONDE AL VALOR",
                                      "%s: %s (%s)" % (letra, motivo[:45], opciones.get(letra)),
                                      "esperado %s" % val))
        # 7) coherencia contexto ↔ variable
        var = d.get("variable", "").lower().replace("número de ", "")
        raices = [w.rstrip("s") for w in re.split(r"[ ()]+", var) if len(w) > 4]
        if raices and not any(r in it["contexto"].lower() for r in raices):
            hallazgos.append((it["clave"], "CONTEXTO SIN LA VARIABLE", var, it["contexto"][:60]))
    print("ítems auditados:", len(items))
    print("hallazgos:", len(hallazgos))
    for h in hallazgos:
        print("  ", h)
    return hallazgos

if __name__ == "__main__":
    main()
