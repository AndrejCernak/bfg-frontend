# API: web_diktat – poznámka, ktorú poradca nadiktoval po hovore (volá server hovorov, rola „AI Zapisovatel“)
#
#   akcia=uloz    kluc (z appky, proti zdvojeniu), hovor, email (poradca), sekundy, nahravka (base64, m4a)
#                 → id. Nahrávka sa uloží hneď, prepis príde až potom.
#   akcia=cakajuce  → id poznámok, ktoré ešte nemajú prepis alebo úlohy (server ich skúsi dokončiť aj po reštarte)
#   akcia=udaje     id → stav, prepis, meno a e-mail poradcu
#   akcia=nahravka  id → zvuk (odpoveď je priamo súbor)
#   akcia=prepis    id, stav = Hotové | Bez reči | Chyba, prepis
#
# Úlohy z prepisu vytvorí n8n cez web_prijem, rovnako ako zo zhrnutia hovoru (call_id = DIKTAT-…).

# @vloz _pomocne.py

if not frappe.db.exists("Has Role", {"parenttype": "User", "parent": frappe.session.user, "role": ["in", ["AI Zapisovatel", "System Manager"]]}):
    frappe.throw("Na uloženie poznámky chýba rola AI Zapisovatel.", frappe.PermissionError)

# @vloz _firmy.py

akcia = param("akcia")

if akcia == "uloz":
    kluc = param("kluc")[:80]
    hovor = param("hovor")
    poradca = PORADCA_EMAILU.get(param("email").lower())
    obsah = param("nahravka")
    if len(kluc) < 16 or not obsah:
        frappe.throw("Neúplná poznámka.")
    if not poradca:
        frappe.throw("Poznámku môže nadiktovať len poradca.", frappe.PermissionError)
    h = nacitaj_hovory("where name = %(h)s", {"h": hovor}, 1) if hovor else []
    if not h:
        frappe.throw("Hovor neexistuje alebo v ňom nebol klient.", frappe.DoesNotExistError)
    if poradca not in h[0]["poradcovia"]:
        frappe.throw("Poradca v tomto hovore nebol.", frappe.PermissionError)

    mam = sql("""select name, stav from `tabDiktat` where kluc = %(k)s limit 1""", {"k": kluc})
    if mam:
        vysledok = {"id": mam[0].name, "stav": mam[0].stav, "uz_existuje": True}
    else:
        d = frappe.get_doc({"doctype": "Diktat", "hovor": hovor, "poradca": poradca, "stav": "Spracúva sa", "sekundy": frappe.utils.cint(param("sekundy")), "kluc": kluc})
        d.insert(ignore_permissions=True)
        f = frappe.get_doc({
            "doctype": "File",
            "file_name": d.name + ".m4a",
            "attached_to_doctype": "Diktat",
            "attached_to_name": d.name,
            "is_private": 1,
            "content": obsah,
            "decode": 1,
        })
        f.insert(ignore_permissions=True)
        frappe.db.set_value("Diktat", d.name, "nahravka", f.name, update_modified=False)
        vysledok = {"id": d.name, "stav": "Spracúva sa", "uz_existuje": False}

elif akcia == "cakajuce":
    teraz = frappe.utils.now()
    vysledok = [d.name for d in sql(
        """select name from `tabDiktat`
           where spracovany = 0 and creation < %(chvila)s and (
             (stav in ('Spracúva sa', 'Hotové') and creation > %(dni)s) or (stav = 'Chyba' and creation > %(hodiny)s)
           ) order by creation limit 50""",
        {
            "chvila": frappe.utils.add_to_date(teraz, minutes=-10),
            "dni": frappe.utils.add_to_date(teraz, days=-3),
            "hodiny": frappe.utils.add_to_date(teraz, hours=-6),
        },
    )]

elif akcia in ("udaje", "nahravka"):
    d = sql("""select name, poradca, stav, prepis, spracovany, nahravka from `tabDiktat` where name = %(d)s limit 1""", {"d": param("id")})
    if not d:
        frappe.throw("Poznámka neexistuje.", frappe.DoesNotExistError)
    if akcia == "nahravka":
        f = frappe.get_doc("File", d[0].nahravka)
        vysledok = None
        frappe.response["filename"] = f.file_name
        frappe.response["filecontent"] = f.get_content([])  # prázdny zoznam kódovaní = nechať bajty
        frappe.response["type"] = "binary"
    else:
        vysledok = {
            "id": d[0].name,
            "stav": d[0].stav,
            "prepis": d[0].prepis or "",
            "spracovany": bool(d[0].spracovany),
            "meno": PORADCOVIA.get(d[0].poradca, d[0].poradca),
            "email": (frappe.db.get_value("Poradca", d[0].poradca, "email") or "").strip().lower(),
        }

elif akcia == "prepis":
    did = param("id")
    if not did or not frappe.db.exists("Diktat", did):
        frappe.throw("Poznámka neexistuje.", frappe.DoesNotExistError)
    if param("stav") not in ("Hotové", "Bez reči", "Chyba"):
        frappe.throw("Neznámy stav: " + param("stav"))
    zmeny = {"stav": param("stav"), "prepis": param("prepis")[:20000]}
    if param("stav") == "Bez reči":
        zmeny["spracovany"] = 1
    frappe.db.set_value("Diktat", did, zmeny)
    vysledok = {"id": did}

else:
    frappe.throw("Neznáma akcia: " + akcia)

if vysledok is not None:
    frappe.response["message"] = vysledok
