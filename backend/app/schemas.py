"""Forma datelor primite, verificată cu Pydantic.

MongoDB acceptă orice document, așa că regulile le punem noi aici, înainte de salvare:
tipuri, lungimi maxime, valori permise. extra="forbid" refuză câmpurile necunoscute
(cineva nu poate strecura, de ex., "views": 999999 sau "role": "admin").
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

SLUG_PATTERN = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"
EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
Category = Literal["qa", "blog", "quotes", "storytime", "tutoriale", "school"]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class SubscribeIn(Strict):
    email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    website: str = Field(default="", max_length=200)  # capcană pentru roboți (câmp ascuns)
    source: str | None = Field(default=None, max_length=60)  # de unde s-a abonat (ex. „footer”)

    @field_validator("email")
    @classmethod
    def lower(cls, value: str) -> str:
        return value.lower()


class TokenIn(Strict):
    token: str = Field(min_length=20, max_length=100)


UnsubscribeReason = Literal["prea-multe", "nu-mai-e-relevant", "nu-m-am-abonat", "altul", "one-click"]


class UnsubscribeIn(TokenIn):
    reason: UnsubscribeReason = "altul"
    comment: str = Field(default="", max_length=500)


class PostIn(Strict):
    title: str = Field(min_length=1, max_length=150)
    slug: str = Field(pattern=SLUG_PATTERN, max_length=120)
    category: Category
    excerpt: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=20, max_length=100_000)  # Markdown
    keywords: list[str] = Field(default_factory=list, max_length=10)
    image: str = Field(default="", max_length=300)
    image_alt: str = Field(default="", max_length=200)
    status: Literal["draft", "published"] = "draft"
    featured: bool = False

    @field_validator("keywords")
    @classmethod
    def clean_keywords(cls, words: list[str]) -> list[str]:
        cleaned = []
        for w in words:
            w = w.strip().lower()
            if not w or len(w) > 40:
                raise ValueError("Fiecare cuvânt cheie are între 1 și 40 de caractere.")
            if w not in cleaned:
                cleaned.append(w)
        return cleaned

    @field_validator("image")
    @classmethod
    def local_image(cls, value: str) -> str:
        # Doar imagini de pe site-ul nostru, nu linkuri externe (ex. spre site-uri dubioase).
        if value and not (value.startswith("/uploads/") or value.startswith("/images/")):
            raise ValueError("Imaginea trebuie încărcată pe site.")
        return value


class RegisterIn(Strict):
    email: str = Field(pattern=EMAIL_PATTERN, max_length=254)
    password: str = Field(min_length=12, max_length=200)
    name: str = Field(default="", max_length=80)

    @field_validator("email")
    @classmethod
    def lower(cls, value: str) -> str:
        return value.lower()


class EmailIn(Strict):
    email: str = Field(pattern=EMAIL_PATTERN, max_length=254)

    @field_validator("email")
    @classmethod
    def lower(cls, value: str) -> str:
        return value.lower()


class NewPasswordIn(Strict):
    token: str = Field(min_length=20, max_length=100)
    password: str = Field(min_length=12, max_length=200)


class StatusIn(Strict):
    status: Literal["draft", "published"]
    # false = publică fără email către abonați (ex. când publici zeci de articole importate deodată)
    notify: bool = True


class EventIn(Strict):
    """O vizită sau un click, trimis de site. Doar câmpuri scurte, fără date personale."""
    type: Literal["view", "click"]
    path: str = Field(min_length=1, max_length=200, pattern=r"^/")
    slug: str | None = Field(default=None, max_length=120, pattern=SLUG_PATTERN)
    referrer: str = Field(default="", max_length=500)
    utm_source: str = Field(default="", max_length=80)
    utm_medium: str = Field(default="", max_length=80)
    utm_campaign: str = Field(default="", max_length=80)
    landing: bool = False


class ApiKeyIn(Strict):
    name: str = Field(min_length=1, max_length=60)  # ca să știi la ce o folosești, ex. „script de import”
    scope: Literal["read", "write"] = "read"


CONTENT_KEY = r"^[a-z0-9]+(?:[.-][a-z0-9]+){1,6}$"  # ex. „about.intro.heading”


class ContentItem(Strict):
    key: str = Field(pattern=CONTENT_KEY, max_length=80)
    value: str = Field(max_length=5000)


class ContentIn(Strict):
    """Textele paginilor de salvat, ca listă [{key, value}] (cheile au puncte, iar un obiect
    JSON cu puncte în chei e refuzat de protecția contra injecțiilor). Cel mult 200 deodată."""
    values: list[ContentItem] = Field(max_length=200)


class LoginIn(Strict):
    email: str = Field(pattern=EMAIL_PATTERN, max_length=254)
    password: str = Field(min_length=1, max_length=200)


class ListQuery(Strict):
    """Parametrii listei de articole (?pagina=2&pe_pagina=6&categorie=school&cauta=...)."""

    pagina: int = Field(default=1, ge=1, le=10_000)
    pe_pagina: int = Field(default=6, ge=1, le=24)  # nu lăsăm pe nimeni să ceară 1.000.000 deodată
    categorie: Category | None = None
    cauta: str | None = Field(default=None, max_length=100)
    sortare: Literal["noi", "vechi", "az", "za"] = "noi"


# Nume fără caractere de control (un „rând nou” în nume ar putea strica antetele emailului).
NO_CONTROL = r"^[^\x00-\x1f\x7f]*$"


class ContactIn(Strict):
    """Mesajul din formularul de contact."""

    name: str = Field(default="", max_length=80, pattern=NO_CONTROL)
    email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    phone: str = Field(default="", max_length=40, pattern=r"^[0-9+()./ -]*$")
    message: str = Field(min_length=10, max_length=5000)
    website: str = Field(default="", max_length=200)  # capcană pentru roboți (câmp ascuns)

    @field_validator("email")
    @classmethod
    def lower(cls, value: str) -> str:
        return value.lower()


class MessageStatusIn(Strict):
    status: Literal["new", "read", "archived"]
