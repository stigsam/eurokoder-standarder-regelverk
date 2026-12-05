# Vedlikehold

Notater for den som vedlikeholder siden. For brukere, se [README.md](README.md).

Siden er ren HTML, CSS og JavaScript uten byggesteg, tjenerkode eller eksterne avhengigheter ved kjøring (d3 ligger lokalt). Alt innhold ligger som JSON-filer i `data/`.

## Kjøre lokalt

Siden henter JSON-filene med `fetch`, og det fungerer ikke når `index.html` åpnes direkte som fil (`file://`). Start en enkel webtjener i prosjektmappen:

```bash
python -m http.server 8000
```

Åpne deretter <http://localhost:8000/>.

## Struktur

```
index.html                 Selve siden (innhold og oppsett)
assets/
  css/style.css            Designtokens, grunnoppsett og sidens stiler
  js/dash.js               Laster data/*.json og tegner seksjonene (dash.data/calc/draw)
  js/app.js                Beregninger, diagrammer, tabeller og filtre
  js/nav.js                Innholdsliste og sammenfoldbare kort
  js/vendor/d3.min.js      d3 v7.9.2 (lokal kopi, ISC-lisens i d3-LICENSE.txt)
  favicon.svg
data/
  deler.json               Eurokode-deler, 2. generasjon
  endringer.json           Hovedendringer i 2. generasjon
  endringsblad.json        Kommende endringsblad (A1)
  milepaeler.json          Milepæler for innføring
  nye_eurokoder.json       Nye eurokoder og CEN/TS
  regelverk.json           Andre standarder og regelverk
  formler.json             Formelendringer (gammel og ny formel i MathML)
  meta.json                Dato for siste kontroll, kildebeskrivelser og endringslogg
verktoy/
  sjekk_data.py            Kontrollerer datafilene før publisering
.nojekyll                  Ber GitHub Pages servere filene som de er
```

## Innholdsliste og sammenfoldbare kort

Menyen øverst lages av `assets/js/nav.js` ut fra selve siden, så den trenger ikke vedlikeholdes for seg:

- Et kort (`<section class="ek-card" id="…">`) kommer med i menyen når det har `data-nav="Kort navn"`. Kort med en `<h2>` kan da også foldes sammen ved å klikke på overskriften.
- `data-lukket="ja"` gjør at kortet er lukket første gang siden åpnes. Brukes for lange oppslagstabeller, ikke for oversiktsdiagrammene.
- Gruppeoverskriftene (`<h2 class="ek-sec">`) vises som grupper i menyen, med `data-nav` som kort navn.
- Hva den enkelte bruker har åpnet og lukket, huskes i nettleseren. Lenker til et anker, søk med Ctrl+F og «Åpne alle» åpner lukkede kort, og diagrammene tegnes på nytt når et kort åpnes.
- Kode som viser noe i et kort som kan være lukket, kan kalle `ekApne('id')` først (slik matrisen gjør med tabellen under).

Et nytt kort trenger altså bare `id` og `data-nav`.

## Oppdatere data

All oppdatering av innholdet skjer i `data/`:

1. Rett JSON-filene som har endret seg.
2. I `data/meta.json`: sett `sist_kontrollert` til dagens dato (ÅÅÅÅ-MM-DD), oppdater `oppdatert` og eventuelt `beskrivelse` for kildene som er kontrollert, og legg en linje i `logg`.
3. Kjør kontrollen, som stopper feil feltnavn, ukjente statusverdier og ugyldige datoer:
   ```bash
   python verktoy/sjekk_data.py
   ```
4. Commit og push. GitHub Pages oppdaterer siden i løpet av et par minutter.

Statusverdiene må være nøyaktig de samme som filtrene og fargene på siden bruker (for eksempel «Høring avsluttet», «Varslet høring»). Trengs en ny verdi, må den også legges inn i `index.html`, `assets/js/app.js` og `verktoy/sjekk_data.py`.

## Formelendringer

`data/formler.json` har én oppføring per formel: referanse og MathML for gammel og ny formel, merknader, hva som er nytt, konsekvens, kilder og `kontrollert_mot_standard`. Feltet er `null` til formelen er kontrollert mot selve standarden. Da settes datoen (ÅÅÅÅ-MM-DD), og siden viser at den er kontrollert.

Formlene skal bare hentes fra åpne kilder, og tekst, tabeller og figurer fra standardene skal ikke gjengis. Sammenligningsdiagrammet for skjær regner med formlene i `assets/js/app.js` (`ekSkjaer`) og CENs anbefalte verdier. Endres en formel, må den rettes begge steder.

Den månedlige kontrollen endrer ikke `formler.json`.

## Månedlig kontroll

En planlagt oppgave går gjennom kildene (Standard Norge, CEN/JRC, DiBK, KDD og Geonorge) den 2. i hver måned, oppdaterer filene i `data/`, kjører kontrollen og leverer endringene som en patch med en oversikt over hva som er endret. Patchen legges inn slik:

```bash
git am <filnavn>.patch
git push
```

## Publisering med GitHub Pages

Siden publiseres fra grenen `main`, mappen `/ (root)` (Settings → Pages → Deploy from a branch). Alle stier er relative, så siden virker både på GitHub Pages og lokalt. GitHub Pages krever offentlig repo med gratis GitHub-konto, og da er også datafilene offentlige.
