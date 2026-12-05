/*
 * formler-beregning.js – sammenligninger for formelendringene.
 *
 * Én oppføring per sammenligning. Nøkkelen er det som står i feltet
 * «sammenligning» i data/formler.json. Hver oppføring har:
 *   tittel, note       tekst over diagrammet (x_y gir senket skrift)
 *   kontroller         nedtrekkslister: {navn, etikett, valg: [[verdi, tekst]], standard}
 *   x                  variabelen langs x-aksen: {navn, fra, til, steg, etikett}
 *   y                  {etikett}
 *   serier             {gammel: 'navn', ny: 'navn'}
 *   gammel(inn), ny(inn)  formlene; inn har én verdi per kontroll og x
 *   tekst(inn, f)      setning under diagrammet (valgfri); f = {gammel, ny}
 *
 * Formlene står både her og i MathML i formler.json. Endres en formel, må den
 * rettes begge steder. «testverdier» i formler.json kontrolleres mot
 * funksjonene her med verktoy/test_formler.html.
 *
 * Filen bruker ingen andre skript, slik at testsiden kan laste den alene.
 */
(function () {
  'use strict';

  window.ekFormelBeregning = {

    // Skjærkapasitet uten skjærarmering per meter bredde (kN/m), uten normalkraft.
    // CENs anbefalte verdier. Bare for å vise forskjellen mellom formlene.
    'skjaer-d': {
      tittel: 'Sammenligning: skjærkapasitet uten skjærarmering',
      note: 'Kapasitet per meter bredde, V_Rd,c/b_w, etter 2004-utgaven (z = d) og 2023-utgaven (z = 0,9d), uten normalkraft. Bare for å vise forskjellen mellom formlene, ikke for dimensjonering.',
      kontroller: [
        {navn: 'fck', etikett: 'Betongklasse', standard: 30,
          valg: [[20, 'C20/25'], [25, 'C25/30'], [30, 'C30/37'], [35, 'C35/45'], [45, 'C45/55'], [55, 'C55/67']]},
        {navn: 'rho', etikett: 'Lengdearmering ρ_l', standard: 0.005,
          valg: [[0.0025, '0,25 %'], [0.005, '0,5 %'], [0.01, '1,0 %'], [0.015, '1,5 %'], [0.02, '2,0 %']]},
        {navn: 'dlower', etikett: 'Største tilslag, D_lower', standard: 16,
          valg: [[8, '8 mm'], [16, '16 mm'], [22, '22 mm'], [24, '24 mm']]}
      ],
      x: {navn: 'd', fra: 100, til: 1500, steg: 10, etikett: 'Effektiv høyde d (mm)'},
      y: {etikett: 'V_Rd,c / b_w (kN/m)'},
      serier: {gammel: 'EN 1992-1-1:2004', ny: 'EN 1992-1-1:2023'},

      gammel: ({d, fck, rho}) => {
        const k = Math.min(1 + Math.sqrt(200 / d), 2.0);
        const rhoL = Math.min(rho, 0.02);
        const v = 0.18 / 1.5 * k * Math.cbrt(100 * rhoL * fck);
        const vmin = 0.035 * Math.pow(k, 1.5) * Math.sqrt(fck);
        return Math.max(v, vmin) * d;                 // N/mm per mm = kN/m
      },
      ny: ({d, fck, rho, dlower}) => {
        const gV = 1.40, fyd = 500 / 1.15;
        const ddg = Math.min(16 + dlower, 40);
        const tau = 0.66 / gV * Math.cbrt(100 * rho * fck * ddg / d);
        const tmin = 11 / gV * Math.sqrt(fck / fyd * ddg / d);
        return Math.max(tau, tmin) * 0.9 * d;         // z = 0,9d
      },

      tekst: (inn, f) => {
        const pst = (d) => {
          const x = f.ny({...inn, d}) / f.gammel({...inn, d}) - 1;
          return (x >= 0 ? '+' : '−') + Math.round(Math.abs(x) * 100) + ' %';
        };
        const ddg = Math.min(16 + inn.dlower, 40);
        return 'Med disse valgene (d_dg = ' + ddg + ' mm) endres kapasiteten med ' + pst(200) + ' ved d = 200 mm, ' + pst(500) +
          ' ved d = 500 mm og ' + pst(1000) + ' ved d = 1 000 mm. Positivt tall betyr høyere kapasitet etter 2023-utgaven.';
      }
    }

  };
})();
