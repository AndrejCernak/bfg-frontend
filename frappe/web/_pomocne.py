# ---- Spoločné pomôcky (vkladá nasad.py) ----


def sql(dotaz, parametre=None):
    return frappe.db.sql(dotaz, parametre or {}, as_dict=True)


def cas(x):
    return str(x)[:19] if x else None


def param(meno, predvolene=""):
    h = frappe.form_dict.get(meno)
    return predvolene if h is None else str(h).strip()


def param_zoznam(meno):
    """Zoznam z JSON tela (alebo text s JSON-om)."""
    h = frappe.form_dict.get(meno)
    if isinstance(h, str):
        h = json.loads(h) if h.strip() else []
    return h or []


def param_datum(meno, predvolene=None):
    s = param(meno)
    if not s:
        return predvolene
    try:
        return frappe.utils.getdate(s)
    except Exception:
        frappe.throw("Neplatný dátum: " + s)


def tema_zo_zhrnutia(text):
    for riadok in str(text or "").split("\n"):
        r = riadok.strip()
        if r.lower().startswith("téma:") or r.lower().startswith("tema:"):
            return r.split(":", 1)[1].strip().rstrip(".")
    return ""


def emaily_z(text):
    out = []
    t = str(text or "")
    for ch in "<>,;()\"'[]\n\t\r":
        t = t.replace(ch, " ")
    for w in t.replace("mailto:", " ").split(" "):
        w = w.strip().strip(".:").lower()
        if "@" in w and "." in w.split("@")[-1] and w not in out:
            out.append(w)
    return out


def trvanie_text(minuty):
    m = int(minuty or 0)
    if m < 60:
        return str(m) + " min"
    return str(m // 60) + " h" + ((" " + str(m % 60) + " min") if m % 60 else "")
