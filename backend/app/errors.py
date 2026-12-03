"""Răspunsuri de eroare uniforme, în JSON, fără detalii interne.

Nu trimitem niciodată mesajul tehnic al unei erori neașteptate (stack trace):
ar putea dezvălui cum e construit serverul. Îl scriem doar în log.
"""
from flask import Flask, jsonify
from pydantic import ValidationError
from werkzeug.exceptions import HTTPException


def init_error_handlers(app: Flask) -> None:
    @app.errorhandler(ValidationError)
    def validation_error(err: ValidationError):
        details = [{"camp": ".".join(str(p) for p in e["loc"]), "problema": e["msg"]} for e in err.errors()]
        return jsonify(eroare="Datele trimise nu sunt corecte.", detalii=details), 422

    @app.errorhandler(HTTPException)
    def http_error(err: HTTPException):
        return jsonify(eroare=err.description), err.code

    @app.errorhandler(Exception)
    def unexpected(err: Exception):
        app.logger.exception("Eroare neașteptată")
        return jsonify(eroare="A apărut o eroare. Încearcă din nou."), 500
