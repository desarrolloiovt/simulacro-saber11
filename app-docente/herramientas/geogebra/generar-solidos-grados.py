#!/usr/bin/env python3
"""60 ítems nuevos de sólidos geométricos (contexto ICFES) para completar 10 por grado."""
import json, math, os

PI = 3.14
ESCALA = 6.0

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

def opciones(correcta, candidatos, textos, unidad="cm³"):
    a = alts(correcta, candidatos)
    valores = [fmt(correcta) + " " + unidad, fmt(a[0]) + " " + unidad, fmt(a[1]) + " " + unidad, fmt(a[2]) + " " + unidad]
    pares = [(valores[0], None), (valores[1], textos[0]), (valores[2], textos[1]), (valores[3], textos[2])]
    return valores, pares

import re as _re

def _num(txt):
    m = _re.match(r"^(-?[\d.,]+)", str(txt))
    if not m: return None
    return float(m.group(1).replace(".", "").replace(",", "."))

def sane(partes):
    """Garantiza cuatro valores distintos; si un distractor repite, se reemplaza por uno seguro."""
    correcta_txt = partes[0][0]
    correcta = _num(correcta_txt)
    unidad = correcta_txt[len(_re.match(r"^(-?[\d.,]+)", correcta_txt).group(1)):].strip()
    vistos = {correcta_txt}
    salida = [partes[0]]
    reserva = [correcta + 1, correcta - 1, correcta + 2, correcta * 2 + 1, correcta + 10,
               correcta / 2.0, correcta * 3, correcta + 3] if correcta is not None else []
    for txt, dist in partes[1:]:
        if txt not in vistos:
            salida.append((txt, dist)); vistos.add(txt); continue
        nuevo = None
        for r in reserva:
            if r is None or r <= 0: continue
            cand = fmt(round(r, 2)) + " " + unidad
            if cand not in vistos:
                nuevo = cand; break
        if nuevo:
            salida.append((nuevo, dist or "Comete un error de cálculo con la fórmula del cuerpo."))
            vistos.add(nuevo)
        else:
            salida.append((txt, dist))
    return salida


def item(titulo, contexto, enunciado, partes, just, ggb, etiquetas, comp="formulacion", ev="2.2",
         dificultad="media", tipo="laboral_ocupacional"):
    """partes = lista de (letra, valor, texto_distractor) con la correcta primero en el valor 0."""
    partes = sane(partes)
    correcta = partes[0]
    vals = [p[0] for p in partes]
    return {"titulo": titulo, "contexto": contexto, "enunciado": enunciado,
            "opciones": {"A": vals[0], "B": vals[1], "C": vals[2], "D": vals[3]},
            "clave_resp": "A",
            "justificacion": just,
            "distractores": {"B": partes[1][1], "C": partes[2][1], "D": partes[3][1]},
            "competencia": comp, "evidencia": ev, "categoria": "geometria",
            "contenido": "Sólidos y figuras geométricas, como pirámides y polígonos de más de cuatro lados",
            "tipo_contenido": "no_generico", "ggb": ggb, "etiquetas": etiquetas,
            "modo": "solido", "cuadrado": True, "ventana": [0,1,0,1], "dificultad_cfg": dificultad,
            "contexto_cfg": tipo}

def aristas(P, pares, etiquetas):
    ggb = []
    for nombre, (i, j) in pares.items():
        a, b = P[i], P[j]
        ggb.append("%s=Segment((%s,%s,%s),(%s,%s,%s))" % (nombre, coord(a[0]), coord(a[1]), coord(a[2]),
                                                          coord(b[0]), coord(b[1]), coord(b[2])))
    return ggb

def caja(dims):
    return ESCALA / max(dims)

# ---------- familias ----------
def cubo(lado, tipo_preg, ctx, tit, unidad="cm"):
    s = caja([lado]); L = lado*s
    P = [(0,0,0),(L,0,0),(L,L,0),(0,L,0),(0,0,L),(L,0,L),(L,L,L),(0,L,L)]
    pares = {"a1":(0,1),"a2":(1,2),"a3":(2,3),"a4":(3,0),"b1":(4,5),"b2":(5,6),"b3":(6,7),"b4":(7,4),
             "v1":(0,4),"v2":(1,5),"v3":(2,6),"v4":(3,7)}
    et = [["a1", "lado = %s %s" % (fmt(lado), unidad)]]
    ggb = aristas(P, pares, et)
    if tipo_preg == "volumen":
        c = lado**3
        return item(tit, ctx, "¿Cuál es el volumen del cubo de la figura?",
            [(fmt(c)+" cm³", ""), (fmt(lado**2)+" cm³", "Calcula el área de una cara y la presenta como volumen."),
             (fmt(6*lado**2)+" cm³", "Calcula el área total de las seis caras."),
             (fmt(4*lado**2)+" cm³", "Multiplica solo cuatro caras del cubo.")],
            "El volumen de un cubo es lado al cubo: %s × %s × %s = %s cm³." % (fmt(lado),fmt(lado),fmt(lado),fmt(c)),
            ggb, et)
    if tipo_preg == "superficie":
        c = 6*lado**2
        return item(tit, ctx, "¿Cuál es el área total del cubo de la figura?",
            [(fmt(c)+" cm²", ""), (fmt(lado**3)+" cm²", "Confunde el volumen con el área."),
             (fmt(lado**2)+" cm²", "Calcula una sola cara y no la multiplica por seis."),
             (fmt(4*lado**2)+" cm²", "Cuenta solo las cuatro caras laterales.")],
            "El cubo tiene 6 caras iguales de %s × %s = %s cm², así que el área total es 6 × %s = %s cm²." %
            (fmt(lado),fmt(lado),fmt(lado**2),fmt(lado**2),fmt(c)), ggb, et)
    # capacidad: lado en cm -> litros
    c = lado**3/1000.0
    return item(tit, ctx, "Si el recipiente cúbico de la figura se llena de agua, ¿cuántos litros caben? (1 L = 1000 cm³)",
        [(fmt(c)+" L", ""), (fmt(6*lado**2/1000.0)+" L", "Divide el área total entre 1000."),
         (fmt(lado**3)+" L", "No convierte de cm³ a litros."),
         (fmt(lado**3/100.0)+" L", "Divide entre 100 en lugar de 1000.")],
        "El volumen es %s cm³. Como 1000 cm³ equivalen a 1 L, caben %s ÷ 1000 = %s L." %
        (fmt(lado**3), fmt(lado**3), fmt(c)), ggb, et)

def prisma(a, b, h, tipo_preg, ctx, tit, unidad="cm"):
    s = caja([a,b,h]); A,B,H = a*s,b*s,h*s
    P = [(0,0,0),(A,0,0),(A,B,0),(0,B,0),(0,0,H),(A,0,H),(A,B,H),(0,B,H)]
    pares = {"a1":(0,1),"a2":(1,2),"a3":(2,3),"a4":(3,0),"b1":(4,5),"b2":(5,6),"b3":(6,7),"b4":(7,4),
             "v1":(0,4),"v2":(1,5),"v3":(2,6),"v4":(3,7)}
    et = [["a1","%s %s" % (fmt(a),unidad)], ["a2","%s %s" % (fmt(b),unidad)], ["v2","alto = %s %s" % (fmt(h),unidad)]]
    ggb = aristas(P, pares, et)
    if tipo_preg == "volumen":
        c = a*b*h
        return item(tit, ctx, "¿Cuál es el volumen del prisma rectangular de la figura?",
            [(fmt(c)+" cm³",""), (fmt(a*b)+" cm³","Calcula el área de la base y no la multiplica por la altura."),
             (fmt(2*(a*b+a*h+b*h))+" cm³","Suma las áreas de las caras en lugar del volumen."),
             (fmt(a+b+h)+" cm³","Suma las tres medidas como si fuera un perímetro.")],
            "El área de la base es %s × %s = %s cm²; al multiplicar por la altura %s cm el volumen es %s cm³." %
            (fmt(a),fmt(b),fmt(a*b),fmt(h),fmt(c)), ggb, et)
    c = a*b*h/1000.0
    return item(tit, ctx, "Si el recipiente de la figura se llena, ¿cuántos litros caben? (1 L = 1000 cm³)",
        [(fmt(c)+" L",""), (fmt(a*b*h)+" L","No convierte de cm³ a litros."),
         (fmt(a*b)+" L","Usa el área de la base como capacidad."),
         (fmt(a*b*h/100.0)+" L","Divide entre 100 en lugar de 1000.")],
        "El volumen es %s × %s × %s = %s cm³, que equivale a %s L." %
        (fmt(a),fmt(b),fmt(h),fmt(a*b*h),fmt(c)), ggb, et)

def cilindro(radio, altura, tipo_preg, ctx, tit, unidad="cm"):
    s = caja([radio*2, altura]); R,H = radio*s, altura*s
    ggb = ["base=Circle((0,0,0),%s)" % coord(R), "cil=Cylinder(base,%s)" % coord(H)]
    ggb += ["sRadio=Segment((0,0,0),(%s,0,0))" % coord(R),
            "sAltura=Segment((%s,0,0),(%s,0,%s))" % (coord(R),coord(R),coord(H))]
    et = [["sRadio","radio = %s %s" % (fmt(radio),unidad)], ["sAltura","altura = %s %s" % (fmt(altura),unidad)]]
    if tipo_preg == "volumen":
        c = PI*radio*radio*altura
        return item(tit, ctx, "¿Cuál es el volumen del cilindro de la figura? (usa π = 3,14)",
            [(fmt(c)+" cm³",""), (fmt(PI*radio*altura)+" cm³","Olvida elevar el radio al cuadrado."),
             (fmt(PI*radio*radio)+" cm³","Calcula el área de la base y no la multiplica por la altura."),
             (fmt(2*PI*radio*altura)+" cm³","Calcula el área lateral en lugar del volumen.")],
            "El volumen del cilindro es π r² h = 3,14 × %s × %s = %s cm³." % (fmt(radio**2),fmt(altura),fmt(c)), ggb, et)
    if tipo_preg == "lateral":
        c = 2*PI*radio*altura
        return item(tit, ctx, "¿Cuál es el área lateral del cilindro de la figura? (usa π = 3,14)",
            [(fmt(c)+" cm²",""), (fmt(PI*radio*altura)+" cm²","Omite el factor 2 de la fórmula."),
             (fmt(PI*radio*radio*altura)+" cm²","Calcula el volumen del cilindro."),
             (fmt(PI*radio*radio)+" cm²","Calcula solo el área de la base.")],
            "El área lateral es 2 π r h = 2 × 3,14 × %s × %s = %s cm²." % (fmt(radio),fmt(altura),fmt(c)), ggb, et)
    if tipo_preg == "total":
        c = 2*PI*radio*radio + 2*PI*radio*altura
        return item(tit, ctx, "¿Cuál es el área total del cilindro de la figura? (usa π = 3,14)",
            [(fmt(c)+" cm²",""), (fmt(2*PI*radio*altura)+" cm²","Cuenta solo el área lateral y olvida las dos tapas."),
             (fmt(PI*radio*radio)+" cm²","Calcula solo una tapa."),
             (fmt(PI*radio*radio*altura)+" cm²","Calcula el volumen en lugar del área.")],
            "El área total suma las dos tapas y el lateral: 2 × 3,14 × %s + 2 × 3,14 × %s × %s = %s + %s = %s cm²." %
            (fmt(radio**2),fmt(radio),fmt(altura),fmt(2*PI*radio*radio),fmt(2*PI*radio*altura),fmt(c)), ggb, et)
    c = PI*radio*radio*altura/1000.0
    return item(tit, ctx, "Si el tanque cilíndrico de la figura se llena, ¿cuántos litros de agua caben? (π = 3,14; 1 L = 1000 cm³)",
        [(fmt(c)+" L",""), (fmt(PI*radio*radio*altura)+" L","No convierte de cm³ a litros."),
         (fmt(PI*radio*radio)+" L","Usa el área de la base como capacidad."),
         (fmt(PI*radio*altura)+" L","Olvida elevar el radio al cuadrado.")],
        "El volumen es 3,14 × %s × %s = %s cm³, que equivale a %s L." %
        (fmt(radio**2),fmt(altura),fmt(PI*radio*radio*altura),fmt(c)), ggb, et)

def cono(radio, altura, tipo_preg, ctx, tit, unidad="cm"):
    s = caja([radio*2, altura]); R,H = radio*s, altura*s
    ggb = ["base=Circle((0,0,0),%s)" % coord(R), "cono=Cone(base,%s)" % coord(H)]
    ggb += ["sRadio=Segment((0,0,0),(%s,0,0))" % coord(R), "sAltura=Segment((0,0,0),(0,0,%s))" % coord(H)]
    et = [["sRadio","radio = %s %s" % (fmt(radio),unidad)], ["sAltura","altura = %s %s" % (fmt(altura),unidad)]]
    if tipo_preg == "volumen":
        c = PI*radio*radio*altura/3.0
        return item(tit, ctx, "¿Cuál es el volumen del cono de la figura? (usa π = 3,14)",
            [(fmt(c)+" cm³",""), (fmt(PI*radio*radio*altura)+" cm³","Calcula el cilindro completo y olvida dividir entre tres."),
             (fmt(PI*radio*altura/3.0)+" cm³","Omite el cuadrado del radio."),
             (fmt(PI*radio*radio)+" cm³","Calcula el área del círculo de la base.")],
            "El cono es un tercio del cilindro con la misma base y altura: π r² h ÷ 3 = 3,14 × %s × %s ÷ 3 = %s cm³." %
            (fmt(radio**2),fmt(altura),fmt(c)), ggb, et)
    c = PI*radio*radio*altura/3000.0
    return item(tit, ctx, "Si el cono de la figura se llena de líquido, ¿cuántos litros caben? (π = 3,14; 1 L = 1000 cm³)",
        [(fmt(c)+" L",""), (fmt(PI*radio*radio*altura/3.0)+" L","No convierte de cm³ a litros."),
         (fmt(PI*radio*radio*altura/1000.0)+" L","Olvida dividir entre tres."),
         (fmt(PI*radio*altura/3.0)+" L","Omite el cuadrado del radio.")],
        "El volumen es 3,14 × %s × %s ÷ 3 = %s cm³, es decir, %s L." %
        (fmt(radio**2),fmt(altura),fmt(PI*radio*radio*altura/3.0),fmt(c)), ggb, et)

def piramide(lado, altura, ctx, tit, unidad="cm"):
    s = caja([lado, altura]); L,H = lado*s, altura*s
    P = [(0,0,0),(L,0,0),(L,L,0),(0,L,0),(L/2.0,L/2.0,H)]
    pares = {"a1":(0,1),"a2":(1,2),"a3":(2,3),"a4":(3,0),"e1":(0,4),"e2":(1,4),"e3":(2,4),"e4":(3,4)}
    et = [["a1","lado de la base = %s %s" % (fmt(lado),unidad)]]
    ggb = aristas(P, pares, et)
    ggb.append("sAltura=Segment((%s,%s,0),(%s,%s,%s))" % (coord(L/2.0),coord(L/2.0),coord(L/2.0),coord(L/2.0),coord(H)))
    et.append(["sAltura","altura = %s %s" % (fmt(altura),unidad)])
    c = lado*lado*altura/3.0
    return item(tit, ctx, "¿Cuál es el volumen de la pirámide de la figura?",
        [(fmt(c)+" cm³",""), (fmt(lado*lado*altura)+" cm³","Multiplica el área de la base por la altura y olvida dividir entre tres."),
         (fmt(lado*altura/3.0)+" cm³","Usa un solo lado en lugar del área de la base."),
         (fmt(4*lado*altura/2.0)+" cm³","Calcula el área de las caras laterales.")],
        "El volumen de la pirámide es un tercio del área de la base por la altura: (%s × %s) × %s ÷ 3 = %s cm³." %
        (fmt(lado),fmt(lado),fmt(altura),fmt(c)), ggb, et)

def esfera(radio, ctx, tit, unidad="cm"):
    s = caja([radio*2]); R = radio*s
    ggb = ["esf=Sphere((0,0,0),%s)" % coord(R), "sRadio=Segment((0,0,0),(%s,0,0))" % coord(R)]
    et = [["sRadio","radio = %s %s" % (fmt(radio),unidad)]]
    c = 4.0/3.0*PI*radio**3
    return item(tit, ctx, "¿Cuál es el volumen de la esfera de la figura? (usa π = 3,14)",
        [(fmt(c)+" cm³",""), (fmt(PI*radio**3)+" cm³","Olvida el factor 4/3."),
         (fmt(4*PI*radio*radio)+" cm³","Calcula la superficie de la esfera."),
         (fmt(2*PI*radio**3)+" cm³","Duplica π en lugar de aplicar 4/3.")],
        "El volumen de la esfera es 4/3 × π × r³ = 4/3 × 3,14 × %s = %s cm³." % (fmt(radio**3),fmt(c)), ggb, et)

def prisma_triangular(base, altura_tri, largo, ctx, tit, unidad="cm"):
    s = caja([base, altura_tri, largo]); BS,HT,LG = base*s, altura_tri*s, largo*s
    P = [(0,0,0),(BS,0,0),(0,HT,0),(0,0,LG),(BS,0,LG),(0,HT,LG)]
    pares = {"a1":(0,1),"a2":(1,2),"a3":(2,0),"b1":(3,4),"b2":(4,5),"b3":(5,3),"v1":(0,3),"v2":(1,4),"v3":(2,5)}
    et = [["a1","base = %s %s" % (fmt(base),unidad)], ["a3","altura = %s %s" % (fmt(altura_tri),unidad)],
          ["v1","largo = %s %s" % (fmt(largo),unidad)]]
    ggb = aristas(P, pares, et)
    c = base*altura_tri/2.0*largo
    return item(tit, ctx, "¿Cuál es el volumen del prisma triangular de la figura?",
        [(fmt(c)+" cm³",""), (fmt(base*altura_tri*largo)+" cm³","Multiplica base, altura y largo sin dividir entre dos."),
         (fmt(base*altura_tri/2.0)+" cm³","Se queda en el área del triángulo de la base."),
         (fmt(base*largo)+" cm³","Multiplica base por largo y olvida la altura del triángulo.")],
        "El triángulo de la base mide %s × %s ÷ 2 = %s cm²; por el largo de %s cm el volumen es %s cm³." %
        (fmt(base),fmt(altura_tri),fmt(base*altura_tri/2.0),fmt(largo),fmt(c)), ggb, et)

def compuesto(radio, altura_cil, altura_cono, ctx, tit, unidad="cm"):
    s = caja([radio*2, altura_cil+altura_cono]); R = radio*s; H1 = altura_cil*s; H2 = altura_cono*s
    ggb = ["base=Circle((0,0,0),%s)" % coord(R), "cil=Cylinder(base,%s)" % coord(H1),
           "base2=Circle((0,0,%s),%s)" % (coord(H1),coord(R)), "cono=Cone(base2,%s)" % coord(H2)]
    ggb += ["sRadio=Segment((0,0,0),(%s,0,0))" % coord(R),
            "sAlturaCil=Segment((%s,0,0),(%s,0,%s))" % (coord(R),coord(R),coord(H1)),
            "sAlturaCono=Segment((0,0,%s),(0,0,%s))" % (coord(H1), coord(H1+H2))]
    et = [["sRadio","radio = %s %s" % (fmt(radio),unidad)],
          ["sAlturaCil","cilindro = %s %s" % (fmt(altura_cil),unidad)],
          ["sAlturaCono","cono = %s %s" % (fmt(altura_cono),unidad)]]
    c = PI*radio*radio*altura_cil + PI*radio*radio*altura_cono/3.0
    return item(tit, ctx, "El sólido de la figura está formado por un cilindro y un cono. ¿Cuál es su volumen total? (usa π = 3,14)",
        [(fmt(c)+" cm³",""), (fmt(PI*radio*radio*(altura_cil+altura_cono))+" cm³","Calcula todo como cilindro y olvida que el cono es un tercio."),
         (fmt(PI*radio*radio*altura_cil)+" cm³","Calcula solo el cilindro."),
         (fmt(PI*radio*radio*altura_cono/3.0)+" cm³","Calcula solo el cono.")],
        "Cilindro: 3,14 × %s × %s = %s cm³. Cono: 3,14 × %s × %s ÷ 3 = %s cm³. Total: %s + %s = %s cm³." %
        (fmt(radio**2),fmt(altura_cil),fmt(PI*radio*radio*altura_cil),
         fmt(radio**2),fmt(altura_cono),fmt(PI*radio*radio*altura_cono/3.0),
         fmt(PI*radio*radio*altura_cil),fmt(PI*radio*radio*altura_cono/3.0),fmt(c)), ggb, et)

def identificar(cual, ctx, tit):
    """Identifica el sólido dibujado entre cuatro opciones."""
    nombres = {"esfera":"Esfera","cilindro":"Cilindro","cono":"Cono","cubo":"Cubo"}
    if cual == "esfera":
        ggb = ["esf=Sphere((0,0,0),3)"]; et = []
    elif cual == "cilindro":
        ggb = ["base=Circle((0,0,0),2)","cil=Cylinder(base,5)"]; et = []
    elif cual == "cono":
        ggb = ["base=Circle((0,0,0),2.5)","cono=Cone(base,5)"]; et = []
    else:
        ggb = ["A=(0,0,0)","B=(4,0,0)","cubo=Cube(A,B)"]; et = []
    otros = [n for k, n in nombres.items() if k != cual]
    vals = [nombres[cual], otros[0], otros[1], otros[2]]
    return {"titulo": tit, "contexto": ctx,
            "enunciado": "¿Cuál de los siguientes cuerpos geométricos corresponde a la figura?",
            "opciones": {"A": vals[0], "B": vals[1], "C": vals[2], "D": vals[3]},
            "clave_resp": "A",
            "justificacion": ("La figura es un(a) %s: %s. Los otros cuerpos tienen caras o superficies distintas, "
                              "por eso no coinciden con el dibujo." % (nombres[cual].lower(),
                               {"esfera":"su superficie es curva y todos sus puntos están a la misma distancia del centro",
                                "cilindro":"tiene dos bases circulares iguales y una superficie lateral curva",
                                "cono":"tiene una sola base circular y termina en punta",
                                "cubo":"tiene seis caras cuadradas iguales"}[cual])),
            "distractores": {"B": "Confunde el cuerpo con otro de superficie curva.",
                             "C": "Elige un cuerpo con dos bases en lugar de una.",
                             "D": "Elige un cuerpo de caras planas cuando la figura es curva."},
            "competencia": "interpretacion", "evidencia": "1.1", "categoria": "geometria",
            "contenido": "Sólidos y figuras geométricas, como pirámides y polígonos de más de cuatro lados",
            "tipo_contenido": "no_generico", "ggb": ggb, "etiquetas": et,
            "modo": "solido", "cuadrado": True, "ventana": [0,1,0,1],
            "dificultad_cfg": "baja", "contexto_cfg": "familiar_personal"}

# ---------- contextos ICFES ----------
def H(t):
    b = {
     "agua": "En una vivienda rural del municipio se recoge agua de lluvia en un recipiente. La figura muestra sus medidas en centímetros, tomadas por la familia para saber cuánta agua puede almacenar.",
     "leche": "En la tienda del barrio se vende leche en un envase cuya forma aparece en la figura. El tendero anotó las medidas en centímetros para calcular cuánto producto contiene cada envase.",
     "arena": "En una obra de construcción se necesita calcular cuánta arena cabe en un molde con la forma que muestra la figura; las medidas están en centímetros y las tomó el maestro de obra.",
     "helado": "En la tienda escolar se venden conos de helado y la vendedora quiere saber cuánto producto cabe en cada uno. En la figura aparecen el radio y la altura en centímetros.",
     "caja": "En una empresa de mensajería se empacan objetos en cajas cuya forma aparece en la figura; las medidas están en centímetros y sirven para calcular el espacio disponible.",
     "carpa": "Para la feria del colegio se va a armar una carpa con la forma de la figura. Las medidas en centímetros aparecen rotuladas y sirven para saber el espacio interior disponible.",
     "balon": "En la clase de educación física se infló un balón. Los estudiantes midieron su radio en centímetros y lo anotaron en la figura para calcular cuánto aire contiene.",
     "matera": "En el proyecto de jardinería escolar se compró una matera con la forma que muestra la figura. Las medidas en centímetros permiten calcular cuánta tierra se necesita para llenarla.",
     "tanque": "En una finca del departamento se instaló un tanque para almacenar agua, con la forma y las medidas en centímetros que aparecen en la figura. El administrador quiere saber cuánta agua cabe.",
     "ladrillo": "En la construcción de un muro se usan ladrillos con la forma de la figura. El maestro anotó el largo, el ancho y la altura en centímetros para cotizar el material.",
     "rampa": "En el polideportivo se construyó una rampa de concreto con la forma de la figura. Las medidas en centímetros aparecen rotuladas y sirven para calcular el concreto utilizado.",
     "silueta": "En la feria de ciencias del colegio un grupo de estudiantes presentó varios cuerpos geométricos construidos en cartón; cada uno debe reconocerse por su forma tal como aparece en la figura.",
     "gaseosa": "En la cafetería del colegio se venden bebidas en un vaso con la forma de la figura. La figura muestra las medidas en centímetros para calcular cuánta bebida cabe.",
     "dado": "En una feria matemática se construyó un dado gigante con la forma de la figura; las medidas en centímetros se usarán para forrar sus caras con papel.",
     "aceite": "En la cocina del restaurante se compró un envase para aceite con la forma de la figura. La figura muestra las medidas en centímetros para calcular cuánto aceite contiene.",
    }
    return b[t]

ITEMS = []
plan = {5: [], 6: [], 7: [], 8: [], 9: [], 10: [], 11: []}

# ---- GRADO 5: reconocer cuerpos, cubos y prismas sencillos ----
plan[5] = [
 identificar("esfera", H("silueta"), "Reconocer la esfera"),
 identificar("cilindro", H("silueta"), "Reconocer el cilindro"),
 identificar("cono", H("silueta"), "Reconocer el cono"),
 identificar("cubo", H("silueta"), "Reconocer el cubo"),
 cubo(3, "volumen", H("dado"), "Volumen de un cubo pequeño"),
 cubo(4, "volumen", H("caja"), "Volumen de una caja cúbica"),
 cubo(5, "superficie", H("caja"), "Área total de un cubo"),
 prisma(4, 3, 2, "volumen", H("ladrillo"), "Volumen de un prisma pequeño"),
 prisma(5, 2, 3, "volumen", H("arena"), "Volumen de un molde"),
 cubo(10, "capacidad", H("aceite"), "Capacidad de un cubo en litros"),
]
# ---- GRADO 6 ----
plan[6] = [
 cubo(6, "volumen", H("dado"), "Volumen de un cubo"),
 cubo(4, "superficie", H("dado"), "Área total del cubo"),
 prisma(6, 4, 5, "volumen", H("caja"), "Volumen de una caja"),
 prisma(8, 5, 4, "volumen", H("ladrillo"), "Volumen de un ladrillo grande"),
 prisma(10, 10, 10, "capacidad", H("agua"), "Capacidad de un recipiente"),
 cilindro(2, 6, "volumen", H("gaseosa"), "Volumen de un vaso cilíndrico"),
 cilindro(3, 5, "volumen", H("leche"), "Volumen de un envase cilíndrico"),
 cubo(7, "superficie", H("caja"), "Superficie de un cubo"),
 prisma(5, 5, 8, "volumen", H("arena"), "Volumen de un molde cuadrado"),
 cubo(20, "capacidad", H("tanque"), "Capacidad de un depósito cúbico"),
]
# ---- GRADO 7 ----
plan[7] = [
 prisma(6, 5, 8, "volumen", H("caja"), "Volumen de un prisma"),
 cilindro(3, 7, "volumen", H("tanque"), "Volumen de un tanque cilíndrico"),
 cilindro(4, 6, "volumen", H("leche"), "Volumen de un envase cilíndrico"),
 cilindro(2, 8, "volumen", H("gaseosa"), "Volumen de un vaso alto"),
 cilindro(3, 6, "lateral", H("tanque"), "Área lateral de un cilindro"),
 prisma_triangular(6, 4, 10, H("rampa"), "Volumen de un prisma triangular"),
 prisma_triangular(8, 5, 6, H("rampa"), "Volumen de una rampa de concreto"),
 cono(3, 5, "volumen", H("helado"), "Volumen de un cono de helado"),
 prisma(10, 8, 5, "capacidad", H("agua"), "Capacidad de un recipiente rectangular"),
 cubo(15, "capacidad", H("aceite"), "Capacidad en litros de un cubo"),
]
# ---- GRADO 8 ----
plan[8] = [
 cilindro(4, 10, "volumen", H("tanque"), "Volumen de un tanque grande"),
 cilindro(5, 8, "volumen", H("agua"), "Volumen de un depósito cilíndrico"),
 cilindro(4, 9, "lateral", H("leche"), "Área lateral de un envase"),
 prisma_triangular(10, 6, 12, H("rampa"), "Volumen de un prisma triangular"),
 prisma_triangular(8, 6, 10, H("ladrillo"), "Volumen de un prisma triangular de concreto"),
 cono(4, 9, "volumen", H("helado"), "Volumen de un cono grande"),
 cono(5, 6, "volumen", H("matera"), "Volumen de una matera cónica"),
 cilindro(5, 10, "capacidad", H("tanque"), "Capacidad de un tanque en litros"),
 cubo(12, "capacidad", H("caja"), "Capacidad de una caja cúbica"),
 prisma(12, 10, 8, "capacidad", H("agua"), "Capacidad de un recipiente rectangular"),
]
# ---- GRADO 9 ----
plan[9] = [
 cono(6, 8, "volumen", H("helado"), "Volumen de un cono"),
 cono(4, 12, "volumen", H("matera"), "Volumen de una matera cónica"),
 piramide(6, 8, H("carpa"), "Volumen de una pirámide"),
 piramide(10, 9, H("carpa"), "Volumen de una carpa piramidal"),
 cilindro(6, 12, "volumen", H("tanque"), "Volumen de un tanque"),
 cilindro(5, 10, "total", H("leche"), "Área total de un envase cilíndrico"),
 prisma_triangular(12, 8, 15, H("rampa"), "Volumen de una rampa"),
 prisma_triangular(9, 6, 14, H("ladrillo"), "Volumen de un prisma triangular"),
 cilindro(5, 15, "volumen", H("tanque"), "Volumen de un tanque alto"),
 cubo(12, "superficie", H("caja"), "Área total de un cubo grande"),
]
# ---- GRADO 10 ----
plan[10] = [
 piramide(8, 12, H("carpa"), "Volumen de la carpa del colegio"),
 piramide(12, 10, H("carpa"), "Volumen de una pirámide grande"),
 esfera(3, H("balon"), "Volumen de una esfera"),
 esfera(6, H("balon"), "Volumen de un balón grande"),
 cono(5, 12, "capacidad", H("helado") if False else H("gaseosa"), "Capacidad de un cono en litros"),
 cilindro(6, 10, "total", H("tanque"), "Área total de un tanque"),
 compuesto(4, 8, 6, H("matera"), "Volumen de un sólido compuesto"),
 piramide(9, 14, H("carpa"), "Volumen de una carpa alta"),
 esfera(4, H("balon"), "Volumen de un balón"),
 cono(7, 9, "volumen", H("helado"), "Volumen de un cono ancho"),
]
# ---- GRADO 11 ----
plan[11] = [
 esfera(9, H("balon"), "Volumen de una esfera grande"),
 esfera(5, H("balon"), "Volumen de una esfera"),
 compuesto(5, 10, 8, H("tanque"), "Volumen de un tanque con tapa cónica"),
 compuesto(3, 12, 9, H("matera"), "Volumen de un adorno compuesto"),
 cono(6, 14, "volumen", H("helado"), "Volumen de un cono alto"),
 piramide(10, 15, H("carpa"), "Volumen de una carpa"),
 cilindro(7, 12, "total", H("tanque"), "Área total de un tanque grande"),
 compuesto(6, 14, 10, H("tanque"), "Volumen de un tanque con remate cónico"),
 esfera(12, H("balon"), "Volumen de un tanque esférico"),
 cilindro(8, 15, "volumen", H("agua"), "Volumen de un tanque de reserva"),
]

def contexto_icfes(ctx):
    """Clasifica el contexto según la historia, como en las pruebas Saber 11."""
    c = ctx.lower()
    if "feria de ciencias" in c or "matemátic" in c:
        return "matematico_cientifico"
    if ("colegio" in c or "estudiantes" in c or "barrio" in c or "escuela" in c
            or "polideportivo" in c or "unidad residencial" in c):
        return "comunitario_social"
    if "vivienda" in c or "familia" in c or "casa" in c:
        return "familiar_personal"
    return "laboral_ocupacional"


def rotar(items):
    letras = ["A","B","C","D"]
    for i, it in enumerate(items):
        ops=it["opciones"]; dis=it.get("distractores") or {}
        correcta=ops["A"]; erroneas=[(ops[l], dis.get(l,"")) for l in ("B","C","D")]
        p=i%4
        nuevas={letras[p]: correcta}; nuevos={}
        for letra,(val,txt) in zip([l for l in letras if l!=letras[p]], erroneas):
            nuevas[letra]=val
            if txt: nuevos[letra]=txt
        it["opciones"]=nuevas; it["clave_resp"]=letras[p]; it["distractores"]=nuevos

contador={g:0 for g in range(5,12)}
for g in range(5,12):
    for base in plan[g]:
        contador[g]+=1
        base["clave"]="sit-math-sol-g%d-%02d" % (g, contador[g])
        base["grado"]=g
        base["dificultad"]=base.pop("dificultad_cfg","media")
        base.pop("contexto_cfg", None)
        base["tipo_contexto"]=contexto_icfes(base["contexto"])
        base["afirmacion"]={"interpretacion":"1","formulacion":"2","argumentacion":"3"}[base["competencia"]]
        ITEMS.append(base)

rotar(ITEMS)

problemas=[]
for it in ITEMS:
    if len(it["contexto"])<90: problemas.append((it["clave"],"contexto"))
    if len(set(it["opciones"].values()))!=4: problemas.append((it["clave"],"opciones "+str(it["opciones"])))
    if len(it["distractores"])!=3: problemas.append((it["clave"],"distractores"))
    if it["clave_resp"] in it["distractores"]: problemas.append((it["clave"],"clave con distractor"))
    if len(it["justificacion"])<20: problemas.append((it["clave"],"justificacion"))
print("ítems nuevos:", len(ITEMS), "| por grado:", dict(sorted(contador.items())))
print("problemas:", problemas if problemas else "ninguno")
ruta="/media/iovalenciat/Datos5/01-Apps/App Prueba Saber/herramientas/geogebra/items-solidos-grados.json"
json.dump(ITEMS, open(ruta,"w",encoding="utf-8"), ensure_ascii=False, indent=1)
print("escrito:", ruta, os.path.getsize(ruta), "bytes")
