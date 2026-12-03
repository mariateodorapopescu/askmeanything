"""Transformă un document lung (PDF exportat din Word) într-o serie de articole de blog.

    python3 import/doc_convert.py "cum_stii_ca_o relatie_o_sa_dureze.docx.pdf"

Cum citește documentul: din PDF, cu pdftohtml, află mărimea și grosimea fiecărui rând de text.
  - cel mai mare text de pe prima pagină = titlul documentului (numele seriei);
  - titlurile mari (capitolele) = câte un articol nou;
  - titlurile mai mici = subtitluri (## și ###) în articol;
  - textul îngroșat rămâne îngroșat, bulinele devin liste.
Ce e înainte de primul capitol (pagina de titlu, cuprinsul) se sare.

Fiecare articol: categoria Blog, ciornă, cu cuvântul cheie al seriei (ex. „serie-cum-stii-ca-o-
relatie-o-sa-dureze”) și cu linkuri către celelalte părți. Le încarci și le publici cu:
    bash import/upload.sh blog
    bash import/publish.sh serie-cum-stii-ca-o-relatie-o-sa-dureze
"""
import html
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

OUT = Path(__file__).resolve().parent / "articole" / "blog"
GENERIC = {"intro", "introducere", "pe scurt", "bibliografie", "concluzii", "concluzie", "extra", "anexe", "anexa"}


def slugify(text: str, limit: int = 90) -> str:
    text = unicodedata.normalize("NFD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower())[:limit].strip("-") or "articol"


def read_lines(pdf: Path) -> list[dict]:
    """Rândurile din PDF, cu poziție, mărime și grosime (bold)."""
    xml = subprocess.run(["pdftohtml", "-xml", "-i", "-q", "-stdout", str(pdf)], capture_output=True, text=True, check=True).stdout
    fonts = {m[0]: (int(m[1]), "PSMT" not in m[2] and "Arial" not in m[2] and "Courier" not in m[2] and "Gothic" not in m[2])
             for m in re.findall(r'<fontspec id="(\d+)" size="(\d+)" family="([^"]+)"', xml)}
    lines, page = [], 0
    for chunk in re.split(r"(<page [^>]*>)", xml):
        if chunk.startswith("<page "):
            page = int(re.search(r'number="(\d+)"', chunk).group(1))
            continue
        for top, left, height, font, inner in re.findall(r'<text top="(\d+)" left="(\d+)" width="\d+" height="(\d+)" font="(\d+)">(.*?)</text>', chunk):
            bold_inline = "<b>" in inner
            text = html.unescape(re.sub(r"<[^>]+>", "", inner))
            text = re.sub(r"\s+", " ", text.replace("​", ""))
            size, bold = fonts.get(font, (18, False))
            if not text.strip():
                continue
            lines.append({"page": page, "top": int(top), "left": int(left), "h": int(height), "size": size,
                          "bold": bold or bold_inline, "text": text})
    # Bucățile de pe același rând (același „top”) le lipim într-un singur rând.
    merged: list[dict] = []
    for ln in lines:
        prev = merged[-1] if merged else None
        if prev and prev["page"] == ln["page"] and abs(prev["top"] - ln["top"]) <= 3:
            piece = f"**{ln['text'].strip()}**" if ln["bold"] and not prev["bold"] and len(ln["text"].strip()) > 2 else ln["text"]
            prev["text"] = (prev["text"].rstrip() + " " + piece.strip()).strip()
            prev["size"] = max(prev["size"], ln["size"])
        else:
            merged.append(dict(ln))
    return merged


def to_blocks(lines: list[dict]):
    """Rânduri → titluri (nivel 0 = titlul seriei, 1 = articol nou, 2-3 = subtitluri) și paragrafe."""
    body = max(set(ln["size"] for ln in lines), key=lambda s: sum(1 for ln in lines if ln["size"] == s))
    sizes = sorted({ln["size"] for ln in lines if ln["size"] > body + 1}, reverse=True)
    level = {s: min(i, 3) for i, s in enumerate(sizes)}  # cel mai mare = 0
    blocks, para, prev = [], "", None
    seen_title = False
    for ln in lines:
        text = ln["text"].strip()
        lvl = level.get(ln["size"])
        if lvl == 0:
            if seen_title or ln["page"] > 1:
                lvl = 1  # alt titlu la fel de mare, mai încolo = capitol
            seen_title = True
        if lvl is not None and not re.fullmatch(r"[\W\d]*", text):
            if para:
                blocks.append(("p", para))
                para = ""
            # Un titlu care continuă pe rândul următor (aceeași mărime, imediat dedesubt)
            if blocks and blocks[-1][0] == "h" and blocks[-1][1] == lvl and prev and prev["size"] == ln["size"] and 0 < ln["top"] - prev["top"] < ln["h"] * 2.2:
                blocks[-1] = ("h", lvl, blocks[-1][2] + " " + text)
            else:
                blocks.append(("h", lvl, text))
            prev = ln
            continue
        bullet = text.startswith(("●", "•", "\uf0b7", "\uf0a7", "- ")) or re.match(r"^\d+\.\s", text)
        gap = (ln["top"] - prev["top"]) if prev and prev["page"] == ln["page"] else None
        new_para = (
            not para
            or bullet
            or (gap is not None and gap > ln["h"] * 1.9)
            or (para.endswith((".", "!", "?", ":", "”", '"')) and ln["left"] > (prev["left"] if prev else 0) + 20)
        )
        if bullet:
            text = "- " + re.sub(r"^(●|•|\uf0b7|\uf0a7|- )\s*", "", text)
        if ln["bold"] and not text.startswith("**") and len(text) > 2:
            text = f"**{text}**"
        if new_para and para:
            blocks.append(("p", para))
            para = text
        else:
            para = f"{para} {text}".strip() if para else text
        prev = ln
    if para:
        blocks.append(("p", para))
    return blocks


def render(blocks) -> str:
    out = []
    for b in blocks:
        if b[0] == "h":
            out.append("#" * max(2, b[1]) + " " + b[2].replace("**", ""))
        else:
            text = re.sub(r"\*\*\s*\*\*", " ", b[1])
            text = re.sub(r"\s+", " ", text).strip()
            out.append(text)
    md = ""
    for piece in out:
        is_item = piece.startswith("- ")
        md += ("\n" if is_item and md.rstrip().splitlines() and md.rstrip().splitlines()[-1].startswith("- ") else "\n\n") + piece
    return md.strip()


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    pdf = Path(sys.argv[1]).expanduser()
    blocks = to_blocks(read_lines(pdf))
    first_page_heading = next((b for b in blocks if b[0] == "h"), None)
    series = next((b[2] for b in blocks if b[0] == "h" and b[1] == 0), None)
    if series is None and first_page_heading is not None and first_page_heading[1] == 1:
        series = first_page_heading[2]  # documentul n-are titlu mai mare decât capitolele
        blocks = [b for b in blocks if b is not first_page_heading]
    if series is None:
        series = re.sub(r"^[0-9a-f]{8}-", "", pdf.stem.split(".")[0]).replace("_", " ").replace("-", " ")
    tag = "serie-" + slugify(series, 50)

    chapters, current = [], None
    for b in blocks:
        if b[0] == "h" and b[1] == 0:
            continue
        if b[0] == "h" and b[1] == 1:
            current = {"heading": b[2], "blocks": []}
            chapters.append(current)
        elif current is not None:
            current["blocks"].append(b)
    chapters = [c for c in chapters if sum(len(b[-1]) for b in c["blocks"]) > 200]  # capitole goale / doar cuprins
    if not chapters:
        sys.exit("N-am găsit capitole (titluri mari). Documentul are titluri formatate ca „Heading 1”?")

    # Capitolele foarte lungi le spargem după subtitluri (##), în bucăți de ~6.000-12.000 de caractere.
    TARGET = 6000
    parts = []
    for c in chapters:
        size = sum(len(b[-1]) for b in c["blocks"])
        if size <= 14000:
            parts.append({"heading": c["heading"], "chapter": None, "blocks": c["blocks"]})
            continue
        chunk = {"heading": c["heading"], "chapter": None, "blocks": []}
        for b in c["blocks"]:
            starts_section = b[0] == "h" and b[1] == 2
            chunk_size = sum(len(x[-1]) for x in chunk["blocks"])
            if starts_section and chunk_size >= TARGET:
                parts.append(chunk)
                chunk = {"heading": b[2], "chapter": c["heading"], "blocks": []}
            chunk["blocks"].append(b)
        parts.append(chunk)

    articles = []
    for n, p in enumerate(parts, 1):
        heading = re.sub(r"\s+", " ", p["heading"]).strip(" :")
        title = f"{series}: {heading}" if heading.lower().strip("()?! ") in GENERIC or len(heading) < 12 else heading
        md = render(p["blocks"])
        if p["chapter"]:
            md = f"*Din capitolul „{p['chapter']}”.*\n\n{md}"
        articles.append({"title": title[:150], "slug": slugify(f"{series} {n} {heading}"), "md": md, "heading": heading})

    OUT.mkdir(parents=True, exist_ok=True)
    total = len(articles)
    for n, a in enumerate(articles, 1):
        nav = "\n".join(
            f"{i}. {'**' + b['heading'] + '** (aici)' if i == n else f'[{b[chr(104)+chr(101)+chr(97)+chr(100)+chr(105)+chr(110)+chr(103)]}](/blog/{b[chr(115)+chr(108)+chr(117)+chr(103)]})'}"
            for i, b in enumerate(articles, 1)
        )
        intro = f"*Partea {n} din {total} a seriei „{series}”.*"
        content = f"{intro}\n\n{a['md']}\n\n---\n\n### Toată seria\n\n{nav}"
        first = next((x for x in a["md"].split("\n\n") if len(x) > 60 and not x.startswith(("#", "- ", "*Din"))), a["md"])
        first = re.sub(r"[*#]", "", first)
        excerpt = first if len(first) <= 200 else first[:197].rsplit(" ", 1)[0] + "…"
        article = {
            "title": a["title"], "slug": a["slug"], "category": "blog", "excerpt": excerpt,
            "content": content[:100_000], "keywords": [tag, "relatii"], "status": "draft",
        }
        (OUT / f"{a['slug']}.json").write_text(json.dumps(article, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"{n:>2}/{total}  {len(content):>6} caractere  {a['title'][:80]}")
    print(f"\nGata: {total} articole în {OUT}. Cuvântul cheie al seriei: {tag}")


if __name__ == "__main__":
    main()
