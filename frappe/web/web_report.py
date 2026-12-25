# API: web_report – „Prehľad aktivít“ presne podľa reportu vo Frappe (Prehlad aktivit)
#
#   od, do, poradca (Poradca), osoba (človek z appky = Klient), rozpis = Po dvojiciach | Po ludoch | Jednotlive zaznamy
#
# Spúšťa priamo report z appky bcservices, takže čísla sú vždy rovnaké ako vo Frappe.

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py

ROZPISY = ["Po dvojiciach", "Po ludoch", "Jednotlive zaznamy"]
dnes = frappe.utils.getdate(frappe.utils.nowdate())
od = param_datum("od", frappe.utils.get_first_day_of_week(dnes))
do = param_datum("do", frappe.utils.get_last_day_of_week(dnes))
if od > do:
    frappe.throw("Dátum „od“ musí byť pred dátumom „do“.")
rozpis = param("rozpis", "Po dvojiciach")
if rozpis not in ROZPISY:
    frappe.throw("Neznámy rozpis: " + rozpis)

filtre = {"od": str(od), "do": str(do), "rozpis": rozpis}
if param("poradca"):
    filtre["poradca"] = param("poradca")
if param("osoba"):
    filtre["klient"] = param("osoba")

# Prístup overuje náš token vyššie, preto sa volá priamo výpočet reportu. Vráti (stĺpce, riadky).
riadky = frappe.get_doc("Report", "Prehlad aktivit").execute_module(filtre)[1]

skupiny = {}
for r in sql("""select name, nazov from `tabSkupina`"""):
    skupiny[r.name] = r.nazov or r.name

out = []
for r in riadky:
    x = {}
    for k, h in r.items():
        x[k] = cas(h) if k in ("posledny", "kedy") else h
    if rozpis == "Po dvojiciach":
        x["klient"] = r.get("klient") or ""
        x["firma"] = nazov_firmy(FIRMA_KLIENTA.get(r.get("klient") or ""))
        x["poradca"] = PORADCOVIA.get(r.get("poradca") or "", r.get("poradca") or "")
        x["poradca2"] = PORADCOVIA.get(r.get("poradca2") or "", r.get("poradca2") or "")
        x["skupina"] = skupiny.get(r.get("skupina") or "", r.get("skupina") or "")
    out.append(x)

frappe.response["message"] = {
    "od": str(od),
    "do": str(do),
    "rozpis": rozpis,
    "poradca": param("poradca"),
    "osoba": param("osoba"),
    "riadky": out,
    "osoby": [r.name for r in sql("""select name from `tabKlient` where name != 'admin' order by name""")],
}
