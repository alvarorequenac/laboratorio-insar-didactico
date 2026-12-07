# -*- coding: utf-8 -*-
"""
preparar_licsar.py  -  Convierte un interferograma real de LiCSAR (COMET) en un
archivo .js que la pestaña "Datos reales" del Laboratorio InSAR puede abrir con
doble clic (sin servidor).

Uso (desde la carpeta InSAR):

    pip install numpy tifffile
    python herramientas/preparar_licsar.py --id maule2025 \
        --frame 083D_12636_131313 --par 20240304_20250311 \
        --lat -36.35 -35.75 --lon -70.85 -70.15 \
        --titulo "Laguna del Maule: alzamiento 2024-2025"

Esto descarga (o lee de --carpeta si ya los tienes) los archivos
  <par>.geo.unw.tif   fase desenvuelta (rad)
  <par>.geo.cc.tif    coherencia
  <frame>.geo.hgt.tif DEM (m)          [opcional, --sin-dem para omitir]
  metadata.txt        rumbo (heading) e incidencia media
recorta la zona pedida, la reduce a ~--max-px pixeles de ancho y escribe
  datos-reales/interferogramas/<id>.js
Despues agrega una entrada en datos-reales/catalogo.js (el script imprime una
plantilla lista para copiar).

Opcional: --frame2/--par2 con un par de la otra orbita (ascendente si el
primero es descendente, o al reves) para separar el movimiento VERTICAL y
ESTE-OESTE (descomposicion 2D; se desprecia el norte, al que InSAR casi no
es sensible). --ref lat lon fija el punto de referencia (cero) comun.
--auto recorta los bordes sin datos.

Donde buscar frames y pares: https://comet.nerc.ac.uk/comet-lics-portal/
(o la lista de sismos: https://comet.nerc.ac.uk/earthquakes/).
"""
import argparse, base64, json, os, sys, urllib.request

try:
    import numpy as np
    import tifffile
except ImportError:
    sys.exit("Falta instalar: pip install numpy tifffile")

BASES = [
    "https://gws-access.jasmin.ac.uk/public/nceo_geohazards/LiCSAR_products.public",
    "https://gws-access.jasmin.ac.uk/public/nceo_geohazards/LiCSAR_products",
    "https://dap.ceda.ac.uk/neodc/comet/data/licsar_products",
]
LAMBDA_S1 = 0.055465763  # m, Sentinel-1 banda C


def bajar(rel, destino):
    if os.path.exists(destino):
        return destino
    for b in BASES:
        # el archivo CEDA (pares antiguos) no usa la carpeta "interferograms/"
        r = rel
        if "ceda" in b:   # CEDA: pista con 2 dígitos ("03") y sin la carpeta "interferograms/"
            pista, resto = r.split("/", 1)
            r = pista.zfill(2) + "/" + resto.replace("/interferograms/", "/")
        url = b + "/" + r
        try:
            print("descargando", url)
            urllib.request.urlretrieve(url, destino)
            return destino
        except Exception as e:
            print("  no disponible:", e)
    return None


def leer_tif(ruta):
    t = tifffile.TiffFile(ruta)
    p = t.pages[0]
    a = p.asarray().astype("f4")
    tp = p.tags["ModelTiepointTag"].value
    ps = p.tags["ModelPixelScaleTag"].value
    return a, tp[3], tp[4], ps[0], ps[1]


def recortar(a, lon0, lat0, dlon, dlat, lat, lon):
    r0 = max(0, int(round((lat0 - lat[1]) / dlat)))
    r1 = min(a.shape[0], int(round((lat0 - lat[0]) / dlat)))
    c0 = max(0, int(round((lon[0] - lon0) / dlon)))
    c1 = min(a.shape[1], int(round((lon[1] - lon0) / dlon)))
    return a[r0:r1, c0:c1], lat0 - r0 * dlat, lon0 + c0 * dlon


def reducir(a, f):
    if f <= 1:
        return a
    h, w = a.shape[0] // f * f, a.shape[1] // f * f
    b = a[:h, :w].reshape(h // f, f, w // f, f)
    with np.errstate(all="ignore"):
        return np.nanmean(np.nanmean(b, axis=3), axis=1)


def b64(arr):
    return base64.b64encode(np.ascontiguousarray(arr).tobytes()).decode("ascii")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--id", required=True, help="nombre corto sin espacios, p.ej. maule2025")
    ap.add_argument("--frame", required=True, help="p.ej. 083D_12636_131313")
    ap.add_argument("--par", required=True, help="fechas AAAAMMDD_AAAAMMDD")
    ap.add_argument("--lat", type=float, nargs=2, required=True, metavar=("SUR", "NORTE"))
    ap.add_argument("--lon", type=float, nargs=2, required=True, metavar=("OESTE", "ESTE"))
    ap.add_argument("--titulo", default=None)
    ap.add_argument("--max-px", type=int, default=520, help="ancho maximo en pixeles (por defecto 520)")
    ap.add_argument("--carpeta", default="descargas_licsar", help="donde guardar los .tif descargados")
    ap.add_argument("--salida", default=os.path.join("datos-reales", "interferogramas"))
    ap.add_argument("--sin-dem", action="store_true")
    ap.add_argument("--frame2", default=None, help="frame de la otra orbita (para vertical + este)")
    ap.add_argument("--par2", default=None)
    ap.add_argument("--ref", type=float, nargs=2, default=None, metavar=("LAT", "LON"), help="punto de referencia (cero)")
    ap.add_argument("--auto", action="store_true", help="recortar bordes sin datos")
    a = ap.parse_args()

    os.makedirs(a.carpeta, exist_ok=True)
    os.makedirs(a.salida, exist_ok=True)
    track = str(int(a.frame[:3]))
    ifg = f"{track}/{a.frame}/interferograms/{a.par}/{a.par}"
    meta = f"{track}/{a.frame}/metadata/"
    f_unw = bajar(ifg + ".geo.unw.tif", os.path.join(a.carpeta, f"{a.frame}_{a.par}.unw.tif"))
    if not f_unw:
        sys.exit("No se pudo obtener el .unw.tif (puede estar archivado: prueba otro par mas reciente)")
    f_cc = bajar(ifg + ".geo.cc.tif", os.path.join(a.carpeta, f"{a.frame}_{a.par}.cc.tif"))
    f_hgt = None if a.sin_dem else bajar(meta + a.frame + ".geo.hgt.tif", os.path.join(a.carpeta, f"{a.frame}.hgt.tif"))
    f_md = bajar(meta + "metadata.txt", os.path.join(a.carpeta, f"{a.frame}_metadata.txt"))

    md = {}
    if f_md:
        for l in open(f_md, encoding="utf-8", errors="ignore"):
            if "=" in l:
                k, v = l.strip().split("=", 1)
                md[k] = v
    heading = float(md.get("heading", -168 if "D" in a.frame[3] else -12))
    inc = float(md.get("avg_incidence_angle", 39))

    unw, lon0, lat0, dlon, dlat = leer_tif(f_unw)
    unw[unw == 0] = np.nan
    u, n0, w0 = recortar(unw, lon0, lat0, dlon, dlat, a.lat, a.lon)
    f = max(1, int(np.ceil(u.shape[1] / a.max_px)))
    u = reducir(u, f)
    h, w = u.shape
    lats = n0 - (np.arange(h) + 0.5) * dlat * f
    lons = w0 + (np.arange(w) + 0.5) * dlon * f

    def remuestrear(x, lo, la, dlo, dla):
        ri = np.clip(((la - lats) / dla).astype(int), 0, x.shape[0] - 1)
        ci = np.clip(((lons - lo) / dlo).astype(int), 0, x.shape[1] - 1)
        return x[np.ix_(ri, ci)]

    def otro(ruta, nodata0=True):
        if not ruta:
            return None
        x, lo, la, dlo, dla = leer_tif(ruta)
        if nodata0:
            x[x == 0] = np.nan
        return remuestrear(x, lo, la, dlo, dla)

    cc = otro(f_cc)
    hgt = otro(f_hgt, nodata0=False)
    if cc is not None and np.nanmax(cc) > 1.5:  # coherencia LiCSAR viene 0-255
        cc = cc / 255.0

    def vector_los(frame, carpeta_meta):
        """Vector unitario suelo->satelite (E, N, U) por pixel, desde los .geo.E/N/U.tif de LiCSAR."""
        t = str(int(frame[:3]))
        comps = []
        for c in "ENU":
            r = bajar(f"{t}/{frame}/metadata/{frame}.geo.{c}.tif", os.path.join(a.carpeta, f"{frame}.{c}.tif"))
            if not r:
                return None
            comps.append(otro(r))
        return comps

    def referenciar(x):
        if a.ref:
            ri = int((n0 - a.ref[0]) / (dlat * f)); ci = int((a.ref[1] - w0) / (dlon * f))
            v = x[max(0, ri - 5):ri + 6, max(0, ci - 5):ci + 6]
            m = np.nanmedian(v)
            if np.isfinite(m):
                return x - m
        return x - np.nanmedian(x)

    u = referenciar(u)
    lv1 = vector_los(a.frame, a.carpeta)
    campos = {}            # campos extra en cm (descomposicion)
    huella = (cc > 0) if cc is not None else ~np.isnan(u)   # area cubierta por el frame
    extra = {}
    if a.frame2 and a.par2:
        t2 = str(int(a.frame2[:3]))
        f2 = bajar(f"{t2}/{a.frame2}/interferograms/{a.par2}/{a.par2}.geo.unw.tif",
                   os.path.join(a.carpeta, f"{a.frame2}_{a.par2}.unw.tif"))
        fcc2 = bajar(f"{t2}/{a.frame2}/interferograms/{a.par2}/{a.par2}.geo.cc.tif",
                     os.path.join(a.carpeta, f"{a.frame2}_{a.par2}.cc.tif"))
        md2 = {}
        r2 = bajar(f"{t2}/{a.frame2}/metadata/metadata.txt", os.path.join(a.carpeta, f"{a.frame2}_metadata.txt"))
        if r2:
            for l in open(r2, encoding="utf-8", errors="ignore"):
                if "=" in l:
                    k, v = l.strip().split("=", 1); md2[k] = v
        lv2 = vector_los(a.frame2, a.carpeta)
        if f2 and lv1 is not None and lv2 is not None:
            x, lo, la, dlo, dla = leer_tif(f2)
            x[x == 0] = np.nan
            x2, n2, w2 = recortar(x, lo, la, dlo, dla, (lats[-1] - dlat * f, lats[0] + dlat * f), (lons[0] - dlon * f, lons[-1] + dlon * f))
            ff = max(1, int(round(f * dlat / dla)))
            x2 = reducir(x2, ff)
            u2 = referenciar(remuestrear(x2, w2, n2, dlo * ff, dla * ff))
            los1 = -u * LAMBDA_S1 / (4 * np.pi) * 100   # cm, + hacia el satelite
            los2 = -u2 * LAMBDA_S1 / (4 * np.pi) * 100
            e1, _, up1 = lv1; e2, _, up2 = lv2
            det = e1 * up2 - e2 * up1
            campos["los2"] = los2
            campos["este"] = (los1 * up2 - los2 * up1) / det
            campos["vertical"] = (e1 * los2 - e2 * los1) / det
            if fcc2:
                c2 = otro(fcc2)
                huella &= (c2 > 0)
            extra = {"frame2": a.frame2, "par2": a.par2, "heading2": float(md2.get("heading", 0)),
                     "lv2": [round(float(np.nanmean(c)), 4) for c in lv2]}
            print("Descomposicion: vertical p99 = %.1f cm, este p1/p99 = %.1f / %.1f cm" % (
                np.nanpercentile(campos["vertical"], 99), np.nanpercentile(campos["este"], 1), np.nanpercentile(campos["este"], 99)))
        else:
            print("No se pudo hacer la descomposicion (faltan archivos de la segunda orbita)")

    # --auto: pelar bordes (fila o columna con mas huecos) hasta que todos los bordes esten cubiertos >= 97%
    r0, r1, c0, c1 = 0, h, 0, w
    if a.auto:
        while r1 - r0 > 20 and c1 - c0 > 20:
            bordes = {"n": huella[r0, c0:c1].mean(), "s": huella[r1 - 1, c0:c1].mean(),
                      "o": huella[r0:r1, c0].mean(), "e": huella[r0:r1, c1 - 1].mean()}
            k = min(bordes, key=bordes.get)
            if bordes[k] >= 0.97:
                break
            if k == "n": r0 += 1
            elif k == "s": r1 -= 1
            elif k == "o": c0 += 1
            else: c1 -= 1
    sl = (slice(r0, r1), slice(c0, c1))
    u = u[sl]; h, w = u.shape
    n0 -= r0 * dlat * f; w0 += c0 * dlon * f
    cc = cc[sl] if cc is not None else None
    hgt = hgt[sl] if hgt is not None else None
    campos = {k: v[sl] for k, v in campos.items()}

    m = np.isnan(u)
    sc = max(1e-3, float(np.nanmax(np.abs(u))) / 32000.0)
    ui = np.where(m, -32768, np.round(u / sc)).astype("<i2")
    out = {
        "id": a.id,
        "w": w, "h": h,
        "norte": n0, "oeste": w0, "dlat": dlat * f, "dlon": dlon * f,
        "heading": heading, "incidencia": inc, "lambda": LAMBDA_S1,
        "frame": a.frame, "par": a.par,
        "unw": {"escala": sc, "datos": b64(ui)},
    }
    out.update(extra)
    if lv1 is not None:
        out["lv"] = [round(float(np.nanmean(c[sl])), 4) for c in lv1]
        out["incidencia"] = round(float(np.degrees(np.arccos(out["lv"][2]))), 2)
    for k, v in campos.items():  # cm -> int16 en 0,1 mm
        out[k] = b64(np.where(np.isnan(v), -32768, np.clip(np.round(v * 100), -32000, 32000)).astype("<i2"))
    if cc is not None:
        out["cc"] = b64(np.where(np.isnan(cc), 0, np.clip(cc, 0, 1) * 255).astype("u1"))
    if hgt is not None:
        out["hgt"] = b64(np.nan_to_num(hgt).astype("<i2"))
    ruta = os.path.join(a.salida, a.id + ".js")
    with open(ruta, "w", encoding="utf-8") as fo:
        fo.write("/* Generado por herramientas/preparar_licsar.py a partir de LiCSAR (COMET, CC-BY 4.0) */\n")
        fo.write("registrarDatoReal(" + json.dumps(out) + ");\n")
    print(f"\nListo: {ruta}  ({w}x{h} px, {os.path.getsize(ruta)//1024} KB)")
    print("\nAgrega esto dentro de CATALOGO_REAL en datos-reales/catalogo.js:\n")
    print("  {")
    print(f"    id: '{a.id}',")
    print(f"    titulo: '{a.titulo or a.id}',")
    print(f"    lugar: '',")
    print(f"    tipo: 'volcan',            // volcan | sismo | subsidencia | ruido")
    print(f"    fechas: '{a.par[:4]}-{a.par[4:6]}-{a.par[6:8]} a {a.par[9:13]}-{a.par[13:15]}-{a.par[15:17]}',")
    print(f"    descripcion: '',")
    print(f"    preguntas: [],")
    print("  },")


if __name__ == "__main__":
    main()
