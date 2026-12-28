# API: web_prijem – príjem e-mailov a zhrnutí hovorov z n8n (používateľ s rolou „Os klienta“)
#
#   akcia=sprava  zdroj = email | hovor, od, predmet, text, message_id, call_id
#       Uloží e-mail, zistí klienta a vráti podklady pre AI: poradcov (za čo zodpovedajú), klienta s kontextom,
#       a keď klienta nepozná, zoznam klientov, z ktorých môže AI vybrať.
#   akcia=ulohy   zdroj, id, firma_id, firma_ista, ulohy = [{nazov, popis, riesitel_id, isty, termin}]
#       Zapíše úlohy. Keď klienta určila AI a je si istá, e-mail zaradí, inak ho nechá v Nezaradených s návrhom.
#
# Opakované poslanie tej istej správy nič nezdvojí.

# @vloz _pomocne.py

if not frappe.db.exists("Has Role", {"parenttype": "User", "parent": frappe.session.user, "role": ["in", ["Os klienta", "System Manager"]]}):
    frappe.throw("Na príjem správ chýba rola Os klienta.", frappe.PermissionError)

# @vloz _firmy.py
# @vloz _zaradenie.py


def esc(s):
    return str(s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def oprav_diakritiku(text):
    """n8n číta niektoré maily (format=flowed) zle: UTF-8 rozloží na jednotlivé bajty a z „Dobrý“ je „DobrÃ½“.
    Riadok sa opraví, len keď z neho naspäť vyjde platné UTF-8. Správne napísaný riadok tým neprejde a ostane, ako je."""
    riadky = []
    for riadok in str(text or "").split("\n"):
        try:
            riadok = riadok.encode("latin-1").decode("utf-8")
        except Exception:
            pass
        riadky.append(riadok)
    return "\n".join(riadky)


akcia = param("akcia")
zdroj = param("zdroj")
if zdroj not in ("email", "hovor"):
    frappe.throw("Neznámy zdroj správy: " + zdroj)

if akcia == "sprava":
    od = param("od")
    predmet = param("predmet") or "(bez predmetu)"
    text = oprav_diakritiku(frappe.form_dict.get("text"))[:20000]
    firma = None
    sposob = ""
    spracovany = False
    zid = ""

    if zdroj == "email":
        message_id = param("message_id")
        existuje = sql("""select name, prehlad_spracovany from `tabCommunication` where message_id = %(m)s and communication_medium = 'Email' limit 1""", {"m": message_id}) if message_id else []
        if existuje:
            zid = existuje[0].name
            spracovany = bool(existuje[0].prehlad_spracovany)
            firma = firma_mailu(zid)
        else:
            z = najdi_firmu(od, text)
            firma = z[0]
            sposob = z[1]
            emaily = emaily_z(od)
            c = frappe.get_doc({
                "doctype": "Communication",
                "communication_type": "Communication",
                "communication_medium": "Email",
                "sent_or_received": "Received",
                "status": "Linked",
                "sender": emaily[0] if emaily else "",
                "subject": predmet[:140],
                "content": "<p>" + esc(text).replace("\n", "<br>") + "</p>",
                "communication_date": frappe.utils.now(),
                "prehlad_stav": "Zaradený" if firma else "Nezaradený",
                "prehlad_sposob": sposob,
            })
            if message_id:
                c.message_id = message_id
            if firma:
                c.append("timeline_links", {"link_doctype": "Firma", "link_name": firma})
            for e in emaily:
                for k in sql("""select name from `tabKlient` where lower(trim(email)) = %(e)s limit 1""", {"e": e}):
                    c.append("timeline_links", {"link_doctype": "Klient", "link_name": k.name})
                if PORADCA_EMAILU.get(e):
                    c.append("timeline_links", {"link_doctype": "Poradca", "link_name": PORADCA_EMAILU.get(e)})
            c.insert(ignore_permissions=True)
            zid = c.name
    else:
        zid = param("call_id")
        h = nacitaj_hovory("where name = %(h)s", {"h": zid}, 1) if zid else []
        if h:
            firma = h[0]["firma"]
        else:
            for e in emaily_z(od):
                firma = firma or FIRMA_EMAILU.get(e)
        # Hovor má úlohy len raz.
        spracovany = bool(zid and frappe.db.exists("Uloha", {"hovor": zid}))

    kontexty = {}
    for r in sql("""select name, kontext from `tabFirma`"""):
        kontexty[r.name] = (r.kontext or "")[:600]
    identifikatory = {}
    for i in IDENTIFIKATORY:
        identifikatory[i.firma] = identifikatory.get(i.firma, []) + [i.hodnota]
    zodpovednost = {}
    for r in sql("""select name, prehlad_zodpovednost from `tabPoradca`"""):
        zodpovednost[r.name] = (r.prehlad_zodpovednost or "").strip()

    frappe.response["message"] = {
        "zdroj": zdroj, "id": zid, "od": od, "predmet": predmet, "text": text, "spracovany": spracovany,
        "firma": {"id": firma, "nazov": nazov_firmy(firma), "kontext": kontexty.get(firma, "")} if firma else None,
        # Klientov na výber dostane AI, len keď sa klient e-mailu nedá zistiť z adresy.
        "firmy": [] if firma or zdroj == "hovor" else [
            {"id": f["id"], "nazov": f["nazov"], "kontext": kontexty.get(f["id"], ""), "udaje": identifikatory.get(f["id"], [])[:10]}
            for f in FIRMY.values()
        ],
        "poradcovia": [
            {"id": p["id"], "meno": p["meno"], "zodpovednost": zodpovednost[p["id"]]} for p in zoznam_poradcov() if zodpovednost.get(p["id"])
        ],
    }

elif akcia == "ulohy":
    zid = param("id")
    firma = None
    if zdroj == "email":
        r = sql("""select name, prehlad_spracovany, prehlad_stav from `tabCommunication` where name = %(m)s and communication_medium = 'Email' limit 1""", {"m": zid})
        if not r:
            frappe.throw("E-mail neexistuje.", frappe.DoesNotExistError)
        firma = firma_mailu(zid)
        hotovo = bool(r[0].prehlad_spracovany)
    else:
        h = nacitaj_hovory("where name = %(h)s", {"h": zid}, 1) if zid else []
        firma = h[0]["firma"] if h else None
        hotovo = bool(zid and frappe.db.exists("Uloha", {"hovor": zid}))

    vytvorene = []
    if not hotovo:
        navrh = param("firma_id")
        if zdroj == "email" and not firma and navrh in FIRMY:
            if param("firma_ista") in ("1", "true", "True"):
                zarad_mail(zid, navrh, "AI podľa obsahu")
                firma = navrh
            else:
                frappe.db.set_value("Communication", zid, "prehlad_navrh", navrh)
        for u in param_zoznam("ulohy")[:20]:
            nazov = " ".join(str(u.get("nazov") or "").split())[:140]
            if not nazov:
                continue
            riesitel = str(u.get("riesitel_id") or "")
            termin = None
            try:
                termin = frappe.utils.getdate(u.get("termin")) if u.get("termin") else None
            except Exception:
                termin = None
            d = frappe.get_doc({
                "doctype": "Uloha",
                "nazov": nazov,
                "popis": str(u.get("popis") or "")[:8000],
                "stav": "Aktívna",
                "firma": firma or "",
                "riesitel": riesitel if riesitel in PORADCOVIA and u.get("isty") else "",
                "termin": termin,
                "email": zid if zdroj == "email" else "",
                "hovor": zid if zdroj == "hovor" else "",
                "vytvoril": "ai",
                "vytvoril_meno": "AI z e-mailu" if zdroj == "email" else "AI z hovoru",
            })
            d.insert(ignore_permissions=True)
            vytvorene.append(d.name)
        if zdroj == "email":
            frappe.db.set_value("Communication", zid, "prehlad_spracovany", 1)
    frappe.response["message"] = {"ok": True, "id": zid, "klient": nazov_firmy(firma), "ulohy": vytvorene, "uz_spracovane": hotovo}

else:
    frappe.throw("Neznáma akcia: " + akcia)
