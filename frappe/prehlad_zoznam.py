# Server Script „Prehľad klientov – zoznamy“
# Typ: API · API Method: prehlad_zoznam · GET /api/method/prehlad_zoznam?typ=hovory|emaily|ulohy
#
# Pre webový Prehľad klientov: všetky hovory, e-maily alebo úlohy z Trella
# naprieč klientmi (najnovšie hore, najviac 500). Len hovory a záznamy, ktoré patria
# niektorému klientovi. Smie rola „Prehľad klientov“ (vedenie), „Poradca – web“ alebo System Manager.

if not frappe.db.exists("Has Role", {"parenttype": "User", "parent": frappe.session.user, "role": ["in", ["Prehľad klientov", "System Manager", "Poradca – web"]]}):
    frappe.throw("Na prehľad klientov chýba rola Prehľad klientov.", frappe.PermissionError)


def cas(x):
    return str(x)[:19] if x else None


def tema_zo_zhrnutia(text):
    for riadok in str(text or "").split("\n"):
        r = riadok.strip()
        if r.lower().startswith("téma:") or r.lower().startswith("tema:"):
            return r.split(":", 1)[1].strip().rstrip(".")
    return ""


def trello_odkaz(obsah):
    o = str(obsah or "")
    i = o.find('href="https://trello.com/')
    if i < 0:
        return ""
    zaciatok = i + 6
    koniec = o.find('"', zaciatok)
    return o[zaciatok:koniec] if koniec > zaciatok else ""


typ = str(frappe.form_dict.get("typ") or "").strip()
if typ not in ("hovory", "emaily", "ulohy"):
    frappe.throw("Neznámy zoznam: " + typ)

klienti = {}
podla_emailu = {}
for k in frappe.db.sql("""select name, email from `tabKlient` where name != 'admin'""", as_dict=True):
    klienti[k.name] = k.name
    if k.email:
        podla_emailu[k.email.strip().lower()] = k.name

poradcovia = {}
for p in frappe.db.sql("""select name, meno from `tabPoradca`""", as_dict=True):
    poradcovia[p.name] = p.meno or p.name

# Počty úloh, ktoré vznikli z hovoru (podľa ID hovoru) alebo z mailu (podľa ID mailu).
ulohy_z_hovoru = {}
ulohy_z_mailu = {}
if typ != "ulohy":
    for r in frappe.db.sql(
        """select z.communication_medium as medium, z.name as zdroj, z.reference_name as hovor, count(*) as pocet
           from `tabCommunication` u join `tabCommunication` z on z.name = u.in_reply_to
           where u.communication_medium = 'Other' and u.subject like %(uloha)s
           group by z.name, z.communication_medium, z.reference_name""",
        {"uloha": "Úloha:%"},
        as_dict=True,
    ):
        if r.medium == "Phone" and r.hovor:
            ulohy_z_hovoru[r.hovor] = ulohy_z_hovoru.get(r.hovor, 0) + int(r.pocet or 0)
        elif r.medium == "Email":
            ulohy_z_mailu[r.zdroj] = int(r.pocet or 0)

polozky = []

if typ == "hovory":
    hovory = frappe.db.sql(
        """select name, klient, poradca, poradca2, trvanie_s, kto_volal, je_konferencia, ai_stav, ai_zhrnutie,
                  coalesce(timestamp(zaciatok_datum, zaciatok_cas), creation) as datum
           from `tabDennik hovorov` order by datum desc limit 2000""",
        as_dict=True,
    )
    # Hovor bez klienta v poli „klient“ (konferencia): klient podľa e-mailu medzi účastníkmi.
    bez_klienta = [h.name for h in hovory if not klienti.get(h.klient or "")]
    klient_ucastnik = {}
    if bez_klienta and podla_emailu:
        for u in frappe.db.sql(
            """select parent, lower(trim(email)) as email from `tabUcastnik hovoru`
               where parenttype = 'Dennik hovorov' and parent in %(h)s order by idx""",
            {"h": tuple(bez_klienta)},
            as_dict=True,
        ):
            if u.parent not in klient_ucastnik and podla_emailu.get(u.email):
                klient_ucastnik[u.parent] = podla_emailu.get(u.email)
    for h in hovory:
        kid = h.klient if klienti.get(h.klient or "") else klient_ucastnik.get(h.name)
        if not kid:
            continue
        polozky.append({
            "id": h.name,
            "klient": kid,
            "datum": cas(h.datum),
            "trvanie_s": int(h.trvanie_s or 0),
            "kto_volal": h.kto_volal or "",
            "konferencia": bool(h.je_konferencia),
            "poradcovia": [poradcovia.get(p, p) for p in [h.poradca, h.poradca2] if p],
            "ai_stav": h.ai_stav or "",
            "tema": tema_zo_zhrnutia(h.ai_zhrnutie) if h.ai_stav == "Hotové" else "",
            "ulohy": ulohy_z_hovoru.get(h.name, 0),
        })
        if len(polozky) >= 500:
            break

elif typ == "emaily":
    videne = {}
    for c in frappe.db.sql(
        """select c.name, c.subject, c.sender, c.communication_date as datum, left(c.content, 1500) as obsah,
                  l.link_name as klient
           from `tabCommunication` c
           join `tabCommunication Link` l on l.parent = c.name and l.parenttype = 'Communication' and l.link_doctype = 'Klient'
           where c.communication_medium = 'Email'
           order by c.communication_date desc limit 1000""",
        as_dict=True,
    ):
        if videne.get(c.name) or not klienti.get(c.klient):
            continue
        videne[c.name] = 1
        polozky.append({
            "id": c.name,
            "klient": c.klient,
            "datum": cas(c.datum),
            "predmet": c.subject or "",
            "odosielatel": c.sender or "",
            "obsah": c.obsah or "",
            "ulohy": ulohy_z_mailu.get(c.name, 0),
        })
        if len(polozky) >= 500:
            break

else:
    # Zapísaný čas na úlohách (doctype Vykaz casu).
    cas_uloh = {}
    for r in frappe.db.sql(
        """select uloha, sum(minuty) as minuty from `tabVykaz casu` where ifnull(uloha, '') != '' group by uloha""",
        as_dict=True,
    ):
        cas_uloh[r.uloha] = int(r.minuty or 0)
    videne = {}
    for c in frappe.db.sql(
        """select c.name, c.subject, c.content, c.communication_date as datum, l.link_name as klient,
                  z.communication_medium as zdroj_medium, z.name as zdroj_id, z.reference_name as zdroj_hovor,
                  z.subject as zdroj_predmet, z.communication_date as zdroj_datum
           from `tabCommunication` c
           join `tabCommunication Link` l on l.parent = c.name and l.parenttype = 'Communication' and l.link_doctype = 'Klient'
           left join `tabCommunication` z on z.name = c.in_reply_to
           where c.communication_medium = 'Other' and c.subject like %(uloha)s
           order by c.communication_date desc limit 1000""",
        {"uloha": "Úloha:%"},
        as_dict=True,
    ):
        if videne.get(c.name) or not klienti.get(c.klient):
            continue
        videne[c.name] = 1
        zdroj = None
        if c.zdroj_medium == "Phone" and c.zdroj_hovor:
            zdroj = {"typ": "hovor", "id": c.zdroj_hovor, "predmet": c.zdroj_predmet or "", "datum": cas(c.zdroj_datum)}
        elif c.zdroj_medium == "Email":
            zdroj = {"typ": "email", "id": c.zdroj_id, "predmet": c.zdroj_predmet or "", "datum": cas(c.zdroj_datum)}
        polozky.append({
            "id": c.name,
            "klient": c.klient,
            "datum": cas(c.datum),
            "predmet": c.subject or "",
            "obsah": c.content or "",
            "trello": trello_odkaz(c.content),
            "zdroj": zdroj,
            "cas_min": cas_uloh.get(c.name, 0),
        })
        if len(polozky) >= 500:
            break

frappe.response["message"] = {"typ": typ, "polozky": polozky}
