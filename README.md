# Concordia Venture — Factuur & Boekhouden

Volledig gratis te hosten op Vercel (Edge Functions, geen database):

- `index.html` — **publieke voorpagina** (wie is Concordia Venture, wat doen we) — voor iedereen zichtbaar, geen login nodig
- `factuur.html` — factuurgenerator (beveiligd, alleen voor jou)
- `boekhouden.html` — overzicht van omzet, uitgaven en BTW (beveiligd)
- `login.html` / `setup.html` — inloggen en eenmalige accountconfiguratie. Deze
  pagina's staan nergens gelinkt op de publieke voorpagina — bereikbaar via
  een directe link (bookmark 'm), maar niet geheim: iedereen die de URL raadt
  komt op een login-scherm, niet zomaar bij je gegevens.
- `middleware.js` — blokkeert factuur.html en boekhouden.html zonder geldige sessie

## Belangrijk: opslag van facturen/uitgaven is lokaal per browser

Facturen en uitgaven staan in `localStorage` van je browser. Gratis, geen
database nodig, maar de data staat alleen op het apparaat/browser waarin je
ze hebt ingevoerd.

## Belangrijk: hoe de login werkt (geen database)

Er is geen gebruikersdatabase. In plaats daarvan staan je inloggegevens als
omgevingsvariabelen in Vercel:

- `ADMIN_EMAIL` — je e-mailadres
- `ADMIN_PASSWORD_HASH` — gehashed wachtwoord (nooit het wachtwoord zelf)
- `ADMIN_TOTP_SECRET` — de geheime sleutel van je authenticator-app
- `SESSION_SECRET` — willekeurige string om sessies mee te ondertekenen
- `SETUP_SECRET` — willekeurige string die je zelf verzint, alleen nodig om
  eenmalig /setup.html te mogen gebruiken

Dit betekent: één account (jijzelf), geen gedoe met een database, en alles
blijft binnen het gratis Vercel Hobby-plan.

## Zet het op GitHub

```bash
cd concordia-app
git init
git add .
git commit -m "Concordia Venture factuur, boekhouden en login"
git branch -M main
git remote add origin https://github.com/<jouw-gebruikersnaam>/concordia-venture.git
git push -u origin main
```

## Importeer in Vercel

1. Ga naar [vercel.com](https://vercel.com) en log in (gratis Hobby-plan).
2. Klik "Add New… > Project" en kies de GitHub-repo.
3. **Voordat je op Deploy klikt**: ga naar Settings > Environment Variables
   en zet vast twee waarden:
   - `SETUP_SECRET` — verzin zelf een lange willekeurige string
   - `SESSION_SECRET` — verzin zelf een andere lange willekeurige string
     (bijvoorbeeld met `openssl rand -hex 32`, of gewoon een lang wachtwoord)
4. Klik "Deploy".

## Account instellen (eenmalig)

1. Ga naar `https://<jouw-project>.vercel.app/setup.html`.
2. Vul in: de `SETUP_SECRET` die je in Vercel hebt gezet, je e-mailadres en
   een wachtwoord (min. 8 tekens).
3. Scan de QR-code met een authenticator-app (Google Authenticator, Authy,
   1Password, etc.).
4. Kopieer de drie getoonde waarden (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`,
   `ADMIN_TOTP_SECRET`) naar Vercel > Settings > Environment Variables.
5. Redeploy het project (Vercel doet dit automatisch bij een nieuwe push,
   of klik "Redeploy" in het dashboard).
6. Ga naar `/login.html` en log in met e-mail, wachtwoord en de 6-cijferige
   code uit je authenticator-app.

Na deze stap kun je `/setup.html` laten staan — zonder de juiste
`SETUP_SECRET` kan niemand hem gebruiken. Wil je 'm helemaal dichttimmeren,
verwijder dan `setup.html` en `api/setup.js` uit de repo.

## Later: klant automatisch opzoeken via KvK

Nu je nog maar één vaste klant hebt, is dat niet nodig — je vult de
klantgegevens gewoon zelf in op de factuurpagina. Zeg het wanneer je zover
bent, dan bouw ik die koppeling erbij.

## Lokaal testen

```bash
npx vercel dev
```

## Koppeling met e-Boekhouden.nl

Facturen (incl. klant als relatie) en losse uitgaven kun je met één klik
doorsturen naar e-Boekhouden.nl via hun REST API. Geen gok-werk: dit is
gebouwd tegen de schema's uit hun eigen Swagger-documentatie.

### Benodigde omgevingsvariabelen in Vercel

**Verplicht:**
- `EBOEKHOUDEN_API_TOKEN` — je API-token (e-Boekhouden.nl > Instellingen >
  Koppelingen > e-Boekhouden API)
- `EBOEKHOUDEN_TEMPLATE_ID` — het ID van je factuursjabloon. Vind je via
  Swagger: `GET /v1/invoicetemplate` (met je token bij "Authorize" of als
  header) en "Try it out".
- `EBOEKHOUDEN_REVENUE_LEDGER_ID` — de omzetrekening waarop factuurregels
  geboekt worden (bijv. "8000 Omzet groep 1"). Vind je via `GET /v1/ledger`.
- `EBOEKHOUDEN_BANK_LEDGER_ID` — grootboek-ID van de rekening waarmee je
  uitgaven betaalt (bijv. je zakelijke bankrekening). Vind je via
  `GET /v1/ledger`.
- `EBOEKHOUDEN_EXPENSE_LEDGER_ID` — standaard kostenrekening, gebruikt als
  fallback (in de praktijk kies je nu per uitgave een categorie in de app
  zelf — zie hieronder).

**Optioneel (alleen nodig als je 0% BTW of BTW-verlegd gebruikt):**
- `EBOEKHOUDEN_VAT_CODE_ZERO` — BTW-code voor 0%/verlegd bij facturen
- `EBOEKHOUDEN_VAT_CODE_EXPENSE_ZERO` — BTW-code voor 0% bij uitgaven

  Zoek de juiste waarde op via `GET /v1/vatcode` in Swagger voordat je een
  0%-factuur of -uitgave synct — zonder deze variabele geeft de sync een
  duidelijke foutmelding in plaats van een gok.

21% en 9% zijn al goed ingesteld (`HOOG_VERK_21`/`LAAG_VERK_9` voor
verkoop, `HOOG_INK_21`/`LAAG_INK_9` voor inkoop) — dit zijn de standaard
e-Boekhouden-codes, maar test één factuur/uitgave om te bevestigen dat ze
kloppen voor jouw administratie.

### Hoe het werkt

- **Factuur:** klik op "Sync naar e-Boekhouden" op de factuurpagina. De
  eerste keer wordt de klant als nieuwe relatie aangemaakt; daarna wordt
  diezelfde relatie hergebruikt (het relatie-ID wordt lokaal onthouden per
  klant, samen met de andere klantgegevens).
- **Uitgave:** klik op "Sync" naast een uitgave op de boekhouden-pagina.
  Wordt geboekt als een "Money sent"-mutatie. Eenmaal gesynct kan een
  uitgave niet nogmaals gesynct worden (voorkomt dubbele boekingen).
- Adresvelden worden best-effort gesplitst (straat op regel 1, postcode +
  plaats op regel 2) — controleer na de eerste sync of dit goed is
  overgekomen in e-Boekhouden.nl.

### Kostencategorieën per uitgave

Bij het toevoegen van een uitgave kies je nu een categorie (bijv. "Reis- en
verblijfkosten", "Kilometervergoeding", "Telefoon en internet"). Elke
categorie is gekoppeld aan de bijbehorende grootboekrekening uit jouw
e-Boekhouden-administratie — die koppeling staat vast in `boekhouden.html`
(`EXPENSE_CATEGORIES`). Gebruik je een rekening die niet in het lijstje
staat, voeg 'm toe in dat bestand met het juiste `id` (op te zoeken via
`GET /v1/ledger`).
