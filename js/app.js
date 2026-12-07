/* InSAR Interactivo - app.js
 * Aplicación didáctica estática para GitHub Pages.
 * No requiere backend. Three.js se carga por CDN para la vista 3D.
 */

const GLOSSARY = [
  { id: 'insar', term: 'InSAR', short: 'Radar interferom\u00e9trico', def: 'InSAR (Interferometric Synthetic Aperture Radar) compara dos im\u00e1genes de radar tomadas en momentos distintos para medir cambios de distancia entre el sat\u00e9lite y la superficie.', why: 'Permite detectar deformaciones de mil\u00edmetros a cent\u00edmetros en grandes \u00e1reas (volcanes, fallas, subsidencia).' },
  { id: 'sar', term: 'SAR', short: 'Radar de apertura sint\u00e9tica', def: 'SAR es un radar que se mueve (por ejemplo, en un sat\u00e9lite) y combina se\u00f1ales para crear im\u00e1genes de alta resoluci\u00f3n con amplitud y fase.', why: 'Es la base de InSAR: primero se obtienen im\u00e1genes SAR y luego se comparan por interferometr\u00eda.' },
  { id: 'onda', term: 'Onda electromagn\u00e9tica', short: 'Se\u00f1al que viaja al suelo y vuelve', def: 'El radar emite una onda electromagn\u00e9tica con amplitud (intensidad) y fase (posici\u00f3n dentro del ciclo).', why: 'InSAR usa principalmente la fase para medir cambios de distancia muy peque\u00f1os.' },
  { id: 'fase', term: 'Fase', short: 'Posici\u00f3n en el ciclo de la onda', def: 'La fase indica en qu\u00e9 punto del ciclo va una onda. Se mide en radianes (rad) o grados.', why: 'Una peque\u00f1a diferencia de distancia cambia la fase; por eso InSAR puede medir deformaciones finas.' },
  { id: 'interferograma', term: 'Interferograma', short: 'Mapa de diferencias de fase', def: 'Es la imagen que resulta de comparar la fase de dos im\u00e1genes SAR. Muestra patrones de franjas de color que representan diferencias de fase.', why: 'Es el producto clave para visualizar d\u00f3nde hubo cambio entre dos adquisiciones.' },
  { id: 'envuelta', term: 'Fase envuelta (wrapped)', short: 'Fase repetida entre -\u03c0 y \u03c0', def: 'La fase medida se envuelve en un rango limitado, normalmente de -\u03c0 a \u03c0. Cuando pasa el l\u00edmite, vuelve a empezar.', why: 'Por eso los interferogramas muestran ciclos de color repetidos: cada ciclo es una franja de 2\u03c0.' },
  { id: 'unwrap', term: 'Desenvolvimiento (unwrapping)', short: 'Quitar saltos de 2\u03c0', def: 'El unwrapping suma o resta m\u00faltiplos de 2\u03c0 para reconstruir una se\u00f1al continua.', why: 'Convierte franjas repetidas en una superficie continua, m\u00e1s f\u00e1cil de relacionar con desplazamiento.' },
  { id: 'los', term: 'LOS (Line of Sight)', short: 'L\u00ednea de vista del sat\u00e9lite', def: 'LOS es la direcci\u00f3n oblicua entre el sat\u00e9lite y el punto en el suelo. InSAR mide el cambio de distancia en esa direcci\u00f3n.', why: 'Convenci\u00f3n usada en esta app: dLOS > 0 = acercamiento al sat\u00e9lite (rango disminuye); dLOS < 0 = alejamiento (rango aumenta). No es lo mismo que movimiento vertical.' },
  { id: 'desplazamiento', term: 'Desplazamiento LOS (dLOS)', short: 'Cambio de distancia en LOS', def: 'Es cu\u00e1nto cambi\u00f3 la distancia sat\u00e9lite-superficie entre dos fechas, proyectado en la direcci\u00f3n LOS. Se expresa en mm o cm.', why: 'Es la magnitud que InSAR mide directamente. Con la convenci\u00f3n de esta app: \u0394\u03c6 = 4\u03c0/\u03bb \u00b7 dLOS.' },
  { id: 'vertical', term: 'Desplazamiento vertical estimado (dV)', short: 'Proyecci\u00f3n vertical asumida', def: 'Estimaci\u00f3n del movimiento vertical a partir de dLOS: dV = dLOS / cos(\u03b8), donde \u03b8 es el \u00e1ngulo de incidencia.', why: 'Es \u00fatil para interpretar, pero es una aproximaci\u00f3n: solo es exacta si el movimiento real es puramente vertical. No reemplaza una descomposici\u00f3n 2D/3D con m\u00faltiples geometr\u00edas.' },
  { id: 'incidencia', term: '\u00c1ngulo de incidencia (\u03b8)', short: '\u00c1ngulo entre radar y vertical', def: 'Es el \u00e1ngulo entre la direcci\u00f3n de mirada del radar y la vertical local. Sentinel-1 suele tener \u03b8 ~29\u00b0-46\u00b0 seg\u00fan la posici\u00f3n en la franja.', why: 'Controla la sensibilidad LOS a componentes vertical/horizontal y la conversi\u00f3n dV = dLOS/cos(\u03b8).' },
  { id: 'longitud', term: 'Longitud de onda (\u03bb)', short: 'Tama\u00f1o del ciclo de la onda', def: 'La longitud de onda es la distancia entre dos crestas de la onda. Sentinel-1 usa banda C (~5.6 cm).', why: 'Controla la sensibilidad y la conversi\u00f3n fase-desplazamiento: \u0394\u03c6 = 4\u03c0/\u03bb \u00b7 dLOS.' },
  { id: 'coherencia', term: 'Coherencia', short: 'Calidad de la se\u00f1al interferom\u00e9trica', def: 'Mide qu\u00e9 tan estable es la se\u00f1al entre dos im\u00e1genes. Valores altos indican fase confiable; valores bajos, ruido o decorrelaci\u00f3n.', why: 'Vegetaci\u00f3n, nieve, cambios r\u00e1pidos o mala geometr\u00eda pueden bajar la coherencia y dificultar la interpretaci\u00f3n.' },
  { id: 'franja', term: 'Franja', short: 'Un ciclo de color', def: 'Una franja es un ciclo completo de color en un interferograma envuelto. Corresponde a un cambio de fase de 2\u03c0.', why: 'Contar franjas ayuda a estimar el gradiente de deformaci\u00f3n, pero el unwrap da la magnitud continua.' },
];

// ---------- Modelos geofísicos de deformación (espacio elástico semi-infinito) ----------
// Unidades de entrada: km (posición), m³ (volumen), m (deslizamiento). Salida: [uE, uN, uZ] en mm.
const NU = 0.25; // razón de Poisson típica de la corteza

// Fuente puntual de Mogi (1958): cámara magmática esférica pequeña que cambia de volumen ΔV.
function mogi(x, y, x0, y0, depthKm, dV) {
  const dx = (x - x0) * 1e3, dy = (y - y0) * 1e3, d = depthKm * 1e3;
  const R3 = Math.pow(dx * dx + dy * dy + d * d, 1.5);
  const C = (1 - NU) * dV / Math.PI;
  return [C * dx / R3 * 1e3, C * dy / R3 * 1e3, C * d / R3 * 1e3];
}

// Compactación de un acuífero/reservorio somero (Geertsma): suma de núcleos de deformación
// repartidos en una elipse de semiejes a, b (km) a una profundidad dada. dV total (negativo = compacta).
function compaction(x, y, cx, cy, a, b, depthKm, dV, n) {
  // núcleos separados menos de ~media profundidad: si no, aparecen "peines" artificiales
  if (!n) n = Math.max(18, Math.min(44, Math.ceil(2 * Math.max(a, b) / (0.5 * depthKm))));
  let e = 0, nn = 0, z = 0;
  let wsum = 0;
  const pts = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1;
    const r2 = u * u + v * v;
    if (r2 <= 1) {
      const w = Math.exp(-1.2 * r2);
      pts.push([cx + u * a, cy + v * b, w]);
      wsum += w;
    }
  }
  for (const [px, py, w] of pts) {
    const m = mogi(x, y, px, py, depthKm, dV * (w / wsum));
    e += m[0]; nn += m[1]; z += m[2];
  }
  return [e, nn, z];
}

// Okada (1985): falla rectangular en un semiespacio elástico.
// Basado en la formulación de okada85 (Beauducel). Posiciones relativas al centroide de la falla.
function okada(x, y, f) {
  const deg = Math.PI / 180;
  const strike = f.strike * deg, dip = f.dip * deg, rake = f.rake * deg;
  const L = f.L * 1e3, W = f.W * 1e3, depth = f.depth * 1e3;
  const e = (x - f.x0) * 1e3, n = (y - f.y0) * 1e3;
  const U1 = Math.cos(rake) * f.slip, U2 = Math.sin(rake) * f.slip;
  const cd = Math.cos(dip), sd = Math.sin(dip);
  const d = depth + sd * W / 2;
  const ec = e + Math.cos(strike) * cd * W / 2;
  const nc = n - Math.sin(strike) * cd * W / 2;
  const X = Math.cos(strike) * nc + Math.sin(strike) * ec + L / 2;
  const Y = Math.sin(strike) * nc - Math.cos(strike) * ec + cd * W;
  const p = Y * cd + d * sd;
  const q = Y * sd - d * cd;
  const k12 = 1 - 2 * NU, EPS = 1e-6;

  const I5 = (xi, eta, R, db) => {
    if (cd > EPS) {
      if (xi === 0) return 0;
      const Xx = Math.sqrt(xi * xi + q * q);
      return k12 * 2 / cd * Math.atan((eta * (Xx + q * cd) + Xx * (R + Xx) * sd) / (xi * (R + Xx) * cd));
    }
    return -k12 * xi * sd / (R + db);
  };
  const I4 = (db, eta, R) => cd > EPS ? k12 / cd * (Math.log(R + db) - sd * Math.log(R + eta)) : -k12 * q / (R + db);
  const I3 = (eta, R) => {
    const yb = eta * cd + q * sd, db = eta * sd - q * cd;
    if (cd > EPS) return k12 * (yb / (cd * (R + db)) - Math.log(R + eta)) + sd / cd * I4(db, eta, R);
    return k12 / 2 * (eta / (R + db) + yb * q / ((R + db) ** 2) - Math.log(R + eta));
  };
  const I2 = (eta, R) => k12 * (-Math.log(R + eta)) - I3(eta, R);
  const I1 = (xi, eta, R) => {
    const db = eta * sd - q * cd;
    if (cd > EPS) return k12 * (-xi / (cd * (R + db))) - sd / cd * I5(xi, eta, R, db);
    return -k12 / 2 * xi * q / ((R + db) ** 2);
  };
  const at = (xi, eta, R) => (q !== 0 ? Math.atan(xi * eta / (q * R)) : 0);

  // Componentes en el sistema de la falla para strike-slip (ss) y dip-slip (ds)
  const f3 = (xi, eta) => {
    const R = Math.sqrt(xi * xi + eta * eta + q * q);
    const db = eta * sd - q * cd, yb = eta * cd + q * sd;
    const a = at(xi, eta, R);
    const uxs = xi * q / (R * (R + eta)) + I1(xi, eta, R) * sd + a;
    const uys = yb * q / (R * (R + eta)) + q * cd / (R + eta) + I2(eta, R) * sd;
    const uzs = db * q / (R * (R + eta)) + q * sd / (R + eta) + I4(db, eta, R) * sd;
    const uxd = q / R - I3(eta, R) * sd * cd;
    const uyd = yb * q / (R * (R + xi)) - I1(xi, eta, R) * sd * cd + cd * a;
    const uzd = db * q / (R * (R + xi)) - I5(xi, eta, R, db) * sd * cd + sd * a;
    return [uxs, uys, uzs, uxd, uyd, uzd];
  };
  const A = f3(X, p), B = f3(X, p - W), C = f3(X - L, p), D = f3(X - L, p - W);
  const ch = (k) => A[k] - B[k] - C[k] + D[k];
  const ux = -U1 / (2 * Math.PI) * ch(0) - U2 / (2 * Math.PI) * ch(3);
  const uy = -U1 / (2 * Math.PI) * ch(1) - U2 / (2 * Math.PI) * ch(4);
  const uz = -U1 / (2 * Math.PI) * ch(2) - U2 / (2 * Math.PI) * ch(5);
  const uE = Math.sin(strike) * ux - Math.cos(strike) * uy;
  const uN = Math.cos(strike) * ux + Math.sin(strike) * uy;
  return [uE * 1e3, uN * 1e3, uz * 1e3];
}

// Falla con deslizamiento que disminuye hacia los bordes (como en los sismos reales):
// se divide en nL × nW parches de Okada con deslizamiento parabólico (máximo al centro, ~0 en los bordes).
function okadaTaper(x, y, f, nL = 8, nW = 5) {
  const cd = Math.cos(f.dip * DEG), sd = Math.sin(f.dip * DEG), st = f.strike * DEG;
  const dl = f.L / nL, dw = f.W / nW, s = [0, 0, 0];
  for (let i = 0; i < nL; i++) for (let j = 0; j < nW; j++) {
    const a = (i + 0.5) / nL * 2 - 1, b = (j + 0.5) / nW * 2 - 1;
    const w = Math.max(0, 1 - a * a) * Math.max(0, 1 - b * b);
    const al = a * f.L / 2, aw = b * f.W / 2;            // a lo largo del rumbo y pendiente abajo (km)
    const cx = f.x0 + al * Math.sin(st) + aw * cd * Math.cos(st);
    const cy = f.y0 + al * Math.cos(st) - aw * cd * Math.sin(st);
    const u = okada(x, y, { x0: cx, y0: cy, depth: f.depth + aw * sd, strike: f.strike, dip: f.dip, L: dl, W: dw, rake: f.rake, slip: f.slip * w });
    s[0] += u[0]; s[1] += u[1]; s[2] += u[2];
  }
  return s;
}

// Ruido de valor (value noise) determinista para topografía y atmósfera
function hash2(i, j, seed) {
  let h = (i * 374761393 + j * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, seed) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j, seed), b = hash2(i + 1, j, seed), c = hash2(i, j + 1, seed), d = hash2(i + 1, j + 1, seed);
  return (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * 2 - 1;
}
// Ruido fractal (fBm). beta controla la "rugosidad": la turbulencia atmosférica sigue ~k^(-5/3)
function fbm(x, y, seed, oct = 5, gain = 0.5) {
  let s = 0, a = 1, f = 1, norm = 0;
  for (let o = 0; o < oct; o++) { s += a * vnoise(x * f, y * f, seed + o * 17); norm += a; a *= gain; f *= 2; }
  return s / norm;
}

// Topografías sintéticas (km sobre el nivel del mar)
function topoVolcano(x, y, x0, y0, hKm, rKm, baseKm = 1.5) {
  const r = Math.hypot(x - x0, y - y0);
  return baseKm + hKm * Math.exp(-Math.pow(r / rKm, 1.6)) + 0.12 * fbm(x / 6, y / 6, 11);
}
// Perfil andino típico de Chile central: costa → cordillera de la Costa → valle central → Andes
function topoAndes(x, y, coastX) {
  const d = x - coastX;
  if (d < 0) return 0;
  const costa = 0.7 * Math.exp(-(((d - 30) / 22) ** 2));
  const valle = 0.25 + 0.0015 * d;
  const andes = 4.2 / (1 + Math.exp(-(d - 150) / 18));
  return Math.max(costa + valle, 0) + andes + 0.25 * fbm(x / 25, y / 25, 23) * Math.min(1, d / 40);
}
function topoFlat(x, y, hKm) { return hKm + 0.05 * fbm(x / 8, y / 8, 31); }


// ---------- Ejemplos ----------
// Cada ejemplo define: extensión del mapa (km), longitud de onda típica del satélite (cm),
// topografía sintética (km), máscara de mar (sin datos) y un MODELO FÍSICO que entrega el
// desplazamiento 3D del suelo [Este, Norte, Vertical] en mm. El dLOS se calcula proyectando
// ese vector sobre la línea de vista del satélite (ver generateData).
const DEG = Math.PI / 180;
const S1 = 5.55, ALOS = 23.6; // Sentinel-1 (banda C) y ALOS/ALOS-2 (banda L), en cm

function thrust(trenchX, topKm, strike, dip, L, W, slip, y0 = 0) {
  // Falla inversa (subducción) definida desde su borde superior en la fosa
  const c = W / 2 * Math.cos(dip * DEG);
  return { x0: trenchX + c * Math.cos(strike * DEG), y0: y0 - c * Math.sin(strike * DEG), depth: topKm + W / 2 * Math.sin(dip * DEG), strike, dip, L, W, rake: 90, slip };
}
const ILLAPEL_FAULT = thrust(-130, 3, 4, 19, 200, 110, 4.0);
const MAULE_FAULT = thrust(-170, 4, 18, 18, 460, 145, 7.0, 20);
const coastLine = (c0, strike) => (y) => c0 + y * Math.tan(strike * DEG);
const ILLAPEL_COAST = coastLine(-50, 4), MAULE_COAST = coastLine(-60, 18);

const EXAMPLES = {
  volcano: {
    id: 'volcano', name: 'Ficticio: Volcán inflándose', type: 'Ficticio', pill: 'Ficticio · Mogi',
    extentKm: 24, lambdaCm: S1,
    desc: 'Cámara magmática a 4 km de profundidad que se infla (modelo de Mogi).',
    caption: 'Ejemplo ficticio con un modelo físico de Mogi: una cámara magmática esférica a 4 km de profundidad gana ~6 millones de m³ de magma. La superficie se eleva ~9 cm en el centro y además se mueve radialmente hacia afuera; por eso el patrón en LOS NO es simétrico: el flanco que mira al satélite se acerca más.',
    interp: 'Compara el dV estimado con el vertical real del modelo (inspector): el movimiento horizontal hace que un flanco parezca subir más que el otro. Las franjas concéntricas indican una fuente puntual profunda; cuanto más profunda, más anchas.',
    topo: (x, y) => topoVolcano(x, y, 0, 0, 1.8, 4.2),
    model: (x, y) => mogi(x, y, 0, 0, 4, 6e6),
  },
  subsidence: {
    id: 'subsidence', name: 'Ficticio: Subsidencia urbana (acuífero)', type: 'Ficticio', pill: 'Ficticio · compactación',
    extentKm: 30, lambdaCm: S1,
    desc: 'Compactación de un acuífero somero por bombeo de agua subterránea.',
    caption: 'Ejemplo ficticio: un acuífero a ~0.8 km de profundidad se compacta al extraer agua (modelo de núcleos de deformación tipo Geertsma). El suelo baja ~8 cm en un año y los bordes se mueven hacia el centro de la cubeta.',
    interp: 'La subsidencia por acuíferos suele ser ancha, de bordes suaves y con forma de la cuenca sedimentaria. Velocidades de centímetros por año son comunes en ciudades que sobreexplotan sus acuíferos.',
    topo: (x, y) => topoFlat(x, y, 0.55) + 0.25 * Math.max(0, fbm(x / 10, y / 10, 5)),
    model: (x, y) => compaction(x, y, 0, -1, 6.5, 3.8, 0.8, -4.0e6),
  },
  fault: {
    id: 'fault', height3d: 'uz', name: 'Ficticio: Terremoto en falla inversa ciega (Mw 6.5)', type: 'Ficticio', pill: 'Ficticio · Okada',
    extentKm: 60, lambdaCm: S1, gridN: 300,
    desc: 'Falla inversa cortical ciega (no llega a la superficie), modelo de Okada.',
    caption: 'Ejemplo ficticio con el modelo de Okada: falla inversa ciega de 24 × 14 km, rumbo N30°E, manteo 35° hacia el ESE, con borde superior a 2 km de profundidad. El deslizamiento es máximo al centro (1.5 m) y baja a cero hacia los bordes, como en sismos reales (promedio ~0.7 m, Mw ≈ 6.5). Así se ve un sismo inverso típico en InSAR: un lóbulo de alzamiento sobre el bloque colgante y otro menor de hundimiento al otro lado.',
    interp: 'El bloque colgante (al ESE, sobre la falla) se alza y forma el lóbulo con más franjas; al otro lado de la traza el suelo baja un poco. Como la falla no rompe la superficie, las franjas se aprietan pero no se cortan. El movimiento horizontal hace que dLOS cambie según la órbita: compara ascendente y descendente.',
    topo: (x, y) => 0.6 + 0.5 * Math.max(0, fbm(x / 12, y / 12, 41)) + 0.15 * fbm(x / 3, y / 3, 43),
    model: (x, y) => okadaTaper(x, y, { x0: 0, y0: 0, depth: 2 + 7 * Math.sin(35 * DEG), strike: 30, dip: 35, L: 24, W: 14, rake: 90, slip: 1.5 }),
  },

  // ---------- Didácticos: varios cambios de nivel (solo movimiento vertical) ----------
  escalones: {
    id: 'escalones', noDecor: true, name: 'Didáctico: Escalones de alzamiento (terrazas)', type: 'Didáctico', pill: 'Didáctico',
    extentKm: 20, lambdaCm: S1,
    desc: 'Cinco escalones verticales seguidos: cada uno avanza los colores la misma cantidad.',
    caption: 'Ejemplo didáctico (solo movimiento vertical): el terreno sube en 5 escalones de 20 mm de oeste a este. En la fase envuelta los colores avanzan en el mismo orden en cada escalón; cuando el lila pasa a rojo se completó una franja.',
    interp: 'Cada escalón suma la misma altura, así que el color avanza siempre la misma cantidad por la paleta. Cuando el acumulado supera una franja, el lila salta a rojo: eso NO es una bajada, es una vuelta completa de fase.',
    topo: (x, y) => topoFlat(x, y, 0.4),
    model: (x, y) => { let h = -50; for (let k = 1; k <= 5; k++) h += 20 * (0.5 + 0.5 * Math.tanh((x / 20 + 0.5 - k / 6) * 80)); return [0, 0, h]; },
  },
  rampa: {
    id: 'rampa', noDecor: true, name: 'Didáctico: Rampa que sube (basculamiento)', type: 'Didáctico', pill: 'Didáctico',
    extentKm: 20, lambdaCm: S1,
    desc: 'El terreno se inclina suavemente: bandas de color paralelas y regulares.',
    caption: 'Ejemplo didáctico: basculamiento vertical de -100 a +100 mm de oeste a este. Produce bandas paralelas e igualmente espaciadas: cada banda completa (rojo → amarillo → verde → cian → azul → lila) es una franja.',
    interp: 'Cuenta las bandas: número de franjas × λ/2 = diferencia total en LOS. Si el terreno se inclinara al revés, los colores avanzarían en el sentido contrario.',
    topo: (x, y) => topoFlat(x, y, 0.4),
    model: (x, y) => [0, 0, 10 * x],
  },
  rampa_baja: {
    id: 'rampa_baja', noDecor: true, name: 'Didáctico: Rampa que desciende (basculamiento inverso)', type: 'Didáctico', pill: 'Didáctico',
    extentKm: 20, lambdaCm: S1,
    desc: 'La misma rampa pero bajando de oeste a este: los colores avanzan en sentido contrario.',
    caption: 'Ejemplo didáctico: basculamiento vertical de +100 a -100 mm de oeste a este (el terreno desciende hacia el este). Compáralo con la rampa que sube: las bandas son iguales, pero de oeste a este los colores recorren la paleta al revés (lila → azul → cian → verde → amarillo → rojo).',
    interp: 'El espaciado de las franjas dice cuánto cambia la altura; el ORDEN de los colores dice si sube o baja. Por eso un interferograma sin barra de color no permite saber el signo.',
    topo: (x, y) => topoFlat(x, y, 0.4),
    model: (x, y) => [0, 0, -10 * x],
  },
  rampa_mixta: {
    id: 'rampa_mixta', noDecor: true, name: 'Didáctico: Sube y baja en el mismo ejemplo', type: 'Didáctico', pill: 'Didáctico',
    extentKm: 20, lambdaCm: S1,
    desc: 'Dos basculamientos juntos: el terreno sube hasta una cresta central y luego desciende.',
    caption: 'Ejemplo didáctico: de oeste al centro el terreno sube (0 → +100 mm) y del centro al este baja (+100 → 0 mm), como un bloque basculado a ambos lados de una cresta. En la mitad oeste los colores avanzan en un sentido y en la mitad este en el contrario; en la cresta la secuencia se "da vuelta".',
    interp: 'Busca la línea donde las bandas cambian de sentido: ahí está el punto más alto. Recorre el perfil: en la fase envuelta los saltos de lila a rojo aparecen a la izquierda y los de rojo a lila a la derecha.',
    topo: (x, y) => topoFlat(x, y, 0.4),
    model: (x, y) => [0, 0, 100 - 10 * Math.abs(x)],
  },
  ondulacion: {
    id: 'ondulacion', noDecor: true, name: 'Didáctico: Alzamientos y subsidencias alternados', type: 'Didáctico', pill: 'Didáctico',
    extentKm: 20, lambdaCm: S1,
    desc: 'Crestas que suben y valles que bajan, uno tras otro (como pliegues activos).',
    caption: 'Ejemplo didáctico: zonas que se alzan y se hunden alternadamente. En la fase envuelta los colores avanzan en un sentido al subir y en el sentido contrario al bajar.',
    interp: 'rojo → amarillo → verde… indica que sube; …verde → amarillo → rojo indica que baja. En 3D lo ves como crestas y valles.',
    topo: (x, y) => topoFlat(x, y, 0.4),
    model: (x, y) => [0, 0, 50 * Math.sin((x / 20 + 0.5) * Math.PI * 5) * (0.75 + 0.25 * Math.cos((y / 20 + 0.5) * Math.PI * 1.2))],
  },
  domos: {
    id: 'domos', noDecor: true, name: 'Didáctico: Tres domos de distinta altura', type: 'Didáctico', pill: 'Didáctico · Mogi',
    extentKm: 30, lambdaCm: S1,
    desc: 'Tres fuentes de Mogi a la misma profundidad con distinto volumen: 1.5, 4.5 y 9 cm de alzamiento.',
    caption: 'Ejemplo didáctico: tres cámaras a 2.5 km de profundidad con distinto cambio de volumen. El pequeño casi no completa una franja; el grande completa varias (varios saltos de lila a rojo).',
    interp: 'El número de anillos de color crece con el alzamiento, no con el tamaño del patrón (que depende de la profundidad). Así se lee la magnitud en un interferograma: contando franjas.',
    topo: (x, y) => topoFlat(x, y, 0.4),
    model: (x, y) => {
      const k = Math.PI * 6.25e6 / 0.75; // ΔV para 1 m de alzamiento a 2.5 km
      const a = mogi(x, y, -9, 0, 2.5, 0.015 * k), b = mogi(x, y, 0, 0, 2.5, 0.045 * k), c = mogi(x, y, 9, 0, 2.5, 0.09 * k);
      return [a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]];
    },
  },

  // ---------- Reales simplificados: Chile ----------
  laguna_maule: {
    id: 'laguna_maule', name: 'Real simplificado: Laguna del Maule (Chile)', type: 'Real simplificado', pill: 'Real Chile · Mogi',
    extentKm: 50, lambdaCm: S1,
    geo: [-36.08, -70.53], lugares: [[-36.03, -70.48, 'Laguna del Maule'], [-36.08, -70.53, 'Centro del alzamiento'], [-35.98, -70.39, 'Paso Pehuenche'], [-36.25, -70.30, 'ARGENTINA'], [-36.25, -70.75, 'CHILE']],
    desc: 'Uno de los alzamientos volcánicos más rápidos del mundo: ~25 cm/año desde 2007.',
    caption: 'Real simplificado: Laguna del Maule (Región del Maule). InSAR ha medido alzamientos de ~20–25 cm/año desde 2007, atribuidos a la intrusión de magma a ~5 km de profundidad. Aquí: fuente de Mogi a 5 km con ~0.026 km³ en un año. Valores aproximados; no es producto oficial.',
    interp: 'Un alzamiento de 25 cm en banda C produce ~9 franjas: por eso Laguna del Maule se ve como un "ojo de buey" de muchos anillos. Es un caso de estudio mundial de un sistema riolítico en inflación.',
    topo: (x, y) => 2.3 + 0.9 * Math.max(0, fbm(x / 14, y / 14, 61)) + 0.2 * fbm(x / 4, y / 4, 62) - 0.15 * Math.exp(-((x + 3) ** 2 + (y - 2) ** 2) / 20),
    model: (x, y) => mogi(x, y, 0, 0, 5, 2.6e7),
  },
  lazufre: {
    id: 'lazufre', name: 'Real simplificado: Lazufre (Lastarria–Cordón del Azufre, Chile)', type: 'Real simplificado', pill: 'Real Chile · Mogi',
    extentKm: 100, lambdaCm: S1,
    geo: [-25.25, -68.50], lugares: [[-25.168, -68.507, 'Volcán Lastarria'], [-25.33, -68.52, 'Cordón del Azufre'], [-25.25, -68.50, 'Centro del alzamiento'], [-25.30, -68.20, 'ARGENTINA'], [-25.30, -68.85, 'CHILE']],
    desc: 'Alzamiento muy amplio (~45 km) descubierto con InSAR a fines de los 90.',
    caption: 'Real simplificado: Lazufre (frontera Chile–Argentina). Se eleva ~3 cm/año sobre un área de ~45 km por una fuente profunda (~10–15 km). Aquí: 4 años acumulados (~12 cm) con Mogi a 12 km, más una pequeña fuente somera bajo el volcán Lastarria. Valores aproximados; no es producto oficial.',
    interp: 'Fíjate en lo ANCHO del patrón y lo separadas que están las franjas: fuente profunda = deformación suave y extensa. La señal pequeña de Lastarria (somera) es estrecha: profundidad y ancho del patrón van de la mano.',
    topo: (x, y) => topoVolcano(x, y, -0.7, 9, 1.9, 5, 3.8) + 0.5 * Math.max(0, fbm(x / 20, y / 20, 71)),
    model: (x, y) => { const a = mogi(x, y, 0, 0, 12, 7.2e7), b = mogi(x, y, -0.7, 9, 1.0, 2e5); return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
  },
  cordon_caulle: {
    id: 'cordon_caulle', name: 'Real simplificado: Cordón Caulle, erupción 2011 (Chile)', type: 'Real simplificado', pill: 'Real Chile · Mogi',
    extentKm: 50, lambdaCm: S1,
    geo: [-40.52, -72.15], lugares: [[-40.59, -72.12, 'Volcán Puyehue'], [-40.52, -72.17, 'Fisura 2011 (Cordón Caulle)'], [-40.68, -72.40, 'Lago Puyehue'], [-40.40, -71.90, 'ARGENTINA']],
    desc: 'Deflación durante la erupción riolítica de 2011–2012.',
    caption: 'Real simplificado: Cordón Caulle (Región de Los Ríos). Durante la erupción de 2011–2012 el reservorio perdió volumen y la superficie se hundió del orden de decenas de cm. Aquí: Mogi a 5 km con -0.02 km³ (~19 cm de subsidencia). Valores aproximados; no es producto oficial.',
    interp: 'Al salir el magma la superficie baja: las franjas son concéntricas como en una inflación, pero avanzan en sentido contrario (mira el perfil). El signo de la deformación se lee en el sentido en que cambian los colores.',
    topo: (x, y) => { const u = (x * 0.8 + y * 0.6), v = (-x * 0.6 + y * 0.8); return 1.2 + 0.9 * Math.exp(-(v * v) / 30 - (u * u) / 300) + 0.2 * fbm(x / 6, y / 6, 81); },
    model: (x, y) => mogi(x, y, 0, 0, 5, -2e7),
  },
  calbuco: {
    id: 'calbuco', name: 'Real simplificado: Volcán Calbuco, erupción 2015 (Chile)', type: 'Real simplificado', pill: 'Real Chile · Mogi',
    extentKm: 50, lambdaCm: S1,
    geo: [-41.33, -72.61], lugares: [[-41.33, -72.618, 'Volcán Calbuco'], [-41.18, -72.78, 'Lago Llanquihue'], [-41.29, -72.38, 'Ensenada'], [-41.47, -72.53, 'Lago Chapo']],
    desc: 'Deflación co-eruptiva de una cámara profunda en abril de 2015.',
    caption: 'Real simplificado: Calbuco (Región de Los Lagos). Durante la erupción de abril de 2015 InSAR registró subsidencia de varios centímetros por el vaciamiento de un reservorio a ~8–10 km. Aquí: Mogi a 9 km con -0.04 km³ (~12 cm). Por eso el 3D en modo dV muestra una cubeta: es el suelo que BAJÓ unos cm, no la forma del volcán. Para ver el volcán y los lagos (Llanquihue al noroeste, Chapo al sureste) usa «Altura 3D: topografía», que es el relieve real; los lagos quedan en gris porque el agua no da datos InSAR. En la realidad, el bosque de sus laderas también baja mucho la coherencia en banda C. Valores aproximados; no es producto oficial.',
    interp: 'Fuente profunda = patrón ancho y suave aunque el volcán sea un cono estrecho. Activa "Altura 3D: topografía" para ver el cono con la deformación drapeada encima.',
    topo: (x, y) => topoVolcano(x, y, 0, 0, 1.6, 5, 0.25),
    model: (x, y) => mogi(x, y, 0, 0, 9, -4.07e7),
  },
  illapel: {
    id: 'illapel', height3d: 'uz', name: 'Real simplificado: Terremoto de Illapel 2015, Mw 8.3 (Chile)', type: 'Real simplificado', pill: 'Real Chile · Okada',
    extentKm: 200, x0Km: 58, lambdaCm: ALOS, coastX: ILLAPEL_COAST, gridN: 320,
    geo: [-31.60, -71.02], lugares: [[-31.63, -71.17, 'Illapel'], [-31.78, -70.97, 'Salamanca'], [-31.18, -71.00, 'Combarbalá'], [-32.00, -70.75, 'Petorca'], [-31.40, -71.46, 'Canela (costa)'], [-31.50, -70.25, 'ARGENTINA →']],
    desc: 'Megaterremoto de subducción: la costa se movió ~1.5 m al oeste.',
    caption: 'Real simplificado: terremoto de Illapel (16-09-2015, Mw 8.3). Modelo de Okada: falla de subducción de 200 × 110 km, manteo 19°, 4 m de deslizamiento inverso. Norte arriba. La ventana empieza en la costa (borde izquierdo) y se adentra 200 km hacia la cordillera; la fosa queda 80 km mar adentro. Banda L (ALOS-2). Valores aproximados; no es producto oficial.',
    interp: 'Cerca de la costa domina el movimiento horizontal hacia el oeste (~1.5 m): en órbita ascendente el satélite mira desde el oeste y "ve" ese movimiento como un gran acercamiento. Cambia a órbita descendente: el mismo terremoto produce un interferograma muy distinto.',
    topo: (x, y) => topoAndes(x, y, ILLAPEL_COAST(y)),
    model: (x, y) => okada(x, y, ILLAPEL_FAULT),
  },
  maule2010: {
    id: 'maule2010', height3d: 'uz', name: 'Real simplificado: Terremoto del Maule 2010, Mw 8.8 (Chile)', type: 'Real simplificado', pill: 'Real Chile · Okada',
    extentKm: 260, x0Km: 140, lambdaCm: ALOS, coastX: MAULE_COAST, gridN: 320,
    geo: [-35.90, -71.75], lugares: [[-35.43, -71.66, 'Talca'], [-35.85, -71.59, 'Linares'], [-34.98, -71.24, 'Curicó'], [-36.06, -70.50, 'Laguna del Maule'], [-35.47, -69.58, 'Malargüe (Arg.)'], [-36.42, -71.95, 'Parral'], [-35.33, -70.38, 'frontera']],
    desc: 'El 27-F: ruptura de ~460 km; alzamiento costero y subsidencia hacia el interior.',
    caption: 'Real simplificado: terremoto del Maule (27-02-2010, Mw 8.8). Modelo de Okada: falla de 460 × 145 km con rumbo N18°E, manteo 18° y 7 m de deslizamiento medio. Banda L (ALOS/PALSAR), como los interferogramas usados en los estudios del 27-F. La costa se alza y el interior se hunde. Valores aproximados; no es producto oficial.',
    interp: 'Sigue el perfil de oeste a este: la línea de alzamiento cero separa la costa que sube del valle que baja, como se observó en Arauco (alzamiento) y en zonas costeras al norte (subsidencia). Las decenas de franjas reflejan metros de desplazamiento.',
    topo: (x, y) => topoAndes(x, y, MAULE_COAST(y)),
    model: (x, y) => okada(x, y, MAULE_FAULT),
  },
  atacama: {
    id: 'atacama', name: 'Real simplificado: Salar de Atacama, subsidencia (Chile)', type: 'Real simplificado', pill: 'Real Chile · compactación',
    extentKm: 60, lambdaCm: S1,
    geo: [-23.58, -68.35], lugares: [[-23.58, -68.38, 'Extracción de salmuera (aprox.)'], [-23.68, -68.07, 'Peine'], [-23.45, -68.32, 'Núcleo de halita'], [-23.80, -68.55, 'Cordillera de Domeyko']],
    desc: 'Subsidencia lenta en el núcleo del salar asociada a extracción de fluidos.',
    caption: 'Real simplificado: Salar de Atacama (Región de Antofagasta), centro 23,58° S, 68,35° O. Estudios InSAR reportan subsidencia de ~1–2 cm/año en el núcleo de halita del sur del salar, donde se bombea salmuera para producir litio. Aquí: 2 años, con una zona de compactación grande (pozos del sector oeste-centro) y otra menor al sur, a ~0,8 km de profundidad. Ubicación y magnitudes aproximadas.',
    interp: 'Deformaciones pequeñas (pocos cm) producen pocas franjas: aquí el ruido atmosférico pesa mucho. Prueba subir el ruido: en casos reales se promedian muchos interferogramas (series de tiempo) para separar la señal.',
    topo: (x, y) => 2.3 + 0.02 * fbm(x / 5, y / 5, 91) + 1.5 / (1 + Math.exp(-(x - 22) / 3)) + 0.6 / (1 + Math.exp((x + 24) / 3)),
    model: (x, y) => { const a = compaction(x, y, -3, 0, 7, 5, 0.8, -1.6e6), b = compaction(x, y, 3, -9, 4, 3, 0.8, -4e5); return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
  },

  // ---------- Otros ----------
  real: {
    id: 'real', name: 'Real simplificado: Volcán La Cumbre, Galápagos (2020)', type: 'Real simplificado', pill: 'Real simplificado',
    extentKm: 30, lambdaCm: S1,
    geo: [-0.37, -91.55], lugares: [[-0.37, -91.55, 'Caldera de La Cumbre'], [-0.30, -91.42, 'Isla Fernandina (costa NE)']],
    desc: 'Erupción de enero de 2020 en Isla Fernandina: subsidencia de la caldera y alzamiento por un dique.',
    caption: 'Real simplificado inspirado en observaciones Sentinel-1 de la erupción de La Cumbre (Fernandina, 2020): la caldera se hundió por deflación de un reservorio somero (~2 km) y un flanco se alzó por la intrusión de un dique. Valores aproximados; no es producto oficial.',
    interp: 'Dos fuentes de distinto signo y profundidad: la deflación somera produce franjas concentradas en la caldera; el dique, un lóbulo de alzamiento estrecho en el flanco.',
    topo: (x, y) => { const r = Math.hypot(x, y); return topoVolcano(x, y, 0, 0, 1.4, 7, 0) - 0.9 * Math.exp(-Math.pow(r / 2.6, 4)); },
    model: (x, y) => { const a = mogi(x, y, 0, 0, 2.2, -2.5e6), b = mogi(x, y, 4.5, -2, 1.6, 6e5); return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
  },
};

const PALETTES = {
  bwr: { name: 'Azul - Blanco - Rojo', stops: [[0,[33,102,172]],[0.25,[103,169,207]],[0.5,[247,247,247]],[0.75,[239,138,98]],[1,[178,24,43]]] },
  rwb: { name: 'Rojo - Blanco - Azul', stops: [[0,[178,24,43]],[0.25,[239,138,98]],[0.5,[247,247,247]],[0.75,[103,169,207]],[1,[33,102,172]]] },
  rwr: { name: 'Rojo - Blanco - Rojo', stops: [[0,[178,24,43]],[0.5,[255,250,250]],[1,[178,24,43]]] },
  viridis: { name: 'Viridis', stops: [[0,[68,1,84]],[0.25,[59,82,139]],[0.5,[33,145,140]],[0.75,[94,201,98]],[1,[253,231,37]]] },
  turbo: { name: 'Turbo (alto contraste)', stops: [[0,[48,18,59]],[0.2,[50,100,200]],[0.4,[60,180,160]],[0.6,[200,220,60]],[0.8,[250,120,40]],[1,[120,0,0]]] },
};

const WRAP_PALETTES = {
  cyclic: { name: 'Cíclico arcoíris (clásico)' },
  cyclic2: { name: 'Cíclico azul-magenta-amarillo' },
};

const STATE = {
  example: 'volcano',
  view2d: 'wrapped',
  view3d: 'wrapped',
  lambdaCm: 5.55,
  incidenceDeg: 39,
  scale: 1.0,
  noise: 0.1,
  fringe: 0.9,
  anim: false,
  animT: 1,
  animDir: -1,
  gridN: 240,
  orbit: 'asc',
  height3d: 'dv',
  sat3d: false, sat3dOp: 0.6,
  invert: false,
  base: null,
  data: null,
  hover: null,
  palette: 'insar',
  wrapPalette: 'cyclic',
  autoScale: true,
  colorMin: -30,
  colorMax: 30,
  custom: { type: 'gaussian', amp: 25, x: 50, y: 50, sigma: 15, az: 0, sign: 1 },
};

const dom = {};
function byId(id) { return document.getElementById(id); }

function wrapPhase(rad) {
  // wrap to [-pi, pi]
  let p = ((rad + Math.PI) % (2 * Math.PI));
  if (p < 0) p += 2 * Math.PI;
  return p - Math.PI;
}

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function makeNoise(seed) {
  // simple deterministic pseudo-noise
  let s = seed >>> 0;
  return () => { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; };
}

// Vector unitario de línea de vista (suelo → satélite) en coordenadas [Este, Norte, Arriba].
// Satélite de mirada a la derecha. Rumbo de vuelo típico de Sentinel-1/ALOS: ascendente ≈ -12°, descendente ≈ 192°.
function losVector() {
  const th = STATE.incidenceDeg * DEG;
  const hd = (STATE.orbit === 'desc' ? 192 : -12) * DEG;
  return [-Math.cos(hd) * Math.sin(th), Math.sin(hd) * Math.sin(th), Math.cos(th)];
}

// ---------- Relieve REAL de los ejemplos "real simplificado" ----------
// datos-reales/imagenes/laboratorio/<id>.dem.js (herramientas/relieve_laboratorio.py):
// alturas reales (m) y máscara de agua (lagos y mar) en la misma ventana del ejemplo.
// Si el archivo no existe, se usa el relieve sintético de ex.topo.
const RELIEVE = {};
window.registrarRelieveLab = function (id, o) {
  const b64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const n = o.n, alt = new Int16Array(b64(o.alt).buffer), bits = b64(o.agua);
  const agua = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) agua[i] = (bits[i >> 3] >> (7 - (i & 7))) & 1;
  RELIEVE[id] = { n, km: o.km, x0: o.x0 || 0, alt, agua, fuente: o.fuente || '' };
  if (STATE.example === id) { STATE.base = null; ThreeView.refMax = 0; fullRefresh(); }
};
function cargarRelieve(id) {
  const ex = EXAMPLES[id];
  if (!ex || !ex.geo || RELIEVE[id] !== undefined) return;
  RELIEVE[id] = null; // pedido
  const s = document.createElement('script');
  s.src = 'datos-reales/imagenes/laboratorio/' + id + '.dem.js';
  s.onerror = () => { RELIEVE[id] = false; };
  document.head.appendChild(s);
}
// altura (km) y agua (0/1) del relieve real en (x, y) km; null si no hay relieve real
function relieveEn(R, x, y) {
  const f = (R.n - 1) / R.km;
  const u = clamp((x - (R.x0 - R.km / 2)) * f, 0, R.n - 1), v = clamp((R.km / 2 - y) * f, 0, R.n - 1);
  const i0 = Math.min(Math.floor(u), R.n - 2), j0 = Math.min(Math.floor(v), R.n - 2), fx = u - i0, fy = v - j0, n = R.n;
  const a = R.alt, k = j0 * n + i0;
  const h = (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + n] * (1 - fx) + a[k + n + 1] * fx) * fy;
  return [h / 1000, R.agua[Math.round(v) * n + Math.round(u)]];
}

// Calcula (y guarda) el modelo físico del ejemplo: no cambia al mover la geometría o la animación.
function buildBase() {
  const ex = EXAMPLES[STATE.example];
  const N = STATE.gridN, E = ex.extentKm;
  const REL = RELIEVE[ex.id] || null;
  const key = `${ex.id}|${N}|${ex.id === 'custom' ? JSON.stringify(STATE.custom) : ''}|${REL ? 'dem' : ''}`;
  if (STATE.base && STATE.base.key === key) return STATE.base;
  const ue = new Float32Array(N * N), un = new Float32Array(N * N), uz = new Float32Array(N * N);
  const topo = new Float32Array(N * N), valid = new Uint8Array(N * N), atm = new Float32Array(N * N), white = new Float32Array(N * N);
  const rand = makeNoise(7 + ex.id.length * 131);
  for (let j = 0; j < N; j++) {
    const y = E / 2 - (j / (N - 1)) * E;
    for (let i = 0; i < N; i++) {
      const x = (ex.x0Km || 0) - E / 2 + (i / (N - 1)) * E;   // x0Km: centra la ventana en tierra
      const idx = j * N + i;
      let sea = ex.coastX && x < ex.coastX(y);
      if (REL) {
        // relieve y agua reales: los lagos y el mar no tienen datos InSAR (el agua no conserva la fase)
        const [h, agua] = relieveEn(REL, x, y);
        sea = sea || !!agua;
        topo[idx] = Math.max(h, 0); // en un lago queda la altura de su superficie
      } else topo[idx] = sea ? 0 : Math.max(ex.topo(x, y), 0);
      valid[idx] = sea ? 0 : 1;
      // El fondo marino también se deforma (no hay datos InSAR ahí, pero sí movimiento real)
      { const u = ex.model(x, y); ue[idx] = u[0]; un[idx] = u[1]; uz[idx] = u[2]; }
      // Turbulencia atmosférica: campo fractal con escalas de ~3 a ~25 km
      atm[idx] = fbm(x / 25, y / 25, 101, 5, 0.6) * 1.6;
      white[idx] = (rand() + rand() + rand() - 1.5);
    }
  }
  STATE.base = { key, N, E, ue, un, uz, topo, valid, atm, white };
  return STATE.base;
}

function generateData() {
  const ex = EXAMPLES[STATE.example];
  const B = buildBase();
  const N = B.N;
  const disp = new Float32Array(N * N), unw = new Float32Array(N * N), wrap = new Float32Array(N * N), amp = new Float32Array(N * N);
  const uzT = new Float32Array(N * N), ueT = new Float32Array(N * N), unT = new Float32Array(N * N);
  const L = losVector();
  const lambdaMm = STATE.lambdaCm * 10;
  const k = STATE.animT * STATE.scale * (STATE.invert ? -1 : 1);
  let tMean = 0, nv = 0;
  for (let i = 0; i < N * N; i++) if (B.valid[i]) { tMean += B.topo[i]; nv++; }
  tMean /= Math.max(nv, 1);
  let minD = Infinity, maxD = -Infinity;
  const dx = B.E / (N - 1);
  const rand = makeNoise(99);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const idx = j * N + i;
      if (!B.valid[idx]) { amp[idx] = 0.06 + 0.04 * rand(); uzT[idx] = B.uz[idx] * k; ueT[idx] = B.ue[idx] * k; unT[idx] = B.un[idx] * k; continue; }
      const e = B.ue[idx] * k, n = B.un[idx] * k, u = B.uz[idx] * k;
      uzT[idx] = u; ueT[idx] = e; unT[idx] = n;
      let d = e * L[0] + n * L[1] + u * L[2]; // proyección en la línea de vista
      // Atmósfera: turbulenta (~k^-5/3) + estratificada (proporcional a la altura del terreno)
      const turb = B.atm[idx] * 18 * STATE.noise;
      const strat = -10 * STATE.noise * (B.topo[idx] - tMean);
      d += turb + strat + B.white[idx] * 2 * STATE.noise;
      disp[idx] = d;
      const phi = 4 * Math.PI * d / lambdaMm;
      unw[idx] = phi; wrap[idx] = wrapPhase(phi);
      if (d < minD) minD = d; if (d > maxD) maxD = d;
      // Amplitud SAR: laderas que miran al satélite brillan más (foreshortening); speckle multiplicativo
      const iL = Math.max(i - 1, 0), iR = Math.min(i + 1, N - 1), jU = Math.max(j - 1, 0), jD = Math.min(j + 1, N - 1);
      const gx = (B.topo[j * N + iR] - B.topo[j * N + iL]) / (dx * (iR - iL));
      const gy = (B.topo[jU * N + i] - B.topo[jD * N + i]) / (dx * (jD - jU));
      const facing = -(gx * L[0] + gy * L[1]) * 6;
      amp[idx] = clamp((0.5 + facing) * (0.75 + 0.5 * rand()), 0.05, 1);
    }
  }
  if (!isFinite(minD)) { minD = -1; maxD = 1; }
  // Decorrelación: donde la deformación cambia más de ~0.7π por píxel (p. ej. junto a la traza de una falla),
  // la fase se vuelve ruido y no se puede desenvolver. Los productos reales enmascaran esas zonas.
  // Ojo: la grilla de la app es gruesa (hasta ~1.3 km por píxel); un producto real tiene ~0.1 km por píxel.
  // La decorrelación se decide con el gradiente por píxel REAL; donde solo la pantalla no alcanza a
  // mostrar las franjas (aliasing), se marca aparte para no inventar ruido que no existe.
  const decor = new Uint8Array(N * N), alias = new Uint8Array(N * N);
  const realPx = 0.1, toReal = realPx / dx;
  if (!ex.noDecor) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const idx = j * N + i;
      if (!B.valid[idx]) continue;
      let g = 0;
      if (i + 1 < N && B.valid[idx + 1]) g = Math.max(g, Math.abs(unw[idx + 1] - unw[idx]));
      if (i > 0 && B.valid[idx - 1]) g = Math.max(g, Math.abs(unw[idx] - unw[idx - 1]));
      if (j + 1 < N && B.valid[idx + N]) g = Math.max(g, Math.abs(unw[idx + N] - unw[idx]));
      if (j > 0 && B.valid[idx - N]) g = Math.max(g, Math.abs(unw[idx] - unw[idx - N]));
      if (g * toReal > 0.7 * Math.PI) { decor[idx] = 1; wrap[idx] = (rand() * 2 - 1) * Math.PI; }
      else if (g > 0.7 * Math.PI) alias[idx] = 1;
    }
  }
  STATE.data = { N, disp, unw, wrap, amp, uz: uzT, ue: ueT, un: unT, L, valid: B.valid, decor, alias, topo: B.topo, minD, maxD, example: ex, extentKm: B.E };
}

function fmt(v, digits = 2) { return Number(v).toFixed(digits); }

function getBandName(cm) {
  if (cm <= 4) return 'banda X: TerraSAR-X, COSMO-SkyMed';
  if (cm <= 7.5) return 'banda C: Sentinel-1';
  if (cm <= 15) return 'banda S: NISAR';
  return 'banda L: ALOS-2, NISAR';
}

function setWaveReading() {
  const lambdaCm = Number(dom.waveLambda.value);
  const shiftMm = Number(dom.waveShift.value);
  const lambdaM = lambdaCm / 100;
  const shiftM = shiftMm / 1000;
  const dphi = 4 * Math.PI * shiftM / lambdaM;
  const cycles = dphi / (2 * Math.PI);
  dom.waveLambdaOut.textContent = `${fmt(lambdaCm / 10, 2)} cm`;
  dom.waveAmpOut.textContent = dom.waveAmp.value;
  dom.waveShiftOut.textContent = `${shiftMm} mm`;
  const dir = shiftMm > 0 ? 'acercamiento al satélite (rango disminuye)' : shiftMm < 0 ? 'alejamiento del satélite (rango aumenta)' : 'sin cambio LOS';
  dom.waveReading.textContent = `Con λ = ${fmt(lambdaCm / 10, 2)} cm y dLOS = ${shiftMm} mm (${dir}), Δφ = 4π/λ · dLOS = ${fmt(dphi, 2)} rad (${fmt(cycles, 2)} ciclos).`;
}

function drawWaves() {
  const c = dom.waveCanvas;
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H);

  // background
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#f3f8fc');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const pad = 45;
  const mid = H * 0.52;
  const lambdaCm = Number(dom.waveLambda.value);
  const amp = Number(dom.waveAmp.value);
  const shiftMm = Number(dom.waveShift.value);
  const lambdaPx = lambdaCm * 5.2;
  const lambdaM = lambdaCm / 100;
  const dphi = 4 * Math.PI * (shiftMm / 1000) / lambdaM;
  const shiftPx = (dphi / (2 * Math.PI)) * lambdaPx;

  // grid
  ctx.strokeStyle = 'rgba(31,41,51,0.08)';
  ctx.lineWidth = 1;
  for (let x = pad; x < W - pad; x += 60) { ctx.beginPath(); ctx.moveTo(x, 30); ctx.lineTo(x, H - 30); ctx.stroke(); }
  for (let y = 30; y < H - 30; y += 50) { ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke(); }

  // axis
  ctx.strokeStyle = 'rgba(31,41,51,0.35)';
  ctx.beginPath(); ctx.moveTo(pad, mid); ctx.lineTo(W - pad, mid); ctx.stroke();

  function drawSine(color, phasePx, width, dash=[]) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
    ctx.beginPath();
    for (let x = pad; x <= W - pad; x++) {
      const t = (x - pad + phasePx) / lambdaPx * Math.PI * 2;
      const y = mid - Math.sin(t) * amp * 2.2;
      if (x === pad) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawSine('#2563eb', 0, 3);
  drawSine('#dc2626', -shiftPx, 3);

  // phase difference markers at a crest
  const x0 = pad + lambdaPx * 1.25;
  const x1 = x0 + shiftPx;
  const yMark = mid - amp * 2.2 - 22;
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, mid - amp * 2.2); ctx.lineTo(x0, yMark); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, mid - amp * 2.2 - Math.sin((x1-x0)/lambdaPx*Math.PI*2)*0); ctx.lineTo(x1, yMark); ctx.stroke();
  // better marker at same y level
  ctx.beginPath(); ctx.moveTo(x0, yMark); ctx.lineTo(x1, yMark); ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.moveTo(x0, yMark); ctx.lineTo(x0+6, yMark-4); ctx.lineTo(x0+6, yMark+4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x1, yMark); ctx.lineTo(x1-6, yMark-4); ctx.lineTo(x1-6, yMark+4); ctx.fill();
  ctx.font = '14px "Noto Sans", "Segoe UI", Arial, sans-serif';
  ctx.fillText(`Δφ = ${fmt(dphi, 2)} rad`, Math.min(x1 + 8, W - 160), yMark + 4);

  // labels
  ctx.fillStyle = '#52606d'; ctx.font = '13px "Noto Sans", "Segoe UI", Arial, sans-serif';
  ctx.fillText('Distancia / tiempo', W - 150, H - 12);
  ctx.save(); ctx.translate(16, mid + 40); ctx.rotate(-Math.PI/2); ctx.fillText('Amplitud', 0, 0); ctx.restore();
}

// ---------- Color maps ----------
function hslToRgb(h, s, l) {
  // h 0..360, s/l 0..1
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r=0,g=0,b=0;
  if (h < 60) { r=c; g=x; }
  else if (h < 120) { r=x; g=c; }
  else if (h < 180) { g=c; b=x; }
  else if (h < 240) { g=x; b=c; }
  else if (h < 300) { r=x; b=c; }
  else { r=c; b=x; }
  return [Math.round((r+m)*255), Math.round((g+m)*255), Math.round((b+m)*255)];
}

function paletteStops(name) {
  return (PALETTES[name] || PALETTES.viridis).stops;
}

function mapStops(t, stops) {
  t = clamp(t, 0, 1);
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i], [t1, c1] = stops[i + 1];
    if (t >= t0 && t <= t1) {
      const f = (t1 === t0) ? 0 : (t - t0) / (t1 - t0);
      return [Math.round(lerp(c0[0], c1[0], f)), Math.round(lerp(c0[1], c1[1], f)), Math.round(lerp(c0[2], c1[2], f)), 255];
    }
  }
  const last = stops[stops.length - 1][1];
  return [last[0], last[1], last[2], 255];
}

function wrapColor(phase, alpha = 1) {
  const t = (phase + Math.PI) / (2 * Math.PI); // 0..1
  let rgb;
  if (STATE.wrapPalette === 'cyclic2') {
    // blue-magenta-yellow-cyan
    const h = 240 + 360 * t;
    rgb = hslToRgb(h, 0.8, 0.55);
  } else {
    const h = 360 * t;
    rgb = hslToRgb(h, 0.85, 0.52);
  }
  return [rgb[0], rgb[1], rgb[2], Math.round(alpha * 255)];
}

function divergingColor(v, vmin, vmax) {
  const range = vmax - vmin;
  const t = range === 0 ? 0.5 : (v - vmin) / range;
  if (STATE.palette === 'insar') {
    // Mismos colores que el interferograma, pero sin repetirse: una sola "vuelta" de la paleta
    // estirada sobre toda la escala (0 = cian, como la fase 0 del interferograma).
    const tc = clamp(t, 0, 1);
    const c = (STATE.wrapPalette === 'cyclic2') ? hslToRgb(240 + 15 + 330 * tc, 0.8, 0.55) : hslToRgb(15 + 330 * tc, 0.85, 0.52);
    return [c[0], c[1], c[2], 255];
  }
  return mapStops(t, paletteStops(STATE.palette));
}

function amplitudeColor(v) {
  const t = clamp(v, 0, 1);
  const g = Math.round(lerp(20, 235, t));
  return [g, g, g, 255];
}

function getColorScale(view) {
  if (!STATE.data) return { min: -1, max: 1, unit: '' };
  const { disp, unw } = STATE.data;
  const cosI = cosInc();
  const maxAbsDisp = Math.max(Math.abs(STATE.data.minD), Math.abs(STATE.data.maxD), 1);
  const maxAbsVert = maxAbsDisp / Math.max(cosI, 0.2);
  let uMin = Infinity, uMax = -Infinity;
  const val = STATE.data.valid;
  for (let i = 0; i < unw.length; i++) { if (!val[i]) continue; if (unw[i] < uMin) uMin = unw[i]; if (unw[i] > uMax) uMax = unw[i]; }
  const uAbs = Math.max(Math.abs(uMin), Math.abs(uMax), 1e-6);

  if (view === 'wrapped') return { min: -Math.PI, max: Math.PI, unit: 'rad', label: 'Fase envuelta' };
  if (view === 'uz' || view === 'ue') {
    const a = STATE.data[view]; let m = 1;
    for (let i = 0; i < a.length; i++) if (val[i] && Math.abs(a[i]) > m) m = Math.abs(a[i]);
    if (!STATE.autoScale) m = Math.max(Math.abs(STATE.colorMin), Math.abs(STATE.colorMax), 0.1);
    return { min: -m, max: m, unit: 'mm', label: view === 'uz' ? 'Vertical real (modelo)' : 'Este–oeste real (modelo)' };
  }
  if (view === 'cE' || view === 'cN' || view === 'cU') return getColorScale('displacement');
  if (view === 'amplitude') return { min: 0, max: 1, unit: '', label: 'Amplitud' };

  if (view === 'unwrapped') {
    if (STATE.autoScale) return { min: -uAbs, max: uAbs, unit: 'rad', label: 'Fase desenvuelta' };
    const maxR = Math.max(Math.abs(STATE.colorMin), Math.abs(STATE.colorMax), 0.1) * (4 * Math.PI * 0.001 / (STATE.lambdaCm / 100));
    return { min: -maxR, max: maxR, unit: 'rad', label: 'Fase desenvuelta' };
  }
  if (view === 'vertical') {
    if (STATE.autoScale) return { min: -maxAbsVert, max: maxAbsVert, unit: 'mm', label: 'Desplazamiento vertical estimado' };
    return { min: STATE.colorMin, max: STATE.colorMax, unit: 'mm', label: 'Desplazamiento vertical estimado' };
  }
  // displacement LOS
  if (STATE.autoScale) return { min: -maxAbsDisp, max: maxAbsDisp, unit: 'mm', label: 'Desplazamiento LOS' };
  return { min: STATE.colorMin, max: STATE.colorMax, unit: 'mm', label: 'Desplazamiento LOS' };
}

// ---------- 2D map ----------
// Imagen base del mapa en caché: al mover el mouse solo se redibuja la cruz y la línea del perfil
// (antes se recalculaban todos los píxeles, las barras de color y los paneles de otras pestañas).
const MapCache = { off: null, scale: null };
function tabVisible(name) { const p = document.querySelector(`[data-tab-panel="${name}"]`); return !p || !p.hidden; }
function renderMap() {
  if (!STATE.data) return;
  const canvas = dom.mapCanvas;
  if (!canvas) { renderExtraPanels(); return; }
  const { N } = STATE.data;
  const view = STATE.view2d;
  const scale = getColorScale(view);
  const off = MapCache.off || document.createElement('canvas');
  off.width = N; off.height = N;
  const octx = off.getContext('2d');
  const img = octx.createImageData(N, N);
  for (let idx = 0; idx < N * N; idx++) {
    const rgba = colorFor(view, idx, scale);
    const p = idx * 4;
    img.data[p] = rgba[0]; img.data[p + 1] = rgba[1]; img.data[p + 2] = rgba[2]; img.data[p + 3] = rgba[3];
  }
  octx.putImageData(img, 0, 0);
  MapCache.off = off; MapCache.scale = scale;
  drawMapOverlay();
  drawColorbar(view, scale);
  updateMapText(view);
  drawProfile();
  if (window.VistaReal) window.VistaReal.refrescar();
  if (tabVisible('los') || tabVisible('comparar')) renderExtraPanels();
}

// Línea de perfil A→B en coordenadas de la grilla (i, j). Por defecto: fila oeste–este que cruza el máximo.
function profileLine() {
  const N = STATE.data.N;
  if (STATE.profileAB) return STATE.profileAB;
  const j = profileRow();
  return [[0, j], [N - 1, j]];
}
// Nombres de lugares para los ejemplos reales simplificados (campo geo + lugares en EXAMPLES)
function lugarAPixel(ex, lat, lon, W, H) {
  const E = ex.extentKm, x0 = ex.x0Km || 0, kx = 111.32 * Math.cos(ex.geo[0] * DEG), ky = 111.32;
  const x = (lon - ex.geo[1]) * kx, y = (lat - ex.geo[0]) * ky;
  return [(x - (x0 - E / 2)) / E * W, (E / 2 - y) / E * H];
}
function dibujarLugaresLab(ctx, W, H, ex) {
  ex = ex || EXAMPLES[STATE.example];
  if (!ex || !ex.geo || !ex.lugares) return;
  const f = Math.max(11, Math.round(W / 55));
  ctx.save(); ctx.font = `600 ${f}px "Noto Sans", "Segoe UI", Arial, sans-serif`;
  for (const [lat, lon, t] of ex.lugares) {
    const [x, y] = lugarAPixel(ex, lat, lon, W, H);
    if (x < 0 || y < 0 || x > W || y > H) continue;
    const mayus = t === t.toUpperCase();
    if (!mayus) { ctx.beginPath(); ctx.arc(x, y, f * 0.35, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#111'; ctx.stroke(); }
    const tw = ctx.measureText(t).width, tx = Math.min(Math.max(x + (mayus ? -tw / 2 : f * 0.6), 2), W - tw - 6), ty = y + f * 0.35;
    ctx.fillStyle = mayus ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.85)'; ctx.fillRect(tx - 3, ty - f, tw + 6, f * 1.35);
    ctx.fillStyle = '#111'; ctx.fillText(t, tx, ty);
  }
  ctx.restore();
}
window.dibujarLugaresLab = dibujarLugaresLab;
window.refrescar3DLab = () => { if (STATE.data && ThreeView.ok) updateThreeMesh(); };

function drawMapOverlay() {
  const canvas = dom.mapCanvas;
  if (!canvas || !MapCache.off || !STATE.data) return;
  const { N } = STATE.data;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(MapCache.off, 0, 0, W, H);
  const sx = W / (N - 1), sy = H / (N - 1);
  const [A, B] = profileLine();
  ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,28,34,0.85)'; ctx.setLineDash(STATE.profileAB ? [] : [8, 6]);
  ctx.beginPath(); ctx.moveTo(A[0] * sx, A[1] * sy); ctx.lineTo(B[0] * sx, B[1] * sy); ctx.stroke(); ctx.restore();
  const pt = (q, t) => { ctx.beginPath(); ctx.arc(q[0] * sx, q[1] * sy, 11, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#141c22'; ctx.stroke(); ctx.fillStyle = '#141c22'; ctx.font = '700 15px "Noto Sans", "Segoe UI", Arial, sans-serif'; ctx.fillText(t, q[0] * sx - 5, q[1] * sy + 5); };
  if (STATE.profileAB) { pt(A, 'A'); pt(B, 'B'); }
  else { ctx.fillStyle = 'rgba(31,41,51,0.85)'; ctx.font = '600 20px "Noto Sans", "Segoe UI", Arial, sans-serif'; ctx.fillText('perfil · clic en 2 puntos para trazar otro', 10, Math.max(22, A[1] * sy - 8)); }
  if (STATE.profilePending) pt(STATE.profilePending, 'A');
  dibujarLugaresLab(ctx, W, H);

  if (STATE.profilePending && STATE.hover) {
    ctx.save(); ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(20,28,34,0.8)';
    ctx.beginPath(); ctx.moveTo(STATE.profilePending[0] * sx, STATE.profilePending[1] * sy); ctx.lineTo(STATE.hover.i * sx, STATE.hover.j * sy); ctx.stroke(); ctx.restore();
  }
  if (STATE.hover) {
    const hx = STATE.hover.i / (N - 1) * W;
    const hy = STATE.hover.j / (N - 1) * H;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(hx + 0.5, 0); ctx.lineTo(hx + 0.5, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, hy + 0.5); ctx.lineTo(W, hy + 0.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  }

}

function paintColorbar(canvas, view, scale, minEl, midEl, maxEl) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const gradW = W - 20;
  const x0 = 10, y0 = 8, bh = 22;
  for (let x = 0; x < gradW; x++) {
    const t = x / (gradW - 1);
    const v = lerp(scale.min, scale.max, t);
    let rgba;
    if (view === 'wrapped') rgba = wrapColor(v, 1);
    else if (view === 'amplitude') rgba = amplitudeColor(t);
    else rgba = divergingColor(v, scale.min, scale.max);
    ctx.fillStyle = `rgb(${rgba[0]},${rgba[1]},${rgba[2]})`;
    ctx.fillRect(x0 + x, y0, 1, bh);
  }
  ctx.strokeStyle = 'rgba(31,41,51,0.2)';
  ctx.strokeRect(x0, y0, gradW, bh);
  const mid = (scale.min + scale.max) / 2;
  const unit = scale.unit ? ` ${scale.unit}` : '';
  const digits = (view === 'displacement' || view === 'vertical' || view === 'uz' || view === 'ue') ? 0 : 2;
  if (minEl) minEl.textContent = `${fmt(scale.min, digits)}${unit}`;
  if (midEl) midEl.textContent = `${fmt(mid, digits)}${unit}`;
  if (maxEl) maxEl.textContent = `${fmt(scale.max, digits)}${unit}`;
}

function drawColorbar(view, scale) {
  paintColorbar(dom.colorbar, view, scale, dom.cbMin, dom.cbMid, dom.cbMax);
  const v3 = STATE.view3d === 'amplitude' ? 'displacement' : STATE.view3d;
  const s3 = getColorScale(v3);
  paintColorbar(byId('colorbar3d'), v3, s3, byId('cb3-min'), byId('cb3-mid'), byId('cb3-max'));
  const hint = byId('colorbar-hint');
  if (hint) {
    if (view === 'wrapped') hint.textContent = 'Los colores ciclan cada 2π: un ciclo = una franja. Cuando el lila pasa a rojo se completa una franja y el ciclo vuelve a empezar. Convención: Δφ = 4π/λ · dLOS, dLOS > 0 = acercamiento al satélite.';
    else if (view === 'amplitude') hint.textContent = 'Más claro = mayor amplitud de retorno radar (contexto, no es desplazamiento).';
    else if (view === 'vertical') { const unit = scale.unit ? ` ${scale.unit}` : ''; hint.textContent = `dV estimado = dLOS/cos(θ), θ=${STATE.incidenceDeg}°. Escala: ${fmt(scale.min,0)}${unit} → ${fmt(scale.max,0)}${unit}. Supone movimiento puramente vertical.`; }
    else if (view === 'uz' || view === 'ue') hint.textContent = `${scale.label}: ${fmt(scale.min,0)} mm → ${fmt(scale.max,0)} mm. Valor del modelo, no medido por InSAR.`;
    else { const unit = scale.unit ? ` ${scale.unit}` : ''; hint.textContent = `dLOS > 0 = acercamiento al sat\u00e9lite (rango disminuye). Escala: ${fmt(scale.min,0)}${unit} a ${fmt(scale.max,0)}${unit}.`; }
  }
  const hint3 = byId('colorbar3d-hint');
  if (hint3) {
    hint3.textContent = 'Misma barra de color que el mapa 2D: el color de cada punto de la superficie es exactamente el de su píxel en 2D.';
  }
}

function renderGenericMap(canvas, view, scale) {
  if (!canvas || !STATE.data) return;
  const { N } = STATE.data;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const img = ctx.createImageData(N, N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const idx = j * N + i;
      const rgba = colorFor(view, idx, scale);
      const p = idx * 4;
      img.data[p] = rgba[0]; img.data[p + 1] = rgba[1]; img.data[p + 2] = rgba[2]; img.data[p + 3] = rgba[3];
    }
  }
  const off = document.createElement('canvas');
  off.width = N; off.height = N;
  off.getContext('2d').putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(off, 0, 0, W, H);
}

// Barra de color compacta con etiquetas dibujadas dentro del canvas
function miniColorbar(canvas, view, scale) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const x0 = 6, w = W - 12, bh = Math.round(H * 0.42);
  for (let x = 0; x < w; x++) {
    const v = lerp(scale.min, scale.max, x / (w - 1));
    const c = view === 'wrapped' ? wrapColor(v, 1) : divergingColor(v, scale.min, scale.max);
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(x0 + x, 2, 1, bh);
  }
  ctx.strokeStyle = 'rgba(31,41,51,0.25)'; ctx.strokeRect(x0, 2, w, bh);
  const big = Math.max(Math.abs(scale.min), Math.abs(scale.max));
  const dg = scale.unit === 'rad' ? 1 : (big >= 100 ? 0 : 1);
  const u = scale.unit ? ' ' + scale.unit : '';
  ctx.fillStyle = '#334155'; ctx.font = `${Math.round(H * 0.3)}px "Noto Sans", Arial, sans-serif`; ctx.textBaseline = 'top';
  const y = bh + 6;
  ctx.textAlign = 'left'; ctx.fillText(fmt(scale.min, dg) + u, x0, y);
  ctx.textAlign = 'center'; ctx.fillText('0', x0 + w / 2, y);
  ctx.textAlign = 'right'; ctx.fillText(fmt(scale.max, dg) + u, x0 + w, y);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

// Esquema de perfil: satélite, rayo LOS y vector de desplazamiento típico del ejemplo
function drawLosGeometry() {
  const c = byId('los-geom'); if (!c || !STATE.data) return;
  const ctx = c.getContext('2d'), W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#e0f2fe'); sky.addColorStop(1, '#f8fafc');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const gy = H * 0.78;
  ctx.fillStyle = '#c9b18a'; ctx.fillRect(0, gy, W, H - gy);
  const th = STATE.incidenceDeg * DEG;
  const asc = STATE.orbit !== 'desc';
  const P = [W * 0.5, gy];                         // punto observado
  const dir = asc ? -1 : 1;                        // ascendente: el satélite está al oeste (izquierda)
  const Ls = Math.min(W, H) * 0.62;
  const S = [P[0] + dir * Ls * Math.sin(th), P[1] - Ls * Math.cos(th)];
  // satélite
  ctx.fillStyle = '#243b53'; ctx.fillRect(S[0] - 22, S[1] - 10, 44, 20);
  ctx.fillRect(S[0] - 46, S[1] - 3, 22, 6); ctx.fillRect(S[0] + 24, S[1] - 3, 22, 6);
  // rayo LOS
  ctx.strokeStyle = '#0b7285'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(S[0], S[1] + 10); ctx.lineTo(P[0], P[1]); ctx.stroke(); ctx.setLineDash([]);
  // vertical y ángulo
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(P[0], P[1] - Ls * 0.55); ctx.stroke();
  ctx.beginPath(); ctx.arc(P[0], P[1], 46, -Math.PI / 2, -Math.PI / 2 + dir * th, dir < 0); ctx.stroke();
  ctx.fillStyle = '#334155'; ctx.font = '600 20px "Noto Sans", Arial, sans-serif';
  ctx.fillText(`θ = ${STATE.incidenceDeg}°`, P[0] + dir * 18 - (dir < 0 ? 70 : 0), P[1] - 58);
  ctx.fillText(asc ? 'Satélite (órbita ascendente, mira al este)' : 'Satélite (órbita descendente, mira al oeste)', 12, 26);
  ctx.fillStyle = '#5d4037'; ctx.font = '16px "Noto Sans", Arial, sans-serif';
  ctx.fillText('oeste', 10, gy + 26); ctx.fillText('este', W - 48, gy + 26);
  // vector de desplazamiento del punto de máximo |dLOS|
  const D = STATE.data; let best = 0, bi = 0;
  for (let i = 0; i < D.N * D.N; i++) if (D.valid[i] && Math.abs(D.disp[i]) > best) { best = Math.abs(D.disp[i]); bi = i; }
  const ue = D.ue[bi], uz = D.uz[bi], mag = Math.hypot(ue, uz) || 1;
  const sc = 110 / mag;
  const arrow = (x0, y0, x1, y1, col, lw) => {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 12 * Math.cos(a - 0.4), y1 - 12 * Math.sin(a - 0.4)); ctx.lineTo(x1 - 12 * Math.cos(a + 0.4), y1 - 12 * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
  };
  arrow(P[0], P[1], P[0] + ue * sc, P[1], '#ea580c', 3);
  arrow(P[0], P[1], P[0], P[1] - uz * sc, '#7c3aed', 3);
  arrow(P[0], P[1], P[0] + ue * sc, P[1] - uz * sc, '#111827', 4);
  const cap = byId('los-geom-caption');
  if (cap) {
    const lE = D.L[0], lU = D.L[2];
    cap.textContent = `Punto de mayor |dLOS| del ejemplo: este–oeste ${fmt(ue, 0)} mm (naranjo), vertical ${fmt(uz, 0)} mm (morado), movimiento total en negro. ` +
      `dLOS ≈ ${fmt(lE, 2)}·uE + ${fmt(lU, 2)}·uZ (+ aporte norte) = ${fmt(D.disp[bi], 0)} mm. ` +
      (Math.abs(lE * ue) > Math.abs(lU * uz) ? 'Aquí pesa más el movimiento horizontal que el vertical.' : 'Aquí domina el movimiento vertical.');
  }
}

function renderLosPanel() {
  if (!STATE.data) return;
  const view = 'displacement';
  const scale = getColorScale(view);
  renderGenericMap(dom.losCanvas, view, scale);
  paintColorbar(dom.colorbarLos, view, scale, dom.cblMin, dom.cblMid, dom.cblMax);
  if (dom.colorbarLosHint) {
    const unit = scale.unit ? ` ${scale.unit}` : '';
    dom.colorbarLosHint.textContent = `dLOS > 0 = acercamiento al satélite (rango disminuye). dLOS < 0 = alejamiento. Escala: ${fmt(scale.min,0)}${unit} a ${fmt(scale.max,0)}${unit}.`;
  }
  ['cE', 'cN', 'cU'].forEach(v => renderGenericMap(byId('los-' + v), v, scale));
  miniColorbar(byId('los-parts-cb'), view, scale);
  const L = STATE.data.L;
  const setT = (id, t) => { const e = byId(id); if (e) e.textContent = t; };
  setT('los-le', `${fmt(L[0], 2)} · uE`); setT('los-ln', `${fmt(L[1], 2)} · uN`); setT('los-lu', `${fmt(L[2], 2)} · uZ`);
  setT('los-sum-caption', `Vector de línea de vista (Este, Norte, Arriba) = (${fmt(L[0],2)}, ${fmt(L[1],2)}, ${fmt(L[2],2)}). Cada mapa es un componente del movimiento real multiplicado por su peso; sumados píxel a píxel dan dLOS (más el ruido atmosférico). Los tres usan la misma barra de color que dLOS.`);
  drawLosGeometry();
  const ex = STATE.data.example;
  if (dom.losPill) dom.losPill.textContent = ex.pill;
  if (dom.losCaption) dom.losCaption.textContent = ex.caption + ` Órbita ${STATE.orbit==='desc' ? 'descendente':'ascendente'}, θ=${STATE.incidenceDeg}°, λ=${fmt(STATE.lambdaCm,2)} cm. Mapa ${STATE.data.extentKm}×${STATE.data.extentKm} km.`;
}

function renderCompare3D() {
  const c = byId('cmp-3d');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  if (!(ThreeView.ok && ThreeView.renderer && ThreeView.scene && ThreeView.camera)) {
    ctx.fillStyle = '#64748b'; ctx.font = '16px sans-serif'; ctx.fillText('La vista 3D necesita conexión para cargar Three.js.', 20, 40);
    return;
  }
  try {
    // Render fuera de pantalla al tamaño de este panel (el canvas del laboratorio puede estar oculto y medir 0×0)
    const r = ThreeView.renderer, cam = ThreeView.camera;
    const prevSize = r.getSize(new THREE.Vector2()), prevAspect = cam.aspect;
    r.setSize(c.width, c.height, false);
    cam.aspect = c.width / c.height; cam.updateProjectionMatrix();
    const t = ThreeView.target, rad = ThreeView.radius;
    cam.position.set(t.x + rad * Math.sin(ThreeView.phi) * Math.cos(ThreeView.theta), t.y + rad * Math.cos(ThreeView.phi), t.z + rad * Math.sin(ThreeView.phi) * Math.sin(ThreeView.theta));
    cam.lookAt(t);
    r.render(ThreeView.scene, cam);
    ctx.drawImage(r.domElement, 0, 0, c.width, c.height);
    if (prevSize.x > 0 && prevSize.y > 0) { r.setSize(prevSize.x, prevSize.y, false); cam.aspect = prevAspect; cam.updateProjectionMatrix(); }
    ThreeView.needsRender = true;
  } catch (e) {
    console.warn(e);
    ctx.fillStyle = '#64748b'; ctx.font = '16px sans-serif'; ctx.fillText('No se pudo renderizar la vista 3D.', 20, 40);
  }
}

function renderComparePanel() {
  if (!STATE.data) return;
  ['wrapped', 'unwrapped', 'displacement', 'vertical', 'uz', 'ue'].forEach(view => {
    const sc = getColorScale(view);
    const id = view === 'wrapped' ? 'cmp-wrapped' : view === 'unwrapped' ? 'cmp-unwrapped' : view === 'displacement' ? 'cmp-displacement' : 'cmp-' + (view === 'vertical' ? 'vertical' : view);
    renderGenericMap(byId(id), view, sc);
    miniColorbar(byId(id + '-cb'), view, sc);
  });
  renderCompare3D();
  if (dom.compareCaption) {
    const ex = STATE.data.example;
    dom.compareCaption.textContent = `${ex.name}. Órbita ${STATE.orbit==='desc'?'descendente':'ascendente'}, θ=${STATE.incidenceDeg}°, λ=${fmt(STATE.lambdaCm,2)} cm. Todas las vistas salen del mismo modelo físico.`;
  }
  if (dom.compareExampleSelect && dom.compareExampleSelect.value !== STATE.example) {
    dom.compareExampleSelect.value = STATE.example;
  }
}

function renderSideCompare() {
  if (!STATE.data) return;
  const los = byId('side-los');
  const vert = byId('side-vert');
  if (los) renderGenericMap(los, 'displacement', getColorScale('displacement'));
  if (vert) renderGenericMap(vert, 'vertical', getColorScale('vertical'));
}

function renderExtraPanels() {
  renderLosPanel();
  renderComparePanel();
  renderSideCompare();
}

function updateMapText(view) {
  const ex = STATE.data.example;
  const titles = { uz: 'Vertical REAL del modelo 2D', ue: 'Este–oeste REAL del modelo 2D', wrapped: 'Interferograma 2D (fase envuelta)', unwrapped: 'Fase desenvuelta 2D', displacement: 'Desplazamiento LOS 2D (dLOS)', vertical: 'Desplazamiento vertical estimado 2D (dV)', amplitude: 'Amplitud SAR (contexto)' };
  if (dom.mapTitle) dom.mapTitle.textContent = titles[view] || 'Mapa 2D';
  if (dom.examplePill) dom.examplePill.textContent = ex.pill;
  let dir = '';
  if (view === 'displacement') dir = ' Convención: dLOS > 0 = acercamiento al satélite (rango disminuye). La barra de color muestra dLOS en mm.';
  else if (view === 'uz') dir = ' Vertical REAL del modelo físico: lo que el suelo realmente subió (+) o bajó (−). Un solo interferograma no lo mide directamente; se obtiene combinando órbitas ascendente y descendente o con GNSS.';
  else if (view === 'ue') dir = ' Movimiento este (+) / oeste (−) REAL del modelo. InSAR lo mezcla dentro de dLOS.';
  else if (view === 'vertical') dir = ` Convención: dV = dLOS/cos(θ), θ=${STATE.incidenceDeg}°. Supone movimiento puramente vertical; no es una medición vertical directa.`;
  else if (view === 'unwrapped') dir = ' Fase desenvuelta proporcional a dLOS (Δφ = 4π/λ · dLOS).';
  else if (view === 'wrapped') dir = ' Fase envuelta en [-π, π]: los ciclos de color (franjas) representan cambios de fase de 2π.';
  const geo = ` Mapa de ${STATE.data.extentKm} × ${STATE.data.extentKm} km, norte arriba. Órbita ${STATE.orbit === 'desc' ? 'descendente' : 'ascendente'}, θ = ${STATE.incidenceDeg}°, λ = ${fmt(STATE.lambdaCm,2)} cm.`;
  const inv = STATE.invert ? ' Signo INVERTIDO: lo que sube en el ejemplo original aquí baja (y viceversa).' : '';
  if (dom.mapCaption) dom.mapCaption.textContent = ex.caption + dir + geo + inv;
}




// ---------- 3D view (Three.js, simple orbit) ----------
const ThreeView = {
  ok: false, scene: null, camera: null, renderer: null, mesh: null, geom: null,
  colors: null, frame: null, dragging: false, lastX: 0, lastY: 0,
  theta: 1.05, phi: 1.0, radius: 170, target: null, needsRender: true,
  morph: 1, lines: true, shade: false, tween: null, refMax: 0, refMode: '', walls: null, perim: null,
};

function initThree() {
  const wrap = dom.threeWrap;
  const canvas = dom.threeCanvas;
  if (typeof THREE === 'undefined') {
    dom.threeOverlay.textContent = 'No se pudo cargar Three.js. La vista 3D requiere conexión para el CDN, pero la vista 2D funciona igual.';
    return;
  }
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    const grid = new THREE.GridHelper(140, 14, 0x94a3b8, 0xdde3ea);
    grid.position.y = BASE_Y - 0.5;
    scene.add(grid);
    // Marco del nivel de referencia (dV = 0): lo que sobresale es alzamiento, lo que queda debajo es subsidencia
    const fr = new THREE.BufferGeometry().setFromPoints([[-60,-60],[60,-60],[60,60],[-60,60],[-60,-60]].map(([x,z]) => new THREE.Vector3(x, 0, z)));
    scene.add(new THREE.Line(fr, new THREE.LineBasicMaterial({ color: 0x52606d })));

    ThreeView.ok = true; ThreeView.scene = scene; ThreeView.camera = camera; ThreeView.renderer = renderer;
    ThreeView.target = new THREE.Vector3(0, 0, 0);

    // Mouse/touch orbit
    const onDown = (e) => { ThreeView.dragging = true; ThreeView.lastX = e.clientX; ThreeView.lastY = e.clientY; canvas.setPointerCapture(e.pointerId); };
    const onMove = (e) => {
      if (!ThreeView.dragging) return;
      const dx = e.clientX - ThreeView.lastX, dy = e.clientY - ThreeView.lastY;
      ThreeView.lastX = e.clientX; ThreeView.lastY = e.clientY;
      ThreeView.theta -= dx * 0.008;
      ThreeView.phi = clamp(ThreeView.phi - dy * 0.008, 0.05, 1.45); ThreeView.tween = null;
      ThreeView.needsRender = true;
    };
    const onUp = () => { ThreeView.dragging = false; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); ThreeView.radius = clamp(ThreeView.radius + e.deltaY * 0.12, 80, 320); ThreeView.needsRender = true; }, { passive: false });

    // touch pinch basic
    let lastPinch = null;
    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const d = Math.sqrt(dx*dx+dy*dy);
        if (lastPinch) { ThreeView.radius = clamp(ThreeView.radius - (d-lastPinch)*0.4, 80, 320); ThreeView.needsRender = true; }
        lastPinch = d;
      }
    }, { passive: false });
    canvas.addEventListener('touchend', () => { lastPinch = null; }, { passive: true });

    dom.threeOverlay.classList.add('hidden');
    resizeThree();
    buildThreeMesh();
    requestAnimationFrame(threeLoop);
    window.addEventListener('resize', resizeThree);
  } catch (err) {
    console.error(err);
    dom.threeOverlay.textContent = 'La vista 3D no pudo inicializarse. Puedes usar la vista 2D sin problema.';
  }
}

function resizeThree() {
  if (!ThreeView.ok) return;
  const wrap = dom.threeWrap;
  const w = wrap.clientWidth, h = wrap.clientHeight;
  ThreeView.renderer.setSize(w, h, false);
  ThreeView.camera.aspect = w / h;
  ThreeView.camera.updateProjectionMatrix();
  ThreeView.needsRender = true;
}

// Color de un píxel: la MISMA función alimenta el mapa 2D y la superficie 3D,
// así ambas vistas comparten exactamente paleta y escala.
const SEA_RGBA = [196, 205, 214, 255]; // mar: sin datos (el agua no mantiene coherencia)
const DECOR_RGBA = [128, 132, 138, 255]; // sin coherencia: la fase es ruido, no se puede desenvolver
function colorFor(view, idx, scale) {
  const { disp, unw, wrap, amp, valid } = STATE.data;
  if (view !== 'amplitude' && !valid[idx]) return SEA_RGBA;
  if (view !== 'amplitude' && view !== 'wrapped' && view !== 'uz' && view !== 'ue' && STATE.data.decor[idx]) return DECOR_RGBA;
  if (view === 'uz') return divergingColor(STATE.data.uz[idx], scale.min, scale.max);
  if (view === 'ue') return divergingColor(STATE.data.ue[idx], scale.min, scale.max);
  if (view === 'cE' || view === 'cN' || view === 'cU') {
    const D = STATE.data, L = D.L;
    const v = view === 'cE' ? L[0] * D.ue[idx] : view === 'cN' ? L[1] * D.un[idx] : L[2] * D.uz[idx];
    return divergingColor(v, scale.min, scale.max);
  }
  if (view === 'wrapped') {
    const c = wrapColor(wrap[idx], 1);
    const a = 0.85 + 0.15 * amp[idx];
    // "Opacidad de franjas": mezcla las franjas con la imagen de amplitud de fondo
    const f = STATE.fringe, g = amplitudeColor(amp[idx])[0];
    return [0, 1, 2].map(k => Math.round((c[k] * a) * f + g * (1 - f))).concat(255);
  }
  if (view === 'unwrapped') return divergingColor(unw[idx], scale.min, scale.max);
  if (view === 'displacement') return divergingColor(disp[idx], scale.min, scale.max);
  if (view === 'vertical') return divergingColor(disp[idx] / Math.max(cosInc(), 0.2), scale.min, scale.max);
  return amplitudeColor(amp[idx]);
}

const SURF_VERT = `
attribute vec3 aColor; attribute float aH; attribute float aV; attribute float aMask;
uniform float uMorph;
varying vec3 vColor; varying float vV; varying vec3 vPos; varying float vMask;
void main() {
  vColor = aColor; vV = aV; vMask = aMask;
  vec3 p = position; p.y = aH * uMorph; vPos = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const SURF_FRAG = `
uniform float uStep; uniform float uLines; uniform float uShade;
varying vec3 vColor; varying float vV; varying vec3 vPos; varying float vMask;
void main() {
  vec3 c = vColor;
  if (uShade > 0.5) {
    // Sombreado opcional (cambia ligeramente los tonos para resaltar el relieve)
    vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
    float l = abs(dot(n, normalize(vec3(0.5, 0.8, 0.35))));
    c *= 0.62 + 0.38 * l;
  }
  if (uLines > 0.5 && vMask > 0.999) {
    // Una curva de nivel por franja: dLOS = k·λ/2 - λ/4 (donde la fase envuelta salta de +π a -π)
    float v = vV / uStep + 0.5;
    float d = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 1e-4);
    float line = 1.0 - min(d, 1.0);
    c = mix(c, vec3(0.12, 0.15, 0.2), line * 0.6);
  }
  gl_FragColor = vec4(c, 1.0); // colores sRGB sin luz ni conversión: idénticos al 2D
}`;

// Altura máx. en unidades de escena (el mapa mide 120 × 120 unidades)
const RELIEF_UNITS = 26;
const BASE_Y = -RELIEF_UNITS - 10;   // base del bloque diagrama
const WALL_ROWS = 10;

function buildThreeMesh() {
  if (!ThreeView.ok || !STATE.data) return;
  const N = STATE.gridN;
  const seg = N - 1;
  if (ThreeView.mesh) {
    ThreeView.scene.remove(ThreeView.mesh);
    ThreeView.geom.dispose();
    ThreeView.mesh.material.dispose();
  }
  if (ThreeView.walls) { ThreeView.scene.remove(ThreeView.walls); ThreeView.walls.geometry.dispose(); ThreeView.walls.material.dispose(); }
  const geom = new THREE.PlaneGeometry(120, 120, seg, seg);
  geom.rotateX(-Math.PI / 2);
  const n = geom.attributes.position.count;
  geom.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geom.setAttribute('aH', new THREE.BufferAttribute(new Float32Array(n), 1));
  geom.setAttribute('aV', new THREE.BufferAttribute(new Float32Array(n), 1));
  geom.setAttribute('aMask', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: SURF_VERT, fragmentShader: SURF_FRAG, side: THREE.DoubleSide,
    uniforms: { uMorph: { value: ThreeView.morph }, uStep: { value: 28 }, uLines: { value: ThreeView.lines ? 1 : 0 }, uShade: { value: ThreeView.shade ? 1 : 0 } },
  });
  const mesh = new THREE.Mesh(geom, mat);
  ThreeView.mesh = mesh; ThreeView.geom = geom;
  ThreeView.scene.add(mesh);

  // Paredes del bloque diagrama: corte "geológico" con estratos, para leer el relieve como terreno
  const per = 4 * seg;            // columnas alrededor del perímetro
  const cols = per + 1;
  const wpos = new Float32Array(cols * (WALL_ROWS + 1) * 3);
  const wcol = new Float32Array(cols * (WALL_ROWS + 1) * 3);
  const strata = [[0.42, 0.33, 0.24], [0.62, 0.50, 0.36], [0.55, 0.45, 0.34], [0.70, 0.60, 0.45], [0.50, 0.40, 0.31], [0.64, 0.55, 0.42], [0.47, 0.39, 0.32], [0.58, 0.50, 0.40], [0.44, 0.37, 0.31], [0.38, 0.33, 0.29]];
  const perim = [];
  for (let i = 0; i < seg; i++) perim.push(i);                          // borde norte (j=0), oeste → este
  for (let j = 0; j < seg; j++) perim.push(j * N + seg);                // borde este, norte → sur
  for (let i = seg; i > 0; i--) perim.push(seg * N + i);                // borde sur, este → oeste
  for (let j = seg; j > 0; j--) perim.push(j * N);                      // borde oeste, sur → norte
  perim.push(0);
  const idxs = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r <= WALL_ROWS; r++) {
      const s = strata[Math.min(r, strata.length - 1)];
      const k = (c * (WALL_ROWS + 1) + r) * 3;
      wcol[k] = s[0]; wcol[k + 1] = s[1]; wcol[k + 2] = s[2];
    }
    if (c < cols - 1) for (let r = 0; r < WALL_ROWS; r++) {
      const a0 = c * (WALL_ROWS + 1) + r, a1 = a0 + 1, b0 = a0 + WALL_ROWS + 1, b1 = b0 + 1;
      idxs.push(a0, b0, a1, a1, b0, b1);
    }
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.BufferAttribute(wpos, 3));
  wg.setAttribute('color', new THREE.BufferAttribute(wcol, 3));
  wg.setIndex(idxs);
  const walls = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  ThreeView.walls = walls; ThreeView.perim = perim;
  ThreeView.scene.add(walls);
  updateThreeMesh();
}

function updateWalls() {
  if (!ThreeView.walls) return;
  const pos = ThreeView.geom.attributes.position, aH = ThreeView.geom.attributes.aH;
  const wp = ThreeView.walls.geometry.attributes.position;
  const m = ThreeView.morph;
  ThreeView.perim.forEach((vi, c) => {
    const x = pos.getX(vi), z = pos.getZ(vi), top = aH.getX(vi) * m;
    for (let r = 0; r <= WALL_ROWS; r++) {
      // estratos: el primero (suelo) sigue la superficie; los demás son capas horizontales
      const y = r === 0 ? top : Math.min(top - 0.6, lerp(Math.min(top, 0), BASE_Y, r / WALL_ROWS));
      wp.setXYZ(c * (WALL_ROWS + 1) + r, x, Math.max(y, BASE_Y), z);
    }
  });
  wp.needsUpdate = true;
}

function updateThreeMesh() {
  if (!ThreeView.ok || !STATE.data || !ThreeView.geom) return;
  const { N, disp, uz, topo, valid } = STATE.data;
  const aCol = ThreeView.geom.attributes.aColor;
  const aH = ThreeView.geom.attributes.aH;
  const aV = ThreeView.geom.attributes.aV;
  const aM = ThreeView.geom.attributes.aMask;
  const view = (STATE.view2d === 'amplitude') ? 'displacement' : STATE.view2d;
  STATE.view3d = view;
  if (dom.view3dSelect) dom.view3dSelect.value = view;
  const scale = getColorScale(view);
  const cosI = Math.max(cosInc(), 0.2);
  const mode = STATE.height3d;

  // Altura: dV estimado desde InSAR (por defecto), vertical real del modelo o topografía (DEM).
  let maxAbs = 1e-6;
  for (let i = 0; i < N * N; i++) {
    if (!valid[i]) continue;
    const v = mode === 'uz' ? Math.abs(uz[i]) : mode === 'topo' ? topo[i] : Math.abs(disp[i] / cosI);
    if (v > maxAbs) maxAbs = v;
  }
  if (mode === 'topo') maxAbs = Math.max(maxAbs, 0.5);
  // La referencia de exageración se fija fuera de la animación, para que se vea crecer la deformación.
  if (!STATE.anim || !ThreeView.refMax || ThreeView.refMode !== mode) { ThreeView.refMax = maxAbs; ThreeView.refMode = mode; }
  const k = RELIEF_UNITS / ThreeView.refMax;
  // foto satelital sobre el relieve (solo ejemplos reales con imagen en datos-reales/imagenes/laboratorio/)
  const satPx = STATE.sat3d && window.VistaReal && window.VistaReal.pixeles ? window.VistaReal.pixeles(STATE.example, N) : null;

  for (let idx = 0; idx < N * N; idx++) {
    let c = colorFor(view, idx, scale);
    if (satPx) { const p = idx * 4, a = STATE.sat3dOp; c = [c[0] * (1 - a) + satPx[p] * a, c[1] * (1 - a) + satPx[p + 1] * a, c[2] * (1 - a) + satPx[p + 2] * a]; }
    let h = 0;
    if (valid[idx]) h = mode === 'uz' ? uz[idx] * k : mode === 'topo' ? topo[idx] * k : (disp[idx] / cosI) * k;
    else if (mode === 'topo') h = topo[idx] * k; // lagos: superficie del agua (sin datos InSAR)
    else if (mode === 'uz') h = clamp(uz[idx] * k, -RELIEF_UNITS, RELIEF_UNITS); // fondo marino: se mueve (más que la costa), aunque InSAR no lo vea; se recorta para no tapar la tierra
    aH.setX(idx, h);
    aV.setX(idx, valid[idx] ? disp[idx] : 0);
    aM.setX(idx, valid[idx] && !STATE.data.decor[idx] ? 1 : 0);
    aCol.setXYZ(idx, c[0] / 255, c[1] / 255, c[2] / 255);
  }
  aH.needsUpdate = true; aV.needsUpdate = true; aM.needsUpdate = true; aCol.needsUpdate = true;
  const u = ThreeView.mesh.material.uniforms;
  u.uStep.value = STATE.lambdaCm * 10 / 2; // λ/2 en mm (una franja en LOS)
  u.uLines.value = ThreeView.lines ? 1 : 0;
  u.uShade.value = ThreeView.shade ? 1 : 0;
  u.uMorph.value = ThreeView.morph;
  updateWalls();
  ThreeView.needsRender = true;

  // Exageración vertical real del dibujo (cuántas veces se amplificó la altura respecto del ancho del mapa)
  const E = STATE.data.extentKm;
  const unitsPerKm = 120 / E;
  const refKm = mode === 'topo' ? ThreeView.refMax : ThreeView.refMax / 1e6;
  const ve = (RELIEF_UNITS / refKm) / unitsPerKm;
  const veTxt = ve >= 1000 ? `×${Math.round(ve).toLocaleString('es-CL')}` : `×${fmt(ve, 1)}`;
  const fringeV = (STATE.lambdaCm * 10 / 2) / cosI;
  const heights = {
    dv: `Altura = dV estimado desde InSAR (dLOS/cos θ): arriba = alzamiento, abajo = subsidencia; el marco gris marca 0. Exageración vertical ${veTxt}: ~${Math.round(ThreeView.refMax)} mm en un mapa de ${E} km.`,
    uz: `Altura = desplazamiento vertical REAL del modelo físico (lo que InSAR no mide directamente). Compáralo con "dV estimado": la diferencia es el efecto del movimiento horizontal. Exageración vertical ${veTxt}.`,
    topo: (RELIEVE[STATE.example] ? `Altura = relieve REAL (máx. ~${fmt(ThreeView.refMax, 1)} km; gris = lagos y mar, sin datos InSAR)` : `Altura = topografía (DEM sintético, máx. ~${fmt(ThreeView.refMax, 1)} km)`) + ` con la deformación drapeada como colores, como en los productos InSAR reales. La deformación es de centímetros: no cambia la forma del relieve, solo los colores. Exageración vertical ${veTxt}.`,
  };
  const lines = ThreeView.lines ? ` Cada curva de nivel = 1 franja = ${fmt(STATE.lambdaCm*10/2,1)} mm en LOS ≈ ${fmt(fringeV,1)} mm en vertical.` : '';
  const sea = STATE.data.example.coastX ? ' Gris = mar (sin datos).' : '';
  const cap = {
    wrapped: '3D: interferograma con los mismos colores que el 2D.',
    unwrapped: '3D: fase desenvuelta con la misma paleta y escala que el 2D.',
    displacement: '3D: dLOS con la misma paleta y escala que el 2D.',
    vertical: `3D: dV = dLOS/cos θ (θ=${STATE.incidenceDeg}°), misma paleta y escala que el 2D.`,
    uz: '3D: coloreado con el desplazamiento vertical real del modelo (misma paleta y escala que el 2D).',
  };
  dom.threeCaption.textContent = (cap[view] || cap.unwrapped) + ' ' + heights[mode] + lines + sea;
}

function setMorph(m) {
  ThreeView.morph = clamp(m, 0, 1);
  if (ThreeView.mesh) ThreeView.mesh.material.uniforms.uMorph.value = ThreeView.morph;
  updateWalls();
  const r = byId('relief-morph'), o = byId('relief-morph-out');
  if (r) r.value = Math.round(ThreeView.morph * 100);
  if (o) o.textContent = ThreeView.morph < 0.02 ? 'Plano (como el mapa 2D)' : `${Math.round(ThreeView.morph * 100)}% del relieve`;
  ThreeView.needsRender = true;
}

// Animación didáctica: vista cenital plana (igual al 2D) → el relieve crece → cámara oblicua
function play2Dto3D() {
  if (!ThreeView.ok) return;
  const t0 = performance.now(), dur = 3200;
  const phi0 = 0.06, phi1 = 1.0, th0 = Math.PI / 2, th1 = 1.05;
  ThreeView.tween = (now) => {
    const t = clamp((now - t0) / dur, 0, 1);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const tm = clamp((t - 0.15) / 0.75, 0, 1);
    setMorph(tm * tm * (3 - 2 * tm));
    ThreeView.phi = lerp(phi0, phi1, e);
    ThreeView.theta = lerp(th0, th1, e);
    if (t >= 1) ThreeView.tween = null;
  };
  ThreeView.needsRender = true;
}

// ---------- Perfil: de la fase envuelta (2D) a la altura ----------
function profileRow() {
  const N = STATE.data.N;
  if (STATE.profileJ != null) return STATE.profileJ;
  // por defecto: la fila que cruza el máximo |dLOS|
  let best = 0, bj = Math.floor(N / 2);
  for (let i = 0; i < N * N; i++) { const a = Math.abs(STATE.data.disp[i]); if (a > best) { best = a; bj = Math.floor(i / N); } }
  return bj;
}

function drawProfile() {
  const cv = byId('profile-canvas');
  if (!cv || !STATE.data) return;
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const { N: NG, disp, wrap, valid, uz } = STATE.data;
  // Puntos del perfil A-B: P[k] = índice del píxel más cercano
  const [PA, PB] = profileLine();
  const segPx = Math.hypot(PB[0] - PA[0], PB[1] - PA[1]);
  const N = Math.max(2, Math.min(600, Math.round(segPx * 1.5) + 1));
  const P = new Int32Array(N);
  for (let k = 0; k < N; k++) { const t = k / (N - 1); P[k] = Math.round(PA[1] + (PB[1] - PA[1]) * t) * NG + Math.round(PA[0] + (PB[0] - PA[0]) * t); }
  const lenKm = segPx / (NG - 1) * STATE.data.extentKm;
  const ok = (i) => valid[P[i]] && !STATE.data.decor[P[i]];
  const cosI = Math.max(cosInc(), 0.2);
  const sV = getColorScale('vertical');
  const x0 = 64, x1 = W - 16, pw = x1 - x0;
  const X = (i) => x0 + (i / (N - 1)) * pw;
  ctx.clearRect(0, 0, W, H);
  ctx.font = '13px "Noto Sans", "Segoe UI", Arial, sans-serif';

  // Panel A: fase envuelta
  const aT = 26, aB = 150;
  const bT0 = 196, bB0 = H - 26;
  // Mar o zonas sin coherencia (sin datos)
  ctx.fillStyle = 'rgba(196,205,214,0.6)';
  for (let i = 0; i < N - 1; i++) if (!ok(i)) ctx.fillRect(X(i), aT, X(i+1) - X(i) + 0.6, bB0 - aT);
  const YA = (p) => aB - ((p + Math.PI) / (2 * Math.PI)) * (aB - aT);
  ctx.fillStyle = '#1f2933'; ctx.fillText('1) Fase envuelta a lo largo del perfil (lo que muestra el interferograma)', x0, 16);
  ctx.strokeStyle = '#cbd2d9'; ctx.lineWidth = 1;
  [-Math.PI, 0, Math.PI].forEach(p => { ctx.beginPath(); ctx.moveTo(x0, YA(p)); ctx.lineTo(x1, YA(p)); ctx.stroke(); });
  ctx.fillStyle = '#52606d'; ctx.fillText('+π', 30, YA(Math.PI) + 4); ctx.fillText('0', 40, YA(0) + 4); ctx.fillText('-π', 30, YA(-Math.PI) + 4);
  // Saltos de franja
  const jumps = [];
  for (let i = 1; i < N; i++) { if (!ok(i) || !ok(i-1)) continue; const d = wrap[P[i]] - wrap[P[i-1]]; if (Math.abs(d) > Math.PI) jumps.push(i); }
  ctx.lineWidth = 3;
  for (let i = 1; i < N; i++) {
    if (jumps.includes(i) || !ok(i) || !ok(i-1)) continue;
    const c = wrapColor(wrap[P[i]], 1);
    ctx.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.beginPath(); ctx.moveTo(X(i-1), YA(wrap[P[i-1]])); ctx.lineTo(X(i), YA(wrap[P[i]])); ctx.stroke();
  }

  // Panel B: desplazamiento vertical reconstruido (tras el unwrap)
  const bT = 196, bB = H - 26;
  const vmax = Math.max(Math.abs(sV.min), Math.abs(sV.max), 1);
  const YB = (v) => (bT + bB) / 2 - (v / vmax) * ((bB - bT) / 2);
  ctx.fillStyle = '#1f2933'; ctx.fillText('2) Tras el unwrap: desplazamiento vertical estimado dV (sube = alzamiento, baja = subsidencia)', x0, bT - 14);
  for (let i = 0; i < N - 1; i++) {
    if (!ok(i)) continue;
    const dv = disp[P[i]] / cosI;
    const c = divergingColor(dv, sV.min, sV.max);
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    const y = YB(dv), y0 = YB(0);
    ctx.fillRect(X(i), Math.min(y, y0), X(i+1) - X(i) + 0.6, Math.abs(y - y0) + 0.5);
  }
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.6; ctx.beginPath();
  let pen = false;
  for (let i = 0; i < N; i++) { if (!ok(i)) { pen = false; continue; } const y = YB(disp[P[i]] / cosI); pen ? ctx.lineTo(X(i), y) : ctx.moveTo(X(i), y); pen = true; }
  ctx.stroke();
  // Vertical real del modelo (línea discontinua): muestra el error de suponer movimiento solo vertical
  ctx.strokeStyle = '#b42318'; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]); ctx.beginPath(); pen = false;
  for (let i = 0; i < N; i++) { if (!ok(i)) { pen = false; continue; } const y = YB(clamp(uz[P[i]], -vmax*1.05, vmax*1.05)); pen ? ctx.lineTo(X(i), y) : ctx.moveTo(X(i), y); pen = true; }
  ctx.stroke(); ctx.setLineDash([]);
  // Eje de distancia en km
  const E = lenKm;
  ctx.fillStyle = '#52606d'; ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 1;
  const stepKm = E <= 30 ? 5 : E <= 60 ? 10 : E <= 150 ? 25 : 50;
  for (let km = 0; km <= E + 1e-6; km += stepKm) {
    const px = x0 + km / E * pw;
    ctx.beginPath(); ctx.moveTo(px, bB); ctx.lineTo(px, bB + 4); ctx.stroke();
    ctx.fillText(`${km}`, px - 6, bB + 16);
  }
  ctx.fillText('km', 30, bB + 16);
  ctx.fillStyle = '#b42318'; ctx.fillText('- - vertical real del modelo', x1 - 190, bT - 2);
  ctx.strokeStyle = '#7b8794'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(x0, YB(0)); ctx.lineTo(x1, YB(0)); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#52606d';
  ctx.fillText(`${fmt(vmax,0)} mm`, 4, YB(vmax) + 10); ctx.fillText('0 mm', 18, YB(0) + 4); ctx.fillText(`${fmt(-vmax,0)} mm`, 0, YB(-vmax));

  // Conectar cada salto de franja con su escalón de altura
  ctx.strokeStyle = 'rgba(31,41,51,0.35)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
  jumps.forEach(i => { ctx.beginPath(); ctx.moveTo(X(i), aT); ctx.lineTo(X(i), bB); ctx.stroke(); });
  ctx.setLineDash([]);

  const txt = byId('profile-caption');
  if (txt) {
    const fr = STATE.lambdaCm * 10 / 2;
    txt.textContent = `${STATE.profileAB ? `Perfil A→B de ${fmt(lenKm,1)} km.` : `Perfil oeste–este de ${fmt(lenKm,0)} km por la zona de mayor deformación.`} Haz clic en dos puntos del mapa 2D para trazar tu propio perfil (un nuevo clic empieza otro; el botón Perfil por defecto vuelve al inicial). ${jumps.length ? '' : 'En esta fila la deformación no alcanza una franja completa, por eso la fase no salta (prueba subir la escala de deformación o elegir otra fila). '}Cuando la fase "sube y cae de golpe", cada caída brusca de +π a -π NO es un hundimiento, es el fin de una franja (la fase solo se mide entre -π y π). El unwrap suma 2π en cada salto y obtiene una curva continua; abajo se ve convertida en altura. ${jumps.length} saltos punteados = ${jumps.length} franjas cruzadas; cada franja equivale a ${fmt(fr,1)} mm en LOS ≈ ${fmt(fr/cosI,1)} mm en vertical. Los colores son los mismos de la barra de color. La línea roja discontinua es el desplazamiento vertical real del modelo: donde se separa del dV estimado, hay movimiento horizontal que InSAR (una sola geometría) confunde con vertical.`;
  }
}

function threeLoop() {
  if (!ThreeView.ok) return;
  requestAnimationFrame(threeLoop);
  if (ThreeView.tween) ThreeView.tween(performance.now());
  if (!ThreeView.needsRender && !STATE.anim && !ThreeView.tween) return;
  const cam = ThreeView.camera;
  const t = ThreeView.target;
  const r = ThreeView.radius;
  cam.position.x = t.x + r * Math.sin(ThreeView.phi) * Math.cos(ThreeView.theta);
  cam.position.z = t.z + r * Math.sin(ThreeView.phi) * Math.sin(ThreeView.theta);
  cam.position.y = t.y + r * Math.cos(ThreeView.phi);
  cam.lookAt(t);
  ThreeView.renderer.render(ThreeView.scene, cam);
  ThreeView.needsRender = false;
}

// ---------- Inspector ----------
function updateInspector(evt) {
  if (!STATE.data) return;
  const canvas = dom.mapCanvas;
  const rect = canvas.getBoundingClientRect();
  const x = (evt.clientX - rect.left) * (canvas.width / rect.width);
  const y = (evt.clientY - rect.top) * (canvas.height / rect.height);
  const N = STATE.data.N;
  const i = clamp(Math.round((x / canvas.width) * (N - 1)), 0, N - 1);
  const j = clamp(Math.round((y / canvas.height) * (N - 1)), 0, N - 1);
  const idx = j * N + i;
  const w = STATE.data.wrap[idx], u = STATE.data.unw[idx], d = STATE.data.disp[idx];
  const E = STATE.data.extentKm, xKm = (STATE.data.example.x0Km || 0) - E/2 + i/(N-1)*E, yKm = E/2 - j/(N-1)*E;
  const cosI = Math.max(cosInc(), 0.2);
  const dv = d / cosI;
  STATE.hover = { i, j };
  if (!STATE._ovRaf) STATE._ovRaf = requestAnimationFrame(() => { STATE._ovRaf = 0; drawMapOverlay(); });
  dom.inspXy.textContent = `${fmt(xKm,1)}, ${fmt(yKm,1)} km`;
  const uzEl = byId('insp-uz');
  if (!STATE.data.valid[idx]) {
    ['inspWrap','inspUnw','inspDisp','inspVert'].forEach(k => { if (dom[k]) dom[k].textContent = '—'; }); if (uzEl) uzEl.textContent = '—';
    dom.inspNote.textContent = 'Mar: sin datos. El agua cambia entre las dos pasadas del satélite y pierde la coherencia de fase, por eso InSAR no mide sobre el océano.';
    return;
  }
  if (uzEl) uzEl.textContent = `${fmt(STATE.data.uz[idx],1)} mm`;
  if (STATE.data.decor[idx]) {
    ['inspUnw','inspDisp','inspVert'].forEach(k => { if (dom[k]) dom[k].textContent = '—'; });
    dom.inspWrap.textContent = 'ruido';
    dom.inspNote.textContent = `Sin coherencia: aquí la deformación cambia demasiado rápido entre píxeles vecinos (más de media franja), la fase se vuelve ruido y no se puede desenvolver. Es típico junto a la traza de una falla. El modelo físico dice que el vertical real es ${fmt(STATE.data.uz[idx],1)} mm.`;
    return;
  }
  dom.inspWrap.textContent = `${fmt(w,2)} rad`;
  dom.inspUnw.textContent = `${fmt(u,2)} rad`;
  dom.inspDisp.textContent = `${fmt(d,1)} mm`;
  if (dom.inspVert) dom.inspVert.textContent = `${fmt(dv,1)} mm`;
  if (dom.inspInc) dom.inspInc.textContent = `${STATE.incidenceDeg}°`;
  let note = '';
  if (d > 0.5) note = `dLOS = ${fmt(d,1)} mm > 0: acercamiento al satélite (rango disminuye). dV estimado = ${fmt(dv,1)} mm (supuesto vertical puro, θ=${STATE.incidenceDeg}°).`;
  else if (d < -0.5) note = `dLOS = ${fmt(d,1)} mm < 0: alejamiento del satélite (rango aumenta). dV estimado = ${fmt(dv,1)} mm (supuesto vertical puro, θ=${STATE.incidenceDeg}°).`;
  else note = `dLOS ≈ 0 mm: cambio LOS muy pequeño en este píxel. dV estimado ≈ ${fmt(dv,1)} mm.`;
  note += ` Vertical real del modelo: ${fmt(STATE.data.uz[idx],1)} mm${Math.abs(STATE.data.uz[idx]-dv) > Math.max(2, 0.15*Math.abs(STATE.data.uz[idx])) ? ' (difiere del dV estimado por el movimiento horizontal)' : ''}.`;
  dom.inspNote.textContent = note;
}
function clearInspector() {
  STATE.hover = null; drawMapOverlay();
  if (!dom.inspXy) return;
  dom.inspXy.textContent = '-'; dom.inspWrap.textContent = '-'; dom.inspUnw.textContent = '-'; dom.inspDisp.textContent = '-';
  if (dom.inspVert) dom.inspVert.textContent = '-';
  if (dom.inspInc) dom.inspInc.textContent = `${STATE.incidenceDeg}°`;
  dom.inspNote.textContent = 'Convención: Δφ = 4π/λ · dLOS, con dLOS > 0 cuando el suelo se acerca al satélite (rango disminuye). dV estimado = dLOS / cos(θ), suponiendo movimiento puramente vertical.';
}

// ---------- Glossary & concepts ----------
function renderConcepts() {
  dom.conceptGrid.innerHTML = '';
  const featured = ['insar','onda','fase','interferograma','envuelta','unwrap','los','desplazamiento'];
  featured.forEach((id, idx) => {
    const g = GLOSSARY.find(x => x.id === id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'concept-card' + (idx === 0 ? ' active' : '');
    btn.innerHTML = `<div class="tag">Concepto</div><h3>${g.term}</h3><p>${g.short}</p>`;
    btn.addEventListener('click', () => selectConcept(id, btn));
    dom.conceptGrid.appendChild(btn);
  });
  selectConcept('insar', dom.conceptGrid.firstChild);
}

function selectConcept(id, el) {
  dom.conceptGrid.querySelectorAll('.concept-card').forEach(c => c.classList.remove('active'));
  if (el) el.classList.add('active');
  const g = GLOSSARY.find(x => x.id === id);
  if (!g) return;
  dom.definitionTitle.textContent = g.term;
  dom.definitionText.textContent = g.def;
  dom.definitionExtra.textContent = `Por qué importa: ${g.why}`;
}

function renderGlossary(filter='') {
  let q = filter.trim().toLowerCase();
  q = q.replace(/^(que es|qué es|que significa|qué significa|definicion de|definición de|define|explica)\s+/g, '').trim();
  const items = GLOSSARY.filter(g => !q || g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q) || g.short.toLowerCase().includes(q) || g.id.includes(q));
  dom.glossaryList.innerHTML = '';
  if (!items.length) {
    dom.glossaryList.innerHTML = '<div class="card-sub">No encontré ese término. Prueba con: fase, unwrap, LOS, coherencia, franja.</div>';
    return;
  }
  items.forEach((g, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'glossary-item' + (idx===0 ? ' active' : '');
    b.innerHTML = `<strong>${g.term}</strong><span>${g.short}</span>`;
    b.addEventListener('click', () => selectGlossary(g.id, b));
    dom.glossaryList.appendChild(b);
  });
  selectGlossary(items[0].id, dom.glossaryList.firstChild);
}

function selectGlossary(id, el) {
  dom.glossaryList.querySelectorAll('.glossary-item').forEach(x => x.classList.remove('active'));
  if (el) el.classList.add('active');
  const g = GLOSSARY.find(x => x.id === id);
  if (!g) return;
  dom.glossaryTerm.textContent = g.term;
  dom.glossaryDef.textContent = g.def;
  dom.glossaryWhy.textContent = `Por qué importa: ${g.why}`;
}

// ---------- Example cards ----------
function renderExampleCards() {
  dom.exampleCards.innerHTML = '';
  Object.values(EXAMPLES).forEach(ex => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `example-card ${ex.id === STATE.example ? 'active' : ''} ${ex.type === 'Real simplificado' ? 'real' : ''}`;
    b.innerHTML = `<div class="etype">${ex.type}</div><h3>${ex.name.replace('Ficticio: ','').replace('Real simplificado: ','').replace('Didáctico: ','').replace('Personalizado: ','')}</h3><p>${ex.desc}</p>`;
    b.addEventListener('click', () => {
      dom.exampleSelect.value = ex.id;
      setExample(ex.id);
      const tab = document.querySelector('[data-tab="laboratorio"]');
      if (tab) tab.click();
    });
    dom.exampleCards.appendChild(b);
  });
}

// ---------- Controls / state ----------
function setExample(id) {
  STATE.example = id;
    STATE.animT = 1;
  STATE.profileJ = null; STATE.profileAB = null; STATE.profilePending = null; ThreeView.refMax = 0;
  const exd = EXAMPLES[id];
  const newN = (exd && exd.gridN) || 240;
  // En terremotos domina el movimiento horizontal: dV estimado deforma el relieve; se usa el vertical real
  // Ejemplos reales con relieve real: el 3D parte mostrando el paisaje real (volcán, lagos) con la deformación como colores
  cargarRelieve(id);
  STATE.height3d = (exd && exd.geo) ? 'topo' : (exd && exd.height3d) || 'dv';
  if (byId('height3d-select')) byId('height3d-select').value = STATE.height3d;
  const rebuild = newN !== STATE.gridN;
  STATE.gridN = newN;
  // Escala por defecto del ejemplo (didáctica: algunos casos reales tienen mucha franja)
  STATE.scale = (exd && typeof exd.scale === 'number') ? exd.scale : 1.0;
  STATE.invert = false;
  if (dom.labScale) dom.labScale.value = Math.round(STATE.scale * 100);
  const scn = byId('lab-scale-num'); if (scn) scn.value = Math.round(STATE.scale * 100);
  if (byId('invert-chk')) byId('invert-chk').checked = false;
  if (exd && exd.lambdaCm) {
    STATE.lambdaCm = exd.lambdaCm;
    const v = Math.round(exd.lambdaCm * 10);
    if (dom.labLambda) dom.labLambda.value = v;
    const ln = byId('lab-lambda-num'); if (ln) ln.value = v;
    syncOutputs();
  }
  generateData();
  renderMap();
  if (rebuild) buildThreeMesh(); else updateThreeMesh();
  renderExampleCards();
  if (window.VistaReal) window.VistaReal.cambiar(id);
  const ex = EXAMPLES[id];
  if (dom.inspNote) dom.inspNote.textContent = `Ejemplo activo: ${ex.name}. ${ex.interp}`;
  if (dom.exampleSelect && dom.exampleSelect.value !== id) dom.exampleSelect.value = id;
  if (dom.compareExampleSelect && dom.compareExampleSelect.value !== id) dom.compareExampleSelect.value = id;
}

function cosInc() { return Math.cos(STATE.incidenceDeg * Math.PI / 180); }
function syncOutputs() {
  if (dom.labLambdaOut) dom.labLambdaOut.textContent = `${fmt(STATE.lambdaCm,2)} cm (${getBandName(STATE.lambdaCm)}) · 1 franja = ${fmt(STATE.lambdaCm*5,1)} mm LOS`;
  const c = cosInc();
  if (dom.labIncOut) dom.labIncOut.textContent = `${STATE.incidenceDeg}° (cos θ = ${fmt(c,2)})`;
  if (dom.labScaleOut) dom.labScaleOut.textContent = `${Math.round(STATE.scale*100)}%`;
  if (dom.labNoiseOut) dom.labNoiseOut.textContent = `${Math.round(STATE.noise*100)}%`;
  if (dom.labFringeOut) dom.labFringeOut.textContent = `${Math.round(STATE.fringe*100)}%`;
}

function fullRefresh() {
  syncOutputs();
  generateData();
  renderMap();
  updateThreeMesh();
}

function resetAll() {
  STATE.view2d = 'wrapped';
  STATE.view3d = 'wrapped';
  STATE.lambdaCm = 5.55;
  STATE.incidenceDeg = 39;
  STATE.scale = 1.0;
  STATE.noise = 0.1;
  STATE.fringe = 0.9;
  STATE.anim = false;
  STATE.animT = 1;
  STATE.palette = 'insar';
  STATE.wrapPalette = 'cyclic';
  STATE.autoScale = true;
  dom.view2dSelect.value = 'wrapped';
  dom.view3dSelect.value = 'wrapped';
  dom.labLambda.value = 56; STATE.invert = false; if (byId('invert-chk')) byId('invert-chk').checked = false; STATE.orbit = 'asc'; STATE.height3d = 'dv';
  if (byId('orbit-select')) byId('orbit-select').value = 'asc';
  if (byId('height3d-select')) byId('height3d-select').value = 'dv';
  if (dom.labInc) dom.labInc.value = 39;
  if (dom.labIncNum) dom.labIncNum.value = 39;
  dom.labScale.value = 100;
  dom.labNoise.value = 10;
  dom.labFringe.value = 90;
  if (dom.paletteSelect) dom.paletteSelect.value = 'insar';
  if (dom.wrapPaletteSelect) dom.wrapPaletteSelect.value = 'cyclic';
  if (dom.autoScaleChk) dom.autoScaleChk.checked = true;
  dom.animateBtn.textContent = 'Animar deformación';
  setExample(STATE.example);
  syncOutputs();
}

function animationTick() {
  if (STATE.anim) {
    STATE.animT += 0.008 * STATE.animDir;
    if (STATE.animT >= 1) { STATE.animT = 1; STATE.animDir = -1; }
    if (STATE.animT <= 0.15) { STATE.animT = 0.15; STATE.animDir = 1; }
    generateData();
    renderMap();
    updateThreeMesh();
  }
  requestAnimationFrame(animationTick);
}


// ---------- Tabs ----------
function initTabs() {
  const tabs = document.querySelectorAll('[data-tab]');
  const panels = document.querySelectorAll('[data-tab-panel]');
  if (!tabs.length) return;
  function activate(name) {
    tabs.forEach(t => { const on = t.dataset.tab === name; t.classList.toggle('active', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    panels.forEach(p => { const on = p.dataset.tabPanel === name; p.classList.toggle('active', on); p.hidden = !on; });
    if (name === 'laboratorio') { resizeThree(); ThreeView.needsRender = true; }
    if (name === 'ondas') { drawWaves(); }
    if (name === 'los' || name === 'comparar') { renderExtraPanels(); }
    location.hash = name;
  }
  tabs.forEach(t => t.addEventListener('click', () => activate(t.dataset.tab)));
  const initial = (location.hash || '#inicio').replace('#','');
  const valid = Array.from(tabs).some(t => t.dataset.tab === initial) ? initial : 'inicio';
  activate(valid);
}

// ---------- Custom example ----------
function buildCustomExample() {
  const c = STATE.custom;
  return {
    id: 'custom',
    name: 'Personalizado: tu ejemplo',
    type: 'Personalizado',
    pill: 'Personalizado',
    desc: 'Ejemplo creado por ti para explorar patrones InSAR.',
    caption: 'Ejemplo personalizado. Ajusta tipo, amplitud, posición y ancho para ver cómo cambian las franjas y el unwrap.',
    interp: 'Compara la fase envuelta y desenvuelta: la envuelta muestra ciclos; la desenvuelta muestra la magnitud continua con la misma escala de color.',
    extentKm: 20, lambdaCm: S1,
    topo: (X, Y) => topoFlat(X, Y, 0.5),
    // Solo movimiento vertical (en mm), en un mapa de 20 km
    model: (X, Y) => [0, 0, customShape(X / 20 + 0.5, 0.5 - Y / 20)],
  };
  function customShape(x, y) {
      const cx = c.x / 100, cy = c.y / 100;
      const dx = x - cx, dy = y - cy;
      const sig = Math.max(c.sigma, 2) / 100;
      const a = c.amp * c.sign;
      if (c.type === 'gaussian') return a * Math.exp(-(dx*dx + dy*dy) / (2*sig*sig));
      if (c.type === 'subsidence') return -Math.abs(a) * Math.exp(-(dx*dx/(2*sig*sig) + dy*dy/(2*(sig*0.7)*(sig*0.7))));
      if (c.type === 'fault') {
        const ang = (c.az || 0) * Math.PI / 180;
        const fx = dx*Math.cos(ang)-dy*Math.sin(ang);
        const fy = dx*Math.sin(ang)+dy*Math.cos(ang);
        return a * Math.tanh(fx / Math.max(sig*0.5,0.01)) * Math.exp(-(fy*fy)/(2*(sig*1.5)*(sig*1.5)));
      }
      if (c.type === 'ridge') {
        const ang = (c.az || 0) * Math.PI / 180;
        const fx = dx*Math.cos(ang)-dy*Math.sin(ang);
        return a * Math.exp(-(fx*fx)/(2*sig*sig));
      }
      return a * Math.exp(-(dx*dx + dy*dy) / (2*sig*sig));
  }
}

function ensureCustomExample() {
  EXAMPLES.custom = buildCustomExample();
  if (dom.exampleSelect && !Array.from(dom.exampleSelect.options).some(o => o.value === 'custom')) {
    const opt = document.createElement('option');
    opt.value = 'custom'; opt.textContent = 'Personalizado: tu ejemplo';
    dom.exampleSelect.appendChild(opt);
  }
  const cmpSel = byId('compare-example-select');
  if (cmpSel && !Array.from(cmpSel.options).some(o => o.value === 'custom')) {
    const opt2 = document.createElement('option');
    opt2.value = 'custom'; opt2.textContent = 'Personalizado: tu ejemplo';
    cmpSel.appendChild(opt2);
  }
}

// ---------- Init ----------
function bindDom() {
  const ids = [
    'quick-tour-btn','concept-grid','definition-title','definition-text','definition-extra',
    'wave-lambda','wave-amp','wave-shift','wave-lambda-out','wave-amp-out','wave-shift-out','wave-reading','wave-canvas',
    'example-select','view2d-select','view3d-select','lab-lambda','lab-inc','lab-scale','lab-noise','lab-fringe',
    'lab-lambda-out','lab-inc-out','lab-scale-out','lab-noise-out','lab-fringe-out','reset-btn','animate-btn',
    'map-canvas','map-title','example-pill','map-caption','colorbar','cb-min','cb-mid','cb-max',
    'three-wrap','three-canvas','three-overlay','three-caption',
    'insp-xy','insp-wrap','insp-unw','insp-disp','insp-vert','insp-inc','insp-note',
    'example-cards','glossary-search','glossary-list','glossary-term','glossary-def','glossary-why',
    'palette-select','wrap-palette-select','auto-scale-chk','color-min','color-max','colorbar-hint',
    'custom-type','custom-amp','custom-x','custom-y','custom-sigma','custom-az','custom-sign','apply-custom-btn',
    'los-canvas','los-caption','los-title','los-pill','colorbar-los','cbl-min','cbl-mid','cbl-max','colorbar-los-hint',
    'compare-example-select','compare-refresh-btn','compare-caption','cmp-wrapped','cmp-unwrapped','cmp-displacement','cmp-vertical'
  ];
  ids.forEach(id => { const el = byId(id); const key = id.replace(/-([a-z])/g, (_,c)=>c.toUpperCase()); dom[key] = el; });
  dom.quickTourBtn = byId('quick-tour-btn');
  dom.view2dSelect = byId('view2d-select');
  dom.view3dSelect = byId('view3d-select');
  dom.autoScaleChk = byId('auto-scale-chk');
}

function wireEvents() {
  if (dom.quickTourBtn) dom.quickTourBtn.addEventListener('click', () => {
    const t = document.querySelector('[data-tab="ondas"]');
    if (t) t.click(); else document.getElementById('conceptos').scrollIntoView({ behavior: 'smooth' });
  });

  function bindRangeNumber(rangeId, numId, onChange) {
    const r = byId(rangeId), n = byId(numId);
    if (!r) return;
    let lock = false;
    const syncFromRange = () => { if (lock) return; lock = true; if (n) n.value = r.value; onChange && onChange(); lock = false; };
    const syncFromNum = () => { if (lock || !n) return; let v = Number(n.value); if (!Number.isFinite(v)) return; v = Math.max(Number(r.min), Math.min(Number(r.max), v)); lock = true; r.value = v; n.value = v; onChange && onChange(); r.dispatchEvent(new Event('input', {bubbles:true})); lock = false; };
    r.addEventListener('input', syncFromRange);
    if (n) { n.addEventListener('input', syncFromNum); n.addEventListener('change', syncFromNum); n.value = r.value; }
  }
  bindRangeNumber('wave-lambda','wave-lambda-num', () => { setWaveReading(); drawWaves(); });
  bindRangeNumber('wave-amp','wave-amp-num', () => { setWaveReading(); drawWaves(); });
  bindRangeNumber('wave-shift','wave-shift-num', () => { setWaveReading(); drawWaves(); });

  dom.exampleSelect && dom.exampleSelect.addEventListener('change', e => setExample(e.target.value));
  const sync3DView = () => { /* views are independent */ };
  dom.view2dSelect && dom.view2dSelect.addEventListener('change', e => { STATE.view2d = e.target.value; STATE.view3d = (e.target.value==='amplitude' ? 'displacement':e.target.value); if(dom.view3dSelect) dom.view3dSelect.value=STATE.view3d; renderMap(); updateThreeMesh(); });
  dom.view3dSelect && dom.view3dSelect.addEventListener('change', e => { STATE.view3d = e.target.value; STATE.view2d = e.target.value; if(dom.view2dSelect) dom.view2dSelect.value=e.target.value; renderMap(); updateThreeMesh(); });

  bindRangeNumber('lab-lambda','lab-lambda-num', () => { STATE.lambdaCm = Number(dom.labLambda.value) / 10; fullRefresh(); });
  bindRangeNumber('lab-inc','lab-inc-num', () => { STATE.incidenceDeg = Number(byId('lab-inc').value); fullRefresh(); });
  bindRangeNumber('lab-scale','lab-scale-num', () => { STATE.scale = Number(dom.labScale.value) / 100; fullRefresh(); });
  bindRangeNumber('lab-noise','lab-noise-num', () => { STATE.noise = Number(dom.labNoise.value) / 100; fullRefresh(); });
  bindRangeNumber('lab-fringe','lab-fringe-num', () => { STATE.fringe = Number(dom.labFringe.value) / 100; syncOutputs(); renderMap(); updateThreeMesh(); });

  if (dom.paletteSelect) dom.paletteSelect.addEventListener('change', e => { STATE.palette = e.target.value; renderMap(); updateThreeMesh(); });
  if (dom.wrapPaletteSelect) dom.wrapPaletteSelect.addEventListener('change', e => { STATE.wrapPalette = e.target.value; renderMap(); updateThreeMesh(); });
  if (dom.autoScaleChk) dom.autoScaleChk.addEventListener('change', e => { STATE.autoScale = e.target.checked; renderMap(); updateThreeMesh(); });
  if (dom.colorMin) dom.colorMin.addEventListener('change', e => { STATE.colorMin = Number(e.target.value); renderMap(); updateThreeMesh(); });
  if (dom.colorMax) dom.colorMax.addEventListener('change', e => { STATE.colorMax = Number(e.target.value); renderMap(); updateThreeMesh(); });

  const rm = byId('relief-morph');
  if (rm) rm.addEventListener('input', () => { ThreeView.tween = null; setMorph(Number(rm.value) / 100); });
  const pb = byId('play-2d3d-btn');
  if (pb) pb.addEventListener('click', play2Dto3D);
  const ic = byId('invert-chk');
  if (ic) ic.addEventListener('change', () => { STATE.invert = ic.checked; ThreeView.refMax = 0; fullRefresh(); });
  const os = byId('orbit-select');
  if (os) os.addEventListener('change', () => { STATE.orbit = os.value; fullRefresh(); });
  const hs = byId('height3d-select');
  if (hs) hs.addEventListener('change', () => { STATE.height3d = hs.value; ThreeView.refMax = 0; updateThreeMesh(); });
  const lc = byId('contour-chk');
  if (lc) lc.addEventListener('change', () => { ThreeView.lines = lc.checked; updateThreeMesh(); });
  const sc = byId('shade-chk');
  if (sc) sc.addEventListener('change', () => { ThreeView.shade = sc.checked; updateThreeMesh(); });
  const s3 = byId('lab-sat3d');
  if (s3) s3.addEventListener('change', () => { STATE.sat3d = s3.checked; byId('lab-sat3d-op-wrap').hidden = !s3.checked; updateThreeMesh(); });
  const s3o = byId('lab-sat3d-op');
  if (s3o) s3o.addEventListener('input', () => { STATE.sat3dOp = +s3o.value / 100; byId('lab-sat3d-op-val').textContent = s3o.value + ' %'; updateThreeMesh(); });

  dom.resetBtn && dom.resetBtn.addEventListener('click', resetAll);
  dom.animateBtn && dom.animateBtn.addEventListener('click', () => {
    STATE.anim = !STATE.anim;
    dom.animateBtn.textContent = STATE.anim ? 'Pausar animación' : 'Animar deformación';
    if (!STATE.anim) { STATE.animT = 1; fullRefresh(); }
  });

  if (dom.mapCanvas) dom.mapCanvas.addEventListener('mousemove', updateInspector);
  if (dom.mapCanvas) dom.mapCanvas.addEventListener('mouseleave', clearInspector);
  if (dom.mapCanvas) dom.mapCanvas.addEventListener('click', (e) => {
    updateInspector(e);
    if (!STATE.hover) return;
    const q = [STATE.hover.i, STATE.hover.j];
    if (!STATE.profilePending) { STATE.profilePending = q; }
    else { STATE.profileAB = [STATE.profilePending, q]; STATE.profilePending = null; drawProfile(); }
    drawMapOverlay();
  });
  const pr = byId('profile-reset-btn');
  if (pr) pr.addEventListener('click', () => { STATE.profileAB = null; STATE.profilePending = null; drawMapOverlay(); drawProfile(); });
  if (dom.mapCanvas) dom.mapCanvas.addEventListener('touchmove', (e) => { if (e.touches[0]) { updateInspector(e.touches[0]); e.preventDefault(); } }, { passive: false });

  dom.glossarySearch && dom.glossarySearch.addEventListener('input', e => renderGlossary(e.target.value));

  const bindOut = (id, outId) => { const el=byId(id), out=byId(outId); if(!el||!out) return; const u=()=>out.textContent=el.value; el.addEventListener('input',u); u(); };
  bindOut('custom-amp','custom-amp-out'); bindOut('custom-x','custom-x-out'); bindOut('custom-y','custom-y-out'); bindOut('custom-sigma','custom-sigma-out'); bindOut('custom-az','custom-az-out');
  bindRangeNumber('custom-amp','custom-amp-num');
  bindRangeNumber('custom-x','custom-x-num');
  bindRangeNumber('custom-y','custom-y-num');
  bindRangeNumber('custom-sigma','custom-sigma-num');
  bindRangeNumber('custom-az','custom-az-num');
  if (dom.applyCustomBtn) dom.applyCustomBtn.addEventListener('click', () => {
    STATE.custom.type = dom.customType.value || 'gaussian';
    STATE.custom.amp = Number(dom.customAmp.value || 25);
    STATE.custom.x = Number(dom.customX.value || 50);
    STATE.custom.y = Number(dom.customY.value || 50);
    STATE.custom.sigma = Number(dom.customSigma.value || 15);
    STATE.custom.az = Number(dom.customAz.value || 0);
    STATE.custom.sign = Number(dom.customSign.value || 1);
    ensureCustomExample();
    dom.exampleSelect.value = 'custom';
    setExample('custom');
    const tab = document.querySelector('[data-tab="laboratorio"]');
    if (tab) tab.click();
  });

  window.addEventListener('resize', () => { resizeThree(); });
}

function init() {
  bindDom();
  initTabs();
  try { ensureCustomExample(); } catch(e){ console.warn(e); }
  try { renderConcepts(); } catch(e){ console.warn(e); }
  try { renderGlossary(); } catch(e){ console.warn(e); }
  try { renderExampleCards(); } catch(e){ console.warn(e); }
  try { setWaveReading(); drawWaves(); } catch(e){ console.warn(e); }
  try { syncOutputs(); } catch(e){ console.warn(e); }
  const cmpSel = byId('compare-example-select');
  if (cmpSel) {
    cmpSel.innerHTML = '';
    Object.values(EXAMPLES).forEach(ex => {
      const opt = document.createElement('option');
      opt.value = ex.id; opt.textContent = ex.name;
      cmpSel.appendChild(opt);
    });
    cmpSel.addEventListener('change', e => { try{ setExample(e.target.value); }catch(err){console.warn(err);} renderExtraPanels(); });
  }
  const cmpBtn = byId('compare-refresh-btn');
  if (cmpBtn) cmpBtn.addEventListener('click', () => { try{ renderExtraPanels(); }catch(e){console.warn(e);} });
  try { setExample('volcano'); } catch(e){ console.warn('setExample', e); }
  STATE.view3d = (STATE.view2d === 'amplitude') ? 'displacement' : STATE.view2d;
  if (dom.view3dSelect) dom.view3dSelect.value = STATE.view3d;
  if (dom.view2dSelect) dom.view2dSelect.value = STATE.view2d;
  try { initThree(); } catch(e){ console.warn('initThree', e); }
  try { wireEvents(); } catch(e){ console.warn('wireEvents', e); }
  try { renderMap(); } catch(e){ console.warn(e); }
  try { updateThreeMesh(); } catch(e){ console.warn(e); }
  try { renderExtraPanels(); } catch(e){ console.warn(e); }
  requestAnimationFrame(animationTick);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();