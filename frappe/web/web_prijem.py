# API: web_prijem – príjem e-mailov a zhrnutí hovorov z n8n (používateľ s rolou „Os klienta“)
#
#   akcia=sprava  zdroj = email | hovor, od, predmet, text, message_id, call_id
#       Uloží e-mail, zistí klienta a vráti podklady pre AI: poradcov (za čo zodpovedajú), klienta s kontextom,
#       a keď klienta nepozná, zoznam klientov, z ktorých môže AI vybrať.
#       zdroj=hovor s call_id = DIKTAT-… je poznámka, ktorú poradca nadiktoval po hovore (vráti zdroj=diktat).
#   akcia=odoslany  od, komu, predmet, text, message_id, datum ("2027-01-31 14:05:00", miestny čas)
#       Uloží e-mail, ktorý poradca poslal klientovi zo svojej schránky. Klienta určuje príjemca. Úlohy z neho nevznikajú.
#       Mail, ktorý nejde známemu klientovi (súkromný, kolegovi), sa neuloží vôbec.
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


def uz_ma_ulohy(hovor):
    """Hovor má úlohy od AI len raz. Ručne pridané a nadiktované sa nerátajú."""
    return bool(hovor and frappe.db.exists("Uloha", {"hovor": hovor, "vytvoril": "ai", "vytvoril_meno": "AI z hovoru"}))


def nacitaj_diktat(did):
    d = sql("""select name, hovor, poradca, prepis, spracovany from `tabDiktat` where name = %(d)s limit 1""", {"d": did})
    if not d:
        frappe.throw("Poznámka neexistuje.", frappe.DoesNotExistError)
    return d[0]


def uloz_mail(polia, text, message_id, firma, ludia):
    """Uloží e-mail a pripojí ho ku klientovi a k ľuďom, ktorých adresy poznáme. Nič neposiela."""
    c = frappe.get_doc({
        "doctype": "Communication",
        "communication_type": "Communication",
        "communication_medium": "Email",
        "status": "Linked",
        "content": "<p>" + esc(text).replace("\n", "<br>") + "</p>",
    })
    c.update(polia)
    if message_id:
        c.message_id = message_id
    if firma:
        c.append("timeline_links", {"link_doctype": "Firma", "link_name": firma})
    for e in ludia:
        for k in sql("""select name from `tabKlient` where lower(trim(email)) = %(e)s limit 1""", {"e": e}):
            c.append("timeline_links", {"link_doctype": "Klient", "link_name": k.name})
        if PORADCA_EMAILU.get(e):
            c.append("timeline_links", {"link_doctype": "Poradca", "link_name": PORADCA_EMAILU.get(e)})
    c.insert(ignore_permissions=True)
    return c.name


akcia = param("akcia")
zdroj = param("zdroj")
if akcia == "sprava" and zdroj == "hovor" and param("call_id").startswith("DIKTAT-"):
    zdroj = "diktat"
if zdroj not in ("email", "hovor", "diktat") and akcia != "odoslany":
    frappe.throw("Neznámy zdroj správy: " + zdroj)

if akcia == "sprava":
    od = param("od")
    predmet = param("predmet") or "(bez predmetu)"
    text = oprav_diakritiku(frappe.form_dict.get("text"))[:20000]
    firma = None
    sposob = ""
    spracovany = False
    zid = ""
    diktoval = ""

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
            zid = uloz_mail({
                "sent_or_received": "Received",
                "sender": emaily[0] if emaily else "",
                "subject": predmet[:140],
                "communication_date": frappe.utils.now(),
                "prehlad_stav": "Zaradený" if firma else "Nezaradený",
                "prehlad_sposob": sposob,
            }, text, message_id, firma, emaily)
    elif zdroj == "diktat":
        d = nacitaj_diktat(param("call_id"))
        zid = d.name
        spracovany = bool(d.spracovany)
        diktoval = d.poradca
        h = nacitaj_hovory("where name = %(h)s", {"h": d.hovor}, 1, True, True)
        firma = h[0]["firma"] if h else None
        kolegovia = [p for p in (h[0]["poradcovia"] if h else []) if p != d.poradca and p in PORADCOVIA]
        meno = PORADCOVIA.get(d.poradca, d.poradca)
        od = meno + " (poradca)"
        predmet = "Poznámka poradcu po hovore" + (" s klientom " + nazov_firmy(firma) if firma else " medzi poradcami")
        text = "Toto si " + meno + " nadiktoval(a) hneď po hovore " + (
            "s klientom" if firma else "medzi poradcami (v hovore: " + ", ".join([meno] + [PORADCOVIA[p] for p in kolegovia]) + ")"
        ) + ". Úlohy majú vzniknúť len z tejto poznámky"
        if not firma:
            text = text + ". Je to interná poznámka: jej klientom je ten, koho sa týka práca, ktorú treba urobiť, aj keď ho poradca len spomenie menom"
        text = text + ":\n\n" + str(d.prepis or "")[:12000]
        # Po hovore medzi poradcami si môžu diktovať obaja, tá istá vec nemá vzniknúť dvakrát.
        uz_su = [u.nazov for u in sql("""select nazov from `tabUloha` where hovor = %(h)s and vytvoril_meno = 'AI z diktátu' order by creation limit 30""", {"h": d.hovor})]
        if uz_su:
            text = text + "\n\n---\nTieto úlohy si už po tom istom hovore niekto nadiktoval a v systéme sú, nevytváraj ich znova:\n- " + "\n- ".join(uz_su)
        zhrnutie = h[0]["zhrnutie"] if h and h[0]["ai_stav"] == "Hotové" else ""
        if zhrnutie:
            text = text + "\n\n---\nZhrnutie toho hovoru, len ako kontext. Úlohy z neho vznikajú zvlášť, preto ich nevytváraj znova:\n" + zhrnutie[:4000]
    else:
        zid = param("call_id")
        h = nacitaj_hovory("where name = %(h)s", {"h": zid}, 1) if zid else []
        if h:
            firma = h[0]["firma"]
        else:
            for e in emaily_z(od):
                firma = firma or FIRMA_EMAILU.get(e)
        spracovany = uz_ma_ulohy(zid)

    kontexty = {}
    for r in sql("""select name, kontext from `tabFirma`"""):
        kontexty[r.name] = (r.kontext or "")[:600]
    identifikatory = {}
    for i in IDENTIFIKATORY:
        identifikatory[i.firma] = identifikatory.get(i.firma, []) + [i.hodnota]
    zodpovednost = {}
    for r in sql("""select name, prehlad_zodpovednost from `tabPoradca`"""):
        zodpovednost[r.name] = (r.prehlad_zodpovednost or "").strip()
    if diktoval in PORADCOVIA:
        # Kto poznámku diktuje, hovorí najčastejšie o sebe. Kolegu vie spomenúť menom, preto dostane AI všetkých.
        for p in PORADCOVIA:
            zodpovednost[p] = zodpovednost.get(p) or "nemá zadané, prideľ len keď ho poznámka menuje"
        zodpovednost[diktoval] = (
            zodpovednost[diktoval] + ". TÚTO POZNÁMKU NADIKTOVAL: keď hovorí o sebe (ja, musím, pripravím, zavolám) alebo nepovie, kto to má urobiť, je to jeho úloha a isty=true"
        )
        if not firma and len(kolegovia) == 1:
            zodpovednost[kolegovia[0]] = (
                zodpovednost[kolegovia[0]] + ". BOL(A) V TOM HOVORE NA DRUHEJ STRANE: keď poznámka hovorí o druhej strane hovoru (on, ona, kolega, kolegyňa), je to jeho úloha a isty=true"
            )

    frappe.response["message"] = {
        "zdroj": zdroj, "id": zid, "od": od, "predmet": predmet, "text": text, "spracovany": spracovany,
        "firma": {"id": firma, "nazov": nazov_firmy(firma), "kontext": kontexty.get(firma, "")} if firma else None,
        # Klientov na výber dostane AI, len keď sa klient nedá zistiť: neznáma adresa alebo diktát po hovore medzi poradcami.
        "firmy": [] if firma or zdroj not in ("email", "diktat") else [
            {"id": f["id"], "nazov": f["nazov"], "kontext": kontexty.get(f["id"], ""), "udaje": identifikatory.get(f["id"], [])[:10]}
            for f in FIRMY.values()
        ],
        "poradcovia": [
            {"id": p["id"], "meno": p["meno"], "zodpovednost": zodpovednost[p["id"]]} for p in zoznam_poradcov() if zodpovednost.get(p["id"])
        ],
    }

elif akcia == "odoslany":
    message_id = param("message_id")
    text = oprav_diakritiku(frappe.form_dict.get("text"))[:20000]
    odosielatel = emaily_z(param("od"))[:1]
    prijemcovia = []
    for e in emaily_z(param("komu")):
        if e not in PORADCA_EMAILU and e not in odosielatel and e not in prijemcovia:
            prijemcovia.append(e)
    existuje = sql("""select name from `tabCommunication` where message_id = %(m)s and communication_medium = 'Email' limit 1""", {"m": message_id}) if message_id else []
    zid = existuje[0].name if existuje else ""
    firma = firma_mailu(zid) if zid else None
    if not zid:
        for e in prijemcovia:
            z = firma_podla_adresy(e)
            if z[0]:
                firma = z[0]
                break
        if firma:
            odoslane = param("datum")
            try:
                odoslane = str(frappe.utils.get_datetime(odoslane))[:19] if odoslane else frappe.utils.now()
            except Exception:
                odoslane = frappe.utils.now()
            zid = uloz_mail({
                "sent_or_received": "Sent",
                "sender": odosielatel[0] if odosielatel else "",
                "recipients": ", ".join(prijemcovia),
                "subject": (param("predmet") or "(bez predmetu)")[:140],
                "communication_date": odoslane,
                "prehlad_stav": "Zaradený",
                "prehlad_sposob": "Podľa príjemcu",
                "prehlad_spracovany": 1,
            }, text, message_id, firma, odosielatel + prijemcovia)
    frappe.response["message"] = {"ok": True, "ulozeny": bool(zid), "uz_ulozeny": bool(existuje), "id": zid, "klient": nazov_firmy(firma)}

elif akcia == "ulohy":
    zid = param("id")
    firma = None
    hovor = zid if zdroj == "hovor" else ""
    if zdroj == "email":
        r = sql("""select name, prehlad_spracovany, prehlad_stav from `tabCommunication` where name = %(m)s and communication_medium = 'Email' limit 1""", {"m": zid})
        if not r:
            frappe.throw("E-mail neexistuje.", frappe.DoesNotExistError)
        firma = firma_mailu(zid)
        hotovo = bool(r[0].prehlad_spracovany)
    else:
        hotovo = uz_ma_ulohy(zid)
        if zdroj == "diktat":
            d = nacitaj_diktat(zid)
            hotovo = bool(d.spracovany)
            hovor = d.hovor
        h = nacitaj_hovory("where name = %(h)s", {"h": hovor}, 1) if hovor else []
        firma = h[0]["firma"] if h else None

    vytvorene = []
    if not hotovo:
        navrh = param("firma_id")
        if zdroj == "email" and not firma and navrh in FIRMY:
            if param("firma_ista") in ("1", "true", "True"):
                zarad_mail(zid, navrh, "AI podľa obsahu")
                firma = navrh
            else:
                frappe.db.set_value("Communication", zid, "prehlad_navrh", navrh)
        elif zdroj == "diktat" and not firma and navrh in FIRMY and param("firma_ista") in ("1", "true", "True"):
            firma = navrh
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
                "hovor": hovor,
                "vytvoril": "ai",
                "vytvoril_meno": {"email": "AI z e-mailu", "hovor": "AI z hovoru", "diktat": "AI z diktátu"}[zdroj],
            })
            d.insert(ignore_permissions=True)
            vytvorene.append(d.name)
        if zdroj == "email":
            frappe.db.set_value("Communication", zid, "prehlad_spracovany", 1)
        elif zdroj == "diktat":
            frappe.db.set_value("Diktat", zid, "spracovany", 1)
    frappe.response["message"] = {"ok": True, "id": zid, "klient": nazov_firmy(firma), "ulohy": vytvorene, "uz_spracovane": hotovo}

else:
    frappe.throw("Neznáma akcia: " + akcia)
