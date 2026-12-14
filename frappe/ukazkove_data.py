# Ukážkové dáta pre Prehľad klientov na dev1 (NIE na produkciu).
# 4 fiktívni klienti (značka „UKÁŽKA“, e-maily @ukazka.test) s hovormi a AI zhrnutiami,
# e-mailmi a správami v chate. Úlohy v Trelle k hovorom vytvorí skutočný n8n workflow
# (posiela sa mu zhrnutie hovoru), takže odkazy na karty sú skutočné.
# Spustenie: cd ~/frappe-bench/sites && ../env/bin/python - < ukazkove_data.py
# Zmazanie: ukazkove_data_zmazat.py

import json
import uuid

import frappe

frappe.init(site="dev1.babylogroup.com", sites_path=".")
frappe.connect()

ZNACKA = "UKÁŽKA"
P1 = ("Test Poradca", "test.poradca@bcs.test")
P2 = ("Test Poradca 2", "test.poradca2@bcs.test")

KLIENTI = [
    ("Ing. Róbert Kováč", "robert.kovac@ukazka.test"),
    ("Mária Horváthová", "maria.horvathova@ukazka.test"),
    ("Ján Novák", "jan.novak@ukazka.test"),
    ("Zuzana Szabóová", "zuzana.szaboova@ukazka.test"),
]

# (klient, poradca, začiatok, trvanie s, kto volal, zhrnutie alebo None, poslať do n8n)
HOVORY = [
    (0, P1, "2026-11-17 10:05:00", 842, "Poradca",
     "Téma: Uzávierka DPH za 3. štvrťrok a plán na leasing firemného auta.\n\n"
     "Zhrnutie: Poradca s pánom Kováčom prešiel priznanie k DPH za 3. štvrťrok, ktoré je podané a zaplatené. "
     "Pán Kováč plánuje na budúci rok kúpiť firemné dodávkové auto a zvažuje leasing alebo úver. "
     "Poradca vysvetlil, že pri leasingu si firma môže splátky uplatniť do nákladov priebežne. "
     "Dohodli sa, že sa k tomu vrátia, keď bude mať pán Kováč ponuky od predajcu.\n\n"
     "Dohodnuté kroky:\n- Klient: zohnať ponuky na leasing od dvoch predajcov.\n\n"
     "Dôležité údaje: Cena auta približne 38 000 € bez DPH. Firma: Kováč Stavby s. r. o.", False),
    (0, P1, "2026-12-01 09:30:00", 38, "Poradca", None, False),
    (0, P1, "2026-12-10 14:20:00", 1324, "Klient",
     "Téma: Porovnanie ponúk na leasing auta a ročná uzávierka firmy.\n\n"
     "Zhrnutie: Pán Kováč poslal dve ponuky na leasing dodávky (Toyota a Ford). Poradca ich porovnal: "
     "ponuka na Ford je celkovo lacnejšia o 1 900 €, no má vyššiu akontáciu. Pán Kováč sa prikláňa k Fordu. "
     "Hovorili aj o ročnej uzávierke: firma potrebuje do konca januára dodať všetky doklady za december.\n\n"
     "Dohodnuté kroky:\n- Lucia: pripraviť pre pána Kováča písomné porovnanie oboch ponúk leasingu do 17. 12. 2026.\n"
     "- Martin: poslať pánovi Kováčovi zoznam dokladov potrebných na ročnú uzávierku do 19. 12. 2026.\n\n"
     "Dôležité údaje: Ford Transit, akontácia 20 %, 48 mesiacov. Toyota Proace, akontácia 10 %, 60 mesiacov.", True),
    (1, P1, "2026-11-20 16:10:00", 1088, "Klient",
     "Téma: Refinancovanie hypotéky na byt v Bratislave.\n\n"
     "Zhrnutie: Pani Horváthovej sa na jar končí fixácia hypotéky a banka jej ponúkla úrok 4,1 %. "
     "Poradca vysvetlil možnosti: zostať v banke, refinancovať v inej banke alebo časť úveru mimoriadne splatiť. "
     "Pani Horváthová má úspory približne 12 000 € a zvažuje mimoriadnu splátku.\n\n"
     "Dohodnuté kroky:\n- Poradca: zistiť ponuky na refinancovanie v dvoch ďalších bankách.\n\n"
     "Dôležité údaje: Zostatok úveru 96 400 €, koniec fixácie 31. 3. 2027.", False),
    (1, P2, "2026-12-08 11:00:00", 547, "Poradca",
     "Téma: Ponuky bánk na refinancovanie a poistenie bytu.\n\n"
     "Zhrnutie: Poradca pani Horváthovej zhrnul ponuky: najlepšia je 3,6 % s fixáciou na 5 rokov. "
     "Pani Horváthová súhlasí, že refinancovanie pripravia. Pri refinancovaní banka vyžaduje nové poistenie bytu, "
     "pani Horváthová sa pýtala, či môže ponechať súčasnú poisťovňu.\n\n"
     "Dohodnuté kroky:\n- Jana: pripraviť žiadosť o refinancovanie a poslať ju pani Horváthovej na podpis do 16. 12. 2026.\n"
     "- Lucia: overiť, či banka uzná súčasné poistenie bytu pani Horváthovej, do 18. 12. 2026.\n\n"
     "Dôležité údaje: Úrok 3,6 %, fixácia 5 rokov, zostatok 96 400 €.", True),
    (2, P2, "2026-11-25 13:40:00", 655, "Klient",
     "Téma: Nesúhlas s faktúrou od dodávateľa obalov.\n\n"
     "Zhrnutie: Pán Novák dostal od dodávateľa faktúru vyššiu, ako bola dohodnutá cena. "
     "Poradca odporučil faktúru nezaplatiť celú, písomne ju reklamovať a uhradiť len nespornú časť.\n\n"
     "Dohodnuté kroky:\n- Klient: poslať dodávateľovi písomnú reklamáciu faktúry.\n\n"
     "Dôležité údaje: Faktúra 2026/1187, rozdiel 640 €.", False),
    (2, P2, "2026-12-11 10:15:00", 1562, "Poradca",
     "Téma: Noví zamestnanci e-shopu od januára a mzdy.\n\n"
     "Zhrnutie: Pán Novák od januára prijme dvoch zamestnancov do skladu. Poradca vysvetlil, čo treba pred nástupom: "
     "prihlásiť ich do Sociálnej poisťovne a zdravotnej poisťovne, pracovné zmluvy a mzdový výmer. "
     "Dohodli sa, že mzdy bude spracúvať Babylo. Pán Novák sa ešte pýtal na stravné lístky.\n\n"
     "Dohodnuté kroky:\n- Martin: pripraviť pracovné zmluvy pre dvoch nových zamestnancov pána Nováka do 22. 12. 2026.\n"
     "- Jana: poslať pánovi Novákovi ponuku na spracovanie miezd do 15. 12. 2026.\n\n"
     "Dôležité údaje: Nástup 2. 1. 2027, hrubá mzda 1 250 € mesačne, 2 osoby.", True),
    (3, P1, "2026-12-03 15:00:00", 1874, "Klient",
     "Téma: Dedičstvo rodinného domu v Nitre a jeho predaj.\n\n"
     "Zhrnutie: Pani Szabóová zdedila po mame rodinný dom v Nitre a chce ho predať. Poradca vysvetlil, "
     "že predaj zdedenej nehnuteľnosti je oslobodený od dane, ak ju vlastnila zosnulá viac ako 5 rokov. "
     "Pani Szabóová zatiaľ nemá právoplatné osvedčenie o dedičstve.\n\n"
     "Dohodnuté kroky:\n- Peter: overiť na katastri, odkedy bol dom vo vlastníctve mamy pani Szabóovej, do 16. 12. 2026.\n"
     "- Lucia: pripraviť pre pani Szabóovú postup pri predaji domu (kroky, dokumenty, poplatky) do 19. 12. 2026.\n\n"
     "Dôležité údaje: Rodinný dom, Nitra, odhadovaná cena 185 000 €.", True),
    (3, P1, "2026-12-12 09:10:00", 252, "Poradca",
     "Téma: Krátka kontrola stavu dedičského konania.\n\n"
     "Zhrnutie: Pani Szabóová potvrdila, že osvedčenie o dedičstve už je právoplatné a poslala ho e-mailom. "
     "Poradca potvrdil, že ho dostal a že predaj môže pokračovať.\n\n"
     "Dohodnuté kroky:\n- Žiadne nové kroky.\n\n"
     "Dôležité údaje: Osvedčenie o dedičstve právoplatné od 10. 12. 2026.", False),
]

# (klient, poradca, dátum, predmet, text)
MAILY = [
    (0, P1, "2026-11-28 08:42:00", "Faktúry za november",
     "Dobrý deň,\n\nv prílohe posielam faktúry za november. Chýba ešte faktúra za nájom skladu, tú pošlem budúci týždeň.\n\nS pozdravom\nRóbert Kováč\nKováč Stavby s. r. o."),
    (0, P1, "2026-12-09 17:15:00", "Ponuky na leasing",
     "Dobrý deň,\n\nposielam dve ponuky na leasing dodávky, ako sme sa bavili. Prosím o porovnanie, ktorá je pre firmu výhodnejšia.\n\nĎakujem,\nRóbert Kováč"),
    (1, P1, "2026-12-02 19:03:00", "Návrh zmluvy od banky",
     "Dobrý deň,\n\nbanka mi poslala návrh dodatku k úverovej zmluve. Môžete sa naň prosím pozrieť, kým ho podpíšem? Nie som si istá bodom o poplatkoch.\n\nVďaka,\nMária Horváthová"),
    (1, P2, "2026-12-09 10:20:00", "Otázka k poisteniu bytu",
     "Dobrý deň,\n\nmám poistenie bytu v súčasnej poisťovni do konca budúceho roka. Musím ho kvôli refinancovaniu meniť?\n\nS pozdravom\nMária Horváthová"),
    (2, P2, "2026-12-04 14:55:00", "Noví zamestnanci od januára",
     "Dobrý deň,\n\nod januára nastúpia do skladu dvaja noví ľudia. Čo všetko od nich potrebujete, aby sme to stihli do nástupu?\n\nJán Novák\nNovák e-shop"),
    (3, P1, "2026-12-05 09:31:00", "Osvedčenie o dedičstve",
     "Dobrý deň,\n\nnotár mi potvrdil, že osvedčenie o dedičstve bude právoplatné budúci týždeň. Hneď ako ho budem mať, pošlem ho.\n\nZuzana Szabóová"),
    (3, P1, "2026-12-13 18:47:00", "Máme kupujúceho na dom",
     "Dobrý deň,\n\nozval sa nám kupujúci na dom v Nitre, ponúka 179 000 €. Čo by ste odporučili? Môžeme sa zajtra alebo v pondelok spojiť?\n\nĎakujem,\nZuzana Szabóová"),
]

# (klient, poradca, dátum a čas, počet správ, koľko z nich poslal klient)
CHATY = [
    (0, P1, "2026-11-18 08:10:00", 4, 2), (0, P1, "2026-12-04 12:30:00", 6, 3), (0, P1, "2026-12-11 07:55:00", 3, 1),
    (1, P1, "2026-11-21 18:20:00", 5, 3), (1, P2, "2026-12-09 09:00:00", 8, 4), (1, P2, "2026-12-12 16:40:00", 2, 1),
    (2, P2, "2026-11-26 11:05:00", 3, 2), (2, P2, "2026-12-12 13:15:00", 7, 3),
    (3, P1, "2026-12-04 10:00:00", 2, 1), (3, P1, "2026-12-10 20:15:00", 9, 5), (3, P1, "2026-12-13 19:02:00", 4, 2),
]


def pridaj_minuty(datum, minuty):
    return frappe.utils.add_to_date(datum, minutes=minuty, as_string=True)


klienti = []
for meno, email in KLIENTI:
    if not frappe.db.exists("Klient", meno):
        k = frappe.get_doc({"doctype": "Klient", "username": meno, "email": email, "znacka_klienta": ZNACKA})
        k.insert(ignore_permissions=True, set_name=meno)
    klienti.append((meno, email))

na_n8n = []
for ki, (pmeno, pemail), zaciatok, trvanie, kto, zhrnutie, do_n8n in HOVORY:
    kmeno, kemail = klienti[ki]
    if frappe.db.exists("Dennik hovorov", {"klient": kmeno, "zaciatok_datum": zaciatok[:10], "zaciatok_cas": zaciatok[11:19]}):
        continue
    koniec = frappe.utils.add_to_date(zaciatok, seconds=trvanie, as_string=True)
    h = frappe.get_doc({
        "doctype": "Dennik hovorov",
        "klient": kmeno,
        "poradca": pmeno,
        "trvanie_s": trvanie,
        "kto_volal": kto,
        "zaciatok_datum": zaciatok[:10], "zaciatok_cas": zaciatok[11:19],
        "koniec_datum": koniec[:10], "koniec_cas": koniec[11:19],
        "ai_stav": "Hotové" if zhrnutie else ("Bez záznamu" if trvanie > 0 else ""),
        "ai_zhrnutie": zhrnutie or "",
        "ucastnici": [
            {"meno": pmeno, "email": pemail, "pridany": zaciatok},
            {"meno": kmeno, "email": kemail, "pridany": zaciatok},
        ],
        "creation": zaciatok,
    })
    h.insert(ignore_permissions=True)
    if do_n8n:
        na_n8n.append({
            "call_id": h.name,
            "ucastnici": [{"meno": pmeno, "email": pemail}, {"meno": kmeno, "email": kemail}],
            "zhrnutie": zhrnutie,
            "koniec": koniec,
        })

for ki, (pmeno, pemail), datum, predmet, text in MAILY:
    kmeno, kemail = klienti[ki]
    mid = "<ukazka-" + frappe.scrub(kmeno) + "-" + datum[:10] + "@ukazka.test>"
    if frappe.db.exists("Communication", {"message_id": mid}):
        continue
    obsah = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\n", "<br>")
    c = frappe.get_doc({
        "doctype": "Communication",
        "communication_type": "Communication",
        "communication_medium": "Email",
        "sent_or_received": "Received",
        "status": "Linked",
        "sender": kemail,
        "subject": predmet,
        "content": "<p>" + obsah + "</p>",
        "communication_date": datum,
        "message_id": mid,
    })
    c.append("timeline_links", {"link_doctype": "Klient", "link_name": kmeno})
    c.append("timeline_links", {"link_doctype": "Poradca", "link_name": pmeno})
    c.insert(ignore_permissions=True)

for ki, (pmeno, pemail), zaciatok, pocet, od_klienta in CHATY:
    kmeno, kemail = klienti[ki]
    if frappe.db.exists("Aktivita sprav", {"klient": kmeno, "datum_cas": zaciatok}):
        continue
    for i in range(pocet):
        # striedajú sa, kým majú obaja čo poslať, zvyšok pošle ten, kto písal viac
        m = min(od_klienta, pocet - od_klienta)
        od_k = (i % 2 == 0) if i < 2 * m else (od_klienta > pocet - od_klienta)
        sid = str(uuid.uuid4()).upper()
        frappe.get_doc({
            "doctype": "Aktivita sprav",
            "sprava_id": sid,
            "datum_cas": pridaj_minuty(zaciatok, i * 3),
            "odosielatel": kemail if od_k else pemail,
            "prijemca": pemail if od_k else kemail,
            "typ": "subor" if i == pocet - 1 and pocet > 5 else "text",
            "klient": kmeno,
            "poradca": pmeno,
        }).insert(ignore_permissions=True, set_name=sid)

frappe.db.commit()
print("KLIENTI", [k[0] for k in klienti])
print("N8N_JSON", json.dumps(na_n8n, ensure_ascii=False))
print("POCTY", frappe.db.count("Dennik hovorov", {"klient": ["in", [k[0] for k in klienti]]}),
      frappe.db.count("Aktivita sprav", {"klient": ["in", [k[0] for k in klienti]]}))
