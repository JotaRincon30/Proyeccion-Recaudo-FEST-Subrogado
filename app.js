{
const L = d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['$', '']});
const f0 = L.format(',.0f'), f1 = L.format(',.1f');
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const mes = (s) => MES[+s.slice(5) - 1] + ' ' + s.slice(0, 4);
const st = {esc: 'Ritmo de noviembre', per: '12', um: '360', med: 'saldo', tipo: 'Amortización', me2: 'saldo', ren: 'Medio'};
const DEP = {esc: ['k', 'supone', 'sube', 'reparto', 'gEsc', 'gRec', 'tRec', 'esc', 'tIrr'], per: ['gRec', 'tRec', 'unidad'], um: ['umq', 'bola', 'cCap', 'hecha', 'kIrr', 'gIrr', 'tIrr'], med: ['gMora', 'leeMora'], tipo: ['gEst', 'grupos'], me2: ['gEst', 'grupos'], ren: ['dia', 'kr', 'ren', 'gRen']};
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

const SUP = {'Prudente': 'Supone que cada grupo paga como en noviembre, pero sin abonos de más.', 'Ritmo de noviembre': 'Supone que la gente sigue pagando como pagó en noviembre de 2026.', 'Máximo programado': 'Supone que todos pagan su cuota completa, incluso quienes hoy están atrasados.'};
dash.draw('supone', (el) => { el.textContent = SUP[st.esc]; });
dash.draw('reparto', (el) => {
  const r = rows('escenarios'), x = r && r.find((d) => d.escenario === st.esc); if (!x) { el.textContent = '—'; return; }
  const f = Math.round(100 * x.doce / (x.doce + x.int12)); el.textContent = `De cada $100 que pagan, $${f} vuelven al fondo y $${100 - f} son del ICETEX.`;
});
// Escalera del año: lo que se va acumulando mes a mes
dash.draw('sube', (el) => {
  const r = rows('proyeccion'); if (!r) { el.textContent = '—'; return; }
  let ac = 0; const s = r.filter((d) => d.escenario === st.esc).slice(0, 12).map((d) => ({m: d.mes, c: d.capital, v: ac += d.capital}));
  el.replaceChildren(...s.map((d, k) => { const c = mk('div', k === 11 ? 'u' : k === 5 ? 'x' : k ? '' : 'e'), b = mk('i'); b.style.height = 100 * d.v / ac + '%'; if (k === 0 || k === 5 || k === 11) b.append(mk('b', '', '$' + f0(d.v))); const w = mk('span', 'c'); w.append(b); c.append(w, mk('span', 'm', MES[+d.m.slice(5) - 1])); c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${mes(d.m)}: entran $${f0(d.c)} millones, van $${f0(d.v)} millones`); return c; }));
  const t = mk('span', 'fs-tip'); t.hidden = true; el.append(t);
  const ver = (k) => {
    const c = el.children[k], b = c.querySelector('i'); t.replaceChildren(mk('strong', '', '$' + f0(s[k].c)), mk('span', '', `millones en ${mes(s[k].m)}`), mk('span', '', `Ya van $${f0(s[k].v)}`)); t.hidden = false;
    [...el.children].forEach((x, j) => x.classList.toggle('on', j === k)); el.classList.add('viendo');
    t.style.left = Math.max(0, Math.min(el.clientWidth - t.offsetWidth, c.offsetLeft + (c.offsetWidth - t.offsetWidth) / 2)) + 'px';
    t.style.bottom = el.clientHeight - (b.getBoundingClientRect().top - el.getBoundingClientRect().top) + 8 + 'px';
  };
  const no = () => { t.hidden = true; el.classList.remove('viendo'); [...el.children].forEach((x) => x.classList.remove('on')); };
  el.onpointermove = el.onpointerdown = (ev) => { const R = el.getBoundingClientRect(); ver(Math.max(0, Math.min(11, Math.floor(12 * (ev.clientX - R.left) / R.width)))); };
  el.onpointerleave = (ev) => { if (ev.pointerType === 'mouse') no(); };
  [...el.children].slice(0, 12).forEach((x, k) => { x.onfocus = () => ver(k); x.onblur = no; });
});
// $100 repartidos en pedazos, redondeados para que sumen 100
const cien = (vs) => { const t = d3.sum(vs), p = vs.map((v) => 100 * v / t), n = p.map(Math.floor); d3.range(p.length).sort((i, j) => (p[j] - n[j]) - (p[i] - n[i])).slice(0, 100 - d3.sum(n)).forEach((i) => { n[i]++; }); return n; };
const pedazos = (el, items) => {
  const w = mk('div', 'fs-ped'); w.append(...items.map((d) => { const c = mk('div', d.cls); c.style.flexGrow = d.n; c.append(mk('span', 'num', '$' + d.n), mk('span', 'l', d.l), mk('span', 's', d.s)); return c; })); el.replaceChildren(w);
  if (items.length > 2) el.append(mk('p', 'fs-pn', `Los $${items[1].n} del medio: ${items[1].l}, ${items[1].s}.`));
};
const mora3 = () => { const r = rows('edad'); return r && cien([(d) => d === 'Al día', (d) => d !== 'Al día' && !/año/.test(d), (d) => /año/.test(d)].map((f) => d3.sum(r, (d) => (f(d.edad) ? d.saldo : 0)))); };
dash.draw('c44', (el) => { const n = mora3(); el.textContent = n ? n[2] : '—'; });
dash.draw('cien', (el) => { const n = mora3(); if (!n) { el.textContent = '—'; return; }
  pedazos(el, [{n: n[0], cls: 'p1', l: 'al día', s: 'pagan a tiempo'}, {n: n[1], cls: 'p2', l: 'atrasados', s: 'menos de 1 año'}, {n: n[2], cls: 'p3', l: 'en riesgo', s: 'más de 1 año'}]); });
const etapas = () => { const r = rows('resumen'); return r && cien([r[0].est, r[0].amort]); };
dash.draw('cEst', (el) => { const n = etapas(); el.textContent = n ? n[0] : '—'; });
dash.draw('etapa', (el) => { const n = etapas(); if (!n) { el.textContent = '—'; return; }
  pedazos(el, [{n: n[0], cls: 'p2', l: 'en estudios', s: 'todavía sin cuotas'}, {n: n[1], cls: 'p1', l: 'en pago', s: 'ya tienen cuotas'}]); });
dash.draw('gEsc', (el) => {
  const r = rows('escenarios'); if (!r) { el.textContent = '—'; return; }
  const N = {'Prudente': 'Si no hacen abonos extra', 'Ritmo de noviembre': 'Si pagan como en noviembre', 'Máximo programado': 'Si todos pagan todo'}, m = d3.max(r, (d) => d.doce);
  el.replaceChildren(...r.map((d) => { const c = mk('div', d.escenario === st.esc ? 'on' : ''), n = mk('span', 'n', N[d.escenario]), t = mk('span', 't'), i = mk('i'); n.append(mk('small', '', d.escenario)); i.style.width = 100 * d.doce / m + '%'; t.append(i); c.append(n, t, mk('span', 'num', '$' + f0(d.doce))); return c; }));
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
    c('hot', '¿Cuánto es hoy?', '$' + f0(h.saldo), f0(h.creditos) + ' créditos con ' + UM[st.um][1] + ' de atraso', 'saldo', h.mes),
    c('', '¿Cuánto de eso es plata prestada?', '$' + f0(h.capital), 'Es lo que el fondo dejaría de recibir. Lo demás son intereses y otros cargos', 'capital', h.mes),
    c('nar', '¿A cuánto podría llegar en un año?', '$' + f0(z.saldo), f0(z.creditos) + ' créditos, si nadie se pone al día', 'saldo', z.mes),
    c('', '¿Cuánto se puede salvar todavía?', '$' + f0(z.saldo - h.saldo), f0(z.creditos - h.creditos) + ' créditos atrasados que aún no pasan el límite. Conviene buscarlos ya'));
});
dash.draw('gIrr', (el) => { const s = irr(); barras(el, s && s.map((d) => ({t: mes(d.mes), a: s[0].saldo, n: d.saldo - s[0].saldo, d})), [{k: 'a', col: '#141439'}, {k: 'n', col: '#EF6F18'}],
  (x) => `${x.t}\nTotal: $${f0(x.d.saldo)} millones\n${f0(x.d.creditos)} créditos\nCapital: $${f0(x.d.capital)} millones`, 'Cartera irrecuperable acumulada por mes'); });
dash.draw('tIrr', (el) => {
  const s = irr(), p = rows('proyeccion'); if (!s || !p) { el.replaceChildren(); return; }
  const m = new Map(p.filter((d) => d.escenario === st.esc).map((d) => [d.mes, d.capital]));
  el.replaceChildren(...s.slice(1).map((d) => fila([mes(d.mes), m.has(d.mes) ? f1(m.get(d.mes)) : '—', f0(d.nuevos), f1(d.saldo_nuevo), f0(d.saldo)])));
});

// Rendimientos: pilas de monedas
const sv = (w, h, lab) => { const x = d3.create('svg').attr('viewBox', `0 0 ${w} ${h}`); if (lab) x.attr('role', 'img').attr('aria-label', lab); else x.attr('aria-hidden', 'true'); return x; };
dash.draw('monedas', (el) => {
  const r = rows('rendkpi'), x = r && r.find((d) => d.escenario === el.dataset.esc); if (!x) { el.replaceChildren(); return; }
  const n = Math.round(x.total / 100), H = 30 * 6 + 16, g = sv(96, H);
  d3.range(n).forEach((i) => g.append('rect').attr('x', 6 + [0, 3, -2, 2, -3][i % 5]).attr('y', H - 12 - i * 6).attr('width', 84).attr('height', 10).attr('rx', 5).attr('class', i % 2 ? 'a' : 'b'));
  el.replaceChildren(g.node());
});
dash.draw('dia', (el) => { const r = rows('rendkpi'), x = r && r.find((d) => d.escenario === st.ren); el.textContent = x ? f1(x.por_dia) : '—'; });

// Irrecuperable
const UM = {360: ['1 año', 'más de 1 año'], 720: ['2 años', 'más de 2 años'], 1800: ['5 años', 'más de 5 años']};
dash.draw('umq', (el) => { el.textContent = st.um === '360' ? 'Es el límite que usamos: con más de 360 días de atraso, la base del ICETEX le pone la peor calificación, la E.' : `Más exigente: solo cuenta los créditos con ${UM[st.um][1]} de atraso.`; });
dash.draw('bola', (el) => {
  const s = irr(); if (!s) { el.replaceChildren(); return; }
  const h = s[0].saldo, z = s[12].saldo, R = 128, r1 = R * Math.sqrt(h / z), mkB = (cls, big, l, v, d) => {
    const c = mk('div', cls), g = sv(2 * R + 4, 2 * R + 4);
    g.append('circle').attr('cx', R + 2).attr('cy', big ? R + 2 : 2 * R + 2 - r1).attr('r', big ? R : r1).attr('fill', big ? '#EF6F18' : '#141439');
    if (big) g.append('circle').attr('cx', R + 2).attr('cy', 2 * R + 1 - r1).attr('r', r1 - 1).attr('fill', 'none').attr('stroke', '#141439').attr('stroke-width', 2).attr('stroke-dasharray', '5 6');
    g.append('text').attr('x', R + 2).attr('y', (big ? R + 2 : 2 * R + 2 - r1) + 19).attr('text-anchor', 'middle').attr('class', big ? 'os' : '').text('$' + f0(v));
    c.append(g.node(), mk('b', '', l), mk('span', '', d)); return c;
  };
  const m = mk('div', 'mas'); m.append(mk('span', 'num', '+ $' + f0(z - h)), mk('span', 'l', 'millones más'), mk('span', 's', `si ${f0(s[12].creditos - s[0].creditos)} créditos atrasados no se ponen al día`), mk('span', 'fl', '→'));
  el.replaceChildren(mkB('', false, 'Hoy', h, `${f0(s[0].creditos)} créditos, en millones de pesos`), m, mkB('', true, 'En un año', z, `${f0(s[12].creditos)} créditos, en millones de pesos`));
});
const parteCap = () => { const s = irr(); return s && cien([s[0].capital, s[0].saldo - s[0].capital]); };
dash.draw('cCap', (el) => { const n = parteCap(); el.textContent = n ? n[0] : '—'; });
dash.draw('hecha', (el) => { const n = parteCap(); if (!n) { el.textContent = '—'; return; }
  pedazos(el, [{n: n[0], cls: 'p1', l: 'plata prestada', s: 'es del fondo'}, {n: n[1], cls: 'p2', l: 'intereses y otros', s: 'crecen con el atraso'}]); });
// Cuánto entra de cada $100: vasos que se llenan
const vaso = (d, col) => { const c = mk('div', ''), b = mk('div', 'va'), i = mk('i'), n = Math.round(d.de_cada_100); i.style.height = d.de_cada_100 + '%'; i.style.background = col; b.append(i, mk('span', 'num' + (n > 55 ? ' cl' : ''), '$' + n)); c.append(b, mk('b', '', d.mora === 'Más de 360 días' ? 'Más de 1 año' : d.mora.replace('91 a 360 días', '91 días a 1 año')), mk('span', '', `Pagaron ${f0(d.pagaron)} de ${f0(d.creditos)} créditos`)); return c; };
const colM = (d) => (d.mora === 'Al día' ? '#05247D' : /Más/.test(d.mora) ? '#EF6F18' : '#7FB6CC');
dash.draw('pagan', (el) => { const r = rows('cumplimiento'); el.replaceChildren(...(r || []).map((d) => vaso(d, colM(d)))); });
dash.draw('porque', (el) => { const r = rows('cumplimiento'); if (!r) { el.replaceChildren(); return; }
  el.replaceChildren(...[[r[0], 'Los que están al día', 'Entró la mayor parte de lo que tocaba.'], [r[r.length - 1], 'Los de más de 1 año de atraso', 'No entró casi nada de lo que tocaba.']].map(([d, t, x]) => {
    const c = mk('div', ''), w = mk('div', 'ba'), i = mk('i'); i.style.width = d.de_cada_100 + '%'; i.style.background = colM(d); w.append(i); c.append(mk('span', 'num', '$' + Math.round(d.de_cada_100)), mk('b', '', t), w, mk('span', '', `${x} Pagaron ${f0(d.pagaron)} de ${f0(d.creditos)} créditos.`)); return c; })); });

// Edad de la mora
dash.draw('medt', (el) => { const r = rows('edad'); el.textContent = r ? f0(d3.sum(r, (d) => d[el.dataset.f])) : '—'; });
dash.draw('leeMora', (el) => {
  const r = rows('edad'); if (!r) { el.textContent = '—'; return; } const k = st.med, t = d3.sum(r, (d) => d[k]), u = r[r.length - 1], p = Math.round(100 * u[k] / t);
  el.replaceChildren(mk('b', '', 'Cómo leerlo: '), k === 'creditos' ? `${f0(u[k])} créditos llevan más de 5 años sin ponerse al día. Son ${p} de cada 100 créditos.`
    : `los que llevan más de 5 años sin ponerse al día deben $${f0(u[k])} millones${k === 'capital' ? ' de plata prestada, sin contar intereses' : ' en total'}. Son $${p} de cada $100.`);
});

// Estado actual: estados del ICETEX en grupos
const GR = {
  'Amortización': [
    ['Pagan sin problemas', 'Van en su etapa normal de pago.', '#05247D', ['En amortización']],
    ['Volvieron a ponerse al día', 'Pasaron por cobro y hoy casi todos están al día.', '#2051A0', ['Cobro administrativo devolución', 'Cobro prejurídico - devolución']],
    ['Se están atrasando', 'Cobro administrativo: el ICETEX los busca por atrasos de hasta 90 días.', '#7FB6CC', ['Cobro administrativo ingreso']],
    ['Muy atrasados', 'Cobro prejurídico, por atrasos de más de 90 días, o descuento del salario. Aquí está casi toda la plata en riesgo.', '#EF6F18', ['Cobro prejurídico - ingreso', 'Retención salarial-ingreso']],
    ['Ya no deben', 'Su crédito figura como cancelado.', '#141439', ['Cancelado']]],
  'Estudios': [
    ['Ya terminaron materias', 'Sigue decidir a quién se le perdona la deuda y quién empieza a pagar.', '#05247D', ['Retiro del crédito por terminación de materias']],
    ['Faltan datos por actualizar', 'El estudiante no ha actualizado sus datos en el ICETEX.', '#7FB6CC', ['Sin actualizar datos estudiante']],
    ['A punto de empezar a pagar', 'Se les está armando el plan de cuotas.', '#2051A0', ['Estudio plan de amortización']],
    ['Siguen estudiando', 'Con datos al día, renovación en curso o plata ya girada.', '#2051A0', ['Datos actualizados estudiante', 'Girado', 'Renovación IES']],
    ['En pausa o retirados', 'Aplazaron, quedaron bloqueados por aplazar mucho o dejaron de estudiar.', '#EF6F18', ['Aplazado por procesos especiales', 'Bloqueado por superar número de aplazamientos', 'Retiro del crédito por deserción']],
    ['Ya no deben', 'Su crédito figura como cancelado.', '#141439', ['Cancelado']]]
};
dash.draw('grupos', (el) => {
  const r = rows('estado'); if (!r) { el.replaceChildren(); return; }
  const s = r.filter((d) => d.tipo === st.tipo), us = new Set(), k = st.me2;
  const g = GR[st.tipo].map(([t, x, col, ns]) => { const m = s.filter((d) => ns.includes(d.estado)); m.forEach((d) => us.add(d.estado)); return {t, x, col, ns: m.map((d) => d.estado), saldo: d3.sum(m, (d) => d.saldo), creditos: d3.sum(m, (d) => d.creditos)}; });
  const o = s.filter((d) => !us.has(d.estado)); if (o.length) g.push({t: 'Otros casos', x: 'Situaciones con muy pocos créditos cada una.', col: '#4A4F70', ns: [], saldo: d3.sum(o, (d) => d.saldo), creditos: d3.sum(o, (d) => d.creditos)});
  const n = cien(g.map((d) => Math.max(0, d[k])));
  el.replaceChildren(...g.map((d, i) => {
    const c = mk('div', ''), v = sv(118, 118); d3.range(100).forEach((j) => v.append('rect').attr('x', (j % 10) * 12).attr('y', 108 - Math.floor(j / 10) * 12).attr('width', 10).attr('height', 10).attr('rx', 2).attr('fill', j < n[i] ? d.col : '#D5E3EB'));
    const p = k === 'saldo' ? '$' : '', q0 = Math.max(0, d[k]) > 0 && n[i] === 0, tx = mk('div', 'tx'), ca = mk('p', 'ca');
    ca.append(mk('span', 'num', q0 ? `Menos de ${p}1` : p + n[i]), mk('span', '', ` de cada ${p}100`));
    tx.append(mk('h3', '', d.t), ca, mk('p', '', d.x), mk('p', 'ci', d.saldo < 0 ? `${f0(d.creditos)} créditos` : `$${f0(d.saldo)} millones · ${f0(d.creditos)} créditos`)); if (d.ns.length) tx.append(mk('p', 'of', 'En el ICETEX: ' + d.ns.join(', ').toLowerCase().replace('ies', 'IES')));
    c.append(v.node(), tx); return c;
  }));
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
addEventListener('beforeprint', () => document.querySelectorAll('.fs-main > section').forEach((s) => { s.hidden = false; s.querySelectorAll('details').forEach((d) => { d.open = true; }); }));
addEventListener('afterprint', () => { const o = tabs.find((t) => t.getAttribute('aria-selected') === 'true'); if (o) abrir(o.dataset.tab, false); });
}
