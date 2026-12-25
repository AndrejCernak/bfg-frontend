# DocType Event · Klient · After Insert
# Nový človek v mobilnej appke dostane v prehľade vlastnú firmu (klienta). Na webe sa dá priradiť k existujúcej.
# Chyba tu nesmie zabrániť založeniu účtu, preto sa len zapíše do Error Logu.
if doc.name != "admin" and not frappe.db.exists("Firma osoba", {"klient": doc.name}):
    try:
        f = frappe.new_doc("Firma")
        f.nazov = doc.name
        f.znacka = doc.znacka_klienta or ""
        f.append("osoby", {"klient": doc.name})
        f.insert(ignore_permissions=True)
    except Exception as e:
        frappe.log_error(title="Prehľad – firma pre klienta " + doc.name, message=str(e))
