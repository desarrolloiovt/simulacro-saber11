#!/usr/bin/env python3
"""Genera 70 ítems de figuras planas en contexto (10 por grado) para GeoGebra.
Todas las respuestas se calculan con código."""
import json, math, os

PI = 3.14
AZUL = [20, 110, 180]
ROJO = [200, 30, 60]
GRIS = [90, 90, 100]

def coord(v):
    """Número para comandos de GeoGebra: punto decimal, nunca coma."""
    v = round(float(v), 4)
    if v.is_integer():
        return str(int(v))
    return ("%.4f" % v).rstrip("0").rstrip(".")


def fmt(v):
    if isinstance(v, float):
        v = round(v, 2)
        if v.is_integer(): return str(int(v))
        return ("%.2f" % v).rstrip("0").rstrip(".").replace(".", ",")
    return str(v)

def alts(correcta, candidatos, redondeo=2):
    salida = []
    for c in list(candidatos) + [correcta + 1, correcta - 1, correcta + 2, correcta * 2, correcta + 5]:
        c = round(c, redondeo)
        if abs(c - correcta) > 1e-9 and c not in salida and c > 0:
            salida.append(c)
        if len(salida) == 3: break
    return salida

def opciones(correcta, candidatos):
    a = alts(correcta, candidatos)
    return {"A": fmt(correcta), "B": fmt(a[0]), "C": fmt(a[1]), "D": fmt(a[2])}, "A"

def caja(coords, margen_rel=0.12):
    xs = [c[0] for c in coords]; ys = [c[1] for c in coords]
    mx = (max(xs) - min(xs)) * margen_rel + 0.4
    my = (max(ys) - min(ys)) * margen_rel + 0.4
    return [min(xs) - mx, max(xs) + mx, min(ys) - my, max(ys) + my]

def seg(nombre, a, b, ggb, etiquetas, texto=None, color=AZUL, grosor=6, punteado=False):
    ggb.append("%s=Segment((%s,%s),(%s,%s))" % (nombre, coord(a[0]), coord(a[1]), coord(b[0]), coord(b[1])))
    if texto is not None:
        etiquetas.append([nombre, texto])

def fig_perimetro_area(a, b, historia, titulo, preguntar="area", dibujo="rectangulo", unidad="m"):
    ggb, etiquetas = [], []
    A, B, C, D = (0, 0), (a, 0), (a, b), (0, b)
    seg("sAB", A, B, ggb, etiquetas, "%s %s" % (fmt(a), unidad))
    seg("sBC", B, C, ggb, etiquetas, "%s %s" % (fmt(b), unidad))
    seg("sCD", C, D, ggb, etiquetas, "%s %s" % (fmt(a), unidad))
    seg("sDA", D, A, ggb, etiquetas, "%s %s" % (fmt(b), unidad))
    if preguntar == "area":
        correcta = a * b
        preg = "¿Cuál es el área de la figura?"
        just = ("El área de un rectángulo es base por altura: %s %s × %s %s = %s %s²." %
                (fmt(a), unidad, fmt(b), unidad, fmt(correcta), unidad))
        cands = [2 * (a + b), a + b, a * b / 2.0]
    else:
        correcta = 2 * (a + b)
        preg = "¿Cuál es el perímetro de la figura?"
        just = ("El perímetro es la suma de los cuatro lados: %s + %s + %s + %s = %s %s." %
                (fmt(a), fmt(b), fmt(a), fmt(b), fmt(correcta), unidad))
        cands = [a * b, a + b, 2 * a + b]
    ops, clave = opciones(correcta, cands)
    return {"titulo": titulo, "contexto": historia, "enunciado": preg, "opciones": ops, "clave_resp": clave,
            "justificacion": just + " Las medidas están rotuladas en la figura.",
            "distractores": {"B": "Suma solo dos lados en lugar de usar la fórmula completa.",
                             "C": "Confunde perímetro con área o suma longitudes sin repetir los lados iguales.",
                             "D": "Divide entre dos cuando la fórmula no lo pide."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Triángulos, círculos, paralelogramos, esferas, paralelepípedos rectos, cilindros y sus medidas",
            "tipo_contenido": "generico", "ggb": ggb, "etiquetas": etiquetas,
            "ventana": caja([A, B, C, D]), "cuadrado": True, "modo": "figura"}

def fig_cuadrado(l, historia, titulo, preguntar="area"):
    return fig_perimetro_area(l, l, historia, titulo, preguntar)

def fig_triangulo_perimetro(a, b, c, historia, titulo, unidad="m"):
    # A en (0,0), B en (c,0); C por intersección de circunferencias
    x = (b * b + c * c - a * a) / (2.0 * c)
    y = math.sqrt(max(b * b - x * x, 0.01))
    A, B, C = (0, 0), (c, 0), (x, y)
    ggb, et = [], []
    seg("sAB", A, B, ggb, et, "%s %s" % (fmt(c), unidad))
    seg("sBC", B, C, ggb, et, "%s %s" % (fmt(a), unidad))
    seg("sCA", C, A, ggb, et, "%s %s" % (fmt(b), unidad))
    correcta = a + b + c
    ops, clave = opciones(correcta, [a * b, max(a, b, c), (a + b + c) / 2.0])
    return {"titulo": titulo, "contexto": historia,
            "enunciado": "¿Cuál es el perímetro del triángulo de la figura?",
            "opciones": ops, "clave_resp": clave,
            "justificacion": ("El perímetro es la suma de los tres lados: %s + %s + %s = %s %s, tal como aparecen rotulados en la figura." %
                              (fmt(a), fmt(b), fmt(c), fmt(correcta), unidad)),
            "distractores": {"B": "Multiplica dos lados como si la figura fuera un rectángulo.",
                             "C": "Toma solo el lado mayor y olvida los otros dos.",
                             "D": "Calcula el semiperímetro y lo presenta como perímetro."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Triángulos, círculos, paralelogramos, esferas, paralelepípedos rectos, cilindros y sus medidas",
            "tipo_contenido": "generico", "ggb": ggb, "etiquetas": et,
            "ventana": caja([A, B, C]), "cuadrado": True, "modo": "figura"}

def fig_triangulo_area(base, altura, historia, titulo, unidad="m"):
    A, B = (0, 0), (base, 0)
    C = (base * 0.35, altura)
    pie = (base * 0.35, 0)
    ggb, et = [], []
    seg("sAB", A, B, ggb, et, "%s %s" % (fmt(base), unidad))
    seg("sBC", B, C, ggb, et)
    seg("sCA", C, A, ggb, et)
    seg("sAltura", C, pie, ggb, et, "%s %s" % (fmt(altura), unidad), color=GRIS, grosor=4)
    correcta = base * altura / 2.0
    ops, clave = opciones(correcta, [base * altura, base + altura, base * altura / 3.0])
    return {"titulo": titulo, "contexto": historia,
            "enunciado": "¿Cuál es el área del triángulo de la figura?",
            "opciones": ops, "clave_resp": clave,
            "justificacion": ("El área de un triángulo es base por altura dividido entre dos: %s × %s ÷ 2 = %s %s². "
                              "La altura está marcada con línea punteada en la figura." %
                              (fmt(base), fmt(altura), fmt(correcta), unidad)),
            "distractores": {"B": "Calcula base por altura y olvida dividir entre dos.",
                             "C": "Suma la base y la altura en lugar de multiplicarlas.",
                             "D": "Divide entre tres en lugar de entre dos."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Triángulos, círculos, paralelogramos, esferas, paralelepípedos rectos, cilindros y sus medidas",
            "tipo_contenido": "generico", "ggb": ggb, "etiquetas": et,
            "ventana": caja([A, B, C]), "cuadrado": True, "modo": "figura"}

def fig_paralelogramo(base, altura, desplaz, historia, titulo, preguntar="area", unidad="m"):
    A, B = (0, 0), (base, 0)
    D, C = (desplaz, altura), (base + desplaz, altura)
    ggb, et = [], []
    seg("sAB", A, B, ggb, et, "%s %s" % (fmt(base), unidad))
    seg("sBC", B, C, ggb, et)
    seg("sCD", C, D, ggb, et)
    seg("sDA", D, A, ggb, et)
    seg("sAltura", D, (desplaz, 0), ggb, et, "%s %s" % (fmt(altura), unidad), color=GRIS, grosor=4)
    if preguntar == "area":
        correcta = base * altura
        preg = "¿Cuál es el área del paralelogramo de la figura?"
        just = ("El área del paralelogramo es base por altura: %s × %s = %s %s². La altura es el segmento punteado, no el lado inclinado." %
                (fmt(base), fmt(altura), fmt(correcta), unidad))
        cands = [base * altura / 2.0, base + altura, base * (altura + desplaz)]
    else:
        lado = round(math.hypot(desplaz, altura), 2)
        correcta = 2 * (base + lado)
        preg = "¿Cuál es el perímetro del paralelogramo de la figura?"
        just = ("Cada lado inclinado mide %s %s. El perímetro es %s + %s + %s + %s = %s %s." %
                (fmt(lado), unidad, fmt(base), fmt(lado), fmt(base), fmt(lado), fmt(correcta), unidad))
        cands = [base * altura, 2 * base + altura, base + 2 * altura]
    ops, clave = opciones(correcta, cands)
    return {"titulo": titulo, "contexto": historia, "enunciado": preg, "opciones": ops, "clave_resp": clave,
            "justificacion": just, "distractores": {"B": "Usa el lado inclinado como altura o divide entre dos.",
                                                    "C": "Suma longitudes en lugar de multiplicar base por altura.",
                                                    "D": "Combina medidas que no corresponden a la fórmula."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Triángulos, círculos, paralelogramos, esferas, paralelepípedos rectos, cilindros y sus medidas",
            "tipo_contenido": "generico", "ggb": ggb, "etiquetas": et,
            "ventana": caja([A, B, C, D]), "cuadrado": True, "modo": "figura"}

def fig_trapecio(base_mayor, base_menor, altura, historia, titulo, unidad="m"):
    x0 = (base_mayor - base_menor) / 2.0
    A, B = (0, 0), (base_mayor, 0)
    C, D = (x0 + base_menor, altura), (x0, altura)
    ggb, et = [], []
    seg("sAB", A, B, ggb, et, "%s %s" % (fmt(base_mayor), unidad))
    seg("sBC", B, C, ggb, et)
    seg("sCD", C, D, ggb, et, "%s %s" % (fmt(base_menor), unidad))
    seg("sDA", D, A, ggb, et)
    seg("sAltura", D, (x0, 0), ggb, et, "%s %s" % (fmt(altura), unidad), color=GRIS, grosor=4)
    correcta = (base_mayor + base_menor) * altura / 2.0
    ops, clave = opciones(correcta, [base_mayor * altura, (base_mayor - base_menor) * altura / 2.0,
                                     base_mayor + base_menor + altura])
    return {"titulo": titulo, "contexto": historia,
            "enunciado": "¿Cuál es el área del trapecio de la figura?",
            "opciones": ops, "clave_resp": clave,
            "justificacion": ("El área del trapecio es (base mayor + base menor) × altura ÷ 2 = (%s + %s) × %s ÷ 2 = %s %s²." %
                              (fmt(base_mayor), fmt(base_menor), fmt(altura), fmt(correcta), unidad)),
            "distractores": {"B": "Multiplica solo la base mayor por la altura.",
                             "C": "Resta las bases en lugar de sumarlas.",
                             "D": "Suma las longitudes como si fuera un perímetro."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Sólidos y figuras geométricas, como pirámides y polígonos de más de cuatro lados",
            "tipo_contenido": "no_generico", "ggb": ggb, "etiquetas": et,
            "ventana": caja([A, B, C, D]), "cuadrado": True, "modo": "figura"}

def fig_circulo(radio, historia, titulo, preguntar="area", unidad="m"):
    ggb, et = [], []
    ggb.append("M=(0,0)")
    ggb.append("c=Circle(M,%s)" % coord(radio))
    ggb.append("sRadio=Segment(M,(%s,0))" % coord(radio))
    et.append(["sRadio", "r = %s %s" % (fmt(radio), unidad)])
    if preguntar == "area":
        correcta = PI * radio * radio
        preg = "¿Cuál es el área del círculo de la figura? (usa π = 3,14)"
        just = ("El área del círculo es π × r² = 3,14 × %s² = 3,14 × %s = %s %s²." %
                (fmt(radio), fmt(radio * radio), fmt(correcta), unidad))
        cands = [2 * PI * radio, PI * radio, PI * radio * radio / 2.0]
    else:
        correcta = 2 * PI * radio
        preg = "¿Cuál es la longitud de la circunferencia de la figura? (usa π = 3,14)"
        just = ("La longitud de la circunferencia es 2 × π × r = 2 × 3,14 × %s = %s %s." % (fmt(radio), fmt(correcta), unidad))
        cands = [PI * radio * radio, PI * radio, 2 * PI * radio * radio]
    ops, clave = opciones(correcta, cands)
    return {"titulo": titulo, "contexto": historia, "enunciado": preg, "opciones": ops, "clave_resp": clave,
            "justificacion": just, "distractores": {"B": "Confunde el área con el perímetro o el radio.",
                                                     "C": "Usa el radio sin elevarlo al cuadrado.",
                                                     "D": "Aplica la fórmula del otro cálculo (área por perímetro)."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Triángulos, círculos, paralelogramos, esferas, paralelepípedos rectos, cilindros y sus medidas",
            "tipo_contenido": "generico", "ggb": ggb, "etiquetas": et,
            "ventana": caja([(-radio, -radio), (radio, radio)]), "cuadrado": True, "modo": "figura"}

def fig_rombo(d_mayor, d_menor, historia, titulo, unidad="m"):
    A = (-d_mayor / 2.0, 0); B = (0, d_menor / 2.0); C = (d_mayor / 2.0, 0); D = (0, -d_menor / 2.0)
    ggb, et = [], []
    seg("sAB", A, B, ggb, et); seg("sBC", B, C, ggb, et); seg("sCD", C, D, ggb, et); seg("sDA", D, A, ggb, et)
    seg("sDiagMayor", A, C, ggb, et, "%s %s" % (fmt(d_mayor), unidad), color=GRIS, grosor=4)
    seg("sDiagMenor", B, D, ggb, et, "%s %s" % (fmt(d_menor), unidad), color=GRIS, grosor=4)
    correcta = d_mayor * d_menor / 2.0
    ops, clave = opciones(correcta, [d_mayor * d_menor, (d_mayor + d_menor) / 2.0, d_mayor + d_menor])
    return {"titulo": titulo, "contexto": historia,
            "enunciado": "¿Cuál es el área del rombo de la figura?",
            "opciones": ops, "clave_resp": clave,
            "justificacion": ("El área del rombo es diagonal mayor por diagonal menor dividido entre dos: %s × %s ÷ 2 = %s %s²." %
                              (fmt(d_mayor), fmt(d_menor), fmt(correcta), unidad)),
            "distractores": {"B": "Multiplica las diagonales y olvida dividir entre dos.",
                             "C": "Promedia las diagonales en lugar de multiplicarlas.",
                             "D": "Suma las diagonales como si fueran lados."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Sólidos y figuras geométricas, como pirámides y polígonos de más de cuatro lados",
            "tipo_contenido": "no_generico", "ggb": ggb, "etiquetas": et,
            "ventana": caja([A, B, C, D]), "cuadrado": True, "modo": "figura"}

def fig_compuesta(a, b, c, d, historia, titulo, unidad="m"):
    # L: rectángulo a×b menos rectángulo c×d en la esquina superior derecha
    pts = [(0, 0), (a, 0), (a, b - d), (a - c, b - d), (a - c, b), (0, b)]
    nombres = ["s1", "s2", "s3", "s4", "s5", "s6"]
    textos = ["%s %s" % (fmt(a), unidad), "%s %s" % (fmt(b - d), unidad), "%s %s" % (fmt(c), unidad),
              "%s %s" % (fmt(d), unidad), "%s %s" % (fmt(a - c), unidad), "%s %s" % (fmt(b), unidad)]
    ggb, et = [], []
    for n, t, i in zip(nombres, textos, range(6)):
        seg(n, pts[i], pts[(i + 1) % 6], ggb, et, t)
    correcta = a * b - c * d
    perimetro = sum(math.dist(pts[i], pts[(i + 1) % 6]) for i in range(6))
    ops, clave = opciones(correcta, [a * b, perimetro, a * b + c * d])
    return {"titulo": titulo, "contexto": historia,
            "enunciado": "¿Cuál es el área de la figura compuesta que aparece en el dibujo?",
            "opciones": ops, "clave_resp": clave,
            "justificacion": ("La figura se puede ver como un rectángulo de %s × %s = %s %s² al que se le quita el rectángulo de %s × %s = %s %s². "
                              "El área es %s − %s = %s %s²." %
                              (fmt(a), fmt(b), fmt(a * b), unidad, fmt(c), fmt(d), fmt(c * d), unidad,
                               fmt(a * b), fmt(c * d), fmt(correcta), unidad)),
            "distractores": {"B": "Calcula el área del rectángulo completo y no resta la parte faltante.",
                             "C": "Suma todas las longitudes rotuladas como si fuera un perímetro.",
                             "D": "Suma el área de la parte faltante en lugar de restarla."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Sólidos y figuras geométricas, como pirámides y polígonos de más de cuatro lados",
            "tipo_contenido": "no_generico", "ggb": ggb, "etiquetas": et,
            "ventana": caja(pts), "cuadrado": True, "modo": "figura"}

def fig_pitagoras(cat1, cat2, historia, titulo, unidad="m"):
    A, B, C = (0, 0), (cat1, 0), (0, cat2)
    ggb, et = [], []
    seg("sAB", A, B, ggb, et, "%s %s" % (fmt(cat1), unidad))
    seg("sCA", C, A, ggb, et, "%s %s" % (fmt(cat2), unidad))
    seg("sBC", B, C, ggb, et, "?")
    hip = math.hypot(cat1, cat2)
    ops, clave = opciones(round(hip, 2), [cat1 + cat2, round(cat1 * cat2 / 2.0, 2), round(hip * 2, 2)])
    return {"titulo": titulo, "contexto": historia,
            "enunciado": "El triángulo de la figura es rectángulo. ¿Cuánto mide el lado marcado con el signo de interrogación?",
            "opciones": ops, "clave_resp": clave,
            "justificacion": ("Por el teorema de Pitágoras, la hipotenusa al cuadrado es la suma de los cuadrados de los cateto: %s² + %s² = %s + %s = %s, "
                              "y su raíz es %s %s." % (fmt(cat1), fmt(cat2), fmt(cat1 ** 2), fmt(cat2 ** 2),
                                                       fmt(cat1 ** 2 + cat2 ** 2), fmt(round(hip, 2)), unidad)),
            "distractores": {"B": "Suma los catetos como si la figura fuera una línea recta.",
                             "C": "Calcula el área del triángulo en lugar del lado faltante.",
                             "D": "Duplica la hipotenusa."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Teoremas clásicos, como el de Pitágoras y el de Tales", "tipo_contenido": "no_generico",
            "ggb": ggb, "etiquetas": et, "ventana": caja([A, B, C]), "cuadrado": True, "modo": "figura"}

def fig_pitagoras_cateto(hip, cateto, historia, titulo, unidad="m"):
    otro = math.sqrt(max(hip * hip - cateto * cateto, 0.01))
    A, B, C = (0, 0), (round(otro, 2), 0), (0, cateto)
    ggb, et = [], []
    seg("sAB", A, B, ggb, et, "?")
    seg("sCA", C, A, ggb, et, "%s %s" % (fmt(cateto), unidad))
    seg("sBC", B, C, ggb, et, "%s %s" % (fmt(hip), unidad))
    ops, clave = opciones(round(otro, 2), [hip - cateto, hip + cateto, round(hip * hip - cateto * cateto, 2)])
    return {"titulo": titulo, "contexto": historia,
            "enunciado": "El triángulo de la figura es rectángulo. ¿Cuánto mide el cateto marcado con el signo de interrogación?",
            "opciones": ops, "clave_resp": clave,
            "justificacion": ("Por el teorema de Pitágoras, el cateto que falta es la raíz de la hipotenusa al cuadrado menos el cateto conocido: "
                              "raíz de %s² − %s² = raíz de %s − %s = raíz de %s = %s %s." %
                              (fmt(hip), fmt(cateto), fmt(hip ** 2), fmt(cateto ** 2),
                               fmt(round(hip ** 2 - cateto ** 2, 2)), fmt(round(otro, 2)), unidad)),
            "distractores": {"B": "Resta los lados directamente en lugar de usar sus cuadrados.",
                             "C": "Suma la hipotenusa y el cateto.",
                             "D": "Se queda en la diferencia de cuadrados y no extrae la raíz."},
            "competencia": "formulacion", "evidencia": "2.2", "categoria": "geometria",
            "contenido": "Teoremas clásicos, como el de Pitágoras y el de Tales", "tipo_contenido": "no_generico",
            "ggb": ggb, "etiquetas": et, "ventana": caja([A, B, C]), "cuadrado": True, "modo": "figura"}

ITEMS = []
contador = {g: 0 for g in range(5, 12)}

def agregar(grado, item, dificultad="media", tipo_contexto="familiar_personal"):
    contador[grado] += 1
    item["clave"] = "sit-math-fig-g%d-%02d" % (grado, contador[grado])
    item["grado"] = grado
    item["dificultad"] = dificultad
    item["tipo_contexto"] = tipo_contexto
    item["afirmacion"] = {"interpretacion": "1", "formulacion": "2", "argumentacion": "3"}[item["competencia"]]
    ITEMS.append(item)

def H(tema):
    b = {
     "terreno": "Una familia quiere cercar y sembrar un terreno cuya forma se muestra en la figura; todas las medidas están dadas en metros y corresponden a lo que midieron con cinta métrica en el lote.",
     "salon": "En el colegio se va a instalar un nuevo piso en un salón cuya forma aparece en la figura; las medidas se tomaron con una cinta métrica y se expresan en metros para comprar el material exacto.",
     "cancha": "En el barrio se adecuó una zona deportiva con la forma que muestra la figura; el comité necesita conocer sus medidas para calcular el material de la malla que se va a instalar.",
     "jardin": "En el proyecto de jardinería escolar los estudiantes diseñaron un jardín con la forma de la figura y anotaron las medidas en metros para comprar abono y tierra en la ferretería.",
     "ventana": "Un vidriero debe reponer el vidrio de una ventana con la forma de la figura; el dueño de la casa tomó las medidas en metros y las anotó sobre el dibujo para evitar errores en el pedido.",
     "tela": "En el taller de costura se va a cortar una pieza de tela con la forma de la figura; la modista anotó en metros cada medida para calcular cuánta tela necesita comprar.",
     "piscina": "En la unidad residencial se construirá una piscina infantil con la forma de la figura; el administrador necesita las medidas exactas, tomadas en metros, para cotizar los materiales.",
     "letrero": "Una empresa va a mandar a hacer un letrero con la forma de la figura; el diseñador entregó el dibujo con las medidas en metros para calcular el material y el costo del trabajo.",
     "huerta": "Los estudiantes del grado once diseñaron una huerta con la forma de la figura y registraron cada medida en metros para repartir el terreno entre los grupos del proyecto ambiental.",
     "azulejo": "En la remodelación del baño se van a cortar azulejos con la forma de la figura; el maestro anotó las medidas en metros para calcular la cantidad exacta de material.",
    }
    return b[tema]

# ---------------- GRADO 5 ----------------
agregar(5, fig_perimetro_area(8, 5, H("terreno"), "Área del terreno rectangular", "area"), "baja")
agregar(5, fig_perimetro_area(9, 6, H("salon"), "Perímetro del salón", "perimetro"), "baja", "comunitario_social")
agregar(5, fig_cuadrado(7, H("jardin"), "Área del jardín cuadrado", "area"), "baja")
agregar(5, fig_cuadrado(6, H("letrero"), "Perímetro del letrero cuadrado", "perimetro"), "baja", "laboral_ocupacional")
agregar(5, fig_triangulo_perimetro(6, 8, 10, H("cancha"), "Perímetro de la zona triangular"), "media", "comunitario_social")
agregar(5, fig_perimetro_area(10, 5, H("tela"), "Área de la pieza de tela", "area"), "media", "laboral_ocupacional")
agregar(5, fig_cuadrado(9, H("azulejo"), "Perímetro del azulejo cuadrado", "perimetro"), "media", "laboral_ocupacional")
agregar(5, fig_perimetro_area(10, 7, H("piscina"), "Perímetro de la piscina", "perimetro"), "media", "comunitario_social")
agregar(5, fig_triangulo_perimetro(5, 5, 6, H("huerta"), "Perímetro de la huerta triangular"), "media", "matematico_cientifico")
agregar(5, fig_perimetro_area(9, 5, H("ventana"), "Área del vidrio rectangular", "area"), "media", "familiar_personal")

# ---------------- GRADO 6 ----------------
agregar(6, fig_triangulo_area(8, 5, H("cancha"), "Área de la zona triangular"), "media", "comunitario_social")
agregar(6, fig_triangulo_area(10, 6, H("jardin"), "Área del jardín triangular"), "media", "matematico_cientifico")
agregar(6, fig_paralelogramo(9, 6, 2, H("terreno"), "Área del terreno en forma de paralelogramo", "area"), "media")
agregar(6, fig_perimetro_area(14, 8, H("salon"), "Área del piso del salón", "area"), "media", "comunitario_social")
agregar(6, fig_circulo(5, H("piscina"), "Longitud del borde de la piscina circular", "circunferencia"), "media", "comunitario_social")
agregar(6, fig_compuesta(8, 6, 3, 2, H("huerta"), "Área de la huerta en forma de L"), "alta", "matematico_cientifico")
agregar(6, fig_perimetro_area(9, 4, H("tela"), "Perímetro de la pieza rectangular", "perimetro"), "media", "laboral_ocupacional")
agregar(6, fig_triangulo_perimetro(7, 7, 4, H("letrero"), "Perímetro del letrero triangular"), "baja", "laboral_ocupacional")
agregar(6, fig_cuadrado(8, H("azulejo"), "Área del azulejo cuadrado", "area"), "baja", "laboral_ocupacional")
agregar(6, fig_triangulo_area(12, 7, H("terreno"), "Área del terreno triangular"), "alta")

# ---------------- GRADO 7 ----------------
agregar(7, fig_trapecio(12, 7, 5, H("terreno"), "Área del terreno en forma de trapecio"), "alta")
agregar(7, fig_circulo(6, H("jardin"), "Área del jardín circular", "area"), "media", "matematico_cientifico")
agregar(7, fig_rombo(10, 6, H("letrero"), "Área del letrero en forma de rombo"), "media", "laboral_ocupacional")
agregar(7, fig_compuesta(10, 7, 4, 3, H("salon"), "Área del salón en forma de L"), "alta", "comunitario_social")
agregar(7, fig_paralelogramo(11, 6, 3, H("cancha"), "Perímetro de la zona en forma de paralelogramo", "perimetro"), "alta", "comunitario_social")
agregar(7, fig_circulo(10, H("piscina"), "Longitud del borde de la piscina circular", "circunferencia"), "media", "comunitario_social")
agregar(7, fig_trapecio(9, 5, 4, H("tela"), "Área de la pieza en forma de trapecio"), "media", "laboral_ocupacional")
agregar(7, fig_compuesta(9, 8, 5, 3, H("huerta"), "Área de la huerta compuesta"), "alta", "matematico_cientifico")
agregar(7, fig_rombo(14, 8, H("azulejo"), "Área del azulejo romboidal"), "alta", "laboral_ocupacional")
agregar(7, fig_perimetro_area(12, 7, H("ventana"), "Área del vidrio rectangular", "area"), "baja", "familiar_personal")

# ---------------- GRADO 8 ----------------
agregar(8, fig_pitagoras(3, 4, H("cancha"), "Diagonal del área de juego"), "media", "comunitario_social")
agregar(8, fig_pitagoras(6, 8, H("terreno"), "Diagonal del terreno rectangular"), "media")
agregar(8, fig_pitagoras_cateto(15, 9, H("salon"), "Cateto que falta en el salón"), "alta", "comunitario_social")
agregar(8, fig_rombo(12, 10, H("letrero"), "Área del rombo del letrero"), "alta", "laboral_ocupacional")
agregar(8, fig_trapecio(14, 8, 6, H("jardin"), "Área del jardín trapezoidal"), "alta", "matematico_cientifico")
agregar(8, fig_compuesta(12, 9, 5, 4, H("huerta"), "Área de la huerta en L"), "alta", "matematico_cientifico")
agregar(8, fig_circulo(7, H("piscina"), "Área de la piscina circular", "area"), "media", "comunitario_social")
agregar(8, fig_triangulo_area(15, 8, H("telon"), "Área del triangulo del telon") if False else fig_triangulo_area(15, 8, H("tela"), "Área de la pieza triangular"), "media", "laboral_ocupacional")
agregar(8, fig_pitagoras(9, 12, H("azulejo"), "Diagonal del azulejo"), "alta", "laboral_ocupacional")
agregar(8, fig_paralelogramo(13, 7, 4, H("cancha"), "Área de la zona en forma de paralelogramo", "area"), "media", "comunitario_social")

# ---------------- GRADO 9 ----------------
agregar(9, fig_pitagoras(20, 21, H("terreno"), "Diagonal mayor del terreno"), "alta")
agregar(9, fig_pitagoras_cateto(25, 15, H("letrero"), "Medida que falta en el letrero"), "alta", "laboral_ocupacional")
agregar(9, fig_pitagoras(15, 8, H("salon"), "Diagonal del salón"), "media", "comunitario_social")
agregar(9, fig_pitagoras_cateto(20, 16, H("cancha"), "Distancia faltante en la cancha"), "alta", "comunitario_social")
agregar(9, fig_rombo(16, 12, H("jardin"), "Área del jardín romboidal"), "alta", "matematico_cientifico")
agregar(9, fig_trapecio(16, 9, 7, H("huerta"), "Área de la huerta trapezoidal"), "alta", "matematico_cientifico")
agregar(9, fig_compuesta(14, 10, 6, 5, H("piscina"), "Área de la zona de piscina"), "alta", "comunitario_social")
agregar(9, fig_circulo(12, H("ventana"), "Longitud del borde del ventanal circular", "circunferencia"), "media", "familiar_personal")
agregar(9, fig_paralelogramo(15, 8, 5, H("tela"), "Área de la pieza en forma de paralelogramo", "area"), "media", "laboral_ocupacional")
agregar(9, fig_triangulo_area(18, 9, H("azulejo"), "Área del azulejo triangular"), "media", "laboral_ocupacional")

# ---------------- GRADO 10 ----------------
agregar(10, fig_circulo(9, H("piscina"), "Área de la piscina circular", "area"), "media", "comunitario_social")
agregar(10, fig_trapecio(20, 12, 9, H("terreno"), "Área del terreno trapezoidal"), "alta")
agregar(10, fig_compuesta(16, 12, 7, 5, H("salon"), "Área del salón en L"), "alta", "comunitario_social")
agregar(10, fig_pitagoras(12, 16, H("cancha"), "Diagonal de la cancha"), "media", "comunitario_social")
agregar(10, fig_rombo(18, 14, H("letrero"), "Área del letrero romboidal"), "alta", "laboral_ocupacional")
agregar(10, fig_paralelogramo(18, 10, 6, H("huerta"), "Perímetro de la huerta en forma de paralelogramo", "perimetro"), "alta", "matematico_cientifico")
agregar(10, fig_circulo(12, H("azulejo"), "Área del azulejo circular", "area"), "media", "laboral_ocupacional")
agregar(10, fig_triangulo_area(20, 11, H("tela"), "Área de la pieza triangular"), "media", "laboral_ocupacional")
agregar(10, fig_trapecio(18, 10, 8, H("jardin"), "Área del jardín trapezoidal"), "media", "matematico_cientifico")
agregar(10, fig_pitagoras_cateto(20, 12, H("ventana"), "Medida faltante del ventanal"), "alta", "familiar_personal")

# ---------------- GRADO 11 ----------------
agregar(11, fig_pitagoras(15, 20, H("cancha"), "Diagonal mayor de la zona deportiva"), "media", "comunitario_social")
agregar(11, fig_pitagoras_cateto(29, 20, H("terreno"), "Lado faltante del terreno"), "alta")
agregar(11, fig_rombo(20, 15, H("letrero"), "Área del letrero en forma de rombo"), "alta", "laboral_ocupacional")
agregar(11, fig_trapecio(24, 14, 10, H("huerta"), "Área de la huerta trapezoidal"), "alta", "matematico_cientifico")
agregar(11, fig_compuesta(18, 14, 8, 6, H("salon"), "Área del salón compuesto"), "alta", "comunitario_social")
agregar(11, fig_circulo(14, H("piscina"), "Área de la piscina circular", "area"), "media", "comunitario_social")
agregar(11, fig_paralelogramo(20, 12, 7, H("tela"), "Área de la pieza en forma de paralelogramo", "area"), "media", "laboral_ocupacional")
agregar(11, fig_triangulo_area(24, 13, H("azulejo"), "Área del azulejo triangular"), "media", "laboral_ocupacional")
agregar(11, fig_trapecio(22, 12, 9, H("jardin"), "Área del jardín trapezoidal"), "alta", "matematico_cientifico")
agregar(11, fig_pitagoras(21, 28, H("ventana"), "Diagonal del ventanal"), "alta", "familiar_personal")


def rotar_opciones(items):
    """Distribuye la clave entre A, B, C y D arrastrando cada distractor con su valor."""
    letras = ["A", "B", "C", "D"]
    for i, it in enumerate(items):
        ops = it["opciones"]; dis = it.get("distractores") or {}
        correcta = ops["A"]
        erroneas = [(ops[l], dis.get(l, "")) for l in ("B", "C", "D")]
        p = i % 4
        nuevas = {}
        nuevas[letras[p]] = correcta
        resto = [l for l in letras if l != letras[p]]
        nuevos_dis = {}
        for letra, (valor, texto) in zip(resto, erroneas):
            nuevas[letra] = valor
            if texto: nuevos_dis[letra] = texto
        it["opciones"] = nuevas
        it["clave_resp"] = letras[p]
        it["distractores"] = nuevos_dis
    return items

# validación
rotar_opciones(ITEMS)

problemas = []
for it in ITEMS:
    if len(it["contexto"]) < 90: problemas.append((it["clave"], "contexto"))
    if len(it["enunciado"]) < 15: problemas.append((it["clave"], "enunciado"))
    if sorted(it["opciones"]) != ["A", "B", "C", "D"]: problemas.append((it["clave"], "opciones"))
    if len(set(it["opciones"].values())) != 4:
        problemas.append((it["clave"], "opciones repetidas " + str(it["opciones"])))
    if it["clave_resp"] not in "ABCD": problemas.append((it["clave"], "clave"))
    if len(it["justificacion"]) < 20: problemas.append((it["clave"], "justificacion"))
    if len(it["distractores"]) != 3: problemas.append((it["clave"], "distractores"))
    if not it["etiquetas"]: problemas.append((it["clave"], "figura sin medidas rotuladas"))

print("ítems:", len(ITEMS), "| por grado:", dict(sorted(contador.items())))
print("problemas:", problemas if problemas else "ninguno")
ruta = "/media/iovalenciat/Datos5/01-Apps/App Prueba Saber/herramientas/geogebra/items-figuras.json"
json.dump(ITEMS, open(ruta, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("escrito:", ruta, os.path.getsize(ruta), "bytes")
