/* =====================================================================
   Pestaña "Datos reales": interferogramas Sentinel-1 de COMET-LiCSAR.
   Archivo independiente de app.js para que sea fácil de modificar.
   - Los ejemplos se definen en datos-reales/catalogo.js
   - Cada ejemplo es un archivo datos-reales/interferogramas/<id>.js
     (generado con herramientas/preparar_licsar.py) y, opcional,
     datos-reales/imagenes/<id>.sat.js (herramientas/imagen_satelital.py)
   - También se puede abrir un GeoTIFF de LiCSAR directamente (botón).
   Convención de signo (igual que LiCSBAS): dLOS = -fase·λ/4π,
   positivo = el suelo se ACERCA al satélite (p. ej. alzamiento).
   ===================================================================== */
(function () {
  'use strict';
  const DATOS = {};           // id -> datos decodificados
  const ESPERANDO = {};       // id -> callbacks mientras carga el script
  const R = {                 // estado de la pestaña
    item: null, d: null,
    vista: 'wrapped', cicloCm: 2.77, umbralCc: 0, invertir: false,
    rangoCm: null, clic: 'perfil', perfil: null, ref: null, pend: null,
    altura3d: 'topo', exag: 3, sombra: true,
    refCampo: {}, mogi: null, rellenar: true, mezcla: 0, sat3d: false, sat3dOp: 0.5, cmp: true, cursor: null, cortina: 0.5,
  };
  const NU = 0.25;   // razón de Poisson para el modelo de Mogi
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Colores (iguales a la app: arcoíris) ----------
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }
  const colCiclico = (t) => hsl(360 * t, 0.85, 0.52);          // t 0..1 (una vuelta)
  const colContinuo = (t) => hsl(15 + 330 * clamp(t, 0, 1), 0.85, 0.52);
  const colGris = (t) => { const g = Math.round(20 + 215 * clamp(t, 0, 1)); return [g, g, g]; };
  const colTopo = (t) => {
    const st = [[0, [70, 120, 70]], [0.35, [170, 160, 100]], [0.7, [150, 110, 80]], [1, [245, 245, 245]]];
    t = clamp(t, 0, 1);
    for (let i = 0; i < st.length - 1; i++) {
      if (t <= st[i + 1][0]) { const f = (t - st[i][0]) / (st[i + 1][0] - st[i][0]); return st[i][1].map((c, k) => Math.round(c + (st[i + 1][1][k] - c) * f)); }
    }
    return st[st.length - 1][1];
  };
  const SIN_DATO = [205, 210, 216], BAJA_COH = [128, 132, 138];

  // ---------- Carga de datos ----------
  window.registrarDatoReal = function (o) {
    const d = decodificar(o);
    DATOS[o.id] = d;
    (ESPERANDO[o.id] || []).forEach((f) => f(d));
    delete ESPERANDO[o.id];
  };
  // ---------- Imagen en color real (datos-reales/imagenes/<id>.sat.js, opcional) ----------
  const IMAGENES = {};        // id -> { img, credito, listo } | { pend } | { falta }
  window.registrarImagenReal = function (id, o) {
    const img = new Image(), reg = { img, credito: o.credito || '', anio: o.anio, listo: false };
    IMAGENES[id] = reg;
    img.onload = () => { reg.listo = true; if (R.item && R.item.id === id && R.d) { sincronizarControles(); redibujar(true); panelRealidad(); } };
    img.src = o.src;
  };
  function cargarImagen(item) {
    if (IMAGENES[item.id] || item.tipo === 'propio') return;
    IMAGENES[item.id] = { pend: true };
    const s = document.createElement('script'); s.src = 'datos-reales/imagenes/' + item.id + '.sat.js';
    s.onerror = () => { IMAGENES[item.id] = { falta: true }; if (R.item && R.item.id === item.id) panelRealidad(); };
    document.head.appendChild(s);
  }
  function sat() { const s = R.item && IMAGENES[R.item.id]; return s && s.listo ? s : null; }
  function b64(s) { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function decodificar(o) {
    const n = o.w * o.h;
    const ui = new Int16Array(b64(o.unw.datos).buffer);
    const unw = new Float32Array(n);
    for (let i = 0; i < n; i++) unw[i] = ui[i] === -32768 ? NaN : ui[i] * o.unw.escala;
    let cc = null, hgt = null;
    if (o.cc) { const c = b64(o.cc); cc = new Float32Array(n); for (let i = 0; i < n; i++) cc[i] = c[i] / 255; }
    if (o.hgt) { const h = new Int16Array(b64(o.hgt).buffer); hgt = Float32Array.from(h); }
    const campo = {};   // campos extra en cm (de la descomposición ascendente + descendente)
    ['los2', 'vertical', 'este'].forEach((k) => {
      if (!o[k]) return;
      const q = new Int16Array(b64(o[k]).buffer), f = new Float32Array(n);
      for (let i = 0; i < n; i++) f[i] = q[i] === -32768 ? NaN : q[i] / 100;
      campo[k] = f;
    });
    return preparar({ w: o.w, h: o.h, norte: o.norte, oeste: o.oeste, dlat: o.dlat, dlon: o.dlon,
      heading: o.heading, inc: o.incidencia, lambda: o.lambda || 0.0555, frame: o.frame, par: o.par, unw, cc, hgt,
      lv: o.lv, campo, frame2: o.frame2, par2: o.par2, heading2: o.heading2, lv2: o.lv2 });
  }
  function preparar(d) {
    const latC = d.norte - d.h * d.dlat / 2;
    d.dxKm = d.dlon * 111.32 * Math.cos(latC * Math.PI / 180);
    d.dyKm = d.dlat * 110.57;
    if (d.hgt) { let a = Infinity, b = -Infinity; for (const v of d.hgt) { if (v < a) a = v; if (v > b) b = v; } d.hmin = a; d.hmax = b; }
    d.campo = d.campo || {};
    // versión con los huecos pequeños rellenados (para que el mapa no quede "picado")
    d.unwOrig = d.unw; d.unwFill = rellenarHuecos(d.unw, d.w, d.h);
    d.campoOrig = d.campo; d.campoFill = {};
    Object.keys(d.campo).forEach((k) => { d.campoFill[k] = rellenarHuecos(d.campo[k], d.w, d.h); });
    if (!d.lv) {   // vector suelo→satélite aproximado desde rumbo e incidencia (radar mira a la derecha)
      const hd = d.heading * Math.PI / 180, th = d.inc * Math.PI / 180;
      d.lv = [-Math.sin(th) * Math.cos(hd), Math.sin(th) * Math.sin(hd), Math.cos(th)];
    }
    return d;
  }
  // Rellena huecos (NaN) de hasta ~20 píxeles promediando vecinos válidos; mar y lagos grandes quedan vacíos.
  function rellenarHuecos(a, w, h) {
    let cur = Float32Array.from(a);
    for (let pasada = 0; pasada < 10; pasada++) {
      const nxt = Float32Array.from(cur); let cambios = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (cur[i] === cur[i]) continue;
        let s = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const v = cur[yy * w + xx]; if (v === v) { s += v; n++; }
        }
        if (n >= 3) { nxt[i] = s / n; cambios++; }
      }
      cur = nxt; if (!cambios) break;
    }
    // si quedó un hueco grande (mar, lago, fuera del frame) se deja vacío: se deshace lo rellenado alrededor de él
    const out = Float32Array.from(cur), hueco = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) if (cur[i] !== cur[i]) hueco[i] = 1;
    for (let pasada = 0; pasada < 10; pasada++) {
      const nx = Uint8Array.from(hueco);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (!hueco[i]) continue;
        for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && a[j] !== a[j]) nx[j] = 1;
      }
      hueco.set(nx);
    }
    for (let i = 0; i < w * h; i++) if (hueco[i]) out[i] = NaN;
    return out;
  }
  function aplicarRelleno() {
    const d = R.d; if (!d) return;
    d.unw = R.rellenar ? d.unwFill : d.unwOrig;
    d.campo = R.rellenar ? d.campoFill : d.campoOrig;
  }
  function cargar(item, cb) {
    if (DATOS[item.id]) return cb(DATOS[item.id]);
    (ESPERANDO[item.id] = ESPERANDO[item.id] || []).push(cb);
    if (ESPERANDO[item.id].length > 1) return;
    const s = document.createElement('script');
    s.src = 'datos-reales/interferogramas/' + item.id + '.js';
    s.onerror = () => { msg('No se encontró datos-reales/interferogramas/' + item.id + '.js'); delete ESPERANDO[item.id]; };
    document.head.appendChild(s);
  }
  function msg(t) { const e = $('real-msg'); if (e) { e.textContent = t; e.hidden = !t; } }

  // ---------- Magnitudes derivadas ----------
  function losCm(i) {     // desplazamiento LOS (cm), + = hacia el satélite, relativo a la referencia
    const d = R.d; const u = d.unw[i];
    if (u !== u) return NaN;
    const s = R.invertir ? -1 : 1;
    return s * (-(u - R.refUnw) * d.lambda / (4 * Math.PI) * 100);
  }
  function valor(i) {
    const d = R.d;
    switch (R.vista) {
      case 'unw': { const v = losCm(i); return v !== v ? NaN : -v / (d.lambda * 100) * 4 * Math.PI; }
      case 'los': return losCm(i);
      case 'vert': return losCm(i) / Math.cos(d.inc * Math.PI / 180);
      case 'cc': return d.cc ? d.cc[i] : NaN;
      case 'hgt': return d.hgt ? d.hgt[i] : NaN;
      case 'los2': case 'vertical': case 'este': return campoCm(R.vista, i);
      case 'modelo': return mogiLos(i);
      case 'residuo': { const l = losCm(i), m = mogiLos(i); return l !== l || m !== m ? NaN : l - m; }
      default: return losCm(i);
    }
  }
  function campoCm(k, i) {
    const f = R.d.campo[k]; if (!f) return NaN;
    const v = f[i]; if (v !== v) return NaN;
    return (R.invertir ? -1 : 1) * (v - (R.refCampo[k] || 0));
  }
  // Modelo de Mogi (fuente puntual de presión en un semiespacio elástico), proyectado a la LOS.
  // u = (1-ν)·ΔV/π · (x, y, d) / R³ ; ΔV en m³, distancias en m.
  function mogiLos(i) {
    const M = R.mogi, d = R.d; if (!M || !M.on) return NaN;
    const px = i % d.w, py = Math.floor(i / d.w);
    const [cx, cy] = geo(M.lat, M.lon);
    const x = (px - cx) * d.dxKm * 1000, y = -(py - cy) * d.dyKm * 1000, z = M.profKm * 1000;
    const R3 = Math.pow(x * x + y * y + z * z, 1.5);
    const k = (1 - NU) * M.dV * 1e6 / Math.PI / R3;
    const los = (d.lv[0] * x + d.lv[1] * y + d.lv[2] * z) * k;   // m
    return (R.invertir ? -1 : 1) * (los * 100 - (R.mogiRef || 0));
  }
  function mogiRefActualizar() {
    // el modelo se referencia al mismo punto que los datos (si no, sería cero en el infinito)
    R.mogiRef = 0;
    if (!R.mogi || !R.mogi.on) return;
    const d = R.d; let p;
    if (R.ref) { const [x, y] = geo(R.ref[0], R.ref[1]).map(Math.round); p = clamp(y, 0, d.h - 1) * d.w + clamp(x, 0, d.w - 1); }
    else p = 0;
    const s = R.invertir; R.invertir = false;
    let v;
    if (R.ref) v = mogiLos(p);
    else {   // referencia = mediana de la zona, igual que los datos
      const a = []; for (let i = 0; i < d.w * d.h; i += 11) if (d.unw[i] === d.unw[i]) a.push(mogiLos(i));
      a.sort((x, y) => x - y); v = a.length ? a[a.length >> 1] : 0;
    }
    R.invertir = s; R.mogiRef = v;
  }
  function calcRango() {
    const d = R.d, vals = [];
    const paso = Math.max(1, Math.floor(d.w * d.h / 40000));
    for (let i = 0; i < d.w * d.h; i += paso) { if (valida(i)) { const v = valor(i); if (v === v) vals.push(Math.abs(v)); } }
    vals.sort((a, b) => a - b);
    return vals.length ? vals[Math.floor(vals.length * 0.995)] || 1 : 1;
  }
  function valida(i) {
    const d = R.d;
    if (R.vista === 'modelo') return true;
    if (['los2', 'vertical', 'este'].includes(R.vista)) { if (campoCm(R.vista, i) !== campoCm(R.vista, i)) return false; }
    else if (d.unw[i] !== d.unw[i]) return false;
    return !(d.cc && R.umbralCc > 0 && d.cc[i] < R.umbralCc);
  }
  function escala() {
    const d = R.d;
    if (R.vista === 'cc') return { min: 0, max: 1, u: '' };
    if (R.vista === 'hgt') return { min: d.hmin, max: d.hmax, u: 'm' };
    if (R.vista === 'wrapped') return { min: -R.cicloCm / 2, max: R.cicloCm / 2, u: 'cm' };
    const r = R.rangoCm || 1;
    if (R.vista === 'unw') { const k = 4 * Math.PI / (d.lambda * 100); return { min: -r * k, max: r * k, u: 'rad' }; }
    if (R.vista === 'vert') { const c = Math.cos(d.inc * Math.PI / 180); return { min: -r / c, max: r / c, u: 'cm' }; }
    return { min: -r, max: r, u: 'cm' };
  }
  function color(i, sc) {
    const d = R.d;
    if (R.vista === 'hgt') return d.hgt ? colTopo((d.hgt[i] - sc.min) / (sc.max - sc.min || 1)) : SIN_DATO;
    if (R.vista === 'cc') return d.cc ? colGris(d.cc[i]) : SIN_DATO;
    if (R.vista === 'modelo') { const v = mogiLos(i); return v !== v ? SIN_DATO : colContinuo((v - sc.min) / (sc.max - sc.min)); }
    const vacio = ['los2', 'vertical', 'este'].includes(R.vista) ? campoCm(R.vista, i) !== campoCm(R.vista, i) : d.unw[i] !== d.unw[i];
    if (vacio) return SIN_DATO;
    if (!valida(i)) return BAJA_COH;
    if (R.vista === 'wrapped') {
      const c = losCm(i) / R.cicloCm;
      return colCiclico(c - Math.floor(c));
    }
    return colContinuo((valor(i) - sc.min) / (sc.max - sc.min));
  }

  // ---------- Dibujo 2D ----------
  let imgCanvas = null;
  function pintarImagen() {
    const d = R.d, sc = escala();
    imgCanvas = imgCanvas || document.createElement('canvas');
    imgCanvas.width = d.w; imgCanvas.height = d.h;
    const ctx = imgCanvas.getContext('2d'), im = ctx.createImageData(d.w, d.h);
    for (let i = 0; i < d.w * d.h; i++) { const c = color(i, sc); im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 255; }
    ctx.putImageData(im, 0, 0);
    return sc;
  }
  function geo(lat, lon) { const d = R.d; return [(lon - d.oeste) / d.dlon, (d.norte - lat) / d.dlat]; }
  function lonlat(px, py) { const d = R.d; return [d.norte - py * d.dlat, d.oeste + px * d.dlon]; }
  function dibujarMapa() {
    const cv = $('real-map'); if (!cv || !R.d) return;
    const d = R.d, sc = pintarImagen();
    // proporción real en km (1° de longitud es más corto que 1° de latitud)
    const ar = (d.h * d.dyKm) / (d.w * d.dxKm);
    const W = (window.anchoPantallaCompleta && window.anchoPantallaCompleta(cv, ar)) || cv.clientWidth || 640; const H = Math.round(W * ar);
    const dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const S = sat();
    if (R.vista === 'sat' && S) { ctx.imageSmoothingEnabled = true; ctx.drawImage(S.img, 0, 0, W, H); }
    else {
      ctx.imageSmoothingEnabled = false; ctx.drawImage(imgCanvas, 0, 0, W, H);
      if (S && R.mezcla > 0) { ctx.imageSmoothingEnabled = true; ctx.globalAlpha = R.mezcla; ctx.drawImage(S.img, 0, 0, W, H); ctx.globalAlpha = 1; }
    }
    capas(ctx, W, H);
    BASE.mapa = copia(cv); dibujarCursor(cv, BASE.mapa);
    dibujarBarra(sc);
    dibujarPerfil();
    textosVista(sc);
    const box = $('real-realidad'); if (box && box.open) dibujarSat();
    if (R.cmp) dibujarCmp();
  }
  // ---------- Vista comparativa: cortina vista/satélite + cursor sincronizado (2D, satélite, 3D) ----------
  const BASE = { mapa: null, cmp: null };
  function copia(cv) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); return c; }
  function dibujarCursor(cv, base) {
    if (!cv || !base || !R.d) return;
    const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(base, 0, 0);
    if (!R.cursor) return;
    const x = R.cursor[0] / R.d.w * cv.width, y = R.cursor[1] / R.d.h * cv.height, k = cv.width / (cv.clientWidth || cv.width);
    ctx.lineWidth = 3 * k; ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, cv.height); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke();
    ctx.lineWidth = 1.2 * k; ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 9 * k, 0, 7); ctx.lineWidth = 4 * k; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.lineWidth = 2 * k; ctx.strokeStyle = '#e11d48'; ctx.stroke();
  }
  function dibujarCmp() {
    const cv = $('real-cmp-canvas'), S = sat(), d = R.d; if (!cv || !d) return;
    $('real-cmp-vacio').hidden = !!S; cv.hidden = !S; $('real-cortina-wrap').hidden = !S; if (!S) {
      const I = (R.item && IMAGENES[R.item.id]) || {};
      $('real-cmp-vacio').textContent = I.pend ? 'Cargando imagen satelital…' : 'Este ejemplo no tiene imagen satelital (créala con herramientas/imagen_satelital.py).';
      return;
    }
    const ar = (d.h * d.dyKm) / (d.w * d.dxKm);
    const W = (window.anchoPantallaCompleta && window.anchoPantallaCompleta(cv, ar)) || cv.clientWidth || 400, H = Math.round(W * ar), dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = true;
    ctx.drawImage(S.img, 0, 0, W, H); capas(ctx, W, H);
    const cx = Math.round(R.cortina * W), m = BASE.mapa;
    if (m && cx > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(m, 0, 0, cx / W * m.width, m.height, 0, 0, cx * dpr, H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    if (cx > 0 && cx < W) {
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - 1.5, 0, 3, H); ctx.fillStyle = '#111'; ctx.fillRect(cx - 0.5, 0, 1, H);
      ctx.beginPath(); ctx.arc(cx, H / 2, 11, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#111'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('◀▶', cx, H / 2 + 4); ctx.textAlign = 'left';
    }
    const et = (t, x, al) => { ctx.font = '600 11px system-ui'; const tw = ctx.measureText(t).width; const X = al === 'r' ? x - tw - 10 : x + 4; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(X, H - 52, tw + 8, 17); ctx.fillStyle = '#111'; ctx.fillText(t, X + 4, H - 39); };
    if (cx > 60) et(NOMBRES[R.vista].split(' (')[0], cx, 'r');
    if (cx < W - 60) et('Satélite (color real)', cx, 'l');
    BASE.cmp = copia(cv); dibujarCursor(cv, BASE.cmp);
  }
  function ponerCursor(p) {
    R.cursor = p && R.d && p[0] >= 0 && p[1] >= 0 && p[0] < R.d.w && p[1] < R.d.h ? p : null;
    dibujarCursor($('real-map'), BASE.mapa);
    if (R.cmp) dibujarCursor($('real-cmp-canvas'), BASE.cmp);
    pin3D();
  }
  function pin3D() {
    if (!V3.scene || !V3.mesh || !R.d) return;
    if (!V3.pin) {
      V3.pin = new THREE.Group();
      const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 8), new THREE.MeshBasicMaterial({ color: 0x111111 }));
      palo.position.y = 0.1; V3.pin.add(palo);
      const bola = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe11d48 }));
      bola.position.y = 0.21; V3.pin.add(bola);
      V3.scene.add(V3.pin);
    }
    V3.pin.visible = !!R.cursor;
    if (R.cursor) {
      const d = R.d, u = R.cursor[0] / (d.w - 1), w = R.cursor[1] / (d.h - 1);
      const ix = Math.round(clamp(u, 0, 1) * V3.nx), iz = Math.round(clamp(w, 0, 1) * V3.nz);
      const y = V3.mesh.geometry.attributes.position.getY(iz * (V3.nx + 1) + ix);
      V3.pin.position.set(u - 0.5, y, (w - 0.5) * V3.sz);
    }
    V3.dirty = true;
  }
  function cursor3D(e) {
    if (!V3.mesh || !R.d || e.buttons) return;
    const cv = $('real-3d'), b = cv.getBoundingClientRect();
    V3.ray = V3.ray || new THREE.Raycaster();
    V3.ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), V3.cam);
    const hit = V3.ray.intersectObject(V3.mesh)[0];
    if (!hit || !hit.uv) { ponerCursor(null); return; }
    const px = hit.uv.x * R.d.w, py = (1 - hit.uv.y) * R.d.h;
    ponerCursor([px, py]);
    const fake = { clientX: 0, clientY: 0, currentTarget: null }, m = $('real-map').getBoundingClientRect();
    fake.clientX = m.left + px / R.d.w * m.width; fake.clientY = m.top + py / R.d.h * m.height; inspeccionar(fake);
  }
  function alternarCmp(on, scroll) {
    R.cmp = on === undefined ? !R.cmp : !!on;
    $('real-cmp-card').hidden = !R.cmp; document.querySelector('.real-views').classList.toggle('tres', R.cmp); document.querySelector('.real-layout').classList.toggle('cmp', R.cmp);
    const b = $('real-cmp-btn'); b.textContent = R.cmp ? '✕ Cerrar comparación' : '🔍 Vista comparativa'; b.setAttribute('aria-pressed', String(R.cmp));
    if (R.d) { dibujarMapa(); V3.dirty = true; }
    if (R.cmp && scroll !== false) document.querySelector('.real-views').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // perfil, referencia, marcador, centro de Mogi, escala y norte (se usan en el mapa y en la imagen satelital)
  function capas(ctx, W, H) {
    const d = R.d, k = W / d.w, ky = H / d.h;
    // perfil
    const p = R.perfil || (R.pend ? [R.pend] : null);
    if (p) {
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#111'; ctx.fillStyle = '#fff';
      const pts = p.map(([la, lo]) => geo(la, lo).map((v, j) => v * (j ? ky : k)));
      if (pts.length === 2) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.stroke(); }
      pts.forEach((q, j) => { ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#111'; ctx.font = 'bold 11px system-ui'; ctx.fillText(j ? 'B' : 'A', q[0] - 3.5, q[1] + 4); ctx.fillStyle = '#fff'; });
    }
    // referencia
    if (R.ref) { const [x, y] = geo(R.ref[0], R.ref[1]).map((v, j) => v * (j ? ky : k)); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.fillStyle = '#fff'; ctx.fillRect(x - 6, y - 6, 12, 12); ctx.strokeRect(x - 6, y - 6, 12, 12); ctx.fillStyle = '#111'; ctx.font = 'bold 11px system-ui'; ctx.fillText('0', x - 3, y + 4); }
    // lugares de referencia (catálogo: lugares: [[lat, lon, 'Nombre'], ...]; en MAYÚSCULAS = país, sin punto)
    const L = (R.item && R.item.lugares) || [];
    if (L.length) {
      const f = Math.max(11, Math.round(W / 60)); ctx.save(); ctx.font = '600 ' + f + 'px system-ui';
      L.forEach(([la, lo, t]) => {
        const [x, y] = geo(la, lo).map((v, j) => v * (j ? ky : k)); if (x < 0 || y < 0 || x > W || y > H) return;
        const mayus = t === t.toUpperCase();
        if (!mayus) { ctx.beginPath(); ctx.arc(x, y, f * 0.35, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#111'; ctx.stroke(); }
        const tw = ctx.measureText(t).width, tx = clamp(x + (mayus ? -tw / 2 : f * 0.6), 2, W - tw - 6), ty = y + f * 0.35;
        ctx.fillStyle = mayus ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.85)'; ctx.fillRect(tx - 3, ty - f, tw + 6, f * 1.35);
        ctx.fillStyle = '#111'; ctx.fillText(t, tx, ty);
      });
      ctx.restore();
    }
    // marcador
    const m = R.item && R.item.marcador;
    if (m) { const [x, y] = geo(m[0], m[1]).map((v, j) => v * (j ? ky : k)); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 8, y + 6); ctx.lineTo(x - 8, y + 6); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 4.5, y + 3.5); ctx.lineTo(x - 4.5, y + 3.5); ctx.closePath(); ctx.fill();
      ctx.font = '600 12px system-ui'; const tw = ctx.measureText(m[2]).width; const tx = clamp(x + 10, 2, W - tw - 8);
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(tx - 3, y - 8, tw + 6, 17); ctx.fillStyle = '#111'; ctx.fillText(m[2], tx, y + 5); }
    // centro del modelo de Mogi
    if (R.mogi && R.mogi.on) { const [x, y] = geo(R.mogi.lat, R.mogi.lon); const X = x * k, Y = y * ky; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X - 9, Y); ctx.lineTo(X + 9, Y); ctx.moveTo(X, Y - 9); ctx.lineTo(X, Y + 9); ctx.stroke(); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke(); }
    // escala km y norte
    const kmBar = [5, 10, 20, 50].find((v) => v / d.dxKm * k > 60) || 50;
    const bw = kmBar / d.dxKm * k; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(8, H - 30, bw + 16, 24);
    ctx.fillStyle = '#111'; ctx.fillRect(16, H - 14, bw, 4); ctx.font = '11px system-ui'; ctx.fillText(kmBar + ' km', 16, H - 18);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(W - 30, 8, 22, 30); ctx.fillStyle = '#111'; ctx.font = 'bold 12px system-ui'; ctx.fillText('N', W - 23, 22); ctx.beginPath(); ctx.moveTo(W - 19, 25); ctx.lineTo(W - 14, 35); ctx.lineTo(W - 24, 35); ctx.closePath(); ctx.fill();
    dibujarFlechaOrbita(ctx, W);
  }
  // ---------- Panel "Cómo se ve en la realidad" ----------
  function panelRealidad() {
    const box = $('real-realidad'); if (!box || !R.item) return;
    const S = sat(), I = IMAGENES[R.item.id] || {}, fotos = (R.item.fotos || []).filter((f) => f && f.src);
    $('real-sat-par').hidden = !S;
    const vacio = $('real-sat-vacio'); vacio.hidden = !!S;
    vacio.innerHTML = I.pend ? 'Cargando imagen satelital…' : 'Este ejemplo todavía no tiene imagen satelital. Para crearla: <code>python herramientas/imagen_satelital.py --id ' + esc(R.item.id) + '</code>';
    $('real-sat-credito').textContent = S ? 'Imagen: ' + S.credito : '';
    $('real-fotos').innerHTML = fotos.map((f) => `<figure class="real-foto"><a href="${esc(f.pagina || f.src)}" target="_blank" rel="noopener"><img src="${esc(f.src)}" alt="${esc(f.texto || '')}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'real-foto-sin',textContent:'Foto no disponible (¿sin internet?)'}))"></a><figcaption>${f.texto || ''}${f.credito ? `<small>${esc(f.credito)}</small>` : ''}</figcaption></figure>`).join('');
    $('real-fotos').hidden = !fotos.length;
    $('real-resumen').textContent = S ? (fotos.length ? 'imagen satelital y ' + fotos.length + (fotos.length > 1 ? ' fotos' : ' foto') : 'imagen satelital') : fotos.length ? fotos.length + (fotos.length > 1 ? ' fotos' : ' foto') : 'sin imagen';
    if (box.open && S && R.d) dibujarSat();
  }
  function dibujarSat() {
    const S = sat(), d = R.d, a = $('real-sat-a'), b = $('real-sat-b'), m = $('real-map'); if (!S || !d || !a || !b) return;
    const W = b.clientWidth || 400, H = Math.round(W * (d.h * d.dyKm) / (d.w * d.dxKm)), dpr = window.devicePixelRatio || 1;
    [a, b].forEach((c) => { c.width = W * dpr; c.height = H * dpr; c.style.height = H + 'px'; });
    let ctx = a.getContext('2d'); ctx.drawImage(m, 0, 0, a.width, a.height);
    ctx = b.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(S.img, 0, 0, W, H); capas(ctx, W, H);
    $('real-sat-a-nombre').textContent = NOMBRES[R.vista];
  }
  function dibujarFlechaOrbita(ctx, W) {
    // flecha de vuelo (heading) y de mirada (a la derecha del vuelo)
    const d = R.d, hd = d.heading * Math.PI / 180, H = ctx.canvas.height / (window.devicePixelRatio || 1), x0 = W - 96, y0 = H - 100, cx = x0 + 44, cy = y0 + 52;
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x0 + 2, y0 + 2, 88, 92);
    const fx = Math.sin(hd), fy = -Math.cos(hd), lx = Math.cos(hd), ly = Math.sin(hd);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
    flecha(ctx, cx - fx * 26, cy - fy * 26, cx + fx * 26, cy + fy * 26);
    ctx.strokeStyle = '#c2410c'; flecha(ctx, cx, cy, cx + lx * 22, cy + ly * 22);
    ctx.fillStyle = '#111'; ctx.font = '10px system-ui';
    ctx.fillText(d.heading < -90 || d.heading > 90 ? 'descendente' : 'ascendente', x0 + 8, y0 + 14);
    ctx.fillStyle = '#c2410c'; ctx.fillText('mira', cx + lx * 24 - 8, cy + ly * 24 + 12);
  }
  function flecha(ctx, x0, y0, x1, y1) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 8 * Math.cos(a - 0.45), y1 - 8 * Math.sin(a - 0.45)); ctx.lineTo(x1 - 8 * Math.cos(a + 0.45), y1 - 8 * Math.sin(a + 0.45)); ctx.closePath(); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
  }
  const NOMBRES = {
    wrapped: 'Interferograma (fase envuelta)', unw: 'Fase desenvuelta', los: 'Desplazamiento en la línea de vista (LOS)',
    vert: 'Vertical estimado (LOS / cos θ)', cc: 'Coherencia', hgt: 'Topografía (DEM)',
    los2: 'LOS de la otra órbita', vertical: 'Vertical REAL (ascendente + descendente)', este: 'Este–oeste REAL (ascendente + descendente)',
    modelo: 'Modelo de Mogi (en LOS)', residuo: 'Residuo: datos − modelo (LOS)', sat: 'Imagen satelital (color real)',
  };
  function dibujarBarra(sc) {
    const cv = $('real-cb'); if (!cv) return;
    const W = cv.clientWidth || 300, H = 16, dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let x = 0; x < W; x++) {
      const t = x / (W - 1); let c;
      if (R.vista === 'wrapped') c = colCiclico(t + 0.5 - Math.floor(t + 0.5));
      else if (R.vista === 'cc') c = colGris(t);
      else if (R.vista === 'hgt') c = colTopo(t);
      else c = colContinuo(t);
      ctx.fillStyle = `rgb(${c})`; ctx.fillRect(x, 0, 1, H);
    }
    const f = (v) => Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2);
    $('real-cb-min').textContent = f(sc.min) + ' ' + sc.u;
    $('real-cb-max').textContent = f(sc.max) + ' ' + sc.u;
    $('real-cb-mid').textContent = R.vista === 'wrapped' ? '1 vuelta de color = ' + R.cicloCm.toFixed(2) + ' cm' : (R.vista === 'cc' || R.vista === 'hgt') ? '' : '0';
  }
  function textosVista(sc) {
    const it = R.item, d = R.d;
    const ayuda = {
      wrapped: 'Cada vuelta completa del arcoíris equivale a ' + R.cicloCm.toFixed(2) + ' cm de cambio en la distancia al satélite. ' + (Math.abs(R.cicloCm - 2.77) < 0.02 ? 'Es la franja original del radar (λ/2).' : 'Ciclo cambiado: ya no son las franjas originales (λ/2 = 2,77 cm).'),
      unw: 'Fase desenvuelta por LiCSAR (SNAPHU), en radianes, relativa al punto de referencia. Misma información que LOS, en otra unidad.',
      los: 'Positivo = el suelo se acercó al satélite (alzamiento o movimiento hacia el satélite). Negativo = se alejó.',
      vert: 'Supone que todo el movimiento es vertical. Si hay movimiento horizontal, este valor está sesgado.',
      cc: 'Coherencia (0 a 1): qué tan confiable es la fase. Bajo ~0,3 la fase es casi ruido (vegetación, nieve, agua, cambios fuertes).',
      hgt: 'Altura del terreno (DEM usado por LiCSAR). Úsalo para ver si la señal sigue a la topografía (atmósfera).',
      los2: 'El mismo período visto desde la otra órbita. Compara: el mismo movimiento se ve distinto según desde dónde mira el satélite.',
      vertical: 'Combinando las dos órbitas se separa el movimiento vertical del este-oeste (se desprecia el norte, al que InSAR casi no es sensible). Positivo = sube.',
      este: 'Movimiento horizontal: positivo = hacia el este, negativo = hacia el oeste. En un volcán que se infla, el suelo se aleja del centro.',
      modelo: 'Desplazamiento LOS que predice una fuente puntual de Mogi con la profundidad y el volumen elegidos.',
      residuo: 'Lo que el modelo no explica. Si el modelo es bueno, aquí solo queda atmósfera y ruido (sin anillos).',
      sat: 'Lo que vería una cámara desde el espacio (Sentinel-2, mosaico sin nubes). Compara: agua, nieve, bosque y cultivos suelen tener baja coherencia; roca desnuda y desierto, alta.',
    };
    $('real-vista-nombre').textContent = NOMBRES[R.vista];
    $('real-vista-ayuda').textContent = ayuda[R.vista];
    $('real-ciclo-wrap').hidden = R.vista !== 'wrapped';
    const conBarra = R.vista !== 'sat'; $('real-cb').style.display = conBarra ? '' : 'none'; $('real-cb').nextElementSibling.style.display = conBarra ? '' : 'none';
    $('real-rango-wrap').hidden = !['unw', 'los', 'vert', 'los2', 'vertical', 'este', 'modelo', 'residuo'].includes(R.vista);
  }

  // ---------- Perfil ----------
  function dibujarPerfil() {
    const cv = $('real-profile'); if (!cv) return;
    const W = cv.clientWidth || 600, H = 200, dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const info = $('real-profile-info');
    if (!R.perfil) { ctx.fillStyle = '#667'; ctx.font = '13px system-ui'; ctx.fillText('Haz clic en dos puntos del mapa (A y B) para trazar un perfil.', 16, H / 2); info.textContent = ''; return; }
    const d = R.d, N = 300, [a, b] = R.perfil.map(([la, lo]) => geo(la, lo));
    const lenKm = Math.hypot((b[0] - a[0]) * d.dxKm, (b[1] - a[1]) * d.dyKm);
    const L = [], T = [], MOD = [];
    for (let j = 0; j < N; j++) {
      const t = j / (N - 1), x = Math.round(a[0] + (b[0] - a[0]) * t), y = Math.round(a[1] + (b[1] - a[1]) * t);
      const i = (x >= 0 && y >= 0 && x < d.w && y < d.h) ? y * d.w + x : -1;
      const vp = ['los2', 'vertical', 'este', 'residuo'].includes(R.vista) ? valor : losCm;
      L.push(i >= 0 && valida(i) ? vp(i) : NaN); T.push(i >= 0 && d.hgt ? d.hgt[i] : NaN); MOD.push(i >= 0 && R.vista !== 'residuo' && !['vertical', 'este', 'los2'].includes(R.vista) ? mogiLos(i) : NaN);
    }
    const ok = L.filter((v) => v === v); const tk = T.filter((v) => v === v);
    const m = { l: 52, r: 56, t: 14, b: 30 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const okm = MOD.filter((v) => v === v);
    let lmin = Math.min(...ok, ...okm, 0), lmax = Math.max(...ok, ...okm, 0); if (lmax - lmin < 1) { lmax += 0.5; lmin -= 0.5; }
    const tmin = tk.length ? Math.min(...tk) : 0, tmax = tk.length ? Math.max(...tk) : 1;
    const X = (j) => m.l + pw * j / (N - 1), Y = (v) => m.t + ph * (1 - (v - lmin) / (lmax - lmin)), YT = (v) => m.t + ph * (1 - (v - tmin) / (tmax - tmin || 1));
    // topografía
    if (tk.length) { ctx.fillStyle = 'rgba(150,140,120,.25)'; ctx.beginPath(); ctx.moveTo(X(0), m.t + ph); T.forEach((v, j) => { if (v === v) ctx.lineTo(X(j), YT(v)); }); ctx.lineTo(X(N - 1), m.t + ph); ctx.closePath(); ctx.fill(); }
    // ejes
    ctx.strokeStyle = '#ccd'; ctx.lineWidth = 1; ctx.strokeRect(m.l, m.t, pw, ph);
    ctx.strokeStyle = '#99a'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(m.l, Y(0)); ctx.lineTo(m.l + pw, Y(0)); ctx.stroke(); ctx.setLineDash([]);
    // LOS coloreado con la misma paleta que el mapa
    const sc = escala();
    for (let j = 1; j < N; j++) {
      if (L[j] !== L[j] || L[j - 1] !== L[j - 1]) continue;
      let c;
      if (R.vista === 'wrapped') { const q = L[j] / R.cicloCm; c = colCiclico(q - Math.floor(q)); }
      else { const r = R.rangoCm || 1; c = colContinuo((L[j] + r) / (2 * r)); }
      ctx.strokeStyle = `rgb(${c})`; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(X(j - 1), Y(L[j - 1])); ctx.lineTo(X(j), Y(L[j])); ctx.stroke();
    }
    if (R.mogi && R.mogi.on) {   // curva del modelo (línea discontinua)
      ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath(); let pen = false;
      for (let j = 0; j < N; j++) { const v = MOD[j]; if (v !== v) { pen = false; continue; } const yy = Y(clamp(v, lmin, lmax)); pen ? ctx.lineTo(X(j), yy) : ctx.moveTo(X(j), yy); pen = true; }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#111'; ctx.font = '11px system-ui'; ctx.fillText('- - modelo de Mogi', m.l + pw - 110, m.t + 12);
    }
    ctx.fillStyle = '#223'; ctx.font = '11px system-ui';
    ctx.fillText(lmax.toFixed(1) + ' cm', 4, m.t + 10); ctx.fillText(lmin.toFixed(1) + ' cm', 4, m.t + ph);
    ctx.fillText('A', m.l, H - 10); ctx.fillText('B  (' + lenKm.toFixed(0) + ' km)', m.l + pw - 50, H - 10);
    ctx.fillStyle = '#8a7a5a'; if (tk.length) { ctx.fillText(Math.round(tmax) + ' m', m.l + pw + 6, m.t + 10); ctx.fillText(Math.round(tmin) + ' m', m.l + pw + 6, m.t + ph); }
    const etq = { los2: 'LOS 2 (cm)', vertical: 'vertical (cm)', este: 'este (cm)', residuo: 'residuo (cm)' }[R.vista] || 'dLOS (cm)';
    ctx.save(); ctx.translate(12, m.t + ph / 2 + 30); ctx.rotate(-Math.PI / 2); ctx.fillStyle = '#223'; ctx.fillText(etq, 0, 0); ctx.restore();
    const fr = ok.length ? (Math.max(...ok) - Math.min(...ok)) / 2.77 : 0;
    info.textContent = 'Perfil de ' + lenKm.toFixed(1) + ' km (' + etq.replace(' (cm)', '') + '). Cambio a lo largo del perfil: ' + (ok.length ? (Math.max(...ok) - Math.min(...ok)).toFixed(1) : '–') + ' cm ≈ ' + fr.toFixed(1) + ' franjas de 2,77 cm. Sombra café: topografía.';
  }

  // ---------- 3D ----------
  const V3 = { r: null, scene: null, cam: null, mesh: null, rot: -0.6, tilt: 0.75, dist: 1.9, dirty: true };
  function init3D() {
    const cv = $('real-3d'); if (!cv || V3.r) return !!V3.r;
    if (!window.THREE) { $('real-3d-msg').textContent = 'La vista 3D necesita three.js (no se pudo cargar).'; return false; }
    V3.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    V3.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    V3.r.outputColorSpace = THREE.SRGBColorSpace;
    V3.scene = new THREE.Scene(); V3.scene.background = new THREE.Color(0xf4f6f9);
    V3.cam = new THREE.PerspectiveCamera(40, 1, 0.01, 50);
    let drag = null;
    cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (!drag) return; V3.rot -= (e.clientX - drag[0]) * 0.008; V3.tilt = clamp(V3.tilt + (e.clientY - drag[1]) * 0.006, 0.15, 1.45); drag = [e.clientX, e.clientY]; V3.dirty = true; });
    cv.addEventListener('pointerup', () => { drag = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); V3.dist = clamp(V3.dist * (e.deltaY > 0 ? 1.1 : 0.9), 0.6, 5); V3.dirty = true; }, { passive: false });
    (function loop() { requestAnimationFrame(loop); if (V3.dirty && document.querySelector('[data-tab-panel="reales"]:not([hidden])')) render3D(); })();
    return true;
  }
  function construir3D() {
    if (!init3D() || !R.d) return;
    const d = R.d;
    if (V3.mesh) { V3.scene.remove(V3.mesh); V3.mesh.geometry.dispose(); V3.mesh.material.map && V3.mesh.material.map.dispose(); V3.mesh.material.dispose(); }
    const sx = 1, sz = d.h * d.dyKm / (d.w * d.dxKm);
    const nx = Math.min(d.w - 1, 260), nz = Math.min(d.h - 1, Math.round(260 * d.h / d.w));
    const g = new THREE.PlaneGeometry(sx, sz, nx, nz); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, kmPorUnidad = d.w * d.dxKm;
    for (let v = 0; v < pos.count; v++) {
      const ix = Math.round((v % (nx + 1)) / nx * (d.w - 1)), iz = Math.round(Math.floor(v / (nx + 1)) / nz * (d.h - 1));
      const i = iz * d.w + ix;
      let y = 0;
      if (R.altura3d === 'topo' && d.hgt) y = (d.hgt[i] - d.hmin) / 1000 / kmPorUnidad * R.exag;
      else if (R.altura3d === 'los') { const l = valida(i) ? losCm(i) : NaN; y = l === l ? l / 100000 / kmPorUnidad * R.exag * 2000 : 0; }
      else if (R.altura3d === 'vertical') { const l = campoCm('vertical', i); y = l === l ? l / 100000 / kmPorUnidad * R.exag * 2000 : 0; }
      pos.setY(v, y);
    }
    g.computeVertexNormals();
    // textura: mismos colores del mapa 2D (+ imagen satelital con opacidad ajustable + sombreado opcional)
    const S = sat(), soloSat = R.vista === 'sat' && S, op = clamp(R.sat3dOp, 0, 1);
    const tex = document.createElement('canvas'); tex.width = soloSat ? S.img.naturalWidth : d.w; tex.height = soloSat ? S.img.naturalHeight : d.h; const tc = tex.getContext('2d');
    if (soloSat) tc.drawImage(S.img, 0, 0);
    else {
      tc.drawImage(imgCanvas, 0, 0);
      if (S && R.mezcla > 0) { tc.globalAlpha = R.mezcla; tc.drawImage(S.img, 0, 0, d.w, d.h); tc.globalAlpha = 1; }
      if (S && R.sat3d && op > 0) { tc.globalAlpha = op; tc.drawImage(S.img, 0, 0, d.w, d.h); tc.globalAlpha = 1; }
    }
    if (R.sombra && d.hgt && !soloSat) {
      const im = tc.getImageData(0, 0, d.w, d.h);
      for (let y = 1; y < d.h - 1; y++) for (let x = 1; x < d.w - 1; x++) {
        const i = y * d.w + x;
        const gx = (d.hgt[i + 1] - d.hgt[i - 1]) / (2 * d.dxKm * 1000), gy = (d.hgt[i + d.w] - d.hgt[i - d.w]) / (2 * d.dyKm * 1000);
        const s = clamp(0.75 + 0.9 * (-gx * 0.7 + gy * 0.7) / Math.sqrt(1 + gx * gx + gy * gy), 0.45, 1.15);
        for (let k = 0; k < 3; k++) im.data[i * 4 + k] = clamp(im.data[i * 4 + k] * s, 0, 255);
      }
      tc.putImageData(im, 0, 0);
    }
    if (!soloSat && R.vista !== 'hgt' && R.vista !== 'cc') {   // sin dato (agua, fuera del frame) = transparente en 3D
      const im = tc.getImageData(0, 0, d.w, d.h);
      for (let i = 0; i < d.w * d.h; i++) if (d.unw[i] !== d.unw[i]) im.data[i * 4 + 3] = 0;
      tc.putImageData(im, 0, 0);
    }
    const t = new THREE.CanvasTexture(tex); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    V3.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }));
    V3.scene.add(V3.mesh); V3.sz = sz; V3.nx = nx; V3.nz = nz; V3.dirty = true; pin3D();
  }
  function render3D() {
    const cv = $('real-3d'); const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    V3.r.setSize(W, H, false); V3.cam.aspect = W / H; V3.cam.updateProjectionMatrix();
    const r = V3.dist; V3.cam.position.set(r * Math.sin(V3.rot) * Math.cos(V3.tilt), r * Math.sin(V3.tilt), r * Math.cos(V3.rot) * Math.cos(V3.tilt));
    V3.cam.lookAt(0, 0, 0); V3.r.render(V3.scene, V3.cam); V3.dirty = false;
  }

  // ---------- Inspector ----------
  function enMapa(e) {
    const cv = e.currentTarget && e.currentTarget.tagName === 'CANVAS' ? e.currentTarget : $('real-map'), b = cv.getBoundingClientRect(), d = R.d;
    const px = (e.clientX - b.left) / b.width * d.w, py = (e.clientY - b.top) / b.height * d.h;
    return { px, py, i: Math.floor(py) * d.w + Math.floor(px), ll: lonlat(px, py) };
  }
  function inspeccionar(e) {
    if (!R.d) return; const p = enMapa(e), d = R.d, o = $((e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.read) || 'real-read');
    if (p.px < 0 || p.py < 0 || p.px >= d.w || p.py >= d.h) { o.textContent = 'Pasa el mouse sobre el mapa'; return; }
    const l = losCm(p.i), ok = valida(p.i);
    o.innerHTML = `<b>${p.ll[0].toFixed(3)}°, ${p.ll[1].toFixed(3)}°</b> · ` +
      (l === l ? `dLOS ${ok ? '' : '(dudoso) '}<b>${l.toFixed(1)} cm</b> · vertical est. ${(l / Math.cos(d.inc * Math.PI / 180)).toFixed(1)} cm` : 'sin dato (agua o sin coherencia)') +
      (d.campo.vertical ? ` · <b>vertical real ${campoCm('vertical', p.i).toFixed(1)} cm</b> · este ${campoCm('este', p.i).toFixed(1)} cm` : '') +
      (R.mogi && R.mogi.on ? ` · modelo ${mogiLos(p.i).toFixed(1)} cm` : '') +
      (d.cc ? ` · coherencia ${d.cc[p.i].toFixed(2)}` : '') + (d.hgt ? ` · altura ${Math.round(d.hgt[p.i])} m` : '');
  }
  function clicMapa(e) {
    if (!R.d) return; const p = enMapa(e);
    if (R.clic === 'ref') { fijarRef(p.ll); R.rangoCm = calcRango(); redibujar(true); return; }
    if (R.clic === 'mogi') { R.mogi = R.mogi || nuevoMogi(); R.mogi.on = true; R.mogi.lat = p.ll[0]; R.mogi.lon = p.ll[1]; mogiRefActualizar(); sincronizarControles(); redibujar(true); return; }
    if (!R.pend) { R.pend = p.ll; R.perfil = null; } else { R.perfil = [R.pend, p.ll]; R.pend = null; }
    dibujarMapa();
  }
  function fijarRef(ll) {
    const d = R.d; R.ref = ll; R.refUnw = 0;
    if (!ll) { const v = Array.from(d.unw).filter((x) => x === x).sort((a, b) => a - b); R.refUnw = v.length ? v[v.length >> 1] : 0; refCampos(null, null); return; }
    const [x, y] = geo(ll[0], ll[1]).map(Math.round); const vals = [];
    for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) { const xx = x + k, yy = y + j; if (xx >= 0 && yy >= 0 && xx < d.w && yy < d.h) { const u = d.unw[yy * d.w + xx]; if (u === u) vals.push(u); } }
    vals.sort((a, b) => a - b); R.refUnw = vals.length ? vals[vals.length >> 1] : 0;
    refCampos(x, y);
  }
  function refCampos(x, y) {
    const d = R.d; R.refCampo = {};
    Object.keys(d.campo).forEach((k) => {
      const f = d.campo[k], v = [];
      if (x == null) { for (let i = 0; i < f.length; i += 7) if (f[i] === f[i]) v.push(f[i]); }
      else for (let j = -3; j <= 3; j++) for (let q = -3; q <= 3; q++) { const xx = x + q, yy = y + j; if (xx >= 0 && yy >= 0 && xx < d.w && yy < d.h) { const z = f[yy * d.w + xx]; if (z === z) v.push(z); } }
      v.sort((a, b) => a - b); R.refCampo[k] = v.length ? v[v.length >> 1] : 0;
    });
    mogiRefActualizar();
  }

  // ---------- Modelo de Mogi ----------
  function nuevoMogi() {
    const it = R.item || {}, m0 = it.mogi || {};
    const c = m0.centro || (it.marcador ? [it.marcador[0], it.marcador[1]] : lonlat(R.d.w / 2, R.d.h / 2));
    return { on: false, lat: c[0], lon: c[1], profKm: m0.profKm || 5, dV: m0.dV || 20 };
  }
  function sincronizarMogi() {
    const M = R.mogi || (R.mogi = nuevoMogi());
    $('real-mogi-on').checked = !!M.on;
    $('real-mogi-prof').value = M.profKm; $('real-mogi-prof-val').textContent = M.profKm.toFixed(1) + ' km';
    $('real-mogi-dv').value = M.dV; $('real-mogi-dv-val').textContent = M.dV.toFixed(0) + ' millones de m³';
    $('real-mogi-ctl').hidden = !M.on;
    actualizarAjuste();
  }
  function actualizarAjuste() {
    const e = $('real-mogi-fit'); if (!e) return;
    if (!R.mogi || !R.mogi.on) { e.textContent = ''; return; }
    const d = R.d; let s2 = 0, s0 = 0, n = 0;
    for (let i = 0; i < d.w * d.h; i += 3) {
      if (d.unw[i] !== d.unw[i] || (d.cc && d.cc[i] < 0.2)) continue;
      const l = losCm(i), m = mogiLos(i); if (l !== l || m !== m) continue;
      s2 += (l - m) * (l - m); s0 += l * l; n++;
    }
    if (!n) { e.textContent = ''; return; }
    const rms = Math.sqrt(s2 / n), red = 100 * (1 - s2 / s0);
    e.textContent = `Error RMS: ${rms.toFixed(2)} cm · el modelo explica ${Math.max(0, red).toFixed(0)}% de la señal (píxeles con coherencia ≥ 0,2).`;
  }

  // ---------- Interfaz ----------
  function redibujar(tambien3d) { if (!R.d) return; dibujarMapa(); if (tambien3d !== false) construir3D(); }
  function elegir(item) {
    R.item = item; msg('Cargando ' + item.titulo + '...'); cargarImagen(item);
    const sel = $('real-select'); if (sel) sel.value = item.id; tarjeta(item); marcarQuick();
    cargar(item, (d) => {
      msg(''); R.d = d; aplicarRelleno();
      R.vista = item.vista || 'wrapped'; R.cicloCm = item.cicloCm || 2.77; R.invertir = false; R.umbralCc = item.umbralCc || 0; R.mezcla = 0;
      R.perfil = item.perfil || null; R.pend = null;
      R.mogi = nuevoMogi(); fijarRef(item.referencia || null); R.rangoCm = calcRango();
      sincronizarControles(); mostrarInfo(item); redibujar(true); panelRealidad();
    });
  }
  function sincronizarControles() {
    $('real-vista').value = R.vista; $('real-ciclo').value = R.cicloCm; $('real-ciclo-val').textContent = R.cicloCm.toFixed(2) + ' cm';
    $('real-cc').value = R.umbralCc; $('real-cc-val').textContent = R.umbralCc ? R.umbralCc.toFixed(2) : 'sin máscara';
    $('real-inv').checked = R.invertir; $('real-fill').checked = R.rellenar; $('real-rango').value = R.rangoCm.toFixed(1);
    ['cc', 'hgt'].forEach((k) => { const o = $('real-vista').querySelector(`option[value="${k}"]`); if (o) o.disabled = !R.d[k]; });
    ['los2', 'vertical', 'este'].forEach((k) => { const o = $('real-vista').querySelector(`option[value="${k}"]`); if (o) o.hidden = o.disabled = !R.d.campo[k]; });
    ['modelo', 'residuo'].forEach((k) => { const o = $('real-vista').querySelector(`option[value="${k}"]`); if (o) o.disabled = !(R.mogi && R.mogi.on); });
    { const o = $('real-vista').querySelector('option[value="sat"]'); if (o) o.disabled = !sat(); }
    $('real-mezcla-wrap').hidden = !sat(); $('real-sat3d').disabled = !sat(); $('real-sat3d').checked = R.sat3d && !!sat(); $('real-ver-sat').disabled = !sat(); $('real-mezcla').value = R.mezcla; $('real-mezcla-val').textContent = Math.round(R.mezcla * 100) + ' %';
    const opw = $('real-sat3d-op-wrap'); if (opw) opw.hidden = !sat();
    const ops = $('real-sat3d-op'); if (ops) { ops.disabled = !sat(); ops.value = Math.round(R.sat3dOp * 100); }
    const opv = $('real-sat3d-op-val'); if (opv) opv.textContent = Math.round(R.sat3dOp * 100) + ' %';
    const g = $('real-grupo-descomp'); if (g) g.hidden = !R.d.campo.vertical;
    sincronizarMogi();
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
  function mostrarInfo(it) {
    const d = R.d, asc = !(d.heading < -90 || d.heading > 90);
    $('real-info').innerHTML =
      `<h3>${esc(it.titulo)}</h3>` +
      `<p class="real-meta">${esc(it.lugar || '')}<br>${esc(it.fechas || d.par || '')}<br>Órbita ${asc ? 'ascendente' : 'descendente'} · incidencia ${d.inc.toFixed(0)}° · ${esc(d.frame || '')}` +
      (d.frame2 ? `<br>+ órbita ${asc ? 'descendente' : 'ascendente'}: ${esc(d.frame2)} (${esc(d.par2)})` : '') + `</p>` +
      `<p>${it.descripcion || ''}</p>` +
      (it.observa && it.observa.length ? `<h4>Qué observar</h4><ul>${it.observa.map((x) => `<li>${x}</li>`).join('')}</ul>` : '') +
      (it.preguntas && it.preguntas.length ? `<h4>Preguntas para la clase</h4><ol>${it.preguntas.map((x) => `<li>${x}</li>`).join('')}</ol>` : '') +
      (it.fuente ? `<p class="real-src">Fuente: ${it.fuente}</p>` : '');
  }
  const TIPOS = { volcan: 'Volcán', sismo: 'Sismo', subsidencia: 'Subsidencia', ruido: 'Atmósfera / ruido', propio: 'Archivo propio' };
  // Orden de los grupos del menú (campo «region» de cada ejemplo del catálogo). Los grupos que no están aquí van al final.
  const ORDEN_GRUPOS = ['Chile · terremotos', 'Chile · volcanes y otros', 'Otros países · terremotos', 'Otros países · volcanes y otros', 'Mis archivos'];
  function quickSismos(cat) {
    const box = $('real-quick'); if (!box) return;
    const sismos = cat.filter((it) => it.tipo === 'sismo');
    box.innerHTML = '';
    box.hidden = !sismos.length;
    if (!sismos.length) return;
    const lbl = document.createElement('span');
    lbl.className = 'real-quick-label'; lbl.textContent = 'Terremotos reales:';
    box.appendChild(lbl);
    sismos.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ghost small real-quick-btn'; b.dataset.id = it.id;
      b.setAttribute('aria-pressed', 'false');
      b.textContent = it.corto || it.titulo; b.title = it.titulo;
      b.addEventListener('click', () => elegir(it));
      box.appendChild(b);
    });
  }
  function marcarQuick() {
    const btns = document.querySelectorAll('#real-quick .real-quick-btn');
    for (const b of btns) {
      const on = !!R.item && b.dataset.id === R.item.id;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
    }
  }
  function lista() {
    const sel = $('real-select'); if (!sel) return;
    const cat = (window.CATALOGO_REAL || []).filter((x) => !x.oculto);
    const grupos = {};
    cat.forEach((it) => { const g = it.region || (it.tipo === 'propio' ? 'Mis archivos' : (/chile/i.test(it.lugar || '') ? 'Chile' : 'Otros países') + (it.tipo === 'sismo' ? ' · terremotos' : ' · volcanes y otros')); (grupos[g] = grupos[g] || []).push(it); });
    sel.innerHTML = '';
    Object.keys(grupos)
      .sort((a, b) => {
        const ia = ORDEN_GRUPOS.indexOf(a), ib = ORDEN_GRUPOS.indexOf(b);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      })
      .forEach((g) => {
        const og = document.createElement('optgroup'); og.label = g;
        grupos[g].forEach((it) => { const o = document.createElement('option'); o.value = it.id; o.textContent = it.titulo; og.appendChild(o); });
        sel.appendChild(og);
      });
    if (!cat.length) { const o = document.createElement('option'); o.textContent = 'No hay ejemplos en datos-reales/catalogo.js'; sel.appendChild(o); }
    if (R.item) sel.value = R.item.id; else if (cat.length) sel.value = cat[0].id;
    quickSismos(cat); marcarQuick();
  }
  function tarjeta(it) {
    const c = $('real-card'); if (!c) return;
    c.innerHTML = `<span class="pill">${TIPOS[it.tipo] || it.tipo || ''}</span><small>${esc(it.lugar || '')}</small><small>${esc(it.fechas || '')}</small>`;
  }

  // ---------- GeoTIFF propio ----------
  function cargarLibGeotiff(cb) {
    if (window.GeoTIFF) return cb();
    const s = document.createElement('script'); s.src = 'js/lib/geotiff.js';
    s.onload = cb; s.onerror = () => msg('No se encontró js/lib/geotiff.js'); document.head.appendChild(s);
  }
  async function leerTif(file) {
    const tiff = await GeoTIFF.fromArrayBuffer(await file.arrayBuffer());
    const img = await tiff.getImage(); const W = img.getWidth(), H = img.getHeight();
    const f = Math.max(1, Math.ceil(Math.max(W, H * 1.3) / 560));
    const w = Math.floor(W / f), h = Math.floor(H / f);
    const ras = (await img.readRasters({ width: w, height: h, resampleMethod: 'nearest' }))[0];
    const [x0, , , y1] = img.getBoundingBox();
    return { w, h, oeste: x0, norte: y1, dlon: (img.getBoundingBox()[2] - x0) / w, dlat: (y1 - img.getBoundingBox()[1]) / h, ras };
  }
  async function archivosPropios(files) {
    files = Array.from(files); if (!files.length) return;
    msg('Leyendo ' + files.map((f) => f.name).join(', ') + '...');
    cargarLibGeotiff(async () => {
      try {
        const tipo = (n) => /\.unw\./i.test(n) ? 'unw' : /\.cc\./i.test(n) ? 'cc' : /hgt|dem/i.test(n) ? 'hgt' : /diff_pha|\.pha/i.test(n) ? 'pha' : /vel|vlos|los/i.test(n) ? 'vel' : 'unw';
        const grupos = {};
        for (const f of files) grupos[tipo(f.name)] = await leerTif(f);
        const base = grupos.unw || grupos.pha || grupos.vel;
        if (!base) { msg('Necesito al menos un archivo de fase (.unw.tif o .diff_pha.tif) o de velocidad.'); return; }
        const n = base.w * base.h, unw = new Float32Array(n);
        const lambda = 0.055465763;
        for (let i = 0; i < n; i++) {
          let v = base.ras[i];
          if (grupos.vel && base === grupos.vel) v = -v / 1000 / lambda * 4 * Math.PI; // mm -> rad (positivo hacia el satélite)
          unw[i] = (v === 0 || v !== v || v < -1e30) ? NaN : v;
        }
        const re = (g) => { if (!g) return null; const o = new Float32Array(n); for (let y = 0; y < base.h; y++) for (let x = 0; x < base.w; x++) { const la = base.norte - (y + 0.5) * base.dlat, lo = base.oeste + (x + 0.5) * base.dlon; const yy = Math.floor((g.norte - la) / g.dlat), xx = Math.floor((lo - g.oeste) / g.dlon); o[y * base.w + x] = (yy >= 0 && xx >= 0 && yy < g.h && xx < g.w) ? g.ras[yy * g.w + xx] : NaN; } return o; };
        let cc = re(grupos.cc); if (cc) { let mx = 0; for (const v of cc) if (v > mx) mx = v; if (mx > 1.5) for (let i = 0; i < n; i++) cc[i] /= 255; }
        const hgt = re(grupos.hgt);
        const nombre = files[0].name; const m = nombre.match(/(\d{3})([AD])_/);
        const desc = m ? m[2] === 'D' : false; // sin nombre LiCSAR: se asume ascendente
        const d = preparar({ w: base.w, h: base.h, norte: base.norte, oeste: base.oeste, dlat: base.dlat, dlon: base.dlon,
          heading: desc ? -168 : -12, inc: 39, lambda, frame: m ? nombre.slice(0, 17) : nombre, par: (nombre.match(/\d{8}_\d{8}/) || [''])[0], unw, cc, hgt });
        if (grupos.pha && base === grupos.pha) msg('Ojo: cargaste fase envuelta (diff_pha). La vista "envuelta" es correcta, pero LOS/vertical no tienen sentido sin desenvolver.');
        else msg('');
        const id = 'propio_' + Date.now(); DATOS[id] = d;
        const it = { id, titulo: 'Archivo propio: ' + nombre, fechas: d.par, tipo: 'propio', vista: 'wrapped',
          descripcion: 'Archivo cargado desde tu computador. Rumbo e incidencia aproximados (' + (desc ? 'descendente' : 'ascendente') + ', 39°). Para dejarlo fijo en la app usa herramientas/preparar_licsar.py y agrégalo a datos-reales/catalogo.js.',
          fuente: nombre };
        (window.CATALOGO_REAL = window.CATALOGO_REAL || []).push(it); lista(); elegir(it);
      } catch (err) { console.error(err); msg('No se pudo leer el archivo: ' + err.message); }
    });
  }

  // ---------- Exportar imagen ----------
  function exportar() {
    const cv = $('real-map'); if (!cv || !R.d) return;
    const a = document.createElement('a'); a.download = (R.item ? R.item.id : 'insar') + '_' + R.vista + '.png'; a.href = cv.toDataURL('image/png'); a.click();
  }

  function init() {
    if (!$('real-map')) return;
    lista();
    $('real-select').addEventListener('change', (e) => { const it = (window.CATALOGO_REAL || []).find((x) => x.id === e.target.value); if (it) elegir(it); });
    $('real-vista').addEventListener('change', (e) => { R.vista = e.target.value; R.rangoCm = calcRango(); $('real-rango').value = R.rangoCm.toFixed(1); redibujar(true); });
    $('real-ciclo').addEventListener('input', (e) => { R.cicloCm = +e.target.value; $('real-ciclo-val').textContent = R.cicloCm.toFixed(2) + ' cm'; redibujar(false); clearTimeout(R.t3); R.t3 = setTimeout(construir3D, 250); });
    $('real-ciclo-reset').addEventListener('click', () => { R.cicloCm = 2.77; sincronizarControles(); redibujar(true); });
    $('real-cc').addEventListener('input', (e) => { R.umbralCc = +e.target.value; $('real-cc-val').textContent = R.umbralCc ? R.umbralCc.toFixed(2) : 'sin máscara'; redibujar(false); clearTimeout(R.t3); R.t3 = setTimeout(construir3D, 250); });
    $('real-inv').addEventListener('change', (e) => { R.invertir = e.target.checked; redibujar(true); });
    $('real-fill').addEventListener('change', (e) => { R.rellenar = e.target.checked; aplicarRelleno(); fijarRef(R.ref); R.rangoCm = calcRango(); redibujar(true); });
    $('real-rango').addEventListener('change', (e) => { R.rangoCm = Math.max(0.1, +e.target.value || 1); redibujar(true); });
    $('real-clic').addEventListener('change', (e) => { R.clic = e.target.value; });
    $('real-ref-reset').addEventListener('click', () => { if (!R.d) return; fijarRef(null); R.rangoCm = calcRango(); sincronizarControles(); redibujar(true); });
    $('real-alt3d').addEventListener('change', (e) => { R.altura3d = e.target.value; construir3D(); });
    $('real-exag').addEventListener('input', (e) => { R.exag = +e.target.value; $('real-exag-val').textContent = R.exag + '×'; clearTimeout(R.t3); R.t3 = setTimeout(construir3D, 120); });
    $('real-sombra').addEventListener('change', (e) => { R.sombra = e.target.checked; construir3D(); });
    $('real-file').addEventListener('change', (e) => archivosPropios(e.target.files));
    const mogiCambio = () => { mogiRefActualizar(); sincronizarMogi(); if (['modelo', 'residuo'].includes(R.vista)) R.rangoCm = R.rangoCm || calcRango(); redibujar(false); clearTimeout(R.t3); R.t3 = setTimeout(construir3D, 250); };
    $('real-mogi-on').addEventListener('change', (e) => { R.mogi = R.mogi || nuevoMogi(); R.mogi.on = e.target.checked; if (!R.mogi.on && ['modelo', 'residuo'].includes(R.vista)) R.vista = 'los'; sincronizarControles(); mogiCambio(); });
    $('real-mogi-prof').addEventListener('input', (e) => { R.mogi.profKm = +e.target.value; mogiCambio(); });
    $('real-mogi-dv').addEventListener('input', (e) => { R.mogi.dV = +e.target.value; mogiCambio(); });
    $('real-mogi-centro').addEventListener('click', () => { R.clic = 'mogi'; $('real-clic').value = 'mogi'; });
    $('real-export').addEventListener('click', exportar);
    const map = $('real-map');
    map.addEventListener('mousemove', inspeccionar);
    const seguir = (e) => { if (!R.d) return; const p = enMapa(e); ponerCursor([p.px, p.py]); };
    map.addEventListener('mousemove', seguir); map.addEventListener('mouseleave', () => ponerCursor(null));
    const cmpc = $('real-cmp-canvas');
    cmpc.addEventListener('mousemove', inspeccionar); cmpc.addEventListener('mousemove', seguir); cmpc.addEventListener('click', clicMapa);
    cmpc.addEventListener('mouseleave', () => ponerCursor(null));
    $('real-3d').addEventListener('mousemove', cursor3D); $('real-3d').addEventListener('mouseleave', () => ponerCursor(null));
    $('real-cmp-btn').addEventListener('click', () => alternarCmp());
    $('real-cortina').addEventListener('input', (e) => { R.cortina = +e.target.value / 100; dibujarCmp(); });
    map.addEventListener('click', clicMapa);
    $('real-mezcla').addEventListener('input', (e) => { R.mezcla = +e.target.value; $('real-mezcla-val').textContent = Math.round(R.mezcla * 100) + ' %'; redibujar(false); clearTimeout(R.t3); R.t3 = setTimeout(construir3D, 250); });
    ['real-sat-a', 'real-sat-b'].forEach((id) => { const c = $(id); c.addEventListener('mousemove', inspeccionar); c.addEventListener('click', clicMapa); });
    $('real-sat3d').addEventListener('change', (e) => { R.sat3d = e.target.checked; construir3D(); });
    const ops = $('real-sat3d-op');
    if (ops) ops.addEventListener('input', (e) => {
      R.sat3dOp = +e.target.value / 100;
      $('real-sat3d-op-val').textContent = Math.round(R.sat3dOp * 100) + ' %';
      if (!R.sat3d) { R.sat3d = true; $('real-sat3d').checked = true; }
      clearTimeout(R.t3); R.t3 = setTimeout(construir3D, 120);
    });
    $('real-ver-sat').addEventListener('click', () => { const box = $('real-realidad'); box.open = true; panelRealidad(); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('real-realidad').addEventListener('toggle', () => { if ($('real-realidad').open) panelRealidad(); });
    const drop = $('real-drop');
    ['dragover', 'dragenter'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => archivosPropios(e.dataTransfer.files));
    window.addEventListener('resize', () => { if (R.d) { dibujarMapa(); V3.dirty = true; } });
    // La comparación parte abierta (se puede cerrar y volver a abrir con el botón)
    alternarCmp(R.cmp, false);
    // al abrir la pestaña: cargar el primer ejemplo
    const abrir = () => { setTimeout(() => { if (!R.item) { const c = (window.CATALOGO_REAL || []).filter((x) => !x.oculto); if (c.length) elegir(c[0]); } else { dibujarMapa(); V3.dirty = true; } }, 30); };
    document.querySelectorAll('[data-tab="reales"]').forEach((b) => b.addEventListener('click', abrir));
    if ((location.hash || '').replace('#', '') === 'reales') abrir();
  }
  window.DatosReales = { R, elegir, redibujar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
