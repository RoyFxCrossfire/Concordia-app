# Concordia Venture — Factuur & Boekhouden

Twee pagina's, volledig gratis te hosten op Vercel:

- `index.html` — factuurgenerator
- `boekhouden.html` — overzicht van omzet, uitgaven en BTW

## Belangrijk: opslag is lokaal per browser

Facturen en uitgaven worden opgeslagen in `localStorage` van je browser.
Dat betekent: gratis, geen database nodig, maar de data staat alleen op het
apparaat/browser waarin je hem hebt ingevoerd. Wissel je van laptop of
browser, dan begin je met een lege lijst. Voor een simpele eenmanszaak is
dit meestal prima; laat het weten als je toch cross-device opslag wilt
(dat vraagt een echte database, bijvoorbeeld Vercel Postgres — ook met een
gratis tier).

## Zet het op GitHub

```bash
cd concordia-app
git init
git add .
git commit -m "Concordia Venture factuur en boekhouden"
git branch -M main
git remote add origin https://github.com/<jouw-gebruikersnaam>/concordia-venture.git
git push -u origin main
```

## Importeer in Vercel

1. Ga naar [vercel.com](https://vercel.com) en log in (gratis Hobby-plan).
2. Klik "Add New… > Project" en kies de zojuist gepushte GitHub-repo.
3. Framework preset: "Other".
4. Klik "Deploy".

Je site staat dan live op `https://<projectnaam>.vercel.app`.

## Later: klant automatisch opzoeken via KvK

Nu je nog maar één vaste klant hebt, is dat niet nodig — je vult de
klantgegevens gewoon zelf in op de factuurpagina. Krijg je meer klanten en
wil je dat automatiseren, dan kan dat via de gratis KvK Zoeken API
(developers.kvk.nl, aanvragen met je eigen KvK-nummer). Zeg het gewoon
wanneer je zover bent, dan bouw ik die koppeling erbij.
