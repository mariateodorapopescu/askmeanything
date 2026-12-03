"""Transformă materialele de laborator (descărcate de pe Drive) în articole pentru blog.

Pași:
  1. În Google Drive: click dreapta pe folderul „Shicoala” → Descarcă. Drive face o arhivă
     .zip (documentele Google devin .docx). O găsești în Descărcări.
  2. Rulează:
       python3 import/convert.py ~/Descărcări/Shicoala-*.zip
     (sau calea către folderul deja dezarhivat)
  3. Verifică articolele din import/articole/ (sunt fișiere JSON, câte unul pe articol)
     și lista import/raport.txt (ce s-a inclus, ce s-a sărit și de ce).
  4. Încarcă-le pe toate ca ciorne cu import/upload.sh (vezi comentariul din el).

Ce se ia: documentele scrise de tine (.docx, .md, .txt) și, cu --notebooks, caietele
Jupyter (.ipynb). Ce se sare automat: folderul General, prezențe, liste de studenți,
feedback, punctaje, grile de notare, tabele, formulare, wiki-ul echipelor de studenți și
PDF-urile (cursuri, subiecte, materiale ale altora). Cu --pdf se iau și PDF-urile.

Folosește pandoc (instalat pe calculator), care păstrează titlurile, listele, tabelele și codul.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import zipfile
from pathlib import Path

OUT = Path(__file__).resolve().parent / "articole"
REPORT = Path(__file__).resolve().parent / "raport.txt"

# Folderele de materii → cuvântul cheie după care le filtrează meniul (School → USO etc.)
SUBJECTS = {
    "uso": "uso", "mps": "mps", "isi": "isi", "ep": "ep", "pcom": "pcom", "aad": "aad", "rl": "rl",
    "pl - proiectare logica": "pl", "pl": "pl",
}
SKIP_FOLDERS = {"general"}
# Nume de fișiere care pot conține date despre studenți sau note: nu ajung niciodată pe site.
SENSITIVE = ("prezent", "lista", "student", "repartizare", "feedback", "punctaj", "echipe", "orar",
             "grila", "grile", "practic", "raspuns", "răspuns", "responses", "notare", "catalog")
TEXT_TYPES = {".docx", ".md", ".txt", ".odt"}
MAX_CONTENT = 100_000  # limita serverului pentru un articol


def clean_folder(name: str) -> str:
    name = re.sub(r"-\d{8}T\d{6}Z-\d+-\d{3}$", "", name, flags=re.I)
    name = re.sub(r"[-_ ]?\d{4}[-_]\d{4}$", "", name)
    return name.lower().strip()


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:110] or "articol"


def nice_title(name: str) -> str:
    title = re.sub(r"[_]+", " ", Path(name).stem)
    title = re.sub(r"\s+", " ", title).strip()
    return title[:150]


def to_markdown(path: Path) -> str:
    """docx / odt / md / ipynb → Markdown (GitHub), cu pandoc. PDF → text simplu."""
    if path.suffix.lower() == ".pdf":
        return subprocess.run(["pdftotext", "-layout", str(path), "-"], capture_output=True, text=True, check=True).stdout
    if path.suffix.lower() == ".txt":
        return path.read_text(errors="replace")
    fmt = {".docx": "docx", ".odt": "odt", ".md": "markdown", ".ipynb": "ipynb"}[path.suffix.lower()]
    result = subprocess.run(
        ["pandoc", "-f", fmt, "-t", "gfm", "--wrap=none", "--markdown-headings=atx", str(path)],
        capture_output=True, text=True, check=True,
    )
    md = result.stdout
    # Pozele din documente nu sunt încărcate pe site: scoatem referințele spre ele.
    md = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", md)
    md = re.sub(r"<img[^>]*>", "", md)
    return re.sub(r"\n{3,}", "\n\n", md).strip()


def excerpt(md: str) -> str:
    for line in md.splitlines():
        line = re.sub(r"[#>*`|_\-\[\]]", "", line).strip()
        if len(line) > 40:
            return (line[:197] + "…") if len(line) > 200 else line
    return "Rezumat de laborator."


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("sursa", nargs="+", help="arhiva .zip descărcată din Drive sau folderul dezarhivat")
    parser.add_argument("--notebooks", action="store_true", help="include și caietele Jupyter (.ipynb)")
    parser.add_argument("--pdf", action="store_true", help="include și PDF-urile (doar text, fără formatare)")
    args = parser.parse_args()

    work = Path(tempfile.mkdtemp(prefix="shicoala-"))
    for src in map(Path, args.sursa):
        src = src.expanduser()
        if src.suffix.lower() == ".zip":
            with zipfile.ZipFile(src) as z:
                z.extractall(work)  # Drive poate face mai multe arhive: le punem pe toate în același loc
        elif src.is_dir():
            shutil.copytree(src, work / src.name, dirs_exist_ok=True)
        else:
            sys.exit(f"Nu găsesc {src}")

    allowed = set(TEXT_TYPES) | ({".ipynb"} if args.notebooks else set()) | ({".pdf"} if args.pdf else set())
    OUT.mkdir(exist_ok=True)
    report, used = [], set()
    count = 0
    for path in sorted(work.rglob("*")):
        if not path.is_file():
            continue
        # Drive adaugă la arhive un sufix cu data („USO-20261203T172503Z-1-001”), iar unele
        # foldere au anul („pcom_2025_2026”): le scoatem, ca să rămână doar materia.
        parts = [clean_folder(p) for p in path.relative_to(work).parts]
        # parts[0] = „Shicoala”, parts[1] = materia
        # Arhiva întregului folder: Shicoala/USO/...; arhiva unei materii: USO/...
        subject_folder = parts[1] if len(parts) > 2 and parts[0].startswith("shicoala") else parts[0]
        rel = "/".join(path.relative_to(work).parts)
        name = path.name.lower()
        if subject_folder in SKIP_FOLDERS:
            report.append(f"SĂRIT (General)        {rel}")
            continue
        if any(k in name for k in SENSITIVE):
            report.append(f"SĂRIT (date studenți)  {rel}")
            continue
        if "wiki" in name or "materiale_ajutatoare" in rel.lower():
            report.append(f"SĂRIT (wiki echipă)    {rel}")
            continue
        if path.suffix.lower() not in allowed:
            report.append(f"SĂRIT (tip {path.suffix or '?'})      {rel}")
            continue
        try:
            md = to_markdown(path)
        except (subprocess.CalledProcessError, KeyError, UnicodeDecodeError) as err:
            report.append(f"EROARE                 {rel}  ({err})")
            continue
        if len(md) < 20:
            report.append(f"SĂRIT (gol)            {rel}")
            continue

        subject = SUBJECTS.get(subject_folder, slugify(subject_folder))
        title = nice_title(path.name)
        if subject.upper() not in title.upper():
            title = f"{subject.upper()}: {title}"[:150]
        slug = slugify(title)
        while slug in used:  # aceeași adresă de două ori → adăugăm un număr
            slug = re.sub(r"(-\d+)?$", f"-{len(used)}", slug, count=1)
        used.add(slug)

        article = {
            "title": title,
            "slug": slug,
            "category": "school",
            "excerpt": excerpt(md),
            "content": md[:MAX_CONTENT],
            "keywords": [subject, "laborator"] + (["cheat sheet"] if "cheat" in name else []),
            "status": "draft",  # ciornă: le verifici în „Articolele mele” și le publici tu
        }
        folder = OUT / subject
        folder.mkdir(exist_ok=True)
        (folder / f"{slug}.json").write_text(json.dumps(article, ensure_ascii=False, indent=2), encoding="utf-8")
        note = "  (tăiat la 100.000 de caractere)" if len(md) > MAX_CONTENT else ""
        report.append(f"INCLUS                 {rel}  →  articole/{subject}/{slug}.json{note}")
        count += 1

    REPORT.write_text("\n".join(report) + "\n", encoding="utf-8")
    shutil.rmtree(work, ignore_errors=True)
    print(f"Gata: {count} articole în {OUT}. Ce s-a inclus și ce s-a sărit: {REPORT}")


if __name__ == "__main__":
    main()
