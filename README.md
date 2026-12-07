# Laboratorio InSar Didáctico

Aplicación web estática e interactiva para aprender los conceptos básicos de InSAR (Interferometric Synthetic Aperture Radar) con fines didácticos.

## Qué incluye

- **Navegación por pestañas**: Inicio, Ondas, Laboratorio 2D/3D, Línea de vista, Comparar, Datos reales, Crea tu ejemplo, Métodos y Glosario.
- **Definiciones a pedido**: glosario buscable (incluye preguntas como “qué es fase”) y tarjetas de conceptos.
- **Laboratorio de ondas**: explica cómo una onda de radar cambia de fase con el desplazamiento (Δφ ≈ 4π·Δd/λ).
- **Visualización 2D**: fase envuelta, fase desenvuelta, desplazamiento LOS y amplitud.
- **Visualización 3D**: la altura es el desplazamiento vertical estimado (dV = dLOS/cos θ, exagerado): sube = alzamiento, baja = subsidencia, con un marco que marca dV = 0. Los colores son **exactamente** los del mapa 2D (misma función de color, sin iluminación que los altere); el sombreado es opcional.
- **Paso de 2D a 3D**: botón y deslizador que convierten el mapa plano en relieve, con curvas de nivel (una por franja = λ/2 en LOS).
- **Perfil "de las franjas a las alturas"**: muestra en una fila del mapa la fase envuelta (que sube y cae de golpe en cada franja) y, debajo, el desplazamiento vertical continuo tras el unwrap.
- **Escala de color configurable**: paletas para fase envuelta y desenvuelta/desplazamiento, escala automática o mín/máx manual.
- **Ejemplos ficticios**: volcán inflándose, subsidencia urbana y falla/coseísmica.
- **Ejemplos reales simplificados**: La Cumbre (Galápagos, 2020) y casos de Chile: Laguna del Maule, Lazufre, Cordón Caulle, Calbuco 2015, terremotos de Illapel 2015 y Maule 2010, y subsidencia del Salar de Atacama. Valores aproximados con fines educativos; no son productos oficiales.
- **Ejemplos con varios cambios de nivel**: escalones de alzamiento, rampa que sube, rampa que desciende, rampa que sube y baja, alzamientos/subsidencias alternados y tres domos de distinta altura, para ver cómo avanzan los colores franja a franja (lila → rojo = una franja completa).
- **Crea tu propio ejemplo**: genera patrones personalizados y ábrelos en el laboratorio.

- **Invertir signo/pendiente**: casilla del laboratorio que convierte cualquier alzamiento en subsidencia (y viceversa) para comparar.

## Modelos físicos

- **Volcanes**: fuente puntual de Mogi (cámara magmática que cambia de volumen ΔV a cierta profundidad).
- **Terremotos**: dislocación rectangular de Okada (1985) en un semiespacio elástico (Illapel 2015, Maule 2010 y una falla inversa ficticia).
- **Subsidencia por acuíferos o salmuera**: compactación tipo Geertsma (suma de núcleos de deformación someros).
- Cada modelo entrega el desplazamiento en 3 componentes (Este, Norte, Vertical), que se proyecta sobre la **línea de vista** del satélite según la órbita (ascendente/descendente) y el ángulo de incidencia. Así se ve por qué dLOS ≠ vertical.
- Cada ejemplo usa la banda con que se estudió (C = Sentinel-1, L = ALOS) y un área realista en km. El mar no tiene datos y las zonas con gradientes extremos pierden coherencia, igual que en interferogramas reales.
- Ruido atmosférico: turbulento (fractal) + estratificado (proporcional a la altura del terreno).
- La vista 3D es un bloque diagrama: la altura puede ser el dV estimado desde InSAR, el vertical real del modelo o la topografía (DEM sintético) con los colores drapeados.

## Carpetas

```
index.html                    la app (abrir con doble clic)
css/styles.css                estilos
js/app.js                     laboratorio, ejemplos y pestañas
js/datos-reales.js            pestaña "Datos reales"
js/vista-real.js              comparación con la zona real en el Laboratorio
js/pantalla-completa.js       botón de pantalla completa de las vistas
js/metodos.js                 tabla de fuentes de la pestaña "Métodos y fuentes" (se arma desde catalogo.js)
js/lib/geotiff.js             lector de GeoTIFF (para abrir archivos propios)
datos-reales/catalogo.js      LISTA EDITABLE de ejemplos reales (textos, preguntas, fotos)
datos-reales/interferogramas/ datos de cada ejemplo (<id>.js)
datos-reales/imagenes/        imagen satelital en color real de cada ejemplo (<id>.sat.js)
herramientas/                 scripts de Python para crear ejemplos nuevos
_archivo/                     respaldos y archivos temporales (la app no los usa)
```

## Pestaña "Datos reales" (Sentinel-1, COMET-LiCSAR)

Interferogramas reales, no modelos. Casos chilenos incluidos: Laguna del Maule en 1 año (dos órbitas, vertical y este-oeste reales), en 12 días (la atmósfera domina) y en 2 años (el desenrollado falla); Atacama 2026 (atmósfera que imita deformación); y volcanes del sur (el bosque borra la coherencia).

El selector **Ejemplo real** agrupa los casos (campo `region` de `catalogo.js`; el orden de los grupos está en `ORDEN_GRUPOS` de `js/datos-reales.js`):

- **Chile · terremotos**: Illapel 2015 Mw 8,3 (datos reales del archivo CEDA, ~55 cm en LOS hacia la costa), Calama 2024 M7,4 (sismo a 117 km de profundidad: casi no deforma la superficie, buen contraejemplo) y Atacama 2026 (sismo mar adentro; lo que se ve es atmósfera).
- **Chile · volcanes y otros**: Laguna del Maule (1 año, 12 días y 2 años) y volcanes del sur.
- **Otros países · terremotos**: Venezuela 2026, Tíbet 2025, Myanmar 2025 y Tíbet 2026.

Cada ejemplo puede tener **nombres de lugares** (campo `lugares: [[lat, lon, 'Ciudad'], ...]`; en MAYÚSCULAS se dibuja como país), que aparecen en el mapa, en la imagen satelital y en la comparación. Los ejemplos reales simplificados del Laboratorio tienen lo mismo (campos `geo` y `lugares` en `js/app.js`).

**Ojo:** una imagen satelital óptica no muestra deformaciones de centímetros (ni de medio metro en horizontal). Por eso se usa InSAR: la imagen sirve para ubicarse, no para ver el movimiento.

**Pantalla completa** (`js/pantalla-completa.js`): botón «⛶ Pantalla completa» en el mapa 2D, la comparación con satélite y el 3D, tanto en el Laboratorio como en Datos reales. La vista ocupa la pantalla y a la derecha quedan sus controles (vista, mezcla con satélite, opacidad, exageración, cortina), que se pueden mover sin salir. `Esc` para salir. Para agregar otra vista, suma una línea a `VISTAS` en ese archivo.

Todo lo que hay que tocar para personalizarla:

| Quiero... | Dónde |
|---|---|
| Cambiar textos, preguntas, orden, vista inicial, perfil o referencia de un ejemplo | `datos-reales/catalogo.js` (comentado en español) |
| Ocultar un ejemplo | en `catalogo.js`, agrega `oculto: true` a su bloque |
| Partir con máscara de coherencia | en `catalogo.js`, agrega `umbralCc: 0.3` (0 a 0.9) |
| Agregar la imagen satelital en color real de un ejemplo | `python herramientas/imagen_satelital.py --id <id>` (crea `datos-reales/imagenes/<id>.sat.js`; necesita `pip install numpy pillow`) |
| Agregar fotos de terreno | campo `fotos` en `catalogo.js`; `python herramientas/foto_wikimedia.py "File:..."` busca fotos libres en Wikimedia Commons y arma las líneas con autor y licencia |
| Agregar un ejemplo nuevo | `python herramientas/preparar_licsar.py ...` y copiar la plantilla que imprime a `catalogo.js` |
| Mirar un archivo sin agregarlo | botón **Abrir GeoTIFF de LiCSAR** (o arrastrar `.geo.unw.tif`, y opcionalmente `.geo.cc.tif` y `.geo.hgt.tif`) |
| Cambiar cómo se dibuja | `js/datos-reales.js` (independiente de `js/app.js`) |

Ejemplo para agregar un interferograma (necesita Python con `pip install numpy tifffile`):

```
python herramientas/preparar_licsar.py --id maule2024 --frame 083D_12636_131313 \
  --par 20240304_20250311 --lat -36.40 -35.70 --lon -70.95 -70.05 \
  --titulo "Laguna del Maule: alzamiento volcánico"
```

Dónde buscar frames y fechas: portal COMET-LiCS (https://comet.nerc.ac.uk/comet-lics-portal/) y la lista de sismos de COMET (https://comet.nerc.ac.uk/earthquakes/). Los pares recientes están en `gws-access.jasmin.ac.uk`; los antiguos (por ejemplo Illapel 2015) solo en el archivo CEDA (`dap.ceda.ac.uk/neodc/comet/data/licsar_products/<pista de 2 dígitos>/<frame>/<par>/`). `preparar_licsar.py` arma ambas rutas solo.

Opciones del script: `--frame2/--par2` agrega la otra órbita y calcula **vertical y este-oeste reales** (como en Laguna del Maule); `--auto` recorta los bordes sin datos; `--ref lat lon` fija el punto cero.

Panel desplegable **Cómo se ve en la realidad**: muestra la vista actual junto a la imagen satelital (Sentinel-2 cloudless de EOX, mismo recuadro, con el perfil y los marcadores) y las fotos de terreno. También hay una vista "Imagen satelital (color real)", que se puede ver en 3D, y un control para mezclar el interferograma con la imagen. Las imágenes satelitales funcionan sin internet; las fotos de Wikimedia se cargan desde internet (o se descargan con `--descargar`). Licencias: Sentinel-2 cloudless, CC BY-NC-SA 4.0 (uso educativo, citando a EOX); cada foto indica su autor y licencia.

En el **Laboratorio**, los ejemplos reales simplificados abren una comparación por cortina (`js/vista-real.js`) donde el patrón InSAR se dibuja **sobre la misma foto satelital**, así el encuadre y la escala calzan píxel a píxel. La casilla "Usar el mapa 2D puro" vuelve al mapa sintético (cuyo relieve no calza con la foto) para comparar ambas vistas.

En la pestaña también se puede **ajustar un modelo de Mogi** (centro, profundidad, ΔV) y ver el residuo datos − modelo.

Convención de signo (igual que LiCSBAS): dLOS = −fase·λ/4π; positivo = el suelo se acercó al satélite.
Datos: COMET-LiCSAR, contiene datos Copernicus Sentinel-1 modificados (ESA), licencia CC-BY 4.0. `js/lib/geotiff.js`: geotiff.js (MIT).

**Relieve real en el Laboratorio:** los ejemplos «real simplificado» cargan `datos-reales/imagenes/laboratorio/<id>.dem.js` con el relieve real (Terrain Tiles de AWS) y una máscara de lagos y mar (gris, sin datos InSAR). Se crea con `python herramientas/relieve_laboratorio.py --id calbuco --centro -41.33 -72.61 --km 50` (usa el mismo centro, `--km` y `--x0` que `imagen_satelital.py --lab`). En esos ejemplos el 3D parte con «Altura: topografía» y tiene la casilla «🛰 Foto satelital sobre el relieve» con su opacidad. Sin el archivo, se usa el relieve inventado de `topo` en `js/app.js`.

La pestaña **Métodos y fuentes** explica de dónde sale cada dato, el frame y el par de fechas de cada ejemplo real (con enlace de descarga), los parámetros de cada modelo del Laboratorio, el procesamiento, la representación, las limitaciones y las referencias. La tabla de Datos reales se arma sola desde `catalogo.js` (lee «frame …, par …» del campo `fuente`). La versión de la app aparece junto a «Laboratorio didáctico», arriba a la izquierda, y en el pie de página.

## Cómo usar

1. Abre `index.html` en un navegador moderno.
2. Usa las pestañas para navegar por los contenidos.
3. En el laboratorio, cambia paleta/escala y pasa el cursor sobre el mapa 2D para ver valores.
4. Revisa la barra de color: izquierda = valor menor, derecha = valor mayor (según la escala activa).

## Publicar en GitHub Pages

1. Sube estos archivos a un repositorio de GitHub (`index.html`, `README.md`, `.nojekyll` y las carpetas `css/`, `js/`, `datos-reales/`; `herramientas/` es opcional y `_archivo/` no es necesaria).
2. En GitHub, ve a **Settings > Pages**.
3. En **Build and deployment**, selecciona **Deploy from a branch**.
4. Elige la rama (por ejemplo `main`) y la carpeta `/ (root)`.
5. Guarda. GitHub Pages publicará la app.

## Notas

- La vista 3D usa [Three.js](https://threejs.org/) desde CDN. Para uso sin conexión, descarga Three.js localmente y actualiza la ruta en `index.html`.
- El ejemplo "real simplificado" no es un producto InSAR oficial; es una representación didáctica inspirada en un evento real publicado.
- Esta app no reemplaza un procesamiento InSAR científico completo.