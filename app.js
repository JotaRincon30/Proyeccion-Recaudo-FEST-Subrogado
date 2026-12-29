{
const L = d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['$', '']});
const f0 = L.format(',.0f'), f1 = L.format(',.1f');
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const mes = (s) => MES[+s.slice(5) - 1] + ' ' + s.slice(0, 4);
const st = {esc: 'Ritmo de noviembre', per: '12', um: '360', med: 'saldo', tipo: 'Amortización', me2: 'saldo', ren: 'Medio'};
const DEP = {esc: ['k', 'gRec', 'tRec', 'esc', 'tIrr'], per: ['gRec', 'tRec', 'unidad'], um: ['kIrr', 'gIrr', 'tIrr'], med: ['gMora'], tipo: ['gEst'], me2: ['gEst'], ren: ['kr', 'ren', 'gRen']};
const rows = (id) => { const r = dash.data(id); return r.status === 'ok' ? r.data : null; };
const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const mark = (e, src, field, where) => { e.dataset.source = src; e.dataset.field = field; if (where) e.dataset.where = where; return e; };

// Números sueltos: el elemento dice qué dato muestra
const one = (fmt) => (el) => {
  const r = rows(el.dataset.source); let row = null;
  if (r) { const w = el.dataset.where; row = w ? r.find((x) => String(x[w.split('=')[0]]) === w.split('=')[1]) : r[0]; }
  el.textContent = row ? fmt(row[el.dataset.field]) : '—';
};
dash.draw('n0', one(f0)); dash.draw('n1', one(f1)); dash.draw('m0', one((v) => '$' + f0(v)));
dash.draw('esc', (el) => { el.textContent = st.esc; });
dash.draw('unidad', (el) => { el.textContent = st.per === '999' ? 'año' : 'mes'; });
dash.draw('k', (el) => {
  const r = rows('escenarios'), x = r && r.find((d) => d.escenario === st.esc);
  if (!x) { el.textContent = '—'; return; }
  el.replaceChildren(mark(mk('span', '', '$' + f0(x[el.dataset.f])), 'escenarios', el.dataset.f, 'escenario=' + encodeURIComponent(st.esc)));
});

// Serie del recaudo según escenario y período
function serie() {
  const r = rows('proyeccion'); if (!r) return null;
  const s = r.filter((d) => d.escenario === st.esc);
  if (st.per !== '999') return s.slice(0, +st.per).map((d) => ({t: mes(d.mes), c: d.capital, i: d.intereses}));
  return d3.rollups(s, (v) => [d3.sum(v, (d) => d.capital), d3.sum(v, (d) => d.intereses)], (d) => d.mes.slice(0, 4))
    .map(([y, v]) => ({t: y, s: y, c: v[0], i: v[1]}));
}
function barras(el, data, cols, tip, label) {
  if (!data) { el.replaceChildren(mk('p', '', dash.data(el.dataset.source).status === 'error' ? 'No se pudieron cargar los datos de esta gráfica.' : '—')); return; }
  const W = el.clientWidth || 600, H = 340, m = {t: 24, r: 4, b: 34, l: 58};
  const root = d3.select(el); root.selectAll('*').remove();
  const svg = root.append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', label);
  const x = d3.scaleBand(d3.range(data.length), [m.l, W - m.r]).paddingInner(data.length > 36 ? .15 : .28).paddingOuter(.1);
  const max = d3.max(data, (d) => d3.sum(cols, (c) => d[c.k])) || 1;
  const y = d3.scaleLinear([0, max], [H - m.b, m.t]).nice(5);
  y.ticks(5).forEach((v) => {
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(v)).attr('y2', y(v)).style('stroke', v ? '#D5E3EB' : '#141439');
    svg.append('text').attr('x', m.l - 8).attr('y', y(v) + 4).attr('text-anchor', 'end').text(f0(v));
  });
  const lw = data[0].s ? 40 : 62, step = Math.max(1, Math.ceil(lw / x.step()));
  data.forEach((d, k) => {
    let base = 0;
    cols.forEach((c) => { const v = d[c.k]; if (v > 0) svg.append('rect').attr('x', x(k)).attr('width', x.bandwidth()).attr('y', y(base + v)).attr('height', Math.max(1.5, y(base) - y(base + v) - (base ? 2 : 0))).attr('rx', 2).style('fill', c.col); base += v; });
    if (k % step === 0 && x(k) + x.bandwidth() / 2 + lw / 2 <= W + 12) svg.append('text').attr('x', x(k) + x.bandwidth() / 2).attr('y', H - 12).attr('text-anchor', 'middle').text(d.s || d.t);
    if (x.step() > 46) svg.append('text').attr('x', x(k) + x.bandwidth() / 2).attr('y', y(base) - 7).attr('text-anchor', 'middle').style('font-weight', 600).text(f0(base));
  });
  const t = root.append('div').attr('class', 'fs-tip').attr('hidden', '');
  svg.append('rect').attr('x', m.l).attr('y', 0).attr('width', Math.max(0, W - m.l)).attr('height', H).style('fill', 'transparent').style('touch-action', 'pan-y')
    .on('pointermove pointerdown', (ev) => {
      const px = d3.pointer(ev, svg.node())[0], k = Math.max(0, Math.min(data.length - 1, Math.floor((px - m.l) / x.step())));
      t.attr('hidden', null).text(tip(data[k])); const w = t.node().offsetWidth;
      t.style('left', Math.max(0, Math.min(W - w, x(k) + x.bandwidth() / 2 - w / 2)) + 'px').style('top', '0px');
    }).on('pointerleave', (ev) => { if (ev.pointerType === 'mouse') t.attr('hidden', ''); });
}
dash.draw('gRec', (el) => barras(el, serie(), [{k: 'c', col: '#2051A0'}, {k: 'i', col: '#EF6F18'}],
  (d) => `${d.t}\nFondo: $${f1(d.c)} millones\nICETEX: $${f1(d.i)} millones\nTotal: $${f1(d.c + d.i)} millones`, 'Recaudo proyectado: capital para el fondo e intereses para el ICETEX'));

const fila = (cs) => { const tr = mk('tr'); cs.forEach((c) => tr.append(mk('td', '', c))); return tr; };
dash.draw('tRec', (el) => { let ac = 0; el.replaceChildren(...(serie() || []).map((d) => { ac += d.c; return fila([d.t, f1(d.c), f1(d.i), f1(d.c + d.i), f1(ac)]); })); });
dash.draw('tEsc', (el) => el.replaceChildren(...(rows('escenarios') || []).map((d) => fila([d.escenario, f0(d.enero), f0(d.sem1), f0(d.doce)]))));
dash.draw('tCon', (el) => el.replaceChildren(...(rows('contraste') || []).map((d) => { const t = fila([d.medida, f0(d.proyectado), f0(d.real)]); t.firstChild.style.whiteSpace = 'normal'; return t; })));
dash.draw('tCum', (el) => {
  const th = [...el.closest('table').querySelectorAll('th')].map((x) => x.textContent);
  el.replaceChildren(...(rows('cumplimiento') || []).map((d) => fila([d.mora, f0(d.creditos), f0(d.pagaron), f1(d.programado), f1(d.recibido), '$' + f1(d.de_cada_100)])));
  el.querySelectorAll('td').forEach((td, k) => { td.dataset.l = th[k % th.length]; });
});

// Barras horizontales con el valor impreso
function lista(el, items, max) {
  el.replaceChildren(...items.map((d) => {
    const r = mk('div', 'fs-br'), t = mk('span', 't'), i = mk('i'), v = mk('span', 'v');
    i.style.width = Math.max(0, 100 * d.v / max) + '%'; i.style.background = d.col; t.append(i);
    v.append(mk('b', '', d.a)); if (d.b) v.append(mk('small', '', d.b)); r.append(mk('span', '', d.n), t, v); return r;
  }));
}
dash.draw('base', (el) => {
  const r = rows('resumen'); if (!r) { el.textContent = '—'; return; } const x = r[0];
  lista(el, [['Capital: vuelve al fondo', 'base_cap', '#2051A0'], ['Interés corriente: ICETEX', 'base_int', '#EF6F18'], ['Interés de mora: ICETEX', 'base_mora', '#EF6F18'], ['Prima y otros: por confirmar', 'base_otros', '#B7D9E6'], ['Total pagado', 'base_total', '#141439']]
    .map(([n, k, col]) => ({n, v: x[k], col, a: '$' + f1(x[k])})), x.base_total);
});
dash.draw('gMora', (el) => {
  const r = rows('edad'); if (!r) { el.textContent = '—'; return; } const k = st.med, tot = d3.sum(r, (d) => d[k]);
  lista(el, r.map((d) => ({n: d.edad, v: d[k], col: d.edad === 'Al día' ? '#2051A0' : /año/.test(d.edad) ? '#EF6F18' : '#B7D9E6',
    a: (k === 'creditos' ? '' : '$') + f0(d[k]), b: f1(100 * d[k] / tot) + ' %' + (k === 'creditos' ? '' : ' · ' + f0(d.creditos) + ' créd.')})), d3.max(r, (d) => d[k]));
});
dash.draw('gEst', (el) => {
  const r = rows('estado'); if (!r) { el.textContent = '—'; return; }
  const s = r.filter((d) => d.tipo === st.tipo).sort((a, b) => b[st.me2] - a[st.me2]);
  lista(el, s.map((d) => ({n: d.estado, v: d[st.me2], col: '#2051A0', a: (d.saldo < 0 ? '−$' : '$') + f0(Math.abs(d.saldo)), b: f0(d.creditos) + ' créd.'})), d3.max(s, (d) => d[st.me2]));
});

// Rendimientos
dash.draw('ren', (el) => { el.textContent = st.ren; });
dash.draw('kr', (el) => {
  const r = rows('rendkpi'), x = r && r.find((d) => d.escenario === st.ren);
  if (!x) { el.textContent = '—'; return; }
  el.replaceChildren(mark(mk('span', '', '$' + f0(x[el.dataset.f])), 'rendkpi', el.dataset.f, 'escenario=' + st.ren));
});
dash.draw('gRen', (el) => { const r = rows('rendproy'), k = st.ren.toLowerCase(); barras(el, r && r.map((d) => ({t: mes(d.mes), v: d[k], d})), [{k: 'v', col: '#2051A0'}],
  (x) => `${x.t}\n${st.ren}: $${f1(x.v)} millones\nRango: $${f1(x.d.bajo)} a $${f1(x.d.alto)} millones`, 'Rendimientos proyectados por mes en 2027'); });
dash.draw('gHist', (el) => { const r = rows('rendhist'); barras(el, r && r.map((d) => ({t: mes(d.mes), a: d.mes < '2025-11' ? d.valor : 0, n: d.mes < '2025-11' ? 0 : d.valor, d})), [{k: 'a', col: '#B7D9E6'}, {k: 'n', col: '#2051A0'}],
  (x) => `${x.t}\n$${f1(x.d.valor)} millones\nPor día: $${f1(x.d.por_dia)} millones`, 'Rendimientos causados por mes, julio de 2025 a junio de 2026'); });
dash.draw('tRen', (el) => {
  const r = rows('rendproy'); if (!r) { el.replaceChildren(); return; }
  const t = fila(['Total 2027', ...['bajo', 'medio', 'alto'].map((k) => f1(d3.sum(r, (d) => d[k])))]); t.style.fontWeight = 600;
  el.replaceChildren(...r.map((d) => fila([mes(d.mes), f1(d.bajo), f1(d.medio), f1(d.alto)])), t);
});

const irr = () => { const r = rows('irrecuperable'); return r && r.filter((d) => String(d.umbral) === st.um); };
dash.draw('kIrr', (el) => {
  const s = irr(), a = rows('resumen'); if (!s || !a) { el.replaceChildren(); return; }
  const h = s[0], z = s[12], c = (cls, l, v, sub, field, m) => { const d = mk('div', cls); const n = mk('span', 'num m', v); if (field) mark(n, 'irrecuperable', field, `umbral=${st.um}&mes=${m}`); d.append(mk('span', 'l', l), n, mk('span', 's', sub)); return d; };
  el.replaceChildren(
    c('hot', 'Irrecuperable a noviembre de 2026', '$' + f0(h.saldo), f0(h.creditos) + ' créditos', 'saldo', h.mes),
    c('', 'De ese saldo, capital del fondo', '$' + f0(h.capital), 'Lo demás son intereses y otros cargos', 'capital', h.mes),
    c('nar', 'Llegaría en noviembre de 2027 a', '$' + f0(z.saldo), f0(z.creditos) + ' créditos, si nadie se pone al día', 'saldo', z.mes),
    c('', 'Aún se puede evitar', '$' + f0(z.saldo - h.saldo), f0(z.creditos - h.creditos) + ' créditos que aún no cruzan el límite'));
});
dash.draw('gIrr', (el) => { const s = irr(); barras(el, s && s.map((d) => ({t: mes(d.mes), a: s[0].saldo, n: d.saldo - s[0].saldo, d})), [{k: 'a', col: '#141439'}, {k: 'n', col: '#EF6F18'}],
  (x) => `${x.t}\nTotal: $${f0(x.d.saldo)} millones\n${f0(x.d.creditos)} créditos\nCapital: $${f0(x.d.capital)} millones`, 'Cartera irrecuperable acumulada por mes'); });
dash.draw('tIrr', (el) => {
  const s = irr(), p = rows('proyeccion'); if (!s || !p) { el.replaceChildren(); return; }
  const m = new Map(p.filter((d) => d.escenario === st.esc).map((d) => [d.mes, d.capital]));
  el.replaceChildren(...s.slice(1).map((d) => fila([mes(d.mes), m.has(d.mes) ? f1(m.get(d.mes)) : '—', f0(d.nuevos), f1(d.saldo_nuevo), f0(d.saldo)])));
});

document.querySelectorAll('.fs [data-set]').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.set; st[k] = b.dataset.v;
  document.querySelectorAll(`.fs [data-set="${k}"]`).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  DEP[k].forEach((n) => dash.draw(n));
}));
// En celular, tocar fuera de la gráfica cierra el detalle
document.addEventListener('pointerdown', (ev) => document.querySelectorAll('.fs-tip').forEach((t) => { if (!t.parentNode.contains(ev.target)) t.setAttribute('hidden', ''); }));
const tabs = [...document.querySelectorAll('.fs-tabs button')];
const abrir = (id, link) => {
  if (!tabs.some((t) => t.dataset.tab === id)) return;
  tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === id)));
  document.querySelectorAll('.fs-main > section').forEach((s) => { s.hidden = s.id !== id; });
  if (link) dash.setLink(id);
  tabs.forEach((t) => { if (t.dataset.tab === id) { const p = t.parentElement; p.scrollLeft = t.offsetLeft - p.offsetLeft - (p.clientWidth - t.offsetWidth) / 2; } });
};
tabs.forEach((t) => t.addEventListener('click', () => abrir(t.dataset.tab, true)));
abrir(location.hash.slice(1), false);
addEventListener('beforeprint', () => document.querySelectorAll('.fs-main > section').forEach((s) => { s.hidden = false; }));
addEventListener('afterprint', () => { const o = tabs.find((t) => t.getAttribute('aria-selected') === 'true'); if (o) abrir(o.dataset.tab, false); });
}
