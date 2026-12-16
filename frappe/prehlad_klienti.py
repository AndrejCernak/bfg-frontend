# Server Script „Prehľad klientov – zoznam“
# Typ: API · API Method: prehlad_klienti · GET /api/method/prehlad_klienti
#
# Pre webový Prehľad klientov: zoznam klientov so súhrnom komunikácie
# (hovory, čas na hovoroch, e-maily, úlohy, správy, posledný kontakt),
# súhrn za posledných 30 dní a posledná aktivita naprieč klientmi.
# Smie používateľ s rolou „Prehľad klientov“ (vedenie), „Poradca – web“ alebo System Manager.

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


od30 = str(frappe.utils.add_days(frappe.utils.nowdate(), -30))

klienti = {}
podla_emailu = {}
for k in frappe.db.sql("""select name, email, znacka_klienta, creation from `tabKlient` where name != 'admin'""", as_dict=True):
    klienti[k.name] = {
        "id": k.name,
        "meno": k.name,
        "email": (k.email or "").strip(),
        "znacka": k.znacka_klienta or "",
        "poradcovia": [],
        "hovory": 0,
        "cas_s": 0,
        "emaily": 0,
        "ulohy": 0,
        "spravy": 0,
        "posledny_kontakt": None,
        "posledny_typ": None,
        "zalozeny": cas(k.creation),
    }
    if k.email:
        podla_emailu[k.email.strip().lower()] = k.name

suhrn = {"klienti": len(klienti), "hovory": 0, "cas_s": 0, "emaily": 0, "ulohy": 0, "spravy": 0}


def kontakt(kid, datum, typ):
    k = klienti.get(kid)
    if k and datum and (not k["posledny_kontakt"] or datum > k["posledny_kontakt"]):
        k["posledny_kontakt"] = datum
        k["posledny_typ"] = typ


def poradca(kid, meno):
    k = klienti.get(kid)
    if k and meno and meno not in k["poradcovia"]:
        k["poradcovia"].append(meno)


for r in frappe.db.sql("""select parent, uzivatel_link from `tabPoradca Klienta` where parenttype = 'Klient' and typ_uzivatela = 'Poradca'""", as_dict=True):
    poradca(r.parent, r.uzivatel_link)

# Hovory: klient priamo v hovore, alebo jeho e-mail medzi účastníkmi (konferencia).
hovory = frappe.db.sql(
    """select name, klient, poradca, poradca2, trvanie_s,
              coalesce(timestamp(zaciatok_datum, zaciatok_cas), creation) as datum
       from `tabDennik hovorov` where ifnull(klient, '') != ''""",
    as_dict=True,
)
pary = []
for h in hovory:
    pary.append([h.name, h.klient, h.trvanie_s, h.datum])
    poradca(h.klient, h.poradca)
    poradca(h.klient, h.poradca2)

if podla_emailu:
    for u in frappe.db.sql(
        """select u.parent, lower(trim(u.email)) as email, d.trvanie_s,
                  coalesce(timestamp(d.zaciatok_datum, d.zaciatok_cas), d.creation) as datum
           from `tabUcastnik hovoru` u join `tabDennik hovorov` d on d.name = u.parent
           where u.parenttype = 'Dennik hovorov' and lower(trim(u.email)) in %(emaily)s""",
        {"emaily": tuple(podla_emailu.keys())},
        as_dict=True,
    ):
        pary.append([u.parent, podla_emailu.get(u.email), u.trvanie_s, u.datum])

videne = {}
posledne_hovory = []
for p in pary:
    kluc = str(p[0]) + "|" + str(p[1])
    if videne.get(kluc) or p[1] not in klienti:
        continue
    videne[kluc] = 1
    k = klienti[p[1]]
    datum = cas(p[3])
    k["hovory"] = k["hovory"] + 1
    k["cas_s"] = k["cas_s"] + int(p[2] or 0)
    kontakt(p[1], datum, "hovor")
    if datum and datum >= od30:
        suhrn["hovory"] = suhrn["hovory"] + 1
        suhrn["cas_s"] = suhrn["cas_s"] + int(p[2] or 0)
    posledne_hovory.append({"typ": "hovor", "id": p[0], "klient": p[1], "datum": datum, "text": "", "trvanie_s": int(p[2] or 0)})

# E-maily a úlohy na časovej osi (Communication prepojené na Klienta).
for r in frappe.db.sql(
    """select l.link_name as klient, c.communication_medium as medium, count(*) as pocet,
              max(c.communication_date) as posledny,
              sum(case when c.communication_date >= %(od)s then 1 else 0 end) as za30
       from `tabCommunication Link` l join `tabCommunication` c on c.name = l.parent
       where l.parenttype = 'Communication' and l.link_doctype = 'Klient'
         and (c.communication_medium = 'Email' or (c.communication_medium = 'Other' and c.subject like %(uloha)s))
       group by l.link_name, c.communication_medium""",
    {"od": od30, "uloha": "Úloha:%"},
    as_dict=True,
):
    k = klienti.get(r.klient)
    if not k:
        continue
    pole = "emaily" if r.medium == "Email" else "ulohy"
    k[pole] = k[pole] + int(r.pocet or 0)
    suhrn[pole] = suhrn[pole] + int(r.za30 or 0)
    kontakt(r.klient, cas(r.posledny), "email" if r.medium == "Email" else "uloha")

posledne_komunikacie = []
for r in frappe.db.sql(
    """select l.link_name as klient, c.name, c.communication_medium as medium, c.subject, c.communication_date as datum,
              case when c.communication_medium = 'Other' then c.content else '' end as obsah
       from `tabCommunication Link` l join `tabCommunication` c on c.name = l.parent
       where l.parenttype = 'Communication' and l.link_doctype = 'Klient'
         and c.communication_medium = 'Email'
       order by c.communication_date desc limit 12""",
    as_dict=True,
):
    if r.klient in klienti:
        posledne_komunikacie.append({
            "typ": "email" if r.medium == "Email" else "uloha",
            "id": r.name,
            "klient": r.klient,
            "datum": cas(r.datum),
            "text": r.subject or "",
            "trello": trello_odkaz(r.obsah),
        })

# Správy v chate (Aktivita sprav: len počty, obsah sa na serveri neukladá).
for r in frappe.db.sql(
    """select klient, count(*) as pocet, max(datum_cas) as posledny,
              sum(case when datum_cas >= %(od)s then 1 else 0 end) as za30
       from `tabAktivita sprav` where ifnull(klient, '') != '' group by klient""",
    {"od": od30},
    as_dict=True,
):
    k = klienti.get(r.klient)
    if not k:
        continue
    k["spravy"] = k["spravy"] + int(r.pocet or 0)
    suhrn["spravy"] = suhrn["spravy"] + int(r.za30 or 0)
    kontakt(r.klient, cas(r.posledny), "spravy")

posledne_hovory = sorted(posledne_hovory, key=lambda x: x["datum"] or "", reverse=True)[:12]
# Posledné hovory a e-maily (úlohy a chat má web zvlášť).
posledne = sorted(posledne_hovory + posledne_komunikacie, key=lambda x: x["datum"] or "", reverse=True)[:10]
for p in posledne:
    p["klient_meno"] = klienti[p["klient"]]["meno"]

# Téma hovoru zo zhrnutia od AI, aby bolo v prehľade vidno, o čom sa hovorilo.
ids_hovorov = [p["id"] for p in posledne if p["typ"] == "hovor"]
if ids_hovorov:
    temy = {}
    for r in frappe.db.sql(
        """select name, ai_stav, ai_zhrnutie from `tabDennik hovorov` where name in %(h)s""",
        {"h": tuple(ids_hovorov)},
        as_dict=True,
    ):
        temy[r.name] = tema_zo_zhrnutia(r.ai_zhrnutie) if r.ai_stav == "Hotové" else ""
    for p in posledne:
        if p["typ"] == "hovor":
            p["tema"] = temy.get(p["id"], "")

frappe.response["message"] = {
    "pouzivatel": {
        "email": frappe.session.user,
        "meno": frappe.db.get_value("User", frappe.session.user, "full_name") or frappe.session.user,
    },
    "od30": od30,
    "suhrn": suhrn,
    "klienti": sorted(klienti.values(), key=lambda k: k["posledny_kontakt"] or "", reverse=True),
    "posledne": posledne,
}
