#!/usr/bin/env python3
"""publicar-banco.py — publica el banco de preguntas en Supabase.

Sube datos/banco.json a la tabla `banco_publicado` (una sola fila, id=1). Es lo
que lee la app del estudiante al abrir: si la versión publicada es más nueva que
la que tiene el teléfono, la descarga y la guarda; si no hay internet, sigue con
la copia local. Así se corrigen o agregan preguntas sin publicar otra versión.

Uso:
    export SUPABASE_URL="https://xxxx.supabase.co"
    export SUPABASE_KEY="<service_role, o publishable con permiso de escritura>"
    python3 publicar-banco.py ["App Prueba Saber/datos/banco.json"]

Antes hay que aplicar supabase/migracion-banco-publico.sql en el editor SQL.
"""
import json
import os
import sys
import urllib.request
import urllib.error
from datetime import datetime, timezone

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
POR_DEFECTO = os.path.join(RAIZ, "App Prueba Saber", "datos", "banco.json")


def cargar(ruta):
    with open(ruta, encoding="utf-8") as f:
        banco = json.load(f)
    situaciones = banco.get("situaciones") or []
    preguntas = sum(len(s.get("preguntas") or []) for s in situaciones)
    return banco, situaciones, preguntas


def publicar(url, clave, banco, situaciones, preguntas):
    cuerpo = {
        "id": 1,
        "version": int(banco.get("version") or 0) or 1,
        "actualizado": datetime.now(timezone.utc).isoformat(),
        "situaciones_total": len(situaciones),
        "preguntas_total": preguntas,
        "banco": banco,
    }
    datos = json.dumps(cuerpo).encode("utf-8")
    destino = url.rstrip("/") + "/rest/v1/banco_publicado?on_conflict=id"
    req = urllib.request.Request(destino, data=datos, method="POST", headers={
        "apikey": clave,
        "Authorization": "Bearer " + clave,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=representation",
    })
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.status, r.read().decode("utf-8")[:300]


def main():
    ruta = sys.argv[1] if len(sys.argv) > 1 else POR_DEFECTO
    url = os.environ.get("SUPABASE_URL", "").strip()
    clave = os.environ.get("SUPABASE_KEY", "").strip()
    if not url or not clave:
        print("Falta SUPABASE_URL o SUPABASE_KEY en el entorno.", file=sys.stderr)
        return 2
    banco, situaciones, preguntas = cargar(ruta)
    print("Banco: %d situaciones, %d preguntas, versión %s"
          % (len(situaciones), preguntas, banco.get("version")))
    estado, respuesta = publicar(url, clave, banco, situaciones, preguntas)
    print("Subido a Supabase: HTTP %s" % estado)
    print(respuesta)
    return 0 if estado in (200, 201) else 1


if __name__ == "__main__":
    sys.exit(main())
