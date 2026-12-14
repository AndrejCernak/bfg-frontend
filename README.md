# Babylo – Prehľad klientov

Jednoduchá webová appka pre vedenie firmy. Pri každom klientovi ukáže na jednom mieste
všetku komunikáciu:

- **hovory** s dĺžkou, kto volal, a **AI zhrnutie** z AI zapisovateľa,
- **e-maily** od klienta (prídu cez n8n z Gmailu),
- **úlohy v Trelle**, ktoré z hovoru alebo e-mailu vytvoril n8n, s odkazom na kartu,
- **správy v chate** (len počty, obsah sa na serveri neukladá),
- súhrny: počet hovorov, čas na hovoroch, e-maily, úlohy, správy, kto s klientom komunikuje.

Frappe ostáva backend a všetko je v ňom ďalej aj na časovej osi klienta (Activity).
Táto appka údaje len zobrazuje, nič nemení.

## Ako to funguje

```
prehliadač ──► Next.js (Vercel) ──► Frappe API (server skripty) ──► databáza Frappe
```

- **Prihlásenie:** e-mail a heslo používateľa vo Frappe. Next.js si od Frappe vezme
  reláciu (`sid`) a uloží ju do bezpečného cookie (`httpOnly`). Prehliadač Frappe priamo nevolá.
- **Prístup:** len používateľ s rolou **Prehľad klientov** (alebo System Manager).
  Overuje to Frappe pri každom načítaní.
- **Údaje:** tri server skripty vo Frappe (priečinok `frappe/`):
  - `prehlad_klienti` – zoznam klientov so súhrnom, posledné hovory a e-maily,
  - `prehlad_klient?klient=<ID>` – všetko o jednom klientovi,
  - `prehlad_zoznam?typ=hovory|emaily|ulohy` – hovory, e-maily alebo úlohy naprieč klientmi.

## Stránky

| Menu | Čo ukazuje |
| --- | --- |
| Prehľad | čísla za 30 dní, posledné hovory a e-maily, nové úlohy v Trelle |
| Klienti | tabuľka klientov s počtami a posledným kontaktom → detail klienta |
| Hovory | všetky hovory s témou zo zhrnutia → stránka hovoru so zhrnutím a úlohami |
| E-maily | všetky e-maily od klientov → stránka e-mailu s úlohami |
| Úlohy | úlohy z Trella s riešiteľom, termínom, zdrojom a odkazom na kartu |

Detail klienta má záložky Všetko / Hovory / E-maily / Úlohy v Trelle a vpravo poradcov.

## Spustenie u seba

```bash
cp .env.example .env.local   # FRAPPE_URL=https://dev1.babylogroup.com
npm install
npm run dev
```

## Nastavenie vo Frappe (raz, na každom serveri)

1. Server Scripts musia byť zapnuté (`server_script_enabled` v common_site_config).
2. Server Script typu **API**:
   - „Prehľad klientov – zoznam“, API Method `prehlad_klienti`, kód `frappe/prehlad_klienti.py`
   - „Prehľad klientov – detail“, API Method `prehlad_klient`, kód `frappe/prehlad_klient.py`
   - „Prehľad klientov – zoznamy“, API Method `prehlad_zoznam`, kód `frappe/prehlad_zoznam.py`
3. Rola **Prehľad klientov** (bez prístupu do desku) a používateľ s touto rolou.
4. Aby sa úlohy z Trella ukázali pri správnom hovore či maili, server skript
   „Os klienta – zápis z n8n“ ich prepojí so zdrojom (`in_reply_to`).
   Staršie úlohy appka priradí podľa predmetu.

Na dev1 je to všetko nastavené. Používateľ: `prehlad@bcs.test`, heslo je v súbore
s testovacími účtami (nie v repozitári).

## Nasadenie na Vercel

1. Nahrať tento priečinok do GitHub repozitára a vo Verceli dať **Add New → Project → Import**.
2. Framework sa nastaví sám (Next.js). Nič netreba meniť.
3. **Environment Variables:**
   - `FRAPPE_URL` = `https://dev1.babylogroup.com` (neskôr adresa produkčného Frappe)
   - `TRELLO_NASTENKA_URL` = odkaz na nástenku úloh v Trelle (nepovinné, pridá tlačidlo)
4. **Deploy.** Server beží vo Frankfurte (`vercel.json`), blízko Frappe.

## Ukážkové dáta na dev1

`frappe/ukazkove_data.py` založí 4 fiktívnych klientov (značka „UKÁŽKA“, e-maily `@ukazka.test`)
s hovormi, AI zhrnutiami, e-mailmi a správami. Úlohy k hovorom vytvoril skutočný n8n workflow,
takže karty v Trelle (testovacia nástenka „Úlohy (TEST)“) existujú.
Zmazanie: `frappe/ukazkove_data_zmazat.py` (karty v Trelle treba zavrieť ručne).
