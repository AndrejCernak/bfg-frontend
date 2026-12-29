# API: web_klient?klient=<ID firmy> – všetko o jednom klientovi (hovory so zhrnutím, e-maily, úlohy, počty správ, čas)

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py
# @vloz _ulohy.py
# @vloz _diktaty.py

fid = param("klient")
if fid not in FIRMY and fid in FIRMA_KLIENTA:
    fid = FIRMA_KLIENTA[fid]  # starší odkaz podľa mena človeka z appky
if fid not in FIRMY:
    frappe.throw("Klient neexistuje.", frappe.DoesNotExistError)

f = frappe.db.get_value("Firma", fid, ["name", "nazov", "znacka", "kontext", "creation"], as_dict=True)
osoby = [
    {"id": r.klient, "email": (r.email or "").strip()}
    for r in sql("""select o.klient, k.email from `tabFirma osoba` o join `tabKlient` k on k.name = o.klient where o.parent = %(f)s order by o.idx""", {"f": fid})
]
mena = tuple([o["id"] for o in osoby] or ["-"])
maily = tuple([o["email"].lower() for o in osoby if o["email"]] or ["-"])

prepojeni = []
for r in sql(
    """select uzivatel_link from `tabPoradca Klienta` where parenttype = 'Klient' and parent in %(k)s and typ_uzivatela = 'Poradca' order by idx""",
    {"k": mena},
):
    if r.uzivatel_link in PORADCOVIA and r.uzivatel_link not in prepojeni:
        prepojeni.append(r.uzivatel_link)

hovory = nacitaj_hovory(
    """where klient in %(k)s or name in (select parent from `tabUcastnik hovoru`
       where parenttype = 'Dennik hovorov' and lower(trim(email)) in %(e)s)""",
    {"k": mena, "e": maily},
    2000,
    True,
)
diktaty = nacitaj_diktaty([h["id"] for h in hovory])
for h in hovory:
    h["diktaty"] = diktaty.get(h["id"], [])

emaily = [
    e for e in nacitaj_emaily(
        """and ifnull(c.prehlad_stav, '') != 'Skrytý' and c.name in (select parent from `tabCommunication Link` where parenttype = 'Communication'
           and ((link_doctype = 'Firma' and link_name = %(f)s) or (link_doctype = 'Klient' and link_name in %(k)s)))""",
        {"f": fid, "k": mena},
        1000,
        20000,
    )
    if e["firma"] == fid
]

spravy = [
    {"datum": cas(s.datum_cas), "od_klienta": (s.odosielatel or "").strip().lower() in maily, "typ": s.typ or "text", "poradca": s.poradca or "", "poradca2": s.poradca2 or ""}
    for s in sql(
        """select datum_cas, odosielatel, typ, poradca, poradca2 from `tabAktivita sprav` where klient in %(k)s order by datum_cas desc limit 5000""",
        {"k": mena},
    )
]

vykazy = [
    {
        "id": v.name, "poradca": v.poradca or "", "datum": str(v.datum), "minuty": int(v.minuty or 0),
        "uloha": v.uloha_id or v.uloha or "", "email": v.email or "", "hovor": v.hovor or "", "popis": v.popis or "",
    }
    for v in sql(
        """select v.name, v.poradca, v.datum, v.minuty, v.uloha, v.email, v.hovor, v.popis, u.name as uloha_id
           from `tabVykaz casu` v
           left join `tabUloha` u on ifnull(v.uloha, '') != '' and (u.name = v.uloha or u.stary_zaznam = v.uloha)
           where if(u.name is not null, u.firma, ifnull(nullif(v.firma, ''), (select o.parent from `tabFirma osoba` o where o.klient = v.klient limit 1))) = %(f)s
           order by v.datum desc, v.creation desc limit 3000""",
        {"f": fid},
    )
]

frappe.response["message"] = {
    "klient": {
        "id": fid, "meno": f.nazov or fid, "znacka": f.znacka or "", "kontext": f.kontext or "", "zalozeny": cas(f.creation),
        "osoby": osoby, "poradcovia": prepojeni,
        "identifikatory": [
            {"typ": r.typ, "hodnota": r.hodnota}
            for r in sql("""select typ, hodnota from `tabFirma identifikator` where parent = %(f)s order by idx""", {"f": fid})
        ],
    },
    "poradcovia": PORADCOVIA,
    "hovory": hovory,
    "emaily": emaily,
    "ulohy": nacitaj_ulohy("u.firma = %(f)s", {"f": fid}),
    "spravy": spravy,
    "vykazy": vykazy,
}
