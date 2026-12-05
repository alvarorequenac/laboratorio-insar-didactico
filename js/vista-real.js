/* =====================================================================
   "Cómo se ve en la realidad" en el LABORATORIO.
   Muestra, junto a los mapas 2D y 3D, la imagen satelital en color real
   de la zona de cada ejemplo "real simplificado".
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
  window.registrarImagenLab = function (id, o) {
    const img = new Image(), reg = { img, credito: o.credito || '', listo: false };
    IMG[id] = reg;
    img.onload = () => { reg.listo = true; if (id === actual) pintar(); };
    img.src = o.src;
  };
  function cargar(id) {
    if (IMG[id]) return;
    IMG[id] = { pend: true };
    const s = document.createElement('script'); s.src = 'datos-reales/imagenes/laboratorio/' + id + '.sat.js';
    s.onerror = () => { IMG[id] = { falta: true }; if (id === actual) pintar(); };
    document.head.appendChild(s);
  }
  function pintar() {
    const card = $('lab-real-card'); if (!card || card.hidden) return;
    const ex = (typeof EXAMPLES !== 'undefined' ? EXAMPLES : {})[actual] || {}, r = IMG[actual] || {};
    const cv = $('lab-real-canvas'), msg = $('lab-real-msg');
    const ficticio = !/real/i.test(ex.type || '');
    $('lab-real-pill').textContent = ex.extentKm ? ex.extentKm + ' × ' + ex.extentKm + ' km' : '';
    if (r.listo) {
      const W = cv.clientWidth || 600, dpr = window.devicePixelRatio || 1;
      cv.width = W * dpr; cv.height = W * dpr; cv.style.height = W + 'px'; cv.hidden = false;
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.drawImage(r.img, 0, 0, W, W);
      // escala y norte, igual que el mapa 2D
      const E = ex.extentKm || 50, kmBar = [5, 10, 20, 50, 100].find((v) => v / E * W > 70) || 100, bw = kmBar / E * W;
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(8, W - 30, bw + 16, 24); c.fillStyle = '#111'; c.fillRect(16, W - 14, bw, 4);
      c.font = '11px system-ui'; c.fillText(kmBar + ' km', 16, W - 18);
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(W - 30, 8, 22, 30); c.fillStyle = '#111'; c.font = 'bold 12px system-ui'; c.fillText('N', W - 23, 22);
      c.beginPath(); c.moveTo(W - 19, 25); c.lineTo(W - 14, 35); c.lineTo(W - 24, 35); c.closePath(); c.fill();
      msg.textContent = 'Misma zona y mismo tamaño que el mapa 2D (norte arriba). Ojo: el laboratorio usa una topografía simplificada, así que los cerros del modelo no calzan uno a uno con los de la foto.';
      $('lab-real-credito').textContent = 'Imagen: ' + r.credito;
    } else {
      cv.hidden = true; $('lab-real-credito').textContent = '';
      msg.textContent = r.pend ? 'Cargando imagen satelital…' : ficticio
        ? 'Este es un ejemplo ficticio: no corresponde a un lugar real. Elige un ejemplo "Real simplificado" (Laguna del Maule, Lazufre, Calbuco, Illapel…) para ver su zona.'
        : 'Este ejemplo todavía no tiene imagen. Para crearla: python herramientas/imagen_satelital.py --lab --id ' + actual + ' --centro LAT LON --km ' + (ex.extentKm || 50);
    }
  }
  function cambiar(id) { actual = id; const ex = (typeof EXAMPLES !== 'undefined' ? EXAMPLES : {})[id] || {}; if (/real/i.test(ex.type || '')) cargar(id); pintar(); }
  function alternar(mostrar) {
    const card = $('lab-real-card'); if (!card) return;
    card.hidden = mostrar === undefined ? !card.hidden : !mostrar;
    const b = $('lab-real-btn'); if (b) { b.textContent = card.hidden ? '🛰 Ver zona real' : '🛰 Ocultar zona real'; b.setAttribute('aria-pressed', String(!card.hidden)); }
    if (!card.hidden) { pintar(); card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  }
  function init() {
    const b = $('lab-real-btn'); if (!b) return;
    b.addEventListener('click', () => alternar());
    const c = $('lab-real-cerrar'); if (c) c.addEventListener('click', () => alternar(false));
    window.addEventListener('resize', pintar);
    if (typeof STATE !== 'undefined' && STATE.example) cambiar(STATE.example);
  }
  window.VistaReal = { cambiar, alternar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
