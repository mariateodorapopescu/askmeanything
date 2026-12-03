"""Încărcarea imaginilor.

O poză de pe telefon poate avea 8 MB și 4000 px. Dacă am servi-o așa, pagina
s-ar încărca greu. Așa că, la încărcare:
  1. verificăm că e chiar o imagine (nu un fișier deghizat), cu Pillow;
  2. o micșorăm în 4 mărimi (400, 800, 1200, 1600 px) în format WebP (mult mai mic);
  3. scoatem datele EXIF (pot conține locația GPS unde a fost făcută poza);
  4. o salvăm cu un nume aleator (uuid), nu cu numele trimis de utilizator.
Browserul alege apoi singur mărimea potrivită ecranului (srcset).
"""
import os
import uuid

from flask import Blueprint, abort, current_app, jsonify, request, send_from_directory
from PIL import Image, ImageOps, UnidentifiedImageError

from ..auth_utils import admin_required
from ..extensions import limiter

bp = Blueprint("uploads", __name__)

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
Image.MAX_IMAGE_PIXELS = 50_000_000  # refuză „bombele” de pixeli (imagini uriașe făcute să blocheze serverul)


@bp.post("/api/admin/uploads")
@admin_required
@limiter.limit("30 per minute")
def upload_image():
    file = request.files.get("imagine")
    if not file:
        abort(400, description="Alege o imagine.")
    try:
        with Image.open(file.stream) as probe:
            probe.verify()  # verifică structura fișierului
            fmt = probe.format
        if fmt not in ALLOWED_FORMATS:
            abort(415, description="Acceptăm doar JPG, PNG sau WebP.")
        file.stream.seek(0)
        image = Image.open(file.stream)
        image = ImageOps.exif_transpose(image)  # rotește corect pozele de pe telefon
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError):
        abort(400, description="Fișierul nu e o imagine validă.")

    image = image.convert("RGB") if image.mode not in ("RGB", "RGBA") else image
    folder_id = uuid.uuid4().hex
    folder = os.path.join(current_app.config["UPLOAD_FOLDER"], folder_id)
    os.makedirs(folder, exist_ok=True)

    sizes = []
    for width in current_app.config["IMAGE_WIDTHS"]:
        if width > image.width and sizes:
            break  # nu mărim pozele mici (ar ieși neclare și mai grele)
        copy = image.copy()
        copy.thumbnail((width, width * 4))  # păstrează proporțiile
        name = f"{copy.width}.webp"
        copy.save(os.path.join(folder, name), "WEBP", quality=80, method=6)  # salvarea nouă nu păstrează EXIF
        sizes.append((copy.width, f"/uploads/{folder_id}/{name}"))

    # Încă o copie, JPG de 800 px, pentru emailuri și rețele sociale (Outlook nu arată WebP).
    email_copy = image.convert("RGB")
    email_copy.thumbnail((800, 3200))
    email_copy.save(os.path.join(folder, "email.jpg"), "JPEG", quality=82, optimize=True)

    largest = sizes[-1][1]
    return jsonify(
        src=largest,
        srcset=", ".join(f"{url} {w}w" for w, url in sizes),
        latime=image.width,
        inaltime=image.height,
    ), 201


@bp.get("/uploads/<folder>/<name>")  # fără /api: imaginile au adresa /uploads/...
def serve_upload(folder: str, name: str):
    # send_from_directory nu lasă ieșirea din folder (ex. „../../parole”).
    response = send_from_directory(current_app.config["UPLOAD_FOLDER"], f"{folder}/{name}", max_age=31536000)
    # Fișierul nu se schimbă niciodată (numele e unic), deci browserul îl poate ține un an.
    response.cache_control.immutable = True
    return response
