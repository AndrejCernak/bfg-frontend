# Zmaže ukážkové dáta na dev1: ľudí z appky aj klientov so značkou „UKÁŽKA“ a všetko, čo k nim patrí
# (hovory, e-maily, správy, úlohy, zapísaný čas) a ukážkové e-maily medzi nezaradenými.
# Spustenie: cd ~/frappe-bench/sites && ../env/bin/python - < ukazkove_data_zmazat.py

import frappe

frappe.init(site="dev1.babylogroup.com", sites_path=".")
frappe.connect()

klienti = frappe.get_all("Klient", filters={"znacka_klienta": "UKÁŽKA"}, pluck="name")
print("klienti:", klienti)
if klienti:
    komunikacia = frappe.get_all(
        "Communication Link",
        filters={"parenttype": "Communication", "link_doctype": "Klient", "link_name": ["in", klienti]},
        pluck="parent",
    )
    for c in set(komunikacia):
        frappe.delete_doc("Communication", c, ignore_permissions=True, force=True)
    for s in frappe.get_all("Aktivita sprav", filters={"klient": ["in", klienti]}, pluck="name"):
        frappe.delete_doc("Aktivita sprav", s, ignore_permissions=True, force=True)
    for h in frappe.get_all("Dennik hovorov", filters={"klient": ["in", klienti]}, pluck="name"):
        frappe.delete_doc("Dennik hovorov", h, ignore_permissions=True, force=True)
    for k in klienti:
        frappe.delete_doc("Klient", k, ignore_permissions=True, force=True)
    frappe.db.commit()

firmy = frappe.get_all("Firma", filters={"znacka": "UKÁŽKA"}, pluck="name")
print("firmy:", firmy)
maily = frappe.get_all("Communication", filters={"message_id": ["like", "<ukazka-%"]}, pluck="name")
for f, hodnoty in (("firma", firmy), ("email", maily)):
    if hodnoty:
        for v in frappe.get_all("Vykaz casu", filters={f: ["in", hodnoty]}, pluck="name"):
            frappe.delete_doc("Vykaz casu", v, ignore_permissions=True, force=True)
        for u in frappe.get_all("Uloha", filters={f: ["in", hodnoty]}, pluck="name"):
            frappe.delete_doc("Uloha", u, ignore_permissions=True, force=True)
for m in maily:
    frappe.delete_doc("Communication", m, ignore_permissions=True, force=True)
for f in firmy:
    frappe.delete_doc("Firma", f, ignore_permissions=True, force=True)
frappe.db.commit()
print("hotovo")
