/*
 * nav.js – innholdsliste og sammenfoldbare kort.
 *
 * Menyen lages ut fra siden selv: gruppeoverskriftene (h2.ek-sec) og kortene
 * med data-nav="Kort navn". Hvert slikt kort med en h2 kan foldes sammen ved
 * å klikke på overskriften. Kort med data-lukket="ja" er lukket første gang
 * siden åpnes; deretter huskes valget i nettleseren (localStorage).
 *
 * Lukket innhold får hidden="until-found", slik at søk i nettleseren (Ctrl+F)
 * finner og åpner det. Diagrammer tegnes på nytt når et kort åpnes, fordi de
 * måles etter bredden og ikke kan måles mens kortet er lukket.
 *
 * window.ekApne(id) åpner kortet som inneholder elementet med id-en.
 * window.ekNavOppdater() skjuler lenkene til kort som ikke vises i valgt
 * fagområde (klassen ek-av, satt av fag.js).
 */
(function () {
  'use strict';
  const root = document.querySelector('.ek');
  if (!root) return;

  /* ---------- Lagring av åpne og lukkede kort ---------- */
  const LAGER = 'ek-lukket-v1';
  let valg = {};
  try { valg = JSON.parse(localStorage.getItem(LAGER)) || {}; } catch (e) { valg = {}; }
  const lagre = () => { try { localStorage.setItem(LAGER, JSON.stringify(valg)); } catch (e) { /* ikke viktig */ } };

  /* ---------- Sammenfoldbare kort ---------- */
  const kort = [...root.querySelectorAll('section.ek-card[data-nav]')].filter((s) => s.querySelector(':scope > h2'));
  const erApen = (sec) => !sec.classList.contains('ek-lukket');

  const tegnPaaNytt = (el) => {
    if (!window.dash) return;
    new Set([...el.querySelectorAll('[data-draw]')].map((e) => e.dataset.draw)).forEach((n) => dash.draw(n));
  };

  const settApen = (sec, apen, huskValg) => {
    const knapp = sec.querySelector(':scope > h2 > .ek-toggle');
    const body = sec.querySelector(':scope > .ek-body');
    if (!knapp || !body) return;
    const varApen = erApen(sec);
    knapp.setAttribute('aria-expanded', String(apen));
    sec.classList.toggle('ek-lukket', !apen);
    if (apen) body.removeAttribute('hidden');
    else body.setAttribute('hidden', 'until-found');
    if (huskValg) { valg[sec.id] = !apen; lagre(); }
    if (apen && !varApen) tegnPaaNytt(body);
    oppdaterAlleKnapp();
  };

  kort.forEach((sec) => {
    const h2 = sec.querySelector(':scope > h2');
    const body = document.createElement('div');
    body.className = 'ek-body';
    body.id = sec.id + '-innhold';
    while (h2.nextSibling) body.append(h2.nextSibling);
    sec.append(body);

    const knapp = document.createElement('button');
    knapp.type = 'button';
    knapp.className = 'ek-toggle';
    knapp.setAttribute('aria-controls', body.id);
    knapp.setAttribute('aria-expanded', 'true');
    knapp.append(...h2.childNodes);
    h2.append(knapp);
    knapp.addEventListener('click', () => settApen(sec, !erApen(sec), true));
    // Søk i nettleseren fant tekst i et lukket kort.
    body.addEventListener('beforematch', () => settApen(sec, true, false));
  });

  /* ---------- Innholdsliste ---------- */
  const nav = document.createElement('nav');
  nav.className = 'ek-nav';
  nav.setAttribute('aria-label', 'Innhold på siden');
  const liste = document.createElement('div');
  liste.className = 'ek-nav-liste';
  const lenker = new Map();   // seksjon -> lenke
  const alleLenker = [];      // [mål, lenke], også gruppeoverskriftene
  root.querySelectorAll('h2.ek-sec[id], section.ek-card[data-nav][id]').forEach((el) => {
    const a = document.createElement('a');
    a.href = '#' + el.id;
    if (el.matches('h2.ek-sec')) { a.className = 'ek-nav-grp'; a.textContent = el.dataset.nav || el.textContent.trim(); }
    else { a.textContent = el.dataset.nav; lenker.set(el, a); }
    alleLenker.push([el, a]);
    liste.append(a);
  });

  const alleKnapp = document.createElement('button');
  alleKnapp.type = 'button';
  alleKnapp.className = 'ek-nav-knapp';
  alleKnapp.addEventListener('click', () => {
    const apne = kort.some((s) => !erApen(s));
    kort.forEach((s) => settApen(s, apne, true));
  });
  function oppdaterAlleKnapp() {
    alleKnapp.textContent = kort.some((s) => !erApen(s)) ? 'Åpne alle' : 'Lukk alle';
  }

  // Rullehjulet ruller menyen sidelengs når den ikke får plass (rullefeltet er skjult).
  liste.addEventListener('wheel', (ev) => {
    if (liste.scrollWidth <= liste.clientWidth || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
    liste.scrollLeft += ev.deltaY;
    ev.preventDefault();
  }, { passive: false });

  nav.append(liste, alleKnapp);
  // Fanene for fagområdene (fag.js) står øverst i menyen.
  if (window.ekFag) ekFag.byggVelger(nav);
  const head = root.querySelector('.ek-head');
  if (head) head.after(nav); else root.prepend(nav);

  // Første visning: lagret valg, ellers data-lukket.
  kort.forEach((sec) => {
    const lukket = Object.prototype.hasOwnProperty.call(valg, sec.id) ? !!valg[sec.id] : sec.dataset.lukket === 'ja';
    if (lukket) settApen(sec, false, false);
  });
  oppdaterAlleKnapp();

  // Menyhøyden brukes til scroll-margin, slik at ankere ikke havner under menyen.
  const settHoyde = () => document.documentElement.style.setProperty('--ek-nav-h', nav.offsetHeight + 'px');
  settHoyde();
  if (window.ResizeObserver) new ResizeObserver(settHoyde).observe(nav);

  /* ---------- Ankere: åpne kortet målet ligger i ---------- */
  const apneFor = (id) => {
    const maal = id && document.getElementById(id);
    if (!maal) return null;
    let apnet = false;
    const sec = maal.closest('section.ek-card[data-nav]');
    if (sec && !erApen(sec)) { settApen(sec, true, false); apnet = true; }
    // Målet kan også ligge i (eller være) en lukket <details>, for eksempel et formelkort.
    for (let d = maal.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) {
      if (!d.open) { d.open = true; apnet = true; }
    }
    return apnet ? maal : null;
  };
  window.ekApne = (id) => { apneFor(id); };
  const fraHash = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } };
  // Lenker på siden: åpne kortet før nettleseren ruller, så målet havner riktig.
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (a) apneFor(decodeURIComponent(a.getAttribute('href').slice(1)));
  }, true);
  window.addEventListener('hashchange', () => {
    // Andre veier til et anker: siden kan ha blitt lengre da kortet ble åpnet.
    const maal = apneFor(fraHash());
    if (maal) maal.scrollIntoView();
  });
  const startMaal = apneFor(fraHash());
  if (startMaal) requestAnimationFrame(() => startMaal.scrollIntoView());

  /* ---------- Kort som ikke vises i fagområdet ---------- */
  const skjult = (el) => !!el.closest('.ek-av');
  window.ekNavOppdater = () => {
    alleLenker.forEach(([el, a]) => { a.hidden = skjult(el); });
    planlegg();
  };

  /* ---------- Marker seksjonen man er i ---------- */
  const seksjoner = [...lenker.keys()];
  let aktiv = null, ko = false;
  const markerAktiv = () => {
    ko = false;
    const grense = nav.offsetHeight + 48;
    let funnet = null;
    const synlige = seksjoner.filter((s) => !skjult(s));
    for (const s of synlige) { if (s.getBoundingClientRect().top <= grense) funnet = s; }
    // Helt nederst på siden: siste kort er aktivt selv om det er kort.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) funnet = synlige[synlige.length - 1] || null;
    if (funnet === aktiv) return;
    if (aktiv) lenker.get(aktiv).removeAttribute('aria-current');
    aktiv = funnet;
    if (!aktiv) return;
    const a = lenker.get(aktiv);
    a.setAttribute('aria-current', 'location');
    // Hold aktiv lenke synlig når menyen må rulles sidelengs (smal skjerm).
    if (liste.scrollWidth > liste.clientWidth) {
      const venstre = a.offsetLeft - liste.offsetLeft;
      if (venstre < liste.scrollLeft || venstre + a.offsetWidth > liste.scrollLeft + liste.clientWidth) {
        liste.scrollLeft = venstre - (liste.clientWidth - a.offsetWidth) / 2;
      }
    }
  };
  function planlegg() { if (!ko) { ko = true; requestAnimationFrame(markerAktiv); } }
  window.addEventListener('scroll', planlegg, { passive: true });
  window.addEventListener('resize', planlegg);
  markerAktiv();
})();
