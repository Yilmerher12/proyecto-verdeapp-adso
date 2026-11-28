"""
Módulo: tests/test_registro_bd.py
Descripción: Pruebas de API de POST /api/v1/auth/register contra la BD real de pruebas
             (verde_db_test), mirando DENTRO de la BD después de cada petición.
             Semana 6 del bootcamp de testing, issue #699.
¿Para qué? TestRegister (test_auth.py) ya comprueba las respuestas HTTP. Aquí se comprueba lo
           que de verdad quedó guardado en las tablas y qué responde el API cuando un dato
           choca con una restricción de la BD.
¿Impacto? Una respuesta 500 aquí significa que falta una regla en el servicio: es un hallazgo.
"""

import threading

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.dependencies import get_db
from app.main import app as fastapi_app
from app.models.conjunto_residencial import ConjuntoResidencial
from app.models.localidad import Localidad
from app.models.residente import Residente
from app.models.unidad import Unidad
from app.models.usuario import Usuario
from app.schemas.user import _validar_apellidos_obligatorio, _validar_nombre_obligatorio
from app.services import auth_service
from app.tests.conftest import TestSessionLocal
from app.utils.security import verify_password

URL = "/api/v1/auth/register"
MENSAJE_REGISTRO = "Registro recibido. Revisa tu correo para activar tu cuenta."


@pytest.fixture(autouse=True)
def sin_envio_de_correos(monkeypatch) -> None:
    """Apaga el envío real de correos en todas las pruebas de este archivo.

    ¿Qué? Reemplaza las tres funciones de correo de auth_service por una que no hace nada.
    ¿Para qué? El registro manda el correo en segundo plano; sin esto, cada prueba intentaría
               hablar con el servidor de correo.
    ¿Impacto? Aquí solo interesa lo que queda en la BD, no el correo (eso ya lo cubre TestRegister).
    """

    async def no_enviar(**kwargs) -> None:
        return None

    for nombre in ("send_verification_email", "send_password_reset_email", "send_duplicate_registration_email"):
        monkeypatch.setattr(auth_service, nombre, no_enviar)


def _payload_residente(conjunto: ConjuntoResidencial, **cambios) -> dict:
    """Payload válido de registro de Residente; `cambios` pisa los campos que cada prueba necesite."""
    payload = {
        "rol": "residente",
        "correo_electronico": "registro.bd@verdeapp.com",
        "password": "ClaveSegura123",
        "nombre": "Maria Jose",
        "apellidos": "Perez Gomez",
        "numero_telefonico": "3001112222",
        "id_conjunto_residencial": str(conjunto.id_conjunto_residencial),
        "torre": "TORRE 1",
        "apto": "303",
        "codigo_acceso": conjunto.codigo_acceso,
    }
    payload.update(cambios)
    return payload


class TestRegistroGuardaLoEsperadoEnLaBD:
    """El caso feliz, verificado en las tablas y no solo en la respuesta."""

    def test_registro_de_residente_deja_usuario_residente_y_contrasena_cifrada(
        self, client: TestClient, db: Session, conjunto_verificado: ConjuntoResidencial
    ) -> None:
        # Arrange
        # ¿Qué? Un correo y una contraseña propios de esta prueba.
        # ¿Para qué? Poder buscar en la BD exactamente la fila que este registro debe crear.
        correo = "feliz.bd@verdeapp.com"
        contrasena = "ClaveSegura123"
        payload = _payload_residente(conjunto_verificado, correo_electronico=correo, password=contrasena)

        # Act
        respuesta = client.post(URL, json=payload)

        # Assert: la respuesta
        assert respuesta.status_code == 201
        assert respuesta.json() == {"message": MENSAJE_REGISTRO}

        # Assert: la tabla usuarios
        # ¿Qué? .one() falla si hay 0 filas o más de 1 con ese correo.
        # ¿Para qué? Un registro duplicado en BD no se vería mirando solo la respuesta.
        usuario = db.query(Usuario).filter(Usuario.correo_electronico == correo).one()
        assert usuario.is_active is False  # hasta verificar el correo no puede entrar

        # Assert: la contraseña guardada es un hash bcrypt, nunca el texto escrito
        # ¿Qué? Los hashes de bcrypt empiezan con "$2" y verify_password confirma que salen de la contraseña.
        # ¿Impacto? Si algún día se guardara en texto plano, esta prueba lo detecta.
        assert usuario.password != contrasena
        assert contrasena not in usuario.password
        assert usuario.password.startswith("$2")
        assert verify_password(contrasena, usuario.password) is True

        # Assert: la tabla residentes y su unidad
        residente = db.query(Residente).filter(Residente.id_usuario == usuario.id_usuario).one()
        assert residente.nombre == "MARIA JOSE"  # el servicio guarda nombres en mayúsculas
        assert residente.apellidos == "PEREZ GOMEZ"
        unidad = db.query(Unidad).filter(Unidad.id_unidad == residente.id_unidad).one()
        assert unidad.id_conjunto_residencial == conjunto_verificado.id_conjunto_residencial
        assert (unidad.torre, unidad.apto) == ("TORRE 1", "303")


class TestRegistroRespetaLasLongitudesDeLasColumnas:
    """Qué responde el API cuando un texto no cabe en la columna: nunca un 500."""

    @pytest.mark.parametrize(
        ("campo", "maximo"),
        [("nombre", 100), ("apellidos", 150)],
    )
    def test_el_largo_maximo_se_guarda_y_uno_mas_se_rechaza_con_422(
        self, client: TestClient, db: Session, conjunto_verificado: ConjuntoResidencial, campo: str, maximo: int
    ) -> None:
        # Arrange
        # ¿Qué? Dos correos propios de esta prueba: uno para el largo exacto y otro para el largo + 1.
        # ¿Para qué? Probar el valor límite de cada lado de la regla (máximo y máximo + 1).
        # ¿Impacto? Los máximos (100 y 150) son el tamaño de las columnas residentes.nombre y .apellidos.
        correo_justo = f"limite.{campo}.justo@verdeapp.com"
        correo_largo = f"limite.{campo}.largo@verdeapp.com"

        # Act
        con_el_maximo = client.post(
            URL,
            json=_payload_residente(conjunto_verificado, correo_electronico=correo_justo, **{campo: "A" * maximo}),
        )
        con_uno_mas = client.post(
            URL,
            json=_payload_residente(conjunto_verificado, correo_electronico=correo_largo, **{campo: "A" * (maximo + 1)}),
        )

        # Assert: el largo exacto se guardó completo en la BD
        assert con_el_maximo.status_code == 201
        usuario = db.query(Usuario).filter(Usuario.correo_electronico == correo_justo).one()
        residente = db.query(Residente).filter(Residente.id_usuario == usuario.id_usuario).one()
        assert len(getattr(residente, campo)) == maximo

        # Assert: uno más se rechaza con un 422 que dice el tope, y no deja NADA en la BD
        assert con_uno_mas.status_code == 422
        assert str(maximo) in str(con_uno_mas.json()["detail"])
        assert db.query(Usuario).filter(Usuario.correo_electronico == correo_largo).count() == 0

    @pytest.mark.parametrize(
        ("campo", "maximo"),
        [("nombre", 100), ("apellidos", 150)],
    )
    def test_texto_que_crece_al_pasar_a_mayusculas_no_provoca_500(
        self, client: TestClient, db: Session, conjunto_verificado: ConjuntoResidencial, campo: str, maximo: int
    ) -> None:
        # Arrange
        # ¿Qué? "ß" es una letra válida que, al pasar a mayúsculas, se vuelve "SS" (dos caracteres).
        #       Con "ß" repetida `maximo` veces, el texto mide exactamente `maximo` al validarlo,
        #       pero el servicio lo guarda en mayúsculas y mediría el doble.
        # ¿Para qué? El servicio guarda nombre y apellidos con .upper(). Si la validación mide
        #           el texto SIN pasarlo a mayúsculas, un texto que "cabe" puede no caber en la columna.
        # ¿Impacto? Si no hay regla, la BD rechaza el INSERT y el API responde 500 (hallazgo).
        correo = f"mayusculas.{campo}@verdeapp.com"
        payload = _payload_residente(conjunto_verificado, correo_electronico=correo, **{campo: "ß" * maximo})

        # Act
        respuesta = client.post(URL, json=payload)

        # Assert
        # ¿Qué? Se espera un 4xx de validación y que no quede ninguna fila a medias.
        assert respuesta.status_code == 422, respuesta.text
        assert db.query(Usuario).filter(Usuario.correo_electronico == correo).count() == 0


class TestReglaDeLargoMideEnMayusculas:
    """Prueba UNITARIA del valor límite: la regla sola, sin API ni BD.

    ¿Qué? Llama directo a los validadores de nombre y apellidos.
    ¿Para qué? Es la red de la corrección del 500: si alguien vuelve a medir el texto sin pasarlo a
               mayúsculas, estas pruebas fallan en milisegundos y sin levantar nada.
    ¿Impacto? Las pruebas de API de arriba quedan como segunda red, contra la BD real.
    """

    @pytest.mark.parametrize(
        ("validar", "maximo"),
        [(_validar_nombre_obligatorio, 100), (_validar_apellidos_obligatorio, 150)],
    )
    def test_acepta_el_texto_que_en_mayusculas_mide_justo_el_maximo(self, validar, maximo: int) -> None:
        # Arrange
        # ¿Qué? "ß" mide 1 y en mayúsculas ("SS") mide 2: maximo // 2 letras ocupan justo el máximo.
        texto = "ß" * (maximo // 2)

        # Act y Assert
        assert validar(texto) == texto

    @pytest.mark.parametrize(
        ("validar", "maximo"),
        [(_validar_nombre_obligatorio, 100), (_validar_apellidos_obligatorio, 150)],
    )
    def test_rechaza_el_texto_que_en_mayusculas_pasa_del_maximo(self, validar, maximo: int) -> None:
        # Arrange
        # ¿Qué? Una letra más: en mayúsculas mide maximo + 2, aunque escrito mida solo maximo // 2 + 1.
        texto = "ß" * (maximo // 2 + 1)

        # Act y Assert
        with pytest.raises(ValueError, match=str(maximo)):
            validar(texto)


class TestRegistroSimultaneoDelMismoCorreo:
    """La carrera real: dos peticiones llegan a la vez con el mismo correo."""

    def test_dos_registros_simultaneos_dejan_una_sola_cuenta_y_ningun_500(self) -> None:
        # Arrange
        # ¿Qué? Aquí NO se usan los fixtures `db` ni `client`: dan una sola sesión compartida que
        #       se deshace al final, y dos hilos necesitan sesiones propias que SÍ guarden de verdad.
        # ¿Para qué? Que las dos peticiones lleguen al INSERT casi juntas y la BD (el UNIQUE de
        #           usuarios.correo_electronico) decida cuál gana. Con la sesión compartida eso no pasa.
        # ¿Impacto? Como estos datos se guardan de verdad, el bloque `finally` los borra a mano.
        correo = "carrera.real@verdeapp.com"
        with TestSessionLocal() as sesion:
            localidad = Localidad(nombre_localidad="Localidad Carrera Real")
            sesion.add(localidad)
            sesion.flush()
            conjunto = ConjuntoResidencial(
                id_localidad=localidad.id_localidad,
                nombre_conjunto="CONJUNTO CARRERA REAL",
                nit="900000000-9",
                direccion="Calle 1 # 1-1",
                verificado=True,
            )
            sesion.add(conjunto)
            sesion.commit()
            sesion.refresh(conjunto)
            id_localidad = localidad.id_localidad
            id_conjunto = conjunto.id_conjunto_residencial
            payload = _payload_residente(conjunto, correo_electronico=correo)

        # ¿Qué? Una segunda barrera, que cada petición cruza justo DESPUÉS de preguntarle a la BD
        #       "¿ya existe este correo?" (el pre-chequeo de register_user).
        # ¿Para qué? Sin ella, el segundo hilo casi siempre ve ya guardado al primero y entra por el
        #           camino normal de "correo repetido", sin tocar nunca el UNIQUE de la BD: una prueba
        #           que ni con el except IntegrityError quitado fallaba (mutante no detectado).
        #           Con la compuerta, los dos hilos ven "no existe" y los dos intentan insertar.
        # ¿Impacto? Todo lo demás es real: hilos reales, BD real y su UNIQUE decide cuál gana.
        despues_del_prechequeo = threading.Barrier(2)

        def sesion_real_por_peticion():
            sesion = TestSessionLocal()
            ejecutar = sesion.execute
            ya_espero = False

            def ejecutar_y_esperar(statement, *args, **kwargs):
                nonlocal ya_espero
                resultado = ejecutar(statement, *args, **kwargs)
                descripciones = getattr(statement, "column_descriptions", None)
                if not ya_espero and descripciones and descripciones[0].get("entity") is Usuario:
                    ya_espero = True
                    despues_del_prechequeo.wait(timeout=10)
                return resultado

            sesion.execute = ejecutar_y_esperar
            try:
                yield sesion
            finally:
                sesion.close()

        barrera = threading.Barrier(2)
        respuestas: list = []

        def registrar() -> None:
            # ¿Qué? raise_server_exceptions=False: un 500 llega como respuesta y se puede contar,
            #       en vez de romper el hilo con una excepción que nadie ve.
            cliente = TestClient(fastapi_app, raise_server_exceptions=False)
            barrera.wait()
            respuestas.append(cliente.post(URL, json=payload))

        fastapi_app.dependency_overrides[get_db] = sesion_real_por_peticion
        try:
            # Act
            hilos = [threading.Thread(target=registrar) for _ in range(2)]
            for hilo in hilos:
                hilo.start()
            for hilo in hilos:
                hilo.join(timeout=30)

            # Assert
            # ¿Qué? Por el diseño del issue #373 el correo repetido responde 201 igual que uno nuevo
            #       (no 409). Lo que no debe pasar nunca es un 500.
            assert [r.status_code for r in respuestas] == [201, 201], [r.text for r in respuestas]

            # ¿Qué? Se cuenta en la BD con una sesión nueva: solo una cuenta y un perfil.
            with TestSessionLocal() as sesion:
                usuarios = sesion.query(Usuario).filter(Usuario.correo_electronico == correo).all()
                assert len(usuarios) == 1
                assert sesion.query(Residente).filter(Residente.id_usuario == usuarios[0].id_usuario).count() == 1
        finally:
            fastapi_app.dependency_overrides.pop(get_db, None)
            # ¿Para qué? Estas sesiones sí hicieron commit: no pasan por el rollback del fixture `db`.
            with TestSessionLocal() as sesion:
                for usuario in sesion.query(Usuario).filter(Usuario.correo_electronico == correo).all():
                    sesion.query(Residente).filter(Residente.id_usuario == usuario.id_usuario).delete()
                    sesion.query(Usuario).filter(Usuario.id_usuario == usuario.id_usuario).delete()
                sesion.flush()
                sesion.query(Unidad).filter(Unidad.id_conjunto_residencial == id_conjunto).delete()
                sesion.query(ConjuntoResidencial).filter(ConjuntoResidencial.id_conjunto_residencial == id_conjunto).delete()
                sesion.query(Localidad).filter(Localidad.id_localidad == id_localidad).delete()
                sesion.commit()
