# Štruktúra vo Frappe pre prehľad: vlastné DocTypy, polia a presun starších údajov.
# Spúšťa ju nasad.py cez bench (nie Server Script). Dá sa spustiť opakovane.
#
# Odkazy na Poradcu a Klienta sú zámerne obyčajný text (Data), nie Link: bcservices pri zmazaní poradcu či klienta
# maže všetko, čo naň odkazuje cez Link, a úlohy ani zapísaný čas sa stratiť nesmú.
import frappe

SM = [{"role": "System Manager", "read": 1, "write": 1, "create": 1, "delete": 1, "report": 1, "export": 1}]


def pole(fieldname, label, fieldtype="Data", **k):
    return {"fieldname": fieldname, "label": label, "fieldtype": fieldtype, **k}


DOCTYPY = [
    dict(name="Firma identifikator", istable=1, fields=[
        pole("typ", "Druh", "Select", options="E-mail\nDoména\nIČO\nDIČ\nIné", reqd=1, in_list_view=1),
        pole("hodnota", "Hodnota", reqd=1, in_list_view=1),
    ]),
    dict(name="Firma osoba", istable=1, fields=[pole("klient", "Človek z appky (Klient)", reqd=1, in_list_view=1, search_index=1)]),
    dict(name="Firma", autoname="FIRMA-.#####", title_field="nazov", search_fields="nazov", permissions=SM, track_changes=1, fields=[
        pole("nazov", "Názov", reqd=1, in_list_view=1, in_global_search=1),
        pole("znacka", "Značka", in_list_view=1),
        pole("kontext", "Kontext pre AI a poradcov", "Text"),
        pole("sekcia_identifikatory", "Podľa čoho sa spozná e-mail", "Section Break"),
        pole("identifikatory", "E-maily, domény, IČO", "Table", options="Firma identifikator"),
        pole("sekcia_osoby", "Ľudia z mobilnej appky", "Section Break"),
        pole("osoby", "Ľudia", "Table", options="Firma osoba"),
    ]),
    dict(name="Uloha", autoname="ULOHA-.#####", title_field="nazov", permissions=SM, track_changes=1, sort_field="creation", fields=[
        pole("nazov", "Úloha", reqd=1, in_list_view=1),
        pole("stav", "Stav", "Select", options="Aktívna\nDokončená\nZrušená", default="Aktívna", reqd=1, in_list_view=1, in_standard_filter=1, search_index=1),
        pole("firma", "Klient", "Link", options="Firma", in_list_view=1, in_standard_filter=1),
        pole("riesitel", "Rieši (Poradca)", in_list_view=1, in_standard_filter=1, search_index=1),
        pole("termin", "Termín", "Date", in_list_view=1),
        pole("popis", "Popis", "Text"),
        pole("sekcia_zdroj", "Pôvod", "Section Break"),
        pole("email", "E-mail (Communication)", search_index=1),
        pole("hovor", "Hovor (Dennik hovorov)", search_index=1),
        pole("vytvoril", "Vytvoril (e-mail)"),
        pole("vytvoril_meno", "Vytvoril"),
        pole("uzavreta", "Uzavretá", "Datetime"),
        pole("uzavrel", "Uzavrel (e-mail)"),
        pole("uzavrel_meno", "Uzavrel"),
        pole("stary_zaznam", "Pôvodný záznam z Trella", read_only=1, search_index=1),
    ]),
    dict(name="Web relacia", autoname="hash", permissions=[{"role": "System Manager", "read": 1, "delete": 1}], sort_field="creation", fields=[
        pole("typ", "Typ", "Select", options="web\nclaude\nclaude-obnova\nclaude-kod\nappka-kod\nqr\npokus", reqd=1, in_list_view=1),
        pole("email", "E-mail", in_list_view=1, search_index=1),
        pole("token_hash", "Odtlačok tokenu", read_only=1, search_index=1),
        pole("plati_do", "Platí do", "Datetime", in_list_view=1),
        pole("naposledy", "Naposledy", "Datetime"),
        pole("aplikacia", "Aplikácia", in_list_view=1),
        pole("udaje", "Údaje", "Small Text"),
    ]),
    dict(name="Diktat", autoname="DIKTAT-.#####", title_field="poradca", permissions=SM, sort_field="creation", fields=[
        pole("hovor", "Hovor (Dennik hovorov)", in_list_view=1, search_index=1),
        pole("poradca", "Nadiktoval (Poradca)", in_list_view=1, in_standard_filter=1),
        pole("stav", "Stav", "Select", options="Spracúva sa\nHotové\nBez reči\nChyba", default="Spracúva sa", in_list_view=1, in_standard_filter=1),
        pole("sekundy", "Dĺžka (s)", "Int", in_list_view=1),
        pole("prepis", "Prepis", "Long Text"),
        pole("nahravka", "Nahrávka (File)", read_only=1),
        pole("spracovany", "Úlohy vytvorené", "Check", read_only=1),
        pole("kluc", "Kľúč z appky (proti zdvojeniu)", read_only=1, search_index=1),
    ]),
]

VLASTNE_POLIA = [
    dict(dt="Communication", fieldname="prehlad_stav", label="Zaradenie v prehľade", fieldtype="Select", options="\nZaradený\nNezaradený\nSkrytý", insert_after="status", search_index=1),
    dict(dt="Communication", fieldname="prehlad_sposob", label="Ako sa zaradil", fieldtype="Data", insert_after="prehlad_stav"),
    dict(dt="Communication", fieldname="prehlad_navrh", label="Navrhnutý klient (Firma)", fieldtype="Data", insert_after="prehlad_sposob"),
    dict(dt="Communication", fieldname="prehlad_spracovany", label="Úlohy vytvorené", fieldtype="Check", insert_after="prehlad_navrh"),
    dict(dt="Poradca", fieldname="prehlad_zodpovednost", label="Za čo zodpovedá (prideľovanie úloh)", fieldtype="Small Text", insert_after="email"),
]


def doctypy():
    for d in DOCTYPY:
        if frappe.db.exists("DocType", d["name"]):
            doc = frappe.get_doc("DocType", d["name"])
            mam = {f.fieldname for f in doc.fields}
            nove = [f for f in d["fields"] if f["fieldname"] not in mam]
            for f in nove:
                doc.append("fields", f)
            moznosti = {f["fieldname"]: f["options"] for f in d["fields"] if f["fieldtype"] == "Select"}
            ine = [f for f in doc.fields if f.fieldname in moznosti and f.options != moznosti[f.fieldname]]
            for f in ine:
                f.options = moznosti[f.fieldname]
            if nove or ine:
                doc.save(ignore_permissions=True)
                print("DocType doplnený:", d["name"], [f["fieldname"] for f in nove], "možnosti:", [f.fieldname for f in ine])
            continue
        frappe.get_doc({"doctype": "DocType", "module": "Custom", "custom": 1, **d}).insert(ignore_permissions=True)
        print("DocType vytvorený:", d["name"])

    v = frappe.get_doc("DocType", "Vykaz casu")
    zmena = False
    for f in v.fields:
        if f.fieldname in ("poradca", "klient", "uloha") and f.fieldtype == "Link":
            f.fieldtype, f.options, zmena = "Data", None, True
        if f.fieldname == "klient" and f.reqd:
            f.reqd, zmena = 0, True
    mam = {f.fieldname for f in v.fields}
    for f in (pole("firma", "Klient (Firma)", search_index=1), pole("zapisal", "Zapísal (e-mail)"), pole("zapisal_meno", "Zapísal")):
        if f["fieldname"] not in mam:
            v.append("fields", f)
            zmena = True
    if zmena:
        v.save(ignore_permissions=True)
        print("DocType upravený: Vykaz casu")

    for p in VLASTNE_POLIA:
        if not frappe.db.exists("Custom Field", {"dt": p["dt"], "fieldname": p["fieldname"]}):
            frappe.get_doc({"doctype": "Custom Field", **p}).insert(ignore_permissions=True)
            print("Pole pridané:", p["dt"], p["fieldname"])


def firmy():
    """Každý človek z appky, ktorý ešte nie je v žiadnej firme, dostane vlastnú."""
    n = 0
    for k in frappe.db.sql("""select name, znacka_klienta from `tabKlient` where name != 'admin'
                              and name not in (select klient from `tabFirma osoba`) order by creation""", as_dict=True):
        frappe.get_doc({"doctype": "Firma", "nazov": k.name, "znacka": k.znacka_klienta or "", "osoby": [{"klient": k.name}]}).insert(ignore_permissions=True)
        n += 1
    if n:
        print("Nové firmy pre ľudí z appky:", n)


def ulohy_z_trella():
    """Staršie úlohy (záznam „Úloha: …“ na osi klienta s odkazom na kartu) prevedie na Uloha."""
    from frappe.utils import getdate, strip_html

    firma_klienta = {o.klient: o.parent for o in frappe.get_all("Firma osoba", fields=["klient", "parent"], filters={"parenttype": "Firma"})}
    poradcovia = {(p.meno or p.name).strip().lower(): p.name for p in frappe.get_all("Poradca", fields=["name", "meno"])}
    n = 0
    for c in frappe.db.sql("""select name, subject, content, creation, communication_date, in_reply_to from `tabCommunication`
                              where communication_medium = 'Other' and subject like 'Úloha:%%'
                              and name not in (select ifnull(stary_zaznam, '') from `tabUloha`) order by creation""", as_dict=True):
        udaje = {}
        for r in (c.content or "").replace("<br>", "\n").split("\n"):
            r = strip_html(r).strip()
            if ":" in r:
                k, h = r.split(":", 1)
                udaje[k.strip().lower()] = h.strip()
        meno = udaje.get("riešiteľ", "")
        z = frappe.db.get_value("Communication", c.in_reply_to, ["name", "communication_medium", "reference_doctype", "reference_name"], as_dict=True) if c.in_reply_to else None
        klient = frappe.db.get_value("Communication Link", {"parent": c.name, "parenttype": "Communication", "link_doctype": "Klient"}, "link_name")
        try:
            termin = getdate(udaje["termín"]) if udaje.get("termín") else None
        except Exception:
            termin = None
        riesitel = poradcovia.get(meno.lower(), "")
        d = frappe.get_doc({
            "doctype": "Uloha",
            "nazov": c.subject.split(":", 1)[1].strip()[:140],
            "popis": f"V Trelle bola pri mene: {meno}" if meno and not riesitel and meno.lower() != "na rozdelenie" else "",
            "stav": "Aktívna",
            "firma": firma_klienta.get(klient),
            "riesitel": riesitel,
            "termin": termin,
            "email": z.name if z and z.communication_medium == "Email" else "",
            "hovor": z.reference_name if z and z.reference_doctype == "Dennik hovorov" else "",
            "vytvoril": "ai",
            "vytvoril_meno": "AI z hovoru" if z and z.communication_medium == "Phone" else "AI z e-mailu",
            "stary_zaznam": c.name,
        }).insert(ignore_permissions=True)
        frappe.db.set_value("Uloha", d.name, "creation", c.communication_date or c.creation, update_modified=False)
        n += 1
    if n:
        print("Úlohy prenesené z Trella:", n)


def spusti():
    doctypy()
    firmy()
    ulohy_z_trella()
