"""
Módulo: tests/test_busquedas_sin_resultado.py
Descripción: Pruebas de las búsquedas sin resultado y las palabras clave (issue #961).
"""

import pytest
from fastapi.testclient import TestClient

from app.tests.conftest import id_categoria_prueba

pytestmark = pytest.mark.usefixtures("categorias")

URL = "/api/v1/busquedas-sin-resultado"
URL_MODULOS = "/api/v1/contenido-educativo"


def _reportar(client: TestClient, headers, palabra: str):
    return client.post(URL, json={"palabra": palabra}, headers=headers)


def _lista(client: TestClient, headers) -> list[dict]:
    return client.get(URL, headers=headers).json()["items"]


def _crear_modulo(client: TestClient, headers) -> str:
    datos = {
        "id_categoria": id_categoria_prueba("Origen"),
        "titulo_tema": "Qué hacer con el plástico",
        "cuerpo_texto": "Texto con el largo mínimo que pide el módulo.",
    }
    return client.post(URL_MODULOS, json=datos, headers=headers).json()["id_contenido"]


def test_suma_las_repetidas_sin_importar_tildes_ni_mayusculas(
    client: TestClient, auth_headers, admin_sistema_auth_headers
):
    for palabra in ("Icopor", "  ícopor ", "cargador"):
        assert _reportar(client, auth_headers, palabra).status_code == 204

    assert [(b["palabra"], b["veces"]) for b in _lista(client, admin_sistema_auth_headers)] == [
        ("icopor", 2),
        ("cargador", 1),
    ]


@pytest.mark.parametrize("palabra", ["ab", "   ", "a" * 61])
def test_rechaza_palabras_muy_cortas_o_muy_largas(client: TestClient, auth_headers, palabra):
    assert _reportar(client, auth_headers, palabra).status_code == 422


def test_permisos(client: TestClient, auth_headers):
    assert _reportar(client, {}, "icopor").status_code == 401
    assert client.get(URL, headers=auth_headers).status_code == 403


def test_asignar_guarda_la_palabra_en_el_modulo_y_la_saca_de_la_lista(
    client: TestClient, auth_headers, admin_sistema_auth_headers
):
    id_modulo = _crear_modulo(client, admin_sistema_auth_headers)
    _reportar(client, auth_headers, "icopor")
    busqueda = _lista(client, admin_sistema_auth_headers)[0]["id_busqueda"]

    respuesta = client.post(
        f"{URL}/{busqueda}/asignar", json={"id_contenido": id_modulo}, headers=admin_sistema_auth_headers
    )

    assert respuesta.status_code == 204
    assert _lista(client, admin_sistema_auth_headers) == []
    modulos = client.get(URL_MODULOS, headers=auth_headers).json()
    assert next(m for m in modulos if m["id_contenido"] == id_modulo)["palabras_clave"] == ["icopor"]


def test_asignar_a_un_modulo_que_no_existe_no_pierde_la_busqueda(
    client: TestClient, auth_headers, admin_sistema_auth_headers
):
    _reportar(client, auth_headers, "icopor")
    busqueda = _lista(client, admin_sistema_auth_headers)[0]["id_busqueda"]

    respuesta = client.post(
        f"{URL}/{busqueda}/asignar", json={"id_contenido": busqueda}, headers=admin_sistema_auth_headers
    )

    assert respuesta.status_code == 404
    assert len(_lista(client, admin_sistema_auth_headers)) == 1


def test_una_descartada_no_vuelve_a_aparecer(
    client: TestClient, auth_headers, admin_sistema_auth_headers
):
    _reportar(client, auth_headers, "asdfg")
    busqueda = _lista(client, admin_sistema_auth_headers)[0]["id_busqueda"]

    assert client.delete(f"{URL}/{busqueda}", headers=admin_sistema_auth_headers).status_code == 204
    _reportar(client, auth_headers, "asdfg")

    assert _lista(client, admin_sistema_auth_headers) == []
    assert client.delete(f"{URL}/{busqueda}", headers=admin_sistema_auth_headers).status_code == 404
