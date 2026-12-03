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

Ai nevoie de Docker (pentru MongoDB) și Python. Prima dată:

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env          # apoi pune o cheie lungă la JWT_SECRET (vezi comentariul din fișier)
docker compose up -d          # pornește MongoDB pe calculatorul tău
.venv/bin/python scripts/seed.py          # pune articolele de test în baza de date
.venv/bin/python scripts/create_admin.py  # îți creezi contul de administrator (îți cere email și parolă)
```

Apoi, de fiecare dată:

```bash
.venv/bin/python run.py
```

API-ul e la http://localhost:5000/api (de ex. http://localhost:5000/api/posts). Testele: `.venv/bin/python -m pytest`.

### Ce protecții are backend-ul

| Problemă | Cum ne apărăm | Unde |
|---|---|---|
| Parole furate din baza de date | Se salvează doar un hash scrypt, nu parola | `routes/auth.py` |
| Ghicirea parolei | Cel mult 5 încercări pe minut | `routes/auth.py` |
| Furtul sesiunii prin JavaScript (XSS) | Token JWT în cookie httpOnly, care expiră în 15 minute | `config.py` |
| Cereri trimise din alt site (CSRF) | Antet X-CSRF-TOKEN obligatoriu la modificări | `config.py` |
| Injecție NoSQL (`{"$ne": ""}`) | Pydantic verifică tipurile, iar cheile cu `$` sunt refuzate | `security.py`, `schemas.py` |
| Cod strecurat în articole (XSS) | HTML-ul e curățat cu nh3 | `security.py` |
| Câmpuri în plus (ex. `"views": 999`) | Pydantic refuză câmpurile necunoscute | `schemas.py` |
| Fișiere deghizate în poze | Pillow verifică fișierul, care e salvat cu nume aleator | `routes/uploads.py` |
| Erori care dezvăluie detalii | Răspuns generic, detaliile merg doar în log | `errors.py` |

### Ce face backend-ul ca să ducă trafic mare

- **Indexuri** în MongoDB, pentru adresă, dată, categorie și căutare (`db.py`).
- **Listă paginată**, de cel mult 24 de articole, fără textul întreg.
- **Cache**: browserul păstrează lista 60 de secunde, iar dacă nimic nu s-a schimbat, serverul răspunde „304”.
- **Vizualizări și click-uri numărate cu `$inc`**, direct în baza de date, ca să nu se piardă nimic când vin mulți deodată.
- **Poze micșorate** în 4 mărimi WebP, păstrate în cache un an.
- **La publicare**: `gunicorn` cu mai multe procese, Redis pentru limitele de cereri, MongoDB Atlas și un CDN pentru poze.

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
