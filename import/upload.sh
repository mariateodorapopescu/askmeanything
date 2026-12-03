#!/usr/bin/env bash
# Încarcă pe site, ca ciorne, toate articolele din import/articole/ (făcute de convert.py).
#
#   AMA_KEY='ama_...' bash import/upload.sh                     # varianta Docker (http://localhost)
#   AMA_KEY='ama_...' AMA=http://localhost:5000 bash import/upload.sh   # varianta de lucru
#   AMA_KEY='ama_...' bash import/upload.sh qa                     # doar un folder (ex. qa)
#
# Cheia trebuie să aibă drept de scriere (Contul meu → Chei API).
# Articolele rămân ciorne: nu apar pe site și nu pleacă în newsletter până nu le publici tu.
# Un articol care există deja (aceeași adresă) e sărit, deci poți rula scriptul de mai multe ori.
set -u
AMA="${AMA:-http://localhost}"
: "${AMA_KEY:?Pune cheia: AMA_KEY='ama_...' bash import/upload.sh}"
DIR="$(cd "$(dirname "$0")" && pwd)/articole"

ok=0; exists=0; failed=0
for file in "$DIR"/${1:-*}/*.json; do  # ex.: bash import/upload.sh qa  (doar un folder)
  code=$(curl -s -o /tmp/ama-upload.out -w "%{http_code}" -X POST "$AMA/api/admin/posts" \
    -H "Authorization: Bearer $AMA_KEY" -H "Content-Type: application/json" --data-binary "@$file")
  case "$code" in
    201) ok=$((ok + 1)); echo "✓ $(basename "$file")" ;;
    409) exists=$((exists + 1)); echo "= există deja: $(basename "$file")" ;;
    429) echo "… prea multe cereri, aștept 60 de secunde"; sleep 60
         curl -s -o /dev/null -X POST "$AMA/api/admin/posts" -H "Authorization: Bearer $AMA_KEY" \
           -H "Content-Type: application/json" --data-binary "@$file" && ok=$((ok + 1)) ;;
    *) failed=$((failed + 1)); echo "✗ $(basename "$file") ($code): $(head -c 300 /tmp/ama-upload.out)" ;;
  esac
  sleep 0.3  # câteva cereri pe secundă, ca să nu atingem limita serverului
done
echo
echo "Încărcate: $ok · existau deja: $exists · erori: $failed"
