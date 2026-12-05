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
  js/fag.js                Fagområdevelgeren
  js/formler-beregning.js  Formlene bak sammenligningsdiagrammene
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
  test_formler.html        Regner ut testverdiene i formler.json (åpnes i nettleseren)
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

## Fagområder

Velgeren under menyen filtrerer hele siden på fagområde. Inndelingen står i `OMRAADER` øverst i `assets/js/fag.js`:

| Hovedområde | Underområder (verdi i `fag`) |
|---|---|
| Konstruksjonsteknikk (`konstruksjon`) | `grunnlag` (EN 1990/1991), `betong` (1992), `stal` (1993/1994/1999), `tre` (1995), `mur` (1996), `geoteknikk` (1997), `jordskjelv` (1998) |
| Bygningsfysikk (`bygfys`) | `energi`, `fukt`, `lyd`, `brann` |
| Teknisk samfunnsplanlegging (`samfunn`) | `plan`, `veg`, `va` |
| Digitalisering (`digital`) | `bim`, `ki`, `geomatikk` |

Hvilke fagområder en rad hører til:

- Rader med `eurokode` får fagområdet fra eurokoden (for eksempel `EN 1995` → `konstruksjon/tre`). `Alle` gir alle underområdene i konstruksjon. I endringsbladene leses eurokoden fra `del`.
- Branntekniske deler (`EN 199x-1-2`) hører i tillegg til `bygfys/brann`.
- Feltet `fag` legger til flere, for eksempel `"fag": ["konstruksjon/betong"]` eller `"fag": ["digital/geomatikk", "samfunn/va"]`. Feltet kan brukes i alle datafilene og er påkrevd i praksis for rader uten eurokode (`regelverk.json`, `nye_eurokoder.json`).
- `"fag": []` betyr felles for alle, og raden vises uansett valg (for eksempel kontraktsstandardene).
- En rad merket bare med hovedområdet (`"bygfys"`) vises når hovedområdet er valgt, men ikke under hvert underområde.

Kortene Milepæler og Overgang er felles og filtreres ikke. De får merket «Felles for alle fagområder» når et fagområde er valgt (`<span class="ek-felles">`).

Valget står i adressen (`?fag=konstruksjon/tre`), så lenken kan deles, og huskes i nettleseren. Underområder uten innhold vises grået ut med «kommer» og kan ikke velges. De blir valgbare av seg selv når den første raden med det fagområdet legges inn. Lenker til en formel eller en rad i «Hva endres» som er skjult av valget, bytter fagområde først, og Ctrl+F finner også skjulte formler.

Nytt fagområde: legg det inn i `OMRAADER` i `fag.js` og i `FAG` i `verktoy/sjekk_data.py`.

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

`data/formler.json` har én oppføring per formel. Hver formel vises som et sammenfoldbart kort under «Formelendringer».

| Felt | Innhold |
|---|---|
| `id` | Unik id, brukes også som anker (`#id`) |
| `eurokode`, `tema` | Overskrift og gruppe. `eurokode` skrives som `EN 1995` og bestemmer fagområdet (se Fagområder); `fag` kan legge til flere |
| `endring_id` | Id-en til hovedendringen i `endringer.json` (for eksempel `"e08"`), eller `null`. Gir lenken «Se formel» i tabellen «Hva endres» og en lenke tilbake fra kortet. |
| `gammel`, `ny` | `ref`, `mathml` og `merknad` for 1. og 2. generasjon |
| `hva_er_nytt`, `konsekvens` | Tekst. Første setning i `hva_er_nytt` vises når kortet er lukket. |
| `kilder` | Åpne kilder, `{tittel, url}` |
| `kontrollert_mot_standard` | `null` til formelen er kontrollert mot selve standarden, deretter datoen (ÅÅÅÅ-MM-DD) |
| `sammenligning` | Nøkkel i `assets/js/formler-beregning.js`, eller `null` når formelen ikke skal ha diagram |
| `testverdier` | `{kilde, toleranse, verdier: [{inn, gammel, ny}]}`, eller `null`. Kreves ikke, men bør finnes når formelen har en sammenligning. |

Formlene skal bare hentes fra åpne kilder, og tekst, tabeller og figurer fra standardene skal ikke gjengis. I `x_y` i tekstfeltene blir `y` senket skrift (for eksempel `C_Rd,c`).

### Sammenligninger og kontrollverdier

En sammenligning er en oppføring i `assets/js/formler-beregning.js` med nedtrekkslister, variabelen langs x-aksen og formlene `gammel(inn)` og `ny(inn)` (se kommentaren øverst i filen). Siden tegner diagrammet selv ut fra oppføringen. Formlene står altså både i MathML i `formler.json` og i JavaScript i `formler-beregning.js`. Endres en formel, må den rettes begge steder.

`testverdier` er utregnede verdier for noen kombinasjoner av inndata. Kjør testen etter hver endring i en formel: start webtjeneren og åpne <http://localhost:8000/verktoy/test_formler.html>. Siden viser «Alle … testverdier stemmer» eller hvilke verdier som avviker. Testverdiene viser at koden regner som formlene, ikke at formlene er riktig gjengitt fra standarden. Bruk helst et regneeksempel fra en åpen kilde, og skriv i `kilde` hvor verdiene kommer fra.

`verktoy/sjekk_data.py` kontrollerer at `fag` har kjente verdier, at `endring_id` finnes, at `sammenligning` finnes i `formler-beregning.js` og at `testverdier` har riktig form.

### Ny formel, steg for steg

1. Legg til oppføringen i `data/formler.json`, med `endring_id` hvis formelen hører til en rad i «Hva endres».
2. Skal den ha diagram, legg til en oppføring i `assets/js/formler-beregning.js` og sett `sammenligning` til nøkkelen.
3. Legg inn `testverdier`, kjør `python verktoy/sjekk_data.py` og åpne `verktoy/test_formler.html`.
4. Sjekk kortet på siden, med lenkene til og fra «Hva endres».

Den månedlige kontrollen endrer ikke `formler.json`.

## Månedlig kontroll

En planlagt oppgave går gjennom kildene (Standard Norge, CEN/JRC, DiBK, KDD og Geonorge) den 2. i hver måned, oppdaterer filene i `data/`, kjører kontrollen og leverer endringene som en patch med en oversikt over hva som er endret. Patchen legges inn slik:

```bash
git am <filnavn>.patch
git push
```

## Publisering med GitHub Pages

Siden publiseres fra grenen `main`, mappen `/ (root)` (Settings → Pages → Deploy from a branch). Alle stier er relative, så siden virker både på GitHub Pages og lokalt. GitHub Pages krever offentlig repo med gratis GitHub-konto, og da er også datafilene offentlige.
