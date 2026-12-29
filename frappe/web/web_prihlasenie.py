# API: web_prihlasenie (bez prihlásenia) – prihlásenie do prehľadu a prepojenie s Claude
#
#   akcia=prihlas  email, heslo        → poradca, rovnaké heslo ako v mobilnej appke (overí ho bcservices.api.auth.login)
#   akcia=relacia                      → vedenie: volajúci je prihlásený vo Frappe (cookie sid) a má rolu „Prehľad klientov“
#   akcia=odhlas                       → zruší reláciu podľa prehlad_token
#
#   Z mobilnej appky (volá ju priamo appka, GET s hlavičkou X-Clerk-Authorization; overí ju bcservices.api.me.me):
#   akcia=appka_kod                    → jednorazový kód, s ktorým appka otvorí web už prihlásený
#   akcia=qr_potvrd  kod               → prihlási počítač, na ktorom je zobrazený QR kód
#   Z webu:
#   akcia=appka_vymen  kod             → token (kód platí 2 minúty a len raz)
#   akcia=qr_novy                      → kod (ide do QR) a tajomstvo (nechá si ho prehliadač)
#   akcia=qr_stav  tajomstvo           → caka | vyprsalo | token, keď ho poradca v appke potvrdil
#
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
    """Zmaže prepadnuté záznamy. Volá sa vždy ako prvé: keď práve upratuje aj niekto iný, nechá to naňho."""
    try:
        for r in sql("""select name from `tabWeb relacia` where plati_do < %(n)s limit 200 for update skip locked""", {"n": frappe.utils.now()}):
            frappe.delete_doc("Web relacia", r.name, ignore_permissions=True, force=True, delete_permanently=True)
    except Exception:
        frappe.db.rollback()


def tokeny_pre_claude(email, aplikacia, aplikacia_id):
    udaje = json.dumps({"aplikacia_id": aplikacia_id})
    pristup = nova_relacia("claude", email, dni=1, aplikacia=aplikacia, udaje=udaje)
    obnova = nova_relacia("claude-obnova", email, dni=90, aplikacia=aplikacia, udaje=udaje)
    return {"ok": True, "token": pristup, "obnova": obnova, "platnost_s": 86400}


def osoba_z_appky():
    """Poradca prihlásený v mobilnej appke, ktorá toto volanie poslala."""
    try:
        r = frappe.call("bcservices.api.me.me") or {}
    except Exception:
        return None
    osoba = zisti_osobu((r.get("advisor") or {}).get("email"))
    return osoba if osoba and osoba["poradca"] else None


def vyzdvihni(typ, token):
    """Jednorazový záznam: nájde ho a hneď zmaže. Vráti e-mail."""
    r = sql(
        """select name, email from `tabWeb relacia` where token_hash = %(h)s and typ = %(t)s and plati_do > %(n)s limit 1 for update""",
        {"h": frappe.utils.sha256_hash(token or "-"), "t": typ, "n": frappe.utils.now()},
    )
    if not r:
        return None
    frappe.delete_doc("Web relacia", r[0].name, ignore_permissions=True, force=True, delete_permanently=True)
    return r[0].email


NEPRIHLASENY_V_APPKE = {"ok": False, "chyba": "Do systému majú prístup len poradcovia prihlásení v appke."}
QR_MINUTY = 2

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

elif akcia == "appka_kod":
    osoba = osoba_z_appky()
    if osoba:
        vysledok = {"ok": True, "kod": nova_relacia("appka-kod", osoba["email"], minuty=2)}
        frappe.db.commit()  # GET sa vo Frappe sám neuloží
    else:
        vysledok = NEPRIHLASENY_V_APPKE

elif akcia == "appka_vymen":
    osoba = zisti_osobu(vyzdvihni("appka-kod", param("kod")))
    if osoba:
        vysledok = {"ok": True, "token": nova_relacia("web", osoba["email"], dni=30), "meno": osoba["meno"]}
    else:
        vysledok = {"ok": False, "chyba": "Odkaz z appky už neplatí."}

elif akcia == "qr_novy":
    uprac()
    if sql("""select count(*) as n from `tabWeb relacia` where typ = 'qr'""")[0].n >= 300:
        vysledok = {"ok": False, "chyba": "Skúste to o pár minút."}
    else:
        kod = frappe.utils.generate_hash(length=32)
        tajomstvo = nova_relacia("qr", "", minuty=QR_MINUTY, udaje=frappe.utils.sha256_hash(kod))
        vysledok = {"ok": True, "kod": kod, "tajomstvo": tajomstvo, "plati_s": QR_MINUTY * 60}

elif akcia == "qr_potvrd":
    osoba = osoba_z_appky()
    if not osoba:
        vysledok = NEPRIHLASENY_V_APPKE
    else:
        r = sql(
            """select name from `tabWeb relacia` where typ = 'qr' and udaje = %(k)s and ifnull(email, '') = '' and plati_do > %(n)s limit 1 for update""",
            {"k": frappe.utils.sha256_hash(param("kod") or "-"), "n": frappe.utils.now()},
        )
        if r:
            frappe.db.set_value("Web relacia", r[0].name, "email", osoba["email"], update_modified=False)
            frappe.db.commit()
            vysledok = {"ok": True}
        else:
            vysledok = {"ok": False, "chyba": "Kód už neplatí. Obnovte ho na počítači a naskenujte znova."}

elif akcia == "qr_stav":
    r = najdi_relaciu(param("tajomstvo"), ["qr"])
    if not r:
        vysledok = {"ok": False, "stav": "vyprsalo"}
    elif not r.email:
        vysledok = {"ok": False, "stav": "caka"}
    else:
        osoba = zisti_osobu(vyzdvihni("qr", param("tajomstvo")))
        if osoba:
            vysledok = {"ok": True, "token": nova_relacia("web", osoba["email"], dni=30), "meno": osoba["meno"]}
        else:
            vysledok = {"ok": False, "stav": "vyprsalo"}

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
