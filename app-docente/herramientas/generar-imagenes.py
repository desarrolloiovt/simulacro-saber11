#!/usr/bin/env python3
"""Genera una imagen ilustrativa por cada pregunta de una prueba del banco Saber 11.

Uso:
  python3 herramientas/generar-imagenes.py --prueba matematicas --limite 2
  python3 herramientas/generar-imagenes.py --ids sit-math-0001_p01,sit-math-0001_p02
  python3 herramientas/generar-imagenes.py --prueba matematicas --force

Escribe los PNG en imagenes/ y actualiza imagenes/manifiesto.json.
"""
import argparse, json, os, shutil, sys, time, urllib.error, urllib.request, uuid

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BANCO = os.path.join(BASE, "datos", "banco.json")
OVERRIDES = os.path.join(BASE, "herramientas", "prompts-imagenes.json")
SALIDA = os.path.join(BASE, "imagenes")
MANIFIESTO = os.path.join(SALIDA, "manifiesto.json")
COMFY_OUTPUT = os.environ.get(
    "COMFY_OUTPUT", "/media/iovalenciat/Datos5/03-IA/ComfyUI_Project/ComfyUI/output")
HOST = os.environ.get("COMFY_HOST", "http://127.0.0.1:8188")

MODELO = "sd_xl_turbo_1.0_fp16.safetensors"
VAE = "sdxl-vae-fp16-fix.safetensors"
ESTILO = ("flat vector textbook illustration, clean lines, soft warm palette, "
          "high quality, no text, no letters, no numbers, no labels")
NEGATIVO = ("text, letters, numbers, words, labels, watermark, signature, blurry, "
            "low quality, cluttered, deformed hands, extra limbs")

CATEGORIA = {
    "estadistica": "statistics and data interpretation",
    "geometria": "geometry and measurement",
    "algebra_calculo": "algebra and numerical reasoning",
    "aleatorio": "probability and random events",
    "variacional": "functions and variation",
    "numerico": "number sense and operations",
}
CONTEXTO = {
    "familiar_personal": "an everyday family scene in a Colombian home",
    "social": "a community scene in a Colombian town",
    "cientifico": "a science classroom scene",
    "laboral": "a small workshop or office scene",
    "escolar": "a school classroom scene",
}
RECURSO = {
    "tabla": "shown as a clean data table",
    "grafico": "shown as a simple bar chart",
    "figura": "shown as a geometric diagram",
    "figura_geometrica": "shown as a geometric diagram",
    "imagen": "with a colourful illustrative scene",
}


def clave_de(sit, pregunta, indice):
    pid = pregunta.get("id") or "p%02d" % (indice + 1)
    return "%s_%s" % (sit["id"], pid)


def prompt_automatico(sit, pregunta):
    partes = []
    cat = (pregunta.get("categoria") or "").strip()
    partes.append(CATEGORIA.get(cat, "mathematics"))
    ctx = CONTEXTO.get((sit.get("tipo_contexto") or "").strip())
    if ctx:
        partes.append(ctx)
    recurso = (sit.get("recurso") or {}).get("tipo") if isinstance(sit.get("recurso"), dict) else None
    if recurso and recurso in RECURSO:
        partes.append(RECURSO[recurso])
    partes.append(ESTILO)
    return ", ".join(partes)


def construir_workflow(prompt, negativo, ancho, alto, semilla):
    wf = {}
    def n(i, cls, inputs): wf[str(i)] = {"class_type": cls, "inputs": inputs}
    n(1, "CheckpointLoaderSimple", {"ckpt_name": MODELO})
    n(2, "CLIPTextEncode", {"text": prompt, "clip": ["1", 1]})
    n(3, "CLIPTextEncode", {"text": negativo, "clip": ["1", 1]})
    n(4, "EmptyLatentImage", {"width": ancho, "height": alto, "batch_size": 1})
    n(5, "KSampler", {"seed": semilla, "steps": 4, "cfg": 1.0, "sampler_name": "euler_ancestral",
                      "scheduler": "sgm_uniform", "denoise": 1.0, "model": ["1", 0],
                      "positive": ["2", 0], "negative": ["3", 0], "latent_image": ["4", 0]})
    n(6, "VAELoader", {"vae_name": VAE})
    n(7, "VAEDecode", {"samples": ["5", 0], "vae": ["6", 0]})
    n(8, "SaveImage", {"images": ["7", 0], "filename_prefix": "banco/tmp"})
    return wf


def generar(clave, prompt, negativo, ancho, alto, semilla, timeout):
    body = json.dumps({"prompt": construir_workflow(prompt, negativo, ancho, alto, semilla),
                       "client_id": str(uuid.uuid4())}).encode()
    req = urllib.request.Request(HOST + "/prompt", data=body, headers={"Content-Type": "application/json"})
    try:
        pid = json.load(urllib.request.urlopen(req, timeout=30))["prompt_id"]
    except urllib.error.HTTPError as e:
        raise RuntimeError("ComfyUI rechazo el workflow: " + e.read().decode()[:400])
    t0 = time.time()
    while time.time() - t0 < timeout:
        time.sleep(1.5)
        h = json.load(urllib.request.urlopen("%s/history/%s" % (HOST, pid), timeout=30))
        if pid in h:
            imgs = [i for nodo in h[pid].get("outputs", {}).values() for i in nodo.get("images", [])]
            if not imgs:
                raise RuntimeError("ComfyUI termino sin imagenes")
            origen = os.path.join(COMFY_OUTPUT, imgs[0].get("subfolder", ""), imgs[0]["filename"])
            destino = os.path.join(SALIDA, clave + ".png")
            shutil.move(origen, destino)
            return destino, round(time.time() - t0, 1)
    raise RuntimeError("timeout tras %ss (prompt_id %s)" % (timeout, pid))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--prueba", default="matematicas")
    p.add_argument("--limite", type=int, default=0, help="0 = todas")
    p.add_argument("--ids", default="", help="claves separadas por coma")
    p.add_argument("--ancho", type=int, default=1024)
    p.add_argument("--alto", type=int, default=768)
    p.add_argument("--force", action="store_true", help="regenera aunque el PNG exista")
    p.add_argument("--timeout", type=int, default=300)
    a = p.parse_args()

    os.makedirs(SALIDA, exist_ok=True)
    banco = json.load(open(BANCO, encoding="utf-8"))
    situaciones = banco["situaciones"] if isinstance(banco, dict) else banco
    overrides = {}
    if os.path.exists(OVERRIDES):
        overrides = json.load(open(OVERRIDES, encoding="utf-8"))
    filtro = [x.strip() for x in a.ids.split(",") if x.strip()]

    manifiesto = {}
    if os.path.exists(MANIFIESTO):
        manifiesto = json.load(open(MANIFIESTO, encoding="utf-8"))

    try:
        urllib.request.urlopen(HOST + "/system_stats", timeout=5)
    except Exception as e:
        sys.exit("ComfyUI no responde en %s: %s" % (HOST, e))

    hechas = 0
    for sit in situaciones:
        if sit.get("prueba") != a.prueba:
            continue
        for i, q in enumerate(sit.get("preguntas") or []):
            clave = clave_de(sit, q, i)
            if filtro and clave not in filtro:
                continue
            destino = os.path.join(SALIDA, clave + ".png")
            if os.path.exists(destino) and not a.force:
                print("ya existe %s (se omite)" % destino)
                continue
            prompt = overrides.get(clave) or prompt_automatico(sit, q)
            semilla = overrides.get("_semilla", 20260001) + hechas
            if os.path.exists(destino) and a.force:
                os.remove(destino)
            try:
                ruta, seg = generar(clave, prompt, NEGATIVO, a.ancho, a.alto, semilla, a.timeout)
            except Exception as e:
                print("ERROR %s: %s" % (clave, e))
                continue
            manifiesto[clave] = {
                "clave": clave, "situacion": sit.get("id"), "pregunta": q.get("id"),
                "titulo": sit.get("titulo"), "grado": sit.get("grado"),
                "categoria": q.get("categoria"), "archivo": ruta, "prompt": prompt,
                "semilla": semilla, "ancho": a.ancho, "alto": a.alto,
                "segundos": seg, "modelo": MODELO,
            }
            print("%s -> %s (%ss)" % (clave, ruta, seg))
            hechas += 1
            if a.limite and hechas >= a.limite:
                break
        if a.limite and hechas >= a.limite:
            break

    json.dump(manifiesto, open(MANIFIESTO, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("\nimagenes generadas: %d | manifiesto: %s" % (hechas, MANIFIESTO))


if __name__ == "__main__":
    main()
