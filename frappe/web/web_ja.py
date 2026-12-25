# API: web_ja – prihlásený, tím a prepojenia s Claude
#
#   akcia=ja        → meno, poradca, vedenie, zoznam poradcov a klientov, počty do menu
#   akcia=overenie  → meno, cez_claude (rýchla kontrola tokenu pri každej požiadavke z Claude)
#   akcia=tim       → poradcovia, za čo zodpovedajú (podľa toho AI prideľuje úlohy) a koľko majú aktívnych úloh
#   akcia=uloz_tim  poradca, zodpovednost
#   akcia=claude    → prepojené aplikácie prihláseného
#   akcia=odpoj     → zruší všetky prepojenia prihláseného s Claude

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py

akcia = param("akcia", "ja")

if akcia == "ja":
    nezaradene = sql("""select count(*) as n from `tabCommunication` where communication_medium = 'Email' and prehlad_stav = 'Nezaradený'""")[0].n
    moje = sql("""select count(*) as n from `tabUloha` where stav = 'Aktívna' and riesitel = %(p)s""", {"p": JA["poradca"]})[0].n if JA["poradca"] else 0
    vysledok = {
        "email": JA["email"],
        "meno": JA["meno"],
        "poradca": JA["poradca"],
        "vedenie": JA["vedenie"],
        "poradcovia": zoznam_poradcov(),
        "firmy": zoznam_firiem(),
        "nezaradene": int(nezaradene or 0),
        "moje_ulohy": int(moje or 0),
    }

elif akcia == "overenie":
    vysledok = {"meno": JA["meno"], "cez_claude": CEZ_CLAUDE}

elif akcia == "tim":
    aktivne = {}
    for r in sql("""select riesitel, count(*) as n from `tabUloha` where stav = 'Aktívna' group by riesitel"""):
        aktivne[r.riesitel or ""] = int(r.n or 0)
    zodpovednost = {}
    for r in sql("""select name, email, prehlad_zodpovednost from `tabPoradca`"""):
        zodpovednost[r.name] = {"email": (r.email or "").strip(), "z": r.prehlad_zodpovednost or ""}
    vysledok = {
        "poradcovia": [
            {"id": p["id"], "meno": p["meno"], "email": zodpovednost[p["id"]]["email"], "zodpovednost": zodpovednost[p["id"]]["z"], "aktivne": aktivne.get(p["id"], 0)}
            for p in zoznam_poradcov()
        ]
    }

elif akcia == "uloz_tim":
    if CEZ_CLAUDE:
        frappe.throw("Zodpovednosti sa dajú meniť len na webe.", frappe.PermissionError)
    pid = param("poradca")
    if pid not in PORADCOVIA:
        frappe.throw("Poradca neexistuje.")
    # Priamo do poľa, aby sa nespúšťalo ukladanie celého poradcu (prepojenia, zariadenia).
    frappe.db.set_value("Poradca", pid, "prehlad_zodpovednost", param("zodpovednost")[:1000], update_modified=False)
    vysledok = {"id": pid}

elif akcia == "claude":
    vysledok = {
        "prepojenia": [
            {"aplikacia": r.aplikacia or "Claude", "od": cas(r.od), "naposledy": cas(r.naposledy)}
            for r in sql(
                """select aplikacia, min(creation) as od, max(naposledy) as naposledy from `tabWeb relacia`
                   where email = %(e)s and typ in ('claude', 'claude-obnova') and plati_do > %(n)s group by aplikacia""",
                {"e": JA["email"], "n": frappe.utils.now()},
            )
        ]
    }

elif akcia == "odpoj":
    for r in sql("""select name from `tabWeb relacia` where email = %(e)s and typ in ('claude', 'claude-obnova', 'claude-kod')""", {"e": JA["email"]}):
        frappe.delete_doc("Web relacia", r.name, ignore_permissions=True, force=True, delete_permanently=True)
    vysledok = {"ok": True}

else:
    frappe.throw("Neznáma akcia: " + akcia)

frappe.response["message"] = vysledok
