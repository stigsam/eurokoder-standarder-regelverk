/*
 * formler-beregning.js – sammenligninger for formelendringene.
 *
 * Én oppføring per sammenligning. Nøkkelen er det som står i feltet
 * «sammenligning» i data/formler.json. Hver oppføring har:
 *   tittel, note       tekst over diagrammet (x_y gir senket skrift)
 *   kontroller         nedtrekkslister: {navn, etikett, valg: [[verdi, tekst]], standard}
 *   x                  variabelen langs x-aksen: {navn, fra, til, steg, etikett}
 *   y                  {etikett, min (valgfri, nedre grense, standard 0), desimaler (valgfri, i verktøytipset)}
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
    },

    // Dimensjonerende last delt på karakteristisk last, F_d/(G_k + Q_k), som funksjon av
    // andelen nyttelast ρ = Q_k/(G_k + Q_k). Én permanent og én variabel last, begge ugunstige.
    'lastkombinasjon-rho': {
      tittel: 'Sammenligning: lastfaktor i bruddgrensetilstanden',
      note: 'Ekvivalent lastfaktor F_d/(G_k + Q_k) for én permanent og én variabel last, begge ugunstige, med CENs anbefalte verdier γ_G = 1,35, γ_Q = 1,5 og ξ = 0,85. I 2023-utgaven ganges de ugunstige faktorene med k_F (0,9 / 1,0 / 1,1 for CC1 / CC2 / CC3). I 2004-utgaven står den tilsvarende faktoren K_FI i et informativt tillegg (B) og er derfor valgfri. Bare for å vise forskjellen mellom formlene, ikke for dimensjonering.',
      kontroller: [
        {navn: 'komb', etikett: 'Kombinasjonsregel', standard: 2,
          valg: [[1, '(6.10) / (8.12)'], [2, '(6.10a,b) / (8.13a,b)'], [3, '6.10a bare G / (8.14a,b)']]},
        {navn: 'cc', etikett: 'Konsekvensklasse', standard: 2,
          valg: [[1, 'CC1'], [2, 'CC2'], [3, 'CC3']]},
        {navn: 'kfi', etikett: 'K_FI i 2004-utgaven', standard: 0,
          valg: [[0, 'Ikke brukt (1,0)'], [1, 'Brukt (som k_F)']]},
        {navn: 'psi', etikett: 'ψ_0 for nyttelasten', standard: 0.7,
          valg: [[0.7, '0,7'], [0.6, '0,6'], [0.5, '0,5']]}
      ],
      x: {navn: 'ρ', fra: 0, til: 1, steg: 0.01, etikett: 'Andel variabel last, ρ = Q_k/(G_k + Q_k)'},
      y: {etikett: 'F_d/(G_k + Q_k)', min: 0.9, desimaler: 3},
      serier: {gammel: 'EN 1990:2002', ny: 'EN 1990:2023'},

      gammel: ({'ρ': r, komb, cc, kfi, psi}) => {
        const k = kfi ? [0.9, 1.0, 1.1][cc - 1] : 1.0;
        const g = 1.35 * k, q = 1.5 * k, xg = 0.85 * 1.35 * k;
        if (komb === 1) return g * (1 - r) + q * r;
        const a = komb === 2 ? g * (1 - r) + q * psi * r : g * (1 - r);
        return Math.max(a, xg * (1 - r) + q * r);
      },
      ny: ({'ρ': r, komb, cc, psi}) => {
        const k = [0.9, 1.0, 1.1][cc - 1];
        const g = 1.35 * k, q = 1.5 * k, xg = Math.max(0.85 * 1.35 * k, 1.0);
        if (komb === 1) return g * (1 - r) + q * r;
        const a = komb === 2 ? g * (1 - r) + q * psi * r : g * (1 - r);
        return Math.max(a, xg * (1 - r) + q * r);
      },

      tekst: (inn, f) => {
        const v = (r) => {
          const g = f.gammel({...inn, 'ρ': r}), n = f.ny({...inn, 'ρ': r});
          return 'ρ = ' + String(r).replace('.', ',') + ': ' + g.toFixed(3).replace('.', ',') + ' → ' + n.toFixed(3).replace('.', ',');
        };
        const lik = [0, 0.3, 0.6, 1].every((r) => Math.abs(f.gammel({...inn, 'ρ': r}) - f.ny({...inn, 'ρ': r})) < 1e-9);
        return 'Med disse valgene: ' + v(0.3) + ' og ' + v(0.6) + '. ' + (lik
          ? 'Linjene ligger oppå hverandre: formlene og de anbefalte faktorene er de samme, og forskjellen kommer bare fra k_F i andre konsekvensklasser enn CC2.'
          : 'Forskjellen kommer fra k_F, som i 2023-utgaven er en del av tabellen over partialfaktorer.');
      }
    },

    // Nødvendig bredde B for et kvadratisk fundament med sentrisk vertikal last, drenert
    // bæreevne etter tillegg D i EN 1997-1:2004. Inndata fra Orrs regneeksempel 1 (ETC10, 2005).
    'fundament-bredde': {
      tittel: 'Sammenligning: nødvendig bredde for et fundament',
      note: 'Kvadratisk fundament, 0,8 m under terreng, med G_k = 900 kN pluss egenvekt (betong 24 kN/m³) og Q_k = 600 kN. Grunnvann i terreng (γ\' = 12,19 kN/m³), c\' = 0 og drenert bæreevne med N_q, Nγ = 2(N_q − 1)tanφ, s_q = 1 + sinφ og sγ = 0,7. Bredden er den minste B som gir V_d ≤ R_d. Samme beregningsmodell i begge utgavene, slik at bare partialfaktorene skiller. 2004: DA1 (største av kombinasjon 1 og 2), DA2 og DA3. 2023: MFA (største av kombinasjon a og b), RFA (kombinasjon d) og MFA (kombinasjon c), med k_F eller k_M etter konsekvensklasse. Bare for å vise forskjellen mellom partialfaktorene, ikke for dimensjonering.',
      kontroller: [
        {navn: 'da', etikett: 'Metode', standard: 1,
          valg: [[1, 'DA1 / MFA (a+b)'], [2, 'DA2 / RFA (d)'], [3, 'DA3 / MFA (c)']]},
        {navn: 'cc', etikett: 'Konsekvensklasse', standard: 2,
          valg: [[1, 'CC1'], [2, 'CC2'], [3, 'CC3']]}
      ],
      x: {navn: 'φ', fra: 26, til: 40, steg: 0.5, etikett: 'Karakteristisk friksjonsvinkel φ\' (°)'},
      y: {etikett: 'Nødvendig bredde B (m)', desimaler: 2},
      serier: {gammel: 'EN 1997-1:2004', ny: 'EN 1997-1:2024 og -3:2025'},

      // Minste B som gir V_d ≤ R_d med faktorene [γ_G, γ_Q, γ_φ, γ_R].
      bredde: (phik, [gG, gQ, gphi, gR]) => {
        const phi = Math.atan(Math.tan(phik * Math.PI / 180) / gphi), t = Math.tan(phi);
        const Nq = Math.exp(Math.PI * t) * Math.pow(Math.tan(Math.PI / 4 + phi / 2), 2), Ng = 2 * (Nq - 1) * t;
        const sq = 1 + Math.sin(phi), gm = 22 - 9.81, q = 0.8 * gm;
        const diff = (b) => b * b * (q * Nq * sq + 0.5 * gm * b * Ng * 0.7) / gR - (gG * (900 + (24 - 9.81) * 0.8 * b * b) + gQ * 600);
        let lo = 0.3, hi = 15;
        for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (diff(m) > 0) hi = m; else lo = m; }
        return (lo + hi) / 2;
      },
      gammel: function ({'φ': p, da}) {
        const B = window.ekFormelBeregning['fundament-bredde'].bredde;
        if (da === 1) return Math.max(B(p, [1.35, 1.5, 1, 1]), B(p, [1.0, 1.3, 1.25, 1]));
        if (da === 2) return B(p, [1.35, 1.5, 1, 1.4]);
        return B(p, [1.35, 1.5, 1.25, 1]);              // DA3, egenvekten regnet som konstruksjonslast (A1)
      },
      ny: function ({'φ': p, da, cc}) {
        const B = window.ekFormelBeregning['fundament-bredde'].bredde;
        const k = [0.9, 1.0, 1.1][cc - 1];                // k_F på VC1, k_M på M2 i kombinasjon b
        if (da === 1) return Math.max(B(p, [1.35 * k, 1.5 * k, 1, 1]), B(p, [1.0, 1.3, Math.max(1.25 * k, 1), 1]));
        if (da === 2) return B(p, [1.35 * k, 1.5 * k, 1, 1.4]);
        return B(p, [1.35 * k, 1.5 * k, 1.25, 1]);       // kombinasjon c: k_M brukes ikke
      },

      tekst: (inn, f) => {
        const v = (p) => {
          const g = f.gammel({...inn, 'φ': p}), n = f.ny({...inn, 'φ': p});
          return 'φ\' = ' + p + '°: ' + g.toFixed(2).replace('.', ',') + ' m → ' + n.toFixed(2).replace('.', ',') + ' m';
        };
        return 'Med disse valgene: ' + v(30) + ' og ' + v(35) + '. For CC2 er de anbefalte faktorene de samme, så linjene faller sammen. I CC3 og CC1 endres bredden fordi k_F og k_M nå er en del av tabellene over partialfaktorer.';
      }

    },

    // Elastisk horisontalt responsspekter S_e(T) med 5 % demping (η = 1).
    // 2023-utgaven: grenene er rekonstruert fra åpne kilder og er ikke kontrollert mot standarden.
    'responsspekter-t': {
      tittel: 'Sammenligning: elastisk responsspekter',
      note: 'S_e(T) med 5 % demping. 2004: a_g = γ_I·a_gR og CENs anbefalte verdier for S, T_B, T_C og T_D. 2023: S_α,RP = 2,5·a_g og S_β,RP = f_h·S_α,RP, slik at platået på fjell er det samme. Grunnforholdene er tatt med de forenklede standardverdiene for F_α og F_β. Grunntypene A–E i 2004-utgaven og kategoriene A–E i 2023-utgaven er definert ulikt (2023 bruker v_s,H og dybden H_800), så sammenligningen for løsmasser er bare omtrentlig. Grenene i 2023-spekteret er satt sammen fra åpne kilder og er ikke kontrollert mot standarden. Bare for å vise forskjellen mellom formlene, ikke for dimensjonering.',
      kontroller: [
        {navn: 'ag', etikett: 'a_g (m/s²)', standard: 1.0,
          valg: [[0.5, '0,5'], [1.0, '1,0'], [2.0, '2,0'], [3.0, '3,0']]},
        {navn: 'grunn', etikett: 'Grunntype', standard: 1,
          valg: [[1, 'A (fjell)'], [2, 'B'], [3, 'C'], [4, 'D'], [5, 'E']]},
        {navn: 'type', etikett: 'Spektertype i 2004', standard: 1,
          valg: [[1, 'Type 1'], [2, 'Type 2']]},
        {navn: 'fh', etikett: 'f_h = S_β/S_α i 2023', standard: 0,
          valg: [[0, 'Etter seismisitet'], [0.2, '0,2'], [0.3, '0,3'], [0.4, '0,4']]}
      ],
      x: {navn: 'T', fra: 0, til: 4, steg: 0.01, etikett: 'Egenperiode T (s)'},
      y: {etikett: 'S_e (m/s²)', desimaler: 2},
      serier: {gammel: 'EN 1998-1:2004', ny: 'EN 1998-1-1:2024'},

      gammel: ({T, ag, grunn, type}) => {
        const tab = type === 1
          ? [[1.0, 0.15, 0.4, 2.0], [1.2, 0.15, 0.5, 2.0], [1.15, 0.20, 0.6, 2.0], [1.35, 0.20, 0.8, 2.0], [1.4, 0.15, 0.5, 2.0]]
          : [[1.0, 0.05, 0.25, 1.2], [1.35, 0.05, 0.25, 1.2], [1.5, 0.10, 0.25, 1.2], [1.8, 0.10, 0.30, 1.2], [1.6, 0.05, 0.25, 1.2]];
        const [S, TB, TC, TD] = tab[grunn - 1], eta = 1;
        if (T <= TB) return ag * S * (1 + T / TB * (eta * 2.5 - 1));
        if (T <= TC) return ag * S * eta * 2.5;
        if (T <= TD) return ag * S * eta * 2.5 * TC / T;
        return ag * S * eta * 2.5 * TC * TD / (T * T);
      },
      ny: ({T, ag, grunn, fh}) => {
        const g = 9.81, Sa = 2.5 * ag;
        const f = fh || (Sa < 2.5 ? 0.2 : Sa < 5.0 ? 0.3 : 0.4);
        const Sb = f * Sa;
        const Fa = [1, 1.3 * (1 - 0.1 * Sa / g), 1.6 * (1 - 0.2 * Sa / g), 1.8 * (1 - 0.3 * Sa / g), 2.2 * (1 - 0.5 * Sa / g)][grunn - 1];
        const Fb = [1, 1.6 * (1 - 0.2 * Sb / g), 2.3 * (1 - 0.3 * Sb / g), 3.2 * (1 - Sb / g), 3.2 * (1 - Sb / g)][grunn - 1];
        const SA = Fa * Sa, SB = Fb * Sb, eta = 1;
        const TA = 0.02, FA = 2.5, TC = SB * 1.0 / SA, TB = Math.min(TC / 4, 0.1), TD = Sb <= 1 ? 2 : 1 + Sb;
        if (T <= TA) return SA / FA;
        if (T <= TB) return SA / FA * (1 + (T - TA) / (TB - TA) * (eta * FA - 1));
        if (T <= TC) return eta * SA;
        if (T <= TD) return eta * SA * TC / T;
        return eta * SA * TC * TD / (T * T);
      },

      tekst: (inn, f) => {
        const v = (T) => {
          const g = f.gammel({...inn, T}), n = f.ny({...inn, T});
          return 'T = ' + String(T).replace('.', ',') + ' s: ' + g.toFixed(2).replace('.', ',') + ' → ' + n.toFixed(2).replace('.', ',') + ' m/s²';
        };
        return 'Med disse valgene: ' + v(0.2) + ', ' + v(0.5) + ' og ' + v(1) + '. For lange perioder styres det nye spekteret av S_β, så resultatet avhenger mye av f_h. Med f_h = 0,4 på fjell er spekteret omtrent som Type 1 i 2004-utgaven, med f_h = 0,2 blir det lavere rundt 1 s.';
      }

    }

  };
})();
