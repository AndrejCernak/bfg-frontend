# API: web_hovor?id=CALL-… – hovor medzi poradcami: kto v ňom bol, čo si nadiktovali a aké úlohy z neho vznikli
#   Hovor s klientom sa číta cez web_klient, tu sa vráti len firma, aby naň web presmeroval.

# @vloz _pomocne.py
# @vloz _prihlaseny.py
# @vloz _firmy.py
# @vloz _ulohy.py
# @vloz _diktaty.py

h = nacitaj_hovory("where name = %(h)s", {"h": param("id")}, 1, False, True) if param("id") else []
if not h:
    frappe.throw("Hovor neexistuje.", frappe.DoesNotExistError)
hovor = h[0]
hovor["poradcovia"] = [PORADCOVIA.get(p, p) for p in hovor["poradcovia"]]
hovor["diktaty"] = nacitaj_diktaty([hovor["id"]]).get(hovor["id"], [])

frappe.response["message"] = {
    "hovor": hovor,
    "ulohy": [] if hovor["firma"] else nacitaj_ulohy("u.hovor = %(h)s", {"h": hovor["id"]}),
}
