/*
 * fag.js – fagområdene.
 *
 * Siden deles i hovedområder med underområder (OMRAADER under). Fanene øverst i
 * menyen velger ett fagområde, og siden viser da bare kortene som hører til det.
 * «Oversikt» (ingen valgt) viser fagområdekortene og alle forskrifter og standarder.
 *
 * Kortene: data-vis="…" på et kort (eller en gruppeoverskrift) sier hvor det vises:
 *   - et fagområde («konstruksjon», «bygfys/brann») vises når det fagområdet,
 *     hovedområdet eller et av underområdene er valgt
 *   - «fag» vises i alle fagområdene, «oversikt» vises på oversikten
 *   - kort uten data-vis vises alltid
 * data-vis-data="regelverk" skjuler i tillegg kortet når datasettet ikke har
 * rader for fagområdet.
 *
 * Radene: hvilke fagområder en rad hører til (se fagFor):
 *   - eurokode «EN 1992» gir konstruksjon/betong, «Alle» gir alle underområdene i konstruksjon
 *   - del som «EN 1993-1-2» (brannteknisk del) gir i tillegg bygfys/brann
 *   - feltet fag i datafilen (liste) legger til fagområder, f.eks. ["bygfys/energi"]
 * Valgt hovedområde viser radene i alle underområdene. En rad merket bare med
 * hovedområdet («bygfys») vises når hovedområdet er valgt, men ikke under hvert
 * underområde.
 *
 * Valget står i adressen som ?fag=konstruksjon/tre, slik at lenken kan deles,
 * og huskes i nettleseren (localStorage) til neste besøk. En lenke til noe i et
 * kort som ikke vises, bytter til fagområdet kortet hører til.
 *
 * window.ekFag: valgt(), sett(v), treff(rad, v), egen(rad, v), fagFor(rad), navn(v),
 *               ekNavn(kode), OMRAADER, byggVelger(forelder).
 */
(function () {
  'use strict';

  const OMRAADER = [
    {id: 'konstruksjon', navn: 'Konstruksjonsteknikk', kort: 'Konstruksjon',
      ingress: '2. generasjon eurokoder, formelendringer og standarder for prosjektering av bærende konstruksjoner.',
      under: [
        {id: 'grunnlag', navn: 'Grunnlag og laster', koder: ['EN 1990', 'EN 1991']},
        {id: 'betong', navn: 'Betong', koder: ['EN 1992']},
        {id: 'stal', navn: 'Stål, samvirke og aluminium', kort: 'Stål og aluminium', koder: ['EN 1993', 'EN 1994', 'EN 1999']},
        {id: 'tre', navn: 'Tre', koder: ['EN 1995']},
        {id: 'mur', navn: 'Mur', koder: ['EN 1996']},
        {id: 'geoteknikk', navn: 'Geoteknikk', koder: ['EN 1997']},
        {id: 'jordskjelv', navn: 'Jordskjelv', koder: ['EN 1998']}
      ]},
    {id: 'bygfys', navn: 'Bygningsfysikk',
      ingress: 'Energi, fukt, lyd og brann: krav i TEK17 og standarder som er under endring.',
      under: [
        {id: 'energi', navn: 'Energi'},
        {id: 'fukt', navn: 'Fukt'},
        {id: 'lyd', navn: 'Lyd'},
        {id: 'brann', navn: 'Brann'}
      ]},
    {id: 'samfunn', navn: 'Teknisk samfunnsplanlegging', kort: 'Samfunnsplanlegging',
      ingress: 'Planlegging, vegbygging og vann og avløp: forskrifter og standarder som er under endring.',
      under: [
        {id: 'plan', navn: 'Planlegging'},
        {id: 'veg', navn: 'Vegbygging'},
        {id: 'va', navn: 'Vann og avløp'}
      ]},
    {id: 'digital', navn: 'Digitalisering',
      ingress: 'BIM, KI og geomatikk. Foreløpig Kartverkets standarder for geografisk informasjon.',
      under: [
        {id: 'bim', navn: 'BIM'},
        {id: 'ki', navn: 'KI'},
        {id: 'geomatikk', navn: 'Geomatikk'}
      ]},
    {id: 'prosjekt', navn: 'Prosjektgjennomføring',
      ingress: 'Kontraktsstandarder og beskrivelsessystemer som brukes på tvers av fagene.',
      under: [
        {id: 'kontrakter', navn: 'Kontrakter'},
        {id: 'beskrivelse', navn: 'Beskrivelse'}
      ]}
  ];
  const OVERSIKT_INGRESS = 'Status for eurokoder, forskrifter og standarder for bygg og anlegg. Velg et fagområde for å se det som gjelder der.';

  // Eurokodenes korte navn, brukt i overskrifter og diagrammer.
  const EK_NAVN = {
    'EN 1990': 'Grunnlag', 'EN 1991': 'Laster', 'EN 1992': 'Betong', 'EN 1993': 'Stål', 'EN 1994': 'Samvirke',
    'EN 1995': 'Tre', 'EN 1996': 'Mur', 'EN 1997': 'Geoteknikk', 'EN 1998': 'Jordskjelv', 'EN 1999': 'Aluminium'
  };

  const KODE_TIL_FAG = {};
  const NAVN = {'': 'Oversikt'};
  OMRAADER.forEach((o) => {
    NAVN[o.id] = o.navn;
    o.under.forEach((u) => {
      NAVN[o.id + '/' + u.id] = u.navn;
      (u.koder || []).forEach((k) => { KODE_TIL_FAG[k] = o.id + '/' + u.id; });
    });
  });
  const gyldig = (v) => typeof v === 'string' && Object.prototype.hasOwnProperty.call(NAVN, v);

  /* ---------- Fagområdene til en rad ---------- */
  const fagFor = (rad) => {
    const ut = new Set();
    let kode = rad.eurokode;
    const del = rad.del || '';
    if (!kode) { const m = /^EN \d{4}/.exec(del); if (m) kode = m[0]; }
    if (kode === 'Alle') OMRAADER[0].under.forEach((u) => ut.add('konstruksjon/' + u.id));
    else if (KODE_TIL_FAG[kode]) ut.add(KODE_TIL_FAG[kode]);
    if (/^EN 199\d-1-2(?!\d)/.test(del)) ut.add('bygfys/brann');   // branntekniske deler
    if (Array.isArray(rad.fag)) rad.fag.forEach((f) => ut.add(f));
    return [...ut];
  };
  // Hører raden til fagområdet v (v selv eller et underområde av v)?
  const egen = (rad, v) => fagFor(rad).some((f) => f === v || f.startsWith(v + '/'));
  // Skal raden vises når v (eller det valgte) er valgt? På oversikten vises alt.
  // En rad uten fagområde (fag: []) vises overalt.
  const treff = (rad, v) => {
    if (v === undefined) v = valgt;
    if (!v) return true;
    const fag = fagFor(rad);
    return fag.length === 0 || fag.some((f) => f === v || f.startsWith(v + '/'));
  };

  /* ---------- Valget: adresse, så lagret valg ---------- */
  const LAGER = 'ek-fag-v1';
  let valgt = '';
  const fraAdresse = new URLSearchParams(location.search).get('fag');
  if (fraAdresse !== null && gyldig(fraAdresse)) valgt = fraAdresse;
  else { try { const l = localStorage.getItem(LAGER); if (gyldig(l)) valgt = l; } catch (e) { /* ingen lagring */ } }

  const oppdaterAdresse = () => {
    const p = new URLSearchParams(location.search);
    p.delete('fag');
    let q = p.toString();
    if (valgt) q = (q ? q + '&' : '') + 'fag=' + valgt;   // skråstreken skrives som den er
    const url = location.pathname + (q ? '?' + q : '') + location.hash;
    try { history.replaceState(history.state, '', url); } catch (e) { /* file:// i enkelte nettlesere */ }
  };

  /* ---------- Kortene som vises ---------- */
  const merker = (el) => (el.dataset.vis || '').split(/\s+/).filter(Boolean);
  const merkeTreff = (t, v) => {
    if (t === 'oversikt') return !v;
    if (t === 'fag') return !!v;
    return !!v && (t === v || t.startsWith(v + '/') || v.startsWith(t + '/'));
  };
  // Har datasettet rader for fagområdet? null mens det lastes.
  const harData = (id, v) => {
    if (!window.dash) return null;
    const r = dash.data(id);
    if (r.status !== 'ok') return r.status === 'loading' ? null : false;
    return r.data.some((d) => treff(d, v));
  };
  const vises = (el, v) => {
    const m = merker(el);
    if (m.length && !m.some((t) => merkeTreff(t, v))) return false;
    const ds = el.dataset.visData;
    return !ds || harData(ds, v) !== false;
  };
  const oppdaterKort = () => {
    document.querySelectorAll('[data-vis]').forEach((el) => el.classList.toggle('ek-av', !vises(el, valgt)));
    const root = document.querySelector('.ek');
    if (root) { if (valgt) root.dataset.fag = valgt; else delete root.dataset.fag; }
    const hoved = OMRAADER.find((o) => o.id === valgt.split('/')[0]);
    document.querySelectorAll('.ek-ingress').forEach((p) => {
      p.textContent = hoved ? (valgt.includes('/') ? hoved.navn + ' · ' + NAVN[valgt] + '. ' : '') + hoved.ingress : OVERSIKT_INGRESS;
    });
    if (window.ekNavOppdater) ekNavOppdater();
  };
  // Fagområdet som viser et element: det valgte hvis mulig, ellers kortets eget.
  const fagSomViser = (el) => {
    const kort = [];
    for (let k = el.closest('[data-vis]'); k; k = k.parentElement && k.parentElement.closest('[data-vis]')) kort.push(k);
    if (kort.every((k) => vises(k, valgt))) return valgt;
    const kandidater = [valgt.split('/')[0], ...kort.flatMap(merker).filter((t) => t !== 'fag' && t !== 'oversikt'), ''];
    return kandidater.find((v) => gyldig(v) && kort.every((k) => vises(k, v))) ?? valgt;
  };

  const tegnAlt = () => {
    if (!window.dash) return;
    new Set([...document.querySelectorAll('[data-draw]')].map((e) => e.dataset.draw)).forEach((n) => dash.draw(n));
  };
  const sett = (v) => {
    if (!gyldig(v)) v = '';
    if (v === valgt) return;
    valgt = v;
    try { if (v) localStorage.setItem(LAGER, v); else localStorage.removeItem(LAGER); } catch (e) { /* ignorer */ }
    oppdaterAdresse(); oppdaterVelger(); tegnAlt(); oppdaterKort();
  };

  // Lenker på siden: bytt fagområde før menyen (nav.js) åpner og blar til målet.
  const visMaal = (id) => {
    const el = id && document.getElementById(id);
    if (el) sett(fagSomViser(el));
  };
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a) return;
    try { visMaal(decodeURIComponent(a.getAttribute('href').slice(1))); } catch (e) { /* ugyldig anker */ }
  }, true);
  try { visMaal(decodeURIComponent(location.hash.slice(1))); } catch (e) { /* ugyldig anker */ }

  /* ---------- Fanene i menyen ---------- */
  // Datasettene som teller med når vi avgjør om et underområde har innhold.
  const TELLES = ['endringer', 'formler', 'deler', 'endringsblad', 'nye_eurokoder', 'regelverk'];
  const antallFor = (v) => {
    if (!window.dash) return null;
    let n = 0, lastet = true;
    TELLES.forEach((id) => {
      const r = dash.data(id);
      if (r.status === 'ok') n += r.data.filter((x) => egen(x, v)).length;
      else if (r.status === 'loading') lastet = false;
    });
    return lastet ? n : null;
  };

  let velger = null;
  const knapp = (v, tekst, cls) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.dataset.fag = v;
    b.textContent = tekst;
    if (NAVN[v] !== tekst) b.title = NAVN[v];
    b.addEventListener('click', () => {
      const bytte = v.split('/')[0] !== valgt.split('/')[0];
      sett(v);
      // Nytt hovedområde er som en ny side: begynn øverst, der ingressen står.
      if (bytte && cls === 'ek-fag-knapp') window.scrollTo(0, 0);
    });
    return b;
  };
  const byggVelger = (forelder) => {
    velger = document.createElement('div');
    velger.className = 'ek-fag';
    velger.setAttribute('role', 'group');
    velger.setAttribute('aria-label', 'Fagområde');
    velger.dataset.draw = 'fagvelger';
    const hoved = document.createElement('div');
    hoved.className = 'ek-fag-hoved';
    hoved.append(knapp('', 'Oversikt', 'ek-fag-knapp'), ...OMRAADER.map((o) => knapp(o.id, o.kort || o.navn, 'ek-fag-knapp')));
    const under = document.createElement('div');
    under.className = 'ek-fag-under';
    velger.append(hoved, under);
    // Rullehjulet ruller radene sidelengs når de ikke får plass (som menyen i nav.js).
    [hoved, under].forEach((rad) => rad.addEventListener('wheel', (ev) => {
      if (rad.scrollWidth <= rad.clientWidth || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      rad.scrollLeft += ev.deltaY;
      ev.preventDefault();
    }, {passive: false}));
    forelder.prepend(velger);
    oppdaterVelger();
    oppdaterKort();
    // Tegnes på nytt hver gang et datasett er lastet (antall og tomme kort).
    if (window.dash) dash.draw('fagvelger', () => { oppdaterVelger(); oppdaterKort(); });
  };
  function oppdaterVelger() {
    if (!velger) return;
    const hovedId = valgt.split('/')[0];
    velger.querySelectorAll('.ek-fag-hoved .ek-fag-knapp').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fag === hovedId)));
    const under = velger.querySelector('.ek-fag-under');
    const o = OMRAADER.find((x) => x.id === hovedId);
    under.hidden = !o;
    if (!o) { under.replaceChildren(); return; }
    const knapper = [knapp(o.id, 'Alt i ' + (o.kort || o.navn).toLowerCase(), 'ek-fag-uknapp')];
    o.under.forEach((u) => {
      const v = o.id + '/' + u.id;
      const b = knapp(v, u.kort || u.navn, 'ek-fag-uknapp');
      if (u.kort) b.title = u.navn;
      const n = antallFor(v);
      if (n === 0) {
        b.classList.add('ek-fag-kommer');
        b.title = u.navn + ': innhold kommer';
        const k = document.createElement('span'); k.className = 'ek-fag-merke'; k.textContent = 'kommer';
        b.append(k);
        if (valgt !== v) b.disabled = true;
      } else if (n != null) {
        const s = document.createElement('span'); s.className = 'ek-fag-ant'; s.textContent = String(n);
        b.append(s);
      }
      knapper.push(b);
    });
    under.replaceChildren(...knapper);
    under.querySelectorAll('.ek-fag-uknapp').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fag === valgt)));
  }

  oppdaterAdresse();
  oppdaterKort();

  window.ekFag = {
    OMRAADER,
    valgt: () => valgt,
    sett,
    treff,
    egen,
    fagFor,
    navn: (v) => NAVN[v === undefined ? valgt : v] || '',
    ekNavn: (k) => (EK_NAVN[k] ? k + ' ' + EK_NAVN[k] : k),
    antall: antallFor,
    byggVelger
  };
})();
