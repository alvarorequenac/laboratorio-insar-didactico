# InSAR Interactivo

Aplicación web estática e interactiva para aprender los conceptos básicos de InSAR (Interferometric Synthetic Aperture Radar) con fines didácticos.

## Qué incluye

- **Navegación por pestañas**: Inicio, Ondas, Laboratorio 2D/3D, Crea tu ejemplo y Glosario.
- **Definiciones a pedido**: glosario buscable (incluye preguntas como “qué es fase”) y tarjetas de conceptos.
- **Laboratorio de ondas**: explica cómo una onda de radar cambia de fase con el desplazamiento (Δφ ≈ 4π·Δd/λ).
- **Visualización 2D**: fase envuelta, fase desenvuelta, desplazamiento LOS y amplitud.
- **Visualización 3D**: usa la **misma paleta y escala de color** que el mapa 2D para interpretar el unwrap.
- **Escala de color configurable**: paletas para fase envuelta y desenvuelta/desplazamiento, escala automática o mín/máx manual.
- **Ejemplos ficticios**: volcán inflándose, subsidencia urbana y falla/coseísmica.
- **Ejemplo real simplificado**: inspirado en observaciones Sentinel-1 publicadas sobre la erupción del volcán La Cumbre (Galápagos, 2020), simplificado para fines educativos.
- **Crea tu propio ejemplo**: genera patrones personalizados y ábrelos en el laboratorio.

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