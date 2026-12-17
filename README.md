# Babylo – Prehľad klientov

Jednoduchá webová appka pre vedenie firmy a poradcov. Pri každom klientovi ukáže na jednom mieste
všetku komunikáciu a čas, ktorý mu firma venovala:

- **hovory** s dĺžkou, kto volal, a **AI zhrnutie** z AI zapisovateľa,
- **e-maily** od klienta (prídu cez n8n z Gmailu),
- **úlohy v Trelle**, ktoré z hovoru alebo e-mailu vytvoril n8n, s odkazom na kartu,
- **správy v chate** (len počty, obsah sa na serveri neukladá),
- súhrny: počet hovorov, čas na hovoroch, e-maily, úlohy, správy, kto s klientom komunikuje,
- **výkazy času:** poradca si zapíše čas na úlohe, e-maile, hovore alebo všeobecne na klientovi;
  hovory s klientmi sa do výkazu rátajú samé. Vedenie vidí čas všetkých poradcov, môže ho zapísať
  za poradcu (napr. keď ho nahlási ústne) a stiahne ho do Excelu.

Frappe ostáva backend a všetko je v ňom ďalej aj na časovej osi klienta (Activity).
Appka okrem výkazov času nič nemení.

## Ako to funguje

```
prehliadač ──► Next.js (Vercel) ──► Frappe API (server skripty) ──► databáza Frappe
```

- **Prihlásenie:** e-mail a heslo používateľa vo Frappe. Next.js si od Frappe vezme
  reláciu (`sid`) a uloží ju do bezpečného cookie (`httpOnly`). Prehliadač Frappe priamo nevolá.
- **Prístup:** overuje Frappe pri každom načítaní.
  - rola **Prehľad klientov** (alebo System Manager) = vedenie: všetko vrátane času všetkých poradcov;
    čas zapíše za vybraného poradcu a zmazať môže to, čo samo zapísalo,
  - rola **Poradca – web** = poradca: vidí klientov a ich komunikáciu, zapisuje a vidí len svoj čas.
    Účet sa spáruje s poradcom podľa e-mailu (e-mail používateľa = e-mail v doctype Poradca).
- **Údaje:** štyri server skripty vo Frappe (priečinok `frappe/`):
  - `prehlad_klienti` – zoznam klientov so súhrnom, posledné hovory a e-maily,
  - `prehlad_klient?klient=<ID>` – všetko o jednom klientovi,
  - `prehlad_zoznam?typ=hovory|emaily|ulohy` – hovory, e-maily alebo úlohy naprieč klientmi,
  - `prehlad_vykazy` – výkazy času: kto som, zoznam za obdobie, možnosti do formulára, zápis, zmazanie.
- **Výkazy času** sú v doctype **Vykaz casu** (poradca, dátum, minúty, klient, úloha / e-mail / hovor, popis).
  Hovory sa neukladajú druhýkrát, ich čas sa berie priamo z Denníka hovorov.

## Stránky

| Menu | Čo ukazuje |
| --- | --- |
| Prehľad | čísla za 30 dní, posledné hovory a e-maily, nové úlohy v Trelle |
| Klienti | tabuľka klientov s počtami a posledným kontaktom → detail klienta |
| Hovory | všetky hovory s témou zo zhrnutia → stránka hovoru so zhrnutím a úlohami |
| E-maily | všetky e-maily od klientov → stránka e-mailu s úlohami |
| Úlohy | úlohy z Trella s riešiteľom, termínom, zdrojom a odkazom na kartu; poradca tu zapíše čas |
| Výkazy | čas za mesiac po dňoch, súčty podľa klientov a poradcov, formulár na zápis, export do Excelu |

Detail klienta má záložky Všetko / Hovory / E-maily / Úlohy v Trelle, vpravo poradcov
a v číslach odpracovaný čas. Pri hovore a e-maile je vpravo odpracovaný čas na ňom aj na úlohách z neho.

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
   - „Prehľad klientov – výkazy“, API Method `prehlad_vykazy`, kód `frappe/prehlad_vykazy.py`
3. Rola **Prehľad klientov** (bez prístupu do desku) a používateľ s touto rolou.
   Rola **Poradca – web** (bez prístupu do desku) a pre každého poradcu používateľ s jeho e-mailom.
   Custom DocType **Vykaz casu** (modul Custom): polia `poradca` (Link Poradca), `datum` (Date),
   `minuty` (Int), `klient` (Link Klient), `uloha` a `email` (Link Communication), `hovor`
   (Link Dennik hovorov), `popis` (Small Text). Práva: System Manager všetko, Prehľad klientov čítanie.
4. Aby sa úlohy z Trella ukázali pri správnom hovore či maili, server skript
   „Os klienta – zápis z n8n“ ich prepojí so zdrojom (`in_reply_to`).
   Staršie úlohy appka priradí podľa predmetu.

Na dev1 je to všetko nastavené. Vedenie: `prehlad@bcs.test`, poradca: `test.poradca@bcs.test`.
Heslá sú v súbore s testovacími účtami (nie v repozitári).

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
