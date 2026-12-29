# ---- Poznámky, ktoré poradca nadiktoval po hovore (vkladá nasad.py) ----


def nacitaj_diktaty(hovory):
    """{id hovoru: [poznámky]}, najstaršie hore."""
    out = {}
    if not hovory:
        return out
    for d in sql(
        """select name, hovor, poradca, stav, sekundy, prepis, nahravka, creation from `tabDiktat`
           where hovor in %(h)s order by creation""",
        {"h": tuple(hovory)},
    ):
        out[d.hovor] = out.get(d.hovor, []) + [{
            "id": d.name,
            "poradca_meno": PORADCOVIA.get(d.poradca, d.poradca or ""),
            "stav": d.stav or "",
            "sekundy": int(d.sekundy or 0),
            "prepis": d.prepis or "",
            "nahravka": bool(d.nahravka),
            "datum": cas(d.creation),
        }]
    return out
