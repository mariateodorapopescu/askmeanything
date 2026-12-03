"""Setările aplicației, citite din variabile de mediu (fișierul .env).

Regulă: nicio parolă sau cheie secretă nu stă în cod. Totul vine din .env
(local) sau din variabilele de mediu ale serverului (la publicare).
"""
import os
from datetime import timedelta

from dotenv import load_dotenv

load_dotenv()


def _bool(name: str, default: bool) -> bool:
    return os.getenv(name, str(default)).lower() in {"1", "true", "yes"}


class Config:
    DEBUG = _bool("FLASK_DEBUG", False)
    TESTING = False
    TRUST_PROXY = _bool("TRUST_PROXY", False)  # 1 când aplicația stă în spatele lui Nginx

    # ── Baza de date ──
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    MONGO_DB = os.getenv("MONGO_DB", "cindy_blog")

    # ── Autentificare (JWT în cookie-uri) ──
    # Cheia cu care se semnează token-urile. În producție trebuie să fie lungă și secretă.
    JWT_SECRET_KEY = os.getenv("JWT_SECRET", "")
    # Token-ul stă într-un cookie httpOnly: JavaScript-ul din pagină nu-l poate citi,
    # deci un script străin (XSS) nu îl poate fura.
    JWT_TOKEN_LOCATION = ["cookies"]
    JWT_COOKIE_SECURE = _bool("COOKIE_SECURE", True)  # cookie-ul circulă doar pe HTTPS
    JWT_COOKIE_SAMESITE = "Lax"  # nu se trimite din formulare de pe alte site-uri
    # Protecție CSRF: la cererile care schimbă ceva, browserul trebuie să trimită și
    # antetul X-CSRF-TOKEN, pe care doar pagina noastră îl poate citi.
    JWT_COOKIE_CSRF_PROTECT = True
    # Sesiunea: token-ul de acces expiră repede, cel de reîmprospătare ține o săptămână.
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=15)
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=7)

    # ── Cache pe server ──
    # Local: în memorie. În producție: Redis, comun pentru toate procesele gunicorn.
    CACHE_TYPE = "RedisCache" if os.getenv("REDIS_URL") else "SimpleCache"
    CACHE_REDIS_URL = os.getenv("REDIS_URL", "")
    CACHE_DEFAULT_TIMEOUT = 300
    CACHE_KEY_PREFIX = "blog:"

    # ── Limite ──
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # cel mult 10 MB pe cerere (inclusiv poze)
    # Limitele de cereri trebuie ținute într-un loc comun pentru toate procesele (Redis),
    # altfel fiecare proces ar număra separat și limita ar fi de 4 ori mai mare.
    RATELIMIT_STORAGE_URI = os.getenv("REDIS_URL", "memory://")
    RATELIMIT_HEADERS_ENABLED = True

    # ── Emailuri (newsletter) ──
    # Local: Mailpit (cutie de test, http://localhost:8025). La publicare: datele SMTP
    # ale unui serviciu real (Brevo, Resend, Amazon SES...).
    MAIL_SERVER = os.getenv("MAIL_SERVER", "localhost")
    MAIL_PORT = int(os.getenv("MAIL_PORT", "1025"))
    MAIL_USE_TLS = _bool("MAIL_USE_TLS", False)
    MAIL_USERNAME = os.getenv("MAIL_USERNAME", "")
    MAIL_PASSWORD = os.getenv("MAIL_PASSWORD", "")
    MAIL_FROM = os.getenv("MAIL_FROM", "salut@askmeanything.local")
    MAIL_FROM_NAME = os.getenv("MAIL_FROM_NAME", "Ask Me Anything")
    # Unde ajung mesajele din formularul de contact. Gol = la adresele conturilor de administrator.
    CONTACT_TO = os.getenv("CONTACT_TO", "")
    MAIL_SYNC = False  # True = trimite pe loc, fără fir separat (folosit în teste)
    # Adresele folosite în linkurile din emailuri: site-ul (paginile Angular) și API-ul.
    SITE_URL = os.getenv("SITE_URL", "http://localhost:4200")
    API_URL = os.getenv("API_URL", os.getenv("SITE_URL", "http://localhost:4200"))

    # ── Fișiere încărcate ──
    UPLOAD_FOLDER = os.getenv("UPLOAD_FOLDER", os.path.join(os.path.dirname(__file__), "..", "uploads"))
    IMAGE_WIDTHS = (400, 800, 1200, 1600)  # mărimile generate pentru fiecare poză


class TestConfig(Config):
    TESTING = True
    JWT_SECRET_KEY = "cheie-doar-pentru-teste-nu-folosi-in-productie-0123456789"
    JWT_COOKIE_SECURE = False
    MONGO_DB = "cindy_blog_test"
    RATELIMIT_STORAGE_URI = "memory://"
    CACHE_TYPE = "SimpleCache"
    MAIL_SYNC = True
