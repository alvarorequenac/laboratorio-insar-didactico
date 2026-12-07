/* Pestaña «Métodos y fuentes»: arma la tabla de Datos reales a partir de
   datos-reales/catalogo.js, para que siempre coincida con los ejemplos.
   El frame y el par se leen del texto «fuente» de cada ejemplo. */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TIPOS = { volcan: 'Volcán', sismo: 'Sismo', subsidencia: 'Subsidencia', ruido: 'Atmósfera / ruido' };
  const JASMIN = 'https://gws-access.jasmin.ac.uk/public/nceo_geohazards/LiCSAR_products.public/';
  const CEDA = 'https://dap.ceda.ac.uk/neodc/comet/data/licsar_products/';
  function enlace(frame, par) {
    const pista = String(parseInt(frame, 10));
    // pares que terminan hasta 2023: solo en el archivo CEDA (pista con 2 dígitos, sin carpeta interferograms/)
    if (+par.slice(9, 13) <= 2023) return [CEDA + pista.padStart(2, '0') + '/' + frame + '/' + par + '/', 'CEDA'];
    return [JASMIN + pista + '/' + frame + '/interferograms/' + par + '/', 'JASMIN'];
  }
  function armar() {
    const tb = document.querySelector('#tabla-reales tbody'); if (!tb) return;
    const cat = (window.CATALOGO_REAL || []).filter((x) => !x.oculto);
    if (!cat.length) { tb.innerHTML = '<tr><td colspan="8">No hay ejemplos en datos-reales/catalogo.js</td></tr>'; return; }
    tb.innerHTML = cat.map((it) => {
      const f = it.fuente || '';
      const frames = f.match(/\d{3}[AD]_\d{5}_\d{6}/g) || [];
      const pares = f.match(/\d{8}_\d{8}/g) || [];
      const fp = frames.map((fr, i) => esc(fr) + (pares[i] ? ' · ' + esc(pares[i]) : '')).join('<br>') || '—';
      const links = frames.map((fr, i) => { if (!pares[i]) return ''; const [u, n] = enlace(fr, pares[i]); return `<a href="${u}" target="_blank" rel="noopener">${n}</a>`; }).filter(Boolean).join('<br>') || '—';
      const fotos = (it.fotos || []).filter((x) => x && x.src).map((x) => esc(x.credito || 'Wikimedia Commons')).join('<br>') || '—';
      return `<tr><td><b>${esc(it.titulo)}</b><br><small>${esc(it.region || '')}</small></td><td>${esc(it.lugar)}</td><td>${esc(it.fechas)}</td><td>${TIPOS[it.tipo] || esc(it.tipo)}</td><td>${fp}</td><td>${links}</td><td><small>${f}</small></td><td><small>${fotos}</small></td></tr>`;
    }).join('');
  }
  // índice: abre la sección y baja hasta ella sin cambiar la dirección (#) que usan las pestañas
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('.metodos-indice a'); if (!a) return;
    const d = document.querySelector(a.getAttribute('href')); if (!d) return;
    e.preventDefault(); d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armar); else armar();
})();
