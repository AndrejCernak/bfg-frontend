# ---- Overenie osoby a relácie (vkladá nasad.py) ----
# Prístup má poradca (e-mail v doctype Poradca) alebo vedenie (používateľ s rolou „Prehľad klientov“).
# Web aj Claude posielajú v tele požiadavky (POST) prehlad_token. V databáze je len jeho odtlačok (Web relacia).


def zisti_osobu(email):
    e = str(email or "").strip().lower()
    if not e:
        return None
    p = sql("""select name, meno from `tabPoradca` where lower(trim(email)) = %(e)s limit 1""", {"e": e})
    v = sql(
        """select u.name, u.full_name from `tabUser` u
           join `tabHas Role` r on r.parent = u.name and r.parenttype = 'User'
           where u.enabled = 1 and lower(u.name) = %(e)s and r.role in ('Prehľad klientov', 'System Manager') limit 1""",
        {"e": e},
    )
    if not p and not v:
        return None
    meno = (p[0].meno or p[0].name) if p else (v[0].full_name or v[0].name)
    return {"email": e, "meno": meno, "poradca": p[0].name if p else None, "vedenie": bool(v)}


def najdi_relaciu(token, typy):
    if not token or len(token) > 200:
        return None
    r = sql(
        """select name, email, typ, naposledy, plati_do, aplikacia, udaje from `tabWeb relacia`
           where token_hash = %(h)s and typ in %(t)s and plati_do > %(n)s limit 1""",
        {"h": frappe.utils.sha256_hash(token), "t": tuple(typy), "n": frappe.utils.now()},
    )
    return r[0] if r else None


TOKEN = str(frappe.form_dict.get("prehlad_token") or "").strip()
