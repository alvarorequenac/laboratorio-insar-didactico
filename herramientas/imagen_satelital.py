#!/usr/bin/env python3
"""
imagen_satelital.py  -  Agrega una imagen satelital en COLOR REAL a un ejemplo
de la pestaña "Datos reales" (para comparar el interferograma con lo que se ve
en la realidad).

Uso (desde la carpeta InSAR, despues de crear datos-reales/interferogramas/<id>.js):

    pip install numpy pillow
    python herramientas/imagen_satelital.py --id maule2024

Lee el recuadro (latitud/longitud) de datos-reales/interferogramas/<id>.js, descarga el mosaico
"Sentinel-2 cloudless" de EOX (sin nubes, un año) para esa zona, lo ajusta a la
misma grilla del interferograma y escribe
    datos-reales/imagenes/<id>.sat.js
La pestaña lo carga sola: aparecen la vista "Imagen satelital (color real)",
el control "Mezclar con satelite" y el panel "Como se ve en la realidad".

Licencia de la imagen: Sentinel-2 cloudless - https://s2maps.eu, EOX IT Services
GmbH (contiene datos Copernicus Sentinel modificados). CC BY-NC-SA 4.0: uso
educativo sin fines de lucro, citando la fuente (la pestaña la muestra sola).

Para el LABORATORIO (ejemplos "real simplificado"), da el centro y el tamaño:
    python herramientas/imagen_satelital.py --lab --id laguna_maule --centro -36.08 -70.53 --km 50
(--x0 km desplaza la ventana al este, igual que x0Km en app.js). Escribe
datos-reales/imagenes/laboratorio/<id>.sat.js y aparece en el panel
"Cómo se ve en la realidad" del laboratorio.

Para usar otra imagen (por ejemplo una captura de Google Earth o de Copernicus
Browser con exactamente el mismo recuadro): --archivo mi_imagen.jpg
"""
import argparse, base64, io, json, math, os, re, sys, urllib.request

import numpy as np
from PIL import Image

URL = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-{anio}_3857/default/g/{z}/{y}/{x}.jpg"


def leer_recuadro(ruta):
    txt = open(ruta, encoding="utf-8").read(4000)
    def num(k):
        m = re.search(r'"%s"\s*:\s*(-?[0-9.eE+-]+)' % k, txt)
        if not m:
            sys.exit("No encontre '%s' en %s" % (k, ruta))
        return float(m.group(1))
    return {k: num(k) for k in ("w", "h", "norte", "oeste", "dlat", "dlon")}


def merc(lat, lon, z):
    n = 256 * 2 ** z
    x = (lon + 180.0) / 360.0 * n
    s = np.sin(np.radians(lat))
    y = (0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return x, y


def descargar(url, cache):
    if os.path.exists(cache):
        return Image.open(cache).convert("RGB")
    req = urllib.request.Request(url, headers={"User-Agent": "InSAR-educativo/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    open(cache, "wb").write(data)
    return Image.open(io.BytesIO(data)).convert("RGB")


def mosaico(rec, ancho, anio, carpeta):
    W, H = ancho, int(round(ancho * rec["h"] / rec["w"]))
    deg_px = rec["w"] * rec["dlon"] / W
    z = 1
    while 360.0 / (256 * 2 ** z) > deg_px and z < 14:
        z += 1
    # coordenadas de cada pixel de salida en la grilla del interferograma
    lon = rec["oeste"] + (np.arange(W) + 0.5) * rec["w"] * rec["dlon"] / W
    lat = rec["norte"] - (np.arange(H) + 0.5) * rec["h"] * rec["dlat"] / H
    LON, LAT = np.meshgrid(lon, lat)
    X, Y = merc(LAT, LON, z)
    tx0, tx1 = int(X.min() // 256), int(X.max() // 256)
    ty0, ty1 = int(Y.min() // 256), int(Y.max() // 256)
    n = (tx1 - tx0 + 1) * (ty1 - ty0 + 1)
    print("zoom %d, %d teselas" % (z, n))
    big = Image.new("RGB", ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
    os.makedirs(carpeta, exist_ok=True)
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            t = descargar(URL.format(anio=anio, z=z, x=tx, y=ty), os.path.join(carpeta, "s2_%s_%d_%d_%d.jpg" % (anio, z, tx, ty)))
            big.paste(t, ((tx - tx0) * 256, (ty - ty0) * 256))
    A = np.asarray(big).astype(np.float32)
    x = X - tx0 * 256 - 0.5
    y = Y - ty0 * 256 - 0.5
    x0 = np.clip(np.floor(x).astype(int), 0, A.shape[1] - 2)
    y0 = np.clip(np.floor(y).astype(int), 0, A.shape[0] - 2)
    fx = np.clip(x - x0, 0, 1)[..., None]
    fy = np.clip(y - y0, 0, 1)[..., None]
    out = (A[y0, x0] * (1 - fx) * (1 - fy) + A[y0, x0 + 1] * fx * (1 - fy) +
           A[y0 + 1, x0] * (1 - fx) * fy + A[y0 + 1, x0 + 1] * fx * fy)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--id", required=True, help="id del ejemplo (datos-reales/interferogramas/<id>.js debe existir)")
    ap.add_argument("--anio", default="2024", help="año del mosaico Sentinel-2 cloudless (2018 a 2024)")
    ap.add_argument("--ancho", type=int, default=900, help="ancho de la imagen en pixeles")
    ap.add_argument("--carpeta-datos", default=os.path.join("datos-reales", "interferogramas"))
    ap.add_argument("--salida", default=os.path.join("datos-reales", "imagenes"))
    ap.add_argument("--cache", default="descargas_sentinel2")
    ap.add_argument("--archivo", help="usar esta imagen (jpg/png) en vez de descargar; debe cubrir el mismo recuadro")
    ap.add_argument("--credito", help="texto de la fuente si usas --archivo")
    ap.add_argument("--lab", action="store_true", help="imagen para un ejemplo del laboratorio (usa --centro y --km)")
    ap.add_argument("--centro", nargs=2, type=float, metavar=("LAT", "LON"), help="centro (origen x=0, y=0 del ejemplo)")
    ap.add_argument("--km", type=float, help="lado del cuadrado en km (extentKm del ejemplo)")
    ap.add_argument("--x0", type=float, default=0.0, help="desplazamiento de la ventana hacia el este, km (x0Km)")
    a = ap.parse_args()

    if a.centro:
        if not a.km:
            sys.exit("Con --centro hay que dar --km")
        lat, lon = a.centro; n = 1000
        ky, kx = 111.32, 111.32 * math.cos(math.radians(lat))
        rec = {"w": n, "h": n, "dlat": a.km / ky / n, "dlon": a.km / kx / n,
               "norte": lat + a.km / 2 / ky, "oeste": lon + (a.x0 - a.km / 2) / kx}
        if a.lab and a.salida == os.path.join("datos-reales", "imagenes"):
            a.salida = os.path.join("datos-reales", "imagenes", "laboratorio")
    else:
        rec = leer_recuadro(os.path.join(a.carpeta_datos, a.id + ".js"))
    if a.archivo:
        img = Image.open(a.archivo).convert("RGB")
        img = img.resize((a.ancho, int(round(a.ancho * rec["h"] / rec["w"]))), Image.LANCZOS)
        credito = a.credito or "Imagen: " + os.path.basename(a.archivo)
    else:
        img = mosaico(rec, a.ancho, a.anio, a.cache)
        credito = ("Sentinel-2 cloudless %s, https://s2maps.eu, EOX IT Services GmbH "
                   "(contiene datos Copernicus Sentinel modificados). CC BY-NC-SA 4.0." % a.anio)
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=82, optimize=True)
    url = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
    os.makedirs(a.salida, exist_ok=True)
    sal = os.path.join(a.salida, a.id + ".sat.js")
    with open(sal, "w", encoding="utf-8") as f:
        f.write("/* Imagen en color real para '%s' (generado por herramientas/imagen_satelital.py) */\n" % a.id)
        f.write("%s(%s, %s);\n" % ("registrarImagenLab" if a.lab else "registrarImagenReal", json.dumps(a.id), json.dumps({"credito": credito, "anio": a.anio, "src": url}, ensure_ascii=False)))
    print("Listo: %s (%dx%d px, %d KB)" % (sal, img.width, img.height, os.path.getsize(sal) // 1024))


if __name__ == "__main__":
    main()
