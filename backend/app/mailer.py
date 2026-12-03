"""Trimiterea emailurilor prin SMTP.

SMTP e „poșta” standard a internetului. Local, trimitem la Mailpit (o cutie
poștală de test, cu pagină web la http://localhost:8025): nimic nu pleacă
în lume. La publicare, pui în .env datele unui serviciu real (Brevo, Resend,
Amazon SES...) și codul rămâne la fel.
"""
import smtplib
from email.message import EmailMessage
from email.utils import formataddr, make_msgid

from flask import current_app


def send_email(to: str, subject: str, html: str, text: str, headers: dict[str, str] | None = None) -> None:
    cfg = current_app.config
    msg = EmailMessage()
    msg["From"] = formataddr((cfg["MAIL_FROM_NAME"], cfg["MAIL_FROM"]))
    msg["To"] = to
    msg["Subject"] = subject
    msg["Message-ID"] = make_msgid(domain=cfg["MAIL_FROM"].split("@")[-1])
    for key, value in (headers or {}).items():
        msg[key] = value
    # Două variante în același email: text simplu (pentru cititoare vechi și filtre anti-spam)
    # și HTML (varianta frumoasă). Programul de email o alege pe cea pe care o poate afișa.
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")

    if cfg["TESTING"]:
        # În teste nu trimitem nimic: păstrăm emailurile într-o listă, ca să le verificăm.
        current_app.extensions.setdefault("outbox", []).append(msg)
        return

    with smtplib.SMTP(cfg["MAIL_SERVER"], cfg["MAIL_PORT"], timeout=15) as smtp:
        if cfg["MAIL_USE_TLS"]:
            smtp.starttls()  # criptează legătura cu serverul de email
        if cfg["MAIL_USERNAME"]:
            smtp.login(cfg["MAIL_USERNAME"], cfg["MAIL_PASSWORD"])
        smtp.send_message(msg)
