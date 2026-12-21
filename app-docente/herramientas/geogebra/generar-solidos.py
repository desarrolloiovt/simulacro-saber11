#!/usr/bin/env python3
"""Genera 10 ítems de sólidos geométricos con figura 3D de GeoGebra."""
import json, math, os

PI = 3.14
ESCALA_OBJETIVO = 6.0   # el sólido se dibuja con dimensión máxima ~6 unidades (proporciones fieles)

def coord(v):
    v = round(float(v), 4)
    return str(int(v)) if v.is_integer() else ("%.4f" % v).rstrip("0").rstrip(".")

def fmt(v):
    if isinstance(v, float):
        v = round(v, 2)
        if v.is_integer(): return str(int(v))
        return ("%.2f" % v).rstrip("0").rstrip(".").replace(".", ",")
    return str(v)

def alts(correcta, candidatos):
    salida = []
    for c in list(candidatos) + [correcta + 1, correcta - 1, correcta * 2, correcta / 2.0, correcta + 10]:
        c = round(c, 2)
        if abs(c - correcta) > 1e-9 and c > 0 and c not in salida:
            salida.append(c)
        if len(salida) == 3: break
    return salida

def opciones(correcta, candidatos, unidad="cm³"):
    a = alts(correcta, candidatos)
    return {"A": fmt(correcta) + " " + unidad, "B": fmt(a[0]) + " " + unidad,
            "C": fmt(a[1]) + " " + unidad, "D": fmt(a[2]) + " " + unidad}, "A"

def k(dims):
    return ESCALA_OBJETIVO / max(dims)

def aristas(ggb, puntos, pares, etiquetas=()):
    for nombre, (i, j) in pares.items():
        a, b = puntos[i], puntos[j]
        ggb.append("%s=Segment((%s,%s,%s),(%s,%s,%s))" % (nombre, coord(a[0]), coord(a[1]), coord(a[2]),
                                                           coord(b[0]), coord(b[1]), coord(b[2])))
    for nombre, texto in etiquetas:
        etiquetas and None
    return ggb

def base_comun(titulo, contexto, enunciado, ops, clave, just, distr, ggb, etiquetas, comp="formulacion", ev="2.2",
                contenido="Triángulos, círculos, paralelogramos, esferas, paralelepípedos rectos, cilindros y sus medidas"):
    return {"titulo": titulo, "contexto": contexto, "enunciado": enunciado, "opciones": ops,
            "clave_resp": clave, "justificacion": just, "distractores": distr,
            "competencia": comp, "evidencia": ev, "categoria": "geometria",
            "contenido": contenido, "tipo_contenido": "generico",
            "ggb": ggb, "etiquetas": etiquetas, "modo": "solido", "cuadrado": True,
            "ventana": [0, 1, 0, 1]}

def fig_cubo(lado, historia, titulo, preguntar="volumen", unidad_l="cm"):
    s = k([lado]); L = lado * s
    P = [(0,0,0), (L,0,0), (L,L,0), (0,L,0), (0,0,L), (L,0,L), (L,L,L), (0,L,L)]
    pares = {"a1":(0,1), "a2":(1,2), "a3":(2,3), "a4":(3,0), "b1":(4,5), "b2":(5,6),
             "b3":(6,7), "b4":(7,4), "v1":(0,4), "v2":(1,5), "v3":(2,6), "v4":(3,7)}
    ggb = []
    aristas(ggb, P, pares)
    etiquetas = [["a1", "lado = %s %s" % (fmt(lado), unidad_l)]]
    if preguntar == "volumen":
        correcta = lado ** 3
        preg = "¿Cuál es el volumen del cubo de la figura?"
        just = ("El volumen de un cubo es lado al cubo: %s³ = %s × %s × %s = %s cm³." %
                (fmt(lado), fmt(lado), fmt(lado), fmt(lado), fmt(correcta)))
        ops, clave = opciones(correcta, [lado ** 2, 6 * lado ** 2, lado ** 2 * 4])
    else:
        correcta = 6 * lado ** 2
        preg = "¿Cuál es el área total (superficie) del cubo de la figura?"
        just = ("El cubo tiene 6 caras cuadradas iguales. Cada cara mide %s² = %s cm², así que el área total es 6 × %s = %s cm²." %
                (fmt(lado), fmt(lado ** 2), fmt(lado ** 2), fmt(correcta)))
        ops, clave = opciones(correcta, [lado ** 3, lado ** 2, 4 * lado ** 2], "cm²")
    return base_comun(titulo, historia, preg, ops, clave, just,
        {"B": "Confunde el volumen con el área de una sola cara.", "C": "Calcula el área de una cara y no la multiplica por las seis.",
         "D": "Multiplica solo cuatro caras laterales y olvida las tapas."}, ggb, etiquetas)

def fig_prisma(a, b, h, historia, titulo, unidad="cm"):
    s = k([a, b, h]); A, B, H = a * s, b * s, h * s
    P = [(0,0,0), (A,0,0), (A,B,0), (0,B,0), (0,0,H), (A,0,H), (A,B,H), (0,B,H)]
    pares = {"a1":(0,1), "a2":(1,2), "a3":(2,3), "a4":(3,0), "b1":(4,5), "b2":(5,6),
             "b3":(6,7), "b4":(7,4), "v1":(0,4), "v2":(1,5), "v3":(2,6), "v4":(3,7)}
    ggb = []
    aristas(ggb, P, pares)
    etiquetas = [["a1", "%s %s" % (fmt(a), unidad)], ["a2", "%s %s" % (fmt(b), unidad)],
                 ["v2", "alto = %s %s" % (fmt(h), unidad)]]
    correcta = a * b * h
    ops, clave = opciones(correcta, [a * b, 2 * (a * b + a * h + b * h), a + b + h])
    just = ("El volumen de un prisma recto es área de la base por altura. La base mide %s × %s = %s cm² y al multiplicar por la altura %s cm se obtiene %s cm³." %
            (fmt(a), fmt(b), fmt(a * b), fmt(h), fmt(correcta)))
    return base_comun(titulo, historia, "¿Cuál es el volumen del prisma rectangular de la figura?", ops, clave, just,
        {"B": "Calcula el área de la base y no la multiplica por la altura.",
         "C": "Suma todas las medidas como si fuera un perímetro.",
         "D": "Calcula el área total de las seis caras en lugar del volumen."}, ggb, etiquetas)

def fig_cilindro(radio, altura, historia, titulo, preguntar="volumen", unidad="cm"):
    s = k([radio * 2, altura]); R, H = radio * s, altura * s
    ggb = ["base=Circle((0,0,0),%s)" % coord(R), "cil=Cylinder(base,%s)" % coord(H)]
    ggb.append("sRadio=Segment((0,0,0),(%s,0,0))" % coord(R))
    ggb.append("sAltura=Segment((%s,0,0),(%s,0,%s))" % (coord(R), coord(R), coord(H)))
    etiquetas = [["sRadio", "radio = %s %s" % (fmt(radio), unidad)],
                 ["sAltura", "altura = %s %s" % (fmt(altura), unidad)]]
    if preguntar == "volumen":
        correcta = PI * radio * radio * altura
        preg = "¿Cuál es el volumen del cilindro de la figura? (usa π = 3,14)"
        just = ("El volumen del cilindro es π × r² × h = 3,14 × %s² × %s = 3,14 × %s × %s = %s cm³." %
                (fmt(radio), fmt(altura), fmt(radio ** 2), fmt(altura), fmt(correcta)))
        ops, clave = opciones(correcta, [PI * radio * altura, 2 * PI * radio * altura, PI * radio * radio])
    else:
        correcta = 2 * PI * radio * altura
        preg = "¿Cuál es el área lateral del cilindro de la figura? (usa π = 3,14)"
        just = ("El área lateral del cilindro es 2 × π × r × h = 2 × 3,14 × %s × %s = %s cm²." %
                (fmt(radio), fmt(altura), fmt(correcta)))
        ops, clave = opciones(correcta, [PI * radio * altura, PI * radio * radio * altura, 2 * PI * radio * radio], "cm²")
    return base_comun(titulo, historia, preg, ops, clave, just,
        {"B": "Olvida elevar el radio al cuadrado o el factor 2 según la fórmula.",
         "C": "Usa el área de la base como si fuera el volumen.",
         "D": "Calcula el área del círculo de la base."}, ggb, etiquetas)

def fig_cono(radio, altura, historia, titulo, unidad="cm"):
    s = k([radio * 2, altura]); R, H = radio * s, altura * s
    ggb = ["base=Circle((0,0,0),%s)" % coord(R), "cono=Cone(base,%s)" % coord(H)]
    ggb += ["sRadio=Segment((0,0,0),(%s,0,0))" % coord(R),
            "sAltura=Segment((0,0,0),(0,0,%s))" % coord(H)]
    etiquetas = [["sRadio", "radio = %s %s" % (fmt(radio), unidad)],
                 ["sAltura", "altura = %s %s" % (fmt(altura), unidad)]]
    correcta = PI * radio * radio * altura / 3.0
    ops, clave = opciones(correcta, [PI * radio * radio * altura, PI * radio * altura / 3.0, PI * radio * radio])
    just = ("El volumen del cono es un tercio del cilindro con la misma base y altura: π × r² × h ÷ 3 = 3,14 × %s × %s ÷ 3 = %s cm³." %
            (fmt(radio ** 2), fmt(altura), fmt(correcta)))
    return base_comun(titulo, historia, "¿Cuál es el volumen del cono de la figura? (usa π = 3,14)", ops, clave, just,
        {"B": "Calcula el volumen del cilindro completo y olvida dividir entre tres.",
         "C": "Multiplica π por el radio y la altura sin elevar el radio al cuadrado.",
         "D": "Calcula el área del círculo de la base."}, ggb, etiquetas)

def fig_piramide(lado, altura, historia, titulo, unidad="cm"):
    s = k([lado, altura]); L, H = lado * s, altura * s
    base = [(0,0,0), (L,0,0), (L,L,0), (0,L,0)]
    cima = (L/2.0, L/2.0, H)
    P = base + [cima]
    pares = {"a1":(0,1), "a2":(1,2), "a3":(2,3), "a4":(3,0),
             "e1":(0,4), "e2":(1,4), "e3":(2,4), "e4":(3,4)}
    ggb = []
    aristas(ggb, P, pares)
    ggb.append("sAltura=Segment((%s,%s,0),(%s,%s,%s))" % (coord(L/2.0), coord(L/2.0), coord(L/2.0), coord(L/2.0), coord(H)))
    etiquetas = [["a1", "lado de la base = %s %s" % (fmt(lado), unidad)],
                 ["sAltura", "altura = %s %s" % (fmt(altura), unidad)]]
    correcta = lado * lado * altura / 3.0
    ops, clave = opciones(correcta, [lado * lado * altura, lado * altura / 3.0, 4 * lado * altura / 2.0])
    just = ("El volumen de una pirámide es un tercio del área de la base por la altura: (%s × %s) × %s ÷ 3 = %s cm³." %
            (fmt(lado), fmt(lado), fmt(altura), fmt(correcta)))
    return base_comun(titulo, historia, "¿Cuál es el volumen de la pirámide de la figura?", ops, clave, just,
        {"B": "Multiplica el área de la base por la altura y olvida dividir entre tres.",
         "C": "Multiplica un solo lado por la altura en lugar del área de la base.",
         "D": "Calcula el área de las cuatro caras laterales."}, ggb, etiquetas)

def fig_esfera(radio, historia, titulo, unidad="cm"):
    s = k([radio * 2]); R = radio * s
    ggb = ["esf=Sphere((0,0,0),%s)" % coord(R), "sRadio=Segment((0,0,0),(%s,0,0))" % coord(R)]
    etiquetas = [["sRadio", "radio = %s %s" % (fmt(radio), unidad)]]
    correcta = 4.0 / 3.0 * PI * radio ** 3
    ops, clave = opciones(correcta, [PI * radio ** 3, 4 * PI * radio ** 2, 2 * PI * radio ** 3])
    just = ("El volumen de la esfera es 4/3 × π × r³ = 4/3 × 3,14 × %s = %s cm³." %
            (fmt(radio ** 3), fmt(correcta)))
    return base_comun(titulo, historia, "¿Cuál es el volumen de la esfera de la figura? (usa π = 3,14)", ops, clave, just,
        {"B": "Olvida el factor 4/3 de la fórmula.",
         "C": "Calcula la superficie de la esfera en lugar de su volumen.",
         "D": "Duplica π en lugar de aplicar el factor 4/3."}, ggb, etiquetas)

def fig_prisma_triangular(base, altura_tri, largo, historia, titulo, unidad="cm"):
    s = k([base, altura_tri, largo]); BS, HT, LG = base * s, altura_tri * s, largo * s
    P = [(0,0,0), (BS,0,0), (0,HT,0), (0,0,LG), (BS,0,LG), (0,HT,LG)]
    pares = {"a1":(0,1), "a2":(1,2), "a3":(2,0), "b1":(3,4), "b2":(4,5), "b3":(5,3),
             "v1":(0,3), "v2":(1,4), "v3":(2,5)}
    ggb = []
    aristas(ggb, P, pares)
    etiquetas = [["a1", "base = %s %s" % (fmt(base), unidad)],
                 ["a3", "altura del triángulo = %s %s" % (fmt(altura_tri), unidad)],
                 ["v1", "largo = %s %s" % (fmt(largo), unidad)]]
    correcta = base * altura_tri / 2.0 * largo
    ops, clave = opciones(correcta, [base * altura_tri * largo, base * altura_tri / 2.0, base * largo])
    just = ("El área del triángulo de la base es %s × %s ÷ 2 = %s cm². Al multiplicarla por el largo del prisma, %s cm, el volumen es %s cm³." %
            (fmt(base), fmt(altura_tri), fmt(base * altura_tri / 2.0), fmt(largo), fmt(correcta)))
    return base_comun(titulo, historia, "¿Cuál es el volumen del prisma triangular de la figura?", ops, clave, just,
        {"B": "Multiplica base, altura y largo sin dividir entre dos el triángulo.",
         "C": "Se queda en el área del triángulo de la base.",
         "D": "Multiplica la base por el largo y olvida la altura del triángulo."}, ggb, etiquetas)

def H(tema):
    b = {
     "caja": "En una empresa de mudanzas se empacan objetos en cajas de cartón cuya forma aparece en la figura; las medidas están dadas en centímetros y sirven para calcular cuánto ocupa cada caja.",
     "tanque": "En una finca del departamento se instaló un tanque cilíndrico para almacenar agua de lluvia. El administrador tomó las medidas en centímetros que aparecen en la figura para saber cuánta agua cabe.",
     "helado": "En la tienda escolar se venden conos de helado y la dueña quiere calcular cuánto producto cabe en cada cono; en la figura anotó el radio y la altura en centímetros.",
     "carpa": "Para la feria del colegio se va a armar una carpa con forma de pirámide de base cuadrada. En la figura aparecen las medidas en centímetros para calcular el espacio interior.",
     "balon": "En la clase de educación física se infló un balón esférico. Los estudiantes midieron su radio en centímetros y lo anotaron en la figura para calcular cuánto aire contiene.",
     "ladrillo": "En la construcción de un muro se usan ladrillos con la forma que muestra la figura; el maestro anotó el largo, el ancho y la altura en centímetros para cotizar el material.",
     "dado": "En una feria matemática se construyó un dado gigante cúbico. Las medidas en centímetros aparecen en la figura y se usarán para forrar sus caras con papel.",
     "tarro": "En la cocina del restaurante se compró un tarro cilíndrico para almacenar granos. La figura muestra el radio y la altura en centímetros tomados con una regla.",
     "poste": "En el taller de artesanías se talla un adorno con forma de cono. El artesano anotó en la figura el radio y la altura en centímetros para saber cuánta madera necesita.",
     "rampa": "En el polideportivo se construyó una rampa con forma de prisma triangular. Las medidas en centímetros aparecen en la figura y sirven para calcular el concreto utilizado.",
    }
    return b[tema]

ITEMS = []
contador = {8: 0, 9: 0, 10: 0, 11: 0}
def agregar(grado, item, dificultad="media", tipo_contexto="laboral_ocupacional"):
    contador[grado] += 1
    item["clave"] = "sit-math-sol-g%d-%02d" % (grado, contador[grado])
    item["grado"] = grado
    item["dificultad"] = dificultad
    item["tipo_contexto"] = tipo_contexto
    item["afirmacion"] = {"interpretacion": "1", "formulacion": "2", "argumentacion": "3"}[item["competencia"]]
    ITEMS.append(item)

agregar(8, fig_cubo(4, H("dado"), "Volumen de un cubo", "volumen"), "baja")
agregar(8, fig_cubo(5, H("caja"), "Superficie de un cubo", "superficie"), "media")
agregar(9, fig_prisma(4, 3, 6, H("ladrillo"), "Volumen de un prisma rectangular"), "media")
agregar(9, fig_cilindro(2, 5, H("tarro"), "Volumen de un cilindro"), "media")
agregar(10, fig_cilindro(3, 8, H("tanque"), "Área lateral de un cilindro", "lateral"), "alta")
agregar(10, fig_cono(3, 4, H("helado"), "Volumen de un cono"), "media")
agregar(10, fig_piramide(6, 5, H("carpa"), "Volumen de una pirámide"), "alta")
agregar(11, fig_esfera(3, H("balon"), "Volumen de una esfera"), "alta")
agregar(11, fig_prisma_triangular(6, 4, 10, H("rampa"), "Volumen de un prisma triangular"), "alta")
agregar(11, fig_cilindro(4, 10, H("poste") if False else H("tanque"), "Volumen de un cilindro grande"), "alta")

def rotar_opciones(items):
    """Distribuye la clave entre A, B, C y D arrastrando cada distractor con su valor."""
    letras = ["A", "B", "C", "D"]
    for i, it in enumerate(items):
        ops = it["opciones"]; dis = it.get("distractores") or {}
        correcta = ops["A"]
        erroneas = [(ops[l], dis.get(l, "")) for l in ("B", "C", "D")]
        p = i % 4
        nuevas = {letras[p]: correcta}
        nuevos_dis = {}
        for letra, (valor, texto) in zip([l for l in letras if l != letras[p]], erroneas):
            nuevas[letra] = valor
            if texto: nuevos_dis[letra] = texto
        it["opciones"] = nuevas
        it["clave_resp"] = letras[p]
        it["distractores"] = nuevos_dis
    return items


rotar_opciones(ITEMS)

problemas = []
for it in ITEMS:
    if len(it["contexto"]) < 90: problemas.append((it["clave"], "contexto"))
    if len(it["enunciado"]) < 15: problemas.append((it["clave"], "enunciado"))
    if len(set(it["opciones"].values())) != 4: problemas.append((it["clave"], "opciones: " + str(it["opciones"])))
    if it["clave_resp"] not in "ABCD": problemas.append((it["clave"], "clave"))
    if len(it["justificacion"]) < 20: problemas.append((it["clave"], "justificacion"))
    if len(it["distractores"]) != 3: problemas.append((it["clave"], "distractores"))
    if not it["etiquetas"]: problemas.append((it["clave"], "sin rótulos"))
    if any("," in c.split("(",1)[1] if "(" in c else False for c in it["ggb"]):
        pass
print("ítems:", len(ITEMS), "| por grado:", dict(sorted(contador.items())))
print("problemas:", problemas if problemas else "ninguno")
for it in ITEMS:
    print(" ", it["clave"], "|", it["opciones"], "| clave:", it["clave_resp"])
ruta = "/media/iovalenciat/Datos5/01-Apps/App Prueba Saber/herramientas/geogebra/items-solidos.json"
json.dump(ITEMS, open(ruta, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("escrito:", ruta, os.path.getsize(ruta), "bytes")
