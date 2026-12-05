#!/usr/bin/env python3
"""
foto_wikimedia.py  -  Busca fotos con licencia libre en Wikimedia Commons para
el panel "Como se ve en la realidad" de la pestaña "Datos reales".

Uso (desde la carpeta InSAR):

    python herramientas/foto_wikimedia.py "File:Laguna del Maule (34337827641).jpg" "File:Otra foto.jpg"

Imprime las lineas para pegar en el campo  fotos: [ ... ]  del ejemplo en
catalogo.js, con el autor y la licencia (obligatorio citarlos). Por defecto la
foto se muestra directo desde Wikimedia (necesita internet al abrir la app).
Con --descargar la guarda en datos-reales/fotos/ para usarla sin internet.
Revisa y corrige el texto de cada foto: el script usa la descripcion de Commons.

Tambien puedes poner en fotos: cualquier imagen propia, por ejemplo
    { src: 'datos-reales/fotos/mi_foto.jpg', texto: 'Terreno 2025', credito: 'Foto: curso' }
"""
import argparse, html, io, json, os, re, sys, time, urllib.parse, urllib.request

UA = {"User-Agent": "InSAR-educativo/1.0 (uso educativo, pocas consultas)"}


def limpio(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s or ""))).strip()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("titulos", nargs="+", help='nombres "File:..." de Wikimedia Commons')
    ap.add_argument("--ancho", type=int, default=960, help="ancho de la miniatura (960 o 1280 recomendados)")
    ap.add_argument("--descargar", action="store_true", help="guardar la foto en --salida (uso sin internet)")
    ap.add_argument("--salida", default=os.path.join("datos-reales", "fotos"))
    a = ap.parse_args()
    titulos = [t if t.startswith("File:") else "File:" + t for t in a.titulos]
    q = urllib.parse.urlencode(dict(action="query", titles="|".join(titulos), prop="imageinfo",
                                    iiprop="url|extmetadata", iiurlwidth=a.ancho, format="json"))
    d = json.load(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + q, headers=UA), timeout=60))
    for p in d["query"]["pages"].values():
        if "imageinfo" not in p:
            print("No encontrado:", p.get("title"), file=sys.stderr); continue
        ii = p["imageinfo"][0]; m = ii.get("extmetadata", {})
        src = (ii.get("thumburl") or ii["url"]).split("?")[0].replace("//thumb.wikimedia.org/", "//upload.wikimedia.org/")
        if a.descargar:
            os.makedirs(a.salida, exist_ok=True)
            base = os.path.splitext(re.sub(r"[^A-Za-z0-9._-]+", "_", p["title"][5:]))[0][:60] + ".jpg"
            ruta = os.path.join(a.salida, base)
            if not os.path.exists(ruta):
                data = urllib.request.urlopen(urllib.request.Request(src, headers=UA), timeout=120).read()
                open(ruta, "wb").write(data)
                time.sleep(1.5)
            src = ruta.replace(os.sep, "/")
        autor = limpio(m.get("Artist", {}).get("value")) or "autor desconocido"
        lic = limpio(m.get("LicenseShortName", {}).get("value")) or "ver Commons"
        desc = limpio(m.get("ImageDescription", {}).get("value"))[:160] or p["title"][5:]
        pagina = ii.get("descriptionshorturl") or ii.get("descriptionurl", "")
        print("      { src: %s, texto: %s, credito: %s, pagina: %s }," % (
            json.dumps(src, ensure_ascii=False), json.dumps(desc, ensure_ascii=False),
            json.dumps("%s, %s, vía Wikimedia Commons" % (autor, lic), ensure_ascii=False), json.dumps(pagina)))


if __name__ == "__main__":
    main()
