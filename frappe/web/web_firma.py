# API: web_firma – údaje klienta (firmy)
#
#   akcia=udaje  id (nepovinné)  → údaje na úpravu + ľudia z appky, ktorých možno priradiť
#   akcia=uloz   id (prázdne = nový klient), nazov, kontext, identifikatory [{typ, hodnota}], osoby [Klient]
#   akcia=zmaz   id (len vedenie a len klient, pri ktorom ešte nič nie je)
#
# Po uložení sa hneď zaradia čakajúce e-maily, ktoré podľa nových údajov ku klientovi patria.

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py
# @vloz _zaradenie.py

TYPY = ["E-mail", "Doména", "IČO", "DIČ", "Iné"]
akcia = param("akcia", "udaje")
fid = param("id")
if fid and fid not in FIRMY:
    frappe.throw("Klient neexistuje.", frappe.DoesNotExistError)


def ocisti(typ, hodnota):
    h = " ".join(str(hodnota or "").split())
    if typ in ("E-mail", "Doména"):
        h = h.lower()
        if typ == "Doména":
            h = h.replace("https://", "").replace("http://", "").split("/")[0]
            if "@" in h:
                h = h.split("@")[-1]
            if h.startswith("www."):
                h = h[4:]
        return h.strip(". ")
    if typ in ("IČO", "DIČ"):
        return h.replace(" ", "").upper()
    return h


if akcia == "udaje":
    osoby = sql("""select name, email from `tabKlient` where name != 'admin' order by name""")
    vysledok = {
        "id": fid,
        "nazov": "", "kontext": "", "identifikatory": [], "osoby": [],
        "ludia": [
            {"id": o.name, "email": (o.email or "").strip(), "firma": FIRMA_KLIENTA.get(o.name, ""), "firma_nazov": nazov_firmy(FIRMA_KLIENTA.get(o.name))}
            for o in osoby
        ],
    }
    if fid:
        d = frappe.get_doc("Firma", fid)
        vysledok["nazov"] = d.nazov
        vysledok["kontext"] = d.kontext or ""
        vysledok["identifikatory"] = [{"typ": i.typ, "hodnota": i.hodnota} for i in (d.identifikatory or [])]
        vysledok["osoby"] = [o.klient for o in (d.osoby or [])]

elif akcia == "uloz":
    nazov = " ".join(param("nazov").split())[:140]
    if not nazov:
        frappe.throw("Zadajte názov klienta.")
    for f in FIRMY.values():
        if f["id"] != fid and f["nazov"].strip().lower() == nazov.lower():
            frappe.throw("Klient „" + nazov + "“ už existuje.")

    identifikatory = []
    videne = []
    for i in param_zoznam("identifikatory")[:200]:
        typ = str(i.get("typ") or "").strip()
        h = ocisti(typ, i.get("hodnota"))[:140]
        if not h:
            continue
        if typ not in TYPY:
            frappe.throw("Neznámy druh údaja: " + typ)
        if typ == "E-mail" and ("@" not in h or "." not in h.split("@")[-1] or " " in h):
            frappe.throw("„" + h + "“ nie je platná e-mailová adresa.")
        if typ == "Doména":
            if "." not in h or " " in h:
                frappe.throw("„" + h + "“ nie je platná doména. Zadajte napríklad firma.sk.")
            if h in VEREJNE_DOMENY:
                frappe.throw("Doménu " + h + " používajú rôzni ľudia, preto podľa nej nemožno zaraďovať. Pridajte radšej presnú adresu.")
        kluc = typ + "|" + h.lower()
        if kluc in videne:
            continue
        videne.append(kluc)
        for iny in IDENTIFIKATORY:
            if iny.firma != fid and iny.firma in FIRMY and iny.typ == typ and iny.hodnota == h.lower():
                frappe.throw(typ + " " + h + " už má klient „" + nazov_firmy(iny.firma) + "“.")
        if typ == "E-mail" and FIRMA_EMAILU.get(h, fid) != fid:
            frappe.throw("Adresa " + h + " patrí človeku z appky, ktorého má klient „" + nazov_firmy(FIRMA_EMAILU.get(h)) + "“.")
        identifikatory.append({"typ": typ, "hodnota": h})

    osoby = []
    for o in param_zoznam("osoby")[:200]:
        o = str(o or "").strip()
        if o and o not in osoby:
            if o == "admin" or not frappe.db.exists("Klient", o):
                frappe.throw("Človek „" + o + "“ v appke neexistuje.")
            osoby.append(o)

    d = frappe.get_doc("Firma", fid) if fid else frappe.new_doc("Firma")
    vyradeni = [o.klient for o in (d.osoby or []) if o.klient not in osoby and frappe.db.exists("Klient", o.klient)]
    d.nazov = nazov
    d.kontext = param("kontext")[:4000]
    d.set("identifikatory", identifikatory)
    d.set("osoby", [{"klient": o} for o in osoby])
    d.save(ignore_permissions=True)

    # Človek je vždy len v jednej firme. Prázdnu firmu, ktorá vznikla automaticky, spojíme s touto.
    spojene = []
    for o in osoby:
        stara = FIRMA_KLIENTA.get(o)
        if not stara or stara == d.name:
            continue
        s = frappe.get_doc("Firma", stara)
        s.set("osoby", [{"klient": x.klient} for x in (s.osoby or []) if x.klient != o])
        if s.osoby or s.identifikatory or (s.kontext or "").strip():
            s.save(ignore_permissions=True)
            continue
        for l in sql("""select parent from `tabCommunication Link` where parenttype = 'Communication' and link_doctype = 'Firma' and link_name = %(f)s""", {"f": stara}):
            c = frappe.get_doc("Communication", l.parent)
            for x in c.timeline_links:
                if x.link_doctype == "Firma" and x.link_name == stara:
                    x.link_name = d.name
            c.save(ignore_permissions=True)
        for u in sql("""select name from `tabUloha` where firma = %(f)s""", {"f": stara}):
            frappe.db.set_value("Uloha", u.name, "firma", d.name)
        for v in sql("""select name from `tabVykaz casu` where firma = %(f)s""", {"f": stara}):
            frappe.db.set_value("Vykaz casu", v.name, "firma", d.name)
        frappe.delete_doc("Firma", stara, ignore_permissions=True)
        spojene.append(nazov_firmy(stara))

    # Koho z firmy vyradíme, ten dostane vlastnú (hovory a správy musia niekomu patriť).
    for o in vyradeni:
        n = frappe.new_doc("Firma")
        n.nazov = o
        n.set("osoby", [{"klient": o}])
        n.insert(ignore_permissions=True)

    # Nové údaje hneď použijeme na čakajúce e-maily.
    FIRMY[d.name] = {"id": d.name, "nazov": nazov, "znacka": d.znacka or ""}
    IDENTIFIKATORY = [i for i in IDENTIFIKATORY if i.firma != d.name] + [
        _dict({"firma": d.name, "typ": i["typ"], "hodnota": i["hodnota"].lower()})
        for i in identifikatory
    ]
    for r in sql("""select o.klient, lower(trim(k.email)) as email from `tabFirma osoba` o join `tabKlient` k on k.name = o.klient where o.parent = %(f)s""", {"f": d.name}):
        FIRMA_KLIENTA[r.klient] = d.name
        if r.email:
            FIRMA_EMAILU[r.email] = d.name
    vysledok = {"id": d.name, "spojene": spojene, "zaradene": zarad_cakajuce()}

elif akcia == "zmaz":
    if not JA["vedenie"]:
        frappe.throw("Klienta môže zmazať len vedenie.", frappe.PermissionError)
    if not fid:
        frappe.throw("Vyberte klienta.")

    def pocet(dotaz):
        return int(sql(dotaz, {"f": fid})[0].n or 0)

    zostava = [
        nazov + " (" + str(n) + ")"
        for nazov, n in (
            ("ľudia z appky", pocet("""select count(*) as n from `tabFirma osoba` where parent = %(f)s""")),
            ("úlohy", pocet("""select count(*) as n from `tabUloha` where firma = %(f)s""")),
            ("zapísaný čas", pocet("""select count(*) as n from `tabVykaz casu` where firma = %(f)s""")),
            ("e-maily", pocet("""select count(*) as n from `tabCommunication Link` where parenttype = 'Communication' and link_doctype = 'Firma' and link_name = %(f)s""")),
        )
        if n
    ]
    if zostava:
        frappe.throw("Klient „" + nazov_firmy(fid) + "“ sa nedá zmazať, patria k nemu: " + ", ".join(zostava) + ".")
    frappe.delete_doc("Firma", fid, ignore_permissions=True)
    vysledok = {"zmazane": fid, "nazov": nazov_firmy(fid)}

else:
    frappe.throw("Neznáma akcia: " + akcia)

frappe.response["message"] = vysledok
