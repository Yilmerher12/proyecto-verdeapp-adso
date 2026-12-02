"""
Módulo: tests/test_reciclador_conjunto.py
Descripción: Pruebas del flujo de invitación de un Administrador de Conjunto hacia
             un Reciclador ya registrado.
¿Para qué? Aquí lo crítico es la doble verificación de pertenencia: el Admin de
           Conjunto solo puede invitar a SU conjunto (no a cualquiera), y el
           Reciclador solo puede aceptar/rechazar SUS propias invitaciones.
"""

from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session


class TestResponseModelRecicladorConjunto:
    """Los 2 endpoints de acción de /reciclador-conjunto que no declaraban su respuesta (response_model),
    más las 2 descargas (CSV y PDF) de la agenda del conjunto, que devuelven un archivo.

    ¿Qué? Antes /openapi.json mostraba esas respuestas como `{}`. Ahora invitar y responder salen de
          esquemas, y las descargas declaran su tipo de archivo en `responses`.
    ¿Para qué? response_model quita los campos que el esquema no incluya: estas pruebas fijan las
              claves exactas para que ninguna desaparezca sin que nadie lo note.
    """

    def test_openapi_declara_la_respuesta_de_invitar_y_responder(self, client: TestClient):
        spec = client.get("/openapi.json").json()
        esperado = {
            ("/api/v1/reciclador-conjunto/invitar", "201"): "InvitacionEnviadaResponse",
            ("/api/v1/reciclador-conjunto/invitaciones/{id_invitacion}/responder", "200"): "MessageResponse",
        }
        for (ruta, codigo), esquema in esperado.items():
            declarado = spec["paths"][ruta]["post"]["responses"][codigo]["content"]["application/json"]["schema"]
            assert declarado == {"$ref": f"#/components/schemas/{esquema}"}, ruta

    def test_openapi_declara_las_descargas_como_archivo_no_como_json(self, client: TestClient):
        spec = client.get("/openapi.json").json()
        base = "/api/v1/conjunto-panel/mis-conjuntos/{id_conjunto_residencial}/agenda/historial"

        csv = spec["paths"][f"{base}/csv"]["get"]["responses"]["200"]["content"]
        pdf = spec["paths"][f"{base}/pdf"]["get"]["responses"]["200"]["content"]

        assert csv == {"text/csv": {"schema": {"type": "string"}}}
        assert pdf == {"application/pdf": {"schema": {"type": "string", "format": "binary"}}}

    def test_invitar_responde_id_estado_y_mensaje(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test
    ):
        response = client.post(
            "/api/v1/reciclador-conjunto/invitar",
            headers=admin_conjunto_auth_headers,
            json={
                "correo_reciclador": reciclador_test.correo_electronico,
                "id_conjunto_residencial": str(conjunto_verificado.id_conjunto_residencial),
            },
        )

        assert response.status_code == 201
        cuerpo = response.json()
        assert set(cuerpo) == {"id", "estado", "message"}
        assert cuerpo["estado"] == "PENDIENTE"
        assert cuerpo["message"] == "Invitación enviada correctamente."

    def test_responder_devuelve_solo_el_mensaje(
        self, client: TestClient, admin_conjunto_auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_test
    ):
        invitar = client.post(
            "/api/v1/reciclador-conjunto/invitar",
            headers=admin_conjunto_auth_headers,
            json={
                "correo_reciclador": reciclador_test.correo_electronico,
                "id_conjunto_residencial": str(conjunto_verificado.id_conjunto_residencial),
            },
        )

        response = client.post(
            f"/api/v1/reciclador-conjunto/invitaciones/{invitar.json()['id']}/responder",
            headers=reciclador_auth_headers,
            json={"aceptar": True},
        )

        assert response.status_code == 200
        assert response.json() == {"message": "Invitación aceptada. Ya estás autorizado en ese conjunto."}


class TestInvitar:
    def test_admin_conjunto_invita_a_su_reciclador(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test, acciones_admin
    ):
        response = client.post(
            "/api/v1/reciclador-conjunto/invitar",
            headers=admin_conjunto_auth_headers,
            json={
                "correo_reciclador": reciclador_test.correo_electronico,
                "id_conjunto_residencial": str(conjunto_verificado.id_conjunto_residencial),
            },
        )
        assert response.status_code == 201
        assert response.json()["estado"] == "PENDIENTE"

        # Issue #376
        [accion] = acciones_admin()
        assert accion["action"] == "reciclador_invitado"
        assert accion["reciclador"] == "re***@verdeapp.com"
        assert accion["conjunto"] == str(conjunto_verificado.id_conjunto_residencial)

    def test_tope_de_invitaciones_pendientes_por_conjunto(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test, monkeypatch
    ):
        """Issue #398 (CN-056): con el tope en 1, la segunda invitación se rechaza
        por el tope (antes de revisar si ese mismo reciclador ya tiene una pendiente)."""
        from app.services import reciclador_conjunto_service

        monkeypatch.setattr(reciclador_conjunto_service, "MAXIMO_INVITACIONES_PENDIENTES_POR_CONJUNTO", 1)
        cuerpo = {
            "correo_reciclador": reciclador_test.correo_electronico,
            "id_conjunto_residencial": str(conjunto_verificado.id_conjunto_residencial),
        }

        primera = client.post("/api/v1/reciclador-conjunto/invitar", headers=admin_conjunto_auth_headers, json=cuerpo)
        assert primera.status_code == 201

        segunda = client.post("/api/v1/reciclador-conjunto/invitar", headers=admin_conjunto_auth_headers, json=cuerpo)
        assert segunda.status_code == 400
        assert "1 invitaciones pendientes" in segunda.json()["detail"]

    def test_no_puede_invitar_a_un_conjunto_ajeno(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_no_verificado, reciclador_test
    ):
        """conjunto_no_verificado no está asignado a admin_conjunto_test."""
        response = client.post(
            "/api/v1/reciclador-conjunto/invitar",
            headers=admin_conjunto_auth_headers,
            json={
                "correo_reciclador": reciclador_test.correo_electronico,
                "id_conjunto_residencial": str(conjunto_no_verificado.id_conjunto_residencial),
            },
        )
        assert response.status_code == 403

    def test_correo_que_no_es_reciclador_devuelve_404(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_verificado, test_user
    ):
        """test_user es un Residente, no un Reciclador."""
        response = client.post(
            "/api/v1/reciclador-conjunto/invitar",
            headers=admin_conjunto_auth_headers,
            json={
                "correo_reciclador": test_user.correo_electronico,
                "id_conjunto_residencial": str(conjunto_verificado.id_conjunto_residencial),
            },
        )
        assert response.status_code == 404


class TestFlujoDelReciclador:
    def _invitar(self, client, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test):
        response = client.post(
            "/api/v1/reciclador-conjunto/invitar",
            headers=admin_conjunto_auth_headers,
            json={
                "correo_reciclador": reciclador_test.correo_electronico,
                "id_conjunto_residencial": str(conjunto_verificado.id_conjunto_residencial),
            },
        )
        return response.json()["id"]

    def test_reciclador_ve_su_invitacion_pendiente(
        self, client: TestClient, admin_conjunto_auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_test
    ):
        self._invitar(client, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test)

        response = client.get("/api/v1/reciclador-conjunto/mis-invitaciones", headers=reciclador_auth_headers)
        assert response.status_code == 200
        assert len(response.json()) == 1
        assert response.json()[0]["nombre_conjunto"] == conjunto_verificado.nombre_conjunto

    def test_reciclador_acepta_y_queda_autorizado(
        self, client: TestClient, admin_conjunto_auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_test
    ):
        id_invitacion = self._invitar(client, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test)

        respuesta = client.post(
            f"/api/v1/reciclador-conjunto/invitaciones/{id_invitacion}/responder",
            headers=reciclador_auth_headers,
            json={"aceptar": True},
        )
        assert respuesta.status_code == 200

        autorizados = client.get(
            "/api/v1/reciclador-conjunto/mis-conjuntos-autorizados", headers=reciclador_auth_headers
        )
        assert autorizados.status_code == 200
        ids = [c["id_conjunto_residencial"] for c in autorizados.json()]
        assert str(conjunto_verificado.id_conjunto_residencial) in ids

    def test_reciclador_rechaza_y_no_queda_autorizado(
        self, client: TestClient, admin_conjunto_auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_test
    ):
        id_invitacion = self._invitar(client, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test)

        respuesta = client.post(
            f"/api/v1/reciclador-conjunto/invitaciones/{id_invitacion}/responder",
            headers=reciclador_auth_headers,
            json={"aceptar": False},
        )
        assert respuesta.status_code == 200

        autorizados = client.get(
            "/api/v1/reciclador-conjunto/mis-conjuntos-autorizados", headers=reciclador_auth_headers
        )
        assert autorizados.json() == []

    def test_admin_conjunto_ve_las_invitaciones_de_su_conjunto(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test
    ):
        self._invitar(client, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test)

        response = client.get(
            f"/api/v1/reciclador-conjunto/mi-conjunto/{conjunto_verificado.id_conjunto_residencial}/invitaciones",
            headers=admin_conjunto_auth_headers,
        )
        assert response.status_code == 200
        assert len(response.json()) == 1
        assert response.json()[0]["correo_reciclador"] == reciclador_test.correo_electronico


class TestRecicladoresAutorizadosDelAdmin:
    """¿Por qué? El Admin de Conjunto no tenía NINGÚN endpoint para ver
    quién está realmente autorizado en su conjunto — solo veía el
    historial de invitaciones (`.../invitaciones`), que es una tabla
    distinta de la autorización real (`recicladores_conjuntos`). Un
    reciclador vinculado por fuera del flujo de invitar/aceptar (como
    hace `seed_data.sql` a propósito) quedaba invisible para el admin,
    aunque sí estuviera autorizado — este bug fue reportado en vivo."""

    def test_sin_autorizados_devuelve_lista_vacia(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_verificado
    ):
        response = client.get(
            f"/api/v1/reciclador-conjunto/mi-conjunto/{conjunto_verificado.id_conjunto_residencial}/autorizados",
            headers=admin_conjunto_auth_headers,
        )
        assert response.status_code == 200
        assert response.json() == []

    def test_reciclador_vinculado_por_fuera_de_una_invitacion_si_aparece(
        self,
        client: TestClient,
        admin_conjunto_auth_headers,
        conjunto_verificado,
        reciclador_test,
        db: Session,
    ):
        """Reproduce exactamente el caso de seed_data.sql: un reciclador
        vinculado directo en recicladores_conjuntos, SIN pasar por
        /invitar ni /responder."""
        db.execute(
            text(
                "INSERT INTO recicladores_conjuntos "
                "(id, id_reciclador, id_conjunto_residencial, fecha_autorizacion) "
                "SELECT gen_random_uuid(), r.id_reciclador, :cid, now() "
                "FROM recicladores r WHERE r.id_usuario = :uid"
            ),
            {"cid": conjunto_verificado.id_conjunto_residencial, "uid": reciclador_test.id_usuario},
        )
        db.commit()

        # La lista de invitaciones se queda vacía a propósito — nunca hubo una.
        invitaciones = client.get(
            f"/api/v1/reciclador-conjunto/mi-conjunto/{conjunto_verificado.id_conjunto_residencial}/invitaciones",
            headers=admin_conjunto_auth_headers,
        )
        assert invitaciones.json() == []

        # Pero sí debe aparecer como autorizado — ese es el fix.
        autorizados = client.get(
            f"/api/v1/reciclador-conjunto/mi-conjunto/{conjunto_verificado.id_conjunto_residencial}/autorizados",
            headers=admin_conjunto_auth_headers,
        )
        assert autorizados.status_code == 200
        correos = [r["correo_electronico"] for r in autorizados.json()]
        assert reciclador_test.correo_electronico in correos

    def test_no_puede_ver_autorizados_de_un_conjunto_ajeno(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_no_verificado
    ):
        response = client.get(
            f"/api/v1/reciclador-conjunto/mi-conjunto/{conjunto_no_verificado.id_conjunto_residencial}/autorizados",
            headers=admin_conjunto_auth_headers,
        )
        assert response.status_code == 403


class TestRevocarReciclador:
    """
    ¿Por qué? El Admin de Conjunto no tenía ninguna forma de terminar la
    relación con un reciclador ya autorizado — solo invitar/aceptar/listar.
    Revocar es un soft-delete (fecha_revocacion), no borra el historial.
    """

    def _url(self, conjunto, reciclador_usuario) -> str:
        # ¿Qué? reciclador_usuario es un Usuario (fixture reciclador_test) —
        #       el endpoint necesita el id_reciclador de su perfil, no el id_usuario.
        return (
            f"/api/v1/reciclador-conjunto/mi-conjunto/{conjunto.id_conjunto_residencial}"
            f"/autorizados/{reciclador_usuario.reciclador.id_reciclador}"
        )

    def _autorizar(self, client, admin_conjunto_auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_test):
        id_invitacion = self._invitar(client, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test)
        client.post(
            f"/api/v1/reciclador-conjunto/invitaciones/{id_invitacion}/responder",
            headers=reciclador_auth_headers,
            json={"aceptar": True},
        )

    def _invitar(self, client, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test):
        response = client.post(
            "/api/v1/reciclador-conjunto/invitar",
            headers=admin_conjunto_auth_headers,
            json={
                "correo_reciclador": reciclador_test.correo_electronico,
                "id_conjunto_residencial": str(conjunto_verificado.id_conjunto_residencial),
            },
        )
        return response.json()["id"]

    def test_revoca_y_desaparece_de_autorizados(
        self,
        client: TestClient,
        admin_conjunto_auth_headers,
        reciclador_auth_headers,
        conjunto_verificado,
        reciclador_test,
        acciones_admin,
    ):
        self._autorizar(client, admin_conjunto_auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_test)

        response = client.delete(
            self._url(conjunto_verificado, reciclador_test), headers=admin_conjunto_auth_headers
        )
        assert response.status_code == 204

        # Issue #376: la última acción anotada (la primera es la invitación de _autorizar).
        accion = acciones_admin()[-1]
        assert accion["action"] == "reciclador_revocado"
        assert accion["reciclador"] == str(reciclador_test.reciclador.id_reciclador)
        assert accion["conjunto"] == str(conjunto_verificado.id_conjunto_residencial)

        autorizados = client.get(
            f"/api/v1/reciclador-conjunto/mi-conjunto/{conjunto_verificado.id_conjunto_residencial}/autorizados",
            headers=admin_conjunto_auth_headers,
        )
        assert autorizados.json() == []

    def test_reciclador_recibe_notificacion(
        self,
        client: TestClient,
        admin_conjunto_auth_headers,
        reciclador_auth_headers,
        conjunto_verificado,
        reciclador_test,
    ):
        self._autorizar(client, admin_conjunto_auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_test)
        client.delete(self._url(conjunto_verificado, reciclador_test), headers=admin_conjunto_auth_headers)

        notifs = client.get("/api/v1/notificaciones/mis-notificaciones", headers=reciclador_auth_headers)
        assert any(n["tipo"] == "RECICLADOR_REVOCADO" for n in notifs.json())

    def test_se_puede_volver_a_invitar_tras_revocar(
        self,
        client: TestClient,
        admin_conjunto_auth_headers,
        reciclador_auth_headers,
        conjunto_verificado,
        reciclador_test,
    ):
        """El historial se conserva (queda como fila revocada), pero no bloquea una nueva invitación."""
        self._autorizar(client, admin_conjunto_auth_headers, reciclador_auth_headers, conjunto_verificado, reciclador_test)
        client.delete(self._url(conjunto_verificado, reciclador_test), headers=admin_conjunto_auth_headers)

        response = client.post(
            "/api/v1/reciclador-conjunto/invitar",
            headers=admin_conjunto_auth_headers,
            json={
                "correo_reciclador": reciclador_test.correo_electronico,
                "id_conjunto_residencial": str(conjunto_verificado.id_conjunto_residencial),
            },
        )
        assert response.status_code == 201

    def test_reciclador_no_autorizado_devuelve_404(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_verificado, reciclador_test
    ):
        """Nunca se invitó/aceptó — no hay nada que revocar."""
        response = client.delete(
            self._url(conjunto_verificado, reciclador_test), headers=admin_conjunto_auth_headers
        )
        assert response.status_code == 404

    def test_no_puede_revocar_en_un_conjunto_ajeno(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_no_verificado, reciclador_test
    ):
        response = client.delete(
            self._url(conjunto_no_verificado, reciclador_test), headers=admin_conjunto_auth_headers
        )
        assert response.status_code == 403

    def test_sin_login_devuelve_401(self, client: TestClient, conjunto_verificado, reciclador_test):
        response = client.delete(self._url(conjunto_verificado, reciclador_test))
        assert response.status_code == 401

    def test_reciclador_no_puede_revocar_devuelve_403(
        self, client: TestClient, reciclador_auth_headers, conjunto_verificado, reciclador_test
    ):
        """Un Reciclador no tiene perfil de Administrador de Conjunto."""
        response = client.delete(self._url(conjunto_verificado, reciclador_test), headers=reciclador_auth_headers)
        assert response.status_code == 403


class TestAutorizacionUnificada:
    """¿Por qué? Issue #4 (hallazgo B5 de la auditoría) — antes, un rol
    equivocado en los endpoints exclusivos del Reciclador (mis-invitaciones,
    responder, mis-conjuntos-autorizados) devolvía 404 "Perfil de reciclador
    no encontrado" en vez de un 403 por rol — el service nunca llegaba a
    confirmar el rol, solo notaba que no existía la fila de Reciclador.
    Ahora el router usa require_role ANTES de que el service se entere."""

    def test_residente_no_puede_ver_invitaciones_de_reciclador(self, client: TestClient, auth_headers):
        """auth_headers pertenece a un Residente (ver conftest)."""
        response = client.get("/api/v1/reciclador-conjunto/mis-invitaciones", headers=auth_headers)
        assert response.status_code == 403

    def test_residente_no_puede_ver_conjuntos_autorizados_de_reciclador(self, client: TestClient, auth_headers):
        response = client.get("/api/v1/reciclador-conjunto/mis-conjuntos-autorizados", headers=auth_headers)
        assert response.status_code == 403

    def test_admin_conjunto_sin_asignacion_a_ese_conjunto_devuelve_403(
        self, client: TestClient, admin_conjunto_auth_headers, conjunto_no_verificado
    ):
        """conjunto_no_verificado no está asignado a admin_conjunto_test — mismo 403 uniforme."""
        response = client.get(
            f"/api/v1/reciclador-conjunto/mi-conjunto/{conjunto_no_verificado.id_conjunto_residencial}/invitaciones",
            headers=admin_conjunto_auth_headers,
        )
        assert response.status_code == 403
