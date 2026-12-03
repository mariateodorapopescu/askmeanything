"""Setările aplicației, citite din variabile de mediu (fișierul .env)."""
import os

from dotenv import load_dotenv

load_dotenv()


class Config:
    DEBUG = os.getenv("FLASK_DEBUG", "0") == "1"
    # Faza 2: MONGO_URI și JWT_SECRET vor fi citite tot de aici.
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/cindy_blog")
