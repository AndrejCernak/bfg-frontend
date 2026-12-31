# API: web_zoznam?typ=hovory|emaily – hovory alebo e-maily naprieč klientmi (najnovšie hore, najviac 500)
#   hovory medzi poradcami (firma je null) sú tu, len keď si po nich niekto niečo nadiktoval
#   pri e-mailoch: stav=zaradene (predvolené) | nezaradene | skryte;  klient, od, do sú nepovinné

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py
# @vloz _diktaty.py

typ = param("typ")
klient = param("klient")
od = param_datum("od")
do = param_datum("do")
polozky = []

if typ == "hovory":
    ulohy = {}
    for r in sql("""select hovor, count(*) as n from `tabUloha` where ifnull(hovor, '') != '' group by hovor"""):
        ulohy[r.hovor] = int(r.n or 0)
    kde = "where 1 = 1"
    if od:
        kde = kde + " and date(coalesce(timestamp(zaciatok_datum, zaciatok_cas), creation)) >= %(od)s"
    if do:
        kde = kde + " and date(coalesce(timestamp(zaciatok_datum, zaciatok_cas), creation)) <= %(do)s"
    s_diktatom = {}
    for r in sql("""select distinct hovor from `tabDiktat`"""):
        s_diktatom[r.hovor] = True
    for h in nacitaj_hovory(kde, {"od": od, "do": do}, 3000, bool(klient), not klient):
        if klient and klient not in h["firmy"]:
            continue
        if not h["firmy"] and h["id"] not in s_diktatom:
            continue
        h["klient_nazov"] = nazov_firmy(h["firma"])
        h["poradcovia"] = [PORADCOVIA.get(p, p) for p in h["poradcovia"]]
        h["ulohy"] = ulohy.get(h["id"], 0)
        polozky.append(h)
        if len(polozky) >= 500:
            break
    diktaty = nacitaj_diktaty([h["id"] for h in polozky])
    for h in polozky:
        h["diktaty"] = diktaty.get(h["id"], [])

elif typ == "emaily":
    stav = param("stav", "zaradene")
    ulohy = {}
    for r in sql("""select email, count(*) as n from `tabUloha` where ifnull(email, '') != '' group by email"""):
        ulohy[r.email] = int(r.n or 0)
    if stav == "nezaradene":
        kde = "and c.prehlad_stav = 'Nezaradený'"
    elif stav == "skryte":
        kde = "and c.prehlad_stav = 'Skrytý'"
    else:
        kde = "and ifnull(c.prehlad_stav, '') not in ('Nezaradený', 'Skrytý')"
    if od:
        kde = kde + " and date(c.communication_date) >= %(od)s"
    if do:
        kde = kde + " and date(c.communication_date) <= %(do)s"
    for e in nacitaj_emaily(kde, {"od": od, "do": do}, 2000):
        if stav == "zaradene" and not e["firma"]:
            continue
        if klient and e["firma"] != klient:
            continue
        e["klient_nazov"] = nazov_firmy(e["firma"])
        e["navrh_nazov"] = nazov_firmy(e["navrh"])
        e["ulohy"] = ulohy.get(e["id"], 0)
        polozky.append(e)
        if len(polozky) >= 500:
            break

else:
    frappe.throw("Neznámy zoznam: " + typ)

frappe.response["message"] = {"typ": typ, "polozky": polozky}
