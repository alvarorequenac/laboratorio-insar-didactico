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

const EXAMPLES = {
  volcano: {
    id: 'volcano',
    name: 'Ficticio: Volcán inflándose',
    type: 'Ficticio',
    pill: 'Ficticio',
    desc: 'Uplift central con subsidencia anular: un patrón más realista que un domo simple.',
    caption: 'Ejemplo ficticio: inflación volcánica con subsidencia alrededor. Hay zonas que se acercan al satélite (positivo) y otras que se alejan (negativo), según la barra de color.',
    interp: 'No es solo un domo: el centro se eleva y alrededor aparece subsidencia. Por eso ves cambio de signo en la escala y franjas que cambian de sentido. Revisa la barra de color para interpretar qué color es mayor o menor.',
    generate: (x, y, t) => {
      const dx = x - 0.5, dy = y - 0.45;
      const r2 = dx * dx + dy * dy;
      const uplift = 42 * Math.exp(-r2 / 0.012);
      const subsidence = -18 * Math.exp(-r2 / 0.045);
      return (uplift + subsidence) * t;
    }
  },
  subsidence: {
    id: 'subsidence',
    name: 'Ficticio: Subsidencia urbana',
    type: 'Ficticio',
    pill: 'Ficticio',
    desc: 'El suelo se hunde en una cuenca, por ejemplo por extracción de agua o compactación.',
    caption: 'Ejemplo ficticio: subsidencia. El desplazamiento negativo en LOS (alejándose del satélite, según convención usada aquí) forma una cubeta.',
    interp: 'Una zona con valores negativos persistentes puede indicar hundimiento. La forma alargada o de cuenca ayuda a relacionarlo con procesos como extracción de agua subterránea.',
    generate: (x, y, t) => {
      const dx = (x - 0.52) * 1.2, dy = (y - 0.55) * 0.9;
      const bowl = -32 * Math.exp(-(dx * dx / 0.03 + dy * dy / 0.015));
      const local = -8 * Math.exp(-((x - 0.35) ** 2 + (y - 0.35) ** 2) / 0.004);
      return (bowl + local) * t;
    }
  },
  fault: {
    id: 'fault',
    name: 'Ficticio: Falla/coseísmico',
    type: 'Ficticio',
    pill: 'Ficticio',
    desc: 'Un terremoto produce un salto de deformación a ambos lados de una falla.',
    caption: 'Ejemplo ficticio: deformación coseísmica. Se observa un cambio fuerte cerca de la falla. El unwrap ayuda a ver la magnitud total sin saltos de 2π.',
    interp: 'Los gradientes altos cerca de la línea de falla y el cambio de signo entre bloques son pistas típicas. La geometría LOS puede hacer que un movimiento horizontal se vea como acercamiento/alejamiento.',
    generate: (x, y, t) => {
      // Falla inclinada con dos lóbulos simples
      const fx = (x - 0.5) * Math.cos(-0.4) - (y - 0.5) * Math.sin(-0.4);
      const fy = (x - 0.5) * Math.sin(-0.4) + (y - 0.5) * Math.cos(-0.4);
      const step = 22 * Math.tanh(fx * 18);
      const lobe1 = 18 * Math.exp(-((fx - 0.08) ** 2 / 0.01 + (fy - 0.12) ** 2 / 0.03));
      const lobe2 = -16 * Math.exp(-((fx + 0.08) ** 2 / 0.01 + (fy + 0.12) ** 2 / 0.03));
      return (step + lobe1 + lobe2) * t;
    }
  },
  real: {
    id: 'real',
    name: 'Real simplificado: Volcán La Cumbre (2020)',
    type: 'Real simplificado',
    pill: 'Real simplificado',
    desc: 'Inspirado en el caso de la erupción de La Cumbre, Isla Fernandina (Galápagos, enero 2020), observado por Sentinel-1.',
    caption: 'Ejemplo real simplificado, inspirado en observaciones Sentinel-1 publicadas sobre La Cumbre (2020). No es un producto oficial; se simplificó para enseñar patrones de fase y unwrap.',
    interp: 'En casos reales, busca la forma del patrón, la escala de desplazamiento, la coherencia y el contexto geológico. Aquí se muestra un patrón sintético simplificado con geometría tipo caldera para práctica didáctica.',
    generate: (x, y, t) => {
      // Patrón simplificado tipo caldera/fisura: hundimiento central + lóbulo
      const dx = x - 0.48, dy = y - 0.5;
      const r2 = dx * dx + dy * dy;
      const caldera = -45 * Math.exp(-r2 / 0.012);
      const flank = 20 * Math.exp(-((x - 0.62) ** 2 + (y - 0.42) ** 2) / 0.008);
      const fissure = 12 * Math.exp(-(( (x - 0.52) * 0.8 + (y - 0.45) * 0.6) ** 2 / 0.001 + ((x - 0.52) * -0.6 + (y - 0.45) * 0.8) ** 2 / 0.02));
      return (caldera + flank + fissure) * t;
    }
  },
  laguna_maule: {
    id: 'laguna_maule',
    name: 'Real simplificado: Laguna del Maule (Chile)',
    type: 'Real simplificado',
    pill: 'Real Chile',
    desc: 'Inspirado en el uplift volcánico de larga duración observado en Laguna del Maule, Chile.',
    caption: 'Ejemplo real simplificado inspirado en observaciones InSAR publicadas de Laguna del Maule (Chile), conocido por uplift sostenido. Representación didáctica, no producto oficial.',
    interp: 'Laguna del Maule es un caso clásico de inflación volcánica detectada por InSAR. Observa el patrón amplio de acercamiento en LOS y compáralo con la barra de color.',
    generate: (x, y, t) => {
      const dx = (x - 0.52), dy = (y - 0.48) * 1.25;
      const r2 = dx*dx + dy*dy;
      const uplift = 55 * Math.exp(-r2 / 0.020);
      const flank = -8 * Math.exp(-((x-0.35)**2 + (y-0.62)**2) / 0.01);
      return (uplift + flank) * t;
    }
  },
  cordon_caulle: {
    id: 'cordon_caulle',
    name: 'Real simplificado: Cordón Caulle (Chile)',
    type: 'Real simplificado',
    pill: 'Real Chile',
    desc: 'Inspirado en señales de deformación observadas por InSAR en el sistema Cordón Caulle, Chile.',
    caption: 'Ejemplo real simplificado inspirado en observaciones InSAR publicadas de Cordón Caulle (Chile). Patrón didáctico con subsidencia dominante y variación espacial. No es producto oficial.',
    interp: 'En Cordón Caulle, InSAR ha sido útil para estudiar deformación magmática/hidrotermal. Observa el signo LOS, la extensión y el gradiente, y compara envuelto vs desenvuelto.',
    generate: (x, y, t) => {
      const dx = (x - 0.48), dy = (y - 0.52);
      const r2 = dx*dx + dy*dy;
      const subs = -48 * Math.exp(-r2 / 0.016);
      const lobe = 14 * Math.exp(-((x-0.63)**2 + (y-0.40)**2) / 0.006);
      return (subs + lobe) * t;
    }
  }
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
  lambdaCm: 5.6,
  incidenceDeg: 39,
  scale: 1.0,
  noise: 0.1,
  fringe: 0.9,
  anim: false,
  animT: 1,
  animDir: -1,
  gridN: 120,
  data: null,
  hover: null,
  palette: 'bwr',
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

function generateData() {
  const ex = EXAMPLES[STATE.example];
  const N = STATE.gridN;
  const disp = new Float32Array(N * N);
  const unw = new Float32Array(N * N);
  const wrap = new Float32Array(N * N);
  const amp = new Float32Array(N * N);
  const rand = makeNoise(42 + STATE.example.length * 1000);
  const lambdaM = STATE.lambdaCm / 100;
  let minD = Infinity, maxD = -Infinity;

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = i / (N - 1);
      const y = j / (N - 1);
      let dmm = ex.generate(x, y, STATE.animT) * STATE.scale;
      // Ruido atmosférico suave
      const n = (rand() - 0.5) * 2;
      const slow = Math.sin(x * 4.2 + 1.2) * Math.cos(y * 3.7 - 0.8) * 5;
      dmm += (slow + n * 3) * STATE.noise;
      const idx = j * N + i;
      disp[idx] = dmm;
      const dM = dmm / 1000;
      const phi = 4 * Math.PI * dM / lambdaM;
      unw[idx] = phi;
      wrap[idx] = wrapPhase(phi);
      // Amplitud sintética para contexto
      const base = 0.55 + 0.25 * Math.sin(x * 18) * Math.cos(y * 16) + 0.08 * (rand() - 0.5);
      const decor = Math.abs(dmm) > 45 ? -0.08 : 0;
      amp[idx] = clamp(base + decor, 0.05, 1);
      if (dmm < minD) minD = dmm;
      if (dmm > maxD) maxD = dmm;
    }
  }
  STATE.data = { N, disp, unw, wrap, amp, minD, maxD, example: ex };
}

function fmt(v, digits = 2) { return Number(v).toFixed(digits); }

function getBandName(cm) {
  if (cm <= 8) return 'X/C alta';
  if (cm <= 12) return 'C';
  if (cm <= 30) return 'L';
  return 'L/P';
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
  dom.waveReading.textContent = `Con ?=${fmt(lambdaCm / 10, 2)} cm y dLOS=${shiftMm} mm (${dir}), Δφ = 4π/λ ? dLOS = ${fmt(dphi, 2)} rad (${fmt(cycles, 2)} ciclos).`;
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
  ctx.font = '14px "Space Grotesk", sans-serif';
  ctx.fillText(`Δφ = ${fmt(dphi, 2)} rad`, Math.min(x1 + 8, W - 160), yMark + 4);

  // labels
  ctx.fillStyle = '#52606d'; ctx.font = '13px "IBM Plex Sans", sans-serif';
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
  return (PALETTES[name] || PALETTES.bwr).stops;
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
  for (let i = 0; i < unw.length; i++) { if (unw[i] < uMin) uMin = unw[i]; if (unw[i] > uMax) uMax = unw[i]; }
  const uAbs = Math.max(Math.abs(uMin), Math.abs(uMax), 1e-6);

  if (view === 'wrapped') return { min: -Math.PI, max: Math.PI, unit: 'rad', label: 'Fase envuelta' };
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
function renderMap() {
  if (!STATE.data) return;
  const { N, disp, unw, wrap, amp } = STATE.data;
  const canvas = dom.mapCanvas;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const img = ctx.createImageData(N, N);
  const view = STATE.view2d;
  const scale = getColorScale(view);

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const idx = j * N + i;
      let rgba;
      if (view === 'wrapped') {
        rgba = wrapColor(wrap[idx], STATE.fringe);
        const a = 0.85 + 0.15 * amp[idx];
        rgba = [Math.round(rgba[0] * a), Math.round(rgba[1] * a), Math.round(rgba[2] * a), 255];
      } else if (view === 'unwrapped') {
        rgba = divergingColor(unw[idx], scale.min, scale.max);
      } else if (view === 'displacement') {
        rgba = divergingColor(disp[idx], scale.min, scale.max);
      } else if (view === 'vertical') {
        const dv = disp[idx] / Math.max(cosInc(), 0.2);
        rgba = divergingColor(dv, scale.min, scale.max);
      } else {
        rgba = amplitudeColor(amp[idx]);
      }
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

  drawColorbar(view, scale);
  updateMapText(view);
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
  const digits = (view === 'displacement' || view === 'vertical') ? 0 : 2;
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
    if (view === 'wrapped') hint.textContent = 'Los colores ciclan cada 2π: un ciclo = una franja. Convención: Δφ = 4π/λ · dLOS, dLOS > 0 = acercamiento al satélite.';
    else if (view === 'amplitude') hint.textContent = 'Más claro = mayor amplitud de retorno radar (contexto, no es desplazamiento).';
    else if (view === 'vertical') { const unit = scale.unit ? ` ${scale.unit}` : ''; hint.textContent = `dV estimado = dLOS/cos(θ), θ=${STATE.incidenceDeg}°. Escala: ${fmt(scale.min,0)}${unit} → ${fmt(scale.max,0)}${unit}. Supone movimiento puramente vertical.`; }
    else { const unit = scale.unit ? ` ${scale.unit}` : ''; hint.textContent = `dLOS > 0 = acercamiento al satélite (rango disminuye). Escala: ${fmt(scale.min,0)}${unit} → ${fmt(scale.max,0)}${unit}.`; }
  }
  const hint3 = byId('colorbar3d-hint');
  if (hint3) {
    if (v3 === 'wrapped') hint3.textContent = '3D: fase envuelta cíclica. Los escalones son ciclos de 2π, no relieve físico.';
    else if (v3 === 'vertical') hint3.textContent = `3D: dV estimado = dLOS/cos(θ), θ=${STATE.incidenceDeg}°. Misma paleta/escala que 2D. Supone movimiento vertical puro.`;
    else hint3.textContent = '3D: dLOS con misma paleta/escala que 2D. Altura = dLOS (no elevación vertical real del terreno).';
  }
}

function updateMapText(view) {
  const ex = STATE.data.example;
  const titles = { wrapped: 'Interferograma 2D (fase envuelta)', unwrapped: 'Fase desenvuelta 2D', displacement: 'Desplazamiento LOS 2D (dLOS)', vertical: 'Desplazamiento vertical estimado 2D (dV)', amplitude: 'Amplitud SAR (contexto)' };
  dom.mapTitle.textContent = titles[view] || 'Mapa 2D';
  dom.examplePill.textContent = ex.pill;
  let dir = '';
  if (view === 'displacement') dir = ' Convención: dLOS > 0 = acercamiento al satélite (rango disminuye). La barra de color muestra dLOS en mm.';
  else if (view === 'vertical') dir = ` Convención: dV = dLOS/cos(θ), θ=${STATE.incidenceDeg}°. Supone movimiento puramente vertical; no es una medición vertical directa.`;
  else if (view === 'unwrapped') dir = ' Fase desenvuelta proporcional a dLOS (Δφ = 4π/λ ? dLOS).';
  else if (view === 'wrapped') dir = ' Fase envuelta en [-?, ?]: los ciclos de color (franjas) representan cambios de fase de 2π.';
  dom.mapCaption.textContent = ex.caption + dir;
}




// ---------- 3D view (Three.js, simple orbit) ----------
const ThreeView = {
  ok: false, scene: null, camera: null, renderer: null, mesh: null, geom: null,
  colors: null, frame: null, dragging: false, lastX: 0, lastY: 0,
  theta: 0.8, phi: 1.05, radius: 170, target: null, needsRender: true,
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
    const light = new THREE.DirectionalLight(0xffffff, 0.95);
    light.position.set(80, 120, 100);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const grid = new THREE.GridHelper(140, 10, 0x94a3b8, 0xcbd5e1);
    grid.position.y = -28;
    scene.add(grid);

    ThreeView.ok = true; ThreeView.scene = scene; ThreeView.camera = camera; ThreeView.renderer = renderer;
    ThreeView.target = new THREE.Vector3(0, 0, 0);

    // Mouse/touch orbit
    const onDown = (e) => { ThreeView.dragging = true; ThreeView.lastX = e.clientX; ThreeView.lastY = e.clientY; canvas.setPointerCapture?.(e.pointerId); };
    const onMove = (e) => {
      if (!ThreeView.dragging) return;
      const dx = e.clientX - ThreeView.lastX, dy = e.clientY - ThreeView.lastY;
      ThreeView.lastX = e.clientX; ThreeView.lastY = e.clientY;
      ThreeView.theta -= dx * 0.008;
      ThreeView.phi = clamp(ThreeView.phi - dy * 0.008, 0.25, 1.45);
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

function buildThreeMesh() {
  if (!ThreeView.ok || !STATE.data) return;
  const N = STATE.gridN;
  const seg = N - 1;
  if (ThreeView.mesh) {
    ThreeView.scene.remove(ThreeView.mesh);
    ThreeView.geom.dispose();
    ThreeView.mesh.material.dispose();
  }
  const geom = new THREE.PlaneGeometry(120, 120, seg, seg);
  geom.rotateX(-Math.PI / 2);
  const colors = new Float32Array(geom.attributes.position.count * 3);
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.05 });
  const mesh = new THREE.Mesh(geom, mat);
  ThreeView.mesh = mesh; ThreeView.geom = geom; ThreeView.colors = colors;
  ThreeView.scene.add(mesh);
  updateThreeMesh();
}

function updateThreeMesh() {
  if (!ThreeView.ok || !STATE.data || !ThreeView.geom) return;
  const { N, disp, unw, wrap } = STATE.data;
  const pos = ThreeView.geom.attributes.position;
  const col = ThreeView.geom.attributes.color;
  const view = (STATE.view2d === 'amplitude') ? 'displacement' : STATE.view2d;
  STATE.view3d = view;
  if (dom.view3dSelect) dom.view3dSelect.value = view;
  const scale = getColorScale(view);
  const maxAbs = Math.max(Math.abs(scale.min), Math.abs(scale.max), 1e-6);
  const cosI = Math.max(cosInc(), 0.2);

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const idx = j * N + i;
      const vi = j * N + i;
      let h = 0;
      let rgba;
      if (view === 'unwrapped') {
        h = (unw[idx] / maxAbs) * 28;
        rgba = divergingColor(unw[idx], scale.min, scale.max);
      } else if (view === 'displacement') {
        h = (disp[idx] / maxAbs) * 28;
        rgba = divergingColor(disp[idx], scale.min, scale.max);
      } else if (view === 'vertical') {
        const dv = disp[idx] / cosI;
        h = (dv / maxAbs) * 28;
        rgba = divergingColor(dv, scale.min, scale.max);
      } else {
        h = (wrap[idx] / Math.PI) * 10;
        rgba = wrapColor(wrap[idx], 1);
      }
      pos.setY(vi, h);
      col.setXYZ(vi, rgba[0] / 255, rgba[1] / 255, rgba[2] / 255);
    }
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  ThreeView.geom.computeVertexNormals();
  ThreeView.needsRender = true;
  const cap = {
    unwrapped: '3D: fase desenvuelta. Misma paleta y escala que 2D. Altura = fase continua (rad), no elevación del terreno.',
    displacement: '3D: desplazamiento LOS (dLOS). Misma paleta/escala que 2D. Altura = dLOS; dLOS > 0 indica acercamiento al satélite (rango disminuye). No es elevación vertical real.',
    vertical: `3D: desplazamiento vertical estimado (dV = dLOS/cos θ, θ=${STATE.incidenceDeg}°). Supone movimiento puramente vertical. Altura y color representan la misma magnitud estimada.`,
    wrapped: '3D: fase envuelta. Misma paleta cíclica que 2D; los saltos de 2π se ven como escalones de fase, no como relieve físico.'
  };
  dom.threeCaption.textContent = cap[view] || cap.unwrapped;
}



function threeLoop() {
  if (!ThreeView.ok) return;
  requestAnimationFrame(threeLoop);
  if (!ThreeView.needsRender && !STATE.anim) return;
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
  const cosI = Math.max(cosInc(), 0.2);
  const dv = d / cosI;
  dom.inspXy.textContent = `${i}, ${j}`;
  dom.inspWrap.textContent = `${fmt(w,2)} rad`;
  dom.inspUnw.textContent = `${fmt(u,2)} rad`;
  dom.inspDisp.textContent = `${fmt(d,1)} mm`;
  if (dom.inspVert) dom.inspVert.textContent = `${fmt(dv,1)} mm`;
  if (dom.inspInc) dom.inspInc.textContent = `${STATE.incidenceDeg}?`;
  let note = '';
  if (d > 0.5) note = `dLOS = ${fmt(d,1)} mm > 0: acercamiento al satélite (rango disminuye). dV estimado = ${fmt(dv,1)} mm (supuesto vertical puro, θ=${STATE.incidenceDeg}°).`;
  else if (d < -0.5) note = `dLOS = ${fmt(d,1)} mm < 0: alejamiento del satélite (rango aumenta). dV estimado = ${fmt(dv,1)} mm (supuesto vertical puro, θ=${STATE.incidenceDeg}°).`;
  else note = `dLOS ≈ 0 mm: cambio LOS muy pequeño en este píxel. dV estimado ≈ ${fmt(dv,1)} mm.`;
  dom.inspNote.textContent = note;
}
function clearInspector() {
  if (!dom.inspXy) return;
  dom.inspXy.textContent = '-'; dom.inspWrap.textContent = '-'; dom.inspUnw.textContent = '-'; dom.inspDisp.textContent = '-';
  if (dom.inspVert) dom.inspVert.textContent = '-';
  if (dom.inspInc) dom.inspInc.textContent = `${STATE.incidenceDeg}?`;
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
    b.className = `example-card ${ex.id === STATE.example ? 'active' : ''} ${ex.id === 'real' ? 'real' : ''}`;
    b.innerHTML = `<div class="etype">${ex.type}</div><h3>${ex.name.replace('Ficticio: ','').replace('Real simplificado: ','')}</h3><p>${ex.desc}</p>`;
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
  generateData();
  renderMap();
  updateThreeMesh();
  renderExampleCards();
  const ex = EXAMPLES[id];
  dom.inspNote.textContent = `Ejemplo activo: ${ex.name}. ${ex.interp}`;
}

function cosInc() { return Math.cos(STATE.incidenceDeg * Math.PI / 180); }
function syncOutputs() {
  dom.labLambdaOut.textContent = `${fmt(STATE.lambdaCm/10,2)} cm (${getBandName(STATE.lambdaCm/10)})`;
  const c = cosInc();
  if (dom.labIncOut) dom.labIncOut.textContent = `${STATE.incidenceDeg}? (cos ? = ${fmt(c,2)})`;
  dom.labScaleOut.textContent = `${Math.round(STATE.scale*100)}%`;
  dom.labNoiseOut.textContent = `${Math.round(STATE.noise*100)}%`;
  dom.labFringeOut.textContent = `${Math.round(STATE.fringe*100)}%`;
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
  STATE.lambdaCm = 5.6;
  STATE.incidenceDeg = 39;
  STATE.scale = 1.0;
  STATE.noise = 0.1;
  STATE.fringe = 0.9;
  STATE.anim = false;
  STATE.animT = 1;
  STATE.palette = 'bwr';
  STATE.wrapPalette = 'cyclic';
  STATE.autoScale = true;
  dom.view2dSelect.value = 'wrapped';
  dom.view3dSelect.value = 'wrapped';
  dom.labLambda.value = 56;
  if (dom.labInc) dom.labInc.value = 39;
  if (dom.labIncNum) dom.labIncNum.value = 39;
  dom.labScale.value = 100;
  dom.labNoise.value = 10;
  dom.labFringe.value = 90;
  if (dom.paletteSelect) dom.paletteSelect.value = 'bwr';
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
    generate: (x, y, t) => {
      const cx = c.x / 100, cy = c.y / 100;
      const dx = x - cx, dy = y - cy;
      const sig = Math.max(c.sigma, 2) / 100;
      const a = c.amp * c.sign * t;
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
  };
}

function ensureCustomExample() {
  EXAMPLES.custom = buildCustomExample();
  if (!Array.from(dom.exampleSelect.options).some(o => o.value === 'custom')) {
    const opt = document.createElement('option');
    opt.value = 'custom'; opt.textContent = 'Personalizado: tu ejemplo';
    dom.exampleSelect.appendChild(opt);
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
    'custom-type','custom-amp','custom-x','custom-y','custom-sigma','custom-az','custom-sign','apply-custom-btn'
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
    if (t) t.click(); else document.getElementById('conceptos')?.scrollIntoView({ behavior: 'smooth' });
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

  dom.exampleSelect.addEventListener('change', e => setExample(e.target.value));
  const sync3DView = () => { /* views are independent */ };
  dom.view2dSelect.addEventListener('change', e => { STATE.view2d = e.target.value; STATE.view3d = (e.target.value==='amplitude'?'displacement':e.target.value); if(dom.view3dSelect) dom.view3dSelect.value=STATE.view3d; renderMap(); updateThreeMesh(); });
  dom.view3dSelect.addEventListener('change', e => { STATE.view3d = e.target.value; STATE.view2d = e.target.value; if(dom.view2dSelect) dom.view2dSelect.value=e.target.value; renderMap(); updateThreeMesh(); });

  bindRangeNumber('lab-lambda','lab-lambda-num', () => { STATE.lambdaCm = Number(dom.labLambda.value) / 10; fullRefresh(); });
  bindRangeNumber('lab-inc','lab-inc-num', () => { STATE.incidenceDeg = Number(byId('lab-inc').value); syncOutputs(); renderMap(); updateThreeMesh(); });
  bindRangeNumber('lab-scale','lab-scale-num', () => { STATE.scale = Number(dom.labScale.value) / 100; fullRefresh(); });
  bindRangeNumber('lab-noise','lab-noise-num', () => { STATE.noise = Number(dom.labNoise.value) / 100; fullRefresh(); });
  bindRangeNumber('lab-fringe','lab-fringe-num', () => { STATE.fringe = Number(dom.labFringe.value) / 100; syncOutputs(); renderMap(); });

  if (dom.paletteSelect) dom.paletteSelect.addEventListener('change', e => { STATE.palette = e.target.value; renderMap(); updateThreeMesh(); });
  if (dom.wrapPaletteSelect) dom.wrapPaletteSelect.addEventListener('change', e => { STATE.wrapPalette = e.target.value; renderMap(); updateThreeMesh(); });
  if (dom.autoScaleChk) dom.autoScaleChk.addEventListener('change', e => { STATE.autoScale = e.target.checked; renderMap(); updateThreeMesh(); });
  if (dom.colorMin) dom.colorMin.addEventListener('change', e => { STATE.colorMin = Number(e.target.value); renderMap(); updateThreeMesh(); });
  if (dom.colorMax) dom.colorMax.addEventListener('change', e => { STATE.colorMax = Number(e.target.value); renderMap(); updateThreeMesh(); });

  dom.resetBtn.addEventListener('click', resetAll);
  dom.animateBtn.addEventListener('click', () => {
    STATE.anim = !STATE.anim;
    dom.animateBtn.textContent = STATE.anim ? 'Pausar animación' : 'Animar deformación';
    if (!STATE.anim) { STATE.animT = 1; fullRefresh(); }
  });

  dom.mapCanvas.addEventListener('mousemove', updateInspector);
  dom.mapCanvas.addEventListener('mouseleave', clearInspector);
  dom.mapCanvas.addEventListener('click', updateInspector);
  dom.mapCanvas.addEventListener('touchmove', (e) => { if (e.touches[0]) { updateInspector(e.touches[0]); e.preventDefault(); } }, { passive: false });

  dom.glossarySearch.addEventListener('input', e => renderGlossary(e.target.value));

  const bindOut = (id, outId) => { const el=byId(id), out=byId(outId); if(!el||!out) return; const u=()=>out.textContent=el.value; el.addEventListener('input',u); u(); };
  bindOut('custom-amp','custom-amp-out'); bindOut('custom-x','custom-x-out'); bindOut('custom-y','custom-y-out'); bindOut('custom-sigma','custom-sigma-out'); bindOut('custom-az','custom-az-out');
  bindRangeNumber('custom-amp','custom-amp-num');
  bindRangeNumber('custom-x','custom-x-num');
  bindRangeNumber('custom-y','custom-y-num');
  bindRangeNumber('custom-sigma','custom-sigma-num');
  bindRangeNumber('custom-az','custom-az-num');
  if (dom.applyCustomBtn) dom.applyCustomBtn.addEventListener('click', () => {
    STATE.custom.type = dom.customType?.value || 'gaussian';
    STATE.custom.amp = Number(dom.customAmp?.value || 25);
    STATE.custom.x = Number(dom.customX?.value || 50);
    STATE.custom.y = Number(dom.customY?.value || 50);
    STATE.custom.sigma = Number(dom.customSigma?.value || 15);
    STATE.custom.az = Number(dom.customAz?.value || 0);
    STATE.custom.sign = Number(dom.customSign?.value || 1);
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
  ensureCustomExample();
  renderConcepts();
  renderGlossary();
  renderExampleCards();
  setWaveReading();
  drawWaves();
  syncOutputs();
  setExample('volcano');
  STATE.view3d = (STATE.view2d === 'amplitude') ? 'displacement' : STATE.view2d;
  if (dom.view3dSelect) dom.view3dSelect.value = STATE.view3d;
  if (dom.view2dSelect) dom.view2dSelect.value = STATE.view2d;
  initThree();
  wireEvents();
  renderMap(); updateThreeMesh();
  requestAnimationFrame(animationTick);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();