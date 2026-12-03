# Jurnal Boho

Un blog cu aspect inspirat de tema Shopify „Cindy”, refăcut de la zero cu cod propriu.
Planul complet: [Blog în stil Cindy: stack și structura proiectului](https://claude.ai/artifact/5HHsZzcCgNFxAYDdJfDtm1).

| Folder | Ce este | Faza |
|---|---|---|
| `frontend/` | Site-ul, în Angular (rulat cu Node.js) | 1 |
| `backend/` | API-ul, în Flask (Python) | 2 |
| `reference/` | Capturile tale de ecran cu demo-ul. Rămân doar pe calculator (sunt în `.gitignore`). | 1 |

MongoDB intră în Faza 2. Deocamdată articolele sunt inventate, în `frontend/src/app/core/mock/posts.mock.ts`.

## Cum pornești site-ul (frontend)

Ai nevoie de Node.js (versiunea LTS). Prima dată:

```bash
cd frontend
npm install
```

Apoi, de fiecare dată:

```bash
npx ng serve
```

Deschide http://localhost:4200. Când salvezi un fișier, pagina se reîncarcă singură.

Alte comenzi utile:

- `npx ng build` construiește varianta finală în `frontend/dist/`.
- `npx ng test` rulează testele.
- `npx ng generate component sections/numele-sectiunii` creează o componentă nouă (cele trei fișiere .ts, .html, .scss).

## Cum pornești API-ul (backend)

Prima dată:

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
```

Apoi:

```bash
.venv/bin/python run.py
```

Verifică http://localhost:5000/api/health: trebuie să vezi `{"status": "ok"}`. Testele: `.venv/bin/python -m pytest`.

## Unde găsești ce, în frontend

```
src/
├── styles/_tokens.scss   ← culori, fonturi, spațieri. Începe de aici dacă vrei să schimbi aspectul.
├── app/
│   ├── layout/           ← ce apare pe fiecare pagină: bandă anunț, header, footer
│   ├── sections/         ← secțiunile mari (hero, marquee, grila de articole...)
│   ├── shared/           ← bucăți mici refolosite (cardul de articol, icône, paginare)
│   ├── pages/            ← câte o componentă pentru fiecare pagină (adresă)
│   ├── core/             ← date: modelul Post, datele inventate, PostsService, setările site-ului
│   ├── app.routes.ts     ← ce pagină se deschide la ce adresă
│   └── app.ts            ← scheletul comun al tuturor paginilor
public/images/            ← imagini temporare (desene simple, făcute de noi)
```

Numele blogului, meniul și linkurile sociale se schimbă în `src/app/core/site.config.ts`.

## Ce copiem și ce nu

Tema Cindy e plătită și licențiată doar pentru Shopify. Am refăcut aspectul (aranjare, proporții, culori)
cu cod scris de la zero. Nu folosim fișierele temei, imaginile sau videoclipurile din demo, textele, logo-ul,
numele „Cindy” sau fontul plătit al temei. Fonturile sunt gratuite, de pe Google Fonts.
Imaginile din `public/images/` sunt temporare: le înlocuiești cu fotografiile tale sau cu imagini de pe Unsplash/Pexels.
