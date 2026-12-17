# Server Script „Prehľad klientov – výkazy“
# Typ: API · API Method: prehlad_vykazy
#
#   GET  ?akcia=ja                                   → kto je prihlásený (meno, poradca, vedenie; vedeniu aj zoznam poradcov)
#   GET  ?akcia=zoznam&od=YYYY-MM-DD&do=…&poradca=…&klient=…
#                                                    → zápisy času + hovory s klientmi (čas z hovoru sa ráta sám)
#   GET  ?akcia=moznosti                             → klienti a ich úlohy, e-maily a hovory pre formulár
#   POST akcia=zapis  klient, datum, minuty, popis, uloha | email | hovor, poradca (len vedenie)
#   POST akcia=zmaz   id
#
# Vedenie (rola „Prehľad klientov“ alebo System Manager) vidí čas všetkých poradcov a môže ho zapísať
# za ktoréhokoľvek poradcu (napr. keď poradca nahlási čas ústne). Zmazať môže to, čo samo zapísalo.
# Poradca (rola „Poradca – web“; e-mail účtu = e-mail v doctype Poradca) vidí a zapisuje len svoj čas.
# Zápisy sú v doctype „Vykaz casu“ (poradca, datum, minuty, klient, uloha, email, hovor, popis).

VEDENIE = ["Prehľad klientov", "System Manager"]
POUZIVATEL = frappe.session.user
roly = [r[0] for r in frappe.db.sql("""select role from `tabHas Role` where parenttype = 'User' and parent = %(u)s""", {"u": POUZIVATEL})]
vedenie = any(r in roly for r in VEDENIE)
if not vedenie and "Poradca – web" not in roly:
    frappe.throw("Na výkazy času chýba rola Poradca – web alebo Prehľad klientov.", frappe.PermissionError)

ja = None
for p in frappe.db.sql(
    """select name, meno from `tabPoradca` where lower(trim(email)) = %(e)s limit 1""",
    {"e": str(POUZIVATEL or "").strip().lower()},
    as_dict=True,
):
    ja = {"id": p.name, "meno": p.meno or p.name}


def cas(x):
    return str(x)[:19] if x else None


def tema_zo_zhrnutia(text):
    for riadok in str(text or "").split("\n"):
        r = riadok.strip()
        if r.lower().startswith("téma:") or r.lower().startswith("tema:"):
            return r.split(":", 1)[1].strip().rstrip(".")
    return ""


def nazov_ulohy(predmet):
    p = str(predmet or "")
    return p.split(":", 1)[1].strip() if p.startswith("Úloha:") else p


def datum_param(meno, predvolene):
    s = str(frappe.form_dict.get(meno) or "").strip()
    if not s:
        return predvolene
    try:
        return frappe.utils.getdate(s)
    except Exception:
        frappe.throw("Neplatný dátum: " + s)


def klient_ma_zaznam(klient, typ, zaznam):
    """Patrí úloha, e-mail alebo hovor danému klientovi?"""
    if typ == "hovor":
        email = frappe.db.get_value("Klient", klient, "email") or "-bez-emailu-"
        return bool(frappe.db.sql(
            """select name from `tabDennik hovorov` d where d.name = %(h)s and (d.klient = %(k)s
               or d.name in (select parent from `tabUcastnik hovoru` where parenttype = 'Dennik hovorov' and lower(trim(email)) = %(e)s))""",
            {"h": zaznam, "k": klient, "e": email.strip().lower()},
        ))
    medium = "Email" if typ == "email" else "Other"
    return bool(frappe.db.sql(
        """select c.name from `tabCommunication` c
           join `tabCommunication Link` l on l.parent = c.name and l.parenttype = 'Communication'
           where c.name = %(c)s and c.communication_medium = %(m)s and l.link_doctype = 'Klient' and l.link_name = %(k)s""",
        {"c": zaznam, "m": medium, "k": klient},
    ))


klienti = {}
podla_emailu = {}
for k in frappe.db.sql("""select name, email from `tabKlient` where name != 'admin'""", as_dict=True):
    klienti[k.name] = k.name
    if k.email:
        podla_emailu[k.email.strip().lower()] = k.name

akcia = str(frappe.form_dict.get("akcia") or "ja").strip()
vysledok = None

if akcia == "ja":
    meno = frappe.db.get_value("User", POUZIVATEL, "full_name") or POUZIVATEL
    vysledok = {"meno": ja["meno"] if ja else meno, "poradca": ja["id"] if ja else None, "vedenie": vedenie}
    if vedenie:
        vysledok["poradcovia"] = [
            {"id": p.name, "meno": p.meno or p.name}
            for p in sorted(frappe.db.sql("""select name, meno from `tabPoradca`""", as_dict=True), key=lambda x: (x.meno or x.name).lower())
        ]

elif akcia == "zoznam":
    dnes = frappe.utils.getdate(frappe.utils.nowdate())
    od = datum_param("od", frappe.utils.get_first_day(dnes))
    do = datum_param("do", frappe.utils.get_last_day(dnes))
    if od > do or frappe.utils.date_diff(do, od) > 400:
        frappe.throw("Obdobie musí mať najviac 400 dní.")

    poradca = str(frappe.form_dict.get("poradca") or "").strip()
    if not vedenie:
        poradca = ja["id"] if ja else "-nikto-"
    klient = str(frappe.form_dict.get("klient") or "").strip()

    poradcovia = {}
    poradca_podla_emailu = {}
    email_poradcu = {}
    for p in frappe.db.sql("""select name, meno, email from `tabPoradca`""", as_dict=True):
        poradcovia[p.name] = p.meno or p.name
        if p.email:
            poradca_podla_emailu[p.email.strip().lower()] = p.name
            email_poradcu[p.name] = p.email.strip().lower()

    podmienky = "v.datum between %(od)s and %(do)s"
    if poradca:
        podmienky = podmienky + " and v.poradca = %(p)s"
    if klient:
        podmienky = podmienky + " and v.klient = %(k)s"
    zapisy = []
    for v in frappe.db.sql(
        """select v.name, v.poradca, v.datum, v.minuty, v.klient, v.uloha, v.email, v.hovor, v.popis, v.creation, v.owner,
                  coalesce(nullif(o.full_name, ''), v.owner) as owner_meno,
                  u.subject as uloha_predmet, u.content as uloha_obsah, e.subject as email_predmet,
                  h.ai_zhrnutie as hovor_zhrnutie, h.ai_stav as hovor_stav,
                  coalesce(timestamp(h.zaciatok_datum, h.zaciatok_cas), h.creation) as hovor_datum
           from `tabVykaz casu` v
           left join `tabCommunication` u on u.name = v.uloha
           left join `tabCommunication` e on e.name = v.email
           left join `tabDennik hovorov` h on h.name = v.hovor
           left join `tabUser` o on o.name = v.owner
           where """ + podmienky + """
           order by v.datum desc, v.creation desc limit 3000""",
        {"od": od, "do": do, "p": poradca, "k": klient},
        as_dict=True,
    ):
        ciel = None
        if v.uloha:
            ciel = {"typ": "uloha", "id": v.uloha, "nazov": nazov_ulohy(v.uloha_predmet), "obsah": v.uloha_obsah or ""}
        elif v.email:
            ciel = {"typ": "email", "id": v.email, "nazov": v.email_predmet or ""}
        elif v.hovor:
            ciel = {"typ": "hovor", "id": v.hovor, "nazov": tema_zo_zhrnutia(v.hovor_zhrnutie) if v.hovor_stav == "Hotové" else "", "datum": cas(v.hovor_datum)}
        zapisy.append({
            "id": v.name,
            "poradca": v.poradca,
            "poradca_meno": poradcovia.get(v.poradca, v.poradca),
            "datum": str(v.datum),
            "minuty": int(v.minuty or 0),
            "klient": v.klient or "",
            "ciel": ciel,
            "popis": v.popis or "",
            "zapisane": cas(v.creation),
            # Kto zápis urobil, ak to nebol samotný poradca (napr. vedenie za neho).
            "zapisal": v.owner_meno if str(v.owner or "").strip().lower() != email_poradcu.get(v.poradca, "") else "",
            "moze_zmazat": bool(ja and v.poradca == ja["id"]) or "System Manager" in roly or (vedenie and v.owner == POUZIVATEL),
        })

    # Hovory s klientmi: čas sa ráta sám každému poradcovi, ktorý bol v hovore.
    hovory = []
    zoznam = frappe.db.sql(
        """select name, klient, poradca, poradca2, trvanie_s, ai_stav, ai_zhrnutie,
                  coalesce(timestamp(zaciatok_datum, zaciatok_cas), creation) as zaciatok
           from `tabDennik hovorov`
           where date(coalesce(timestamp(zaciatok_datum, zaciatok_cas), creation)) between %(od)s and %(do)s
             and trvanie_s > 0
           order by zaciatok desc limit 3000""",
        {"od": od, "do": do},
        as_dict=True,
    )
    ucastnici = {}
    if zoznam:
        for u in frappe.db.sql(
            """select parent, lower(trim(email)) as email from `tabUcastnik hovoru`
               where parenttype = 'Dennik hovorov' and parent in %(h)s order by idx""",
            {"h": tuple([h.name for h in zoznam])},
            as_dict=True,
        ):
            ucastnici[u.parent] = ucastnici.get(u.parent, []) + [u.email]
    for h in zoznam:
        kid = h.klient if klienti.get(h.klient or "") else None
        if not kid:
            for e in ucastnici.get(h.name, []):
                if podla_emailu.get(e):
                    kid = podla_emailu.get(e)
                    break
        if not kid or (klient and kid != klient):
            continue
        v_hovore = []
        for p in [h.poradca, h.poradca2] + [poradca_podla_emailu.get(e) for e in ucastnici.get(h.name, [])]:
            if p and p not in v_hovore:
                v_hovore.append(p)
        for p in v_hovore:
            if poradca and p != poradca:
                continue
            hovory.append({
                "id": h.name,
                "poradca": p,
                "poradca_meno": poradcovia.get(p, p),
                "datum": cas(h.zaciatok),
                "sekundy": int(h.trvanie_s or 0),
                "klient": kid,
                "tema": tema_zo_zhrnutia(h.ai_zhrnutie) if h.ai_stav == "Hotové" else "",
            })

    vysledok = {
        "od": str(od),
        "do": str(do),
        "poradca": poradca,
        "klient": klient,
        "poradcovia": [{"id": k, "meno": m} for k, m in sorted(poradcovia.items(), key=lambda x: x[1].lower())] if vedenie else [],
        "zapisy": zapisy,
        "hovory": hovory,
    }

elif akcia == "moznosti":
    poradcovia_klienta = {}
    for r in frappe.db.sql(
        """select parent, uzivatel_link from `tabPoradca Klienta`
           where parenttype = 'Klient' and typ_uzivatela = 'Poradca' and ifnull(uzivatel_link, '') != ''""",
        as_dict=True,
    ):
        poradcovia_klienta[r.parent] = poradcovia_klienta.get(r.parent, []) + [r.uzivatel_link]
    zoznam = {}
    for kid in klienti:
        pk = poradcovia_klienta.get(kid, [])
        zoznam[kid] = {"id": kid, "moj": bool(ja and ja["id"] in pk), "poradcovia": pk, "ulohy": [], "emaily": [], "hovory": []}

    for c in frappe.db.sql(
        """select c.name, c.subject, c.communication_medium as medium, c.communication_date as datum, l.link_name as klient
           from `tabCommunication` c
           join `tabCommunication Link` l on l.parent = c.name and l.parenttype = 'Communication' and l.link_doctype = 'Klient'
           where (c.communication_medium = 'Email' or (c.communication_medium = 'Other' and c.subject like %(uloha)s))
           order by c.communication_date desc limit 2000""",
        {"uloha": "Úloha:%"},
        as_dict=True,
    ):
        k = zoznam.get(c.klient)
        if not k:
            continue
        if c.medium == "Email" and len(k["emaily"]) < 40:
            k["emaily"].append({"id": c.name, "nazov": c.subject or "", "datum": cas(c.datum)})
        elif c.medium == "Other" and len(k["ulohy"]) < 40:
            k["ulohy"].append({"id": c.name, "nazov": nazov_ulohy(c.subject), "datum": cas(c.datum)})

    hovory = frappe.db.sql(
        """select name, klient, ai_stav, ai_zhrnutie, coalesce(timestamp(zaciatok_datum, zaciatok_cas), creation) as zaciatok
           from `tabDennik hovorov` order by zaciatok desc limit 1000""",
        as_dict=True,
    )
    klient_ucastnik = {}
    bez = [h.name for h in hovory if not klienti.get(h.klient or "")]
    if bez:
        for u in frappe.db.sql(
            """select parent, lower(trim(email)) as email from `tabUcastnik hovoru`
               where parenttype = 'Dennik hovorov' and parent in %(h)s""",
            {"h": tuple(bez)},
            as_dict=True,
        ):
            if podla_emailu.get(u.email):
                klient_ucastnik[u.parent] = podla_emailu.get(u.email)
    for h in hovory:
        k = zoznam.get(h.klient if klienti.get(h.klient or "") else klient_ucastnik.get(h.name, ""))
        if k and len(k["hovory"]) < 40:
            k["hovory"].append({"id": h.name, "nazov": tema_zo_zhrnutia(h.ai_zhrnutie) if h.ai_stav == "Hotové" else "", "datum": cas(h.zaciatok)})

    vysledok = {"klienti": sorted(zoznam.values(), key=lambda x: (not x["moj"], x["id"].lower()))}

elif akcia == "zapis":
    za_koho = str(frappe.form_dict.get("poradca") or "").strip()
    if za_koho and not (ja and za_koho == ja["id"]):
        if not vedenie:
            frappe.throw("Zapisovať môžete len svoj čas.", frappe.PermissionError)
        if not frappe.db.exists("Poradca", za_koho):
            frappe.throw("Vybraný poradca neexistuje.")
    elif not za_koho:
        if not ja:
            if vedenie:
                frappe.throw("Vyberte poradcu, za ktorého čas zapisujete.")
            frappe.throw("Tento účet nie je prepojený so žiadnym poradcom, čas sa nedá zapísať.", frappe.PermissionError)
        za_koho = ja["id"]
    klient = str(frappe.form_dict.get("klient") or "").strip()
    if not klienti.get(klient):
        frappe.throw("Vyberte klienta.")
    minuty = frappe.utils.cint(frappe.form_dict.get("minuty"))
    if minuty < 1 or minuty > 720:
        frappe.throw("Čas musí byť od 1 minúty do 12 hodín.")
    dnes = frappe.utils.getdate(frappe.utils.nowdate())
    datum = datum_param("datum", dnes)
    if datum > frappe.utils.add_days(dnes, 1) or frappe.utils.date_diff(dnes, datum) > 366:
        frappe.throw("Dátum musí byť za posledný rok a nie v budúcnosti.")
    popis = str(frappe.form_dict.get("popis") or "").strip()[:1000]

    zaznam = {"uloha": None, "email": None, "hovor": None}
    for typ in ["uloha", "email", "hovor"]:
        hodnota = str(frappe.form_dict.get(typ) or "").strip()
        if hodnota:
            if not klient_ma_zaznam(klient, typ, hodnota):
                frappe.throw("Vybraný záznam nepatrí klientovi " + klient + ".")
            zaznam[typ] = hodnota
            break

    doc = frappe.get_doc({
        "doctype": "Vykaz casu",
        "poradca": za_koho,
        "datum": datum,
        "minuty": minuty,
        "klient": klient,
        "uloha": zaznam["uloha"],
        "email": zaznam["email"],
        "hovor": zaznam["hovor"],
        "popis": popis,
    })
    doc.insert(ignore_permissions=True)
    vysledok = {"id": doc.name}

elif akcia == "zmaz":
    vid = str(frappe.form_dict.get("id") or "").strip()
    if not vid or not frappe.db.exists("Vykaz casu", vid):
        frappe.throw("Zápis neexistuje.", frappe.DoesNotExistError)
    zapis = frappe.db.get_value("Vykaz casu", vid, ["poradca", "owner"], as_dict=True)
    if not ((ja and zapis.poradca == ja["id"]) or "System Manager" in roly or (vedenie and zapis.owner == POUZIVATEL)):
        frappe.throw("Zmazať môžete len svoj zápis alebo ten, ktorý ste zapísali vy.", frappe.PermissionError)
    frappe.delete_doc("Vykaz casu", vid, ignore_permissions=True)
    vysledok = {"zmazane": vid}

else:
    frappe.throw("Neznáma akcia: " + akcia)

frappe.response["message"] = vysledok
