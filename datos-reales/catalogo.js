/* =====================================================================
   CATÁLOGO DE DATOS REALES  (pestaña "Datos reales")
   ---------------------------------------------------------------------
   Este es el ÚNICO archivo que hay que editar para cambiar los ejemplos
   reales. Cada bloque { ... } es una tarjeta en la pestaña.

   - Para QUITAR un ejemplo: borra su bloque (o ponle  oculto: true).
   - Para CAMBIAR textos: edita titulo, descripcion, observa, preguntas.
   - Para CAMBIAR el orden: mueve los bloques.
   - Para AGREGAR uno nuevo: genera su archivo .js con
       python herramientas/preparar_licsar.py ...   (ver README)
     y copia aquí la plantilla que imprime el script.

   Campos:
     id          nombre del archivo en datos-reales/interferogramas/ (sin .js);
                 la imagen satelital, si existe, es datos-reales/imagenes/<id>.sat.js
     titulo      lo que se ve en la tarjeta
     lugar, fechas, tipo ('volcan' | 'sismo' | 'subsidencia' | 'ruido')
     descripcion texto principal (puede tener <b>, <i>)
     observa     lista de cosas que el alumno debe notar
     preguntas   lista de preguntas para discutir en clase
     vista       vista inicial: 'wrapped' | 'los' | 'cc' | 'hgt' | 'sat' | 'vertical' | 'este'
     cicloCm     cm de desplazamiento por cada vuelta de color (λ/2 = 2.77)
     referencia  [lat, lon] punto que se fija como cero (opcional)
     perfil      [[latA, lonA], [latB, lonB]] perfil inicial (opcional)
     marcador    [lat, lon, 'texto'] (opcional)
     mogi        { centro: [lat, lon], profKm, dV }  valores iniciales del
                 modelo de Mogi (dV en millones de m³) (opcional)
     fuente      cita de los datos. Escribe «frame XXXX, par AAAAMMDD_AAAAMMDD»: la pestaña
                 «Métodos y fuentes» los lee de aquí para su tabla y el enlace de descarga
     region      grupo del menú desplegable. Grupos en uso (su orden está en ORDEN_GRUPOS,
                 js/datos-reales.js): 'Chile · terremotos', 'Chile · volcanes y otros',
                 'Otros países · terremotos'. Un nombre nuevo crea un grupo nuevo al final.
     lugares     nombres de referencia dibujados en el mapa, la imagen satelital y la
                 comparación: [[lat, lon, 'Ciudad'], ...]. En MAYÚSCULAS ('ARGENTINA')
                 se dibuja como nombre de país, sin punto (opcional)
     umbralCc    máscara de coherencia inicial, 0 a 0.9 (opcional; 0 = sin máscara)
     fotos       fotos de terreno para el panel "Cómo se ve en la realidad" (opcional):
                 [{ src: 'datos-reales/fotos/x.jpg' o una URL, texto: '...', credito: 'autor, licencia' }]
                 python herramientas/foto_wikimedia.py "File:..." busca fotos libres y arma estas líneas.
                 La imagen satelital se crea con  python herramientas/imagen_satelital.py --id <id>
   ===================================================================== */
window.CATALOGO_REAL = [
  {
    id: 'maule2024',
    region: 'Chile · volcanes y otros',
    lugares: [[-36.06, -70.50, 'Laguna del Maule'], [-35.98, -70.39, 'Paso Pehuenche'], [-36.25, -70.22, 'ARGENTINA'], [-36.25, -70.80, 'CHILE']],
    titulo: 'Laguna del Maule: alzamiento volcánico (asc + desc)',
    lugar: 'Región del Maule, Chile (36,1° S, 70,5° O)',
    fechas: 'mar 2024 a mar 2025 (1 año), dos órbitas',
    tipo: 'volcan',
    vista: 'wrapped',
    cicloCm: 2.77,
    perfil: [[-36.09, -70.90], [-36.09, -70.10]],
    marcador: [-36.09, -70.51, 'Centro del alzamiento'],
    mogi: { centro: [-36.08, -70.53], profKm: 3, dV: 18 },
    descripcion: 'Interferogramas Sentinel-1 de <b>un año</b> desde las dos órbitas: descendente (4 mar 2024 a 11 mar 2025) y ascendente (11 mar 2024 a 6 mar 2025). Laguna del Maule es un campo volcánico riolítico que se alza desde 2007, uno de los alzamientos más rápidos medidos en un volcán sin erupción. Al combinar las dos órbitas se obtiene el movimiento <b>vertical real</b> (cerca de <b>20 cm en el año</b> en el centro) y el <b>este-oeste</b> (unos 10 cm hacia afuera a cada lado), sin suponer que todo es vertical.',
    observa: [
      'Interferograma: anillos cerrados alrededor de la laguna; cada anillo es 2,8 cm más cerca del satélite.',
      'Vista "Este–oeste REAL": el lado oeste se mueve al oeste (negativo) y el lado este al este (positivo). Así se ve un volcán que se infla.',
      'Compara "Vertical estimado" (que supone todo vertical) con "Vertical REAL": la diferencia es el efecto del movimiento horizontal.',
      'Fuera de los anillos hay manchas que siguen los valles: eso es atmósfera y nieve, no deformación.',
    ],
    preguntas: [
      'Cuenta las franjas desde el borde hasta el centro. ¿Cuánto subió el centro en LOS? ¿Y en vertical real?',
      'Activa el modelo de Mogi y ajusta profundidad y volumen hasta que el residuo quede sin anillos. ¿Qué profundidad obtienes?',
      '¿Por qué el anillo se ve desplazado entre la órbita ascendente y la descendente?',
    ],
    fotos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Laguna_del_Maule_%2834337827641%29.jpg/960px-Laguna_del_Maule_%2834337827641%29.jpg', texto: 'Laguna del Maule (2.160 m s.n.m.): en plena cordillera, con poca vegetación; por eso la coherencia es buena en verano.', credito: 'Eduardo Schmeda, CC BY 2.0, vía Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/59012116' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Laguna_del_Maule_volcano_geological_map.png/960px-Laguna_del_Maule_volcano_geological_map.png', texto: 'Mapa geológico del complejo volcánico Laguna del Maule: compáralo con los anillos del interferograma.', credito: 'Frugone-Álvarez et al. (basado en Hildreth et al., 2010), CC BY 4.0, vía Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/97125139' },
    ],
    fuente: 'COMET-LiCSAR, frames 083D_12636_131313 (par 20240304_20250311) y 018A_12668_131313 (par 20240311_20250306) (contiene datos Copernicus Sentinel-1 modificados, ESA). Licencia CC-BY 4.0. Vectores LOS de los archivos E/N/U de LiCSAR.',
  },
  {
    id: 'illapel2015',
    region: 'Chile · terremotos',
    titulo: 'Terremoto de Illapel Mw 8,3 (16 sep 2015)',
    lugar: 'Región de Coquimbo, Chile (31,6° S, 71,2° O)',
    fechas: '24 ago 2015 a 17 sep 2015 (24 días, cosísmico)',
    tipo: 'sismo',
    vista: 'wrapped',
    cicloCm: 2.77,
    perfil: [[-31.6, -71.55], [-31.6, -70.05]],
    referencia: [-32.2, -70.1],
    marcador: [-31.57, -71.59, '← epicentro, 8 km al oeste (en el mar)'],
    lugares: [[-31.63, -71.17, 'Illapel'], [-31.91, -71.51, 'Los Vilos'], [-31.78, -70.97, 'Salamanca'], [-31.40, -71.46, 'Canela'], [-31.45, -70.12, 'ARGENTINA']],
    descripcion: 'Interferograma <b>real</b> de Sentinel-1 (órbita descendente) que abarca el megaterremoto de subducción de Illapel (Mw 8,3, 16 de septiembre de 2015). El epicentro (USGS: 31,57° S, 71,67° O) está en el mar, justo al oeste del borde de la imagen. Las franjas se <b>aprietan hacia la costa (noroeste)</b>: allí el suelo se movió unos <b>55 cm alejándose del satélite</b> en LOS. Como la órbita descendente mira hacia el oeste, alejarse del satélite significa sobre todo que <b>el continente se desplazó hacia el oeste, hacia la fosa</b>, al liberarse la placa que estaba trabada. Hacia la cordillera el desplazamiento disminuye.',
    observa: [
      'Cuenta las franjas desde el borde este (cerca de cero) hacia la costa: cada vuelta de color son 2,8 cm.',
      'Cerca de la costa las franjas se juntan tanto que se pierde la coherencia: allí el desplazamiento es mayor.',
      'Los nombres de ciudades (Illapel, Salamanca, Los Vilos) ayudan a ubicar la zona; activa «Ver zona real» para compararla con la imagen satelital.',
      'La imagen satelital NO muestra la deformación: medio metro de movimiento horizontal no se ve a simple vista desde el espacio. Por eso se usa InSAR.',
    ],
    preguntas: [
      '¿Por qué el desplazamiento crece hacia la costa en un terremoto de subducción?',
      'Si el satélite mira al oeste, ¿un movimiento hacia el oeste acerca o aleja el suelo del satélite? ¿Coincide con el signo que ves?',
      'Compara con el ejemplo «Terremoto de Illapel 2015» del Laboratorio (modelo de Okada). ¿Qué se parece y qué no?',
    ],
    fuente: 'COMET-LiCSAR, frame 156D_12184_101305, par 20150824_20150917, archivo CEDA (contiene datos Copernicus Sentinel-1 modificados, ESA). Epicentro: USGS us20003k7a. Licencia CC-BY 4.0.',
  },
  {
    id: 'calama2024',
    region: 'Chile · terremotos',
    titulo: 'Sismo profundo de Calama M7,4 (19 jul 2024): casi no deforma la superficie',
    lugar: 'Región de Antofagasta, Chile (23,1° S, 67,8° O)',
    fechas: '7 jul 2024 a 19 jul 2024 (12 días, cosísmico)',
    tipo: 'sismo',
    vista: 'los',
    cicloCm: 2.77,
    perfil: [[-22.9, -69.2], [-22.9, -67.4]],
    marcador: [-23.05, -67.78, 'Epicentro USGS (117 km de profundidad)'],
    lugares: [[-22.46, -68.93, 'Calama'], [-22.31, -68.90, 'Chuquicamata'], [-22.91, -68.20, 'San Pedro de Atacama'], [-21.70, -67.55, 'BOLIVIA']],
    descripcion: 'Un <b>contraejemplo</b> útil: el sismo M7,4 del 19 de julio de 2024 fue muy grande pero ocurrió a <b>117 km de profundidad</b>, dentro de la placa de Nazca que se hunde bajo los Andes. A esa profundidad la deformación se reparte en un área enorme y llega a la superficie con apenas unos milímetros. Lo que se ve en el mapa (±4 cm) son sobre todo <b>retardos atmosféricos</b> que siguen la topografía, no el sismo. Compáralo con Illapel 2015, que fue superficial (~25 km) y movió el suelo más de medio metro.',
    observa: [
      'No hay un patrón de franjas centrado en el epicentro.',
      'Compara la vista LOS con la Topografía: las manchas siguen los cerros y los salares.',
      'La coherencia es altísima (desierto), así que la falta de señal no es por mala calidad de los datos.',
    ],
    preguntas: [
      '¿Por qué un sismo más profundo deforma menos la superficie? (pista: prueba profundidades en el Laboratorio)',
      '¿Cómo demostrarías que la señal es atmósfera y no deformación?',
    ],
    fuente: 'COMET-LiCSAR, frame 156D_11226_131313, par 20240707_20240719 (contiene datos Copernicus Sentinel-1 modificados, ESA). Sismo: USGS, M7,4 del 19-07-2024. Licencia CC-BY 4.0.',
  },
  {
    id: 'venezuela2026',
    lugares: [[10.16, -68.00, 'Valencia'], [10.25, -67.60, 'Maracay'], [10.18, -67.75, 'Lago de Valencia'], [10.34, -67.04, 'Los Teques'], [9.91, -67.35, 'San Juan de los Morros']],
    corto: 'Venezuela 2026 · M7,5',
    titulo: 'Sismo M7,5 en Venezuela (24 jun 2026)',
    lugar: 'Yaracuy–Carabobo, Venezuela (10,4° N, 68,5° O)',
    fechas: '18 jun 2026 a 25 jun 2026 (7 días, cosísmico)',
    tipo: 'sismo',
    region: 'Otros países · terremotos',
    vista: 'wrapped',
    cicloCm: 2.77,
    perfil: [[10.45, -67.0], [9.8, -67.0]],
    descripcion: 'Interferograma <b>cosísmico</b> de 7 días (órbita descendente) que incluye los sismos del 24 de junio de 2026 (M7,1 y, 40 segundos después, M7,5) en el borde de placas Caribe–Sudamérica. El epicentro (USGS: 10,45° N, 68,51° O) queda justo al oeste del borde de esta imagen. Las franjas paralelas y apretadas (orientadas este-oeste) muestran un gradiente fuerte de desplazamiento cerca de la falla; hacia el sur se separan.',
    observa: [
      'Las franjas son casi paralelas a la costa: la ruptura sigue un sistema de fallas este-oeste.',
      'Cerca de la costa las franjas se juntan tanto que se pierde la coherencia (gris): ahí el desplazamiento es mayor.',
      'El lago de Valencia y el mar no tienen datos.',
    ],
    preguntas: [
      '¿Hacia dónde aumenta el desplazamiento? ¿Dónde estará la falla?',
      '¿Por qué un sismo de rumbo (movimiento horizontal) igual se ve en LOS?',
      'Compara con el modelo de falla del laboratorio: ¿qué cambia con la órbita ascendente?',
    ],
    fuente: 'COMET-LiCSAR, frame 025D_08082_201917, par 20260618_20260625 (Copernicus Sentinel-1, ESA). Epicentro: USGS us6000t7zp. Licencia CC-BY 4.0.',
  },
  {
    id: 'atacama2026',
    region: 'Chile · terremotos',
    lugares: [[-28.58, -70.76, 'Vallenar'], [-28.50, -71.08, 'Freirina'], [-28.95, -70.89, 'Domeyko'], [-28.75, -70.48, 'Alto del Carmen']],
    titulo: 'Atacama: cuando la atmósfera engaña',
    lugar: 'Copiapó–Vallenar, Chile (28,5° S, 70,5° O)',
    fechas: '8 mar 2026 a 14 mar 2026 (6 días)',
    tipo: 'ruido',
    vista: 'los',
    cicloCm: 2.77,
    perfil: [[-28.6, -71.15], [-28.6, -69.65]],
    descripcion: 'Par de 6 días (órbita ascendente) que incluye un sismo M6,3 <b>mar adentro</b>, a 85 km de la costa. En tierra casi no hay deformación por el sismo: lo que se ve es sobre todo el <b>retardo atmosférico</b>, que cambia con la altura del terreno (correlación fase–topografía ≈ −0,7). Es un buen ejemplo de una señal que parece deformación pero no lo es.',
    observa: [
      'Compara la vista "Desplazamiento LOS" con "Topografía": los colores siguen a los cerros y quebradas.',
      'En el desierto la coherencia es altísima (casi todo es válido), pero eso no garantiza que la señal sea deformación.',
      'En el perfil, la curva LOS acompaña a la curva de altura.',
    ],
    preguntas: [
      '¿Cómo distinguirías deformación real de atmósfera? (pista: varias fechas, o comparar con la topografía)',
      '¿Por qué el sismo M6,3 casi no se ve en tierra?',
    ],
    fuente: 'COMET-LiCSAR, frame 120A_11887_131313, par 20260308_20260314 (Copernicus Sentinel-1, ESA). Sismo: USGS us6000sg0y. Licencia CC-BY 4.0.',
  },
  {
    id: 'maule12dias',
    lugares: [[-36.06, -70.50, 'Laguna del Maule'], [-35.98, -70.39, 'Paso Pehuenche'], [-36.25, -70.22, 'ARGENTINA'], [-36.25, -70.80, 'CHILE']],
    region: 'Chile · volcanes y otros',
    titulo: 'Laguna del Maule en 12 días: la atmósfera tapa al volcán',
    lugar: 'Región del Maule, Chile (36,1° S, 70,5° O)',
    fechas: '11 mar 2025 a 23 mar 2025 (12 días)',
    tipo: 'ruido',
    vista: 'wrapped',
    cicloCm: 2.77,
    perfil: [[-36.09, -70.90], [-36.09, -70.10]],
    marcador: [-36.09, -70.51, 'Centro del alzamiento'],
    descripcion: 'El <b>mismo volcán</b> que el ejemplo de 1 año y la misma órbita descendente, pero con solo <b>12 días</b> entre imágenes. A unos 17 cm por año, en 12 días el centro sube apenas <b>~0,5 cm</b> en LOS, menos que una franja. Las manchas de color que se ven son casi todas <b>atmósfera</b> (vapor de agua), que varía ±0,4 cm en la zona. La coherencia, en cambio, es excelente: hay datos en casi toda la imagen.',
    observa: [
      'No hay anillos alrededor de la laguna: la deformación de 12 días es menor que una franja (2,8 cm).',
      'Compara con "Laguna del Maule: alzamiento volcánico": misma zona, pero allí el año acumula ~6 franjas.',
      'La coherencia es mucho más alta que en el par de 1 año (mira la vista Coherencia): poco tiempo, poco cambio en la superficie.',
    ],
    preguntas: [
      'Con el perfil, ¿puedes distinguir el alzamiento de ~0,5 cm del ruido atmosférico?',
      '¿Cuántos días necesitarías para ver al menos una franja completa en el centro?',
      '¿Qué ganas y qué pierdes al alargar el intervalo entre imágenes?',
    ],
    fotos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Laguna_del_Maule_%2834337827641%29.jpg/960px-Laguna_del_Maule_%2834337827641%29.jpg', texto: 'Laguna del Maule (2.160 m s.n.m.): en plena cordillera, con poca vegetación; por eso la coherencia es buena en verano.', credito: 'Eduardo Schmeda, CC BY 2.0, vía Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/59012116' },
    ],
    fuente: 'COMET-LiCSAR, frame 083D_12636_131313, par 20250311_20250323 (contiene datos Copernicus Sentinel-1 modificados, ESA). Licencia CC-BY 4.0.',
  },
  {
    id: 'maule2anos',
    lugares: [[-36.06, -70.50, 'Laguna del Maule'], [-35.98, -70.39, 'Paso Pehuenche'], [-36.25, -70.22, 'ARGENTINA'], [-36.25, -70.80, 'CHILE']],
    region: 'Chile · volcanes y otros',
    titulo: 'Laguna del Maule en 2 años: cuando el desenrollado falla',
    lugar: 'Región del Maule, Chile (36,1° S, 70,5° O)',
    fechas: '9 may 2023 a 10 may 2025 (2 años)',
    tipo: 'ruido',
    vista: 'wrapped',
    cicloCm: 2.77,
    perfil: [[-36.09, -70.90], [-36.09, -70.10]],
    marcador: [-36.09, -70.51, 'Centro del alzamiento'],
    descripcion: 'Par de <b>2 años</b> (órbita descendente) sobre Laguna del Maule. Con ~17 cm por año, el centro debería subir unos <b>30–35 cm</b> en LOS (más de 10 franjas). En el interferograma se ven anillos apretados, pero rodeados de ruido: en 2 años la nieve, el agua y la vegetación cambian la superficie y la <b>coherencia cae</b>. Por eso el <b>desenrollado de fase falla</b>: el producto desenrollado solo marca unos <b>8 cm</b> en el centro, muy por debajo de lo real.',
    observa: [
      'Interferograma: los anillos existen, pero están mezclados con píxeles de color al azar (fase sin coherencia).',
      'Vista "Desplazamiento LOS": el centro sube mucho menos que en el par de 1 año, aunque pasó el doble de tiempo.',
      'Vista Coherencia: compárala con la del par de 12 días.',
    ],
    preguntas: [
      '¿Por qué un intervalo más largo no siempre da una medida mejor?',
      'Si el desenrollado salta una franja, ¿cuántos cm se pierden? ¿Cómo lo detectarías?',
      'Propón un método para medir 2 años de deformación sin este problema (pista: sumar pares cortos, series de tiempo).',
    ],
    fotos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Laguna_del_Maule_%2834337827641%29.jpg/960px-Laguna_del_Maule_%2834337827641%29.jpg', texto: 'Laguna del Maule (2.160 m s.n.m.): en plena cordillera, con poca vegetación; por eso la coherencia es buena en verano.', credito: 'Eduardo Schmeda, CC BY 2.0, vía Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/59012116' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Laguna_del_Maule_volcano_geological_map.png/960px-Laguna_del_Maule_volcano_geological_map.png', texto: 'Mapa geológico del complejo volcánico Laguna del Maule: compáralo con los anillos del interferograma.', credito: 'Frugone-Álvarez et al. (basado en Hildreth et al., 2010), CC BY 4.0, vía Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/97125139' },
    ],
    fuente: 'COMET-LiCSAR, frame 083D_12636_131313, par 20230509_20250510 (contiene datos Copernicus Sentinel-1 modificados, ESA). Licencia CC-BY 4.0.',
  },
  {
    id: 'sur2025',
    lugares: [[-40.59, -72.12, 'Volcán Puyehue'], [-40.96, -72.27, 'Volcán Puntiagudo'], [-41.15, -72.80, 'Lago Llanquihue'], [-40.82, -72.50, 'Lago Rupanco'], [-40.68, -72.60, 'Entre Lagos'], [-40.75, -71.85, 'ARGENTINA']],
    region: 'Chile · volcanes y otros',
    titulo: 'Volcanes del sur: el bosque borra la señal',
    lugar: 'Osorno, Puyehue–Cordón Caulle y Puntiagudo, Chile (40,9° S, 72,4° O)',
    fechas: '11 mar 2025 a 24 mar 2026 (1 año)',
    tipo: 'ruido',
    vista: 'cc',
    umbralCc: 0.3,
    cicloCm: 2.77,
    marcador: [-41.10, -72.49, 'Volcán Osorno'],
    descripcion: 'Par de <b>1 año</b> (órbita descendente) en la zona de lagos del sur de Chile. La <b>banda C</b> de Sentinel-1 (5,5 cm) rebota en las hojas: en un año el bosque, los cultivos y la nieve cambian tanto que la fase pierde todo su sentido. Solo quedan coherentes las <b>cumbres de los volcanes</b> (roca y lava sin vegetación). Esta vista parte con la máscara de coherencia en 0,3: sin ella, verías ruido en casi todo el mapa. Los anillos alrededor del cono del Osorno son sobre todo <b>atmósfera</b> que sigue la altura, no deformación.',
    observa: [
      'Vista Coherencia: casi todo es negro (cc ≈ 0); solo brillan los conos volcánicos y algunas zonas altas.',
      'Pon la máscara de coherencia en 0 y mira el interferograma: el ruido llena el mapa.',
      'Los anillos en el Osorno coinciden con las curvas de nivel (compara con Topografía).',
    ],
    preguntas: [
      '¿Por qué el desierto de Atacama tiene coherencia altísima y el sur de Chile no?',
      '¿Qué tipo de radar (banda L, de 24 cm) usarías para medir deformación en zonas con bosque? ¿Por qué?',
      '¿Cómo vigilarías estos volcanes con InSAR? (pista: pares cortos de verano, o reflectores artificiales)',
    ],
    fotos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/Volc%C3%A1n_Osorno_y_lago_Llanquihue.jpg/960px-Volc%C3%A1n_Osorno_y_lago_Llanquihue.jpg', texto: 'Volcán Osorno sobre el lago Llanquihue: bosque y praderas alrededor del cono, la causa de la baja coherencia.', credito: 'Grosasletelier, CC BY-SA 4.0, vía Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/156713032' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Volc%C3%A1n_Osorno_en_invierno.jpg/960px-Volc%C3%A1n_Osorno_en_invierno.jpg', texto: 'El Osorno en invierno: la nieve cambia la superficie de una pasada a otra del satélite.', credito: 'Ramirezh2019, CC BY-SA 4.0, vía Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/79652175' },
    ],
    fuente: 'COMET-LiCSAR, frame 083D_13027_131313, par 20250311_20260324 (contiene datos Copernicus Sentinel-1 modificados, ESA). Licencia CC-BY 4.0.',
  },
  {
    id: 'dingri2025',
    lugares: [[28.66, 87.12, 'Tingri'], [29.13, 87.64, 'Lhatse']],
    corto: 'Tíbet 2025 · M7,1',
    titulo: 'Sismo M7,1 de Dingri, Tíbet (7 ene 2025)',
    lugar: 'Sur del Tíbet, China (28,6° N, 87,4° E)',
    fechas: '20 dic 2024 a 13 ene 2025 (cosísmico)',
    tipo: 'sismo',
    region: 'Otros países · terremotos',
    vista: 'wrapped',
    cicloCm: 8,   // franjas muy juntas cerca de la falla: cada vuelta de color = 8 cm (λ/2 = 2,77 cm)
    marcador: [28.64, 87.36, 'Epicentro USGS'],
    perfil: [[28.64, 86.80], [28.64, 88.20]],
    descripcion: 'Interferograma cosísmico (órbita descendente) del sismo M7,1 del 7 de enero de 2025 en el sur del Tíbet, una zona de rifts norte-sur. El terreno seco y sin vegetación mantiene la coherencia, así que se ven las franjas casi completas. Los dos lóbulos de signo opuesto a cada lado de la ruptura son típicos de una falla.',
    observa: [
      'Hay dos lóbulos: uno se acerca al satélite y otro se aleja. La falla pasa entre ellos.',
      'Cerca de la ruptura las franjas se juntan tanto que aparecen píxeles vacíos o rellenados.',
    ],
    preguntas: [
      'Cuenta las franjas de cada lóbulo: ¿cuál se movió más?',
      'Con el perfil, ¿dónde cruza la curva por cero? ¿Coincide con el epicentro?',
    ],
    fotos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/2025_Tibet_earthquake_aftermath.png/960px-2025_Tibet_earthquake_aftermath.png', texto: 'Daños tras el sismo de enero de 2025 en el Tíbet (captura de video).', credito: 'China News Service, CC BY 4.0, vía Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/157605573' },
    ],
    fuente: 'COMET-LiCSAR, frame 121D_06067_131313, par 20241220_20250113 (Copernicus Sentinel-1, ESA). Epicentro: USGS us6000pi9w. CC-BY 4.0.',
  },
  {
    id: 'myanmar2025',
    lugares: [[22.57, 95.70, 'Shwebo'], [22.88, 95.98, 'Thabeikkyin']],
    corto: 'Myanmar 2025 · M7,7',
    titulo: 'Sismo M7,7 de Mandalay, Myanmar (28 mar 2025)',
    lugar: 'Falla de Sagaing, Myanmar (22,0° N, 95,9° E)',
    fechas: '24 mar 2025 a 5 abr 2025 (cosísmico)',
    tipo: 'sismo',
    region: 'Otros países · terremotos',
    vista: 'wrapped',
    cicloCm: 5,   // franjas muy juntas cerca de la falla: cada vuelta de color = 5 cm (λ/2 = 2,77 cm)
    marcador: [22.0, 95.93, 'Epicentro USGS'],
    perfil: [[22.6, 95.3], [22.6, 96.6]],
    descripcion: 'Interferograma cosísmico (órbita descendente) del sismo M7,7 en la falla de Sagaing, una falla de rumbo norte-sur que rompió cientos de kilómetros. El borde sur de la imagen queda cerca del epicentro.',
    observa: [
      'Las franjas cambian de un lado a otro de una línea norte-sur: esa es la traza de la falla.',
      'En una falla de rumbo el movimiento es horizontal; InSAR lo ve porque la LOS tiene componente este-oeste.',
    ],
    preguntas: [
      '¿De qué lado de la falla el suelo se acercó al satélite?',
      '¿Por qué hay más huecos que en el Tíbet? (pista: vegetación y ríos)',
    ],
    fotos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Sagaing_Myoma_Mosque_after_2025_Myanmar_earthquake.jpg/960px-Sagaing_Myoma_Mosque_after_2025_Myanmar_earthquake.jpg', texto: 'Mezquita Myoma de Sagaing derrumbada por el sismo de 2025: la ciudad está sobre la falla de Sagaing.', credito: 'Kofoehtet, CC BY 4.0, vía Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/167941218' },
    ],
    fuente: 'COMET-LiCSAR, frame 106D_06644_131313, par 20250324_20250405 (Copernicus Sentinel-1, ESA). Epicentro: USGS us7000pn9s. CC-BY 4.0.',
  },
  {
    id: 'nagqu2026',
    corto: 'Tíbet 2026 · M7,0',
    titulo: 'Sismo M7,0 al este de Nagqu, Tíbet (22 oct 2026)',
    lugar: 'Meseta del Tíbet, China (32,3° N, 93,7° E)',
    fechas: '19 oct 2026 a 31 oct 2026 (cosísmico)',
    tipo: 'sismo',
    region: 'Otros países · terremotos',
    vista: 'wrapped',
    cicloCm: 8,   // franjas muy juntas cerca de la falla: cada vuelta de color = 8 cm (λ/2 = 2,77 cm)
    marcador: [32.34, 93.71, 'Epicentro USGS'],
    descripcion: 'Interferograma cosísmico (órbita ascendente) del sismo M7,0 del 22 de octubre de 2026. Un ejemplo reciente con muy buena coherencia: las franjas concéntricas rodean la zona de ruptura.',
    observa: [
      'Las franjas se concentran alrededor del epicentro y se separan al alejarse.',
      'Lejos del sismo, las manchas suaves son atmósfera.',
    ],
    preguntas: [
      '¿Cuántas franjas hay entre el centro y el borde? ¿Cuántos cm son en LOS?',
    ],
    fuente: 'COMET-LiCSAR, frame 143A_05850_131313, par 20261019_20261031 (Copernicus Sentinel-1, ESA). Epicentro: USGS us6000u43g. CC-BY 4.0.',
  },
];
