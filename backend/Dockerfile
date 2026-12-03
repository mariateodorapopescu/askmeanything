# Imaginea Docker a API-ului Flask, pentru publicare.
FROM python:3.13-slim

# Python nu scrie fișiere .pyc și afișează logurile imediat.
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY scripts ./scripts
COPY run.py .

# Rulăm ca utilizator obișnuit, nu ca root: dacă cineva ar sparge aplicația,
# n-ar avea drepturi pe tot containerul.
RUN useradd --create-home --uid 1000 blog && mkdir -p /app/uploads && chown blog /app/uploads
USER blog

EXPOSE 8000
# gunicorn = server de producție. 4 procese („workers”) răspund în paralel.
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "4", "--timeout", "30", "--access-logfile", "-", "run:app"]
