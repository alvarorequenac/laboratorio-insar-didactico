/* =====================================================================
   "Cómo se ve en la realidad" en el LABORATORIO.
   Compara, con una cortina deslizante, el patrón InSAR dibujado sobre la
   imagen satelital en color real de la zona de cada ejemplo "real
   simplificado". Así el encuadre y la escala calzan píxel a píxel.
   La casilla "Usar el mapa 2D puro" muestra el mapa 2D del laboratorio a la izquierda.
   - Las imágenes están en datos-reales/imagenes/laboratorio/<id>.sat.js
   - Para crear o cambiar una:
       python herramientas/imagen_satelital.py --lab --id <id> --centro LAT LON --km <extentKm> [--x0 <x0Km>]
   - Los ejemplos ficticios no tienen zona real.
   ===================================================================== */
(function () {
  'use strict';
  const IMG = {};                      // id -> { img, credito, listo } | { pend } | { falta }
  const $ = (id) => document.getElementById(id);
  let actual = null;
  let cortina = 0.5;                   // 0 = solo InSAR · 1 = solo satélite
  let opacidad = 0.62;                 // opacidad de los colores InSAR sobre la foto
  let modoMapa = false;                // true = mapa 2D puro del laboratorio; false = patrón InSAR sobre la foto real
  let ocultoPara = null;               // ejemplo para el que el usuario cerró la tarjeta
  window.registrarImagenLab = function (id, o) {
    const img = new Image(), reg = { img, credito: o.credito || '', listo: false };
    IMG[id] = reg;
    img.onload = () => { reg.listo = true; if (id === actual) { pintar(); if (window.refrescar3DLab) window.refrescar3DLab(); } };
    img.src = o.src;
  };
  function cargar(id) {
    if (IMG[id]) return;
    IMG[id] = { pend: true };
    const s = document.createElement('script'); s.src = 'datos-reales/imagenes/laboratorio/' + id + '.sat.js';
    s.onerror = () => { IMG[id] = { falta: true }; if (id === actual) pintar(); };
    document.head.appendChild(s);
  }
  const esReal = (id) => {
    const ex = (typeof EXAMPLES !== 'undefined' ? EXAMPLES : {})[id] || {};
    return /real/i.test(ex.type || '');
  };
  function boton() {
    const b = $('lab-real-btn'); if (!b) return;
    const card = $('lab-real-card');
    b.textContent = card.hidden ? '🛰 Comparar con satélite' : '🛰 Ocultar comparación';
    b.setAttribute('aria-pressed', String(!card.hidden));
  }
  function mostrar(on, scroll) {
    const card = $('lab-real-card'); if (!card) return;
    card.hidden = !on;
    if (!on) ocultoPara = actual; else ocultoPara = null;
    boton();
    if (on) { pintar(); if (scroll !== false) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  }
  // Etiqueta con fondo blanco semitransparente.
  function etiqueta(c, texto, x, y, alinear) {
    c.font = '600 12px "Noto Sans", "Segoe UI", Arial, sans-serif';
    const w = c.measureText(texto).width + 10;
    const X = alinear === 'r' ? x - w : x;
    c.fillStyle = 'rgba(255,255,255,.88)'; c.fillRect(X, y - 13, w, 19);
    c.fillStyle = '#111'; c.fillText(texto, X + 5, y + 1);
  }
  // Capa de colores InSAR del laboratorio (misma paleta/escala que el mapa 2D),
  // sin el mar ni los píxeles sin coherencia: así la foto real se ve debajo y
  // ambas vistas calzan píxel a píxel.
  function capaInSAR() {
    if (typeof STATE === 'undefined' || !STATE.data || typeof colorFor !== 'function') return null;
    const D = STATE.data, N = D.N, view = STATE.view2d || 'wrapped';
    let scale = null;
    try { if (typeof getColorScale === 'function') scale = getColorScale(view); } catch (e) { /* sin escala */ }
    if (!scale) return null;
    const off = document.createElement('canvas'); off.width = N; off.height = N;
    const c = off.getContext('2d'), img = c.createImageData(N, N);
    const conDecor = view !== 'wrapped' && view !== 'uz' && view !== 'ue';
    for (let idx = 0; idx < N * N; idx++) {
      if (!D.valid[idx]) continue;
      if (conDecor && D.decor && D.decor[idx]) continue;
      const rgba = colorFor(view, idx, scale), p = idx * 4;
      img.data[p] = rgba[0]; img.data[p + 1] = rgba[1]; img.data[p + 2] = rgba[2];
      img.data[p + 3] = rgba[3] == null ? 255 : rgba[3];
    }
    c.putImageData(img, 0, 0);
    return off;
  }
  function pintar() {
    const card = $('lab-real-card'); if (!card || card.hidden) return;
    const ex = (typeof EXAMPLES !== 'undefined' ? EXAMPLES : {})[actual] || {}, r = IMG[actual] || {};
    const cv = $('lab-cmp-canvas'), msg = $('lab-real-msg');
    const ficticio = !esReal(actual);
    $('lab-real-pill').textContent = ex.extentKm ? ex.extentKm + ' × ' + ex.extentKm + ' km' : '';
    if (r.listo) {
      cv.hidden = false;
      $('lab-cortina-wrap').hidden = false;
      const W = cv.clientWidth || 600, H = W, dpr = window.devicePixelRatio || 1;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      c.imageSmoothingEnabled = true;
      // Base: imagen satelital completa (queda a la derecha de la cortina).
      c.drawImage(r.img, 0, 0, W, H);
      // Izquierda: el patrón InSAR dibujado SOBRE la misma foto (calza a la perfección)
      // o, si se pide, el mapa 2D puro del laboratorio.
      const cx = Math.round(cortina * W), map = $('map-canvas');
      if (cx > 0) {
        c.save(); c.beginPath(); c.rect(0, 0, cx, H); c.clip();
        const capa = modoMapa ? null : capaInSAR();
        if (capa) {
          c.globalAlpha = opacidad; c.imageSmoothingEnabled = false;
          c.drawImage(capa, 0, 0, W, H); c.globalAlpha = 1;
        } else if (map) {
          c.imageSmoothingEnabled = false; c.drawImage(map, 0, 0, W, H);
        }
        c.restore();
      }
      // Línea de la cortina y tirador.
      if (cx > 0 && cx < W) {
        c.fillStyle = '#fff'; c.fillRect(cx - 1.5, 0, 3, H); c.fillStyle = '#111'; c.fillRect(cx - 0.5, 0, 1, H);
        c.beginPath(); c.arc(cx, H / 2, 12, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#111'; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = '#111'; c.font = 'bold 12px "Noto Sans", "Segoe UI", Arial, sans-serif'; c.textAlign = 'center'; c.fillText('◀▶', cx, H / 2 + 4); c.textAlign = 'left';
      }
      // Etiquetas de cada lado.
      if (cx > 70) etiqueta(c, modoMapa ? 'Mapa 2D' : 'InSAR sobre la foto', cx - 6, H - 46, 'r');
      if (cx < W - 90) etiqueta(c, 'Satélite (color real)', cx + 6, H - 46, 'l');
      if (window.dibujarLugaresLab) window.dibujarLugaresLab(c, W, H, ex);
      // Escala y norte, iguales que en el mapa 2D.
      const E = ex.extentKm || 50, kmBar = [5, 10, 20, 50, 100].find((v) => v / E * W > 70) || 100, bw = kmBar / E * W;
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(8, H - 30, bw + 16, 24); c.fillStyle = '#111'; c.fillRect(16, H - 14, bw, 4);
      c.font = '11px "Noto Sans", "Segoe UI", Arial, sans-serif'; c.fillText(kmBar + ' km', 16, H - 18);
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(W - 30, 8, 22, 30); c.fillStyle = '#111'; c.font = 'bold 12px "Noto Sans", "Segoe UI", Arial, sans-serif'; c.fillText('N', W - 23, 22);
      c.beginPath(); c.moveTo(W - 19, 25); c.lineTo(W - 14, 35); c.lineTo(W - 24, 35); c.closePath(); c.fill();
      msg.textContent = modoMapa
        ? 'Modo mapa 2D puro: mismo encuadre, escala, relieve y lagos reales que la foto. Desmarca la casilla para ver el patrón InSAR dibujado sobre la foto.'
        : 'El patrón InSAR del laboratorio está dibujado sobre la foto real de la misma zona (mismo encuadre y escala, norte arriba), así que ambos calzan píxel a píxel. Desliza la cortina para pasar de la foto con colores InSAR a la foto sola. El relieve y los lagos del laboratorio son los reales (gris = agua, sin datos InSAR); la deformación es un modelo simplificado.';
      $('lab-real-credito').textContent = 'Imagen: ' + r.credito;
    } else {
      cv.hidden = true; $('lab-cortina-wrap').hidden = true; $('lab-real-credito').textContent = '';
      msg.textContent = r.pend ? 'Cargando imagen satelital…' : ficticio
        ? 'Este es un ejemplo ficticio: no corresponde a un lugar real. Elige un ejemplo "Real simplificado" (Laguna del Maule, Lazufre, Calbuco, Illapel…) para comparar con su zona.'
        : 'Este ejemplo todavía no tiene imagen. Para crearla: python herramientas/imagen_satelital.py --lab --id ' + actual + ' --centro LAT LON --km ' + (ex.extentKm || 50);
    }
  }
  function cambiar(id) {
    actual = id;
    const real = esReal(id);
    if (real) cargar(id);
    const w3 = $('lab-sat3d-wrap'); if (w3) w3.hidden = !real;
    const o3 = $('lab-sat3d-op-wrap'); if (o3) o3.hidden = !real || !($('lab-sat3d') || {}).checked;
    const card = $('lab-real-card');
    if (card) {
      // Al cambiar de ejemplo, vuelve a abrirse para los ejemplos reales
      // (salvo que el usuario lo haya ocultado justo para este ejemplo).
      if (real && id !== ocultoPara) card.hidden = false;
      else if (!real) card.hidden = true;
      boton();
    }
    pintar();
  }
  // Píxeles de la foto satelital remuestreada a la grilla N×N del laboratorio (para pintar el 3D)
  const PIX = {};
  function pixeles(id, N) {
    const r = IMG[id]; if (!r || !r.listo) return null;
    const k = id + '|' + N; if (PIX[k]) return PIX[k];
    const c = document.createElement('canvas'); c.width = N; c.height = N;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(r.img, 0, 0, N, N);
    return (PIX[k] = g.getImageData(0, 0, N, N).data);
  }
  function alternar(on) {
    mostrar(on === undefined ? $('lab-real-card').hidden : !!on);
  }
  function init() {
    const b = $('lab-real-btn'); if (!b) return;
    b.addEventListener('click', () => alternar());
    const c = $('lab-real-cerrar'); if (c) c.addEventListener('click', () => alternar(false));
    const s = $('lab-cortina');
    if (s) s.addEventListener('input', (e) => { cortina = +e.target.value / 100; pintar(); });
    const op = $('lab-opacidad');
    if (op) op.addEventListener('input', (e) => { opacidad = +e.target.value / 100; $('lab-opacidad-val').textContent = e.target.value + ' %'; pintar(); });
    const mm = $('lab-real-mapa');
    if (mm) { mm.checked = modoMapa; mm.addEventListener('change', (e) => { modoMapa = e.target.checked; pintar(); }); }
    // Arrastrar sobre la imagen también mueve la cortina.
    const cv = $('lab-cmp-canvas');
    if (cv) {
      let activo = false;
      const mover = (e) => {
        const b = cv.getBoundingClientRect();
        cortina = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width));
        if (s) s.value = Math.round(cortina * 100);
        pintar();
      };
      cv.addEventListener('pointerdown', (e) => { activo = true; cv.setPointerCapture(e.pointerId); mover(e); });
      cv.addEventListener('pointermove', (e) => { if (activo) mover(e); });
      cv.addEventListener('pointerup', () => { activo = false; });
      cv.addEventListener('pointercancel', () => { activo = false; });
    }
    window.addEventListener('resize', pintar);
    const card = $('lab-real-card');
    if (card && window.ResizeObserver) {
      let ancho = 0;
      new ResizeObserver((entradas) => {
        const w = entradas[0].contentRect.width;
        if (w > 10 && Math.abs(w - ancho) > 1) { ancho = w; pintar(); }
      }).observe(card);
    }
    if (typeof STATE !== 'undefined' && STATE.example) cambiar(STATE.example);
  }
  window.VistaReal = { cambiar, alternar, refrescar: pintar, pixeles };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
