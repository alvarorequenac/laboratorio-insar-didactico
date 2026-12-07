/* Pantalla completa para las vistas 2D, 3D y satelitales.
   Agrega un botón «⛶» en la cabecera de cada tarjeta de la lista VISTAS.
   En pantalla completa la vista ocupa casi toda la pantalla y, a la derecha,
   queda un panel con los controles (opacidad, exageración, vista, etc.), que se
   pueden seguir moviendo. Al salir, cada control vuelve a su lugar original.

   Para agregar otra vista: añade una línea a VISTAS con
     tarjeta: selector de la tarjeta (o de un elemento dentro de ella),
     principal: selector del canvas o contenedor que se agranda,
     extra: controles de fuera de la tarjeta que se llevan al panel (opcional),
     cuadrado: true si el canvas debe quedar cuadrado (opcional). */
(function () {
  'use strict';
  const VISTAS = [
    // Laboratorio
    { tarjeta: '#map-canvas', principal: '#map-canvas', cuadrado: true, extra: ['#view2d-select'] },
    { tarjeta: '#lab-real-card', principal: '#lab-cmp-canvas', cuadrado: true },
    { tarjeta: '#three-wrap', principal: '#three-wrap', extra: ['#view3d-select'] },
    // Datos reales
    { tarjeta: '#real-map', principal: '#real-map', extra: ['#real-vista', '#real-mezcla-wrap', '#real-ciclo-wrap', '#real-rango-wrap', '#real-cc'] },
    { tarjeta: '#real-cmp-card', principal: '#real-cmp-canvas' },
    { tarjeta: '#real-3d', principal: '#real-3d' }
  ];
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  let activo = null; // { card, cfg, movidos: [[nodo, marcador]] }
  const CONFIG = new WeakMap(); // tarjeta → configuración

  function controlDe(sel) {
    const el = document.querySelector(sel); if (!el) return null;
    // se lleva el bloque completo (etiqueta + control), no solo el <select>/<input>
    return el.closest('.real-ctl, label.control, .control') || el;
  }
  function mover(nodo, destino, lista) {
    if (!nodo || !nodo.parentNode) return;
    const m = document.createComment('pc'); nodo.parentNode.insertBefore(m, nodo); lista.push([nodo, m]); destino.appendChild(nodo);
  }

  function entrar(card, cfg) {
    const pedir = card.requestFullscreen || card.webkitRequestFullscreen;
    if (!pedir) { alert('Tu navegador no permite pantalla completa.'); return; }
    const p = pedir.call(card); if (p && p.catch) p.catch(() => {});
  }
  function salir() { const f = document.exitFullscreen || document.webkitExitFullscreen; if (f && fsEl()) f.call(document); }

  function armar(card, cfg) {
    const head = card.querySelector('.card-head, .map-header');
    const principal = card.querySelector(cfg.principal);
    const movidos = [];
    const main = document.createElement('div'); main.className = 'fs-main';
    const lado = document.createElement('div'); lado.className = 'fs-side';
    lado.innerHTML = '<p class="fs-tip">Pantalla completa · <kbd>Esc</kbd> para salir</p>';
    // la vista principal al área grande
    mover(principal, main, movidos);
    // controles de fuera de la tarjeta
    (cfg.extra || []).forEach((s) => mover(controlDe(s), lado, movidos));
    // todo lo demás de la tarjeta (controles, barra de color, textos) al panel lateral
    Array.from(card.children).forEach((ch) => { if (ch !== head && ch !== main && ch !== lado) mover(ch, lado, movidos); });
    card.appendChild(main); card.appendChild(lado);
    card.classList.add('fs-on');
    const bt = card.querySelector('.fs-btn'); if (bt) bt.textContent = '✕ Salir de pantalla completa';
    activo = { card, cfg, main, lado, movidos, principal };
    ajustar();
  }
  function desarmar() {
    if (!activo) return;
    const { card, main, lado, movidos, principal } = activo;
    movidos.reverse().forEach(([n, m]) => { m.parentNode && m.parentNode.replaceChild(n, m); });
    main.remove(); lado.remove(); card.classList.remove('fs-on');
    const bt = card.querySelector('.fs-btn'); if (bt) bt.textContent = '⛶ Pantalla completa';
    if (principal) { principal.style.width = ''; principal.style.height = ''; }
    activo = null;
    avisar();
  }
  // tamaño disponible para la vista principal
  function caja() {
    if (!activo) return null;
    const r = activo.main.getBoundingClientRect();
    return { w: Math.max(100, r.width - 4), h: Math.max(100, r.height - 4) };
  }
  function ajustar() {
    if (!activo) return;
    const { cfg, principal } = activo, b = caja();
    if (principal && cfg.cuadrado) { const s = Math.floor(Math.min(b.w, b.h)); principal.style.width = s + 'px'; principal.style.height = s + 'px'; }
    avisar();
  }
  function avisar() { requestAnimationFrame(() => window.dispatchEvent(new Event('resize'))); }

  // Para los canvas que calculan su propio alto (proporción alto/ancho): ancho que cabe en pantalla completa.
  window.anchoPantallaCompleta = function (cv, altoSobreAncho) {
    if (!activo || !fsEl() || !activo.main.contains(cv)) return 0;
    const b = caja(); const W = Math.floor(Math.min(b.w, b.h / altoSobreAncho));
    cv.style.width = W + 'px'; return W;
  };

  function onCambio() {
    const f = fsEl();
    if (f && !activo) { const cfg = CONFIG.get(f); if (cfg) armar(f, cfg); }
    else if (!f && activo) desarmar();
  }
  document.addEventListener('fullscreenchange', onCambio);
  document.addEventListener('webkitfullscreenchange', onCambio);
  window.addEventListener('resize', () => { if (activo) { const b = caja(), p = activo.principal; if (p && activo.cfg.cuadrado) { const s = Math.floor(Math.min(b.w, b.h)); if (Math.abs(parseFloat(p.style.width) - s) > 2) { p.style.width = s + 'px'; p.style.height = s + 'px'; } } } });

  function iniciar() {
    VISTAS.forEach((cfg) => {
      const el = document.querySelector(cfg.tarjeta); if (!el) return;
      const card = el.closest('.card'); if (!card || card.querySelector('.fs-btn')) return;
      const head = card.querySelector('.card-head, .map-header'); if (!head) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ghost small fs-btn'; b.textContent = '⛶ Pantalla completa';
      b.title = 'Ver esta vista en pantalla completa (Esc para salir)';
      b.addEventListener('click', () => { if (activo && activo.card === card) salir(); else entrar(card, cfg); });
      head.appendChild(b); CONFIG.set(card, cfg);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
