#!/usr/bin/env python3
"""70 ítems de estadística (10 por grado). Cada ítem guarda sus datos y su respuesta
se recalcula desde ellos; el contexto se arma con la MISMA variable que dibuja la gráfica."""
import json, os, statistics

AZUL=(20,110,180); NARANJA=(240,140,20); VERDE=(40,150,90); GRIS=(120,120,130)

def coord(v):
    v=round(float(v),4)
    return str(int(v)) if v.is_integer() else ("%.4f"%v).rstrip("0").rstrip(".")

def fmt(v):
    if isinstance(v,float):
        v=round(v,2)
        if v.is_integer(): return str(int(v))
        return ("%.2f"%v).rstrip("0").rstrip(".").replace(".",",")
    return str(v)

class Lienzo:
    def __init__(self):
        self.ggb=[]; self.et=[]; self.n=0; self.pts=[]; self.colores={}; self.tamanos={}
    def nom(self,b="o"):
        self.n+=1; return "%s%d"%(b,self.n)
    def pol(self,pares):
        for p in pares: self.pts.append(p)
    def seg(self,a,b,grosor=5,color=None,rotulo=None):
        n=self.nom("s")
        self.ggb.append("%s=Segment((%s,%s),(%s,%s))"%(n,coord(a[0]),coord(a[1]),coord(b[0]),coord(b[1])))
        self.pol([a,b])
        if rotulo: self.et.append([n,rotulo])
        if color: self.colores[n]=list(color)
        return n
    def rect(self,a,b,c,d,color=None):
        n=self.nom("r")
        self.ggb.append("%s=Polygon((%s,%s),(%s,%s),(%s,%s),(%s,%s))"%(n,coord(a[0]),coord(a[1]),coord(b[0]),coord(b[1]),
                                                                    coord(c[0]),coord(c[1]),coord(d[0]),coord(d[1])))
        self.pol([a,b,c,d])
        if color: self.colores[n]=list(color)
        return n
    def punto(self,x,y,color=None,tam=6):
        # nombre con MAYÚSCULA: en GeoGebra las minúsculas se interpretan como vectores (flechas)
        n=self.nom("P"); self.ggb.append("%s=(%s,%s)"%(n,coord(x),coord(y))); self.pol([(x,y)])
        self.tamanos[n]=tam
        if color: self.colores[n]=list(color)
        return n
    def texto(self,t,x,y):
        n=self.nom("t"); self.ggb.append('%s=Text("%s",(%s,%s))'%(n,str(t).replace('"',"'"),coord(x),coord(y)))
        self.pol([(x,y)]); return n
    def ventana(self,margen=0.10,arriba=0.14):
        xs=[p[0] for p in self.pts]; ys=[p[1] for p in self.pts]
        dx=(max(xs)-min(xs))*margen+0.4; dy=(max(ys)-min(ys))*margen+0.5
        return [min(xs)-dx, max(xs)+dx, min(ys)-dy, max(ys)+dy+(max(ys)-min(ys))*arriba]

def ejes(L,n_cat,ymax,rotulos_x=None,variable=None,paso=None):
    L.seg((0,0),(0,ymax*1.15),grosor=6,color=GRIS)
    L.seg((0,0),(n_cat+0.5,0),grosor=6,color=GRIS)
    p = paso or max(1,int(round(ymax/6.0)))
    v=p
    while v<=ymax*1.02:
        L.seg((-0.09,v),(0.09,v),grosor=4,color=GRIS)
        L.texto(fmt(v),-0.45 if v<10 else -0.8,v-0.16); v+=p
    if rotulos_x:
        for i,e in enumerate(rotulos_x): L.texto(e,i+0.5-len(str(e))*0.1,-1.4)
    if variable: L.texto(variable,-1.7,ymax*1.05)

def dibujar_barras(L,valores,rotulos,variable,color=AZUL):
    ymax=max(valores); ejes(L,len(valores),ymax,rotulos,variable)
    for i,v in enumerate(valores):
        L.rect((i+0.18,0),(i+0.82,0),(i+0.82,v),(i+0.18,v),color=color)

def dibujar_histograma(L,frecs,clases,variable,color=AZUL):
    ymax=max(frecs); ejes(L,len(frecs),ymax,None,variable)
    for i,f in enumerate(frecs): L.rect((i,0),(i+1,0),(i+1,f),(i,f),color=color)
    for i,c in enumerate(clases): L.texto(c,i+0.5-len(c)*0.11,-1.4)

def dibujar_puntos(L,frecs,rotulos,variable,color=AZUL):
    ymax=max(frecs); ejes(L,len(frecs),ymax,rotulos,variable)
    for i,f in enumerate(frecs):
        for j in range(int(f)): L.punto(i+0.5,j+1,color=color)

def dibujar_linea(L,valores,rotulos,variable,color=AZUL):
    ymax=max(valores)*1.1; ejes(L,len(valores),ymax,rotulos,variable)
    for i in range(len(valores)-1): L.seg((i+0.5,valores[i]),(i+1.5,valores[i+1]),grosor=5,color=color)
    for i,v in enumerate(valores): L.punto(i+0.5,v,color=color)

def dibujar_caja(L,c,rotulo,variable):
    y=2.0
    L.seg((0,y),(max(c["max"],1)*1.15,y),grosor=5,color=GRIS)
    L.seg((0,0),(0,y+1.2),grosor=5,color=GRIS)
    L.seg((c["min"],y),(c["q1"],y),grosor=5,color=GRIS)
    L.seg((c["q3"],y),(c["max"],y),grosor=5,color=GRIS)
    L.rect((c["q1"],y-0.6),(c["q3"],y-0.6),(c["q3"],y+0.6),(c["q1"],y+0.6),color=AZUL)
    L.seg((c["med"],y-0.6),(c["med"],y+0.6),grosor=6,color=NARANJA)
    L.seg((c["min"],y-0.3),(c["min"],y+0.3),grosor=5,color=GRIS)
    L.seg((c["max"],y-0.3),(c["max"],y+0.3),grosor=5,color=GRIS)
    L.texto(rotulo,c["min"],y+0.9); L.texto(variable,0,y+1.6)
    v=max(1,int(round(c["max"]/6.0)))
    for k in range(0,c["max"]+1,v): L.texto(str(k),k-0.15,0.35)

def dibujar_dispersion(L,xs,ys,var_x,var_y,color=AZUL):
    xmax=max(xs)*1.12; ymax=max(ys)*1.15
    L.seg((0,0),(0,ymax),grosor=6,color=GRIS); L.seg((0,0),(xmax,0),grosor=6,color=GRIS)
    for k in range(0,int(xmax)+1,max(1,int(round(xmax/6.0)))): L.texto(str(k),k-0.15,-1.2)
    for k in range(0,int(ymax)+1,max(1,int(round(ymax/6.0)))): L.texto(str(k),-0.7,k-0.16)
    L.texto(var_x,xmax*0.55,-2.1); L.texto(var_y,-2.2,ymax*0.95)
    for x,y in zip(xs,ys): L.punto(x,y,color=color)

def unicos(correcta, candidatos, sufijo=""):
    """Tres distractores únicos distintos de la respuesta."""
    salida=[]; usados={correcta}
    for valor,motivo in candidatos:
        v=str(valor)
        if v not in usados: salida.append((v,motivo)); usados.add(v)
        if len(salida)==3: break
    n=1
    while len(salida)<3:
        v="%s%s"%(n,sufijo)
        if v not in usados: salida.append((v,"Comete un error de cálculo o de lectura del gráfico.")); usados.add(v)
        n+=1
    return salida

def item(titulo, escenario, enunciado, correcta, candidatos, just, L, datos, comp="interpretacion",
         ev="1.2", dif="media", tipo="familiar_personal"):
    distractores=unicos(correcta,candidatos)
    vals=[correcta]+[d[0] for d in distractores]
    letras=["A","B","C","D"]
    return {"titulo":titulo,"contexto":escenario,"enunciado":enunciado,
            "opciones":{letras[i]:vals[i] for i in range(4)},"clave_resp":"A",
            "respuesta_correcta":correcta,
            "justificacion":just,
            "distractores":{letras[i+1]:distractores[i][1] for i in range(3)},
            "competencia":comp,"evidencia":ev,"categoria":"estadistica",
            "contenido":"Diferentes tipos de representación de datos (tablas y gráficas)",
            "tipo_contenido":"generico","ggb":L.ggb,"etiquetas":L.et,"modo":"figura","cuadrado":False,
            "colores":L.colores,"puntos":L.tamanos,"ventana":L.ventana(),"datos":datos,
            "dificultad_cfg":dif,"contexto_cfg":tipo}

def ctx(lugar, variable, sujeto, proposito, autor="la persona encargada", entidad=None):
    """Contexto construido con la MISMA variable que muestra la gráfica."""
    extra = (" En la gráfica se presenta el número de %s en cada categoría." % entidad) if entidad else ""
    return ("En %s se registró %s por parte de %s, con el fin de %s. "
            "La información se organizó en una gráfica que elaboró %s para presentarla al grupo.%s"
            % (lugar, variable, sujeto, proposito, autor, extra))

ITEMS=[]; cont={g:0 for g in range(5,12)}
def agr(g,it):
    cont[g]+=1; it["clave"]="sit-math-est-g%d-%02d"%(g,cont[g]); it["grado"]=g
    it["dificultad"]=it.pop("dificultad_cfg"); it["tipo_contexto"]=it.pop("contexto_cfg")
    it["afirmacion"]={"interpretacion":"1","formulacion":"2","argumentacion":"3"}[it["competencia"]]
    ITEMS.append(it)

def suma(xs): return sum(xs)
def prom(xs): return round(sum(xs)/len(xs),2)
def mediana(xs): return statistics.median(xs)

# ============ GRADO 5 ============
def g5():
    v=[12,18,9,15,21]; cats=["Lunes","Martes","Miércoles","Jueves","Viernes"]; var="Frutas vendidas"
    L=Lienzo(); dibujar_barras(L,v,cats,var)
    agr(5,item("Ventas de frutas por día",
        ctx("la tienda escolar","la cantidad de frutas vendidas cada día de la semana","la vendedora",
            "saber qué días debe surtir más producto"),
        "¿Qué día se vendieron más frutas?","El viernes, con 21 frutas",
        [("El martes, con 18 frutas","Se queda con la segunda barra más alta."),
         ("El lunes, con 12 frutas","Toma la primera barra de la gráfica."),
         ("El jueves, con 15 frutas","Elige una barra intermedia sin comparar todas.")],
        "La barra más alta es la del viernes: llega a 21 frutas vendidas y ninguna otra la alcanza.",
        L,{"tipo":"barras","categorias":cats,"valores":v,"pregunta":"max","variable":var},dif="baja"))

    v=[8,10,6,12]; cats=["Caminando","Bus","Bicicleta","Moto"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=VERDE)
    agr(5,item("Medios de transporte al colegio",
        ctx("el barrio","el medio de transporte que usa cada estudiante para llegar al colegio",
            "los estudiantes de grado quinto","proponer campañas de movilidad segura","el personero estudiantil"),
        "¿Cuántos estudiantes se encuestaron en total?","36 estudiantes",
        [("12 estudiantes","Toma solo la barra más alta."),("10 estudiantes","Toma una sola barra."),
         ("46 estudiantes","Suma de más al leer las barras.")],
        "Se suman las cuatro barras: 8 + 10 + 6 + 12 = 36 estudiantes.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"total","variable":var},
        dif="baja",tipo="comunitario_social"))

    v=[25,30,22,18,27]; cats=["Lunes","Martes","Miércoles","Jueves","Viernes"]; var="Temperatura (°C)"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(5,item("Temperatura máxima de la semana",
        ctx("el patio del colegio","la temperatura máxima registrada cada día de la semana",
            "el comité ambiental","analizar cómo varía el clima durante la semana","el comité ambiental"),
        "¿Cuál fue el día con la temperatura más baja?","El jueves, con 18 °C",
        [("El miércoles, con 22 °C","Elige la segunda barra más baja."),
         ("El lunes, con 25 °C","Confunde la primera barra con la menor."),
         ("El viernes, con 27 °C","Toma una barra alta en lugar de la más baja.")],
        "La barra más baja es la del jueves, con 18 °C, que es el menor valor de la gráfica.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"min","variable":var},
        dif="baja",tipo="matematico_cientifico"))

    frec=[2,3,1,4]; cats=["Equipo A","Equipo B","Equipo C","Equipo D"]; var="Partidos ganados"
    L=Lienzo(); dibujar_puntos(L,frec,cats,var)
    agr(5,item("Partidos ganados por equipo",
        ctx("el campeonato intercursos","la cantidad de partidos ganados por cada equipo",
            "los organizadores del campeonato","premiar a los equipos con mejor desempeño","el coordinador deportivo"),
        "Según el diagrama de puntos, ¿cuántos partidos ganó el equipo D?","4 partidos",
        [("3 partidos","Cuenta los puntos del equipo B."),("2 partidos","Cuenta los puntos del equipo A."),
         ("1 partido","Cuenta los puntos del equipo C.")],
        "Sobre el equipo D hay 4 puntos apilados y cada punto es un partido ganado: son 4 partidos.", L,
        {"tipo":"puntos","categorias":cats,"frecuencias":frec,"pregunta":"leer","indice":3,"variable":var},
        dif="baja",tipo="comunitario_social"))

    v=[15,9,12,6]; cats=["Ene","Feb","Mar","Abr"]; var="Consumo (m³)"
    L=Lienzo(); dibujar_barras(L,v,cats,var)
    agr(5,item("Consumo de agua por mes",
        ctx("una vivienda de Bucaramanga","el consumo de agua registrado en la factura de cada mes",
            "la familia","comparar los meses y reducir el gasto del próximo semestre"),
        "¿Cuántos metros cúbicos se consumieron más en enero que en abril?","9 m³",
        [("15 m³","Toma el consumo de enero sin compararlo."),("6 m³","Toma el consumo de abril."),
         ("21 m³","Suma los dos meses en lugar de restarlos.")],
        "Enero registró 15 m³ y abril 6 m³; la diferencia es 15 − 6 = 9 m³.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"diferencia_extremos","variable":var}))

    frec=[3,7,5,2]; clases=["40-49","50-59","60-69","70-79"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=VERDE)
    agr(5,item("Pesos de los estudiantes por intervalos",
        ctx("la brigada de salud del colegio","el peso de cada estudiante agrupado en intervalos de 10 kg",
            "el personal de salud","detectar cuántos estudiantes necesitan seguimiento nutricional", entidad="estudiantes"),
        "Según el histograma, ¿cuántos estudiantes pesan entre 50 y 59 kg?","7 estudiantes",
        [("3 estudiantes","Lee el primer intervalo."),("5 estudiantes","Lee el intervalo 60-69."),
         ("17 estudiantes","Suma dos intervalos.")],
        "La barra del intervalo 50-59 llega a 7, que es el número de estudiantes en ese rango de peso.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"leer_clase","indice":1,"variable":var},
        ev="1.1",tipo="matematico_cientifico"))

    v=[6,6,9,6,4]; cats=["Curso A","Curso B","Curso C","Curso D","Curso E"]; var="Libros leídos"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(5,item("Libros leídos por curso",
        ctx("la biblioteca escolar","la cantidad de libros leídos por los estudiantes de cada curso",
            "los cursos de primaria","decidir qué títulos comprar el próximo año","la bibliotecaria"),
        "¿Cuál es el valor que más se repite (la moda) en la gráfica?","6 libros",
        [("9 libros","Elige el valor más alto, no el más repetido."),("4 libros","Elige el valor más bajo."),
         ("31 libros","Suma todas las barras.")],
        "El valor 6 aparece en tres cursos (A, B y D), más veces que cualquier otro: la moda es 6 libros.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"moda","variable":var},
        tipo="comunitario_social"))

    v=[18,20,19,24,26]; cats=["Lunes","Martes","Miércoles","Jueves","Viernes"]; var="Temperatura (°C)"
    L=Lienzo(); dibujar_linea(L,v,cats,var,color=NARANJA)
    agr(5,item("Temperatura día por día",
        ctx("la estación meteorológica del colegio","la temperatura máxima de cada día de la semana",
            "los estudiantes de grado quinto","explicar cómo cambia el clima día a día"),
        "¿Entre qué días la temperatura subió más?","Entre el miércoles y el jueves",
        [("Entre el lunes y el martes","Confunde el primer tramo con el de mayor subida."),
         ("Entre el jueves y el viernes","Toma el tramo final, donde la subida es menor."),
         ("Entre el martes y el miércoles","Elige un tramo en el que la temperatura bajó.")],
        "Del miércoles (19 °C) al jueves (24 °C) subió 5 °C, el mayor aumento de la semana.", L,
        {"tipo":"linea","categorias":cats,"valores":v,"pregunta":"mayor_salto","variable":var},
        tipo="matematico_cientifico"))

    v=[4,7,5,9,6]; cats=["A","B","C","D","E"]; var="Puntos"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=VERDE)
    agr(5,item("Puntos del campeonato",
        ctx("el campeonato intercursos","los puntos anotados por cada equipo en el torneo",
            "los cinco equipos participantes","organizar la tabla de posiciones","el coordinador deportivo"),
        "¿Cuántos puntos más marcó el equipo D que el equipo A?","5 puntos",
        [("9 puntos","Toma solo los puntos del equipo D."),("4 puntos","Toma los puntos del equipo A."),
         ("13 puntos","Suma los dos valores.")],
        "El equipo D marcó 9 y el equipo A marcó 4; la diferencia es 9 − 4 = 5 puntos.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"diferencia_indices","i":0,"j":3,"variable":var},
        tipo="comunitario_social"))

    frec=[1,4,2,3]; cats=["0-1 h","1-2 h","2-3 h","3-4 h"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_puntos(L,frec,cats,var,color=VERDE)
    agr(5,item("Horas de estudio diarias",
        ctx("un curso de grado quinto","la cantidad de horas que estudia cada estudiante al día, agrupadas por rangos",
            "los estudiantes del curso","conocer los hábitos de estudio del grupo","el orientador escolar"),
        "Según el diagrama de puntos, ¿cuántos estudiantes se encuestaron en total?","10 estudiantes",
        [("4 estudiantes","Cuenta solo el grupo más numeroso."),("6 estudiantes","Suma únicamente dos grupos."),
         ("24 estudiantes","Multiplica los grupos en lugar de sumarlos.")],
        "Se cuentan todos los puntos del diagrama: 1 + 4 + 2 + 3 = 10 estudiantes.", L,
        {"tipo":"puntos","categorias":cats,"frecuencias":frec,"pregunta":"total","variable":var},
        tipo="comunitario_social"))
g5()

# ============ GRADO 6 ============
def g6():
    v=[7,9,8,12,10]; cats=["Lunes","Martes","Miércoles","Jueves","Viernes"]; var="Unidades vendidas"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(6,item("Ventas diarias de la panadería",
        ctx("la panadería del barrio","la cantidad de unidades vendidas cada día de la semana",
            "la panadera","decidir cuánto pan hornear cada día"),
        "¿Cuál fue el promedio de ventas diarias?","9,2 unidades",
        [("10 unidades","Toma el valor más alto de la gráfica."),("8 unidades","Toma un valor intermedio sin promediar."),
         ("46 unidades","Suma las ventas sin dividir.")],
        "La suma es 7 + 9 + 8 + 12 + 10 = 46 y al dividir entre 5 días se obtiene 9,2 unidades por día.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"promedio","variable":var}))

    v=[5,8,3,6,4]; cats=["Casa 1","Casa 2","Casa 3","Casa 4","Casa 5"]; var="Consumo (m³)"
    L=Lienzo(); dibujar_barras(L,v,cats,var)
    agr(6,item("Consumo de agua por vivienda",
        ctx("un conjunto residencial","el consumo de agua en metros cúbicos de cada vivienda durante un mes",
            "cinco familias","comparar los consumos y promover el ahorro"),
        "¿Cuál es el rango del consumo entre las cinco viviendas?","5 m³",
        [("8 m³","Toma el mayor consumo sin restar el menor."),("3 m³","Toma el menor consumo."),
         ("26 m³","Suma los consumos.")],
        "El mayor consumo es 8 y el menor es 3; el rango es 8 − 3 = 5 m³.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"rango","variable":var}))

    frec=[2,5,6,3]; clases=["0-9","10-19","20-29","30-39"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var)
    agr(6,item("Minutos de estudio por intervalos",
        ctx("un curso de grado sexto","los minutos diarios de estudio de cada estudiante, agrupados en intervalos de 10 minutos",
            "los estudiantes del curso","conocer cuánto tiempo dedican al estudio","el orientador escolar", entidad="estudiantes"),
        "¿Cuántos estudiantes se encuestaron en total?","16 estudiantes",
        [("6 estudiantes","Toma el intervalo más alto."),("11 estudiantes","Suma solo dos intervalos."),
         ("4 estudiantes","Cuenta los intervalos, no los estudiantes.")],
        "Se suman las alturas de las cuatro barras: 2 + 5 + 6 + 3 = 16 estudiantes.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"total","variable":var},ev="1.1"))

    frec=[3,4,5,2]; cats=["0","1","2","3"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_puntos(L,frec,cats,var)
    agr(6,item("Cantidad de mascotas por estudiante",
        ctx("un curso de grado sexto","la cantidad de mascotas que tiene cada estudiante en su casa",
            "los estudiantes del curso","preparar una jornada de cuidado animal","el docente de ciencias"),
        "¿Cuál es la cantidad de mascotas que más se repite?","2 mascotas",
        [("3 mascotas","Elige el valor menor."),("1 mascota","Elige una categoría intermedia."),
         ("0 mascotas","Toma la categoría más baja.")],
        "La columna con más puntos es la de 2 mascotas, con 5 estudiantes: ese es el valor modal.", L,
        {"tipo":"puntos","categorias":cats,"frecuencias":frec,"pregunta":"moda","variable":var},
        tipo="familiar_personal"))

    v=[12,15,9,18,11]; cats=["Ene","Feb","Mar","Abr","May"]; var="Consumo (m³)"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=VERDE)
    agr(6,item("Consumo mensual de agua",
        ctx("una vivienda de Floridablanca","el consumo de agua en metros cúbicos de cada mes",
            "la familia","revisar sus hábitos y reducir el gasto"),
        "¿Cuál es la mediana del consumo mensual?","12 m³",
        [("11 m³","Toma el último valor de la serie ordenada."),("13 m³","Promedia sin ordenar los datos."),
         ("15 m³","Toma un valor alto de la gráfica.")],
        "Al ordenar los datos (9, 11, 12, 15, 18) el valor central es 12 m³, que es la mediana.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"mediana","variable":var}))

    frec=[20,25,15,30]; clases=["8-9","10-11","12-13","14-15"]; var="Número de días"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=NARANJA)
    agr(6,item("Temperaturas registradas por intervalos",
        ctx("la estación del IDEAM en el municipio","la temperatura máxima de cada día, agrupada en intervalos de 2 °C",
            "los registros de la estación","saber en qué rango de temperatura se concentran más días del mes", entidad="días"),
        "¿Cuál intervalo de temperatura se presentó más veces?","14-15 °C",
        [("10-11 °C","Elige un intervalo intermedio."),("8-9 °C","Toma el primer intervalo."),
         ("12-13 °C","Confunde el intervalo más bajo con el más alto.")],
        "La barra más alta del histograma es la del intervalo 14-15 °C.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"moda_clase","variable":var},
        tipo="matematico_cientifico"))

    v=[6,7,7,8,7,9]; cats=["A","B","C","D","E","F"]; var="Goles"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(6,item("Goles por equipo",
        ctx("el torneo intercursos","la cantidad de goles marcados por cada equipo",
            "los seis equipos participantes","reconocer el rendimiento de cada equipo","el coordinador deportivo"),
        "¿Cuál es la moda de los goles marcados?","7 goles",
        [("9 goles","Toma el valor mayor."),("6 goles","Toma el menor valor."),
         ("8 goles","Elige un valor que aparece una sola vez.")],
        "El valor 7 se repite en tres equipos, más que cualquier otro: la moda es 7 goles.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"moda","variable":var},tipo="comunitario_social"))

    v=[40,35,50,45]; cats=["Lunes","Martes","Miércoles","Jueves"]; var="Libros prestados"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=VERDE)
    agr(6,item("Libros prestados por día",
        ctx("la biblioteca escolar","la cantidad de libros prestados cada día de la semana",
            "la bibliotecaria","programar el personal necesario en la semana","la bibliotecaria"),
        "¿Cuál es el promedio de libros prestados por día?","42,5 libros",
        [("50 libros","Toma el mayor valor."),("45 libros","Toma un valor intermedio."),
         ("170 libros","Suma sin dividir.")],
        "La suma es 40 + 35 + 50 + 45 = 170 y al dividir entre 4 días se obtiene 42,5 libros por día.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"promedio","variable":var},tipo="comunitario_social"))

    frec=[1,3,5,2]; clases=["0-4","5-9","10-14","15-19"]; var="Número de viviendas"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var)
    agr(6,item("Rangos de consumo de agua",
        ctx("un barrio del municipio","el consumo de agua en metros cúbicos de cada vivienda, agrupado en intervalos de 5 m³",
            "los medidores del acueducto","identificar cuántas viviendas consumen más agua", entidad="viviendas"),
        "¿En cuál rango de consumo hay 5 viviendas?","10-14 m³",
        [("0-4 m³","Toma el primer rango."),("5-9 m³","Confunde el segundo rango."),
         ("15-19 m³","Toma el último rango.")],
        "La barra que llega a 5 corresponde al rango 10-14 m³.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"clase_con_frecuencia","frecuencia":5,"variable":var},ev="1.1"))

    v=[3,5,4,6,2]; cats=["A","B","C","D","E"]; var="Horas semanales"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(6,item("Horas de estudio semanales",
        ctx("los cinco cursos de bachillerato","la cantidad de horas semanales de estudio reportadas por cada curso",
            "los directores de curso","comparar el tiempo de estudio entre cursos"),
        "¿Cuál es el rango de horas estudiadas?",  "4 horas",
        [("6 horas","Toma el mayor valor."),("2 horas","Toma el menor valor."),
         ("20 horas","Suma las horas de todos.")],
        "El mayor valor es 6 horas y el menor es 2 horas; el rango es 6 − 2 = 4 horas.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"rango","variable":var}))
g6()

# ============ GRADO 7 ============
def g7():
    frec=[4,9,12,6,3]; clases=["0-4","5-9","10-14","15-19","20-24"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var)
    agr(7,item("Minutos de estudio por intervalos",
        ctx("una encuesta aplicada en el colegio","los minutos diarios de estudio, agrupados en intervalos de 5 minutos",
            "los estudiantes de grado séptimo","identificar cuántos estudian más de un cuarto de hora", entidad="estudiantes"),
        "¿Cuántos estudiantes estudian 15 minutos o más?","9 estudiantes",
        [("3 estudiantes","Cuenta solo el último intervalo."),("25 estudiantes","Suma los tres primeros intervalos."),
         ("12 estudiantes","Toma solo el intervalo más alto.")],
        "Se suman los dos intervalos finales: 6 + 3 = 9 estudiantes que estudian 15 minutos o más.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"cola_superior","desde":3,"variable":var},dif="alta"))

    v=[5,6,6,7,8,6,9]; cats=["A","B","C","D","E","F","G"]; var="Consumo (m³)"
    L=Lienzo(); dibujar_barras(L,v,cats,var)
    agr(7,item("Consumo de agua en siete viviendas",
        ctx("siete viviendas de un barrio","el consumo de agua en metros cúbicos de cada vivienda",
            "las siete familias","comparar sus consumos y ahorrar agua"),
        "¿Cuál es la mediana de los consumos?","6 m³",
        [("7 m³","Toma el cuarto valor de la serie sin ordenar."),("8 m³","Elige un valor alto."),
         ("9 m³","Toma el valor mayor.")],
        "Al ordenar 5, 6, 6, 6, 7, 8, 9 el valor central (cuarto dato) es 6 m³, que es la mediana.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"mediana","variable":var},dif="alta"))

    frec=[2,6,8,4]; clases=["40-49","50-59","60-69","70-79"]; var="Número de personas"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=VERDE)
    agr(7,item("Pesos por intervalos",
        ctx("una jornada de salud del municipio","el peso en kilogramos de cada persona, agrupado en intervalos de 10 kg",
            "el equipo médico","planear las recomendaciones nutricionales del barrio", entidad="personas"),
        "¿Cuál es el total de personas registradas?","20 personas",
        [("8 personas","Toma la barra más alta."),("14 personas","Suma solo dos barras."),
         ("4 personas","Cuenta las barras, no las personas.")],
        "Se suman las frecuencias: 2 + 6 + 8 + 4 = 20 personas.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"total","variable":var},ev="1.1"))

    frec=[1,2,4,3,2]; cats=["0","1","2","3","4"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_puntos(L,frec,cats,var)
    agr(7,item("Hermanos por estudiante",
        ctx("un curso de grado séptimo","la cantidad de hermanos que tiene cada estudiante",
            "los estudiantes del curso","organizar los grupos de trabajo del proyecto familiar"),
        "¿Cuál es el promedio de hermanos por estudiante?","2,25 hermanos",
        [("2 hermanos","Toma el valor modal."),("4 hermanos","Toma el valor mayor."),
         ("12 hermanos","Suma sin dividir.")],
        "La suma es 0×1 + 1×2 + 2×4 + 3×3 + 4×2 = 27 con 12 estudiantes: 27 ÷ 12 = 2,25 hermanos.", L,
        {"tipo":"puntos","categorias":cats,"frecuencias":frec,"pregunta":"promedio_ponderado","variable":var},
        dif="alta"))

    v=[30,28,32,26,34]; cats=["Lunes","Martes","Miércoles","Jueves","Viernes"]; var="Ventas"
    L=Lienzo(); dibujar_linea(L,v,cats,var)
    agr(7,item("Ventas diarias de la panadería",
        ctx("la panadería del barrio","las ventas diarias en unidades durante una semana",
            "la administradora","programar la producción de la semana siguiente"),
        "¿Cuál es la diferencia entre el día de mayores ventas y el de menores ventas?","8 unidades",
        [("34 unidades","Toma solo el mayor valor."),("26 unidades","Toma solo el menor valor."),
         ("42 unidades","Suma los dos extremos.")],
        "El mayor valor es 34 y el menor es 26; la diferencia es 34 − 26 = 8 unidades.", L,
        {"tipo":"linea","categorias":cats,"valores":v,"pregunta":"rango","variable":var}))

    frec=[3,7,9,5,2]; clases=["0-19","20-39","40-59","60-79","80-99"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=NARANJA)
    agr(7,item("Pasos diarios por intervalos",
        ctx("la clase de educación física","la cantidad de pasos diarios de cada estudiante, agrupada en intervalos de 20 pasos",
            "los estudiantes del curso","comparar el nivel de actividad física del grupo", entidad="estudiantes"),
        "¿Cuál es la frecuencia del intervalo donde se concentra la mayoría?","9 estudiantes",
        [("7 estudiantes","Confunde el intervalo anterior."),("5 estudiantes","Toma el intervalo siguiente."),
         ("26 estudiantes","Suma todas las frecuencias.")],
        "La barra más alta del histograma llega a 9, en el intervalo 40-59.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"moda_clase_frecuencia","variable":var},
        tipo="comunitario_social"))

    v=[10,12,14,12,16,12]; cats=["A","B","C","D","E","F"]; var="Puntos"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=VERDE)
    agr(7,item("Puntos por equipo",
        ctx("el torneo interescolar","los puntos anotados por cada uno de los seis equipos",
            "los seis equipos participantes","definir los clasificados a la final","el coordinador deportivo"),
        "¿Cuál es el promedio de puntos por equipo?","12,67 puntos",
        [("12 puntos","Toma el valor modal."),("16 puntos","Toma el mayor valor."),
         ("76 puntos","Suma sin dividir.")],
        "La suma es 76 y hay 6 equipos: 76 ÷ 6 = 12,67 puntos en promedio.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"promedio","variable":var},
        tipo="comunitario_social",dif="alta"))

    frec=[5,10,15,8]; clases=["0-4","5-9","10-14","15-19"]; var="Número de viviendas"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var)
    agr(7,item("Consumo de agua por rangos",
        ctx("un barrio de Bucaramanga","el consumo de agua en metros cúbicos de cada vivienda, agrupado en intervalos de 5 m³",
            "la junta de acción comunal","diseñar una campaña de ahorro de agua", entidad="viviendas"),
        "¿Qué porcentaje de las viviendas consume menos de 10 m³?","39,47 %",
        [("15 %","Toma la barra más alta."),("50 %","Divide el total en dos partes iguales sin usar los datos."),
         ("26,32 %","Usa solo el primer intervalo.")],
        "Las viviendas con menos de 10 m³ son 5 + 10 = 15 de un total de 38: 15 ÷ 38 ≈ 0,3947, es decir 39,47 %.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"porcentaje_hasta","indice":1,"variable":var},
        comp="formulacion",ev="2.3",dif="alta",tipo="comunitario_social"))

    v=[6,8,10,8,12]; cats=["A","B","C","D","E"]; var="Libros leídos"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=VERDE)
    agr(7,item("Libros leídos por grupo",
        ctx("la biblioteca escolar","la cantidad de libros leídos por cada grupo de lectura",
            "los cinco grupos de lectura","reconocer el grupo con mejor desempeño","la bibliotecaria"),
        "¿Cuál es la mediana de los libros leídos?","8 libros",
        [("10 libros","Toma el tercer valor de la serie sin ordenar."),("12 libros","Toma el mayor valor."),
         ("6 libros","Toma el menor valor.")],
        "Al ordenar 6, 8, 8, 10, 12 el valor central es 8 libros, que es la mediana.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"mediana","variable":var},tipo="comunitario_social"))

    frec=[4,6,4,2]; cats=["1","2","3","4"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_puntos(L,frec,cats,var,color=NARANJA)
    agr(7,item("Hermanos por estudiante",
        ctx("un curso de grado séptimo","la cantidad de hermanos de cada estudiante",
            "los estudiantes del curso","planear una actividad para las familias"),
        "¿Cuántos estudiantes tienen 3 o más hermanos?","6 estudiantes",
        [("4 estudiantes","Toma solo la categoría de 3 hermanos."),("2 estudiantes","Toma la categoría de 4 hermanos."),
         ("16 estudiantes","Suma todos los estudiantes.")],
        "Con 3 hermanos hay 4 estudiantes y con 4 hermanos hay 2: en total 4 + 2 = 6 estudiantes.", L,
        {"tipo":"puntos","categorias":cats,"frecuencias":frec,"pregunta":"cola_superior","desde":2,"variable":var},
        dif="alta"))
g7()

# ============ GRADO 8 ============
def g8():
    frec=[3,8,10,6,3]; clases=["140-149","150-159","160-169","170-179","180-189"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var)
    agr(8,item("Estaturas por intervalos",
        ctx("la brigada de salud","la estatura en centímetros de cada estudiante, agrupada en intervalos de 10 cm",
            "los estudiantes de bachillerato","conocer cómo se distribuyen las estaturas del curso", entidad="estudiantes"),
        "¿Cuántos estudiantes miden menos de 160 cm?","11 estudiantes",
        [("8 estudiantes","Toma solo el segundo intervalo."),("30 estudiantes","Suma todas las frecuencias."),
         ("10 estudiantes","Toma el intervalo más alto.")],
        "Se suman los dos primeros intervalos: 3 + 8 = 11 estudiantes con estatura menor a 160 cm.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"porcentaje_hasta_indice","indice":1,"unidad":"estudiantes","variable":var},
        dif="alta"))

    frec=[2,4,9,7,4]; clases=["1-5","6-10","11-15","16-20","21-25"]; var="Número de personas"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=VERDE)
    agr(8,item("Tiempos de desplazamiento",
        ctx("una encuesta de movilidad del barrio","el tiempo en minutos que tarda cada persona en llegar a su trabajo, agrupado en intervalos",
            "los habitantes del sector","proponer mejoras en las rutas de transporte", entidad="personas"),
        "¿Cuál es la frecuencia relativa del intervalo 11-15 minutos?","0,3462",
        [("9","Usa la frecuencia absoluta en lugar de la relativa."),
         ("0,0769","Divide entre el número de intervalos."),("0,2692","Divide la frecuencia de otro intervalo.")],
        "El total es 2 + 4 + 9 + 7 + 4 = 26 personas; la frecuencia relativa es 9 ÷ 26 ≈ 0,3462.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"frecuencia_relativa","indice":2,"variable":var},
        comp="formulacion",ev="2.3",dif="alta"))

    v=[15,18,12,20,15,16]; cats=["A","B","C","D","E","F"]; var="Puntos"
    L=Lienzo(); dibujar_barras(L,v,cats,var)
    agr(8,item("Puntajes del campeonato",
        ctx("el campeonato intercursos","los puntos anotados por cada equipo en el torneo",
            "los seis equipos participantes","calcular el rendimiento promedio del torneo","el coordinador deportivo"),
        "¿Cuál es la media de los puntajes?","16 puntos",
        [("15 puntos","Toma el valor modal."),("20 puntos","Toma el mayor valor."),
         ("96 puntos","Suma sin dividir.")],
        "La suma es 15 + 18 + 12 + 20 + 15 + 16 = 96; al dividir entre 6 se obtiene 16 puntos de media.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"promedio","variable":var},tipo="comunitario_social"))

    c={"min":3,"q1":5,"med":8,"q3":11,"max":12}; var="Días de lluvia"
    L=Lienzo(); dibujar_caja(L,c,"Distribución mensual",var)
    agr(8,item("Días de lluvia del mes",
        ctx("la estación meteorológica del municipio","la cantidad de días con lluvia registrada en cada mes del año",
            "los registros de la estación","comparar los meses y planear la siembra"),
        "Según el diagrama de caja, ¿cuál es la mediana de días de lluvia?","8 días",
        [("11 días","Toma el tercer cuartil."),("5 días","Toma el primer cuartil."),
         ("12 días","Toma el valor máximo.")],
        "La línea naranja dentro de la caja marca la mediana, que corresponde a 8 días de lluvia.", L,
        {"tipo":"caja","caja":c,"pregunta":"mediana","variable":var},
        tipo="matematico_cientifico",dif="alta"))

    v=[20,25,35,20]; cats=["Semana 1","Semana 2","Semana 3","Semana 4"]; var="Docenas vendidas"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(8,item("Ventas semanales de la panadería",
        ctx("la panadería del barrio","las docenas de pan vendidas en cada semana del mes",
            "la administradora","decidir cuánta materia prima comprar"),
        "¿En qué porcentaje aumentaron las ventas de la semana 1 a la semana 3?","75 %",
        [("35 %","Usa el valor final sin compararlo."),("40 %","Resta sin calcular el porcentaje."),
         ("15 %","Resta los porcentajes parciales.")],
        "El aumento es 35 − 20 = 15 docenas sobre una base de 20: 15 ÷ 20 = 0,75, es decir, 75 %.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"variacion_porcentual","i":0,"j":2,"variable":var},
        comp="formulacion",ev="2.1",dif="alta"))

    frec=[5,9,12,7,2]; cats=["0","1","2","3","4"]; var="Número de hogares"
    L=Lienzo(); dibujar_puntos(L,frec,cats,var)
    agr(8,item("Computadores por hogar",
        ctx("una encuesta aplicada a los hogares del barrio","la cantidad de computadores que tiene cada hogar encuestado",
            "los hogares encuestados","gestionar una sala de informática comunitaria", entidad="hogares"),
        "¿Cuál es la mediana de computadores por hogar?","2 computadores",
        [("3 computadores","Toma un valor alto de la serie."),("1 computador","Toma un valor bajo de la serie."),
         ("12 computadores","Usa la frecuencia del valor modal.")],
        "Con 35 hogares, el dato central corresponde al valor 2, que acumula la mayor frecuencia: la mediana es 2 computadores.", L,
        {"tipo":"puntos","categorias":cats,"frecuencias":frec,"pregunta":"mediana_ponderada","variable":var},
        ev="1.2",dif="alta",tipo="comunitario_social"))

    xs=[1,2,3,4,5,6]; ys=[3,4,6,7,8,10]
    L=Lienzo(); dibujar_dispersion(L,xs,ys,"Horas de estudio","Puntaje")
    agr(8,item("Horas de estudio y puntaje",
        ctx("una encuesta a estudiantes de grado octavo","las horas de estudio semanales y el puntaje obtenido por cada estudiante en la prueba",
            "los estudiantes del curso","analizar si el tiempo de estudio se relaciona con el puntaje"),
        "¿Qué relación se observa entre las horas de estudio y el puntaje?",
        "A mayor cantidad de horas de estudio, mayor puntaje",
        [("A mayor cantidad de horas, menor puntaje","Invierte la tendencia de los puntos."),
         ("No hay ninguna relación entre las variables","Ignora que los puntos siguen una tendencia."),
         ("El puntaje no cambia con las horas de estudio","Supone puntos sobre una línea horizontal.")],
        "Los puntos suben de izquierda a derecha: al aumentar las horas de estudio también aumenta el puntaje.", L,
        {"tipo":"dispersion","xs":xs,"ys":ys,"pregunta":"tendencia","variable":var if False else "Horas de estudio y puntaje"},
        comp="argumentacion",ev="3.2",dif="alta"))

    v=[8,10,12,10,15,10,9]; cats=["Casa 1","Casa 2","Casa 3","Casa 4","Casa 5","Casa 6","Casa 7"]; var="Consumo (m³)"
    L=Lienzo(); dibujar_barras(L,v,cats,var)
    agr(8,item("Consumo de agua en siete viviendas",
        ctx("siete viviendas de un barrio","el consumo de agua en metros cúbicos de cada vivienda durante el mes",
            "las siete familias","identificar las viviendas con mayor consumo"),
        "¿Cuántos metros cúbicos consume la vivienda que más gasta respecto al promedio (10,57 m³)?","4,43 m³ más",
        [("15 m³","Toma el dato mayor sin restar la media."),("10,57 m³","Toma la media como si fuera la diferencia."),
         ("5 m³","Redondea de más el resultado.")],
        "El dato mayor es 15 y la media es 10,57; la diferencia es 15 − 10,57 = 4,43 m³.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"desviacion_max","variable":var},
        comp="formulacion",ev="2.3",dif="alta"))

    frec=[12,18,10,5]; clases=["0-1","2-3","4-5","6-7"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=VERDE)
    agr(8,item("Libros leídos por intervalos",
        ctx("la biblioteca escolar","la cantidad de libros leídos al año por cada estudiante, agrupada en intervalos",
            "los estudiantes de bachillerato","decidir cuántos ejemplares comprar","la bibliotecaria", entidad="estudiantes"),
        "¿Cuál es la clase modal (el intervalo con más estudiantes)?","2-3 libros",
        [("0-1 libros","Toma el primer intervalo."),("4-5 libros","Toma un intervalo con menos frecuencia."),
         ("18 libros","Confunde la frecuencia con el intervalo.")],
        "El intervalo con mayor frecuencia es 2-3 libros, con 18 estudiantes: esa es la clase modal.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"moda_clase","variable":var},
        tipo="comunitario_social",dif="alta"))

    v=[4,6,5,8,7,9]; cats=["Ene","Feb","Mar","Abr","May","Jun"]; var="Miles de pasos"
    L=Lienzo(); dibujar_linea(L,v,cats,var,color=NARANJA)
    agr(8,item("Pasos por mes",
        ctx("el programa de actividad física del colegio","los miles de pasos caminados en promedio cada mes",
            "los estudiantes del proyecto","motivar el ejercicio durante el semestre"),
        "¿Cuál es el rango de los datos de la gráfica?","5 mil pasos",
        [("9 mil pasos","Toma el valor máximo."),("4 mil pasos","Toma el valor mínimo."),
         ("6 mil pasos","Cuenta los meses.")],
        "El máximo es 9 y el mínimo es 4; el rango es 9 − 4 = 5 mil pasos.", L,
        {"tipo":"linea","categorias":cats,"valores":v,"pregunta":"rango","variable":var},
        tipo="comunitario_social"))
g8()

# ============ GRADO 9 ============
def g9():
    frec=[4,8,14,10,4]; clases=["0-9","10-19","20-29","30-39","40-49"]; var="Número de viviendas"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var)
    agr(9,item("Consumo de energía por vivienda",
        ctx("un barrio del municipio","el consumo de energía en kilovatios de cada vivienda, agrupado en intervalos",
            "la empresa de energía","identificar el rango de mayor consumo del sector"),
        "¿En qué intervalo se ubica el consumo de la vivienda que ocupa la posición central?","20-29 kWh",
        [("10-19 kWh","Toma la clase anterior."),("0-9 kWh","Toma la primera clase."),
         ("40-49 kWh","Toma la última clase.")],
        "Hay 40 viviendas; el dato central (posiciones 20 y 21) cae en la clase 20-29 kWh, que acumula hasta 26 viviendas.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"clase_mediana","variable":var},
        dif="alta"))

    c={"min":10,"q1":16,"med":24,"q3":30,"max":40}; var="Puntajes"
    L=Lienzo(); dibujar_caja(L,c,"Grupo de grado noveno",var)
    agr(9,item("Puntajes de una prueba",
        ctx("una prueba aplicada a los estudiantes de grado noveno","los puntajes obtenidos por el grupo en la prueba de matemáticas",
            "el grupo de grado noveno","analizar la dispersión de los resultados","el docente de matemáticas"),
        "¿Cuál es el rango intercuartílico (Q3 − Q1) de los puntajes?","14 puntos",
        [("30 puntos","Toma solo el tercer cuartil."),("16 puntos","Toma solo el primer cuartil."),
         ("24 puntos","Toma la mediana.")],
        "Q3 = 30 y Q1 = 16; el rango intercuartílico es 30 − 16 = 14 puntos.", L,
        {"tipo":"caja","caja":c,"pregunta":"ric","variable":var},
        comp="formulacion",ev="2.3",dif="alta",tipo="comunitario_social"))

    v=[30,45,25,50,40]; cats=["Lunes","Martes","Miércoles","Jueves","Viernes"]; var="Personas atendidas"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(9,item("Personas atendidas en la tienda",
        ctx("la tienda del barrio","la cantidad de personas atendidas cada día de la semana",
            "la dueña del negocio","organizar los turnos del personal"),
        "¿Cuál es la media de personas atendidas?",  "38 personas",
        [("40 personas","Toma un valor central."),("50 personas","Toma el valor mayor."),
         ("190 personas","Suma sin dividir.")],
        "La suma es 30 + 45 + 25 + 50 + 40 = 190; al dividir entre 5 días se obtiene 38 personas por día.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"promedio","variable":var}))

    frec=[6,12,18,9,5]; clases=["50-59","60-69","70-79","80-89","90-99"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=NARANJA)
    agr(9,item("Puntajes de la prueba por intervalos",
        ctx("una prueba institucional","los puntajes obtenidos, agrupados en intervalos de 10 puntos",
            "los estudiantes de grado noveno","saber cuántos superaron el nivel esperado", entidad="estudiantes"),
        "¿Qué porcentaje de estudiantes obtuvo 80 puntos o más?","28 %",
        [("18 %","Toma la clase más frecuente."),("14 %","Usa el número de estudiantes sin convertirlo a porcentaje."),
         ("72 %","Calcula el porcentaje complementario.")],
        "Los estudiantes con 80 o más puntos son 9 + 5 = 14 de un total de 50: 14 ÷ 50 = 0,28, es decir, 28 %.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"porcentaje_desde","indice":3,"variable":var},
        comp="formulacion",ev="2.3",dif="alta",tipo="comunitario_social"))

    xs=[2,3,4,5,6,7,8]; ys=[4,5,7,6,9,10,12]
    L=Lienzo(); dibujar_dispersion(L,xs,ys,"Horas de sueño","Rendimiento")
    agr(9,item("Horas de sueño y rendimiento",
        ctx("un estudio con estudiantes de grado noveno","las horas de sueño y el rendimiento en una prueba de atención",
            "los estudiantes del curso","analizar si el descanso se relaciona con el rendimiento"),
        "¿Cuál es la tendencia que muestran los datos?","Al aumentar las horas de sueño aumenta el rendimiento",
        [("Al aumentar las horas de sueño baja el rendimiento","Invierte la tendencia de los puntos."),
         ("No se puede establecer ninguna tendencia","Ignora el patrón creciente."),
         ("Los datos no están relacionados con las horas de sueño","Descarta la relación visible.")],
        "Los puntos se ordenan de abajo a la izquierda hacia arriba a la derecha: la relación es creciente.", L,
        {"tipo":"dispersion","xs":xs,"ys":ys,"pregunta":"tendencia","variable":"Horas de sueño y rendimiento"},
        comp="argumentacion",ev="3.2",dif="alta",tipo="matematico_cientifico"))

    v=[12,15,15,18,20,15,22]; cats=["A","B","C","D","E","F","G"]; var="Ventas"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=VERDE)
    agr(9,item("Ventas por vendedor",
        ctx("una empresa de la región","las ventas cerradas por cada vendedor en el mes",
            "los siete vendedores","reconocer el desempeño del equipo","el jefe de ventas"),
        "¿Cuál es la moda de las ventas?","15 ventas",
        [("22 ventas","Toma el valor mayor."),("12 ventas","Toma el valor menor."),
         ("18 ventas","Elige un valor que aparece una vez.")],
        "El valor 15 aparece tres veces, más que cualquier otro: la moda es 15 ventas.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"moda","unidad":"ventas","variable":var},
        tipo="laboral_ocupacional"))

    frec=[2,5,9,12,7,3]; cats=["0","1","2","3","4","5"]; var="Número de hogares"
    L=Lienzo(); dibujar_puntos(L,frec,cats,var)
    agr(9,item("Personas por hogar",
        ctx("una encuesta del barrio","la cantidad de personas que viven en cada hogar encuestado",
            "las familias del sector","planear la entrega de ayudas del programa social", entidad="hogares"),
        "¿Cuál es el promedio de personas por hogar?","2,68 personas",
        [("3 personas","Toma el valor modal."),("4 personas","Toma la categoría con más hogares en lugar del promedio."),
         ("2 personas","Toma un valor bajo de la tabla.")],
        "La suma es 0×2 + 1×5 + 2×9 + 3×12 + 4×7 + 5×3 = 102 con 38 hogares: 102 ÷ 38 ≈ 2,68 personas.", L,
        {"tipo":"puntos","categorias":cats,"frecuencias":frec,"pregunta":"promedio_ponderado","variable":var},
        comp="formulacion",ev="2.1",dif="alta"))

    c={"min":20,"q1":30,"med":42,"q3":50,"max":58}; var="Minutos"
    L=Lienzo(); dibujar_caja(L,c,"Tiempos de desplazamiento",var)
    agr(9,item("Tiempos de desplazamiento al colegio",
        ctx("los estudiantes de grado noveno","el tiempo en minutos que tarda cada estudiante en llegar al colegio",
            "los estudiantes del curso","conocer los tiempos extremos del grupo"),
        "¿Cuál es el valor máximo del diagrama de caja?","58 minutos",
        [("50 minutos","Toma el tercer cuartil."),("42 minutos","Toma la mediana."),
         ("20 minutos","Toma el valor mínimo.")],
        "El extremo derecho del bigote indica el valor máximo, que en la gráfica es 58 minutos.", L,
        {"tipo":"caja","caja":c,"pregunta":"maximo","variable":var},
        ev="1.1",tipo="comunitario_social"))

    v=[18,20,22,24,26,28]; cats=["Ene","Feb","Mar","Abr","May","Jun"]; var="Consumo (m³)"
    L=Lienzo(); dibujar_linea(L,v,cats,var)
    agr(9,item("Consumo de agua por mes",
        ctx("una vivienda del municipio","el consumo de agua en metros cúbicos de cada mes del semestre",
            "la familia","identificar los meses de mayor gasto"),
        "¿Cuál es la diferencia entre el consumo de junio y el de enero?","10 m³",
        [("28 m³","Toma solo el valor final."),("18 m³","Toma solo el valor inicial."),
         ("46 m³","Suma los dos valores.")],
        "Junio registró 28 m³ y enero 18 m³; la diferencia es 28 − 18 = 10 m³.", L,
        {"tipo":"linea","categorias":cats,"valores":v,"pregunta":"diferencia_extremos","variable":var}))

    frec=[8,14,10,4]; clases=["1-2","3-4","5-6","7-8"]; var="Número de hogares"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=VERDE)
    agr(9,item("Computadores por hogar por intervalos",
        ctx("una encuesta de conectividad del barrio","la cantidad de computadores por hogar, agrupada en intervalos",
            "las familias encuestadas","gestionar una sala de informática comunitaria", entidad="hogares"),
        "¿Cuál es la frecuencia acumulada hasta el intervalo 3-4?","22 hogares",
        [("14 hogares","Toma solo la frecuencia del intervalo."),("8 hogares","Toma la primera frecuencia."),
         ("36 hogares","Suma todos los intervalos.")],
        "La frecuencia acumulada es 8 + 14 = 22 hogares hasta el intervalo 3-4.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"acumulada_hasta","indice":1,"variable":var},
        comp="formulacion",ev="2.3",dif="alta",tipo="comunitario_social"))
g9()

# ============ GRADO 10 ============
def g10():
    c={"min":5,"q1":12,"med":20,"q3":28,"max":35}; var="Puntajes"
    L=Lienzo(); dibujar_caja(L,c,"Curso de grado décimo",var)
    agr(10,item("Puntajes del curso",
        ctx("la prueba de matemáticas del curso de grado décimo","los puntajes obtenidos por los estudiantes",
            "los estudiantes del curso","analizar el 50 % central de los resultados","el docente de matemáticas"),
        "¿Entre qué valores se encuentra el 50 % central de los datos?","Entre 12 y 28 puntos",
        [("Entre 5 y 35 puntos","Usa los extremos absolutos."),("Entre 20 y 28 puntos","Toma la mediana y el tercer cuartil."),
         ("Entre 12 y 20 puntos","Toma el primer cuartil y la mediana.")],
        "El 50 % central queda entre Q1 y Q3, es decir, entre 12 y 28 puntos.", L,
        {"tipo":"caja","caja":c,"pregunta":"central","variable":var},ev="1.2",dif="alta"))

    frec=[3,7,12,10,6,2]; clases=["0-4","5-9","10-14","15-19","20-24","25-29"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var)
    agr(10,item("Horas de estudio por intervalos",
        ctx("una encuesta a estudiantes de grado décimo","las horas semanales de estudio, agrupadas en intervalos de 5 horas",
            "los estudiantes del curso","identificar el intervalo donde se ubica la mitad del grupo", entidad="estudiantes"),
        "¿En cuál intervalo se ubica el percentil 50 de los datos?","10-14 horas",
        [("5-9 horas","Toma la clase anterior a la mediana."),("15-19 horas","Toma la clase siguiente."),
         ("25-29 horas","Toma la última clase.")],
        "Con 40 estudiantes, el dato central cae en el intervalo 10-14 horas, que acumula hasta 22 estudiantes: allí está el percentil 50.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"clase_mediana","variable":var},
        ev="1.2",dif="alta"))

    xs=[1,2,3,4,5,6,7]; ys=[2,4,5,4,7,8,9]
    L=Lienzo(); dibujar_dispersion(L,xs,ys,"Semanas","Altura (cm)")
    agr(10,item("Crecimiento de una planta",
        ctx("el laboratorio de biología del colegio","la altura en centímetros de una planta al final de cada semana",
            "los estudiantes de grado décimo","describir el crecimiento de la planta en el tiempo"),
        "¿Qué tipo de relación muestran las variables?","Una relación creciente entre las semanas y la altura",
        [("Una relación decreciente entre las variables","Invierte el patrón de los puntos."),
         ("Una relación constante entre las variables","Supone puntos sobre una línea horizontal."),
         ("No hay relación entre las variables","Ignora la tendencia visible.")],
        "Al aumentar las semanas la altura también aumenta, aunque no de forma perfectamente lineal: la relación es creciente.", L,
        {"tipo":"dispersion","xs":xs,"ys":ys,"pregunta":"tendencia","variable":"Semanas y altura"},
        comp="argumentacion",ev="3.2",tipo="matematico_cientifico"))

    v=[120,150,130,180,160,140]; cats=["A","B","C","D","E","F"]; var="Docenas vendidas"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(10,item("Ventas por punto de venta",
        ctx("una empresa de alimentos","las docenas vendidas en cada uno de sus seis puntos de venta",
            "los administradores","identificar el punto de venta con mayor desviación respecto al promedio"),
        "¿Cuál es la diferencia entre el punto de mayor venta y el promedio (146,67 docenas)?","33,33 docenas",
        [("180 docenas","Toma el valor máximo sin restar la media."),("146,67 docenas","Toma la media como diferencia."),
         ("30 docenas","Redondea el cálculo.")],
        "El valor mayor es 180 y la media es 146,67; la diferencia es 180 − 146,67 = 33,33 docenas.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"desviacion_max","variable":var},
        comp="formulacion",ev="2.3",dif="alta"))

    frec=[10,20,30,25,15]; clases=["0-19","20-39","40-59","60-79","80-99"]; var="Número de hogares"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=VERDE)
    agr(10,item("Consumo de energía por rangos",
        ctx("la empresa de energía del municipio","el consumo en kilovatios de cada hogar, agrupado en intervalos",
            "los hogares del sector","calcular qué proporción consume más energía", entidad="hogares"),
        "¿Qué proporción de hogares consume 60 kWh o más?","0,40",
        [("0,30","Toma la clase más frecuente."),("0,60","Calcula el complemento."),
         ("0,25","Usa una sola de las dos clases finales.")],
        "Los hogares con 60 kWh o más son 25 + 15 = 40 de 100: 40 ÷ 100 = 0,40.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"proporcion_desde","indice":3,"variable":var},
        comp="formulacion",ev="2.3",dif="alta",tipo="matematico_cientifico"))

    c={"min":8,"q1":14,"med":18,"q3":24,"max":30}; var="Días con sol"
    L=Lienzo(); dibujar_caja(L,c,"Registro anual",var)
    agr(10,item("Días con sol al mes",
        ctx("la estación meteorológica","la cantidad de días con sol registrada en cada mes",
            "los registros de la estación","conocer la variación total del año"),
        "¿Cuál es el rango total de los datos del diagrama de caja?","22 días",
        [("10 días","Calcula el rango intercuartílico."),("30 días","Toma el máximo."),
         ("8 días","Toma el mínimo.")],
        "El rango total es máximo − mínimo = 30 − 8 = 22 días.", L,
        {"tipo":"caja","caja":c,"pregunta":"rango","variable":var},comp="formulacion",ev="2.1",tipo="matematico_cientifico"))

    v=[9,11,13,11,15,11,17]; cats=["A","B","C","D","E","F","G"]; var="Puntaje"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(10,item("Puntajes por estudiante",
        ctx("un concurso de lectura","el puntaje obtenido por cada uno de los siete participantes",
            "los participantes del concurso","definir el orden de premiación","el jurado del concurso"),
        "¿Cuál es la mediana de los puntajes?","11",
        [("13","Toma un valor alto."),("9","Toma el menor valor."),
         ("17","Toma el mayor valor.")],
        "Al ordenar 9, 11, 11, 11, 13, 15, 17 el valor central es 11, que es la mediana.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"mediana","unidad":"","variable":var},
        ev="1.2",tipo="comunitario_social"))

    xs=[2,4,6,8,10]; ys=[5,9,12,16,20]
    L=Lienzo(); dibujar_dispersion(L,xs,ys,"Sesiones","Puntos")
    agr(10,item("Sesiones de entrenamiento",
        ctx("el equipo de baloncesto del colegio","los puntos anotados según el número de sesiones de entrenamiento realizadas",
            "los jugadores del equipo","estimar el efecto del entrenamiento en el rendimiento"),
        "¿Cuál es la razón de cambio aproximada entre la primera y la última observación?","1,875 puntos por sesión",
        [("20 puntos por sesión","Toma el último valor sin dividir."),("5 puntos por sesión","Toma el primer valor."),
         ("15 puntos por sesión","Resta los extremos sin dividir.")],
        "Entre (2 sesiones, 5 puntos) y (10 sesiones, 20 puntos) el cambio es 15 puntos en 8 sesiones: 15 ÷ 8 = 1,875 puntos por sesión.", L,
        {"tipo":"dispersion","xs":xs,"ys":ys,"pregunta":"razon_cambio","variable":"Sesiones y puntos"},
        comp="formulacion",ev="2.1",dif="alta",tipo="comunitario_social"))

    frec=[6,10,14,8,2]; cats=["0","1","2","3","4"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_puntos(L,frec,cats,var)
    agr(10,item("Libros leídos por estudiante",
        ctx("un curso de grado décimo","la cantidad de libros leídos por cada estudiante en el semestre",
            "los estudiantes del curso","evaluar el plan lector del período","el docente de lenguaje"),
        "¿Cuál es la media de libros leídos?","1,75 libros",
        [("2 libros","Toma el valor modal."),("4 libros","Toma el valor máximo."),
         ("14 libros","Usa la frecuencia mayor.")],
        "La suma es 0×6 + 1×10 + 2×14 + 3×8 + 4×2 = 70 con 40 estudiantes: 70 ÷ 40 = 1,75 libros.", L,
        {"tipo":"puntos","categorias":cats,"frecuencias":frec,"pregunta":"promedio_ponderado","variable":var},
        comp="formulacion",ev="2.1",dif="alta",tipo="comunitario_social"))

    v=[25,30,35,40,45,50]; cats=["Ene","Feb","Mar","Abr","May","Jun"]; var="Miles de pasos"
    L=Lienzo(); dibujar_linea(L,v,cats,var,color=NARANJA)
    agr(10,item("Pasos caminados por mes",
        ctx("el programa de salud del municipio","los miles de pasos caminados en promedio cada mes por los participantes",
            "los usuarios del programa","evaluar el aumento de la actividad física"),
        "¿Cuál es el crecimiento porcentual de enero a junio?","100 %",
        [("50 %","Resta sin calcular el porcentaje."),("25 %","Usa el valor inicial sin comparar."),
         ("45 %","Usa la diferencia con otra base.")],
        "El aumento es 50 − 25 = 25 mil pasos sobre una base de 25: 25 ÷ 25 = 1, es decir, un crecimiento del 100 %.", L,
        {"tipo":"linea","categorias":cats,"valores":v,"pregunta":"variacion_porcentual","i":0,"j":5,"variable":var},
        comp="formulacion",ev="2.1",dif="alta",tipo="comunitario_social"))
g10()

# ============ GRADO 11 ============
def g11():
    c={"min":4,"q1":10,"med":16,"q3":22,"max":30}; var="Minutos"
    L=Lienzo(); dibujar_caja(L,c,"Tiempos de desplazamiento",var)
    agr(11,item("Tiempos de desplazamiento",
        ctx("un estudio de movilidad con estudiantes de grado once","el tiempo en minutos que tarda cada estudiante en llegar al colegio",
            "los estudiantes del curso","proponer horarios de salida más eficientes"),
        "¿Cuál es el rango intercuartílico de los datos?","12 minutos",
        [("26 minutos","Calcula el rango total."),("22 minutos","Toma el tercer cuartil."),
         ("10 minutos","Toma el primer cuartil.")],
        "Q3 = 22 y Q1 = 10, así que el rango intercuartílico es 22 − 10 = 12 minutos.", L,
        {"tipo":"caja","caja":c,"pregunta":"ric","variable":var},
        comp="formulacion",ev="2.3",dif="alta",tipo="comunitario_social"))

    xs=[1,2,3,4,5,6,7,8]; ys=[3,4,4,6,7,9,11,12]
    L=Lienzo(); dibujar_dispersion(L,xs,ys,"Semanas","Altura (cm)")
    agr(11,item("Modelo de crecimiento de una planta",
        ctx("el proyecto ambiental del colegio","la altura en centímetros de una planta registrada cada semana",
            "los estudiantes de grado once","estimar la altura que tendrá la planta en las próximas semanas"),
        "Si la tendencia continúa, ¿qué altura se esperaría en la semana 10?","Aproximadamente 15 cm",
        [("Aproximadamente 12 cm","Repite el último dato observado."),("Aproximadamente 20 cm","Sobrestima la tendencia."),
         ("Aproximadamente 8 cm","Usa un dato intermedio.")],
        "Entre la semana 1 y la 8 la altura sube 9 cm en 7 semanas, cerca de 1,3 cm por semana; al agregar 2 semanas al último dato (12 cm) se esperan unos 15 cm.", L,
        {"tipo":"dispersion","xs":xs,"ys":ys,"pregunta":"prediccion","variable":"Semanas y altura"},
        comp="argumentacion",ev="3.3",dif="alta",tipo="matematico_cientifico"))

    v=[40,55,60,75,80,95]; cats=["Estrato 1","Estrato 2","Estrato 3","Estrato 4","Estrato 5","Estrato 6"]; var="Consumo (kWh)"
    L=Lienzo(); dibujar_barras(L,v,cats,var)
    agr(11,item("Consumo de energía por estrato",
        ctx("un estudio de la empresa de energía","el consumo promedio de energía en kilovatios por estrato socioeconómico",
            "los usuarios del municipio","analizar cómo cambia el consumo entre estratos", entidad="usuarios"),
        "¿Cuál es el promedio de consumo entre los estratos?","67,5 kWh",
        [("95 kWh","Toma el mayor valor."),("60 kWh","Toma un valor intermedio."),
         ("405 kWh","Suma sin dividir.")],
        "La suma es 40 + 55 + 60 + 75 + 80 + 95 = 405; al dividir entre 6 estratos se obtiene 67,5 kWh.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"promedio","variable":var},
        comp="formulacion",ev="2.1",dif="alta"))

    frec=[5,15,30,35,15]; clases=["0-9","10-19","20-29","30-39","40-49"]; var="Número de hogares"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var,color=VERDE)
    agr(11,item("Encuesta de consumo de agua",
        ctx("una encuesta del acueducto","el consumo de agua en metros cúbicos de cada hogar, agrupado en intervalos",
            "los hogares del municipio","fijar metas de ahorro por sector", entidad="hogares"),
        "¿En cuál intervalo se ubica el percentil 80 del consumo?","30-39 m³",
        [("20-29 m³","Toma la clase anterior."),("40-49 m³","Toma la última clase."),
         ("0-9 m³","Toma la primera clase.")],
        "El 80 % de 100 hogares son 80; las frecuencias acumuladas llegan a 50 en la clase 20-29 y a 85 en la clase 30-39, donde está el percentil 80.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"clase_percentil","percentil":80,"variable":var},
        ev="1.2",dif="alta",tipo="matematico_cientifico"))

    c={"min":6,"q1":12,"med":18,"q3":26,"max":34}; var="Valores registrados"
    L=Lienzo(); dibujar_caja(L,c,"Muestra del estudio",var)
    agr(11,item("Distribución de una muestra",
        ctx("un estudio estadístico del curso de grado once","los valores registrados de una variable medida en una muestra de la población",
            "los estudiantes del curso","interpretar los cuartiles de la distribución"),
        "¿Qué porcentaje de los datos se encuentra por debajo de Q1?","25 %",
        [("50 %","Confunde el primer cuartil con la mediana."),("75 %","Toma el tercer cuartil."),
         ("100 %","Incluye el máximo en lugar de Q1.")],
        "Por definición, el primer cuartil deja el 25 % de los datos por debajo y el 75 % por encima.", L,
        {"tipo":"caja","caja":c,"pregunta":"porcentaje_q1","variable":var},
        ev="1.2",dif="alta",tipo="comunitario_social"))

    v=[10,14,12,18,16,20,22]; cats=["A","B","C","D","E","F","G"]; var="Ventas"
    L=Lienzo(); dibujar_barras(L,v,cats,var,color=NARANJA)
    agr(11,item("Ventas por sucursal",
        ctx("una cadena de tiendas de la región","las ventas mensuales de cada sucursal",
            "los siete locales","comparar el desempeño de las sucursales","la gerencia regional"),
        "¿Cuál es la mediana de las ventas?","16 ventas",
        [("18 ventas","Toma un valor alto."),("10 ventas","Toma el valor mínimo."),
         ("22 ventas","Toma el valor máximo.")],
        "Al ordenar 10, 12, 14, 16, 18, 20, 22 el valor central es 16, que es la mediana.", L,
        {"tipo":"barras","categorias":cats,"valores":v,"pregunta":"mediana","unidad":"ventas","variable":var},
        ev="1.2",tipo="laboral_ocupacional"))

    xs=[2,3,4,5,6,7]; ys=[3,5,8,9,10,13]
    L=Lienzo(); dibujar_dispersion(L,xs,ys,"Horas de práctica","Aciertos")
    agr(11,item("Práctica y aciertos",
        ctx("el equipo de fútbol del colegio","los aciertos logrados según las horas de práctica semanal de cada jugador",
            "los jugadores del equipo","medir el efecto de la práctica en el desempeño"),
        "¿Cuál es la razón de cambio aproximada entre la primera y la última observación?","2 aciertos por hora",
        [("13 aciertos por hora","Toma el último valor sin dividir."),("3 aciertos por hora","Toma el primer valor."),
         ("10 aciertos por hora","Usa la diferencia sin dividir.")],
        "Entre (2 horas, 3 aciertos) y (7 horas, 13 aciertos) el cambio es 10 aciertos en 5 horas: 10 ÷ 5 = 2 aciertos por hora.", L,
        {"tipo":"dispersion","xs":xs,"ys":ys,"pregunta":"razon_cambio","variable":"Horas y aciertos"},
        comp="formulacion",ev="2.1",dif="alta",tipo="comunitario_social"))

    frec=[8,16,26,30,20]; clases=["0-4","5-9","10-14","15-19","20-24"]; var="Número de estudiantes"
    L=Lienzo(); dibujar_histograma(L,frec,clases,var)
    agr(11,item("Puntajes por intervalos",
        ctx("la prueba institucional de grado once","los puntajes obtenidos por los estudiantes, agrupados en intervalos de 5 puntos",
            "los estudiantes del curso","calcular la proporción de estudiantes por rango", entidad="estudiantes"),
        "¿Cuál es la frecuencia relativa del intervalo 15-19?","0,30",
        [("30","Usa la frecuencia absoluta."),("0,20","Divide la frecuencia de otro intervalo."),
         ("0,50","Calcula el complemento.")],
        "El total es 8 + 16 + 26 + 30 + 20 = 100 estudiantes; la frecuencia relativa es 30 ÷ 100 = 0,30.", L,
        {"tipo":"histograma","clases":clases,"frecuencias":frec,"pregunta":"frecuencia_relativa","indice":3,"variable":var},
        comp="formulacion",ev="2.3",dif="alta",tipo="comunitario_social"))

    v=[18,22,26,24,30,28]; cats=["Ene","Feb","Mar","Abr","May","Jun"]; var="Consumo (m³)"
    L=Lienzo(); dibujar_linea(L,v,cats,var)
    agr(11,item("Consumo de agua del semestre",
        ctx("una vivienda del municipio","el consumo de agua en metros cúbicos de cada mes del semestre",
            "la familia","evaluar el resultado de sus hábitos de ahorro"),
        "¿Cuál fue el consumo promedio del semestre?","24,67 m³",
        [("30 m³","Toma el valor máximo."),("18 m³","Toma el valor mínimo."),
         ("148 m³","Suma sin dividir.")],
        "La suma es 18 + 22 + 26 + 24 + 30 + 28 = 148; al dividir entre 6 meses el promedio es 24,67 m³.", L,
        {"tipo":"linea","categorias":cats,"valores":v,"pregunta":"promedio","variable":var},
        comp="formulacion",ev="2.1",dif="alta"))

    c={"min":12,"q1":20,"med":28,"q3":36,"max":44}; var="Horas"
    L=Lienzo(); dibujar_caja(L,c,"Horas de trabajo comunitario",var)
    agr(11,item("Horas de trabajo comunitario",
        ctx("el proyecto de servicio social del colegio","las horas de trabajo comunitario realizadas por los estudiantes",
            "los estudiantes de grado once","analizar la distribución del esfuerzo del grupo"),
        "Si la distribución es simétrica, ¿cuál es la media de horas?",  "28 horas",
        [("36 horas","Usa el tercer cuartil."),("20 horas","Usa el primer cuartil."),
         ("44 horas","Usa el valor máximo.")],
        "En una distribución simétrica la media coincide con la mediana, que en la gráfica es 28 horas.", L,
        {"tipo":"caja","caja":c,"pregunta":"media_simetrica","variable":var},
        comp="argumentacion",ev="3.1",dif="alta",tipo="comunitario_social"))
g11()

# ============ AUDITORÍA: recalcula cada respuesta desde sus datos ============
def valor_numerico(texto):
    import re
    m=re.search(r"(-?\d[\d.,]*)", str(texto))
    if not m: return None
    return float(m.group(1).replace(".","").replace(",","."))

def recalcular(it):
    d=it["datos"]; p=d["pregunta"]; t=d["tipo"]
    if t=="barras":
        v=d["valores"]
        if p=="max": return ("cat", d["categorias"][v.index(max(v))], max(v))
        if p=="min": return ("cat", d["categorias"][v.index(min(v))], min(v))
        if p=="total": return ("num", sum(v))
        if p=="promedio": return ("num", round(sum(v)/len(v),2))
        if p=="rango": return ("num", max(v)-min(v))
        if p=="mediana": return ("num", statistics.median(v))
        if p=="moda": return ("num", statistics.mode(v))
        if p=="diferencia_extremos": return ("num", max(v)-min(v))
        if p=="diferencia_indices": return ("num", v[d["j"]]-v[d["i"]])
        if p=="variacion_porcentual": return ("num", round((v[d["j"]]-v[d["i"]])/v[d["i"]]*100,2))
        if p=="desviacion_max": return ("num", round(max(v)-sum(v)/len(v),2))
    if t=="histograma":
        f=d["frecuencias"]
        if p=="leer_clase": return ("num", f[d["indice"]])
        if p=="clase_con_frecuencia":
            return ("cat", d["clases"][f.index(d["frecuencia"])], d["frecuencia"])
        if p=="total": return ("num", sum(f))
        if p=="moda_clase": return ("cat", d["clases"][f.index(max(f))], max(f))
        if p=="moda_clase_frecuencia": return ("num", max(f))
        if p=="cola_superior": return ("num", sum(f[d["desde"]:]))
        if p=="porcentaje_hasta": return ("num", round(sum(f[:d["indice"]+1])/sum(f)*100,2))
        if p=="porcentaje_hasta_indice": return ("num", sum(f[:d["indice"]+1]))
        if p=="porcentaje_desde": return ("num", round(sum(f[d["indice"]:])/sum(f)*100,2))
        if p=="proporcion_desde": return ("num", round(sum(f[d["indice"]:])/sum(f),2))
        if p=="frecuencia_relativa": return ("num", round(f[d["indice"]]/sum(f),4))
        if p=="acumulada_hasta": return ("num", sum(f[:d["indice"]+1]))
        if p=="clase_mediana":
            total=sum(f); acum=0
            for i,x in enumerate(f):
                acum+=x
                if acum>=total/2: return ("cat", d["clases"][i], 0)
        if p=="clase_percentil":
            total=sum(f); objetivo=total*d["percentil"]/100.0; acum=0
            for i,x in enumerate(f):
                acum+=x
                if acum>=objetivo: return ("cat", d["clases"][i], 0)
    if t=="puntos":
        f=d["frecuencias"]
        if p=="leer": return ("num", f[d["indice"]])
        if p=="total": return ("num", sum(f))
        if p=="moda": return ("cat", d["categorias"][f.index(max(f))], max(f))
        if p=="cola_superior": return ("num", sum(f[d["desde"]:]))
        if p=="promedio_ponderado":
            total=sum(f); suma=sum(float(c)*x for c,x in zip(d["categorias"],f))
            return ("num", round(suma/total,2))
        if p=="mediana_ponderada":
            total=sum(f); acum=0
            for c,x in zip(d["categorias"],f):
                acum+=x
                if acum>=total/2: return ("cat", c, 0)
    if t=="linea":
        v=d["valores"]
        if p=="rango": return ("num", max(v)-min(v))
        if p=="promedio": return ("num", round(sum(v)/len(v),2))
        if p=="diferencia_extremos": return ("num", max(v)-min(v))
        if p=="mayor_salto":
            saltos=[v[i+1]-v[i] for i in range(len(v)-1)]
            i=saltos.index(max(saltos))
            return ("par", d["categorias"][i], d["categorias"][i+1], max(saltos))
        if p=="variacion_porcentual": return ("num", round((v[d["j"]]-v[d["i"]])/v[d["i"]]*100,2))
    if t=="caja":
        c=d["caja"]
        if p=="mediana": return ("num", c["med"])
        if p=="ric": return ("num", c["q3"]-c["q1"])
        if p=="rango": return ("num", c["max"]-c["min"])
        if p=="maximo": return ("num", c["max"])
        if p=="central": return ("par_num", c["q1"], c["q3"])
        if p=="porcentaje_q1": return ("num", 25)
        if p=="media_simetrica": return ("num", c["med"])
    if t=="dispersion":
        xs,ys=d["xs"],d["ys"]
        if p=="tendencia": return ("tend", ys[-1] > ys[0])
        if p=="razon_cambio": return ("num", round((ys[-1]-ys[0])/(xs[-1]-xs[0]),3))
        if p=="prediccion": return ("num", ys[-1] + (ys[-1]-ys[0])/(xs[-1]-xs[0])*2)
    return ("?", )

def auditar(items):
    fallos=[]
    for it in items:
        r=recalcular(it)
        resp=it["respuesta_correcta"]
        clave=it["clave_resp"]
        opcion_clave=it["opciones"][clave]
        if opcion_clave != resp:
            fallos.append((it["clave"],"la clave no contiene la respuesta guardada",opcion_clave,resp))
        if r[0]=="num":
            num=valor_numerico(resp)
            tol = 0.6 if ("aproximad" in resp.lower() or it["datos"].get("pregunta")=="prediccion") else 0.02
            if num is None or abs(num-r[1])>tol:
                fallos.append((it["clave"],"respuesta no coincide con los datos",resp,r[1]))
        elif r[0]=="cat":
            if r[1].lower() not in resp.lower() and resp.lower() not in r[1].lower():
                fallos.append((it["clave"],"categoría incorrecta",resp,r[1]))
        elif r[0]=="par":
            if r[1].lower() not in resp.lower() or r[2].lower() not in resp.lower():
                fallos.append((it["clave"],"par de categorías incorrecto",resp,(r[1],r[2])))
        elif r[0]=="par_num":
            nums=[valor_numerico(resp)]+[float(x) for x in __import__("re").findall(r"\d+", resp)]
            if not (r[1] in nums and r[2] in nums):
                fallos.append((it["clave"],"extremos del 50 % incorrectos",resp,(r[1],r[2])))
        elif r[0]=="tend":
            creciente = any(w in resp.lower() for w in ("aumenta","mayor","creciente","sube"))
            if creciente != r[1]:
                fallos.append((it["clave"],"tendencia mal descrita",resp,r[1]))
        elif r[0]=="?":
            fallos.append((it["clave"],"pregunta sin verificador",resp,""))
        # opciones: texto, distintas, sin tuplas
        vals=list(it["opciones"].values())
        if any(not isinstance(v,str) for v in vals):
            fallos.append((it["clave"],"opción no textual",vals,""))
        if len(set(vals))!=4:
            fallos.append((it["clave"],"opciones repetidas",vals,""))
        # coherencia contexto ↔ variable
        var=it["datos"].get("variable","").lower().replace("número de ","")
        palabras=[w.rstrip("s") for w in var.replace("("," ").replace(")"," ").split() if len(w)>4]
        ctx_txt=it["contexto"].lower()
        if palabras and not any(w in ctx_txt for w in palabras):
            fallos.append((it["clave"],"contexto no menciona la variable",var,it["contexto"][:60]))
    return fallos

def rotar(items):
    letras=["A","B","C","D"]
    for i,it in enumerate(items):
        vals=list(it["opciones"].values()); correcta=it["respuesta_correcta"]
        erroneas=[(v,it["distractores"].get(k,"")) for k,v in it["opciones"].items() if v!=correcta]
        p=i%4; nuevas={letras[p]:correcta}; nuevos={}
        for letra,(val,txt) in zip([l for l in letras if l!=letras[p]], erroneas):
            nuevas[letra]=val
            if txt: nuevos[letra]=txt
        it["opciones"]=nuevas; it["clave_resp"]=letras[p]; it["distractores"]=nuevos

rotar(ITEMS)
fallos=auditar(ITEMS)
print("ítems:", len(ITEMS), "| por grado:", dict(sorted(cont.items())))
print("auditoría:", "sin hallazgos" if not fallos else "%d hallazgos"%len(fallos))
for f in fallos[:20]: print("   ", f)
ruta="/media/iovalenciat/Datos5/01-Apps/App Prueba Saber/herramientas/geogebra/items-estadistica.json"
json.dump(ITEMS, open(ruta,"w",encoding="utf-8"), ensure_ascii=False, indent=1)
print("escrito:", ruta, os.path.getsize(ruta), "bytes")
