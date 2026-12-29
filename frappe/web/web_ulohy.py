# API: web_ulohy – úlohy
#
#   akcia=zoznam  stav (prázdne = všetky), klient, riesitel („-“ = na rozdelenie), od, do (dátum vytvorenia)
#   akcia=detail  id
#   akcia=vytvor  nazov, popis, klient, riesitel, termin, email | hovor (nepovinný zdroj)
#   akcia=uprav   id + ktorékoľvek z: nazov, popis, klient, riesitel, termin (len aktívna úloha)
#   akcia=stav    id, stav = Aktívna | Dokončená | Zrušená (zrušiť sa dá, len kým na úlohe nie je zapísaný čas)
#   akcia=zmaz    id (len úloha bez zapísaného času; vedenie, kto ju vytvoril, alebo kto ju rieši)
#
# Každý poradca vidí všetky úlohy a môže ich vytvoriť či prideliť komukoľvek.

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py
# @vloz _ulohy.py

akcia = param("akcia", "zoznam")


def over_klienta(k):
    if k and k not in FIRMY:
        frappe.throw("Vybraný klient neexistuje.")
    return k


def over_riesitela(p):
    if p in ("-", ""):
        return ""
    if p not in PORADCOVIA:
        frappe.throw("Vybraný poradca neexistuje.")
    return p


def over_nazov(n):
    n = " ".join(n.split())[:140]
    if not n:
        frappe.throw("Napíšte, čo treba urobiť.")
    return n


if akcia == "zoznam":
    kde = "1 = 1"
    if param("stav"):
        if param("stav") not in STAVY:
            frappe.throw("Neznámy stav úlohy: " + param("stav"))
        kde = kde + " and u.stav = %(stav)s"
    if param("klient"):
        kde = kde + " and u.firma = %(klient)s"
    if param("riesitel") == "-":
        kde = kde + " and ifnull(u.riesitel, '') = ''"
    elif param("riesitel"):
        kde = kde + " and u.riesitel = %(riesitel)s"
    if param("od"):
        kde = kde + " and date(u.creation) >= %(od)s"
    if param("do"):
        kde = kde + " and date(u.creation) <= %(do)s"
    vysledok = {
        "ulohy": nacitaj_ulohy(kde, {
            "stav": param("stav"), "klient": param("klient"), "riesitel": param("riesitel"),
            "od": param_datum("od"), "do": param_datum("do"),
        }),
    }

elif akcia == "detail":
    vysledok = jedna_uloha(param("id"))
    stary = frappe.db.get_value("Uloha", vysledok["id"], "stary_zaznam")
    vysledok["zapisy"] = zapisy_casu("uloha in %(u)s", {"u": tuple([vysledok["id"]] + ([stary] if stary else []))})

elif akcia == "vytvor":
    klient = over_klienta(param("klient"))
    email = param("email")
    hovor = param("hovor")
    if email:
        if not sql("""select name from `tabCommunication` where name = %(m)s and communication_medium = 'Email'""", {"m": email}):
            frappe.throw("E-mail neexistuje.")
        klient = klient or firma_mailu(email) or ""
    elif hovor and not frappe.db.exists("Dennik hovorov", hovor):
        frappe.throw("Hovor neexistuje.")
    d = frappe.get_doc({
        "doctype": "Uloha",
        "nazov": over_nazov(param("nazov")),
        "popis": param("popis")[:8000],
        "stav": "Aktívna",
        "firma": klient,
        "riesitel": over_riesitela(param("riesitel")),
        "termin": param_datum("termin"),
        "email": email,
        "hovor": "" if email else hovor,
        "vytvoril": JA["email"],
        "vytvoril_meno": JA["meno"] + (" cez Claude" if CEZ_CLAUDE else ""),
    })
    d.insert(ignore_permissions=True)
    vysledok = jedna_uloha(d.name)

elif akcia == "uprav":
    uid = param("id")
    u = jedna_uloha(uid)
    if u["stav"] != "Aktívna":
        frappe.throw("Upraviť sa dá len aktívna úloha.")
    zmeny = {}
    if "nazov" in frappe.form_dict:
        zmeny["nazov"] = over_nazov(param("nazov"))
    if "popis" in frappe.form_dict:
        zmeny["popis"] = param("popis")[:8000]
    if "klient" in frappe.form_dict:
        klient = over_klienta(param("klient"))
        if klient != u["firma"] and u["zdroj"] and u["zdroj"]["typ"] == "email" and firma_mailu(u["zdroj"]["id"]):
            frappe.throw("Klient úlohy sa riadi e-mailom, z ktorého vznikla. Zmeňte ho pri e-maile.")
        zmeny["firma"] = klient
    if "riesitel" in frappe.form_dict:
        zmeny["riesitel"] = over_riesitela(param("riesitel"))
    if "termin" in frappe.form_dict:
        zmeny["termin"] = param_datum("termin")
    if zmeny:
        frappe.db.set_value("Uloha", uid, zmeny)
    vysledok = jedna_uloha(uid)

elif akcia == "stav":
    vysledok = zmen_stav_ulohy(param("id"), param("stav"))

elif akcia == "zmaz":
    u = jedna_uloha(param("id"))
    if u["minuty"] > 0:
        frappe.throw("Na úlohe je zapísaný čas (" + trvanie_text(u["minuty"]) + "), preto sa nedá zmazať. Dá sa len dokončiť.")
    vytvoril = frappe.db.get_value("Uloha", u["id"], "vytvoril")
    if not JA["vedenie"] and vytvoril != JA["email"] and not (JA["poradca"] and u["riesitel"] == JA["poradca"]):
        frappe.throw("Zmazať môžete len úlohu, ktorú ste vytvorili alebo riešite. Ostatné zmaže vedenie.")
    # Frappe si zmazaný záznam odloží do Deleted Document, odkiaľ ho správca vie obnoviť.
    frappe.delete_doc("Uloha", u["id"], ignore_permissions=True)
    vysledok = {"zmazane": u["id"], "nazov": u["nazov"]}

else:
    frappe.throw("Neznáma akcia: " + akcia)

frappe.response["message"] = vysledok
