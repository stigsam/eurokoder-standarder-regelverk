/*
 * app.js – dashboardets beregninger, diagrammer, tabeller og filtre.
 * Hver blokk { … } har eget skop. Det som deles mellom blokkene, ligger på window.
 */

/* ---------- Nøkkeltall og beregninger ---------- */
{
dash.calc('nokkeltall', {
  title: 'Nøkkeltall for delene',
  description: 'Teller deler totalt, publisert av CEN, utgitt som SN-EN og med ferdig nasjonalt tillegg.',
  inputs: ['deler'],
  fn: (deler) => [
    {maal: 'totalt', verdi: deler.length},
    {maal: 'cen', verdi: deler.filter((d) => d.cen_aar != null).length},
    {maal: 'sn', verdi: deler.filter((d) => d.sn_aar != null).length},
    {maal: 'na', verdi: deler.filter((d) => d.nasjonalt_tillegg === 'Publisert').length}
  ]
});
dash.calc('per_eurokode', {
  title: 'Deler per eurokode og status',
  description: 'Antall deler i hver eurokode fordelt på status.',
  inputs: ['deler'],
  fn: (deler) => {
    const koder = [...new Set(deler.map((d) => d.eurokode))];
    return koder.map((k) => {
      const r = deler.filter((d) => d.eurokode === k);
      return {
        eurokode: k,
        sn: r.filter((d) => d.status === 'SN-EN førstandard').length,
        cen: r.filter((d) => d.status === 'Publisert av CEN').length,
        vedtatt: r.filter((d) => d.status === 'Vedtatt i CEN').length
      };
    });
  }
});
dash.calc('frister', {
  title: 'Milepæler med norsk dato',
  description: 'Milepælenes datoer skrevet som dd.mm.åååå.',
  inputs: ['milepaeler'],
  fn: (milepaeler) => milepaeler.map((m) => ({id: m.id, dato: m.dato, dato_tekst: m.dato.slice(8, 10) + '.' + m.dato.slice(5, 7) + '.' + m.dato.slice(0, 4)}))
});
dash.calc('endring_oppsummering', {
  title: 'Antall endringspunkter',
  description: 'Teller endringspunktene totalt og hvor mange som gjelder nye deler.',
  inputs: ['endringer'],
  fn: (endringer) => [
    {maal: 'totalt', verdi: endringer.length},
    {maal: 'nydel', verdi: endringer.filter((e) => e.type === 'Ny del').length}
  ]
});
dash.calc('regelverk_tall', {
  title: 'Nøkkeltall for annet regelverk',
  description: 'Teller forskrifter og standarder totalt og etter status.',
  inputs: ['regelverk'],
  fn: (regelverk) => [
    {maal: 'totalt', verdi: regelverk.length},
    {maal: 'ny', verdi: regelverk.filter((r) => r.status === 'Ny utgave').length},
    {maal: 'endring', verdi: regelverk.filter((r) => ['Høring avsluttet', 'Varslet høring', 'Under revisjon'].includes(r.status)).length},
    {maal: 'tilbake', verdi: regelverk.filter((r) => r.status === 'Tilbaketrukket').length}
  ]
});
dash.calc('regelverk_matrise', {
  title: 'Regelverk etter område og status',
  description: 'Antall forskrifter og standarder for hvert område og hver status.',
  inputs: ['regelverk'],
  fn: (regelverk) => {
    const omr = ['TEK17 og forskrifter', 'NS-standarder', 'Kartverket / SOSI'];
    const st = ['Ny utgave', 'Høring avsluttet', 'Varslet høring', 'Under revisjon', 'Gjeldende', 'Tilbaketrukket'];
    return omr.flatMap((o) => st.map((s) => ({omraade: o, status: s, antall: regelverk.filter((r) => r.omraade === o && r.status === s).length})));
  }
});

window.ek = {
  fmt: d3.format(','),
  dato: (s) => s ? s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4) : '–',
  statusFarge: () => ({'Ny utgave': dash.colors[0], 'Høring avsluttet': dash.colors[1], 'Varslet høring': dash.colors[2], 'Under revisjon': dash.colors[3], 'Gjeldende': 'var(--cds-chart-muted)', 'Tilbaketrukket': 'var(--color-bad)'}),
  typeFarge: () => ({'Ny del': dash.colors[0], 'Ny metode': dash.colors[1], 'Nytt innhold': dash.colors[2], 'Omstrukturering': dash.colors[3], 'Revisjon': dash.colors[4], 'Forenkling': dash.colors[5]}),
  naFarge: () => ({'Under utarbeiding': dash.colors[0], 'Publisert': dash.colors[2]}),
  naNavn: {'Under utarbeiding': 'SN-EN, nasjonalt tillegg under utarbeiding', 'Publisert': 'Nasjonalt tillegg publisert'},
  omrFarge: (o) => ({'TEK17 og forskrifter': dash.colors[0], 'NS-standarder': dash.colors[1], 'Kartverket / SOSI': dash.colors[2]})[o] || 'var(--cds-chart-muted)',
  verdi: (sel) => { const el = document.querySelector(sel); return el ? el.value : ''; },
  tip: (el, ev, lines) => {
    let tip = el.querySelector('.ek-tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'ek-tip'; el.append(tip); }
    tip.replaceChildren(...lines.map(([txt, farge], i) => {
      const l = document.createElement('div');
      if (i === 0) l.className = 't';
      if (farge) { const sw = document.createElement('i'); sw.style.background = farge; l.append(sw); }
      l.append(txt);
      return l;
    }));
    tip.hidden = false;
    const [mx, my] = d3.pointer(ev, el);
    tip.style.left = Math.min(Math.max(0, mx + 12), el.clientWidth - tip.offsetWidth) + 'px';
    tip.style.top = (my + 14) + 'px';
  },
  skjulTip: (el) => { const tip = el.querySelector('.ek-tip'); if (tip) tip.hidden = true; },
  pill: (td, txt, farge) => { const p = document.createElement('span'); p.className = 'ek-pill'; p.style.setProperty('--pc', farge || 'var(--color-border-line)'); p.textContent = txt; td.append(p); },
  rad: (tr, txt, cls) => { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = txt; tr.append(c); return c; },
  naaRad: (now) => {
    const li = document.createElement('li'); li.className = 'naa';
    const d = document.createElement('div'); d.className = 'd'; d.textContent = ek.dato(now.toISOString().slice(0, 10));
    const n = document.createElement('div'); n.className = 'n'; n.textContent = 'I dag';
    li.append(d, n);
    return li;
  }
};

const kpi = (id, maal, felt) => (el) => {
  const r = dash.data(id);
  const row = r.status === 'ok' ? r.data.find((x) => (x.maal ?? x.id) === maal) : null;
  el.classList.toggle('dash-skeleton', r.status === 'loading');
  el.textContent = row ? (felt ? row[felt] : ek.fmt(row.verdi)) : '—';
};
dash.draw('k-tot', kpi('nokkeltall', 'totalt'));
dash.draw('k-cen', kpi('nokkeltall', 'cen'));
dash.draw('k-sn', kpi('nokkeltall', 'sn'));
dash.draw('k-na', kpi('nokkeltall', 'na'));
dash.draw('k-dow', kpi('frister', 'dow', 'dato_tekst'));
dash.draw('k-dager', (el) => {
  const r = dash.data('frister');
  const row = r.status === 'ok' ? r.data.find((x) => x.id === 'dow') : null;
  if (!row) { el.textContent = '—'; return; }
  const dager = Math.ceil((new Date(row.dato + 'T00:00:00Z') - new Date()) / 864e5);
  el.textContent = dager > 0 ? 'Om ' + ek.fmt(dager) + ' dager' : 'Passert';
});
dash.draw('e-tot', kpi('endring_oppsummering', 'totalt'));
dash.draw('e-nydel', kpi('endring_oppsummering', 'nydel'));
dash.draw('r-tot', kpi('regelverk_tall', 'totalt'));
dash.draw('r-ny', kpi('regelverk_tall', 'ny'));
dash.draw('r-endring', kpi('regelverk_tall', 'endring'));
dash.draw('r-tilbake', kpi('regelverk_tall', 'tilbake'));
}

/* ---------- Eurokodene: prikkdiagram og milepæler ---------- */
{
dash.draw('na-legend', (el) => {
  const farge = ek.naFarge();
  el.replaceChildren(...Object.keys(farge).map((k) => { const sp = document.createElement('span'); sp.style.setProperty('--sw', farge[k]); sp.textContent = ek.naNavn[k]; return sp; }));
});

dash.draw('utrulling', (el) => {
  const r = dash.data('deler');
  const p = dash.data('per_eurokode');
  el.classList.toggle('dash-skeleton', r.status === 'loading');
  el.replaceChildren();
  if (r.status !== 'ok' || p.status !== 'ok') return;
  const rader = r.data.filter((d) => d.sn_aar != null);
  const koder = p.data.map((d) => d.eurokode);
  const aar = d3.range(d3.min(rader, (d) => d.sn_aar), d3.max(rader, (d) => d.sn_aar) + 1);
  const W = Math.max(280, el.clientWidth);
  const rowH = 30, top = 4, bottom = 26, right = 34;
  const H = top + bottom + koder.length * rowH;
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('font-family', 'var(--font-anthropic-sans)')
    .attr('role', 'img').attr('aria-label', 'Prikkdiagram: antall deler per eurokode etter år for SN-EN-utgivelse');
  const probe = svg.append('text').attr('font-size', 12);
  let left = 0;
  koder.forEach((k) => { probe.text(k); left = Math.max(left, probe.node().getComputedTextLength()); });
  probe.remove();
  left += 14;
  const x = d3.scaleBand(aar, [left, W - right]).padding(0.08);
  const y = d3.scaleBand(koder, [top, H - bottom]).padding(0.2);
  svg.append('g').selectAll('rect').data(aar.filter((a, i) => i % 2 === 0)).join('rect')
    .attr('x', (a) => x(a) - x.step() * x.paddingInner() / 2).attr('width', x.step()).attr('y', top).attr('height', H - bottom - top)
    .attr('fill', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(aar).join('text')
    .attr('x', (a) => x(a) + x.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text((a) => a);
  svg.append('g').selectAll('text').data(koder).join('text')
    .attr('x', left - 12).attr('y', (k) => y(k) + y.bandwidth() / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('font-size', 12).attr('fill', 'var(--color-fg)').text((k) => k);
  const tot = (d) => d.sn + d.cen + d.vedtatt;
  svg.append('g').selectAll('text').data(p.data).join('text')
    .attr('x', W - right + 10).attr('y', (d) => y(d.eurokode) + y.bandwidth() / 2).attr('dy', '0.35em').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text((d) => ek.fmt(tot(d)));
  const grupper = d3.flatRollup(rader, (v) => v, (d) => d.eurokode, (d) => d.sn_aar);
  const rad = Math.min(5, y.bandwidth() / 2 - 1);
  const g = svg.append('g');
  const naFarge = ek.naFarge();
  grupper.forEach(([k, a, alle]) => {
    const deler = alle.slice().sort((d1, d2) => (d2.nasjonalt_tillegg === 'Publisert') - (d1.nasjonalt_tillegg === 'Publisert'));
    const n = deler.length;
    const gap = Math.min(rad * 2 + 3, (x.bandwidth() - rad * 2) / Math.max(1, n - 1));
    const x0 = x(a) + x.bandwidth() / 2 - gap * (n - 1) / 2;
    const cy = y(k) + y.bandwidth() / 2;
    deler.forEach((d, i) => g.append('circle').attr('cx', x0 + i * gap).attr('cy', cy).attr('r', rad).style('fill', naFarge[d.nasjonalt_tillegg] || 'var(--cds-chart-muted)'));
    g.append('rect').attr('class', 'hit').attr('x', x(a)).attr('y', y(k)).attr('width', x.bandwidth()).attr('height', y.bandwidth()).attr('fill', 'transparent')
      .on('pointermove', (ev) => ek.tip(el, ev, [[k + ', ' + a + ': ' + ek.fmt(n) + (n === 1 ? ' del' : ' deler')], ...deler.map((d) => [d.del + ' ' + d.tittel + (d.nasjonalt_tillegg === 'Publisert' ? ' (NA publisert)' : ''), naFarge[d.nasjonalt_tillegg]])]))
      .on('pointerleave', () => ek.skjulTip(el));
  });
});

dash.draw('tidslinje', (el) => {
  const r = dash.data('milepaeler');
  el.classList.toggle('dash-skeleton', r.status === 'loading');
  el.replaceChildren();
  if (r.status !== 'ok') return;
  const now = new Date();
  const rows = r.data.slice().sort((a, b) => a.dato.localeCompare(b.dato));
  const nextIdx = rows.findIndex((m) => new Date(m.dato) > now);
  rows.forEach((m, i) => {
    if (i === nextIdx) el.append(ek.naaRad(now));
    const li = document.createElement('li');
    const fremtid = new Date(m.dato) > now;
    if (fremtid) li.classList.add('future');
    if (i === nextIdx) li.classList.add('today');
    li.style.setProperty('--dot', m.aktor === 'Norge' ? dash.colors[0] : (fremtid ? 'var(--cds-chart-muted)' : dash.colors[1]));
    const d = document.createElement('div'); d.className = 'd'; d.textContent = (m.presisjon === 'Omtrentlig' ? 'ca. ' : '') + ek.dato(m.dato);
    const t = document.createElement('div');
    const h = document.createElement('div'); h.textContent = m.hendelse;
    const a = document.createElement('div'); a.className = 'a'; a.textContent = m.aktor + (i === nextIdx ? ' · neste milepæl' : '');
    t.append(h, a); li.append(d, t); el.append(li);
  });
  if (nextIdx === -1) el.append(ek.naaRad(now));
});
}

/* ---------- Hva endres, endringsblad og nye eurokoder ---------- */
{
document.querySelectorAll('.ek-etype, .ek-ekode').forEach((s) => s.addEventListener('change', () => { dash.draw('endringstabell'); dash.draw('e-antall'); }));

const ekEndringer = () => {
  const r = dash.data('endringer');
  if (r.status !== 'ok') return null;
  const type = ek.verdi('.ek-etype'), kode = ek.verdi('.ek-ekode');
  return r.data.filter((e) => (!type || e.type === type) && (!kode || e.eurokode === kode));
};
dash.draw('e-antall', (el) => {
  const rows = ekEndringer();
  el.textContent = rows ? 'Viser ' + ek.fmt(rows.length) + ' av ' + ek.fmt(dash.data('endringer').data.length) + ' endringspunkter.' : '';
});
dash.draw('endringstabell', (el) => {
  const rows = ekEndringer();
  el.replaceChildren();
  if (!rows) return;
  const farge = ek.typeFarge();
  rows.forEach((e) => {
    const tr = document.createElement('tr');
    tr.dataset.key = e.id;
    ek.rad(tr, e.del); ek.rad(tr, e.tema); ek.rad(tr, e.endring);
    ek.pill(ek.rad(tr, ''), e.type, farge[e.type]);
    ek.rad(tr, e.grunnlag, e.grunnlag === 'Bekreftet i kilde' ? 'ek-hide' : 'ek-hide ek-warn');
    el.append(tr);
  });
});

dash.draw('blad', (el) => {
  const r = dash.data('endringsblad');
  el.replaceChildren();
  if (r.status !== 'ok') return;
  const farge = {'Vedtatt': dash.colors[0], 'Høring': dash.colors[1], 'Under utarbeiding': 'var(--cds-chart-muted)'};
  r.data.forEach((d) => {
    const tr = document.createElement('tr');
    ek.rad(tr, d.endringsblad);
    ek.pill(ek.rad(tr, ''), d.status, farge[d.status]);
    ek.rad(tr, ek.dato(d.frist), 'ek-hide');
    ek.rad(tr, d.innhold);
    el.append(tr);
  });
});
dash.draw('nye', (el) => {
  const r = dash.data('nye_eurokoder');
  el.replaceChildren();
  if (r.status !== 'ok') return;
  r.data.forEach((d) => {
    const tr = document.createElement('tr');
    ek.rad(tr, d.dokument); ek.rad(tr, d.tittel); ek.rad(tr, d.status);
    ek.rad(tr, d.grunnlag, d.grunnlag === 'Bekreftet i kilde' ? 'ek-hide' : 'ek-hide ek-warn');
    el.append(tr);
  });
});
}

/* ---------- Andre standarder og regelverk ---------- */
{
document.querySelectorAll('.ek-romr, .ek-rstatus').forEach((s) => s.addEventListener('change', () => { dash.draw('r-tabell'); dash.draw('r-antall'); dash.draw('r-matrise'); }));
document.querySelectorAll('.ek-rsok').forEach((s) => s.addEventListener('input', () => { dash.draw('r-tabell'); dash.draw('r-antall'); }));

dash.draw('r-legend', (el) => {
  const farge = ek.statusFarge();
  el.replaceChildren(...Object.keys(farge).map((s) => { const sp = document.createElement('span'); sp.style.setProperty('--sw', farge[s]); sp.textContent = s; return sp; }));
});

dash.draw('r-matrise', (el) => {
  const r = dash.data('regelverk_matrise');
  el.classList.toggle('dash-skeleton', r.status === 'loading');
  el.replaceChildren();
  if (r.status !== 'ok') return;
  const farge = ek.statusFarge();
  const omr = [...new Set(r.data.map((d) => d.omraade))];
  const valgtO = ek.verdi('.ek-romr'), valgtS = ek.verdi('.ek-rstatus');
  const W = Math.max(280, el.clientWidth);
  const rowH = 34, H = omr.length * rowH;
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('font-family', 'var(--font-anthropic-sans)')
    .attr('role', 'img').attr('aria-label', 'Stablede stolper: antall forskrifter og standarder per område fordelt på status');
  const probe = svg.append('text').attr('font-size', 12);
  let left = 0;
  omr.forEach((o) => { probe.text(o); left = Math.max(left, probe.node().getComputedTextLength()); });
  probe.remove();
  left += 14;
  const sum = (o) => d3.sum(r.data.filter((d) => d.omraade === o), (d) => d.antall);
  const x = d3.scaleLinear([0, d3.max(omr, sum) || 1], [left, W - 30]);
  const y = d3.scaleBand(omr, [0, H]).padding(0.25);
  omr.forEach((o) => {
    svg.append('text').attr('x', left - 12).attr('y', y(o) + y.bandwidth() / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('font-size', 12).attr('fill', 'var(--color-fg)').text(o);
    let acc = 0;
    r.data.filter((d) => d.omraade === o && d.antall > 0).forEach((d) => {
      const aktiv = (!valgtO || valgtO === o) && (!valgtS || valgtS === d.status);
      const x0 = x(acc) + (acc ? 1 : 0), w = Math.max(0, x(acc + d.antall) - x(acc) - (acc ? 1 : 0));
      svg.append('rect').attr('x', x0).attr('y', y(o)).attr('width', w).attr('height', y.bandwidth()).attr('rx', 2).style('fill', farge[d.status]).attr('opacity', aktiv ? 1 : 0.3);
      if (w > 16) svg.append('text').attr('x', x0 + w / 2).attr('y', y(o) + y.bandwidth() / 2).attr('dy', '0.35em').attr('text-anchor', 'middle').attr('font-size', 11)
        .style('fill', 'var(--color-panel)').attr('pointer-events', 'none').text(d.antall);
      const valgt = valgtO === o && valgtS === d.status;
      svg.append('rect').attr('class', 'hit').attr('x', x0).attr('y', y(o)).attr('width', w).attr('height', y.bandwidth()).attr('fill', 'transparent')
        .on('pointermove', (ev) => ek.tip(el, ev, [[o], [d.status + ': ' + ek.fmt(d.antall), farge[d.status]], [valgt ? 'Klikk for å vise alle' : 'Klikk for å filtrere tabellen']]))
        .on('pointerleave', () => ek.skjulTip(el))
        .on('click', () => {
          document.querySelectorAll('.ek-romr').forEach((s) => { s.value = valgt ? '' : o; });
          document.querySelectorAll('.ek-rstatus').forEach((s) => { s.value = valgt ? '' : d.status; });
          dash.draw('r-tabell'); dash.draw('r-antall'); dash.draw('r-matrise');
        });
      acc += d.antall;
    });
    svg.append('text').attr('x', x(acc) + 6).attr('y', y(o) + y.bandwidth() / 2).attr('dy', '0.35em').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text(ek.fmt(acc));
  });
});

dash.draw('r-tidslinje', (el) => {
  const r = dash.data('regelverk');
  el.classList.toggle('dash-skeleton', r.status === 'loading');
  el.replaceChildren();
  if (r.status !== 'ok') return;
  const now = new Date();
  const fra = new Date(now.getTime() - 365 * 864e5);
  const rows = r.data.filter((d) => d.dato && new Date(d.dato) >= fra).sort((a, b) => a.dato.localeCompare(b.dato));
  const nextIdx = rows.findIndex((d) => new Date(d.dato) > now);
  rows.forEach((d, i) => {
    if (i === nextIdx) el.append(ek.naaRad(now));
    const li = document.createElement('li');
    if (new Date(d.dato) > now) li.classList.add('future');
    if (i === nextIdx) li.classList.add('today');
    li.style.setProperty('--dot', ek.omrFarge(d.omraade));
    const dd = document.createElement('div'); dd.className = 'd'; dd.textContent = (d.presisjon === 'Omtrentlig' ? 'ca. ' : '') + ek.dato(d.dato);
    const t = document.createElement('div');
    const h = document.createElement('div'); h.textContent = d.dokument + ' – ' + d.tittel;
    const a = document.createElement('div'); a.className = 'a'; a.textContent = d.status + ' · ' + d.omraade + (i === nextIdx ? ' · neste frist' : '');
    t.append(h, a); li.append(dd, t); el.append(li);
  });
  if (nextIdx === -1) el.append(ek.naaRad(now));
});

const ekRegelverk = () => {
  const r = dash.data('regelverk');
  if (r.status !== 'ok') return null;
  const omr = ek.verdi('.ek-romr'), st = ek.verdi('.ek-rstatus'), q = ek.verdi('.ek-rsok').trim().toLowerCase();
  return r.data.filter((d) => (!omr || d.omraade === omr) && (!st || d.status === st) && (!q || (d.dokument + ' ' + d.tittel + ' ' + d.neste).toLowerCase().includes(q)));
};
dash.draw('r-antall', (el) => {
  const rows = ekRegelverk();
  el.textContent = rows ? 'Viser ' + ek.fmt(rows.length) + ' av ' + ek.fmt(dash.data('regelverk').data.length) + ' forskrifter og standarder.' : '';
});
dash.draw('r-tabell', (el) => {
  const rows = ekRegelverk();
  el.replaceChildren();
  if (!rows) return;
  const farge = ek.statusFarge();
  rows.forEach((d) => {
    const tr = document.createElement('tr');
    tr.dataset.key = d.id;
    ek.rad(tr, d.dokument); ek.rad(tr, d.tittel);
    ek.pill(ek.rad(tr, ''), d.status, farge[d.status]);
    ek.rad(tr, d.neste);
    ek.rad(tr, d.gjeldende, 'ek-hide');
    ek.rad(tr, (d.presisjon === 'Omtrentlig' && d.dato ? 'ca. ' : '') + ek.dato(d.dato), 'ek-hide');
    ek.rad(tr, d.grunnlag, d.grunnlag === 'Bekreftet i kilde' ? 'ek-hide' : 'ek-hide ek-warn');
    ek.rad(tr, d.kilde, 'ek-hide');
    el.append(tr);
  });
});
}

/* ---------- Alle deler ---------- */
{
document.querySelectorAll('.ek-filter').forEach((s) => s.addEventListener('change', () => dash.draw('tabell')));
document.querySelectorAll('.ek-search').forEach((s) => s.addEventListener('input', () => dash.draw('tabell')));

dash.draw('tabell', (el) => {
  const r = dash.data('deler');
  el.replaceChildren();
  if (r.status !== 'ok') return;
  const kode = ek.verdi('.ek-filter'), q = ek.verdi('.ek-search').trim().toLowerCase();
  const farge = {'SN-EN førstandard': dash.colors[0], 'Publisert av CEN': dash.colors[1], 'Vedtatt i CEN': 'var(--cds-chart-muted)'};
  r.data
    .filter((d) => (!kode || d.eurokode === kode) && (!q || (d.del + ' ' + d.tittel).toLowerCase().includes(q)))
    .forEach((d) => {
      const tr = document.createElement('tr');
      ek.rad(tr, d.del); ek.rad(tr, d.tittel);
      ek.pill(ek.rad(tr, ''), d.status, farge[d.status]);
      ek.rad(tr, d.cen_aar == null ? '–' : String(d.cen_aar), 'ek-hide');
      ek.rad(tr, d.sn_aar == null ? '–' : String(d.sn_aar), 'ek-hide');
      ek.rad(tr, d.nasjonalt_tillegg, 'ek-hide');
      ek.rad(tr, d.kilde, d.kilde === 'Standard Norge' ? 'ek-hide' : 'ek-hide ek-warn');
      el.append(tr);
    });
});
}

/* ---------- «Sist kontrollert» og kildelisten ----------
 * Linjen under ingressen og listen nederst. Begge leser data/meta.json. */
{
const fmtDato = (s) => s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4);

dash.draw('sist-kontrollert', (el) => {
  const r = dash.data('meta');
  el.classList.toggle('dash-skeleton', r.status === 'loading');
  el.classList.remove('ek-stale');
  if (r.status !== 'ok' || !r.data.sist_kontrollert) { el.textContent = r.status === 'loading' ? '' : 'Kontrolldato mangler.'; return; }
  const dato = r.data.sist_kontrollert;
  const dager = Math.floor((new Date() - new Date(dato + 'T00:00:00')) / 864e5);
  const grense = r.data.foreldet_etter_dager || 90;
  const siden = dager <= 0 ? 'i dag' : dager === 1 ? 'for 1 dag siden' : 'for ' + ek.fmt(dager) + ' dager siden';
  el.textContent = 'Sist kontrollert mot kildene ' + fmtDato(dato) + ' (' + siden + ').';
  if (dager > grense) {
    el.classList.add('ek-stale');
    el.append(' Dataene er eldre enn ' + ek.fmt(grense) + ' dager, så statusene kan ha endret seg. Sjekk gjeldende utgave hos Standard Norge, DiBK og Geonorge.');
  }
});

dash.draw('kilder', (el) => {
  el.replaceChildren();
  const m = dash.data('meta');
  const meta = m.status === 'ok' ? (m.data.kilder || {}) : {};
  Object.keys(dash.datasets).forEach((id) => {
    const ds = dash.datasets[id];
    const k = meta[id] || {};
    const r = dash.data(id);
    const li = document.createElement('li');
    const b = document.createElement('b'); b.textContent = k.tittel || id;
    const a = document.createElement('a'); a.href = ds.file; a.textContent = ds.file.split('/').pop();
    const n = r.status === 'ok' ? ', ' + ek.fmt(r.data.length) + ' rader' : '';
    const opp = k.oppdatert ? ', oppdatert ' + fmtDato(k.oppdatert) + (k.av ? ' av ' + k.av : '') : '';
    const metaEl = document.createElement('span'); metaEl.className = 'ek-kmeta';
    metaEl.append(' (', a, n + opp + ')');
    const p = document.createElement('div'); p.className = 'ek-kdesc'; p.textContent = k.beskrivelse || '';
    li.append(b, metaEl, p);
    el.append(li);
  });
});
}
