#!/usr/bin/env python3
"""Pripraví nasadenie skriptov prehľadu do Frappe (Server Scripts + DocTypy).

Vypíše shell skript, ktorý sa spustí v priečinku bench servera:

    python3 frappe/web/nasad.py dev1.babylogroup.com | ssh -T bcs-dev babylo-dev

Riadok „# @vloz subor.py“ v skripte nahradí obsahom súboru. Nasadenie sa dá opakovať, nič nezdvojí.
"""
import base64, json, pathlib, sys

TU = pathlib.Path(__file__).parent
LEN_SERVERY = ("web_prijem", "web_diktat")  # volá ich n8n a server hovorov so svojím API kľúčom


def rozbal(nazov, vlozene=None):
    vlozene = vlozene if vlozene is not None else set()
    out = []
    for r in (TU / nazov).read_text().split("\n"):
        if r.startswith("# @vloz "):
            s = r.split()[2]
            if s not in vlozene:
                vlozene.add(s)
                out.append(rozbal(s, vlozene))
        else:
            out.append(r)
    return "\n".join(out)


if __name__ == "__main__":
    site = sys.argv[1] if len(sys.argv) > 1 else sys.exit("Zadajte site, napr. dev1.babylogroup.com")
    skripty = [{"name": f"Prehľad – {p.stem}", "script_type": "API", "api_method": p.stem, "allow_guest": 0 if p.stem in LEN_SERVERY else 1, "script": rozbal(p.name)}
               for p in sorted(TU.glob("web_*.py"))]
    for subor, meno, udalost in (("udalost_novy_klient.py", "Prehľad – nový klient z appky", "After Insert"),
                                 ("udalost_premenovany_klient.py", "Prehľad – premenovaný klient", "After Rename")):
        skripty.append({"name": meno, "script_type": "DocType Event", "reference_doctype": "Klient", "doctype_event": udalost, "script": rozbal(subor)})
    data = base64.b64encode(json.dumps({"struktura": (TU / "struktura.py").read_text(), "skripty": skripty}).encode()).decode()
    print(f"""cd ~/frappe-bench/sites && ../env/bin/python - <<'PY' 2>&1 | grep -v -e RuntimeWarning -e '^  '
import base64, json, frappe
frappe.init(site="{site}"); frappe.connect(); frappe.set_user("Administrator")
d = json.loads(base64.b64decode("{data}"))
ns = {{"__name__": "struktura"}}
exec(compile(d["struktura"], "struktura.py", "exec"), ns)
ns["spusti"]()
n = 0
for s in d["skripty"]:
    if frappe.db.exists("Server Script", s["name"]):
        doc = frappe.get_doc("Server Script", s["name"])
        if doc.script == s["script"] and int(doc.allow_guest or 0) == s.get("allow_guest", 0):
            continue
        doc.update(s)
        doc.save(ignore_permissions=True)
    else:
        doc = frappe.get_doc({{"doctype": "Server Script", "disabled": 0, **s}})
        doc.insert(ignore_permissions=True)
    n += 1
    print("Skript:", s["name"])
frappe.db.commit()
print("HOTOVO, zmenených skriptov:", n)
PY""")
