# Concordia Venture — Factuur & Boekhouden

Twee beveiligde pagina's, volledig gratis te hosten op Vercel (Edge Functions,
geen database):

- `index.html` — factuurgenerator
- `boekhouden.html` — overzicht van omzet, uitgaven en BTW
- `login.html` / `setup.html` — inloggen en eenmalige accountconfiguratie
- `middleware.js` — blokkeert index.html en boekhouden.html zonder geldige sessie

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
