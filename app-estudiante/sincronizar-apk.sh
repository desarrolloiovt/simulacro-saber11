#!/usr/bin/env bash
# Copia la app web al proyecto Flutter para empaquetarla en el APK.
# La publicidad de AdSense queda fuera del APK a propósito: las políticas de
# Google no permiten anuncios en vistas que no son navegador.
set -euo pipefail
ORIGEN="$(cd "$(dirname "$0")" && pwd)/web"
DESTINO="$(cd "$(dirname "$0")" && pwd)/../saber11_simulacro/assets/web"
rsync -a --delete --exclude firebase.json --exclude contenido --exclude robots.txt --exclude sitemap.xml "$ORIGEN/" "$DESTINO/"
# fuera el cargador de AdSense y la config de anuncios del paquete
python3 - "$DESTINO" <<'PY'
import re, sys, pathlib
d = pathlib.Path(sys.argv[1])
for f in ["index.html", "privacidad.html", "terminos.html"]:
    p = d / f
    if not p.exists(): continue
    t = p.read_text(encoding="utf-8")
    t = re.sub(r'<script async src="https://pagead2\.googlesyndication\.com/[^"]*"[^>]*></script>\s*', '', t)
    p.write_text(t, encoding="utf-8")
p = d / "config-anuncios.js"
if p.exists():
    t = p.read_text(encoding="utf-8")
    t = re.sub(r'habilitado:\s*true', 'habilitado: false', t)
    p.write_text(t, encoding="utf-8")
print("APK: publicidad desactivada y sin cargador de AdSense")
PY
