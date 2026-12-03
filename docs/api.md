# API-ul Ask Me Anything

Tot ce face site-ul se poate face și din programe: `curl`, Postman, un script Python.
Adresa de bază:

| Unde | Adresă |
|---|---|
| Local (dezvoltare) | `http://localhost:5000` |
| Varianta Docker | `http://localhost` |
| După lansare | `https://domeniul-tau.ro` |

Răspunsurile sunt JSON. Erorile au forma `{"eroare": "mesaj în română"}`.

## Autentificarea din programe: cheia API

1. Intră pe site → **Contul meu → Chei API** → **Creează cheia**.
   - **Doar citire**: liste, statistici (`GET`).
   - **Citire și scriere**: creează, editează, publică, șterge, încarcă poze.
2. Copiaz-o pe loc (începe cu `ama_`). Nu se mai arată niciodată: în baza de date stă doar amprenta ei.
3. Trimite-o la fiecare cerere, în antet:

```
Authorization: Bearer ama_...
```

O cheie poate fi revocată oricând din aceeași pagină. O cheie nu poate crea alte chei
(asta se face doar din browser, logată). **Nu pune cheia în cod sau în Git**: ține-o
într-o variabilă de mediu, ca în exemplele de mai jos.

```bash
export AMA_KEY='ama_...'          # o singură dată, în terminal
export AMA=http://localhost:5000
```

## Exemple cu curl

**Lista articolelor publice** (fără cheie):

```bash
curl "$AMA/api/posts?pagina=1&pe_pagina=6&categorie=school&cauta=uso&sortare=noi"
```

**Toate articolele tale, inclusiv ciornele, cu statistici:**

```bash
curl -H "Authorization: Bearer $AMA_KEY" "$AMA/api/admin/posts"
```

**Articol nou** (ca ciornă):

```bash
curl -X POST "$AMA/api/admin/posts" \
  -H "Authorization: Bearer $AMA_KEY" -H "Content-Type: application/json" \
  -d '{
    "title": "USO, laboratorul 3: permisiuni",
    "slug": "uso-laborator-3-permisiuni",
    "category": "school",
    "excerpt": "chmod, chown și cum citești rwxr-xr-x.",
    "content": "## Ce învățăm\n\n- chmod\n- chown\n\n| Literă | Înseamnă |\n|---|---|\n| r | citire |",
    "keywords": ["uso", "linux", "laborator"],
    "status": "draft"
  }'
```

**Publică / retrage** (la prima publicare pleacă emailul către abonați):

```bash
curl -X PATCH "$AMA/api/admin/posts/uso-laborator-3-permisiuni/status" \
  -H "Authorization: Bearer $AMA_KEY" -H "Content-Type: application/json" \
  -d '{"status": "published"}'      # sau "draft" ca să-l retragi
```

**Încarcă o poză** (primești adresa de pus la `image`):

```bash
curl -X POST "$AMA/api/admin/uploads" -H "Authorization: Bearer $AMA_KEY" -F "imagine=@poza.jpg"
```

**Șterge un articol:**

```bash
curl -X DELETE "$AMA/api/admin/posts/uso-laborator-3-permisiuni" -H "Authorization: Bearer $AMA_KEY"
```

**Statistici pe 30 de zile:**

```bash
curl -H "Authorization: Bearer $AMA_KEY" "$AMA/api/admin/stats?zile=30"
```

## Exemplu în Python

```python
import os
import requests  # pip install requests

API = os.environ.get("AMA", "http://localhost:5000")
HEADERS = {"Authorization": f"Bearer {os.environ['AMA_KEY']}"}

post = {
    "title": "MPS: retrospectiva sprintului",
    "slug": "mps-retrospectiva-sprintului",
    "category": "school",
    "excerpt": "Ce a mers, ce nu, ce schimbăm.",
    "content": "Primul paragraf...\n\n- ce a mers\n- ce nu",
    "keywords": ["mps", "agile"],
    "status": "draft",
}
res = requests.post(f"{API}/api/admin/posts", json=post, headers=HEADERS, timeout=15)
res.raise_for_status()
print("Creat:", res.json()["slug"])
```

## Postman

Importă `docs/postman_collection.json` (Postman → **Import**). În tabul **Variables** al
colecției completezi `baseUrl` și `apiKey`; toate cererile le folosesc automat.

## Toate rutele

| Metodă | Rută | Cine | Ce face |
|---|---|---|---|
| GET | `/api/health` | oricine | serverul merge? |
| GET | `/api/posts` | oricine | articole publicate, paginat (`pagina`, `pe_pagina` ≤ 24, `categorie`, `cauta`, `sortare` = noi/vechi/az/za) |
| GET | `/api/posts/<slug>` | oricine | un articol, cu `content_html` curățat |
| POST | `/api/posts/<slug>/view`, `/click` | oricine | +1 vizualizare / click |
| POST | `/api/events` | oricine | o vizită pentru statistici (fără date personale) |
| POST | `/api/newsletter/subscribe` | oricine | abonare (trimite email de confirmare) |
| POST | `/api/newsletter/confirm`, `/unsubscribe` | cine are linkul | confirmare / dezabonare |
| POST | `/api/auth/register`, `/verify`, `/forgot`, `/reset` | oricine | cont nou, confirmare, resetare parolă |
| POST | `/api/auth/login`, `/logout`, `/refresh` | browser | sesiunea din cookie |
| GET | `/api/admin/posts` | cheie citire | toate articolele + statistici |
| GET | `/api/admin/posts/<slug>` | cheie citire | un articol (și ciorne), cu Markdown și HTML |
| POST | `/api/admin/posts` | cheie scriere | articol nou |
| PUT | `/api/admin/posts/<slug>` | cheie scriere | editare (trimiți tot articolul) |
| PATCH | `/api/admin/posts/<slug>/status` | cheie scriere | `{"status": "published"\|"draft"}` |
| DELETE | `/api/admin/posts/<slug>` | cheie scriere | ștergere |
| POST | `/api/admin/uploads` | cheie scriere | poză (câmpul `imagine`), întoarce `src` și `srcset` |
| GET | `/api/admin/stats?zile=7\|30\|90\|365` | cheie citire | statisticile |
| GET | `/api/admin/newsletter` | cheie citire | abonați și motive de dezabonare |
| GET, POST, DELETE | `/api/admin/keys` | doar din browser | cheile API |

Câmpurile unui articol: `title` (≤150), `slug` (litere mici, cifre, cratime), `category`
(`qa`, `blog`, `quotes`, `storytime`, `tutoriale`, `school`), `excerpt` (≤200), `content`
(Markdown, ≥20 caractere), `keywords` (≤10), `image` (adresă `/uploads/...`), `image_alt`,
`status` (`draft`/`published`), `featured` (true/false). Orice alt câmp e refuzat (422).

## Coduri de răspuns

| Cod | Înseamnă |
|---|---|
| 200 / 201 / 204 | a mers |
| 400 | cerere greșită (ex. operatori `$` în JSON, link expirat) |
| 401 | lipsește autentificarea sau cheia e greșită / revocată |
| 403 | n-ai voie (ex. cheie doar de citire la o scriere) |
| 404 | nu există |
| 409 | mai există un articol cu adresa asta |
| 413 | cererea e prea mare (peste 10 MB) |
| 422 | câmpuri greșite; în `detalii` vezi care |
| 429 | prea multe cereri; mai încearcă peste un minut |

## Testul de securitate

`backend/scripts/security_check.py` încearcă atacurile obișnuite (injecții NoSQL și SQL,
cod strecurat în articole, fișiere deghizate în poze, ieșirea din folderul de poze, câmpuri
în plus, cereri uriașe, ghicitul parolei) și spune dacă sunt blocate:

```bash
cd backend
.venv/bin/python scripts/security_check.py                    # local
AMA_KEY=$AMA_KEY .venv/bin/python scripts/security_check.py   # + testele cu cheie (creează și șterge o ciornă de test)
.venv/bin/python scripts/security_check.py http://localhost --rate   # varianta Docker + ghicitul parolei
```

Rulează-l doar pe serverul tău. Pe site-urile altora e ilegal.
