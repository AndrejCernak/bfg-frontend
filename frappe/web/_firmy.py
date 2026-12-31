# ---- Klienti (firmy), ľudia z appky, poradcovia a hovory (vkladá nasad.py) ----
# Klient v prehľade je Firma. Patria pod ňu ľudia z mobilnej appky (doctype Klient),
# jej e-mailové adresy, domény a IČO.

FIRMY = {}
for r in sql("""select name, nazov, znacka from `tabFirma`"""):
    FIRMY[r.name] = {"id": r.name, "nazov": r.nazov or r.name, "znacka": r.znacka or ""}

FIRMA_KLIENTA = {}
FIRMA_EMAILU = {}
for r in sql(
    """select o.parent as firma, o.klient, lower(trim(k.email)) as email
       from `tabFirma osoba` o join `tabKlient` k on k.name = o.klient"""
):
    FIRMA_KLIENTA[r.klient] = r.firma
    if r.email:
        FIRMA_EMAILU[r.email] = r.firma

PORADCOVIA = {}
PORADCA_EMAILU = {}
for r in sql("""select name, meno, lower(trim(email)) as email from `tabPoradca`"""):
    PORADCOVIA[r.name] = r.meno or r.name
    if r.email:
        PORADCA_EMAILU[r.email] = r.name


def nazov_firmy(fid):
    return FIRMY[fid]["nazov"] if fid in FIRMY else ""


def zoznam_poradcov():
    return [{"id": k, "meno": m} for k, m in sorted(PORADCOVIA.items(), key=lambda x: x[1].lower())]


def zoznam_firiem():
    return [{"id": f["id"], "nazov": f["nazov"]} for f in sorted(FIRMY.values(), key=lambda x: x["nazov"].lower())]


def nacitaj_hovory(kde="", parametre=None, limit=2000, so_zhrnutim=False, aj_interne=False):
    """Hovory, v ktorých bol niektorý klient. Klient sa berie z hovoru alebo z účastníkov konferencie.
    aj_interne = aj hovory medzi poradcami (firma je None)."""
    riadky = sql(
        """select name, klient, poradca, poradca2, trvanie_s, kto_volal, je_konferencia, ai_stav, ai_zhrnutie,
                  coalesce(timestamp(zaciatok_datum, zaciatok_cas), creation) as zaciatok
           from `tabDennik hovorov` """ + kde + """ order by zaciatok desc limit """ + str(int(limit)),
        parametre,
    )
    ucastnici = {}
    if riadky:
        for u in sql(
            """select parent, meno, lower(trim(email)) as email from `tabUcastnik hovoru`
               where parenttype = 'Dennik hovorov' and parent in %(h)s order by idx""",
            {"h": tuple([h.name for h in riadky])},
        ):
            ucastnici[u.parent] = ucastnici.get(u.parent, []) + [{"meno": u.meno or "", "email": u.email or ""}]
    out = []
    for h in riadky:
        ludia = ucastnici.get(h.name, [])
        firmy = []
        for f in [FIRMA_KLIENTA.get(h.klient or "")] + [FIRMA_EMAILU.get(u["email"]) for u in ludia]:
            if f and f not in firmy:
                firmy.append(f)
        if not firmy and not aj_interne:
            continue
        poradcovia = []
        for p in [h.poradca, h.poradca2] + [PORADCA_EMAILU.get(u["email"]) for u in ludia]:
            if p and p not in poradcovia:
                poradcovia.append(p)
        out.append({
            "id": h.name,
            "firma": firmy[0] if firmy else None,
            "firmy": firmy,
            "osoba": h.klient or "",
            "poradcovia": poradcovia,
            "sekundy": int(h.trvanie_s or 0),
            "kto_volal": h.kto_volal or "",
            "konferencia": bool(h.je_konferencia),
            "ai_stav": h.ai_stav or "",
            "tema": tema_zo_zhrnutia(h.ai_zhrnutie) if h.ai_stav == "Hotové" else "",
            "zhrnutie": (h.ai_zhrnutie or "") if so_zhrnutim else "",
            "datum": cas(h.zaciatok),
            "ucastnici": ludia,
        })
    return out


def firma_mailu(mid):
    """Klient e-mailu: priamo priradená firma, inak firma človeka z appky."""
    osoba = None
    for l in sql(
        """select link_doctype, link_name from `tabCommunication Link`
           where parenttype = 'Communication' and parent = %(m)s and link_doctype in ('Firma', 'Klient') order by idx""",
        {"m": mid},
    ):
        if l.link_doctype == "Firma" and l.link_name in FIRMY:
            return l.link_name
        if l.link_doctype == "Klient" and not osoba:
            osoba = FIRMA_KLIENTA.get(l.link_name)
    return osoba


def nacitaj_emaily(kde="", parametre=None, limit=1000, dlzka=1500):
    """E-maily so zistenou firmou (firma je None, ak e-mail zatiaľ nie je zaradený).
    Z odoslaných len tie, ktoré uložil web_prijem (majú prehlad_stav), nie systémové správy Frappe."""
    riadky = sql(
        """select c.name, c.subject, c.sender, c.communication_date as datum, left(c.content, """ + str(int(dlzka)) + """) as obsah,
                  c.prehlad_stav, c.prehlad_sposob, c.prehlad_navrh, c.sent_or_received as smer, c.recipients
           from `tabCommunication` c
           where c.communication_medium = 'Email' and (c.sent_or_received = 'Received' or ifnull(c.prehlad_stav, '') != '') """ + kde + """
           order by c.communication_date desc limit """ + str(int(limit)),
        parametre,
    )
    firma = {}
    poradcovia = {}
    if riadky:
        for l in sql(
            """select parent, link_doctype, link_name from `tabCommunication Link`
               where parenttype = 'Communication' and parent in %(c)s and link_doctype in ('Firma', 'Klient', 'Poradca') order by idx""",
            {"c": tuple([r.name for r in riadky])},
        ):
            if l.link_doctype == "Poradca":
                poradcovia[l.parent] = poradcovia.get(l.parent, []) + [l.link_name]
            elif l.link_doctype == "Firma" and l.link_name in FIRMY:
                firma[l.parent] = l.link_name
            elif l.link_doctype == "Klient" and l.parent not in firma and FIRMA_KLIENTA.get(l.link_name):
                firma[l.parent] = FIRMA_KLIENTA.get(l.link_name)
    return [
        {
            "id": r.name,
            "firma": firma.get(r.name),
            "predmet": r.subject or "",
            "odosielatel": r.sender or "",
            "odoslany": r.smer == "Sent",
            "komu": (r.recipients or "") if r.smer == "Sent" else "",
            "datum": cas(r.datum),
            "obsah": r.obsah or "",
            "stav": r.prehlad_stav or "",
            "sposob": r.prehlad_sposob or "",
            "navrh": r.prehlad_navrh if r.prehlad_navrh in FIRMY else "",
            "poradcovia": poradcovia.get(r.name, []),
        }
        for r in riadky
    ]
