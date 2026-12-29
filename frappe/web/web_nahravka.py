# API: web_nahravka?id=DIKTAT-… – zvuk nadiktovanej poznámky (odpoveď je priamo súbor, nie JSON)

# @vloz _pomocne.py
# @vloz _prihlaseny.py

subor = frappe.db.get_value("Diktat", param("id"), "nahravka") if param("id") else None
if not subor or not frappe.db.exists("File", subor):
    frappe.throw("Nahrávka neexistuje.", frappe.DoesNotExistError)

f = frappe.get_doc("File", subor)
frappe.response["filename"] = f.file_name
frappe.response["filecontent"] = f.get_content([])  # prázdny zoznam kódovaní = nechať bajty
frappe.response["type"] = "binary"
