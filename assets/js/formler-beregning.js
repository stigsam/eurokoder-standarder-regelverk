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
    },

    // Kapasiteten til trykkstaven ved skjær med vertikale bøyler, som skjærspenning
    // τ_Rd,max = V_Rd,max/(b_w z), uten normalkraft. Bøylebidraget er likt i de to utgavene.
    'skjaer-trykkstav-fck': {
      tittel: 'Sammenligning: største skjærkapasitet (trykkstaven)',
      note: 'Største skjærspenning før trykkstaven knuses, τ_Rd,max = V_Rd,max/(b_w z), med vertikale bøyler og uten normalkraft. 2004: ν_1·f_cd/(cotθ + tanθ) med f_cd = α_cc·f_ck/γ_c. 2023: ν·f_cd/(cotθ + tanθ) med ν = 0,5 og f_cd = η_cc·k_tc·f_ck/γ_c. Bøylenes bidrag ρ_w·f_ywd·cotθ er det samme i begge utgavene og er ikke vist. Bare for å vise forskjellen mellom formlene, ikke for dimensjonering.',
      kontroller: [
        {navn: 'cot', etikett: 'cotθ', standard: 2.5,
          valg: [[1, '1,0 (45°)'], [1.5, '1,5'], [2, '2,0'], [2.5, '2,5 (21,8°)']]},
        {navn: 'acc', etikett: 'α_cc i 2004-utgaven', standard: 1,
          valg: [[1, '1,0 (anbefalt)'], [0.85, '0,85 (norsk tillegg)']]},
        {navn: 'ktc', etikett: 'k_tc i 2023-utgaven', standard: 1,
          valg: [[1, '1,00'], [0.85, '0,85']]}
      ],
      x: {navn: 'fck', fra: 20, til: 90, steg: 1, etikett: 'Betongfasthet f_ck (MPa)'},
      y: {etikett: 'τ_Rd,max (MPa)'},
      serier: {gammel: 'EN 1992-1-1:2004', ny: 'EN 1992-1-1:2023'},

      gammel: ({fck, cot, acc}) => {
        const nu1 = 0.6 * (1 - fck / 250);
        const fcd = acc * fck / 1.5;
        return nu1 * fcd / (cot + 1 / cot);            // α_cw = 1
      },
      ny: ({fck, cot, ktc}) => {
        const etacc = Math.min(Math.cbrt(40 / fck), 1.0);
        const fcd = etacc * ktc * fck / 1.5;
        return 0.5 * fcd / (cot + 1 / cot);
      },

      tekst: (inn, f) => {
        const pst = (fck) => {
          const x = f.ny({...inn, fck}) / f.gammel({...inn, fck}) - 1;
          return (x >= 0 ? '+' : '−') + Math.round(Math.abs(x) * 100) + ' %';
        };
        return 'Med disse valgene endres største skjærkapasitet med ' + pst(25) + ' for C25/30, ' + pst(35) + ' for C35/45 og ' + pst(55) +
          ' for C55/67. Positivt tall betyr høyere kapasitet etter 2023-utgaven. I 2004-utgaven avtar ν_1 med f_ck, og i 2023-utgaven reduserer η_cc fastheten over f_ck = 40 MPa.';
      }
    },

    // Gjennomlokking uten skjærarmering, innvendig kvadratisk søyle. Kapasitet som kraft
    // (kN) i grunnkontrollsnittet, uten β og uten normalkraft. d_v = d (søylen går ikke inn i platen).
    'gjennomlokking-d': {
      tittel: 'Sammenligning: gjennomlokkingskapasitet ved innvendig søyle',
      note: 'Kapasitet uten skjærarmering for en innvendig kvadratisk søyle, regnet som kraft i grunnkontrollsnittet: v_Rd,c·u_1·d etter 2004-utgaven (snitt 2d fra søylen) og τ_Rd,c·b_0,5·d_v etter 2023-utgaven (snitt 0,5d_v fra søylen), med d_v = d. Uten β-faktor, normalkraft og avstand til momentnullpunkt (a_p). Bare for å vise forskjellen mellom formlene, ikke for dimensjonering.',
      kontroller: [
        {navn: 'c', etikett: 'Søylebredde', standard: 400,
          valg: [[250, '250 mm'], [300, '300 mm'], [400, '400 mm'], [500, '500 mm'], [600, '600 mm']]},
        {navn: 'fck', etikett: 'Betongklasse', standard: 30,
          valg: [[25, 'C25/30'], [30, 'C30/37'], [35, 'C35/45'], [45, 'C45/55']]},
        {navn: 'rho', etikett: 'Lengdearmering ρ_l', standard: 0.0075,
          valg: [[0.005, '0,5 %'], [0.0075, '0,75 %'], [0.01, '1,0 %'], [0.015, '1,5 %']]},
        {navn: 'dlower', etikett: 'Største tilslag, D_lower', standard: 16,
          valg: [[8, '8 mm'], [16, '16 mm'], [22, '22 mm']]}
      ],
      x: {navn: 'd', fra: 150, til: 500, steg: 5, etikett: 'Effektiv høyde d (mm)'},
      y: {etikett: 'V_Rd,c (kN)'},
      serier: {gammel: 'EN 1992-1-1:2004', ny: 'EN 1992-1-1:2023'},

      gammel: ({d, c, fck, rho}) => {
        const k = Math.min(1 + Math.sqrt(200 / d), 2.0);
        const v = 0.18 / 1.5 * k * Math.cbrt(100 * Math.min(rho, 0.02) * fck);
        const vmin = 0.035 * Math.pow(k, 1.5) * Math.sqrt(fck);
        const u1 = 4 * c + 2 * Math.PI * 2 * d;       // kontrollsnitt 2d fra søylen
        return Math.max(v, vmin) * u1 * d / 1000;      // kN
      },
      ny: ({d, c, fck, rho, dlower}) => {
        const gV = 1.40, dv = d;
        const ddg = Math.min(16 + dlower, 40);
        const b0 = 4 * c, b05 = b0 + Math.PI * dv;     // kontrollsnitt 0,5d_v fra søylen
        const kpb = Math.min(Math.max(3.6 * Math.sqrt(1 - b0 / b05), 1), 2.5);
        const tau = Math.min(0.6 / gV * kpb * Math.cbrt(100 * rho * fck * ddg / dv), 0.5 / gV * Math.sqrt(fck));
        return tau * b05 * dv / 1000;                  // kN
      },

      tekst: (inn, f) => {
        const pst = (d) => {
          const x = f.ny({...inn, d}) / f.gammel({...inn, d}) - 1;
          return (x >= 0 ? '+' : '−') + Math.round(Math.abs(x) * 100) + ' %';
        };
        return 'Med disse valgene endres kapasiteten med ' + pst(200) + ' ved d = 200 mm, ' + pst(300) + ' ved d = 300 mm og ' + pst(450) +
          ' ved d = 450 mm. Positivt tall betyr høyere kapasitet etter 2023-utgaven. β-faktoren er ikke med; den er 1,15 for innvendige søyler i begge utgavene når de forenklede verdiene kan brukes.';
      }
    },

    // Forankringslengde for rett stang i strekk, B500, uten tverrarmering og tverrtrykk.
    // 2004: α1 = α3 = α4 = α5 = 1, bare α2 (overdekning). 2023: formel (11.3) med c_d som eneste mål for overdekning og avstand.
    'forankring-phi': {
      tittel: 'Sammenligning: forankringslengde for rett stang i strekk',
      note: 'Dimensjonerende forankringslengde l_bd for B500 med full spenning (σ_sd = f_yd ≈ 435 MPa) eller lavere utnyttelse, uten tverrarmering og tverrtrykk. c_d er den minste av overdekningene og halve fri avstand mellom stengene. Bare for å vise forskjellen mellom formlene, ikke for dimensjonering.',
      kontroller: [
        {navn: 'fck', etikett: 'Betongklasse', standard: 30,
          valg: [[25, 'C25/30'], [30, 'C30/37'], [35, 'C35/45'], [45, 'C45/55']]},
        {navn: 'cd', etikett: 'Overdekning c_d', standard: 35,
          valg: [[25, '25 mm'], [30, '30 mm'], [35, '35 mm'], [40, '40 mm'], [50, '50 mm'], [60, '60 mm']]},
        {navn: 'heft', etikett: 'Heftforhold', standard: 1,
          valg: [[1, 'Gode'], [2, 'Andre (dårlige)']]},
        {navn: 'utn', etikett: 'Stålspenning σ_sd', standard: 1,
          valg: [[1, '100 % av f_yd'], [0.75, '75 % av f_yd'], [0.5, '50 % av f_yd']]}
      ],
      x: {navn: 'φ', fra: 8, til: 32, steg: 1, etikett: 'Stangdiameter φ (mm)'},
      y: {etikett: 'l_bd (mm)'},
      serier: {gammel: 'EN 1992-1-1:2004', ny: 'EN 1992-1-1:2023'},

      gammel: ({'φ': phi, fck, cd, heft, utn}) => {
        const fyd = 500 / 1.15, sigma = utn * fyd;
        const fctk005 = 0.7 * 0.3 * Math.pow(fck, 2 / 3);   // gjelder f_ck ≤ 50 MPa, som dekker valgene over
        const fctd = fctk005 / 1.5;
        const eta1 = heft === 1 ? 1.0 : 0.7;
        const eta2 = phi <= 32 ? 1.0 : (132 - phi) / 100;
        const fbd = 2.25 * eta1 * eta2 * fctd;
        const lbrqd = phi / 4 * sigma / fbd;
        const a2 = Math.min(Math.max(1 - 0.15 * (cd - phi) / phi, 0.7), 1.0);
        const lbmin = Math.max(0.3 * lbrqd, 10 * phi, 100);
        return Math.max(a2 * lbrqd, lbmin);
      },
      ny: ({'φ': phi, fck, cd, heft, utn}) => {
        const sigma = utn * 500 / 1.15;
        const klb = 50, nsig = 1.5, kcp = heft === 1 ? 1.0 : 1.2;
        const cdv = Math.min(cd, 3.75 * phi);
        const lbd = klb * kcp * phi * Math.pow(sigma / 435, nsig) * Math.sqrt(Math.max(25 / fck, 0.3)) *
          Math.cbrt(Math.max(phi / 20, 0.6)) * Math.sqrt(1.5 * phi / cdv);
        return Math.max(lbd, 10 * phi);
      },

      tekst: (inn, f) => {
        const v = (phi) => {
          const g = f.gammel({...inn, 'φ': phi}), n = f.ny({...inn, 'φ': phi});
          const x = n / g - 1;
          return 'φ' + phi + ': ' + Math.round(g) + ' mm → ' + Math.round(n) + ' mm (' + (x >= 0 ? '+' : '−') + Math.round(Math.abs(x) * 100) + ' %)';
        };
        return 'Med disse valgene: ' + v(12) + ', ' + v(20) + ' og ' + v(25) + '. Positivt tall betyr lengre forankring etter 2023-utgaven. Lengden øker med σ_sd opphøyd i 1,5 i den nye formelen og lineært i den gamle, så forskjellen avhenger mye av utnyttelsen.';
      }
    }

  };
})();
