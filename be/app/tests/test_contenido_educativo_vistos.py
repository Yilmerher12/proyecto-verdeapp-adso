"""
Módulo: tests/test_contenido_educativo_vistos.py
Descripción: Pruebas del quiz y de las lecciones aprobadas por cada Residente (HU-005).
¿Para qué? El avance de "Aprende a reciclar" solo debe contar lo aprobado, una vez
           por Residente, y el quiz nunca debe revelar la respuesta correcta.
"""

import uuid

from fastapi.testclient import TestClient


import pytest

from app.tests.conftest import id_categoria_prueba

pytestmark = pytest.mark.usefixtures("categorias")

URL = "/api/v1/contenido-educativo"


def _payload(**cambios):
    datos = {
        "id_categoria": id_categoria_prueba("Separación en la fuente"),
        "titulo_tema": "Código de colores de bolsas",
        "cuerpo_texto": "Blanco: aprovechables. Negro: no aprovechables. Verde: orgánicos.",
    }
    datos.update(cambios)
    return datos


def _crear(client: TestClient, headers: dict[str, str], **cambios) -> str:
    respuesta = client.post(URL, json=_payload(**cambios), headers=headers)
    assert respuesta.status_code == 201, respuesta.text
    return respuesta.json()["id_contenido"]


def _preguntas(n: int = 6) -> list[dict]:
    return [{"texto": f"Pregunta {i}", "opciones": ["a", "b", "c"], "correcta": 1, "tema": f"Tarjeta {i}"} for i in range(n)]


def _responder(client: TestClient, headers, contenido: str, mal: int = 0):
    quiz = client.get(f"{URL}/{contenido}/quiz", headers=headers).json()["preguntas"]
    respuestas = [{"pregunta": p["indice"], "opcion": 0 if i < mal else 1} for i, p in enumerate(quiz)]
    return client.post(f"{URL}/{contenido}/quiz", json={"respuestas": respuestas}, headers=headers)


def _vistos(client: TestClient, headers) -> list[str]:
    return client.get(f"{URL}/vistos", headers=headers).json()["ids"]


class TestQuiz:
    def test_sin_login_devuelve_401(self, client: TestClient):
        assert client.get(f"{URL}/vistos").status_code == 401
        assert client.get(f"{URL}/{uuid.uuid4()}/quiz").status_code == 401

    def test_solo_el_residente_presenta_el_quiz(
        self, client: TestClient, reciclador_auth_headers, admin_sistema_auth_headers, admin_conjunto_auth_headers
    ):
        contenido = _crear(client, admin_sistema_auth_headers, preguntas=_preguntas())
        for headers in (reciclador_auth_headers, admin_sistema_auth_headers, admin_conjunto_auth_headers):
            assert client.get(f"{URL}/{contenido}/quiz", headers=headers).status_code == 403
            assert client.get(f"{URL}/vistos", headers=headers).status_code == 403

    def test_salen_4_preguntas_sin_la_respuesta_correcta(
        self, client: TestClient, auth_headers, admin_sistema_auth_headers
    ):
        contenido = _crear(client, admin_sistema_auth_headers, preguntas=_preguntas(7))

        respuesta = client.get(f"{URL}/{contenido}/quiz", headers=auth_headers)
        catalogo = client.get(URL, headers=auth_headers)

        assert len({p["indice"] for p in respuesta.json()["preguntas"]}) == 4
        assert "correcta" not in respuesta.text
        assert "correcta" not in catalogo.text
        assert catalogo.json()[0]["tiene_quiz"] is True

    def test_con_todo_bien_queda_aprobada_una_sola_vez(
        self, client: TestClient, auth_headers, admin_sistema_auth_headers
    ):
        contenido = _crear(client, admin_sistema_auth_headers, preguntas=_preguntas())

        assert _responder(client, auth_headers, contenido).json()["aprobado"] is True
        _responder(client, auth_headers, contenido)

        assert _vistos(client, auth_headers) == [contenido]

    def test_con_un_error_no_queda_aprobada_y_dice_el_tema(
        self, client: TestClient, auth_headers, admin_sistema_auth_headers
    ):
        contenido = _crear(client, admin_sistema_auth_headers, preguntas=_preguntas())

        resultado = _responder(client, auth_headers, contenido, mal=1).json()

        assert (resultado["aciertos"], resultado["aprobado"], len(resultado["temas_fallados"])) == (3, False, 1)
        assert _vistos(client, auth_headers) == []

    def test_no_se_aprueba_repitiendo_la_misma_pregunta(
        self, client: TestClient, auth_headers, admin_sistema_auth_headers
    ):
        contenido = _crear(client, admin_sistema_auth_headers, preguntas=_preguntas())
        respuestas = [{"pregunta": 0, "opcion": 1}] * 4

        respuesta = client.post(f"{URL}/{contenido}/quiz", json={"respuestas": respuestas}, headers=auth_headers)

        assert respuesta.status_code == 422

    def test_una_pregunta_que_ya_no_existe_pide_empezar_de_nuevo(
        self, client: TestClient, auth_headers, admin_sistema_auth_headers
    ):
        contenido = _crear(client, admin_sistema_auth_headers, preguntas=_preguntas())
        respuestas = [{"pregunta": i, "opcion": 1} for i in (0, 1, 2, 9)]

        respuesta = client.post(f"{URL}/{contenido}/quiz", json={"respuestas": respuestas}, headers=auth_headers)

        assert respuesta.status_code == 409

    def test_con_menos_de_6_preguntas_no_hay_quiz(self, client: TestClient, auth_headers, admin_sistema_auth_headers):
        contenido = _crear(client, admin_sistema_auth_headers, preguntas=_preguntas(5))

        assert client.get(f"{URL}/{contenido}/quiz", headers=auth_headers).status_code == 404
        assert client.get(f"{URL}/{contenido}", headers=auth_headers).json()["tiene_quiz"] is False

    def test_si_se_elimina_el_modulo_su_aprobado_desaparece(
        self, client: TestClient, auth_headers, admin_sistema_auth_headers
    ):
        contenido = _crear(client, admin_sistema_auth_headers, preguntas=_preguntas())
        _responder(client, auth_headers, contenido)

        assert client.delete(f"{URL}/{contenido}", headers=admin_sistema_auth_headers).status_code == 204

        assert _vistos(client, auth_headers) == []


class TestCamposNuevos:
    def test_se_guardan_y_el_admin_recupera_las_preguntas(
        self, client: TestClient, admin_sistema_auth_headers, auth_headers
    ):
        contenido = _crear(
            client,
            admin_sistema_auth_headers,
            resumen=["Limpio y seco", " "],
            palabras_clave=["Ícopor", "icopor "],
            preguntas=_preguntas(),
        )

        modulo = client.get(f"{URL}/{contenido}", headers=auth_headers).json()
        preguntas = client.get(f"{URL}/{contenido}/preguntas", headers=admin_sistema_auth_headers).json()

        assert (modulo["resumen"], modulo["palabras_clave"]) == (["Limpio y seco"], ["icopor"])
        assert preguntas == _preguntas()
        assert client.get(f"{URL}/{contenido}/preguntas", headers=auth_headers).status_code == 403

    def test_editar_sin_mandarlos_no_los_borra(self, client: TestClient, admin_sistema_auth_headers):
        contenido = _crear(
            client, admin_sistema_auth_headers, resumen=["Uno"], palabras_clave=["atun"], preguntas=_preguntas()
        )

        editado = client.put(f"{URL}/{contenido}", json=_payload(), headers=admin_sistema_auth_headers).json()

        assert (editado["resumen"], editado["palabras_clave"], editado["tiene_quiz"]) == (["Uno"], ["atun"], True)

    @pytest.mark.parametrize(
        "cambios",
        [
            {"resumen": ["a", "b", "c", "d", "e"]},
            {"preguntas": _preguntas(8)},
            {"preguntas": [{"texto": "x", "opciones": ["a", "a", "b"], "correcta": 0}]},
            {"preguntas": [{"texto": "x", "opciones": ["a", "b"], "correcta": 0}]},
        ],
    )
    def test_rechaza_lo_que_pasa_de_los_limites(self, client: TestClient, admin_sistema_auth_headers, cambios):
        respuesta = client.post(URL, json=_payload(**cambios), headers=admin_sistema_auth_headers)

        assert respuesta.status_code == 422
