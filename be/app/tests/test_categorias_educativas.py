"""
Módulo: tests/test_categorias_educativas.py
Descripción: Pruebas de las categorías del contenido educativo (issue #959).
"""
import pytest
from fastapi.testclient import TestClient

from app.tests.conftest import id_categoria_prueba

pytestmark = pytest.mark.usefixtures("categorias")

URL = "/api/v1/categorias-educativas"
URL_MODULOS = "/api/v1/contenido-educativo"
NUEVA = {"nombre": "Residuos orgánicos", "frase": "Qué hacer con los restos de comida"}


def _crear_modulo(client: TestClient, headers, categoria: str, **cambios) -> dict:
    datos = {
        "id_categoria": categoria,
        "titulo_tema": "Cómo separar la comida",
        "cuerpo_texto": "Texto con el largo mínimo que pide el módulo.",
        **cambios,
    }
    respuesta = client.post(URL_MODULOS, json=datos, headers=headers)
    assert respuesta.status_code == 201, respuesta.text
    return respuesta.json()


def _buscar(client: TestClient, headers, nombre: str) -> dict:
    return next(c for c in client.get(URL, headers=headers).json() if c["nombre"] == nombre)


class TestListar:
    def test_sin_login_devuelve_401(self, client: TestClient):
        assert client.get(URL).status_code == 401

    def test_cualquier_rol_las_ve_en_orden_con_sus_modulos(
        self, client: TestClient, admin_sistema_auth_headers, reciclador_auth_headers
    ):
        _crear_modulo(client, admin_sistema_auth_headers, id_categoria_prueba("Origen"))

        lista = client.get(URL, headers=reciclador_auth_headers).json()

        assert [c["orden"] for c in lista] == sorted(c["orden"] for c in lista)
        origen = _buscar(client, reciclador_auth_headers, "Origen")
        assert (origen["total_modulos"], origen["puede_eliminarse"]) == (1, False)


class TestCrear:
    def test_queda_al_final_auditable_y_sin_nombre_corto(self, client: TestClient, admin_sistema_auth_headers):
        ultimo = client.get(URL, headers=admin_sistema_auth_headers).json()[-1]["orden"]

        respuesta = client.post(URL, json=NUEVA, headers=admin_sistema_auth_headers)

        assert respuesta.status_code == 201
        datos = respuesta.json()
        assert (datos["orden"], datos["auditable"], datos["nombre_corto"]) == (ultimo + 1, True, None)

    @pytest.mark.parametrize("nombre", ["origen", "  ORÍGEN ", "Separacion en la   fuente"])
    def test_no_repite_un_nombre_aunque_cambien_tildes_o_mayusculas(
        self, client: TestClient, admin_sistema_auth_headers, nombre
    ):
        respuesta = client.post(URL, json={**NUEVA, "nombre": nombre}, headers=admin_sistema_auth_headers)

        assert respuesta.status_code == 409

    @pytest.mark.parametrize("campo", ["nombre", "frase"])
    def test_nombre_y_frase_son_obligatorios(self, client: TestClient, admin_sistema_auth_headers, campo):
        respuesta = client.post(URL, json={**NUEVA, campo: "   "}, headers=admin_sistema_auth_headers)

        assert respuesta.status_code == 422

    def test_la_portada_no_puede_ser_un_enlace_de_otro_sitio(self, client: TestClient, admin_sistema_auth_headers):
        respuesta = client.post(
            URL, json={**NUEVA, "url_portada": "https://sitio-malo.com/a.png"}, headers=admin_sistema_auth_headers
        )

        assert respuesta.status_code == 422

    def test_un_residente_no_puede_crear(self, client: TestClient, auth_headers):
        assert client.post(URL, json=NUEVA, headers=auth_headers).status_code == 403


class TestEditar:
    def test_renombrar_conserva_sus_modulos_y_corrige_los_enlaces(self, client: TestClient, admin_sistema_auth_headers):
        origen = id_categoria_prueba("Origen")
        modulo = _crear_modulo(client, admin_sistema_auth_headers, origen)
        con_enlace = _crear_modulo(
            client,
            admin_sistema_auth_headers,
            id_categoria_prueba("Destino"),
            titulo_tema="Módulo que enlaza",
            cuerpo_texto="Mira [esta otra categoría](/catalogo-educativo/Origen) para saber más.",
        )

        respuesta = client.put(
            f"{URL}/{origen}", json={"nombre": "Nombre nuevo", "frase": "Otra"}, headers=admin_sistema_auth_headers
        )

        assert respuesta.status_code == 200
        ver = lambda i: client.get(f"{URL_MODULOS}/{i}", headers=admin_sistema_auth_headers).json()  # noqa: E731
        assert ver(modulo["id_contenido"])["modulo_categoria"] == "Nombre nuevo"
        assert "(/catalogo-educativo/Nombre%20nuevo)" in ver(con_enlace["id_contenido"])["cuerpo_texto"]

    def test_puede_cambiar_solo_las_mayusculas_de_su_nombre(self, client: TestClient, admin_sistema_auth_headers):
        respuesta = client.put(
            f"{URL}/{id_categoria_prueba('Origen')}",
            json={"nombre": "ORIGEN", "frase": "Otra"},
            headers=admin_sistema_auth_headers,
        )

        assert respuesta.status_code == 200

    def test_una_categoria_que_no_existe_devuelve_404(self, client: TestClient, admin_sistema_auth_headers):
        respuesta = client.put(f"{URL}/{id_categoria_prueba('nada')}", json=NUEVA, headers=admin_sistema_auth_headers)

        assert respuesta.status_code == 404


class TestEliminar:
    def test_una_vacia_se_elimina(self, client: TestClient, admin_sistema_auth_headers):
        respuesta = client.delete(f"{URL}/{id_categoria_prueba('Origen')}", headers=admin_sistema_auth_headers)

        assert respuesta.status_code == 204

    def test_con_modulos_devuelve_409(self, client: TestClient, admin_sistema_auth_headers):
        _crear_modulo(client, admin_sistema_auth_headers, id_categoria_prueba("Origen"))

        respuesta = client.delete(f"{URL}/{id_categoria_prueba('Origen')}", headers=admin_sistema_auth_headers)

        assert respuesta.status_code == 409

    def test_un_residente_no_puede_eliminar(self, client: TestClient, auth_headers):
        assert client.delete(f"{URL}/{id_categoria_prueba('Origen')}", headers=auth_headers).status_code == 403


def test_un_modulo_no_acepta_una_categoria_que_no_existe(client: TestClient, admin_sistema_auth_headers):
    datos = {
        "id_categoria": id_categoria_prueba("nada"),
        "titulo_tema": "Título válido",
        "cuerpo_texto": "Texto con el largo mínimo que pide el módulo.",
    }

    assert client.post(URL_MODULOS, json=datos, headers=admin_sistema_auth_headers).status_code == 404
