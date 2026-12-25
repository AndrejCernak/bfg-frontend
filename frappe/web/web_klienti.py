# API: web_klienti – zoznam klientov (firiem) so súhrnom komunikácie, súčty za 30 dní a posledná aktivita

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py

od30 = str(frappe.utils.add_days(frappe.utils.nowdate(), -30))
klienti = {}
for f in FIRMY.values():
    klienti[f["id"]] = {
        "id": f["id"], "meno": f["nazov"], "znacka": f["znacka"], "adresy": [], "osoby": [], "poradcovia": [],
        "hovory": 0, "cas_s": 0, "emaily": 0, "ulohy": 0, "aktivne": 0, "spravy": 0, "posledny_kontakt": None, "posledny_typ": None,
    }
for r in sql("""select parent, typ, hodnota from `tabFirma identifikator` order by idx"""):
    if r.parent in klienti and r.hodnota:
        klienti[r.parent]["adresy"].append(("@" + r.hodnota) if r.typ == "Doména" else r.hodnota)
for r in sql("""select o.parent, o.klient, k.email from `tabFirma osoba` o join `tabKlient` k on k.name = o.klient order by o.idx"""):
    if r.parent in klienti:
        klienti[r.parent]["osoby"].append(r.klient)
        if r.email:
            klienti[r.parent]["adresy"].append(r.email.strip())

suhrn = {"klienti": len(klienti), "hovory": 0, "cas_s": 0, "emaily": 0, "ulohy": 0, "spravy": 0}


def kontakt(fid, datum, typ):
    k = klienti.get(fid)
    if k and datum and (not k["posledny_kontakt"] or datum > k["posledny_kontakt"]):
        k["posledny_kontakt"] = datum
        k["posledny_typ"] = typ


def pridaj_poradcu(fid, pid):
    k = klienti.get(fid)
    meno = PORADCOVIA.get(pid)
    if k and meno and meno not in k["poradcovia"]:
        k["poradcovia"].append(meno)


for r in sql("""select parent, uzivatel_link from `tabPoradca Klienta` where parenttype = 'Klient' and typ_uzivatela = 'Poradca'"""):
    pridaj_poradcu(FIRMA_KLIENTA.get(r.parent), r.uzivatel_link)

hovory = nacitaj_hovory("", {}, 10000)
for h in hovory:
    for fid in h["firmy"]:
        k = klienti[fid]
        k["hovory"] = k["hovory"] + 1
        k["cas_s"] = k["cas_s"] + h["sekundy"]
        kontakt(fid, h["datum"], "hovor")
        for p in h["poradcovia"]:
            pridaj_poradcu(fid, p)
    if h["datum"] and h["datum"] >= od30:
        suhrn["hovory"] = suhrn["hovory"] + 1
        suhrn["cas_s"] = suhrn["cas_s"] + h["sekundy"]

emaily = nacitaj_emaily("and ifnull(c.prehlad_stav, '') != 'Skrytý'", {}, 10000, 1)
for e in emaily:
    if not e["firma"]:
        continue
    k = klienti[e["firma"]]
    k["emaily"] = k["emaily"] + 1
    kontakt(e["firma"], e["datum"], "email")
    if e["datum"] and e["datum"] >= od30:
        suhrn["emaily"] = suhrn["emaily"] + 1

for r in sql(
    """select firma, count(*) as n, sum(stav = 'Aktívna') as aktivne, sum(creation >= %(od)s) as za30 from `tabUloha`
       where stav != 'Zrušená' group by firma""",
    {"od": od30},
):
    suhrn["ulohy"] = suhrn["ulohy"] + int(r.za30 or 0)
    if r.firma in klienti:
        klienti[r.firma]["ulohy"] = int(r.n or 0)
        klienti[r.firma]["aktivne"] = int(r.aktivne or 0)

for r in sql(
    """select klient, count(*) as n, max(datum_cas) as posledny, sum(datum_cas >= %(od)s) as za30
       from `tabAktivita sprav` where ifnull(klient, '') != '' group by klient""",
    {"od": od30},
):
    fid = FIRMA_KLIENTA.get(r.klient)
    if not fid:
        continue
    klienti[fid]["spravy"] = klienti[fid]["spravy"] + int(r.n or 0)
    suhrn["spravy"] = suhrn["spravy"] + int(r.za30 or 0)
    kontakt(fid, cas(r.posledny), "spravy")

posledne = [
    {"typ": "hovor", "id": h["id"], "klient": h["firma"], "klient_meno": nazov_firmy(h["firma"]), "datum": h["datum"], "text": h["tema"], "trvanie_s": h["sekundy"]}
    for h in hovory[:10]
] + [
    {"typ": "email", "id": e["id"], "klient": e["firma"] or "", "klient_meno": nazov_firmy(e["firma"]), "datum": e["datum"], "text": e["predmet"], "trvanie_s": 0}
    for e in emaily[:10]
]

frappe.response["message"] = {
    "od30": od30,
    "suhrn": suhrn,
    "klienti": sorted(klienti.values(), key=lambda k: k["posledny_kontakt"] or "", reverse=True),
    "posledne": sorted(posledne, key=lambda x: x["datum"] or "", reverse=True)[:10],
}
