# Ask Me Anything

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
- **Cache**: browserul întreabă serverul de fiecare dată, dar dacă nimic nu s-a schimbat, serverul răspunde scurt „304” (fără date). Așa un articol retras dispare imediat. Un CDN din față poate ține răspunsurile un minut (s-maxage).
- **Vizualizări și click-uri numărate cu `$inc`**, direct în baza de date, ca să nu se piardă nimic când vin mulți deodată.
- **Poze micșorate** în 4 mărimi WebP, păstrate în cache un an.
- **Cache pe server (Redis)**: lista de articole stă în Redis 1 minut, iar un articol deschis 5 minute; la orice modificare din admin, cache-ul se golește singur.
- **Mai multe procese**: `gunicorn` cu 4 procese, care împart același Redis (deci și aceleași limite de cereri).

## API-ul, din programe (curl, Postman, scripturi)

Tot ce faci pe site poți face și din programe, cu o **cheie API** (Contul meu → Chei API).
Exemplele cu `curl` și Python, lista rutelor și codurile de răspuns sunt în [`docs/api.md`](docs/api.md).
Pentru Postman, importă [`docs/postman_collection.json`](docs/postman_collection.json).

Testul de securitate încearcă atacurile obișnuite (injecții, cod strecurat, fișiere deghizate, ghicitul parolei) și spune dacă sunt blocate:

```bash
cd backend && .venv/bin/python scripts/security_check.py
```

## Newsletterul

Cum merge, pe scurt:

1. Cititorul își scrie emailul pe site → primește un email „Confirmă abonarea”.
2. Apasă butonul din email → e abonat (pagina `/newsletter/confirmare`). Fără confirmare nu primește nimic: așa cere GDPR și așa scăpăm de roboți.
3. **Când publici un articol**, toți abonații confirmați primesc automat un email cu el. O singură dată per articol: dacă îl editezi după, nu se mai trimite. O ciornă se trimite abia când o publici.
4. Fiecare email are jos „Dezabonează-te” (pagina `/newsletter/dezabonare`, unde cititorul poate spune și de ce pleacă), plus butonul de dezabonare dintr-un click din Gmail și Apple Mail.

Emailurile arată ca site-ul (aceleași culori și fonturi) și au și o variantă text simplu. Șabloanele sunt în `backend/app/templates/email/`.

**Ca să vezi emailurile local:** `docker compose up -d` din `backend/` pornește și Mailpit, o cutie poștală de test. Tot ce trimite backend-ul ajunge la http://localhost:8025 și nu pleacă nicăieri. (În varianta Docker de mai jos, Mailpit e la http://localhost:8026.)

**La publicare:** îți faci cont la un serviciu de email (Brevo, Resend, Amazon SES etc.), îți verifici domeniul (înregistrările SPF, DKIM și DMARC pe care ți le dă serviciul) și pui datele SMTP în `.env.prod`. Fără verificarea domeniului, emailurile ajung în Spam.

Statisticile (abonați activi, câți au plecat în ultimele 30 de zile și de ce) sunt la `GET /api/admin/newsletter`.

## Cum pornești tot site-ul, ca la publicare (Docker)

Aici rulează 4 „containere” (mini-calculatoare izolate), pornite dintr-o singură comandă:

| Container | Ce face |
|---|---|
| **nginx** | Ușa de la intrare (portul 80). Trimite paginile Angular gata construite, pozele din `/uploads` și dă mai departe cererile `/api` la backend. Comprimă fișierele (gzip), pune antete de securitate și limitează cererile (20 pe secundă pe API, 5 pe minut la login). |
| **backend** | Flask + gunicorn (4 procese). Nu e accesibil direct din afară, doar prin nginx. |
| **mongo** | Baza de date, cu utilizator și parolă. Fără port deschis spre exterior. |
| **redis** | Memorie rapidă: cache pentru liste și numărătoarea limitelor de cereri, comună pentru toate procesele. |

Prima dată:

```bash
cp .env.prod.example .env.prod     # apoi completează parolele și cheia (vezi comentariile)
docker compose -f compose.prod.yml --env-file .env.prod up -d --build
docker compose -f compose.prod.yml --env-file .env.prod exec backend python scripts/seed.py
docker compose -f compose.prod.yml --env-file .env.prod exec backend python scripts/create_admin.py
```

Site-ul e apoi la http://localhost. Oprire: `docker compose -f compose.prod.yml --env-file .env.prod down` (datele rămân în volume).

**Când îl pui pe un server real:**

1. Pune un domeniu și HTTPS (de ex. cu Caddy sau certbot în fața lui nginx), apoi în `.env.prod` pune `COOKIE_SECURE=1` și decomentează linia HSTS din `deploy/nginx/default.conf`.
2. Fă backup la baza de date (`mongodump`) și la volumul `uploads`.
3. Dacă traficul crește: un CDN (ex. Cloudflare) în față pentru poze și fișiere statice, MongoDB Atlas în loc de containerul mongo, mai multe procese gunicorn.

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
