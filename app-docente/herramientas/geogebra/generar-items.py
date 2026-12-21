#!/usr/bin/env python3
"""Genera el JSON de ítems con gráficas cartesianas para completar 10 por grado.
Las respuestas se calculan; no se escriben a mano."""
import json, os

AZUL = [20, 110, 180]
ROJO = [200, 30, 60]

def num(v):
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    if isinstance(v, str):
        return v
    return str(v).replace(".", ",")

def estilo(puntos=(), objetos=(), grosor=6, color=AZUL):
    return {"color": {}, "grosor": {}, "punto": {}}

def estilo_de(puntos, lineas, color=AZUL, tam=6, grosor=6):
    e = {"color": dict([(l, color) for l in lineas] + [(p, ROJO) for p in puntos]),
         "grosor": {l: grosor for l in lineas},
         "punto": {p: tam for p in puntos},
         "ocultaEtiqueta": []}
    return e

def alternativas(correcta, candidatos):
    """Tres valores distintos de la respuesta correcta, con relleno seguro."""
    salida = []
    for c in list(candidatos) + [correcta + 1, correcta - 1, correcta + 2, correcta - 2,
                                 correcta + 3, correcta - 3, correcta * 2 + 1, correcta + 10]:
        if c != correcta and c not in salida:
            salida.append(c)
        if len(salida) == 3:
            break
    return salida


def alternativas_texto(correcta, candidatos):
    salida = []
    for c in candidatos:
        c = str(c)
        if c != correcta and c not in salida:
            salida.append(c)
    relleno = 1
    while len(salida) < 3:
        v = "%s/%s" % (correcta.replace("/", "").replace("-", "") + str(relleno), 1)
        if v != correcta and v not in salida:
            salida.append(v)
        relleno += 1
    return salida[:3]


def caja(coords, margen=1.2):
    xs = [c[0] for c in coords]; ys = [c[1] for c in coords]
    return [min(xs) - margen, max(xs) + margen, min(ys) - margen, max(ys) + margen]

# ---------------- familias ----------------
def f_puntos(grado, pts, objetivo, historia, titulo, cat="geometria", cont=None, comp="interpretacion", ev="1.1"):
    nombres = [p[0] for p in pts]
    n, x, y = [p for p in pts if p[0] == objetivo][0]
    correcta = "El punto " + n
    letras = [p[0] for p in pts]
    opciones = {"A": "El punto " + letras[0], "B": "El punto " + letras[1],
                "C": "El punto " + letras[2], "D": "El punto " + letras[3]}
    clave = [k for k, v in opciones.items() if v == correcta][0]
    otros = [p for p in pts if p[0] != objetivo]
    distractores = {}
    libres = [k for k in "ABCD" if k != clave]
    for k, p in zip(libres, otros):
        distractores[k] = ("Se queda con el punto %s, que está en (%s, %s): invierte o cambia una de las dos coordenadas."
                           % (p[0], num(p[1]), num(p[2])))
    ggb = ["%s=(%s,%s)" % (p[0], num(p[1]), num(p[2])) for p in pts]
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "Observa los puntos ubicados en el plano cartesiano. ¿Cuál de ellos está en la posición (%s, %s)?" % (num(x), num(y)),
        "opciones": opciones, "clave_resp": clave,
        "justificacion": ("El punto %s tiene coordenada horizontal %s y coordenada vertical %s, es decir, está en (%s, %s). "
                          "Los demás puntos tienen coordenadas diferentes y por eso no coinciden con la posición pedida."
                          % (n, num(x), num(y), num(x), num(y))),
        "distractores": distractores, "competencia": comp, "evidencia": ev, "categoria": cat,
        "contenido": cont or "Sistemas de coordenadas cartesianas", "tipo_contenido": "generico",
        "ggb": ggb, "estilo": estilo_de([p[0] for p in pts], []),
        "ventana": caja([(p[1], p[2]) for p in pts]), "cuadrado": True,
    }

def _opciones_numericas(correcta, distractores):
    vals = [correcta] + distractores
    letras = ["A", "B", "C", "D"]
    opciones = {}
    clave = None
    for i, v in enumerate(vals):
        opciones[letras[i]] = num(v)
        if v == correcta: clave = letras[i]
    if clave != "A":  # mover la correcta a otra letra para no sesgar
        pass
    return opciones, clave

def f_leer_recta(grado, m, b, x0, historia, titulo, unidad="unidades", cont=None, cat="algebra_calculo",
                 comp="interpretacion", ev="1.1"):
    y0 = m * x0 + b
    correcta = y0
    distract = alternativas(correcta, [y0 + 2, y0 - 2, y0 + m, y0 - m])
    letras = ["A", "B", "C", "D"]
    opciones = {"A": num(correcta), "B": num(distract[0]), "C": num(distract[1]), "D": num(distract[2])}
    clave = "A"
    ggb = ["f(x)=%sx+%s" % (num(m), num(b))] if b >= 0 else ["f(x)=%sx-%s" % (num(m), num(-b))]
    just = ("En la gráfica, cuando x = %s la recta está a la altura y = %s, porque %s × %s %s %s = %s. "
            "Ese es el valor que se lee en el eje vertical." %
            (num(x0), num(y0), num(m), num(x0), "+" if b >= 0 else "-", num(abs(b)), num(y0)))
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "Según la recta de la gráfica, ¿cuántos %s corresponden a x = %s?" % (unidad, num(x0)),
        "opciones": opciones, "clave_resp": clave, "justificacion": just,
        "distractores": {"B": "Suma dos unidades por error de lectura sobre el eje vertical.",
                         "C": "Suma la pendiente en lugar de multiplicarla por el valor de x.",
                         "D": "Resta la pendiente cuando la recta es creciente."},
        "competencia": comp, "evidencia": ev, "categoria": cat,
        "contenido": cont or "Relaciones lineales y afines y razones de cambio (tasas de interés, tasas cambiarias, velocidad, aceleración, etcétera)",
        "tipo_contenido": "generico", "ggb": ggb,
        "estilo": estilo_de([], ["f"]), "ventana": caja([(0, b), (x0, y0), (max(x0, 1), max(y0, b))]),
        "cuadrado": True,
    }

def f_pendiente(grado, m, b, historia, titulo, cont=None, comp="formulacion", ev="2.1"):
    if isinstance(m, tuple):  # fracción (num, den)
        n_, d_ = m
        texto_m = "%s/%s" % (n_, d_); valor = float(n_) / d_
        otros = alternativas_texto(texto_m, ["%s/%s" % (abs(n_), d_), "%s/1" % d_, "%s/1" % (d_ * 2),
                                             "%s/%s" % (n_, d_ * 2), "1"])
    else:
        texto_m = num(m); valor = m
        otros = [num(-valor), num(valor * 2), num(round(1.0 / valor, 2)) if valor else num(valor + 1)]
        otros = alternativas_texto(texto_m, otros)
    opciones = {"A": texto_m, "B": otros[0], "C": otros[1], "D": otros[2]}
    ggb = ["f(x)=%sx+%s" % (num(m), num(b))] if b >= 0 else ["f(x)=%sx-%s" % (num(m), num(-b))]
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "¿Cuál es la pendiente de la recta que aparece en la gráfica?",
        "opciones": opciones, "clave_resp": "A",
        "justificacion": ("Al avanzar 1 unidad hacia la derecha la recta sube %s unidades, así que la pendiente es %s. "
                          "También se obtiene dividiendo el cambio vertical entre el cambio horizontal entre dos puntos de la recta."
                          % (texto_m, texto_m)),
        "distractores": {"B": "Cambia el signo e interpreta el crecimiento como descenso.",
                         "C": "Duplica el valor de la pendiente al confundirla con el cambio total.",
                         "D": "Calcula el recíproco de la pendiente."},
        "competencia": comp, "evidencia": ev, "categoria": "algebra_calculo",
        "contenido": cont or "Relaciones lineales y afines y razones de cambio (tasas de interés, tasas cambiarias, velocidad, aceleración, etcétera)",
        "tipo_contenido": "generico", "ggb": ggb, "estilo": estilo_de([], ["f"]),
        "ventana": caja([(0, b), (2, 2 * (valor or 1) + b)]), "cuadrado": True,
    }

def f_ecuacion(grado, m, b, historia, titulo, cont=None, comp="formulacion", ev="2.1"):
    def ecu(mv, bv):
        signo = "+" if bv >= 0 else "-"
        return "y = %sx %s %s" % (num(mv), signo, num(abs(bv)))
    correcta = ecu(m, b)
    opciones = {"A": ecu(-m, b), "B": correcta, "C": ecu(m, -b), "D": ecu(-m, -b)}
    ggb = ["f(x)=%sx+%s" % (num(m), num(b))] if b >= 0 else ["f(x)=%sx-%s" % (num(m), num(-b))]
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "¿Cuál de las siguientes ecuaciones corresponde a la recta dibujada?",
        "opciones": opciones, "clave_resp": "B",
        "justificacion": ("La recta corta el eje vertical en %s y su pendiente es %s, porque al avanzar una unidad horizontal cambia %s unidades en vertical. "
                          "Con esos dos datos la ecuación es %s." % (num(b), num(m), num(m), correcta)),
        "distractores": {"A": "Cambia el signo de la pendiente y supone que la recta va en sentido contrario.",
                         "C": "Cambia el signo del corte con el eje vertical.",
                         "D": "Cambia el signo de la pendiente y del corte con el eje vertical."},
        "competencia": comp, "evidencia": ev, "categoria": "algebra_calculo",
        "contenido": cont or "Relaciones lineales y afines y razones de cambio (tasas de interés, tasas cambiarias, velocidad, aceleración, etcétera)",
        "tipo_contenido": "generico", "ggb": ggb, "estilo": estilo_de([], ["f"]),
        "ventana": caja([(0, b), (2, 2 * m + b), (-1, -m + b)]), "cuadrado": True,
    }

def f_distancia(grado, a, b_, historia, titulo, comp="formulacion", ev="2.2"):
    dx = b_[0] - a[0]; dy = b_[1] - a[1]
    d2 = dx * dx + dy * dy
    d = int(d2 ** 0.5)
    opciones = {"A": num(abs(dx) + abs(dy)), "B": num(d2), "C": num(d), "D": num(abs(dx) * abs(dy))}
    if len(set(opciones.values())) < 4:
        opciones["D"] = num(d + 1)
    clave = [k for k, v in opciones.items() if v == num(d)][0]
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "Si cada unidad del plano equivale a un metro, ¿cuál es la distancia en línea recta entre A y B?",
        "opciones": opciones, "clave_resp": clave,
        "justificacion": ("Entre A(%s, %s) y B(%s, %s) la diferencia horizontal es %s y la vertical es %s. Por el teorema de Pitágoras, "
                          "la distancia es la raíz de %s² + %s² = %s, es decir, %s m." %
                          (num(a[0]), num(a[1]), num(b_[0]), num(b_[1]), num(abs(dx)), num(abs(dy)),
                           num(abs(dx)), num(abs(dy)), num(d2), num(d))),
        "distractores": {"A": "Suma las dos diferencias sin aplicar el teorema de Pitágoras.",
                         "B": "Se queda en la suma de los cuadrados y no extrae la raíz.",
                         "D": "Multiplica las diferencias en lugar de sumar sus cuadrados."},
        "competencia": comp, "evidencia": ev, "categoria": "geometria",
        "contenido": "Teoremas clásicos, como el de Pitágoras y el de Tales", "tipo_contenido": "no_generico",
        "ggb": ["A=(%s,%s)" % (num(a[0]), num(a[1])), "B=(%s,%s)" % (num(b_[0]), num(b_[1])), "s=Segment(A,B)"],
        "estilo": estilo_de(["A", "B"], ["s"]),
        "ventana": caja([a, b_]), "cuadrado": True,
    }

def f_punto_medio(grado, a, b_, historia, titulo, comp="formulacion", ev="2.2"):
    mx = (a[0] + b_[0]) / 2.0; my = (a[1] + b_[1]) / 2.0
    correcta = "(%s, %s)" % (num(mx), num(my))
    opciones = {"A": correcta, "B": "(%s, %s)" % (num(a[0]), num(b_[1])),
                "C": "(%s, %s)" % (num(b_[0]), num(a[1])), "D": "(%s, %s)" % (num(a[0] + b_[0]), num(a[1] + b_[1]))}
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "¿Cuáles son las coordenadas del punto medio del segmento que une A y B?",
        "opciones": opciones, "clave_resp": "A",
        "justificacion": ("El punto medio se obtiene promediando cada coordenada: (%s + %s) ÷ 2 = %s y (%s + %s) ÷ 2 = %s. "
                          "Por eso el punto medio es (%s, %s)." %
                          (num(a[0]), num(b_[0]), num(mx), num(a[1]), num(b_[1]), num(my), num(mx), num(my))),
        "distractores": {"B": "Combina la coordenada horizontal de A con la vertical de B.",
                         "C": "Combina la coordenada horizontal de B con la vertical de A.",
                         "D": "Suma las coordenadas sin dividir entre dos."},
        "competencia": comp, "evidencia": ev, "categoria": "geometria",
        "contenido": "Sistemas de coordenadas cartesianas", "tipo_contenido": "generico",
        "ggb": ["A=(%s,%s)" % (num(a[0]), num(a[1])), "B=(%s,%s)" % (num(b_[0]), num(b_[1])), "s=Segment(A,B)"],
        "estilo": estilo_de(["A", "B"], ["s"]),
        "ventana": caja([a, b_]), "cuadrado": True,
    }

def f_area_triangulo(grado, a, b_, c, historia, titulo, comp="argumentacion", ev="3.2"):
    area = abs((b_[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b_[1] - a[1])) / 2.0
    base = abs(b_[0] - a[0]); altura = abs(c[1] - a[1])
    opciones = {"A": num(area), "B": num(area / 2), "C": num(area * 2), "D": num(base + altura)}
    if len(set(opciones.values())) < 4:
        opciones["D"] = num(area + 2)
    clave = [k for k, v in opciones.items() if v == num(area)][0]
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "Si cada unidad del plano equivale a un metro, ¿cuál es el área del triángulo dibujado?",
        "opciones": opciones, "clave_resp": clave,
        "justificacion": ("La base va de (%s, %s) a (%s, %s) y mide %s m; la altura desde el tercer vértice mide %s m. "
                          "El área es base × altura ÷ 2 = %s × %s ÷ 2 = %s m²." %
                          (num(a[0]), num(a[1]), num(b_[0]), num(b_[1]), num(base), num(altura),
                           num(base), num(altura), num(area))),
        "distractores": {"B": "Divide entre dos dos veces y obtiene la cuarta parte del área.",
                         "C": "Olvida dividir entre dos y calcula base × altura completa.",
                         "D": "Suma la base y la altura en lugar de multiplicarlas."},
        "competencia": comp, "evidencia": ev, "categoria": "geometria",
        "contenido": "Triángulos, círculos, paralelogramos, esferas, paralelepípedos rectos, cilindros y sus medidas",
        "tipo_contenido": "generico",
        "ggb": ["A=(%s,%s)" % (num(a[0]), num(a[1])), "B=(%s,%s)" % (num(b_[0]), num(b_[1])),
                "C=(%s,%s)" % (num(c[0]), num(c[1])), "p=Polygon(A,B,C)"],
        "estilo": estilo_de(["A", "B", "C"], ["p"]),
        "ventana": caja([a, b_, c]), "cuadrado": True,
    }

def f_interseccion(grado, m1, b1, m2, b2, historia, titulo, comp="argumentacion", ev="3.1"):
    x = (b2 - b1) / float(m1 - m2); y = m1 * x + b1
    correcta = "(%s, %s)" % (num(x), num(y))
    opciones = {"A": correcta, "B": "(%s, %s)" % (num(b1), num(b2)),
                "C": "(%s, %s)" % (num(y), num(x)), "D": "(%s, %s)" % (num(x + 1), num(y - 1))}
    if len(set(opciones.values())) < 4:
        opciones["D"] = "(%s, %s)" % (num(x + 2), num(y + 1))
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "¿En qué punto se cortan las dos rectas de la gráfica?",
        "opciones": opciones, "clave_resp": "A",
        "justificacion": ("En el punto de corte las dos rectas tienen el mismo valor de y. Igualando las expresiones se obtiene x = %s y, "
                          "al reemplazar en cualquiera de las dos, y = %s. El corte es (%s, %s)." %
                          (num(x), num(y), num(x), num(y))),
        "distractores": {"B": "Toma los cortes con el eje vertical como si fueran el punto de corte entre las rectas.",
                         "C": "Invierte el orden de las coordenadas del punto.",
                         "D": "Se equivoca en una unidad al despejar el valor de x."},
        "competencia": comp, "evidencia": ev, "categoria": "algebra_calculo",
        "contenido": "Relaciones lineales y afines y razones de cambio (tasas de interés, tasas cambiarias, velocidad, aceleración, etcétera)",
        "tipo_contenido": "generico",
        "ggb": ["f(x)=%sx+%s" % (num(m1), num(b1)) if b1 >= 0 else "f(x)=%sx-%s" % (num(m1), num(-b1)),
                "g(x)=%sx+%s" % (num(m2), num(b2)) if b2 >= 0 else "g(x)=%sx-%s" % (num(m2), num(-b2))],
        "estilo": estilo_de([], ["f", "g"]),
        "ventana": caja([(0, b1), (0, b2), (x, y)]), "cuadrado": True,
    }

def f_paralelas(grado, m, b1, b2, historia, titulo, comp="argumentacion", ev="3.1"):
    opciones = {"A": "Ninguna, porque las rectas son paralelas y no se cortan",
                "B": "Una, porque se cortan en un punto del plano",
                "C": "Dos, una por cada recta dibujada",
                "D": "Infinitas, porque las rectas se superponen"}
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "¿Cuántas soluciones tiene el sistema formado por las dos rectas de la gráfica?",
        "opciones": opciones, "clave_resp": "A",
        "justificacion": ("Las dos rectas tienen la misma pendiente (%s) y cortan el eje vertical en puntos distintos (%s y %s), "
                          "así que son paralelas y no se intersecan. El sistema no tiene solución." % (num(m), num(b1), num(b2))),
        "distractores": {"B": "Supone un corte entre los dos puntos de corte del eje vertical, sin verificar la gráfica.",
                         "C": "Interpreta cada recta como una solución del sistema.",
                         "D": "Confunde rectas paralelas con rectas coincidentes."},
        "competencia": comp, "evidencia": ev, "categoria": "geometria",
        "contenido": "Relaciones de paralelismo y ortogonalidad entre rectas", "tipo_contenido": "generico",
        "ggb": ["f(x)=%sx+%s" % (num(m), num(b1)) if b1 >= 0 else "f(x)=%sx-%s" % (num(m), num(-b1)),
                "g(x)=%sx+%s" % (num(m), num(b2)) if b2 >= 0 else "g(x)=%sx-%s" % (num(m), num(-b2))],
        "estilo": estilo_de([], ["f", "g"]),
        "ventana": caja([(0, b1), (0, b2), (2, 2 * m + b1), (2, 2 * m + b2)]), "cuadrado": True,
    }

def f_raices(grado, r1, r2, historia, titulo, comp="formulacion", ev="2.3"):
    b = -(r1 + r2); c = r1 * r2
    correcta = "(%s, 0) y (%s, 0)" % (num(min(r1, r2)), num(max(r1, r2)))
    opciones = {"A": correcta, "B": "(%s, 0) y (%s, 0)" % (num(-min(r1, r2)), num(-max(r1, r2))),
                "C": "(0, %s) y (0, %s)" % (num(min(r1, r2)), num(max(r1, r2))),
                "D": "(%s, 0) y (%s, 0)" % (num(min(r1, r2)), num(max(r1, r2) + 1))}
    if len(set(opciones.values())) < 4:
        opciones["D"] = "(%s, 0) y (%s, 0)" % (num(min(r1, r2) - 1), num(max(r1, r2)))
    expr = "h(x)=x^2%+dx%+d" % (b, c)
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "¿En qué puntos la parábola de la gráfica corta al eje horizontal?",
        "opciones": opciones, "clave_resp": "A",
        "justificacion": ("La curva cruza el eje horizontal en x = %s y x = %s, y en esos puntos la altura es cero. "
                          "Por eso los cortes son (%s, 0) y (%s, 0), que además son las soluciones de x² %+d x %+d = 0." %
                          (num(min(r1, r2)), num(max(r1, r2)), num(min(r1, r2)), num(max(r1, r2)), b, c)),
        "distractores": {"B": "Cambia el signo de las dos raíces.",
                         "C": "Invierte el orden de las coordenadas y busca los cortes con el eje vertical.",
                         "D": "Desplaza una de las raíces una unidad."},
        "competencia": comp, "evidencia": ev, "categoria": "algebra_calculo",
        "contenido": "Representación gráfica y algebraica de funciones racionales, trigonométricas, polinomiales, exponenciales y logarítmicas; propiedades básicas, periodicidad, dominios y rangos, condiciones de crecimiento e intersecciones con otras funciones",
        "tipo_contenido": "no_generico", "ggb": [expr.replace("+-", "-")],
        "estilo": estilo_de([], ["h"]),
        "ventana": caja([(r, 0) for r in (r1, r2)] + [((r1 + r2) / 2.0, -1)]), "cuadrado": True,
    }

def f_vertice(grado, h0, k, historia, titulo, comp="formulacion", ev="2.3"):
    correcta = "(%s, %s)" % (num(h0), num(k))
    opciones = {"A": correcta, "B": "(%s, %s)" % (num(-h0), num(k)),
                "C": "(%s, %s)" % (num(h0), num(-k)), "D": "(%s, %s)" % (num(-h0), num(-k))}
    expr = "h(x)=(x%+d)^2%+d" % (-h0, k)
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "¿Cuál es el vértice de la parábola que aparece en la gráfica?",
        "opciones": opciones, "clave_resp": "A",
        "justificacion": ("La curva alcanza su punto extremo en x = %s y allí la altura es %s, así que el vértice es (%s, %s). "
                          "A partir de ese punto la gráfica vuelve a abrirse hacia arriba." %
                          (num(h0), num(k), num(h0), num(k))),
        "distractores": {"B": "Cambia el signo de la coordenada horizontal del vértice.",
                         "C": "Cambia el signo de la coordenada vertical del vértice.",
                         "D": "Cambia el signo de las dos coordenadas."},
        "competencia": comp, "evidencia": ev, "categoria": "algebra_calculo",
        "contenido": "Representación gráfica y algebraica de funciones racionales, trigonométricas, polinomiales, exponenciales y logarítmicas; propiedades básicas, periodicidad, dominios y rangos, condiciones de crecimiento e intersecciones con otras funciones",
        "tipo_contenido": "no_generico", "ggb": [expr.replace("+-", "-")],
        "estilo": estilo_de([], ["h"]),
        "ventana": caja([(h0, k), (h0 - 1, k + 1), (h0 + 1, k + 1), (h0, k + 3)]), "cuadrado": True,
    }

def f_razon(grado, a, b_, historia, titulo, unidad="unidades", comp="interpretacion", ev="1.2"):
    razon = (b_[1] - a[1]) / float(b_[0] - a[0])
    alts = alternativas(razon, [b_[1], b_[1] - a[1], round(razon / 2, 2), razon + 2])
    opciones = {"A": num(razon), "B": num(alts[0]), "C": num(alts[1]), "D": num(alts[2])}
    clave = [k for k, v in opciones.items() if v == num(razon)][0]
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "¿Cuál es la razón de cambio de la situación representada, en %s por unidad de tiempo?" % unidad,
        "opciones": opciones, "clave_resp": clave,
        "justificacion": ("La recta pasa por (%s, %s) y (%s, %s). La razón de cambio es el cambio en y dividido entre el cambio en x: "
                          "(%s − %s) ÷ (%s − %s) = %s." % (num(a[0]), num(a[1]), num(b_[0]), num(b_[1]),
                                                            num(b_[1]), num(a[1]), num(b_[0]), num(a[0]), num(razon))),
        "distractores": {"B": "Toma el último valor de la gráfica como si fuera la razón de cambio.",
                         "C": "Calcula solo el cambio total en y y se detiene ahí.",
                         "D": "Divide la razón de cambio entre dos sin justificación."},
        "competencia": comp, "evidencia": ev, "categoria": "estadistica",
        "contenido": "Diferentes tipos de representación de datos (tablas y gráficas)", "tipo_contenido": "generico",
        "ggb": ["A=(%s,%s)" % (num(a[0]), num(a[1])), "B=(%s,%s)" % (num(b_[0]), num(b_[1])), "r=Line(A,B)"],
        "estilo": estilo_de(["A", "B"], ["r"]),
        "ventana": caja([a, b_]), "cuadrado": False,
    }

def f_proporcional(grado, k, historia, titulo, comp="formulacion", ev="2.1"):
    opciones = {"A": num(k), "B": num(k * 2), "C": num(round(1.0 / k, 2)), "D": num(k + 1)}
    if len(set(opciones.values())) < 4:
        opciones["D"] = num(k + 2)
    return {
        "titulo": titulo, "contexto": historia,
        "enunciado": "¿Cuál es la constante de proporcionalidad de la recta que pasa por el origen?",
        "opciones": opciones, "clave_resp": "A",
        "justificacion": ("La recta pasa por (0, 0) y por (1, %s), así que cada unidad de x produce %s unidades de y. "
                          "La constante de proporcionalidad es %s." % (num(k), num(k), num(k))),
        "distractores": {"B": "Duplica la constante al tomar el valor de y para x = 2.",
                         "C": "Calcula el recíproco de la constante.",
                         "D": "Suma una unidad a la constante."},
        "competencia": comp, "evidencia": ev, "categoria": "algebra_calculo",
        "contenido": "Relaciones lineales y afines y razones de cambio (tasas de interés, tasas cambiarias, velocidad, aceleración, etcétera)",
        "tipo_contenido": "generico", "ggb": ["f(x)=%sx" % num(k)],
        "estilo": estilo_de([], ["f"]), "ventana": caja([(0, 0), (3, 3 * k)]), "cuadrado": True,
    }

# ---------------- historias ----------------
def H(tema, extra=""):
    base = {
     "agua": "En una vivienda de Bucaramanga la familia anotó durante varias semanas el consumo de agua de la factura para revisar sus hábitos y reducir el gasto del próximo semestre.",
     "tienda": "En la tienda del barrio la dueña registró el precio de varios productos según la cantidad comprada para explicar a sus clientes cómo cambia el total y evitar confusiones en el cobro.",
     "bus": "Un bus intermunicipal viaja a velocidad constante por una carretera plana y el conductor anotó la distancia recorrida frente al tiempo para calcular cuánto avanzará en los próximos viajes.",
     "cultivo": "En la huerta escolar los estudiantes midieron el crecimiento de una planta cada semana y ubicaron los datos en un plano cartesiano para comparar el desarrollo con el de otros cursos.",
     "cancha": "En la clase de educación física los estudiantes dibujaron la cancha en un plano cartesiano, tomando como unidad un metro, para calcular recorridos y distancias entre puntos de referencia.",
     "mapa": "En una salida pedagógica por el barrio los estudiantes ubicaron en un plano cartesiano la casa de cada compañero y la tienda de hidratación, con el fin de organizar el recorrido.",
     "ahorro": "Una estudiante de grado quinto guarda cada semana una cantidad fija de dinero en su alcancía y registró en un plano cartesiano cuánto tenía acumulado después de varias semanas.",
     "panaderia": "En la panadería del barrio se registró la cantidad de panes producidos por hora desde que se enciende el horno, para estimar la producción de las horas siguientes y programar la jornada.",
     "flete": "En una empresa de mensajería el costo de enviar un paquete se modela con una recta donde el eje horizontal representa los kilogramos y el vertical el costo en miles de pesos.",
     "taller": "En el taller de bicicletas el mecánico registró cuántas reparaciones alcanza por día y representó los datos con una recta para organizar los turnos de trabajo de la semana.",
     "arepas": "En una fábrica de arepas el costo medio de producción en función del número de docenas se modela con una parábola que abre hacia arriba durante la jornada.",
     "deporte": "En el campeonato del colegio se registró la cantidad de puntos anotados por partido y los estudiantes representaron los datos en un plano cartesiano para comparar el rendimiento.",
     "feria": "En la feria de ciencias un equipo representó con rectas las ganancias de dos puestos de comida y discutieron qué significa que las rectas no se crucen en el plano.",
     "terreno": "Una familia quiere sembrar hortalizas en un terreno triangular y, con ayuda de una cinta métrica, ubicó los vértices en un plano cartesiano donde cada unidad representa un metro.",
    }
    texto = base[tema]
    if extra:
        texto += " " + extra
    return texto

ITEMS = []
contador = {5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0}
def agregar(grado, item, dificultad="media", tipo_contexto="familiar_personal", afirmacion=None):
    contador[grado] += 1
    item["clave"] = "sit-math-geo-g%d-%02d" % (grado, contador[grado])
    item["grado"] = grado
    item["dificultad"] = dificultad
    item["tipo_contexto"] = tipo_contexto
    item["afirmacion"] = afirmacion or {"interpretacion": "1", "formulacion": "2", "argumentacion": "3"}[item["competencia"]]
    v = item["ventana"]
    ancho = v[1] - v[0]; alto = v[3] - v[2]
    proporcion = max(ancho, alto) / max(min(ancho, alto), 0.001)
    if proporcion > 2.0:
        item["cuadrado"] = False      # ejes independientes: la ventana sería ilegible en 1:1
    item["proporcion"] = round(proporcion, 2)
    ITEMS.append(item)

# ---- GRADO 5 (9 nuevos) ----
agregar(5, f_puntos(5, [("P",1,4),("Q",2,1),("R",3,3),("S",4,2)], "Q", H("mapa"), "Ubicar la casa de un compañero", ), "baja")
agregar(5, f_puntos(5, [("A",0,2),("B",1,0),("C",3,1),("D",2,3)], "C", H("cancha"), "Localizar la tienda del barrio"), "baja")
agregar(5, f_leer_recta(5, 3, 0, 4, H("ahorro"), "Ahorro semanal", "unidades monetarias"), "baja", "familiar_personal")
agregar(5, f_leer_recta(5, 1, 2, 5, H("agua"), "Litros consumidos", "litros"), "baja", "familiar_personal")
agregar(5, f_puntos(5, [("M",1,1),("N",2,4),("O",4,3),("P",5,0)], "O", H("feria"), "Ubicar el puesto de comidas"), "baja")
agregar(5, f_leer_recta(5, 2, 0, 4, H("tienda"), "Precio total", "pesos"), "baja", "laboral_ocupacional")
agregar(5, f_leer_recta(5, 2, 0, 5, H("deporte"), "Puntos anotados", "puntos"), "baja", "comunitario_social")
agregar(5, f_puntos(5, [("A",0,3),("B",2,0),("C",3,4),("D",4,1)], "A", H("mapa"), "Ubicar la casa de la esquina"), "baja")
agregar(5, f_leer_recta(5, 1, 4, 2, H("cultivo"), "Altura de la planta", "centímetros"), "baja", "matematico_cientifico")

# ---- GRADO 6 (9 nuevos) ----
agregar(6, f_puntos(6, [("A",-2,1),("B",1,-2),("C",2,3),("D",-1,-3)], "B", H("mapa"), "Ubicar la tienda con coordenadas negativas"), "media")
agregar(6, f_puntos(6, [("P",2,5),("Q",-3,2),("R",-1,-4),("S",4,-2)], "Q", H("cancha"), "Marcar la portería en el plano"), "media")
agregar(6, f_leer_recta(6, 2, 1, 3, H("flete"), "Miles de pesos", "miles de pesos"), "media", "laboral_ocupacional")
agregar(6, f_leer_recta(6, 3, 0, 4, H("tienda"), "Costo total", "pesos"), "media", "laboral_ocupacional")
agregar(6, f_proporcional(6, 4, H("cultivo"), "Proporción del crecimiento"), "media", "matematico_cientifico")
agregar(6, f_punto_medio(6, (2,1), (6,5), H("cancha"), "Punto medio del recorrido"), "media", "comunitario_social")
agregar(6, f_leer_recta(6, 5, 0, 4, H("deporte"), "Puntos por partido", "puntos"), "media", "comunitario_social")
agregar(6, f_leer_recta(6, 3, 0, 5, H("panaderia"), "Panes producidos", "panes"), "media", "laboral_ocupacional")
agregar(6, f_puntos(6, [("A",5,2),("B",3,4),("C",1,3),("D",2,1)], "A", H("feria"), "Ubicar el puesto de artesanías"), "media")

# ---- GRADO 7 (9 nuevos) ----
agregar(7, f_pendiente(7, 3, 1, H("flete"), "Pendiente del costo"), "media", "laboral_ocupacional")
agregar(7, f_pendiente(7, 2, -4, H("tienda"), "Inclinación de la recta"), "media", "laboral_ocupacional")
agregar(7, f_pendiente(7, (1,2), 1, H("agua"), "Pendiente del consumo"), "alta", "familiar_personal")
agregar(7, f_proporcional(7, 6, H("panaderia"), "Producción proporcional"), "media", "laboral_ocupacional")
agregar(7, f_proporcional(7, 8, H("deporte"), "Puntos por partido"), "media", "comunitario_social")
agregar(7, f_ecuacion(7, 2, 3, H("flete"), "Ecuación del costo"), "media", "laboral_ocupacional")
agregar(7, f_ecuacion(7, 3, -2, H("tienda"), "Ecuación del precio"), "media", "laboral_ocupacional")
agregar(7, f_leer_recta(7, 5, 2, 4, H("taller"), "Reparaciones acumuladas", "reparaciones"), "media", "laboral_ocupacional")
agregar(7, f_leer_recta(7, 4, -3, 5, H("agua"), "Litros ahorrados", "litros"), "alta", "familiar_personal")

# ---- GRADO 8 (9 nuevos) ----
agregar(8, f_distancia(8, (1,2), (4,6), H("cancha"), "Distancia entre dos puntos"), "media", "comunitario_social")
agregar(8, f_distancia(8, (-2,-1), (4,7), H("mapa"), "Recorrido en línea recta"), "alta", "comunitario_social")
agregar(8, f_punto_medio(8, (-3,2), (5,8), H("terreno"), "Punto medio del lindero"), "media", "familiar_personal")
agregar(8, f_area_triangulo(8, (0,0), (8,0), (3,6), H("terreno"), "Área del terreno"), "media", "familiar_personal")
agregar(8, f_area_triangulo(8, (0,0), (6,0), (4,5), H("cultivo"), "Área del cultivo"), "alta", "matematico_cientifico")
agregar(8, f_pendiente(8, 2, 5, H("bus"), "Pendiente de la distancia"), "media", "laboral_ocupacional")
agregar(8, f_pendiente(8, -3, 1, H("agua"), "Pendiente negativa"), "alta", "familiar_personal")
agregar(8, f_ecuacion(8, -2, 4, H("taller"), "Ecuación del taller"), "alta", "laboral_ocupacional")
agregar(8, f_ecuacion(8, -4, 2, H("deporte"), "Ecuación del rendimiento"), "alta", "comunitario_social")

# ---- GRADO 9 (9 nuevos) ----
agregar(9, f_interseccion(9, 2, 1, -1, 7, H("feria"), "Punto de equilibrio de dos puestos"), "media", "comunitario_social")
agregar(9, f_interseccion(9, 1, 1, -2, 10, H("flete"), "Cruce de dos tarifas"), "alta", "laboral_ocupacional")
agregar(9, f_paralelas(9, 2, 1, -4, H("feria"), "Rectas que no se cruzan"), "alta", "comunitario_social")
agregar(9, f_paralelas(9, -3, 2, 5, H("taller"), "Sistemas sin solución"), "alta", "laboral_ocupacional")
agregar(9, f_pendiente(9, 5, -2, H("panaderia"), "Ritmo de producción"), "media", "laboral_ocupacional")
agregar(9, f_pendiente(9, (-1,2), 3, H("agua"), "Pendiente fraccionaria"), "alta", "familiar_personal")
agregar(9, f_razon(9, (0,40), (4,120), H("panaderia"), "Razón de cambio de la producción", "panes"), "media", "laboral_ocupacional")
agregar(9, f_razon(9, (0,8), (3,20), H("cultivo"), "Razón de crecimiento", "centímetros"), "media", "matematico_cientifico")
agregar(9, f_ecuacion(9, -2, 5, H("deporte"), "Ecuación del puntaje"), "alta", "comunitario_social")

# ---- GRADO 10 (8 nuevos) ----
agregar(10, f_raices(10, 1, 3, H("arepas"), "Cortes con el eje horizontal"), "media", "laboral_ocupacional")
agregar(10, f_raices(10, -2, 4, H("arepas"), "Raíces de la parábola del costo"), "alta", "laboral_ocupacional")
agregar(10, f_vertice(10, 3, 2, H("arepas"), "Vértice del costo medio"), "media", "laboral_ocupacional")
agregar(10, f_vertice(10, -1, -4, H("agua"), "Punto mínimo del consumo"), "alta", "familiar_personal")
agregar(10, f_razon(10, (0,4), (3,22), H("deporte"), "Razón de cambio del puntaje", "puntos"), "media", "comunitario_social")
agregar(10, f_razon(10, (0,10), (4,30), H("bus"), "Razón de cambio del recorrido", "kilómetros"), "media", "laboral_ocupacional")
agregar(10, f_interseccion(10, 3, -2, -1, 10, H("feria"), "Encuentro de dos rectas"), "alta", "comunitario_social")
agregar(10, f_leer_recta(10, 6, -4, 3, H("flete"), "Costo del envío", "miles de pesos"), "media", "laboral_ocupacional")

# ---- GRADO 11 (7 nuevos) ----
agregar(11, f_vertice(11, 4, -3, H("arepas"), "Vértice de la parábola del costo"), "media", "laboral_ocupacional")
agregar(11, f_vertice(11, -2, 1, H("cultivo"), "Mínimo del rendimiento"), "alta", "matematico_cientifico")
agregar(11, f_raices(11, -3, 2, H("agua"), "Raíces del modelo cuadrático"), "alta", "familiar_personal")
agregar(11, f_razon(11, (0,120), (5,320), H("panaderia"), "Razón de cambio de la producción", "panes"), "media", "laboral_ocupacional")
agregar(11, f_razon(11, (0,15), (6,75), H("bus"), "Razón de cambio del recorrido", "kilómetros"), "media", "laboral_ocupacional")
agregar(11, f_interseccion(11, 2, 4, -1, 13, H("feria"), "Cruce de dos modelos lineales"), "alta", "comunitario_social")
agregar(11, f_proporcional(11, 7, H("taller"), "Constante del taller"), "media", "laboral_ocupacional")

# ---------------- validación ----------------
problemas = []
for it in ITEMS:
    if len(it["contexto"]) < 90: problemas.append((it["clave"], "contexto corto"))
    if len(it["enunciado"]) < 15: problemas.append((it["clave"], "enunciado corto"))
    if sorted(it["opciones"]) != ["A", "B", "C", "D"]: problemas.append((it["clave"], "opciones"))
    if len(set(it["opciones"].values())) != 4: problemas.append((it["clave"], "opciones repetidas: " + str(it["opciones"])))
    if it["clave_resp"] not in "ABCD": problemas.append((it["clave"], "clave invalida"))
    if len(it["justificacion"]) < 20: problemas.append((it["clave"], "justificacion corta"))
    if len(it["distractores"]) != 3: problemas.append((it["clave"], "distractores != 3"))
    if it["clave_resp"] in it["distractores"]: problemas.append((it["clave"], "distractor en la clave"))
print("ítems generados:", len(ITEMS))
print("por grado:", {g: c for g, c in sorted(contador.items())})
print("problemas:", problemas if problemas else "ninguno")

ruta = "/media/iovalenciat/Datos5/01-Apps/App Prueba Saber/herramientas/geogebra/items-graficas-grados.json"
json.dump(ITEMS, open(ruta, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("escrito:", ruta, os.path.getsize(ruta), "bytes")
