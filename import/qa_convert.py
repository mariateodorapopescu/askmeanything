"""Transformă documentul cu întrebări și răspunsuri („todo blog”) în articole Q & A.

    python3 import/qa_convert.py "todo blog.docx.pdf.txt"

Fiecare întrebare (sau grup de întrebări cu același răspuns) devine un articol în categoria
Q & A, salvat ca JSON în import/articole/qa/. Toate sunt ciorne și au cuvântul cheie
„intrebari”, deci le încarci cu upload.sh și le publici cu:  bash import/publish.sh intrebari

Răspunsurile în care ți-ai lăsat notițe („de cosmetizat”, „mai revizuiesc”, „răspuns mai
cosmetizat”, „de rescris”) primesc în plus cuvântul cheie „de-revizuit”: publish.sh le sare,
ca să le citești întâi. Lista lor e în import/raport-qa.txt.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "articole" / "qa"
REPORT = ROOT / "raport-qa.txt"

DATE = re.compile(r"^\d{1,2}\.\d{1,2}\.?(\s*\(!\))?\s*$")
NOTES = re.compile(r"(de cosmetizat|mai revizuiesc|răspuns mai cosmetizat|raspuns mai cosmetizat|de rescris|de editat|TODO|tl;dr; pun)", re.I)
END_SENTENCE = tuple('.!?:;)"”»…=')


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower())[:90].strip("-") or "intrebare"


def reflow(lines: list[str]) -> str:
    """Textul vine dintr-un PDF, tăiat la ~85 de caractere pe rând. Lipim rândurile înapoi
    în paragrafe și păstrăm listele („- ...”) și rândurile goale dintre paragrafe."""
    paragraphs: list[str] = []
    current = ""
    for raw in lines:
        line = raw.strip()
        new_block = (
            not current
            or line.startswith(("- ", "• ", "* ", "p.s", "P.S", "bonus", "tl;dr"))
            or re.match(r"^\d+[.)] ", line)
            or (current.endswith(END_SENTENCE) and len(current.splitlines()[-1]) < 70)
        )
        if not line:
            # Rând gol: în PDF poate fi și o rupere de pagină în mijlocul frazei.
            if current.endswith(END_SENTENCE):
                paragraphs.append(current)
                current = ""
            continue
        if new_block and current:
            paragraphs.append(current)
            current = line
        else:
            current = f"{current} {line}".strip() if current else line
    if current:
        paragraphs.append(current)
    # Listele stau una sub alta; restul paragrafelor despărțite de un rând gol.
    out = ""
    for p in paragraphs:
        if out and p.startswith(("- ", "• ", "* ")) and out.rstrip().splitlines()[-1].startswith(("- ", "• ", "* ")):
            out += "\n" + p
        else:
            out += ("\n\n" if out else "") + p
    return out.strip()


def clean_question(text: str) -> tuple[str, bool]:
    note = "->" in text or bool(NOTES.search(text))
    text = re.sub(r"\s*->.*$", "", text).strip()
    return re.sub(r"\s+", " ", text), note


def title_from(question: str) -> str:
    if len(question) <= 120:
        return question
    cut = question[:117].rsplit(" ", 1)[0]
    return cut.rstrip(",;: ") + "…"


def parse(text: str):
    lines = text.splitlines()
    i, n = 0, len(lines)
    # Partea de sus (notițele „LAST EDIT”) nu ne interesează: începem la primul „Q:”.
    while i < n and not lines[i].startswith("Q:"):
        i += 1
    groups = []
    while i < n:
        if not lines[i].startswith("Q:"):
            i += 1
            continue
        questions, flagged = [], False
        # Una sau mai multe întrebări la rând (au același răspuns).
        while i < n and lines[i].startswith("Q:"):
            q = [lines[i][2:].strip()]
            i += 1
            # Dacă un „A:” apare în următoarele rânduri (înainte de alt „Q:”), tot ce e până la el
            # face parte din întrebare (unele întrebări au mai multe propoziții cu „?”).
            j, a_at = i, None
            if " A: " in q[0]:
                q[0], rest = q[0].split(" A: ", 1)
                lines.insert(i, "A: " + rest)
                n += 1
                a_at = i
            while a_at is None and j < n and j - i < 12 and not lines[j].startswith("Q:") and not DATE.match(lines[j].strip()):
                if lines[j].startswith("A:"):
                    a_at = j
                elif " A: " in lines[j]:
                    before, rest = lines[j].split(" A: ", 1)
                    lines[j] = before
                    lines.insert(j + 1, "A: " + rest)
                    n += 1
                    a_at = j + 1
                j += 1
            if a_at is not None:
                q += [line.strip() for line in lines[i:a_at] if line.strip()]
                i = a_at
            else:
                # Fără „A:”: întrebarea se termină la primul rând cu „?”.
                # (Rândurile goale din mijloc sunt rupturi de pagină din PDF.)
                # Și la un rând scurt terminat cu punct: în PDF, rândul scurt e finalul paragrafului.
                def q_done(last: str) -> bool:
                    last = last.rstrip()
                    return last.endswith("?") or (last.endswith(END_SENTENCE) and len(last) < 75)

                while i < n and not q_done(q[-1]) and not lines[i].startswith(("Q:", "A:")) and len(q) < 15:
                    if lines[i].strip():
                        q.append(lines[i].strip())
                    i += 1
            question, note = clean_question(" ".join(q))
            flagged |= note
            questions.append(question)
            # notița continuă pe rândul următor (ex. „-> de cosmetizat, nu-mi place / cum am răspuns aici”)
            if note and i < n and not lines[i].startswith(("Q:", "A:")) and len(lines[i]) < 60:
                i += 1
        answer = []
        while i < n and not lines[i].startswith("Q:") and not DATE.match(lines[i].strip()) and not lines[i].startswith("LAST EDIT"):
            line = lines[i]
            if not any(a.strip() for a in answer) and line.startswith("A:"):
                line = line[2:]
            answer.append(line)
            i += 1
        body = reflow(answer)
        if NOTES.search(body):
            flagged = True
        # O „întrebare” foarte lungă înseamnă de obicei că răspunsul începe pe același rând
        # (fără „A:”) și n-am putut despărți automat: o lași pentru revizuire.
        if any(len(q) > 450 for q in questions):
            flagged = True
        groups.append((questions, body, flagged))
    return groups


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    groups = parse(Path(sys.argv[1]).expanduser().read_text(encoding="utf-8", errors="replace"))
    OUT.mkdir(parents=True, exist_ok=True)
    used, report, made, unanswered = set(), [], 0, 0
    for questions, body, flagged in groups:
        if len(body) < 20:
            unanswered += 1
            report.append(f"FĂRĂ RĂSPUNS   {questions[0][:100]}")
            continue
        title = title_from(questions[0])
        slug = base = slugify(title)
        k = 2
        while slug in used:
            slug = f"{base}-{k}"
            k += 1
        used.add(slug)
        asked = "\n".join(f"> **Întrebare:** {q}" for q in questions)
        first = next((p for p in body.split("\n\n") if len(p) > 30), body)
        excerpt = first if len(first) <= 200 else first[:197].rsplit(" ", 1)[0] + "…"
        article = {
            "title": title,
            "slug": slug,
            "category": "qa",
            "excerpt": excerpt,
            "content": f"{asked}\n\n{body}"[:100_000],
            "keywords": ["intrebari", "ask me anything"] + (["de-revizuit"] if flagged else []),
            "status": "draft",
        }
        (OUT / f"{slug}.json").write_text(json.dumps(article, ensure_ascii=False, indent=2), encoding="utf-8")
        made += 1
        report.append(f"{'DE REVIZUIT' if flagged else 'OK         '}    {slug}")
    REPORT.write_text("\n".join(report) + "\n", encoding="utf-8")
    flagged_n = sum(1 for line in report if line.startswith("DE REVIZUIT"))
    print(f"Gata: {made} articole Q & A în {OUT} ({flagged_n} de revizuit), {unanswered} întrebări fără răspuns sărite.")
    print(f"Lista: {REPORT}")


if __name__ == "__main__":
    main()
