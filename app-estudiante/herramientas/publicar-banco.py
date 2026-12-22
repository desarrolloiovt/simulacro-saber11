#!/usr/bin/env python3
"""publicar-banco.py — publica el banco de preguntas en Supabase.

Sube datos/banco.json a la tabla `banco_publicado` (una sola fila, id=1). Es lo
que lee la app del estudiante al abrir: si la versión publicada es más nueva que
la que tiene el teléfono, la descarga y la guarda; si no hay internet, sigue con
la copia local. Así se corrigen o agregan preguntas sin publicar otra versión.

Cada publicación sube la versión del banco en 1, para que los teléfonos que ya
tienen la copia anterior la descarguen. `version` en el JSON es lo que compara
la app.

Uso:
    export SUPABASE_URL="https://xxxx.supabase.co"
    export SUPABASE_KEY="sb_publishable_..."        # clave pública del proyecto
    export SUPABASE_EMAIL="docente@ejemplo.com"     # cuenta docente con permiso
    export SUPABASE_PASSWORD="..."
    # o bien:  export SUPABASE_TOKEN="<access_token o service_role>"
    python3 publicar-banco.py ["App Prueba Saber/datos/banco.json"]

Antes hay que aplicar `App Prueba Saber/supabase/migracion-banco-publico.sql`.
"""
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
POR_DEFECTO = os.path.join(RAIZ, "App Prueba Saber", "datos", "banco.json")


def llamar(url, ruta, clave, cuerpo=None, metodo="GET", token=None, extra=None, timeout=120):
    cabeceras = {"apikey": clave, "Content-Type": "application/json",
                 "Authorization": "Bearer " + (token or clave)}
    if extra:
        cabeceras.update(extra)
    datos = json.dumps(cuerpo).encode("utf-8") if cuerpo is not None else None
    req = urllib.request.Request(url.rstrip("/") + ruta, data=datos, method=metodo, headers=cabeceras)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8")[:400]


def obtener_token(url, clave):
    token = os.environ.get("SUPABASE_TOKEN", "").strip()
    if token:
        return token
    correo = os.environ.get("SUPABASE_EMAIL", "").strip()
    clave_docente = os.environ.get("SUPABASE_PASSWORD", "").strip()
    if not correo or not clave_docente:
        return None
    estado, cuerpo = llamar(url, "/auth/v1/token?grant_type=password", clave,
                            {"email": correo, "password": clave_docente}, "POST")
    if estado != 200:
        raise SystemExit("No se pudo iniciar sesión (%s): %s" % (estado, cuerpo))
    return json.loads(cuerpo)["access_token"]


def main():
    ruta = sys.argv[1] if len(sys.argv) > 1 else POR_DEFECTO
    url = os.environ.get("SUPABASE_URL", "").strip()
    clave = os.environ.get("SUPABASE_KEY", "").strip()
    if not url or not clave:
        print("Falta SUPABASE_URL o SUPABASE_KEY en el entorno.", file=sys.stderr)
        return 2

    with open(ruta, encoding="utf-8") as f:
        banco = json.load(f)
    situaciones = banco.get("situaciones") or []
    preguntas = sum(len(s.get("preguntas") or []) for s in situaciones)

    if "--sin-version" not in sys.argv:
        banco["version"] = int(banco.get("version") or 1) + 1
    banco["actualizado"] = datetime.now(timezone.utc).isoformat()

    token = obtener_token(url, clave)
    if not token:
        print("Sin credenciales de escritura: define SUPABASE_TOKEN o "
              "SUPABASE_EMAIL + SUPABASE_PASSWORD.", file=sys.stderr)
        return 2

    cuerpo = {"id": 1, "version": banco["version"], "actualizado": banco["actualizado"],
              "situaciones_total": len(situaciones), "preguntas_total": preguntas,
              "banco": banco}
    estado, respuesta = llamar(url, "/rest/v1/banco_publicado?on_conflict=id", clave, cuerpo,
                               "POST", token, {"Prefer": "resolution=merge-duplicates,return=minimal"})
    if estado not in (200, 201, 204):
        print("Error al publicar (%s): %s" % (estado, respuesta), file=sys.stderr)
        return 1

    estado, fila = llamar(url, "/rest/v1/banco_publicado?id=eq.1&select=version,situaciones_total,preguntas_total", clave)
    print("Publicado. Banco versión %s · %d situaciones · %d preguntas"
          % (banco["version"], len(situaciones), preguntas))
    print("Lo que ve la app:", fila[:200])
    return 0


if __name__ == "__main__":
    sys.exit(main())
