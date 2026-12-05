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

window.ek = {
  fmt: d3.format(','),
  dato: (s) => s ? s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4) : '–',
  statusFarge: () => ({'Ny utgave': dash.colors[0], 'Høring avsluttet': dash.colors[1], 'Varslet høring': dash.colors[2], 'Under revisjon': dash.colors[3], 'Gjeldende': 'var(--cds-chart-muted)', 'Tilbaketrukket': 'var(--color-bad)'}),
  typeFarge: () => ({'Ny del': dash.colors[0], 'Ny metode': dash.colors[1], 'Nytt innhold': dash.colors[2], 'Omstrukturering': dash.colors[3], 'Revisjon': dash.colors[4], 'Forenkling': dash.colors[5]}),
  naFarge: () => ({'Under utarbeiding': dash.colors[0], 'Publisert': dash.colors[2]}),
  naNavn: {'Under utarbeiding': 'SN-EN, nasjonalt tillegg under utarbeiding', 'Publisert': 'Nasjonalt tillegg publisert'},
  omrFarge: (o) => ({'TEK17 og forskrifter': dash.colors[0], 'NS-standarder': dash.colors[1], 'Kartverket / SOSI': dash.colors[2]})[o] || 'var(--cds-chart-muted)',
  verdi: (sel) => { const el = document.querySelector(sel); return el ? el.value : ''; },
  // Radene som hører til valgt fagområde (fag.js). Felles rader er alltid med.
  fag: (rows) => (window.ekFag ? rows.filter((d) => ekFag.treff(d)) : rows),
  tomTekst: (hva) => 'Ingen ' + hva + ' for ' + (window.ekFag ? ekFag.navn() : '') + ' ennå.',
  tomRad: (tbody, hva) => {
    const tr = document.createElement('tr'); tr.className = 'ek-tom';
    const td = document.createElement('td'); td.colSpan = tbody.closest('table').querySelectorAll('thead th').length;
    td.textContent = ek.tomTekst(hva); tr.append(td); tbody.append(tr);
  },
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
// Regelverkstallene følger fagområdet, så de regnes her og ikke i regelverk_tall.
const rKpi = (test) => (el) => {
  const r = dash.data('regelverk');
  el.classList.toggle('dash-skeleton', r.status === 'loading');
  el.textContent = r.status === 'ok' ? ek.fmt(ek.fag(r.data).filter(test).length) : '—';
};
dash.draw('r-tot', rKpi(() => true));
dash.draw('r-ny', rKpi((d) => d.status === 'Ny utgave'));
dash.draw('r-endring', rKpi((d) => ['Høring avsluttet', 'Varslet høring', 'Under revisjon'].includes(d.status)));
dash.draw('r-tilbake', rKpi((d) => d.status === 'Tilbaketrukket'));
}

/* ---------- Eurokodene: prikkdiagram og milepæler ---------- */
{
dash.draw('na-legend', (el) => {
  const farge = ek.naFarge();
  el.replaceChildren(...Object.keys(farge).map((k) => { const sp = document.createElement('span'); sp.style.setProperty('--sw', farge[k]); sp.textContent = ek.naNavn[k]; return sp; }));
});

dash.draw('utrulling', (el) => {
  const r = dash.data('deler');
  el.classList.toggle('dash-skeleton', r.status === 'loading');
  el.replaceChildren();
  if (r.status !== 'ok') return;
  const alleRader = r.data.filter((d) => d.sn_aar != null);
  const deler = ek.fag(r.data);
  if (!deler.length) { const p = document.createElement('p'); p.className = 'ek-count'; p.textContent = ek.tomTekst('eurokodedeler'); el.append(p); return; }
  const rader = deler.filter((d) => d.sn_aar != null);
  const koder = [...new Set(deler.map((d) => d.eurokode))];
  const perKode = koder.map((k) => ({eurokode: k, n: deler.filter((d) => d.eurokode === k).length}));
  // Samme årsakse uansett fagområde, så diagrammene kan sammenlignes.
  const aar = d3.range(d3.min(alleRader, (d) => d.sn_aar), d3.max(alleRader, (d) => d.sn_aar) + 1);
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
  svg.append('g').selectAll('text').data(perKode).join('text')
    .attr('x', W - right + 10).attr('y', (d) => y(d.eurokode) + y.bandwidth() / 2).attr('dy', '0.35em').attr('font-size', 11).attr('fill', 'var(--color-fg-muted)').text((d) => ek.fmt(d.n));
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
document.querySelectorAll('.ek-etype').forEach((s) => s.addEventListener('change', () => { dash.draw('endringstabell'); dash.draw('e-antall'); }));

const ekEndringer = () => {
  const r = dash.data('endringer');
  if (r.status !== 'ok') return null;
  const type = ek.verdi('.ek-etype');
  return ek.fag(r.data).filter((e) => !type || e.type === type);
};
dash.draw('e-antall', (el) => {
  const rows = ekEndringer();
  el.textContent = rows ? 'Viser ' + ek.fmt(rows.length) + ' av ' + ek.fmt(dash.data('endringer').data.length) + ' endringspunkter.' : '';
});
dash.draw('endringstabell', (el) => {
  const rows = ekEndringer();
  el.replaceChildren();
  if (!rows) return;
  if (!rows.length) { ek.tomRad(el, 'endringspunkter'); return; }
  const farge = ek.typeFarge();
  const fr = dash.data('formler');
  const formler = fr.status === 'ok' ? fr.data : [];
  rows.forEach((e) => {
    const tr = document.createElement('tr');
    tr.dataset.key = e.id;
    tr.id = 'endring-' + e.id;
    ek.rad(tr, e.del); ek.rad(tr, e.tema);
    const td = ek.rad(tr, e.endring);
    formler.filter((f) => f.endring_id === e.id).forEach((f) => {
      const a = document.createElement('a'); a.className = 'ek-flenke'; a.href = '#' + f.id;
      a.textContent = 'Se formel: ' + f.tema; td.append(' ', a);
    });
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
  const rows = ek.fag(r.data);
  if (!rows.length) ek.tomRad(el, 'endringsblad');
  rows.forEach((d) => {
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
  const rows = ek.fag(r.data);
  if (!rows.length) ek.tomRad(el, 'nye eurokoder');
  rows.forEach((d) => {
    const tr = document.createElement('tr');
    ek.rad(tr, d.dokument); ek.rad(tr, d.tittel); ek.rad(tr, d.status);
    ek.rad(tr, d.grunnlag, d.grunnlag === 'Bekreftet i kilde' ? 'ek-hide' : 'ek-hide ek-warn');
    el.append(tr);
  });
});
}

/* ---------- Forskrifter og standarder ---------- */
{
document.querySelectorAll('.ek-romr, .ek-rstatus').forEach((s) => s.addEventListener('change', () => { dash.draw('r-tabell'); dash.draw('r-antall'); dash.draw('r-matrise'); }));
document.querySelectorAll('.ek-rsok').forEach((s) => s.addEventListener('input', () => { dash.draw('r-tabell'); dash.draw('r-antall'); }));

dash.draw('r-legend', (el) => {
  const farge = ek.statusFarge();
  el.replaceChildren(...Object.keys(farge).map((s) => { const sp = document.createElement('span'); sp.style.setProperty('--sw', farge[s]); sp.textContent = s; return sp; }));
});

dash.draw('r-matrise', (el) => {
  const kilde = dash.data('regelverk');
  el.classList.toggle('dash-skeleton', kilde.status === 'loading');
  el.replaceChildren();
  if (kilde.status !== 'ok') return;
  const farge = ek.statusFarge();
  // Telles her og ikke i regelverk_matrise, fordi tallene følger fagområdet.
  const regel = ek.fag(kilde.data);
  if (!regel.length) { const p = document.createElement('p'); p.className = 'ek-count'; p.textContent = ek.tomTekst('forskrifter eller standarder'); el.append(p); return; }
  const omr = ['TEK17 og forskrifter', 'NS-standarder', 'Kartverket / SOSI'].filter((o) => regel.some((d) => d.omraade === o));
  const r = {data: omr.flatMap((o) => Object.keys(farge).map((s) => ({omraade: o, status: s, antall: regel.filter((d) => d.omraade === o && d.status === s).length})))};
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
          if (!valgt && window.ekApne) ekApne('regelverk-oversikt');   // tabellen kan være sammenfoldet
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
  const rows = ek.fag(r.data).filter((d) => d.dato && new Date(d.dato) >= fra).sort((a, b) => a.dato.localeCompare(b.dato));
  if (!rows.length) { const li = document.createElement('li'); li.className = 'ek-tom'; li.textContent = 'Ingen endringer det siste året og ingen varslede frister for ' + (window.ekFag ? ekFag.navn() : '') + '.'; el.append(li); return; }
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
    // På oversikten står fagområdet med, siden alle fagområdene vises samlet.
    const fag = window.ekFag && !ekFag.valgt() ? [...new Set(ekFag.fagFor(d).map((f) => ekFag.navn(f.split('/')[0])))].join(', ') : '';
    const a = document.createElement('div'); a.className = 'a'; a.textContent = d.status + ' · ' + d.omraade + (fag ? ' · ' + fag : '') + (i === nextIdx ? ' · neste frist' : '');
    t.append(h, a); li.append(dd, t); el.append(li);
  });
  if (nextIdx === -1) el.append(ek.naaRad(now));
});

const ekRegelverk = () => {
  const r = dash.data('regelverk');
  if (r.status !== 'ok') return null;
  const omr = ek.verdi('.ek-romr'), st = ek.verdi('.ek-rstatus'), q = ek.verdi('.ek-rsok').trim().toLowerCase();
  return ek.fag(r.data).filter((d) => (!omr || d.omraade === omr) && (!st || d.status === st) && (!q || (d.dokument + ' ' + d.tittel + ' ' + d.neste).toLowerCase().includes(q)));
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
document.querySelectorAll('.ek-search').forEach((s) => s.addEventListener('input', () => dash.draw('tabell')));

dash.draw('tabell', (el) => {
  const r = dash.data('deler');
  el.replaceChildren();
  if (r.status !== 'ok') return;
  const q = ek.verdi('.ek-search').trim().toLowerCase();
  const farge = {'SN-EN førstandard': dash.colors[0], 'Publisert av CEN': dash.colors[1], 'Vedtatt i CEN': 'var(--cds-chart-muted)'};
  const rows = ek.fag(r.data).filter((d) => !q || (d.del + ' ' + d.tittel).toLowerCase().includes(q));
  if (!rows.length && !q) ek.tomRad(el, 'eurokodedeler');
  rows.forEach((d) => {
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

/* ---------- Formelendringer ----------
 * Formlene ligger i data/formler.json (MathML), sammenligningene i
 * assets/js/formler-beregning.js (window.ekFormelBeregning). Hver formel er et
 * sammenfoldbart kort (<details>). Kortene bygges én gang når dataene er lastet;
 * senere tegning filtrerer og tegner diagrammene i åpne kort på nytt, slik at
 * åpne kort og valg i nedtrekkslistene beholdes. */
{
const nyttElement = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const mathFra = (str) => {
  // Formlene er egne, statiske data; MathML tolkes og bare <math>-elementer tas med.
  const doc = new DOMParser().parseFromString('<div xmlns="http://www.w3.org/1999/xhtml">' + str + '</div>', 'text/html');
  return [...doc.body.querySelectorAll('math')].map((m) => document.importNode(m, true));
};
// «C_Rd,c» og «d_dg» skal ha senket skrift. Tolker ikke HTML.
// Indeksen kan være én gresk bokstav (S_α,RP), men ikke slutte med en (α_2α_3 skal gi to indekser).
const SUB = /([A-Za-zαβγδεζηθλμνξρστφχψ])_((?:[A-Za-z0-9σ]+|[αβ])(?:,[A-Za-z0-9]+)?)/g;
const medSub = (tekst) => {
  const ut = []; let i = 0, m;
  SUB.lastIndex = 0;
  while ((m = SUB.exec(tekst))) {
    ut.push(tekst.slice(i, m.index) + m[1]);
    const sub = document.createElement('sub'); sub.textContent = m[2]; ut.push(sub);
    i = m.index + m[0].length;
  }
  ut.push(tekst.slice(i));
  return ut;
};
window.ekMedSub = medSub;
// Samme for tekst i SVG (aksetitler).
const svgSub = (t, tekst) => {
  let i = 0, m, senket = false;
  SUB.lastIndex = 0;
  while ((m = SUB.exec(tekst))) {
    t.append('tspan').attr('dy', senket ? -3 : null).text(tekst.slice(i, m.index) + m[1]);
    t.append('tspan').attr('font-size', 8).attr('dy', 3).text(m[2]);
    senket = true; i = m.index + m[0].length;
  }
  t.append('tspan').attr('dy', senket ? -3 : null).text(tekst.slice(i));
};
const nb = d3.formatLocale({decimal: ',', thousands: ' ', grouping: [3], currency: ['', ' kr']});
const fmt = nb.format(',');
const datoTekst = (s) => s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4);
const prosent = (x) => nb.format('+.0%')(x).replace('-', '−').replace('%', ' %');
const forsteSetning = (s) => { const m = /^.*?[.!?](?=\s|$)/.exec(s || ''); return m ? m[0] : (s || ''); };
const farger = () => ({gammel: 'var(--cds-chart-muted)', ny: dash.colors[0]});
const beregning = (f) => (f.sammenligning && window.ekFormelBeregning) ? window.ekFormelBeregning[f.sammenligning] : null;
const valg = new Map();   // formel-id -> valgte verdier i sammenligningen

/* Sammenligning: nedtrekkslister, forklaring, diagram og setning under. */
const byggSammenligning = (f, def) => {
  const boks = nyttElement('div', 'ek-fsml');
  boks.append(nyttElement('h4', 'ek-h4', def.tittel));
  if (def.note) { const p = nyttElement('p', 'ek-note'); p.append(...medSub(def.note)); boks.append(p); }
  const inn = Object.fromEntries(def.kontroller.map((k) => [k.navn, k.standard]));
  valg.set(f.id, inn);
  const ctrl = nyttElement('div', 'ek-ctrl ek-fsml-ctrl');
  def.kontroller.forEach((k) => {
    const lab = nyttElement('label');
    const sp = nyttElement('span'); sp.append(...medSub(k.etikett));
    const sel = nyttElement('select', 'dash-select');
    sel.setAttribute('aria-label', k.etikett.replace(/_/g, ''));
    // <option> kan ikke ha senket skrift, så «k_F» vises som «kF».
    k.valg.forEach(([v, t]) => { const o = nyttElement('option', '', t.replace(SUB, '$1$2')); o.value = String(v); o.selected = v === k.standard; sel.append(o); });
    sel.addEventListener('change', () => { inn[k.navn] = Number(sel.value); tegnSammenligning(f); });
    lab.append(sp, sel); ctrl.append(lab);
  });
  const c = farger();
  const leg = nyttElement('div', 'ek-legend');
  leg.append(...['gammel', 'ny'].map((s) => { const sp = nyttElement('span', '', def.serier[s]); sp.style.setProperty('--sw', c[s]); return sp; }));
  const chart = nyttElement('div', 'ek-chart ek-fchart');
  chart.style.minHeight = '0';
  boks.append(ctrl, leg, chart, nyttElement('p', 'ek-count ek-fsml-tekst'));
  return boks;
};

const tegnSammenligning = (f) => {
  const art = document.getElementById(f.id);
  const def = beregning(f);
  if (!art || !art.open || !def) return;
  const el = art.querySelector('.ek-fchart');
  const inn = valg.get(f.id);
  const c = farger();
  el.replaceChildren();
  const X = def.x;
  const rows = d3.range(X.fra, X.til + X.steg / 2, X.steg).map((xv) => {
    const p = {...inn, [X.navn]: xv};
    return {x: xv, gammel: def.gammel(p), ny: def.ny(p)};
  });
  const W = Math.max(280, el.clientWidth), H = 300, m = {t: 10, r: 16, b: 38, l: 52};
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('font-family', 'var(--font-anthropic-sans)')
    .attr('role', 'img').attr('aria-label', 'Linjediagram: ' + def.tittel.replace(/^Sammenligning:\s*/, '') + ', ' + def.serier.gammel + ' og ' + def.serier.ny + ', som funksjon av ' + X.etikett.toLowerCase());
  const x = d3.scaleLinear([X.fra, X.til], [m.l, W - m.r]);
  const y = d3.scaleLinear([def.y.min ?? 0, d3.max(rows, (r) => Math.max(r.gammel, r.ny)) * 1.08], [H - m.b, m.t]).nice();
  const dec = def.y.desimaler ?? 0;
  const yv = (v) => fmt(+v.toFixed(dec));
  svg.append('g').selectAll('line').data(y.ticks(5)).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', (t) => y(t)).attr('y2', (t) => y(t)).attr('stroke', 'var(--cds-chart-grid)');
  const ax = svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(Math.min(7, Math.floor(W / 80))).tickFormat(fmt).tickSizeOuter(0));
  ax.select('.domain').attr('stroke', 'var(--cds-chart-axis)'); ax.selectAll('.tick line').remove();
  ax.selectAll('text').attr('fill', 'var(--cds-text-secondary)').attr('font-size', 11);
  const ay = svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(fmt).tickSize(0));
  ay.select('.domain').remove(); ay.selectAll('text').attr('fill', 'var(--cds-text-secondary)').attr('font-size', 11).attr('dx', -4);
  svg.append('text').attr('x', (m.l + W - m.r) / 2).attr('y', H - 4).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', 'var(--cds-text-secondary)').call((t) => svgSub(t, X.etikett));
  svg.append('text').attr('transform', `translate(12,${(H - m.b + m.t) / 2}) rotate(-90)`).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', 'var(--cds-text-secondary)').call((t) => svgSub(t, def.y.etikett));
  ['gammel', 'ny'].forEach((k) => svg.append('path').datum(rows).attr('fill', 'none').attr('stroke-width', 2.25).style('stroke', c[k])
    .attr('d', d3.line().x((r) => x(r.x)).y((r) => y(r[k]))));
  const enhet = (/\(([^)]+)\)\s*$/.exec(def.y.etikett) || [])[1] || '';
  const xEnhet = (/\(([^)]+)\)\s*$/.exec(X.etikett) || [])[1] || '';
  const fokus = svg.append('g').style('display', 'none');
  fokus.append('line').attr('y1', m.t).attr('y2', H - m.b).attr('stroke', 'var(--cds-chart-reference)');
  const pk = {gammel: fokus.append('circle').attr('r', 4).style('fill', c.gammel), ny: fokus.append('circle').attr('r', 4).style('fill', c.ny)};
  svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).attr('fill', 'transparent')
    .on('pointermove', (ev) => {
      const [mx] = d3.pointer(ev);
      const i = Math.round((Math.min(X.til, Math.max(X.fra, x.invert(mx))) - X.fra) / X.steg);
      const r = rows[Math.min(rows.length - 1, Math.max(0, i))];
      fokus.style('display', null).attr('transform', `translate(${x(r.x)},0)`);
      pk.gammel.attr('cy', y(r.gammel)); pk.ny.attr('cy', y(r.ny));
      ek.tip(el, ev, [[X.navn + ' = ' + fmt(r.x) + (xEnhet ? ' ' + xEnhet : '')],
        [def.serier.gammel + ': ' + yv(r.gammel) + (enhet ? ' ' + enhet : ''), c.gammel],
        [def.serier.ny + ': ' + yv(r.ny) + (enhet ? ' ' + enhet : ''), c.ny],
        ['Endring: ' + prosent(r.ny / r.gammel - 1)]]);
    })
    .on('pointerleave', () => { fokus.style('display', 'none'); ek.skjulTip(el); });
  const tekst = art.querySelector('.ek-fsml-tekst');
  tekst.replaceChildren(...(def.tekst ? medSub(def.tekst(inn, def)) : []));
};

/* Ett kort per formel. */
const byggKort = (f, endringer) => {
  const art = nyttElement('details', 'ek-formel');
  art.id = f.id;
  art.dataset.eurokode = f.eurokode;
  const sum = nyttElement('summary');
  const topp = nyttElement('span', 'ek-fsum');
  topp.append(nyttElement('h4', '', f.eurokode + ': ' + f.tema));
  const merke = nyttElement('span', 'ek-fmerke' + (f.kontrollert_mot_standard ? ' ok' : ''),
    f.kontrollert_mot_standard ? 'Kontrollert ' + datoTekst(f.kontrollert_mot_standard) : 'Ikke kontrollert mot standarden');
  topp.append(merke);
  const kort = nyttElement('span', 'ek-fkort'); kort.append(...medSub(forsteSetning(f.hva_er_nytt)));
  sum.append(topp, kort);
  art.append(sum);

  const par = nyttElement('div', 'ek-fpar');
  [['1. generasjon', f.gammel], ['2. generasjon', f.ny]].forEach(([tittel, x]) => {
    const boks = nyttElement('div', 'ek-fboks');
    const merk = nyttElement('div', 'ek-fmerk'); merk.append(...medSub(x.merknad));
    boks.append(nyttElement('div', 'ek-ftit', tittel), nyttElement('div', 'ek-fref', x.ref),
      ...mathFra(x.mathml).map((mm) => { const w = nyttElement('div', 'ek-mwrap'); w.append(mm); return w; }), merk);
    par.append(boks);
  });
  art.append(par);

  const tekst = nyttElement('div', 'ek-ftekst');
  [['Hva er nytt: ', f.hva_er_nytt], ['Konsekvens: ', f.konsekvens]].forEach(([l, t]) => { const p = nyttElement('p'); p.append(nyttElement('b', '', l), ...medSub(t)); tekst.append(p); });
  const e = f.endring_id && endringer.find((x) => x.id === f.endring_id);
  if (e) {
    const p = nyttElement('p', 'ek-fendring');
    const a = nyttElement('a', '', e.tema + ' (' + e.del + ')');
    a.href = '#endring-' + e.id;
    a.addEventListener('click', () => {
      // Raden kan være skjult av typefilteret i «Hva endres» eller av fagområdet.
      document.querySelectorAll('.ek-etype').forEach((s) => { s.value = ''; });
      visTil(e);
      dash.draw('endringstabell'); dash.draw('e-antall');
    });
    p.append('Hører til hovedendringen ', a, ' under «Hva endres».');
    tekst.append(p);
  }
  const ul = nyttElement('ul', 'ek-fkilder');
  (f.kilder || []).forEach((k) => {
    const li = nyttElement('li');
    if (/^https?:\/\//.test(k.url)) { const a = nyttElement('a'); a.append(...medSub(k.tittel)); a.href = k.url; a.rel = 'noopener'; a.target = '_blank'; li.append('Kilde: ', a); }
    else li.append('Kilde: ' + k.tittel);
    ul.append(li);
  });
  tekst.append(ul);
  const st = nyttElement('p', 'ek-fstatus');
  if (f.kontrollert_mot_standard) { st.classList.add('ok'); st.textContent = 'Kontrollert mot standarden ' + datoTekst(f.kontrollert_mot_standard) + '. Kontroller likevel mot gjeldende utgave før bruk.'; }
  else st.textContent = 'Ikke kontrollert mot standarden. Bare hentet fra åpne kilder.';
  tekst.append(st);
  art.append(tekst);

  const def = beregning(f);
  if (def) art.append(byggSammenligning(f, def));
  art.addEventListener('toggle', () => { if (art.open) tegnSammenligning(f); });
  return art;
};

/* Formlene følger fagområdevelgeren (fag.js) og grupperes under en overskrift per eurokode.
 * Kort utenfor fagområdet får hidden="until-found", så søk i nettleseren (Ctrl+F) finner dem likevel. */
const vises = (f) => !window.ekFag || ekFag.treff(f);
// Bytt til fagområdet raden hører til, hvis den er skjult av valget.
const visTil = (rad) => { if (window.ekFag && !ekFag.treff(rad)) ekFag.sett(ekFag.fagFor(rad)[0] || ''); };
const visKort = () => {
  const el = document.querySelector('[data-draw="formler"]');
  const r = dash.data('formler');
  if (!el || r.status !== 'ok') return;
  r.data.forEach((f) => {
    const d = document.getElementById(f.id);
    if (!d) return;
    if (vises(f)) d.removeAttribute('hidden');
    else d.setAttribute('hidden', 'until-found');
  });
  el.querySelectorAll('.ek-fgruppe').forEach((h) => {
    h.hidden = ![...el.querySelectorAll('details.ek-formel')].some((d) => d.dataset.eurokode === h.dataset.eurokode && !d.hidden);
  });
};
// En lenke til et formelkort som er skjult av fagområdet, bytter fagområde først.
// Kjøres før menyen (nav.js) åpner kortet og blar til det.
document.addEventListener('click', (ev) => {
  const a = ev.target.closest && ev.target.closest('a[href^="#"]');
  if (!a) return;
  let id = ''; try { id = decodeURIComponent(a.getAttribute('href').slice(1)); } catch (e) { return; }
  const r = dash.data('formler');
  const f = id && r.status === 'ok' && r.data.find((x) => x.id === id);
  if (f) visTil(f);
}, true);

let bygget = null;   // datasettet kortene sist ble bygget fra
let ankerBehandlet = false;
dash.draw('formler', (el) => {
  const r = dash.data('formler');
  const en = dash.data('endringer');
  el.classList.toggle('dash-skeleton', r.status === 'loading');
  if (r.status !== 'ok') { el.replaceChildren(); bygget = null; return; }
  const nokkel = r.data.length + '|' + (en.status === 'ok' ? en.data.length : 0);
  if (bygget !== r.data || el.dataset.nokkel !== nokkel) {
    const apne = new Set([...el.querySelectorAll('details.ek-formel[open]')].map((d) => d.id));
    const koder = [...new Set(r.data.map((f) => f.eurokode))].sort();
    // Kortene sorteres etter eurokode (stabilt, så rekkefølgen i datafilen gjelder innenfor hver eurokode).
    const barn = [];
    koder.forEach((k) => {
      const h = nyttElement('h3', 'ek-fgruppe', window.ekFag ? ekFag.ekNavn(k) : k);
      h.dataset.eurokode = k;
      barn.push(h, ...r.data.filter((f) => f.eurokode === k).map((f) => {
        const d = byggKort(f, en.status === 'ok' ? en.data : []);
        d.addEventListener('beforematch', () => visTil(f));
        return d;
      }));
    });
    el.replaceChildren(...barn);
    apne.forEach((id) => { const d = document.getElementById(id); if (d) d.open = true; });
    bygget = r.data; el.dataset.nokkel = nokkel;
  }
  // Lenke rett til en formel (#formel-id) da siden ble lastet: kortet fantes ikke da menyen
  // behandlet ankeret. Vent til alle datafilene er lastet, så høyden over kortet ikke endres etterpå.
  if (!ankerBehandlet && Object.keys(dash.datasets).every((id) => dash.data(id).status !== 'loading')) {
    ankerBehandlet = true;
    let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* ugyldig anker */ }
    const f = h && r.data.find((x) => x.id === h);
    const maal = f && document.getElementById(h);
    if (maal) {
      visTil(f);
      visKort();
      if (window.ekApne) ekApne(h); maal.open = true; requestAnimationFrame(() => maal.scrollIntoView());
    }
  }
  visKort();
  r.data.forEach(tegnSammenligning);
});
dash.draw('f-antall', (el) => {
  const r = dash.data('formler');
  if (r.status !== 'ok') { el.textContent = ''; return; }
  const vist = r.data.filter(vises);
  const n = vist.length, ok = vist.filter((f) => f.kontrollert_mot_standard).length;
  if (!n) { el.textContent = ek.tomTekst('formler'); return; }
  el.textContent = (n === r.data.length ? ek.fmt(n) + (n === 1 ? ' formel' : ' formler') : 'Viser ' + ek.fmt(n) + ' av ' + ek.fmt(r.data.length) + ' formler') +
    ', hvorav ' + ek.fmt(ok) + ' kontrollert mot standarden. Klikk på en formel for å åpne den.';
});
}

/* ---------- Oversikten: ett kort per fagområde ----------
 * Antall rader og neste kjente dato for hvert fagområde. Klikk åpner fagområdet. */
{
const TELL = [['deler', 'eurokodedeler', 'eurokodedel'], ['formler', 'formler', 'formel'], ['endringer', 'endringspunkter', 'endringspunkt'], ['regelverk', 'forskrifter og standarder', 'forskrift eller standard']];
const el_ = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

dash.draw('fagkort', (el) => {
  el.replaceChildren();
  if (!window.ekFag) return;
  const lastet = TELL.every(([id]) => dash.data(id).status !== 'loading');
  el.classList.toggle('dash-skeleton', !lastet);
  if (!lastet) return;
  const idag = new Date().toISOString().slice(0, 10);
  const rader = (id) => { const r = dash.data(id); return r.status === 'ok' ? r.data : []; };
  ekFag.OMRAADER.forEach((o) => {
    const a = el_('a', 'ek-fk');
    a.href = '?fag=' + o.id;
    a.addEventListener('click', (ev) => { ev.preventDefault(); ekFag.sett(o.id); window.scrollTo(0, 0); });
    a.append(el_('h3', '', o.navn), el_('p', 'ek-fk-ingress', o.ingress));
    const tall = TELL.map(([id, flertall, entall]) => [rader(id).filter((d) => ekFag.egen(d, o.id)).length, flertall, entall])
      .filter(([n]) => n > 0).map(([n, fl, en]) => ek.fmt(n) + ' ' + (n === 1 ? en : fl));
    a.append(el_('p', 'ek-fk-tall', tall.length ? tall.join(' · ') : 'Innhold kommer'));
    // Neste kjente dato: frister i regelverket, og for konstruksjon også milepæler og høringer på endringsblad.
    const datoer = rader('regelverk').filter((d) => ekFag.egen(d, o.id) && d.dato && d.dato >= idag)
      .map((d) => ({dato: d.dato, ca: d.presisjon === 'Omtrentlig', tekst: d.dokument + ': ' + d.status.toLowerCase()}));
    if (o.id === 'konstruksjon') {
      rader('milepaeler').filter((m) => m.dato >= idag).forEach((m) => datoer.push({dato: m.dato, ca: m.presisjon === 'Omtrentlig', tekst: m.hendelse}));
      rader('endringsblad').filter((b) => b.frist && b.frist >= idag).forEach((b) => datoer.push({dato: b.frist, tekst: 'Høringsfrist ' + b.endringsblad}));
    }
    const neste = datoer.sort((x, y) => x.dato.localeCompare(y.dato))[0];
    if (neste) {
      const p = el_('p', 'ek-fk-neste');
      p.append(el_('b', '', 'Neste: ' + (neste.ca ? 'ca. ' : '') + ek.dato(neste.dato)), ' ' + neste.tekst);
      a.append(p);
    }
    const ul = el_('ul', 'ek-fk-under');
    o.under.forEach((u) => {
      const n = ekFag.antall(o.id + '/' + u.id);
      const li = el_('li', n === 0 ? 'kommer' : '', u.kort || u.navn);
      if (n === 0) li.append(el_('span', '', ' kommer'));
      ul.append(li);
    });
    a.append(ul);
    el.append(a);
  });
});

/* Brann i eurokodene: de branntekniske delene, endringspunktene og endringsbladene, vist under Bygningsfysikk. */
dash.draw('fra-ek', (el) => {
  el.replaceChildren();
  if (!window.ekFag) return;
  const brann = (id) => { const r = dash.data(id); return r.status === 'ok' ? r.data.filter((d) => ekFag.egen(d, 'bygfys/brann')) : null; };
  const deler = brann('deler'), endr = brann('endringer'), blad = brann('endringsblad');
  if (!deler || !endr || !blad) return;
  const liste = (tittel, rader, lag) => {
    if (!rader.length) return;
    el.append(el_('h3', 'ek-h4', tittel));
    const ul = el_('ul', 'ek-list');
    rader.forEach((d) => { const li = el_('li'); lag(li, d); ul.append(li); });
    el.append(ul);
  };
  liste('Deler', deler, (li, d) => {
    li.append(el_('b', '', d.del), ' ' + d.tittel + '. ' + d.status + (d.sn_aar ? ' (' + d.sn_aar + ')' : '') + '.');
  });
  liste('Hva endres', endr, (li, e) => {
    const a = el_('a', '', e.del + ': ' + e.tema); a.href = '#endring-' + e.id;
    li.append(a, '. ' + e.endring);
  });
  liste('Kommende endringsblad', blad, (li, b) => {
    li.append(el_('b', '', b.endringsblad), ' ' + b.status.toLowerCase() + (b.frist ? ', høringsfrist ' + ek.dato(b.frist) : '') + '. ' + b.innhold);
  });
  const knapp = el_('button', 'ek-nav-knapp', 'Se alt i konstruksjonsteknikk');
  knapp.type = 'button';
  knapp.addEventListener('click', () => { ekFag.sett('konstruksjon'); window.scrollTo(0, 0); });
  el.append(knapp);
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
