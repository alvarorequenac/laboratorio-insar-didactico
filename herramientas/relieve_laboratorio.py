# -*- coding: utf-8 -*-
"""
relieve_laboratorio.py  -  Relieve REAL y mascara de agua para un ejemplo
"real simplificado" del LABORATORIO (Laguna del Maule, Calbuco, etc.).

Sin este archivo, el laboratorio usa un relieve inventado. Con el, la vista 3D
"Topografia" muestra el volcan, los lagos y los valles reales, y los lagos y el
mar quedan sin datos InSAR (gris), igual que en un interferograma de verdad.

Uso (desde la carpeta InSAR):

    pip install numpy pillow
    python herramientas/relieve_laboratorio.py --id calbuco --centro -41.33 -72.61 --km 50

(--x0 km desplaza la ventana al este, igual que x0Km en js/app.js). Escribe
    datos-reales/imagenes/laboratorio/<id>.dem.js

Fuentes:
  - Elevacion: "Terrain Tiles" de AWS Open Data (formato terrarium; compilan
    SRTM, GMTED, ETOPO1 y otros). https://registry.opendata.aws/terrain-tiles/
  - Agua: zonas planas del relieve que en la imagen Sentinel-2 cloudless
    (EOX) se ven oscuras, mas todo lo que esta a 0 m o menos (mar).
"""
import argparse, base64, io, math, os, sys, urllib.request

try:
    import numpy as np
    from PIL import Image
except ImportError:
    sys.exit("Falta instalar: pip install numpy pillow")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import imagen_satelital as sat  # reutiliza la descarga de Sentinel-2 cloudless

URL_DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"


def tesela_dem(z, x, y, cache):
    ruta = os.path.join(cache, "dem_%d_%d_%d.png" % (z, x, y))
    if os.path.exists(ruta):
        data = open(ruta, "rb").read()
    else:
        req = urllib.request.Request(URL_DEM.format(z=z, x=x, y=y), headers={"User-Agent": "InSAR-educativo/1.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        open(ruta, "wb").write(data)
    a = np.asarray(Image.open(io.BytesIO(data)).convert("RGB")).astype(np.float64)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def muestrear_dem(LAT, LON, z, cache):
    X, Y = sat.merc(LAT, LON, z)
    tx0, tx1 = int(X.min() // 256), int(X.max() // 256)
    ty0, ty1 = int(Y.min() // 256), int(Y.max() // 256)
    big = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            big[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = tesela_dem(z, tx, ty, cache)
    x = X - tx0 * 256 - 0.5; y = Y - ty0 * 256 - 0.5
    x0 = np.clip(np.floor(x).astype(int), 0, big.shape[1] - 2); y0 = np.clip(np.floor(y).astype(int), 0, big.shape[0] - 2)
    fx = np.clip(x - x0, 0, 1); fy = np.clip(y - y0, 0, 1)
    return (big[y0, x0] * (1 - fx) * (1 - fy) + big[y0, x0 + 1] * fx * (1 - fy) +
            big[y0 + 1, x0] * (1 - fx) * fy + big[y0 + 1, x0 + 1] * fx * fy)


def rango_local(a, r):
    """max - min en una ventana de (2r+1)^2 (para detectar superficies planas)."""
    p = np.pad(a, r, mode="edge")
    mx = np.full(a.shape, -1e9); mn = np.full(a.shape, 1e9)
    for dj in range(2 * r + 1):
        for di in range(2 * r + 1):
            s = p[dj:dj + a.shape[0], di:di + a.shape[1]]
            mx = np.maximum(mx, s); mn = np.minimum(mn, s)
    return mx - mn


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--id", required=True)
    ap.add_argument("--centro", nargs=2, type=float, required=True, metavar=("LAT", "LON"))
    ap.add_argument("--km", type=float, required=True, help="lado del cuadrado (extentKm)")
    ap.add_argument("--x0", type=float, default=0.0, help="desplazamiento al este (x0Km)")
    ap.add_argument("--n", type=int, default=256, help="puntos por lado (por defecto 256)")
    ap.add_argument("--cache", default="descargas_relieve")
    ap.add_argument("--salida", default=os.path.join("datos-reales", "imagenes", "laboratorio"))
    ap.add_argument("--sin-agua", action="store_true", help="no marcar lagos (solo el mar, a 0 m o menos)")
    a = ap.parse_args()
    os.makedirs(a.cache, exist_ok=True); os.makedirs(a.salida, exist_ok=True)

    lat0, lon0 = a.centro; n = a.n
    ky, kx = 111.32, 111.32 * math.cos(math.radians(lat0))
    # misma grilla que buildBase() en js/app.js: fila 0 = norte, columna 0 = oeste, bordes incluidos
    xs = a.x0 - a.km / 2 + np.arange(n) / (n - 1) * a.km
    ys = a.km / 2 - np.arange(n) / (n - 1) * a.km
    XK, YK = np.meshgrid(xs, ys)
    LAT = lat0 + YK / ky; LON = lon0 + XK / kx

    # zoom con pixel ~ un tercio de la celda (para medir bien lo plano)
    celda = a.km * 1000 / (n - 1)
    z = 4
    while z < 13 and 40075016 * math.cos(math.radians(lat0)) / (256 * 2 ** z) > celda / 3:
        z += 1
    print("Relieve: zoom %d" % z)
    alt = muestrear_dem(LAT, LON, z, a.cache)

    mar = alt <= 0.5
    agua = mar.copy()
    if not a.sin_agua:
        # imagen Sentinel-2 en la misma grilla
        rec = {"w": n, "h": n, "dlat": a.km / ky / n, "dlon": a.km / kx / n,
               "norte": lat0 + a.km / 2 / ky, "oeste": lon0 + (a.x0 - a.km / 2) / kx}
        img = np.asarray(sat.mosaico(rec, n, "2024", a.cache)).astype(np.float32)
        r, g, b = img[..., 0], img[..., 1], img[..., 2]
        oscuro = (r + g + b) / 3 < 70
        azulado = (b >= g - 3) & (b >= r - 10)   # el bosque oscuro es verde (g > b); el agua no
        plano = rango_local(alt, 1) < 80.0         # descarta sombras en laderas muy empinadas
        lago = oscuro & azulado & plano
        # quita manchas sueltas (sombras): exige vecinos que tambien sean lago
        p = np.pad(lago, 2).astype(int)
        vec = sum(p[dj:dj + n, di:di + n] for dj in range(5) for di in range(5))
        lago = lago & (vec >= 14)
        agua |= lago
        # dentro de un lago el relieve es la superficie del agua: se aplana
        print("Agua: %.1f %% de la ventana (mar %.1f %%)" % (100 * agua.mean(), 100 * mar.mean()))
    alt = np.where(mar, 0, alt)

    ai = np.round(np.clip(alt, -32000, 32000)).astype("<i2")
    ag = np.packbits(agua.astype(np.uint8).ravel())
    fuente = ("Relieve: Terrain Tiles (AWS Open Data; SRTM, GMTED y otros). "
              "Agua: relieve plano y oscuro en Sentinel-2 cloudless 2024 (EOX).")
    js = ("window.registrarRelieveLab && window.registrarRelieveLab(%r, {n: %d, km: %g, x0: %g, centro: [%g, %g], "
          "alt: '%s', agua: '%s', fuente: %r});\n") % (
        a.id, n, a.km, a.x0, lat0, lon0, base64.b64encode(ai.tobytes()).decode(), base64.b64encode(ag.tobytes()).decode(), fuente)
    ruta = os.path.join(a.salida, a.id + ".dem.js")
    open(ruta, "w", encoding="utf-8").write(js)
    print("Listo: %s (alturas %.0f a %.0f m, %d KB)" % (ruta, alt.min(), alt.max(), len(js) // 1024))
    np.save(os.path.join(a.cache, a.id + "_agua.npy"), agua)


if __name__ == "__main__":
    main()
