# API: web_prihlasenie (bez prihlásenia) – prihlásenie do prehľadu a prepojenie s Claude
#
#   akcia=prihlas  email, heslo        → poradca, rovnaké heslo ako v mobilnej appke (overí ho bcservices.api.auth.login)
#   akcia=relacia                      → vedenie: volajúci je prihlásený vo Frappe (cookie sid) a má rolu „Prehľad klientov“
#   akcia=odhlas                       → zruší reláciu podľa prehlad_token
#   akcia=kod      kod_hash, vyzva, presmerovanie, aplikacia, aplikacia_id → jednorazový kód pre Claude (treba reláciu webu)
#   akcia=vymen    kod_hash, vyzva, presmerovanie, aplikacia_id → token pre Claude
#   akcia=obnov    (prehlad_token = obnovovací token) aplikacia_id → nový token pre Claude
#
# Tokeny sa v databáze neukladajú, len ich odtlačok (sha256).

# @vloz _pomocne.py
# @vloz _osoba.py


def nova_relacia(typ, email, dni=0, minuty=0, aplikacia="", udaje=""):
    token = frappe.utils.generate_hash(length=64)
    frappe.get_doc({
        "doctype": "Web relacia",
        "typ": typ,
        "email": email,
        "token_hash": frappe.utils.sha256_hash(token),
        "plati_do": frappe.utils.add_to_date(frappe.utils.now(), days=dni, minutes=minuty),
        "naposledy": frappe.utils.now(),
        "aplikacia": str(aplikacia or "")[:140],
        "udaje": udaje,
    }).insert(ignore_permissions=True)
    return token


def uprac():
    for r in sql("""select name from `tabWeb relacia` where plati_do < %(n)s limit 200""", {"n": frappe.utils.now()}):
        frappe.delete_doc("Web relacia", r.name, ignore_permissions=True, force=True, delete_permanently=True)


def tokeny_pre_claude(email, aplikacia, aplikacia_id):
    udaje = json.dumps({"aplikacia_id": aplikacia_id})
    pristup = nova_relacia("claude", email, dni=1, aplikacia=aplikacia, udaje=udaje)
    obnova = nova_relacia("claude-obnova", email, dni=90, aplikacia=aplikacia, udaje=udaje)
    return {"ok": True, "token": pristup, "obnova": obnova, "platnost_s": 86400}


akcia = param("akcia")
vysledok = {"ok": False, "chyba": "Neznáma akcia."}

if akcia == "prihlas":
    uprac()
    email = param("email").lower()
    heslo = str(frappe.form_dict.get("heslo") or "")
    osoba = zisti_osobu(email)
    pokusy = sql(
        """select count(*) as n from `tabWeb relacia` where typ = 'pokus' and email = %(e)s and plati_do > %(n)s""",
        {"e": email[:140], "n": frappe.utils.now()},
    )[0].n
    if pokusy >= 10:
        vysledok = {"ok": False, "chyba": "Príliš veľa pokusov. Počkajte, prosím, 15 minút a skúste to znova."}
    elif osoba and osoba["vedenie"] and not osoba["poradca"]:
        # Účet vedenia nie je v mobilnej appke, heslo overí prihlásenie Frappe.
        vysledok = {"ok": False, "cez_frappe": True}
    else:
        uspech = False
        try:
            r = frappe.call("bcservices.api.auth.login", email=email, password=heslo)
            uspech = bool(osoba and osoba["poradca"] and r and r.get("success") and r.get("role") == "advisor")
        except Exception:
            uspech = False
        if uspech:
            vysledok = {"ok": True, "token": nova_relacia("web", email, dni=30), "meno": osoba["meno"]}
        else:
            nova_relacia("pokus", email[:140], minuty=15)
            vysledok = {"ok": False, "chyba": "Nesprávny e-mail alebo heslo. Použite rovnaké ako v mobilnej appke."}

elif akcia == "relacia":
    osoba = zisti_osobu(frappe.session.user) if frappe.session.user != "Guest" else None
    if osoba and osoba["vedenie"]:
        vysledok = {"ok": True, "token": nova_relacia("web", osoba["email"], dni=30), "meno": osoba["meno"]}
    else:
        vysledok = {"ok": False, "chyba": "Tento účet nemá prístup do prehľadu."}

elif akcia == "odhlas":
    r = najdi_relaciu(TOKEN, ["web"])
    if r:
        frappe.delete_doc("Web relacia", r.name, ignore_permissions=True, force=True, delete_permanently=True)
    vysledok = {"ok": True}

elif akcia == "kod":
    r = najdi_relaciu(TOKEN, ["web"])
    if not r or not zisti_osobu(r.email):
        vysledok = {"ok": False, "chyba": "Prihlásenie vypršalo."}
    elif len(param("kod_hash")) != 64 or not param("vyzva") or not param("presmerovanie") or not param("aplikacia_id"):
        vysledok = {"ok": False, "chyba": "Neúplná požiadavka."}
    else:
        frappe.get_doc({
            "doctype": "Web relacia",
            "typ": "claude-kod",
            "email": r.email,
            "token_hash": param("kod_hash"),
            "plati_do": frappe.utils.add_to_date(frappe.utils.now(), minutes=5),
            "aplikacia": param("aplikacia")[:140],
            "udaje": json.dumps({"vyzva": param("vyzva"), "presmerovanie": param("presmerovanie"), "aplikacia_id": param("aplikacia_id")}),
        }).insert(ignore_permissions=True)
        vysledok = {"ok": True}

elif akcia == "vymen":
    vysledok = {"ok": False, "chyba": "invalid_grant"}
    r = sql(
        """select name, email, aplikacia, udaje from `tabWeb relacia`
           where token_hash = %(h)s and typ = 'claude-kod' and plati_do > %(n)s limit 1 for update""",
        {"h": param("kod_hash") or "-", "n": frappe.utils.now()},
    )
    if r:
        u = json.loads(r[0].udaje or "{}")
        # Kód je na jedno použitie, aj keď overenie nevyjde.
        frappe.delete_doc("Web relacia", r[0].name, ignore_permissions=True, force=True, delete_permanently=True)
        if (
            u.get("vyzva") == param("vyzva")
            and u.get("presmerovanie") == param("presmerovanie")
            and u.get("aplikacia_id") == param("aplikacia_id")
            and zisti_osobu(r[0].email)
        ):
            vysledok = tokeny_pre_claude(r[0].email, r[0].aplikacia, u.get("aplikacia_id"))

elif akcia == "obnov":
    vysledok = {"ok": False, "chyba": "invalid_grant"}
    r = najdi_relaciu(TOKEN, ["claude-obnova"])
    if r and json.loads(r.udaje or "{}").get("aplikacia_id") == param("aplikacia_id") and zisti_osobu(r.email):
        # Starý obnovovací token platí ešte 2 minúty (keby sa odpoveď stratila po ceste).
        frappe.db.set_value("Web relacia", r.name, "plati_do", frappe.utils.add_to_date(frappe.utils.now(), minutes=2), update_modified=False)
        vysledok = tokeny_pre_claude(r.email, r.aplikacia, param("aplikacia_id"))

frappe.response["message"] = vysledok
