# API: web_vykazy – výkazy času
#
#   akcia=zoznam    od, do, poradca, klient  → zápisy času + hovory s klientmi (ich čas sa ráta sám)
#   akcia=moznosti  klient                   → na čom sa dalo pracovať (aktívne úlohy, e-maily, hovory klienta)
#   akcia=zapis     minuty, datum, popis, klient, uloha | email | hovor, poradca (len vedenie), hotova = 1 (úlohu aj dokončí)
#   akcia=uprav     id + ktorékoľvek z: minuty, datum, popis, a nová práca (uloha | email | hovor | klient)
#   akcia=zmaz      id
#
# Každý vidí čas všetkých. Poradca zapisuje svoj, vedenie aj za iného. Čas sa dá zapísať len na aktívnu úlohu.

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py
# @vloz _ulohy.py

akcia = param("akcia", "zoznam")


def over_minuty():
    m = frappe.utils.cint(param("minuty"))
    if m < 1 or m > 720:
        frappe.throw("Čas musí byť od 1 minúty do 12 hodín.")
    return m


def over_datum():
    dnes = frappe.utils.getdate(frappe.utils.nowdate())
    d = param_datum("datum", dnes)
    if d > dnes or frappe.utils.date_diff(dnes, d) > 366:
        frappe.throw("Dátum musí byť za posledný rok a nie v budúcnosti.")
    return d


def over_pracu():
    """Na čom sa pracovalo (úloha, e-mail, hovor alebo len klient) → polia zápisu."""
    klient = param("klient")
    uloha = param("uloha")
    email = param("email")
    hovor = param("hovor")
    if uloha:
        u = jedna_uloha(uloha)
        if u["stav"] != "Aktívna":
            frappe.throw("Čas sa dá zapísať len na aktívnu úlohu. Táto je " + u["stav"].lower() + ".")
        klient = u["firma"]
    elif email:
        klient = firma_mailu(email)
        if not klient:
            frappe.throw("E-mail zatiaľ nepatrí žiadnemu klientovi. Najprv ho zaraďte.")
    elif hovor:
        h = nacitaj_hovory("where name = %(h)s", {"h": hovor}, 1)
        if not h:
            frappe.throw("Hovor neexistuje alebo v ňom nebol klient.")
        klient = klient if klient in h[0]["firmy"] else h[0]["firma"]
    if not uloha and klient not in FIRMY:
        frappe.throw("Vyberte klienta.")
    return {"firma": klient, "uloha": uloha, "email": None if uloha else (email or None), "hovor": None if uloha or email else (hovor or None)}


def moj_zapis(vid, co):
    z = frappe.db.get_value("Vykaz casu", vid, ["poradca", "zapisal"], as_dict=True) if vid else None
    if not z:
        frappe.throw("Zápis neexistuje.", frappe.DoesNotExistError)
    if not (JA["poradca"] and z.poradca == JA["poradca"]) and z.zapisal != JA["email"]:
        frappe.throw(co + " môžete len svoj zápis alebo ten, ktorý ste zapísali vy.")
    return z


if akcia == "zoznam":
    dnes = frappe.utils.getdate(frappe.utils.nowdate())
    od = param_datum("od", frappe.utils.get_first_day(dnes))
    do = param_datum("do", frappe.utils.get_last_day(dnes))
    if od > do or frappe.utils.date_diff(do, od) > 800:
        frappe.throw("Obdobie musí mať najviac 2 roky.")
    poradca = param("poradca")
    klient = param("klient")

    zapisy = []
    for v in sql(
        """select v.name, v.poradca, v.datum, v.minuty, v.klient, v.firma, v.uloha, v.email, v.hovor, v.popis, v.creation,
                  v.zapisal, v.zapisal_meno, u.name as uloha_id, u.nazov as uloha_nazov, u.firma as uloha_firma,
                  e.subject as email_predmet, h.ai_zhrnutie, h.ai_stav,
                  coalesce(timestamp(h.zaciatok_datum, h.zaciatok_cas), h.creation) as hovor_datum
           from `tabVykaz casu` v
           left join `tabUloha` u on ifnull(v.uloha, '') != '' and (u.name = v.uloha or u.stary_zaznam = v.uloha)
           left join `tabCommunication` e on e.name = v.email
           left join `tabDennik hovorov` h on h.name = v.hovor
           where v.datum between %(od)s and %(do)s and (%(p)s = '' or v.poradca = %(p)s)
           order by v.datum desc, v.creation desc limit 5000""",
        {"od": od, "do": do, "p": poradca},
    ):
        fid = v.uloha_firma if v.uloha_id else (v.firma or FIRMA_KLIENTA.get(v.klient or ""))
        fid = fid if fid in FIRMY else ""
        if klient and fid != klient:
            continue
        ciel = None
        if v.uloha:
            ciel = {"typ": "uloha", "id": v.uloha_id or "", "nazov": v.uloha_nazov or "Úloha"}
        elif v.email:
            ciel = {"typ": "email", "id": v.email, "nazov": v.email_predmet or ""}
        elif v.hovor:
            ciel = {"typ": "hovor", "id": v.hovor, "nazov": tema_zo_zhrnutia(v.ai_zhrnutie) if v.ai_stav == "Hotové" else "", "datum": cas(v.hovor_datum)}
        zapisy.append({
            "id": v.name,
            "poradca": v.poradca,
            "poradca_meno": PORADCOVIA.get(v.poradca, v.poradca),
            "datum": str(v.datum),
            "minuty": int(v.minuty or 0),
            "klient": fid,
            "klient_nazov": nazov_firmy(fid),
            "ciel": ciel,
            "popis": v.popis or "",
            "zapisane": cas(v.creation),
            # Kto zápis urobil, ak to nebol samotný poradca (napr. vedenie za neho).
            "zapisal": v.zapisal_meno if v.zapisal and PORADCA_EMAILU.get(v.zapisal) != v.poradca else "",
            "moze_zmazat": bool(JA["poradca"] and v.poradca == JA["poradca"]) or bool(v.zapisal and v.zapisal == JA["email"]),
        })

    hovory = []
    for h in nacitaj_hovory(
        """where date(coalesce(timestamp(zaciatok_datum, zaciatok_cas), creation)) between %(od)s and %(do)s and trvanie_s > 0""",
        {"od": od, "do": do},
        10000,
    ):
        if klient and klient not in h["firmy"]:
            continue
        for p in h["poradcovia"]:
            if poradca and p != poradca:
                continue
            hovory.append({
                "id": h["id"], "poradca": p, "poradca_meno": PORADCOVIA.get(p, p), "datum": h["datum"], "sekundy": h["sekundy"],
                "klient": klient or h["firma"], "klient_nazov": nazov_firmy(klient or h["firma"]), "tema": h["tema"],
            })
    vysledok = {"od": str(od), "do": str(do), "poradca": poradca, "klient": klient, "zapisy": zapisy, "hovory": hovory}

elif akcia == "moznosti":
    klient = param("klient")
    if klient not in FIRMY:
        frappe.throw("Vyberte klienta.")
    osoby = tuple([k for k, f in FIRMA_KLIENTA.items() if f == klient] or ["-"])
    emaily_osob = tuple([e for e, f in FIRMA_EMAILU.items() if f == klient] or ["-"])
    vysledok = {
        "ulohy": [{"id": u["id"], "nazov": u["nazov"]} for u in nacitaj_ulohy("u.firma = %(k)s and u.stav = 'Aktívna'", {"k": klient}, 200)],
        "emaily": [
            {"id": e["id"], "nazov": e["predmet"], "datum": e["datum"]}
            for e in nacitaj_emaily(
                """and ifnull(c.prehlad_stav, '') != 'Skrytý' and c.name in (select parent from `tabCommunication Link` where parenttype = 'Communication'
                   and ((link_doctype = 'Firma' and link_name = %(k)s) or (link_doctype = 'Klient' and link_name in %(o)s)))""",
                {"k": klient, "o": osoby}, 40, 1,
            )
            if e["firma"] == klient
        ],
        "hovory": [
            {"id": h["id"], "nazov": h["tema"], "datum": h["datum"]}
            for h in nacitaj_hovory(
                """where klient in %(o)s or name in (select parent from `tabUcastnik hovoru` where parenttype = 'Dennik hovorov' and lower(trim(email)) in %(e)s)""",
                {"o": osoby, "e": emaily_osob}, 40,
            )
        ],
    }

elif akcia == "zapis":
    za_koho = param("poradca") or JA["poradca"] or ""
    if not za_koho:
        frappe.throw("Vyberte poradcu, za ktorého čas zapisujete.")
    if za_koho not in PORADCOVIA:
        frappe.throw("Vybraný poradca neexistuje.")
    if za_koho != JA["poradca"] and not JA["vedenie"]:
        frappe.throw("Zapisovať môžete len svoj čas.")
    minuty = over_minuty()
    datum = over_datum()
    praca = over_pracu()
    uloha = praca["uloha"]

    d = frappe.get_doc({
        "doctype": "Vykaz casu",
        "poradca": za_koho,
        "datum": datum,
        "minuty": minuty,
        "firma": praca["firma"],
        "uloha": uloha,
        "email": praca["email"],
        "hovor": praca["hovor"],
        "popis": param("popis")[:1000],
        "zapisal": JA["email"],
        "zapisal_meno": JA["meno"],
    })
    d.insert(ignore_permissions=True)
    if uloha and param("hotova") in ("1", "true", "True"):
        zmen_stav_ulohy(uloha, "Dokončená")
    vysledok = {"id": d.name}

elif akcia == "uprav":
    vid = param("id")
    moj_zapis(vid, "Upraviť")
    zmeny = {}
    if "minuty" in frappe.form_dict:
        zmeny["minuty"] = over_minuty()
    if param("datum"):
        zmeny["datum"] = over_datum()
    if "popis" in frappe.form_dict:
        zmeny["popis"] = param("popis")[:1000]
    if param("uloha") or param("email") or param("hovor") or param("klient"):
        zmeny.update(over_pracu())
    if zmeny:
        frappe.db.set_value("Vykaz casu", vid, zmeny)
    vysledok = {"id": vid}

elif akcia == "zmaz":
    vid = param("id")
    moj_zapis(vid, "Zmazať")
    frappe.delete_doc("Vykaz casu", vid, ignore_permissions=True)
    vysledok = {"zmazane": vid}

else:
    frappe.throw("Neznáma akcia: " + akcia)

frappe.response["message"] = vysledok
