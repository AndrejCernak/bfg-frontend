# ---- Kto volá (vkladá nasad.py) ----

# @vloz _osoba.py

RELACIA = najdi_relaciu(TOKEN, ["web", "claude"])
JA = zisti_osobu(RELACIA.email) if RELACIA else None
if not JA:
    frappe.throw("Prihlásenie vypršalo.", frappe.AuthenticationError)
CEZ_CLAUDE = RELACIA.typ == "claude"

# Relácia sa predlžuje používaním (zápis najviac raz za hodinu).
if not RELACIA.naposledy or frappe.utils.time_diff_in_seconds(frappe.utils.now(), RELACIA.naposledy) > 3600:
    zmeny = {"naposledy": frappe.utils.now()}
    if RELACIA.typ == "web":
        zmeny["plati_do"] = frappe.utils.add_to_date(frappe.utils.now(), days=30)
    frappe.db.set_value("Web relacia", RELACIA.name, zmeny, update_modified=False)
