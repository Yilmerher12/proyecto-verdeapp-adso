"""
Módulo: tests/test_config.py
Descripción: Tests de las validaciones de arranque de app/config.py (issue #315).
¿Para qué? Comprobar que una configuración insegura detiene el backend en vez
           de dejarlo arrancar en silencio.
"""

import pytest
from pydantic import ValidationError

from app.config import Settings

CLAVE_REAL = "3f9a1c7e5b2d4f6a8c0e1b3d5f7a9c2e4b6d8f0a1c3e5b7d9f1a3c5e7b9d1f3a"


def _settings(**valores: str) -> Settings:
    """Construye Settings sin leer be/.env, solo con los valores dados."""
    base = {
        "DATABASE_URL": "postgresql://u:p@localhost/db",
        "SECRET_KEY": CLAVE_REAL,
        "ENVIRONMENT": "development",
    }
    return Settings(_env_file=None, **{**base, **valores})


def test_acepta_una_clave_generada_al_azar() -> None:
    assert _settings().SECRET_KEY == CLAVE_REAL


def test_rechaza_la_clave_de_ejemplo_del_env_example() -> None:
    """Tiene 34 caracteres: antes pasaba la regla de longitud."""
    with pytest.raises(ValidationError, match="valor de ejemplo"):
        _settings(SECRET_KEY="reemplaza-esto-por-tu-propia-clave")


def test_rechaza_una_clave_corta() -> None:
    with pytest.raises(ValidationError, match="32 caracteres"):
        _settings(SECRET_KEY="corta")


@pytest.mark.parametrize("valor", ["prod", "Production", "testing"])
def test_rechaza_un_environment_desconocido(valor: str) -> None:
    with pytest.raises(ValidationError):
        _settings(ENVIRONMENT=valor)


def test_rechaza_arrancar_sin_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    """Issue #371: sin la variable, el backend no debe asumir "development"."""
    monkeypatch.delenv("ENVIRONMENT", raising=False)
    with pytest.raises(ValidationError, match="ENVIRONMENT"):
        Settings(
            _env_file=None,
            DATABASE_URL="postgresql://u:p@localhost/db",
            SECRET_KEY=CLAVE_REAL,
        )


def test_rechaza_un_algoritmo_distinto_de_hs256() -> None:
    with pytest.raises(ValidationError):
        _settings(ALGORITHM="none")


def test_el_limite_de_peticiones_esta_encendido_por_defecto() -> None:
    assert _settings().RATE_LIMIT_ENABLED is True


def test_permite_apagar_el_limite_de_peticiones_en_desarrollo() -> None:
    """Es lo que hacen los E2E con --repeat-each: salen todos desde la misma IP."""
    assert _settings(RATE_LIMIT_ENABLED="false").RATE_LIMIT_ENABLED is False


def test_rechaza_apagar_el_limite_de_peticiones_en_produccion() -> None:
    with pytest.raises(ValidationError, match="RATE_LIMIT_ENABLED"):
        _settings(ENVIRONMENT="production", RATE_LIMIT_ENABLED="false")


def test_database_url_sin_driver_usa_psycopg2() -> None:
    """SQLAlchemy 2.1 usaría psycopg (v3) por defecto, que no está instalado."""
    assert _settings().DATABASE_URL == "postgresql+psycopg2://u:p@localhost/db"


def test_database_url_con_driver_explicito_se_respeta() -> None:
    url = "postgresql+psycopg://u:p@localhost/db"
    assert _settings(DATABASE_URL=url).DATABASE_URL == url
