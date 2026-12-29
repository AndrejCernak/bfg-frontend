# API: web_email – jeden e-mail a jeho zaradenie ku klientovi
#
#   akcia=detail  id
#   akcia=prirad  id, klient, zapamatat = "" | "adresa" | "domena"
#   akcia=skry    id   (nepatrí žiadnemu klientovi, napr. reklama)
#   akcia=obnov   id   (vráti skrytý medzi nezaradené)

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py
# @vloz _ulohy.py
# @vloz _zaradenie.py

akcia = param("akcia", "detail")
mid = param("id")
if not mid or not sql("""select name from `tabCommunication` where name = %(m)s and communication_medium = 'Email' and (sent_or_received = 'Received' or ifnull(prehlad_stav, '') != '')""", {"m": mid}):
    frappe.throw("E-mail neexistuje.", frappe.DoesNotExistError)


def adresa_mailu():
    e = emaily_z(frappe.db.get_value("Communication", mid, "sender"))
    return e[0] if e else ""


if akcia == "detail":
    e = nacitaj_emaily("and c.name = %(m)s", {"m": mid}, 1, 60000)[0]
    e["klient_nazov"] = nazov_firmy(e["firma"])
    e["navrh_nazov"] = nazov_firmy(e["navrh"])
    adresa = adresa_mailu()
    domena = adresa.split("@")[-1] if adresa else ""
    e["adresa"] = adresa
    # Naučiť sa dá len to, čo ešte nikomu nepatrí a jednoznačne určuje firmu.
    znama = firma_podla_adresy(adresa)[0] if adresa else None
    e["zapamatat_adresu"] = bool(adresa) and adresa not in PORADCA_EMAILU and not znama
    e["zapamatat_domenu"] = domena if domena and domena not in VEREJNE_DOMENY and adresa not in PORADCA_EMAILU and not znama else ""
    e["ulohy"] = nacitaj_ulohy("u.email = %(m)s", {"m": mid})
    e["zapisy"] = zapisy_casu("email = %(m)s", {"m": mid})
    vysledok = e

elif akcia == "prirad":
    klient = param("klient")
    if klient not in FIRMY:
        frappe.throw("Vyberte klienta.")
    zapamatat = param("zapamatat")
    zaradene = 0
    adresa = adresa_mailu()
    if zapamatat in ("adresa", "domena") and adresa and adresa not in PORADCA_EMAILU and not firma_podla_adresy(adresa)[0]:
        typ = "E-mail" if zapamatat == "adresa" else "Doména"
        hodnota = adresa if zapamatat == "adresa" else adresa.split("@")[-1]
        if typ == "Doména" and hodnota in VEREJNE_DOMENY:
            frappe.throw("Doménu " + hodnota + " používajú rôzni ľudia. Zapamätajte radšej presnú adresu.")
        d = frappe.get_doc("Firma", klient)
        d.append("identifikatory", {"typ": typ, "hodnota": hodnota})
        d.save(ignore_permissions=True)
        IDENTIFIKATORY.append(_dict({"firma": klient, "typ": typ, "hodnota": hodnota}))
    zarad_mail(mid, klient, "Ručne: " + JA["meno"])
    if zapamatat in ("adresa", "domena"):
        zaradene = zarad_cakajuce(mid)
    vysledok = {"id": mid, "klient": klient, "klient_nazov": nazov_firmy(klient), "zaradene": zaradene}

elif akcia == "skry" or akcia == "obnov":
    e = nacitaj_emaily("and c.name = %(m)s", {"m": mid}, 1, 1)[0]
    if e["firma"]:
        frappe.throw("E-mail už patrí klientovi, skryť sa dá len nezaradený.")
    if akcia == "skry" and sql("""select name from `tabUloha` where email = %(m)s and stav = 'Aktívna' limit 1""", {"m": mid}):
        frappe.throw("Z e-mailu je aktívna úloha. Najprv ju dokončite alebo zrušte.")
    frappe.db.set_value("Communication", mid, "prehlad_stav", "Skrytý" if akcia == "skry" else "Nezaradený")
    vysledok = {"id": mid}

else:
    frappe.throw("Neznáma akcia: " + akcia)

frappe.response["message"] = vysledok
