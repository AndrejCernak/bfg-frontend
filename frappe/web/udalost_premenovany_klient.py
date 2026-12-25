# DocType Event · Klient · After Rename
# Po premenovaní človeka z appky ostane priradený k tej istej firme. Pôvodné meno udalosť nedostane,
# preto sa hľadá jediný riadok, ktorého človek už neexistuje.
try:
    osirele = frappe.db.sql(
        """select o.name from `tabFirma osoba` o left join `tabKlient` k on k.name = o.klient where k.name is null""", as_dict=True)
    if len(osirele) == 1 and not frappe.db.exists("Firma osoba", {"klient": doc.name}):
        frappe.db.set_value("Firma osoba", osirele[0].name, "klient", doc.name)
except Exception as e:
    frappe.log_error(title="Prehľad – premenovaný klient", message=str(e))
