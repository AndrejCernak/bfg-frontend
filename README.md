# Babylo – prehľad klientov

Web pre poradcov a vedenie. Na jednom mieste je pri každom klientovi komunikácia, úlohy a odpracovaný čas:

- **Klienti:** firma, úrad alebo človek. Má e-maily, domény, IČO, kontext a ľudí z mobilnej appky.
- **Úlohy:** nástenka so stĺpcom pre každého poradcu a stĺpcom „Na rozdelenie“. Pripravuje ich AI z e-mailov
  a hovorov, pridať úlohu môže každý komukoľvek.
- **E-maily a hovory:** hovory aj so zhrnutím od AI. E-maily, pri ktorých sa nevie klient, čakajú v Nezaradených.
- **Výkazy a reporty:** zapísaná práca a hovory, od–do, export do Excelu a CSV.
- **Claude:** cez MCP vie to isté, len nič nezmaže.

## Ako to funguje

```
prehliadač ─► Next.js (Vercel) ─► Frappe (server skripty web_*) ─► databáza
Claude ─────► /mcp ────────────┘         ▲
e-maily, hovory ─► n8n ─► Claude API ────┘ (web_prijem)
```

Práva a pravidlá overuje vždy Frappe. Prehliadač ani Claude ho nevolajú priamo.

### Prihlásenie

Poradca sa prihlasuje rovnakým e-mailom a heslom ako v mobilnej appke. Vedenie, ktoré v appke nie je, účtom vo Frappe
s rolou „Prehľad klientov“. Frappe vydá token, v databáze je len jeho odtlačok (doctype **Web relacia**),
v prehliadači je v `httpOnly` cookie. Každý vidí všetko vrátane času ostatných. Poradca zapisuje len svoj čas, vedenie aj za iného.

### Komu patrí e-mail

Rozhoduje odosielateľ, nie to, koho sa správa týka:

1. presná e-mailová adresa klienta,
2. doména klienta (aj jej subdomény), verejné domény ako gmail.com sa nikdy nepoužijú,
3. keď odosielateľa nepoznáme: IČO alebo iný identifikátor v texte,
4. AI podľa kontextu klientov, ak si je istá,
5. inak Nezaradené. Pri ručnom zaradení sa dá zapamätať adresa alebo celá doména.

### Stavy úloh

**Aktívna → Dokončená** alebo **Zrušená**. Čas sa zapisuje len na aktívnu úlohu. Kým na nej nie je žiadny čas, dá sa zrušiť,
potom už len dokončiť.

### Claude

Adresa `https://<web>/mcp` sa v Claude pridá v Customize → Connectors → Add → Add custom connector. Claude otvorí prihlásenie na tomto webe
a stránku so súhlasom. Prepojenie sa ruší v Nastaveniach.

- Pripojiť sa smie len Claude a Claude Code, zoznam je v `lib/oauth.ts`.
- Nástroje sú v `lib/mcp.ts`. Mazanie medzi nimi nie je a odmieta ho aj Frappe.
- Úloha vytvorená cez Claude má v údajoch „cez Claude“.

## Spustenie u seba

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Nasadenie

**Frappe** (server skripty zapnuté v `common_site_config`): doctypy, polia, skripty aj presun starších údajov urobí jeden príkaz.
Dá sa spustiť opakovane.

```bash
python3 frappe/web/nasad.py dev1.babylogroup.com | ssh -T bcs-dev babylo-dev
```

Používateľ, ktorým posiela správy n8n, potrebuje rolu „Os klienta“.

**Web:** Vercel nasadí každý push do vetvy `main`. Potrebuje len premennú `FRAPPE_URL`.

## Starší web

Skripty `frappe/prehlad_*.py` používa verzia webu spred prestavby. Po nasadení novej sa dajú vo Frappe vypnúť a zmazať.

`frappe/ukazkove_data.py` založí fiktívnych klientov (značka „UKÁŽKA“, adresy `@ukazka.test`), `frappe/ukazkove_data_zmazat.py` ich zmaže.
