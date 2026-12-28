// Hace que el tablero funcione como página estática.
(function () {
  const D = window.__D, R = {};
  const run = (n) => document.querySelectorAll('[data-draw="' + n + '"]').forEach((e) => { if (!e.closest('[hidden]')) R[n](e); });
  const all = () => Object.keys(R).forEach(run);
  window.dash = {
    data: (id) => D[id] ? {status: 'ok', data: D[id]} : {status: 'missing', data: []},
    draw: (n, f) => { if (f) R[n] = f; if (R[n]) run(n); },
    setLink: (id) => history.replaceState(null, '', '#' + id)
  };
  document.querySelectorAll('.fs-main > section').forEach((s) => new MutationObserver(all).observe(s, {attributes: true, attributeFilter: ['hidden']}));
  let w = innerWidth, t; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; clearTimeout(t); t = setTimeout(all, 120); } });
})();
