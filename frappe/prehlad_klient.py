# Server Script „Prehľad klientov – detail“
# Typ: API · API Method: prehlad_klient · GET /api/method/prehlad_klient?klient=<ID>
#
# Všetko o jednom klientovi pre webový Prehľad klientov: hovory (aj AI zhrnutia),
# záznamy z časovej osi (e-maily, úlohy z Trella), počty správ v chate, zapísaný čas.
# Úpravu do podoby pre obrazovku robí web, tu sú len údaje.
# Smie používateľ s rolou „Prehľad klientov“ (vedenie), „Poradca – web“ alebo System Manager.

if not frappe.db.exists("Has Role", {"parenttype": "User", "parent": frappe.session.user, "role": ["in", ["Prehľad klientov", "System Manager", "Poradca – web"]]}):
    frappe.throw("Na prehľad klientov chýba rola Prehľad klientov.", frappe.PermissionError)


def cas(x):
    return str(x)[:19] if x else None


kid = str(frappe.form_dict.get("klient") or "").strip()
if not kid or kid == "admin" or not frappe.db.exists("Klient", kid):
    frappe.throw("Klient neexistuje.", frappe.DoesNotExistError)

k = frappe.db.get_value("Klient", kid, ["name", "email", "znacka_klienta", "creation"], as_dict=True)
email = (k.email or "").strip().lower() or "-bez-emailu-"

poradcovia = {}
for p in frappe.db.sql("""select name, meno, email from `tabPoradca`""", as_dict=True):
    poradcovia[p.name] = {"meno": p.meno or p.name, "email": (p.email or "").strip().lower()}

prepojeni = [
    r.uzivatel_link
    for r in frappe.db.sql(
        """select uzivatel_link from `tabPoradca Klienta`
           where parenttype = 'Klient' and parent = %(k)s and typ_uzivatela = 'Poradca' order by idx""",
        {"k": kid},
        as_dict=True,
    )
]

hovory = []
for h in frappe.db.sql(
    """select d.name, d.klient, d.poradca, d.poradca2, d.trvanie_s, d.kto_volal, d.je_konferencia,
              d.ai_stav, d.ai_zhrnutie,
              coalesce(timestamp(d.zaciatok_datum, d.zaciatok_cas), d.creation) as zaciatok,
              timestamp(d.koniec_datum, d.koniec_cas) as koniec
       from `tabDennik hovorov` d
       where d.klient = %(k)s
          or d.name in (select u.parent from `tabUcastnik hovoru` u
                        where u.parenttype = 'Dennik hovorov' and lower(trim(u.email)) = %(e)s)
       order by zaciatok desc limit 1000""",
    {"k": kid, "e": email},
    as_dict=True,
):
    hovory.append({
        "id": h.name,
        "klient": h.klient or "",
        "poradca": h.poradca or "",
        "poradca2": h.poradca2 or "",
        "trvanie_s": int(h.trvanie_s or 0),
        "kto_volal": h.kto_volal or "",
        "konferencia": bool(h.je_konferencia),
        "ai_stav": h.ai_stav or "",
        "zhrnutie": h.ai_zhrnutie or "",
        "zaciatok": cas(h.zaciatok),
        "koniec": cas(h.koniec),
        "ucastnici": [],
    })

if hovory:
    podla_id = {}
    for h in hovory:
        podla_id[h["id"]] = h
    for u in frappe.db.sql(
        """select parent, meno, email from `tabUcastnik hovoru`
           where parenttype = 'Dennik hovorov' and parent in %(h)s order by idx""",
        {"h": tuple(podla_id.keys())},
        as_dict=True,
    ):
        podla_id[u.parent]["ucastnici"].append({"meno": u.meno or "", "email": (u.email or "").strip().lower()})

komunikacia = []
for c in frappe.db.sql(
    """select c.name, c.communication_medium as medium, c.subject, c.content, c.communication_date as datum,
              c.sender, c.sent_or_received, c.reference_doctype, c.reference_name, c.in_reply_to
       from `tabCommunication` c
       join `tabCommunication Link` l on l.parent = c.name and l.parenttype = 'Communication'
       where l.link_doctype = 'Klient' and l.link_name = %(k)s
       order by c.communication_date desc limit 1000""",
    {"k": kid},
    as_dict=True,
):
    komunikacia.append({
        "id": c.name,
        "medium": c.medium or "",
        "predmet": c.subject or "",
        "obsah": c.content or "",
        "datum": cas(c.datum),
        "odosielatel": c.sender or "",
        "smer": c.sent_or_received or "",
        "odkaz_doctype": c.reference_doctype or "",
        "odkaz_id": c.reference_name or "",
        "odpoved_na": c.in_reply_to or "",
        "poradcovia": [],
    })

if komunikacia:
    podla_id = {}
    for c in komunikacia:
        podla_id[c["id"]] = c
    for l in frappe.db.sql(
        """select parent, link_name from `tabCommunication Link`
           where parenttype = 'Communication' and link_doctype = 'Poradca' and parent in %(c)s""",
        {"c": tuple(podla_id.keys())},
        as_dict=True,
    ):
        podla_id[l.parent]["poradcovia"].append(l.link_name)

spravy = []
for s in frappe.db.sql(
    """select datum_cas, odosielatel, prijemca, typ, poradca, poradca2, skupina
       from `tabAktivita sprav` where klient = %(k)s order by datum_cas desc limit 5000""",
    {"k": kid},
    as_dict=True,
):
    spravy.append({
        "datum": cas(s.datum_cas),
        "od": (s.odosielatel or "").strip().lower(),
        "komu": (s.prijemca or "").strip().lower(),
        "typ": s.typ or "text",
        "poradca": s.poradca or "",
        "poradca2": s.poradca2 or "",
        "skupina": s.skupina or "",
    })

# Zapísaný čas na klientovi (doctype Vykaz casu): kto, kedy, koľko a na čom.
vykazy = []
for v in frappe.db.sql(
    """select name, poradca, datum, minuty, uloha, email, hovor, popis
       from `tabVykaz casu` where klient = %(k)s order by datum desc, creation desc limit 3000""",
    {"k": kid},
    as_dict=True,
):
    vykazy.append({
        "id": v.name,
        "poradca": v.poradca or "",
        "datum": str(v.datum),
        "minuty": int(v.minuty or 0),
        "uloha": v.uloha or "",
        "email": v.email or "",
        "hovor": v.hovor or "",
        "popis": v.popis or "",
    })

frappe.response["message"] = {
    "klient": {
        "id": k.name,
        "meno": k.name,
        "email": (k.email or "").strip(),
        "znacka": k.znacka_klienta or "",
        "zalozeny": cas(k.creation),
        "poradcovia": prepojeni,
    },
    "poradcovia": poradcovia,
    "hovory": hovory,
    "komunikacia": komunikacia,
    "spravy": spravy,
    "vykazy": vykazy,
}
