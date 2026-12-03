# Laboratorio InSar Didáctico

Aplicación web estática e interactiva para aprender los conceptos básicos de InSAR (Interferometric Synthetic Aperture Radar) con fines didácticos.

## Qué incluye

- **Navegación por pestañas**: Inicio, Ondas, Laboratorio 2D/3D, Crea tu ejemplo y Glosario.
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

## Cómo usar

1. Abre `index.html` en un navegador moderno.
2. Usa las pestañas para navegar por los contenidos.
3. En el laboratorio, cambia paleta/escala y pasa el cursor sobre el mapa 2D para ver valores.
4. Revisa la barra de color: izquierda = valor menor, derecha = valor mayor (según la escala activa).

## Publicar en GitHub Pages

1. Sube estos archivos a un repositorio de GitHub (`index.html`, `styles.css`, `app.js`, `README.md`, `.nojekyll`).
2. En GitHub, ve a **Settings > Pages**.
3. En **Build and deployment**, selecciona **Deploy from a branch**.
4. Elige la rama (por ejemplo `main`) y la carpeta `/ (root)`.
5. Guarda. GitHub Pages publicará la app.

## Notas

- La vista 3D usa [Three.js](https://threejs.org/) desde CDN. Para uso sin conexión, descarga Three.js localmente y actualiza la ruta en `index.html`.
- El ejemplo "real simplificado" no es un producto InSAR oficial; es una representación didáctica inspirada en un evento real publicado.
- Esta app no reemplaza un procesamiento InSAR científico completo.