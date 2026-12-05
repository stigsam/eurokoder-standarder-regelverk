#!/usr/bin/env python3
"""Kontroller datafilene i data/ før de publiseres.

Siden er avhengig av eksakte feltnavn og statusverdier (filtre, farger og
nøkkeltall bruker dem), så dette skriptet stopper oppdateringer som ville
gitt tomme tabeller eller feil tall.

Bruk:  python verktoy/sjekk_data.py
Avslutter med kode 0 når alt er i orden, ellers 1 med en liste over feil.
"""
import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
DATO = re.compile(r"^\d{4}-\d{2}-\d{2}$")

# Fagområdene, samme som OMRAADER i assets/js/fag.js. Feltet fag (valgfritt i alle
# datafilene) er en liste med slike verdier; tom liste betyr felles for alle.
FAG = {
    "konstruksjon": ["grunnlag", "betong", "stal", "tre", "mur", "geoteknikk", "jordskjelv"],
    "bygfys": ["energi", "fukt", "lyd", "brann"],
    "samfunn": ["plan", "veg", "va"],
    "digital": ["bim", "ki", "geomatikk"],
    "prosjekt": ["kontrakter", "beskrivelse"],
}
GYLDIGE_FAG = set(FAG) | {f"{h}/{u}" for h, under in FAG.items() for u in under}


def sjekk_fag(r: dict, hvor: str, feil: list) -> None:
    if "fag" not in r:
        return
    fag = r["fag"]
    if not isinstance(fag, list) or any(f not in GYLDIGE_FAG for f in fag):
        feil.append(f"{hvor}: fag = {fag!r} skal være en liste med kjente fagområder, for eksempel ['bygfys/energi']")

SKJEMA = {
    "deler": {
        "felt": ["del", "eurokode", "tittel", "cen_aar", "sn_aar", "status", "nasjonalt_tillegg", "kilde"],
        "verdier": {
            "eurokode": {f"EN 199{i}" for i in range(10)},
            "status": {"SN-EN førstandard", "Publisert av CEN", "Vedtatt i CEN"},
            "nasjonalt_tillegg": {"Under utarbeiding", "Publisert"},
        },
        "unik": "del",
    },
    "endringer": {
        "felt": ["id", "eurokode", "del", "tema", "endring", "type", "grunnlag"],
        "verdier": {
            "eurokode": {"Alle"} | {f"EN 199{i}" for i in range(10)},
            "type": {"Ny del", "Ny metode", "Nytt innhold", "Omstrukturering", "Revisjon", "Forenkling"},
        },
        "unik": "id",
    },
    "endringsblad": {
        "felt": ["endringsblad", "del", "status", "frist", "innhold", "grunnlag"],
        "verdier": {"status": {"Vedtatt", "Høring", "Under utarbeiding"}},
        "datoer": ["frist"],
        "unik": "endringsblad",
    },
    "milepaeler": {
        "felt": ["id", "dato", "hendelse", "aktor", "presisjon"],
        "verdier": {"aktor": {"EU/CEN", "Norge"}, "presisjon": {"Eksakt", "Omtrentlig"}},
        "datoer": ["dato"],
        "paakrevd_dato": ["dato"],
        "unik": "id",
        "maa_ha_id": ["dow"],
    },
    "nye_eurokoder": {
        "felt": ["dokument", "omrade", "tittel", "status", "merknad", "grunnlag"],
        "verdier": {},
        "unik": "dokument",
    },
    "regelverk": {
        "felt": ["id", "omraade", "dokument", "tittel", "gjeldende", "status", "neste", "dato", "presisjon", "grunnlag", "kilde"],
        "verdier": {
            "omraade": {"TEK17 og forskrifter", "NS-standarder", "Kartverket / SOSI"},
            "status": {"Ny utgave", "Høring avsluttet", "Varslet høring", "Under revisjon", "Gjeldende", "Tilbaketrukket"},
            "presisjon": {"Eksakt", "Omtrentlig", None},
        },
        "datoer": ["dato"],
        "unik": "id",
    },
}


def main() -> int:
    feil = []

    for navn, s in SKJEMA.items():
        fil = DATA / f"{navn}.json"
        try:
            rader = json.loads(fil.read_text(encoding="utf-8"))
        except Exception as e:  # noqa: BLE001
            feil.append(f"{fil.name}: kan ikke leses som JSON ({e})")
            continue
        if not isinstance(rader, list) or not rader:
            feil.append(f"{fil.name}: skal være en ikke-tom liste")
            continue
        sett = set()
        for i, r in enumerate(rader):
            hvor = f"{fil.name} rad {i + 1}"
            mangler = [f for f in s["felt"] if f not in r]
            if mangler:
                feil.append(f"{hvor}: mangler felt {mangler}")
            for felt, lovlige in s["verdier"].items():
                if felt in r and r[felt] not in lovlige:
                    feil.append(f"{hvor}: {felt} = {r[felt]!r} er ikke en kjent verdi {sorted(map(str, lovlige))}")
            for felt in s.get("datoer", []):
                v = r.get(felt)
                if v is not None and not (isinstance(v, str) and DATO.match(v)):
                    feil.append(f"{hvor}: {felt} = {v!r} skal være ÅÅÅÅ-MM-DD eller null")
            for felt in s.get("paakrevd_dato", []):
                if not r.get(felt):
                    feil.append(f"{hvor}: {felt} må ha en dato")
            sjekk_fag(r, hvor, feil)
            nokkel = r.get(s["unik"])
            if nokkel in sett:
                feil.append(f"{hvor}: {s['unik']} = {nokkel!r} finnes flere ganger")
            sett.add(nokkel)
        for m in s.get("maa_ha_id", []):
            if m not in sett:
                feil.append(f"{fil.name}: mangler rad med id {m!r} (brukes av nøkkeltallet)")

    # Fagområdene her må stemme med fag.js.
    fag_js = (DATA.parent / "assets" / "js" / "fag.js").read_text(encoding="utf-8")
    for h, under in FAG.items():
        for i in [h, *under]:
            if f"id: '{i}'" not in fag_js:
                feil.append(f"sjekk_data.py: fagområdet {i!r} finnes ikke i assets/js/fag.js")

    try:
        endring_ider = {e.get("id") for e in json.loads((DATA / "endringer.json").read_text(encoding="utf-8"))}
    except Exception:  # noqa: BLE001
        endring_ider = set()
    beregning_fil = DATA.parent / "assets" / "js" / "formler-beregning.js"
    beregning_js = beregning_fil.read_text(encoding="utf-8") if beregning_fil.exists() else ""

    try:
        formler = json.loads((DATA / "formler.json").read_text(encoding="utf-8"))
        for i, f in enumerate(formler):
            hvor = f"formler.json rad {i + 1}"
            for felt in ("id", "eurokode", "tema", "gammel", "ny", "hva_er_nytt", "konsekvens", "kilder", "kontrollert_mot_standard"):
                if felt not in f:
                    feil.append(f"{hvor}: mangler felt {felt!r}")
            sjekk_fag(f, hvor, feil)
            for side in ("gammel", "ny"):
                x = f.get(side) or {}
                if not x.get("ref") or "<math" not in x.get("mathml", ""):
                    feil.append(f"{hvor}: {side} mangler ref eller MathML")
            k = f.get("kontrollert_mot_standard")
            if k is not None and not DATO.match(str(k)):
                feil.append(f"{hvor}: kontrollert_mot_standard skal være ÅÅÅÅ-MM-DD eller null")
            # Kobling til en hovedendring i endringer.json (vises som «Se formel» der)
            e = f.get("endring_id")
            if e is not None and e not in endring_ider:
                feil.append(f"{hvor}: endring_id = {e!r} finnes ikke i endringer.json")
            # Sammenligningen må finnes i assets/js/formler-beregning.js
            s = f.get("sammenligning")
            if s is not None and not re.search(r"['\"]" + re.escape(str(s)) + r"['\"]\s*:", beregning_js):
                feil.append(f"{hvor}: sammenligning = {s!r} finnes ikke i assets/js/formler-beregning.js")
            t = f.get("testverdier")
            if t is not None:
                if s is None:
                    feil.append(f"{hvor}: testverdier krever en sammenligning")
                if not isinstance(t, dict):
                    t = {}
                vs = t.get("verdier")
                if not t.get("kilde"):
                    feil.append(f"{hvor}: testverdier mangler kilde")
                if not isinstance(vs, list) or not vs:
                    feil.append(f"{hvor}: testverdier.verdier skal være en ikke-tom liste")
                else:
                    for j, v in enumerate(vs):
                        sider = [x for x in ("gammel", "ny") if x in v]
                        if not isinstance(v.get("inn"), dict) or not sider or not all(isinstance(v[x], (int, float)) for x in sider):
                            feil.append(f"{hvor}: testverdi {j + 1} skal ha inn (objekt) og gammel og/eller ny (tall)")
    except Exception as e:  # noqa: BLE001
        feil.append(f"formler.json: kan ikke leses ({e})")

    try:
        meta = json.loads((DATA / "meta.json").read_text(encoding="utf-8"))
        if not DATO.match(str(meta.get("sist_kontrollert", ""))):
            feil.append("meta.json: sist_kontrollert skal være ÅÅÅÅ-MM-DD")
        for navn in list(SKJEMA) + ["formler"]:
            k = meta.get("kilder", {}).get(navn)
            if not k or not all(k.get(f) for f in ("tittel", "beskrivelse", "oppdatert")):
                feil.append(f"meta.json: kilder.{navn} mangler tittel, beskrivelse eller oppdatert")
            elif not DATO.match(k["oppdatert"]):
                feil.append(f"meta.json: kilder.{navn}.oppdatert skal være ÅÅÅÅ-MM-DD")
    except Exception as e:  # noqa: BLE001
        feil.append(f"meta.json: kan ikke leses ({e})")

    if feil:
        print("Fant feil i datafilene:")
        for f in feil:
            print(" -", f)
        return 1
    print("Datafilene er i orden.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
