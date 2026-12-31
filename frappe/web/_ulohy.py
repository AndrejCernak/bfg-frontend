# ---- Úlohy (vkladá nasad.py) ----

STAVY = ["Aktívna", "Dokončená", "Zrušená"]


def minuty_uloh(ids=None):
    """Zapísaný čas na úlohách: {id úlohy: minúty}."""
    out = {}
    kde = "ifnull(uloha, '') != ''"
    if ids is not None:
        if not ids:
            return out
        kde = "uloha in %(u)s"
    for r in sql("""select uloha, sum(minuty) as m from `tabVykaz casu` where """ + kde + """ group by uloha""", {"u": tuple(ids or ["-"])}):
        out[r.uloha] = int(r.m or 0)
    return out


def nacitaj_ulohy(kde="1 = 1", parametre=None, limit=1000):
    riadky = sql(
        """select u.*, e.subject as email_predmet, e.communication_date as email_datum, h.ai_stav, h.ai_zhrnutie,
                  coalesce(timestamp(h.zaciatok_datum, h.zaciatok_cas), h.creation) as hovor_datum
           from `tabUloha` u
           left join `tabCommunication` e on e.name = u.email
           left join `tabDennik hovorov` h on h.name = u.hovor
           where """ + kde + """ order by u.creation desc limit """ + str(int(limit)),
        parametre,
    )
    # Zápisy času môžu ukazovať aj na pôvodný záznam úlohy (spred presunu z Trella).
    hladane = [r.name for r in riadky] + [r.stary_zaznam for r in riadky if r.stary_zaznam]
    minuty = minuty_uloh(hladane)
    firmy_hovoru = {}
    hovory = tuple([r.hovor for r in riadky if r.hovor])
    if hovory:
        for h in nacitaj_hovory("where name in %(h)s", {"h": hovory}, len(hovory)):
            firmy_hovoru[h["id"]] = h["firmy"]
    out = []
    for r in riadky:
        zdroj = None
        if r.hovor:
            # Pri ktorom klientovi sa hovor nájde. Prázdne = hovor medzi poradcami, aj keď úloha z neho klienta má.
            firmy = firmy_hovoru.get(r.hovor, [])
            klient = r.firma if r.firma in firmy else (firmy[0] if firmy else "")
            zdroj = {"typ": "hovor", "klient": klient, "id": r.hovor, "nazov": tema_zo_zhrnutia(r.ai_zhrnutie) if r.ai_stav == "Hotové" else "", "datum": cas(r.hovor_datum)}
        elif r.email:
            zdroj = {"typ": "email", "id": r.email, "nazov": r.email_predmet or "", "datum": cas(r.email_datum)}
        out.append({
            "id": r.name,
            "nazov": r.nazov or "",
            "popis": r.popis or "",
            "stav": r.stav or "Aktívna",
            "firma": r.firma if r.firma in FIRMY else "",
            "firma_nazov": nazov_firmy(r.firma),
            "riesitel": r.riesitel if r.riesitel in PORADCOVIA else "",
            "riesitel_meno": PORADCOVIA.get(r.riesitel or "", ""),
            "termin": str(r.termin) if r.termin else "",
            "vytvorena": cas(r.creation),
            "vytvoril": r.vytvoril_meno or "",
            "uzavreta": cas(r.uzavreta),
            "uzavrel": r.uzavrel_meno or "",
            "zdroj": zdroj,
            "minuty": minuty.get(r.name, 0) + (minuty.get(r.stary_zaznam, 0) if r.stary_zaznam else 0),
        })
    return out


def jedna_uloha(uid):
    u = nacitaj_ulohy("u.name = %(id)s", {"id": uid}, 1) if uid else []
    if not u:
        frappe.throw("Úloha neexistuje.", frappe.DoesNotExistError)
    return u[0]


def zapisy_casu(kde, parametre):
    """Kto a koľko času zapísal (na úlohe, e-maile alebo hovore)."""
    return [
        {"id": v.name, "poradca_meno": PORADCOVIA.get(v.poradca, v.poradca), "datum": str(v.datum), "minuty": int(v.minuty or 0), "popis": v.popis or ""}
        for v in sql("""select name, poradca, datum, minuty, popis from `tabVykaz casu` where """ + kde + """ order by datum desc, creation desc limit 200""", parametre)
    ]


def zmen_stav_ulohy(uid, stav):
    u = jedna_uloha(uid)
    if stav not in STAVY:
        frappe.throw("Neznámy stav úlohy: " + stav)
    if u["stav"] == stav:
        return u
    if stav == "Zrušená":
        if u["stav"] != "Aktívna":
            frappe.throw("Zrušiť sa dá len aktívna úloha.")
        if u["minuty"] > 0:
            frappe.throw("Na úlohe je zapísaný čas (" + trvanie_text(u["minuty"]) + "), preto sa nedá zrušiť. Dá sa len dokončiť.")
    if stav == "Dokončená" and u["stav"] != "Aktívna":
        frappe.throw("Dokončiť sa dá len aktívna úloha.")
    otvorena = stav == "Aktívna"
    frappe.db.set_value("Uloha", uid, {
        "stav": stav,
        "uzavreta": None if otvorena else frappe.utils.now(),
        "uzavrel": "" if otvorena else JA["email"],
        "uzavrel_meno": "" if otvorena else JA["meno"],
    })
    return jedna_uloha(uid)
