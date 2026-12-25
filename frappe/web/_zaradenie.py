# ---- Ku ktorému klientovi patrí e-mail (vkladá nasad.py) ----
# Rozhoduje odosielateľ: 1. presná adresa, 2. doména. Až keď odosielateľa nepoznáme,
# hľadá sa IČO alebo iný identifikátor v texte. Zvyšok skúsi AI podľa kontextu, inak Nezaradené.

# Verejné schránky: doména nič nehovorí o firme.
VEREJNE_DOMENY = [
    "gmail.com", "googlemail.com", "azet.sk", "centrum.sk", "centrum.cz", "zoznam.sk", "post.sk", "pobox.sk", "atlas.sk",
    "atlas.cz", "seznam.cz", "email.cz", "volny.cz", "outlook.com", "outlook.sk", "hotmail.com", "hotmail.sk", "live.com",
    "msn.com", "yahoo.com", "icloud.com", "me.com", "mac.com", "proton.me", "protonmail.com", "gmx.com", "gmx.net", "gmx.de",
    "aol.com", "mail.com", "orangemail.sk", "stonline.sk", "t-com.sk", "chello.sk", "upcmail.sk", "inmail.sk", "szm.sk",
]

IDENTIFIKATORY = sql("""select parent as firma, typ, lower(trim(hodnota)) as hodnota from `tabFirma identifikator`""")


def firma_podla_adresy(email):
    e = str(email or "").strip().lower()
    if not e or "@" not in e:
        return None, ""
    for i in IDENTIFIKATORY:
        if i.typ == "E-mail" and i.hodnota == e and i.firma in FIRMY:
            return i.firma, "Podľa adresy"
    if e in FIRMA_EMAILU:
        return FIRMA_EMAILU[e], "Podľa adresy"
    domena = e.split("@")[-1]
    najlepsia = None
    for i in IDENTIFIKATORY:
        if i.typ != "Doména" or i.firma not in FIRMY or not i.hodnota or i.hodnota in VEREJNE_DOMENY:
            continue
        if domena == i.hodnota or domena.endswith("." + i.hodnota):
            if not najlepsia or len(i.hodnota) > len(najlepsia.hodnota):
                najlepsia = i
    if najlepsia:
        return najlepsia.firma, "Podľa domény"
    return None, ""


def samostatne_v_texte(hladane, text):
    """Je hodnota v texte ako samostatné číslo či slovo (nie ako časť dlhšieho)?"""
    od = 0
    while True:
        i = text.find(hladane, od)
        if i < 0:
            return False
        pred = text[i - 1] if i > 0 else " "
        za = text[i + len(hladane)] if i + len(hladane) < len(text) else " "
        if not pred.isalnum() and not za.isalnum():
            return True
        od = i + 1


def najdi_firmu(od, text):
    """Vráti (firma, spôsob). Firma je None, keď sa klient z e-mailu nedá zistiť."""
    odosielatelia = emaily_z(od)
    for e in odosielatelia:
        z = firma_podla_adresy(e)
        if z[0]:
            return z
    # Mail preposlal náš poradca: pôvodný odosielateľ je v texte.
    if any(e in PORADCA_EMAILU for e in odosielatelia):
        for e in emaily_z(text):
            if e in PORADCA_EMAILU:
                continue
            z = firma_podla_adresy(e)
            if z[0]:
                return z[0], "Podľa adresy v preposlanom maile"
    # IČO, DIČ, číslo zmluvy… v texte. Len keď sedí práve jedna firma.
    t = " ".join(str(text or "").replace("\xa0", " ").lower().split())
    bez_medzier = t.replace(" ", "")
    najdene = []
    for i in IDENTIFIKATORY:
        if i.typ in ("E-mail", "Doména") or not i.hodnota or i.firma not in FIRMY:
            continue
        h = " ".join(i.hodnota.split())
        kratke = h.replace(" ", "")
        if len(kratke) < 5:
            continue
        sedi = samostatne_v_texte(h, t) or samostatne_v_texte(kratke, t)
        if not sedi and kratke.isdigit():
            # „IČO: 12 345 678“ zapísané s medzerami
            pozicia = bez_medzier.find(kratke)
            sedi = pozicia >= 0 and not (pozicia > 0 and bez_medzier[pozicia - 1].isdigit()) and not (
                pozicia + len(kratke) < len(bez_medzier) and bez_medzier[pozicia + len(kratke)].isdigit())
        if sedi and i.firma not in najdene:
            najdene.append(i.firma)
    if len(najdene) == 1:
        return najdene[0], "Podľa IČO v texte"
    return None, ""


def zarad_mail(mid, firma, sposob):
    """Priradí e-mail (a úlohy z neho) klientovi."""
    c = frappe.get_doc("Communication", mid)
    ostatne = [{"link_doctype": l.link_doctype, "link_name": l.link_name} for l in (c.timeline_links or []) if l.link_doctype not in ("Firma", "Klient")]
    c.set("timeline_links", ostatne + [{"link_doctype": "Firma", "link_name": firma}])
    c.prehlad_stav = "Zaradený"
    c.prehlad_sposob = sposob
    c.prehlad_navrh = ""
    c.save(ignore_permissions=True)
    for u in sql("""select name from `tabUloha` where email = %(m)s""", {"m": mid}):
        frappe.db.set_value("Uloha", u.name, "firma", firma)


def zarad_cakajuce(okrem=""):
    """Po doplnení adresy či IČO zaradí čakajúce e-maily, ktoré už sedia. Vráti ich počet."""
    pocet = 0
    for c in sql(
        """select name, sender, content from `tabCommunication`
           where communication_medium = 'Email' and prehlad_stav = 'Nezaradený' and name != %(o)s limit 500""",
        {"o": okrem},
    ):
        z = najdi_firmu(c.sender, frappe.utils.strip_html((c.content or "").replace("<br>", " ")))
        if z[0]:
            zarad_mail(c.name, z[0], z[1])
            pocet = pocet + 1
    return pocet
