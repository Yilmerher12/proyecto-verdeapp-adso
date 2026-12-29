"""
Módulo: tests/test_repaso_educativo.py
Descripción: «¿Qué falló?» de la auditoría y «Toca repasar» del Residente (issue #962).
"""
import pytest
from fastapi.testclient import TestClient

from app.tests.conftest import id_categoria_prueba
from app.tests.test_auditoria_conjunto import (  # noqa: F401
    _archivo_valido,
    _avisar_llegada,
    _payload_valido,
    reciclador_autorizado,
)
from app.tests.test_contenido_educativo_vistos import _crear, _preguntas, _responder

pytestmark = pytest.mark.usefixtures("categorias")
TEMA = "Separación en la fuente y código de colores"


@pytest.fixture()
def lecciones(client: TestClient, admin_sistema_auth_headers) -> list[str]:
    categoria = id_categoria_prueba(TEMA)
    return [
        _crear(client, admin_sistema_auth_headers, titulo_tema=t, id_categoria=categoria, preguntas=_preguntas())
        for t in ("Lección uno", "Lección dos")
    ]


def _auditar(client, headers, conjunto, **cambios):
    _avisar_llegada(client, headers, conjunto.id_conjunto_residencial)
    return client.post(
        "/api/v1/auditorias-conjunto",
        headers=headers,
        data=_payload_valido(conjunto.id_conjunto_residencial) | cambios,
        files=_archivo_valido(),
    )


def _repaso(client, headers) -> dict:
    return client.get("/api/v1/contenido-educativo/repaso", headers=headers).json()


def test_sin_auditoria_no_hay_nada_que_repasar(client, auth_headers, lecciones):
    assert _repaso(client, auth_headers) == {"marcadas": [], "pendientes": []}


def test_solo_el_residente(client, reciclador_auth_headers):
    assert client.get("/api/v1/contenido-educativo/repaso", headers=reciclador_auth_headers).status_code == 403


def test_marcando_una_solo_esa_queda_hasta_aprobarla_otra_vez(
    client, auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_autorizado, lecciones  # noqa: F811
):
    uno = lecciones[0]
    _responder(client, auth_headers, uno)  # aprobada ANTES de la auditoría: no cuenta
    assert _auditar(client, reciclador_auth_headers, conjunto_verificado, ids_contenido=[uno]).status_code == 201

    assert _repaso(client, auth_headers) == {"marcadas": [uno], "pendientes": [uno]}
    _responder(client, auth_headers, uno)
    assert _repaso(client, auth_headers) == {"marcadas": [uno], "pendientes": []}


def test_sin_marcar_queda_toda_la_categoria(
    client, auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_autorizado, lecciones  # noqa: F811
):
    _auditar(client, reciclador_auth_headers, conjunto_verificado)
    assert set(_repaso(client, auth_headers)["pendientes"]) == set(lecciones)


def test_con_bueno_las_marcas_no_cuentan(
    client, auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_autorizado, lecciones  # noqa: F811
):
    _auditar(client, reciclador_auth_headers, conjunto_verificado, nivel_desempeno="BUENA", ids_contenido=[lecciones[0]])
    assert _repaso(client, auth_headers) == {"marcadas": [], "pendientes": []}


def test_no_acepta_una_leccion_de_otro_tema(
    client, admin_sistema_auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_autorizado  # noqa: F811
):
    otra = _crear(client, admin_sistema_auth_headers)
    respuesta = _auditar(
        client, reciclador_auth_headers, conjunto_verificado,
        ids_contenido=[otra], id_categoria=id_categoria_prueba("Residuos peligrosos del hogar"),
    )
    assert respuesta.status_code == 400
