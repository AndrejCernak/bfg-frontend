# Zmaže ukážkové dáta z ukazkove_data.py na dev1 (klienti so značkou „UKÁŽKA“
# a všetko, čo k nim patrí). Karty v Trelle na testovacej nástenke ostanú, tie treba
# zavrieť ručne v Trelle.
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
print("hotovo")
