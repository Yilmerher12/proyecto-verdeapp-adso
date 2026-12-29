"""
Módulo: seed.py
Descripción: Siembra los datos de prueba (roles, localidades, conjuntos
residenciales reales, usuarios de prueba, puntos de acopio) en la base de
datos.
¿Para qué? Antes ese SQL vivía en init_db.sql en la raíz del repo y Postgres
lo ejecutaba solo, automáticamente, al crear su volumen — pero ese mismo
archivo también CREABA las tablas, compitiendo con Alembic: en un volumen
nuevo, Alembic intentaba crear las mismas tablas que init_db.sql ya había
creado, y el backend se caía con "relation ... already exists". Ahora Alembic
es el único que crea/modifica tablas, y este script solo inserta datos,
después de que las migraciones ya corrieron.
¿Impacto? Se ejecuta desde el Dockerfile, después de "alembic upgrade head"
y antes de arrancar Uvicorn. Es seguro correrlo muchas veces: si la tabla
"roles" ya tiene datos, asume que la base ya fue sembrada y no hace nada
(evita repetir los DELETE de app/seed_data.sql y de importar_conjuntos_reales
contra una base con datos reales).
"""

import csv
import json
import shutil
from pathlib import Path

from sqlalchemy import text
from sqlalchemy.engine import Connection

from app.database import engine
from app.utils.codigo_acceso import generar_codigo_acceso
from app.utils.ids import generar_uuid4

SEED_FILE = Path(__file__).parent / "seed_data.sql"
CONJUNTOS_CSV = Path(__file__).parent / "data" / "conjuntos_residenciales_bogota.csv"
ECA_CSV = Path(__file__).parent / "data" / "eca_inventario_uaesp.csv"
# ¿Qué? Los módulos del catálogo educativo, con su fuente citada en cada texto (issue #519).
CONTENIDO_EDUCATIVO_JSON = Path(__file__).parent / "data" / "contenido_educativo.json"
CATEGORIAS_JSON = Path(__file__).parent / "data" / "categorias_educativas.json"
CARPETA_PORTADAS = Path(__file__).parent / "data" / "categorias"
CARPETA_ADJUNTOS = Path(__file__).parent / "uploads" / "adjuntos"
# ¿Qué? Correos de contacto de las organizaciones, en un archivo aparte que NO se sube al repositorio
#       (está en .gitignore, como el .env). Si no existe, el directorio funciona igual, sin correos.
# ¿Para qué? El repositorio es público y algunos correos son direcciones personales (Gmail, Yahoo).
ECA_CORREOS_CSV = Path(__file__).parent / "data" / "eca_correos_uaesp.csv"

# ¿Qué? Contraseña compartida por los usuarios de prueba: AdminVerde2026*
PASSWORD_HASH_PRUEBA = "$2b$12$xSluyevTDoPhwiydwB3OhetVHh1miUiGivw99ChVJxBGl.zaC6EMW"

# ¿Qué? Conjunto real (de Usaquén) que usan el Admin de Conjunto, el
#       Reciclador y el Residente de prueba.
# ¿Para qué? Antes esto era un conjunto INVENTADO ("TORRES DE ARANJUEZ").
#           Ahora es un nombre real y único en el CSV (verificado con
#           `awk` antes de elegirlo — varios nombres del dataset se repiten
#           en más de un edificio de la misma localidad), para que los
#           usuarios de prueba apunten siempre al mismo registro exacto.
CONJUNTO_DE_PRUEBA = "AGRUPACION QUINTAS DE ARANJUEZ"


def ya_esta_sembrada(connection: Connection) -> bool:
    resultado = connection.execute(text("SELECT COUNT(*) FROM roles"))
    return resultado.scalar() > 0


def conjuntos_ya_importados(connection: Connection) -> bool:
    """
    ¿Qué? Revisión INDEPENDIENTE de `ya_esta_sembrada` — esta solo mira si
          ya hay conjuntos residenciales importados del CSV real.
    ¿Para qué? Bug real encontrado (2026-08-27): antes `main()` solo
              revisaba `ya_esta_sembrada` (tabla `roles`) para decidir si
              sembrar TODO, incluyendo `importar_conjuntos_reales()`. Quien
              ya tenía una base de datos local sembrada ANTES de que se
              agregara el CSV real de conjuntos (feat/conjuntos-reales-bogota)
              nunca recibía los conjuntos nuevos al hacer `git pull` y
              volver a correr `seed.py` — `roles` ya tenía filas, así que
              `main()` se salía de inmediato sin llegar a
              `importar_conjuntos_reales()`.
    ¿Impacto? Con esta revisión aparte, si en el futuro se agrega otra
              sección nueva a la siembra, cada una puede revisar su propia
              condición en vez de depender de un único flag "ya sembrada"
              que solo es cierto para lo que existía en ese momento.
    """
    resultado = connection.execute(text("SELECT COUNT(*) FROM conjuntos_residenciales"))
    return resultado.scalar() > 0


def importar_conjuntos_reales(connection: Connection) -> None:
    """
    ¿Qué? Reemplaza los conjuntos de prueba por los conjuntos residenciales
          REALES de Bogotá — dataset "Propiedad Horizontal.BogotáDC"
          (Secretaría Distrital de Gobierno, vía su servicio geográfico
          ArcGIS REST, actualizado a noviembre de 2025). Ver
          docs/gestion-proyecto/datos/fuente-datos-conjuntos-reales.md.
    ¿Para qué? Antes había 40 conjuntos inventados (2 por localidad, con
              NITs de relleno "900123456-X"). Con datos reales, un residente
              puede buscar y de verdad encontrar su conjunto al registrarse.
    ¿Impacto? El CSV ya viene filtrado a "PROPIEDAD HORIZONTAL RESIDENCIAL"
             desde el origen (campo CATEPROP del servicio) y con el id de
             localidad ya numérico (mismo esquema 1-20 que usa nuestra
             tabla `localidades`) — no hace falta adivinar tipos de
             propiedad ni mapear nombres de localidad aquí.
             El NIT queda NULL — el dataset no lo trae, y un NIT inventado
             se vería tan real como uno de verdad sin serlo (el campo ya es
             editable por el Admin de Conjunto desde su panel, para cuando
             quiera completarlo). Tampoco se importa el nombre de la persona
             de contacto que si trae el dataset original: es un dato
             personal real de alguien que nunca autorizó mostrarlo aquí.
    """
    connection.execute(text("DELETE FROM unidades"))
    connection.execute(text("DELETE FROM conjuntos_residenciales"))

    vistos: set[tuple[int, str, str]] = set()
    # ¿Qué? Códigos de acceso ya usados en ESTE lote — evita que dos filas
    #       de la misma importación choquen entre sí (la restricción
    #       UNIQUE de la columna solo protege contra choques al momento
    #       de insertar, no evita generarlos de entrada).
    codigos_usados: set[str] = set()
    filas_a_insertar: list[dict] = []

    def _codigo_acceso_unico() -> str:
        codigo = generar_codigo_acceso()
        while codigo in codigos_usados:
            codigo = generar_codigo_acceso()
        codigos_usados.add(codigo)
        return codigo

    with CONJUNTOS_CSV.open(encoding="utf-8", newline="") as archivo:
        for fila in csv.DictReader(archivo, delimiter=";"):
            nombre = fila["nombre_conjunto"].strip()
            direccion = fila["direccion"].strip()
            id_localidad_texto = fila["id_localidad"].strip()
            if not nombre or not direccion or not id_localidad_texto:
                continue
            id_localidad = int(id_localidad_texto)

            clave = (id_localidad, nombre.upper(), direccion.upper())
            if clave in vistos:
                continue
            vistos.add(clave)

            # ¿Qué? id_conjunto_residencial y codigo_acceso se generan
            #       aquí, en Python.
            # ¿Para qué? Esta inserción usa SQL crudo (text()), no el ORM —
            #           los "default=" que viven en el modelo SQLAlchemy
            #           NUNCA se ejecutan en este camino. Sin generarlos a
            #           mano aquí, Postgres intentaría insertar la fila sin
            #           valor para columnas NOT NULL y fallaría.
            filas_a_insertar.append(
                {
                    "id_conjunto_residencial": generar_uuid4(),
                    "id_localidad": id_localidad,
                    "nombre_conjunto": nombre,
                    "direccion": direccion,
                    "codigo_acceso": _codigo_acceso_unico(),
                }
            )

    if filas_a_insertar:
        connection.execute(
            text(
                "INSERT INTO conjuntos_residenciales "
                "(id_conjunto_residencial, id_localidad, nombre_conjunto, direccion, verificado, codigo_acceso) "
                "VALUES (:id_conjunto_residencial, :id_localidad, :nombre_conjunto, :direccion, TRUE, :codigo_acceso)"
            ),
            filas_a_insertar,
        )
    print(f"[seed] {len(filas_a_insertar)} conjuntos residenciales reales sembrados.")


def importar_eca_inventario(connection: Connection) -> None:
    """
    ¿Qué? Carga las ECA del inventario de la UAESP (Resolución 698 de 2023) como puntos de acopio.
          Fuente y licencia: docs/gestion-proyecto/datos/fuente-datos-puntos-acopio-eca.md.
    ¿Para qué? El directorio solo tenía 9 ECA de un dataset de 2020. Issue #664.
    ¿Impacto? Se puede correr las veces que haga falta: una ECA que ya existe (mismo
              numero_resolucion) no se toca, así que no duplica ni pisa lo que el Admin Sistema
              haya editado. A diferencia de los conjuntos, NO hace DELETE: borraría los
              comentarios internos de los puntos. Los correos solo rellenan los que están vacíos.
              Por lo mismo, NO corrige una base ya sembrada con el inventario anterior (799 filas):
              quien la tenga debe reiniciar su base de datos (ver README, "Reiniciar la base de datos").
    """
    filas: list[dict] = []
    with ECA_CSV.open(encoding="utf-8", newline="") as archivo:
        for fila in csv.DictReader(archivo, delimiter=";"):
            filas.append(
                {
                    "id_punto_acopio": generar_uuid4(),
                    "numero_resolucion": fila["numero_resolucion"],
                    "nombre": fila["nombre"],
                    "latitud": fila["latitud"],
                    "longitud": fila["longitud"],
                    "direccion": fila["direccion"],
                    "id_localidad": int(fila["id_localidad"]),
                }
            )

    # ¿Qué? SQL crudo (text()): los default= del modelo no corren aquí, por eso el id y activo van a mano.
    connection.execute(
        text(
            "INSERT INTO puntos_acopios (id_punto_acopio, numero_resolucion, nombre, "
            "latitud, longitud, direccion, id_localidad, activo) "
            "VALUES (:id_punto_acopio, :numero_resolucion, :nombre, "
            ":latitud, :longitud, :direccion, :id_localidad, TRUE) "
            "ON CONFLICT (numero_resolucion) DO NOTHING"
        ),
        filas,
    )
    print(f"[seed] Inventario de ECA de la UAESP revisado: {len(filas)} filas en el CSV.")

    if not ECA_CORREOS_CSV.exists():
        print("[seed] No hay data/eca_correos_uaesp.csv: las ECA quedan sin correo de contacto.")
        return
    with ECA_CORREOS_CSV.open(encoding="utf-8", newline="") as archivo:
        correos = [
            {"numero_resolucion": f["numero_resolucion"], "correo": f["correo"]}
            for f in csv.DictReader(archivo, delimiter=";")
        ]
    if correos:
        connection.execute(
            text(
                "UPDATE puntos_acopios SET correo_contacto = :correo "
                "WHERE numero_resolucion = :numero_resolucion AND correo_contacto IS NULL"
            ),
            correos,
        )
    print(f"[seed] {len(correos)} correos de contacto de ECA revisados.")


def sembrar_usuarios_prueba(connection: Connection) -> None:
    """
    ¿Qué? Admin de Conjunto, Reciclador y Residente de prueba, todos
          vinculados a CONJUNTO_DE_PRUEBA (un conjunto real de Usaquén).
    ¿Para qué? Evitar repetir registro + verificación de correo + invitación
              + aceptación a mano en cada prueba durante el desarrollo.
    ¿Impacto? Misma contraseña que el superadmin (AdminVerde2026*). Quedan
             ACTIVOS y el reciclador YA autorizado en el conjunto — no hace
             falta repetir el flujo de invitar/aceptar para probar el resto
             de la app.
    """
    # ¿Qué? id_usuario/id_administrador/id_reciclador/id_administrador_conjunto
    #       se generan aquí, en Python — mismo motivo que en
    #       importar_conjuntos_reales(): este INSERT es SQL crudo, no pasa
    #       por el ORM, así que el "default=generar_uuid4" del modelo nunca
    #       se ejecuta en este camino.
    connection.execute(
        text(
            "INSERT INTO usuarios (id_usuario, id_rol, correo_electronico, password, is_active) VALUES "
            "(:id_admin_conjunto, 4, 'admin.conjunto.prueba@verdeapp.com', :pw, true), "
            "(:id_reciclador_usuario, 3, 'reciclador.prueba@verdeapp.com', :pw, true), "
            "(:id_residente_usuario, 2, 'residente.prueba@verdeapp.com', :pw, true) "
            "ON CONFLICT DO NOTHING"
        ),
        {
            "id_admin_conjunto": generar_uuid4(),
            "id_reciclador_usuario": generar_uuid4(),
            "id_residente_usuario": generar_uuid4(),
            "pw": PASSWORD_HASH_PRUEBA,
        },
    )

    connection.execute(
        text(
            "INSERT INTO administradores_conjunto (id_administrador, id_usuario, nombre, apellidos, numero_telefonico) "
            "SELECT :id_administrador, id_usuario, 'ADMIN', 'DE PRUEBA', '3000000000' FROM usuarios "
            "WHERE correo_electronico = 'admin.conjunto.prueba@verdeapp.com' ON CONFLICT DO NOTHING"
        ),
        {"id_administrador": generar_uuid4()},
    )

    connection.execute(
        text(
            "INSERT INTO recicladores (id_reciclador, id_usuario, localidad_id, nombre, apellidos, numero_telefonico, asociacion) "
            "SELECT :id_reciclador, id_usuario, 1, 'RECICLADOR', 'DE PRUEBA', '3000000001', 'INDEPENDIENTE' FROM usuarios "
            "WHERE correo_electronico = 'reciclador.prueba@verdeapp.com' ON CONFLICT DO NOTHING"
        ),
        {"id_reciclador": generar_uuid4()},
    )

    # ¿Qué? Vincula al Admin de Conjunto de prueba con CONJUNTO_DE_PRUEBA.
    connection.execute(
        text(
            "INSERT INTO administradores_conjuntos (id_administrador_conjunto, id_administrador, id_conjunto_residencial) "
            "SELECT :id_asignacion, ac.id_administrador, c.id_conjunto_residencial "
            "FROM administradores_conjunto ac "
            "JOIN usuarios u ON u.id_usuario = ac.id_usuario "
            "CROSS JOIN (SELECT id_conjunto_residencial FROM conjuntos_residenciales "
            "            WHERE nombre_conjunto = :nombre LIMIT 1) c "
            "WHERE u.correo_electronico = 'admin.conjunto.prueba@verdeapp.com' "
            "ON CONFLICT DO NOTHING"
        ),
        {"nombre": CONJUNTO_DE_PRUEBA, "id_asignacion": generar_uuid4()},
    )

    # ¿Qué? Vincula directamente al Reciclador de prueba con CONJUNTO_DE_PRUEBA,
    #       como si ya hubiera aceptado una invitación.
    # ¿Impacto? Desde que recicladores_conjuntos pasó a ser un modelo con
    #           historial (fecha_autorizacion/fecha_revocacion), "id" y
    #           "fecha_autorizacion" son obligatorias — sin darles valor
    #           aquí, este INSERT tumbaba el seed completo en cualquier
    #           base de datos nueva.
    connection.execute(
        text(
            "INSERT INTO recicladores_conjuntos (id, id_reciclador, id_conjunto_residencial, fecha_autorizacion) "
            "SELECT :id_vinculo, r.id_reciclador, c.id_conjunto_residencial, now() "
            "FROM recicladores r "
            "JOIN usuarios u ON u.id_usuario = r.id_usuario "
            "CROSS JOIN (SELECT id_conjunto_residencial FROM conjuntos_residenciales "
            "            WHERE nombre_conjunto = :nombre LIMIT 1) c "
            "WHERE u.correo_electronico = 'reciclador.prueba@verdeapp.com' "
            "ON CONFLICT DO NOTHING"
        ),
        {"nombre": CONJUNTO_DE_PRUEBA, "id_vinculo": generar_uuid4()},
    )

    connection.execute(
        text(
            "INSERT INTO unidades (id_unidad, id_conjunto_residencial, torre, apto) "
            "SELECT :id_unidad, id_conjunto_residencial, 'Torre A', '101' FROM conjuntos_residenciales "
            "WHERE nombre_conjunto = :nombre LIMIT 1 ON CONFLICT DO NOTHING"
        ),
        {"nombre": CONJUNTO_DE_PRUEBA, "id_unidad": generar_uuid4()},
    )

    connection.execute(
        text(
            "INSERT INTO residentes (id_residente, id_usuario, id_unidad, nombre, apellidos, numero_telefonico) "
            "SELECT :id_residente, u.id_usuario, un.id_unidad, 'RESIDENTE', 'DE PRUEBA', '3000000002' "
            "FROM usuarios u "
            "CROSS JOIN (SELECT un2.id_unidad FROM unidades un2 "
            "            JOIN conjuntos_residenciales c ON c.id_conjunto_residencial = un2.id_conjunto_residencial "
            "            WHERE c.nombre_conjunto = :nombre AND un2.torre = 'Torre A' AND un2.apto = '101' "
            "            LIMIT 1) un "
            "WHERE u.correo_electronico = 'residente.prueba@verdeapp.com' "
            "ON CONFLICT DO NOTHING"
        ),
        {"nombre": CONJUNTO_DE_PRUEBA, "id_residente": generar_uuid4()},
    )
    print("[seed] Usuarios de prueba sembrados (Admin de Conjunto, Reciclador, Residente).")


def sembrar_datos_con_uuid_generado(connection: Connection) -> None:
    """
    ¿Qué? Siembra el superadministrador — dato que antes vivía como INSERT
          estático en seed_data.sql. Los puntos de acopio ya no se siembran
          aquí: vienen del inventario de la UAESP (importar_eca_inventario,
          issue #664). El contenido educativo tampoco: vive en
          importar_contenido_educativo (issue #519).
    ¿Para qué? Su llave primaria ahora es UUID (generar_uuid4, ver
              app/utils/ids.py) — un INSERT de SQL puro y estático ya no
              puede generarla, así que se movió aquí junto con
              conjuntos_residenciales y los usuarios de prueba, que ya
              tenían este mismo tratamiento.
    ¿Impacto? Mismos datos exactos que antes, solo cambia dónde se genera
              su ID.
    """
    # ¿Qué? Superadministrador oficial compartido para el equipo de desarrollo.
    # Contraseña hasheada: AdminVerde2026*
    connection.execute(
        text(
            "INSERT INTO usuarios (id_usuario, id_rol, correo_electronico, password, is_active) "
            "VALUES (:id_usuario, 1, 'admin@verdeapp.com', "
            "'$2b$12$xSluyevTDoPhwiydwB3OhetVHh1miUiGivw99ChVJxBGl.zaC6EMW', true) "
            "ON CONFLICT DO NOTHING"
        ),
        {"id_usuario": generar_uuid4()},
    )
    print("[seed] Superadmin sembrado.")


def importar_contenido_educativo(connection: Connection) -> None:
    """
    ¿Qué? Carga los módulos del catálogo educativo desde data/contenido_educativo.json,
          y solo inserta el que todavía no existe con ese título. Crea la categoría del módulo si falta (datos en
          data/categorias_educativas.json).
    ¿Para qué? Antes los 6 módulos estaban dentro de sembrar_datos_con_uuid_generado, que solo
              corre con la base vacía (tabla `roles` sin filas): quien ya tenía su base sembrada
              nunca recibía módulos nuevos. Además `ON CONFLICT DO NOTHING` no servía para evitar
              duplicados, porque la única regla de unicidad de la tabla es el `id`, y cada corrida
              genera un `id` nuevo. Por eso se pregunta por el título (issue #519), que no se repite en el archivo: así
              renombrar una categoría en la pantalla no vuelve a crear sus módulos.
    ¿Impacto? Se puede correr las veces que haga falta sin duplicar nada y sin pisar el texto de
              un módulo que el Admin del Sistema haya editado. Un módulo que el Admin borre o al
              que le cambie el título vuelve a aparecer en la próxima corrida (solo pasa en
              desarrollo: el Dockerfile no corre el seed en producción). Tampoco borra nada: un
              módulo que se retire del archivo sigue en una base ya sembrada hasta que se
              reinicie el volumen de Docker.
    """
    modulos = json.loads(CONTENIDO_EDUCATIVO_JSON.read_text(encoding="utf-8"))
    categorias = {c["nombre"]: c for c in json.loads(CATEGORIAS_JSON.read_text(encoding="utf-8"))}
    nuevos = 0
    for modulo in modulos:
        if connection.execute(
            text("SELECT 1 FROM contenido_educativo WHERE titulo_tema = :titulo_tema"), modulo
        ).first():
            continue
        categoria = categorias[modulo["modulo_categoria"]]
        connection.execute(
            text(
                "INSERT INTO categorias_educativas (id_categoria, nombre, frase, orden, auditable, nombre_corto) "
                "VALUES (:id_categoria, :nombre, :frase, :orden, :auditable, :nombre_corto) "
                "ON CONFLICT (nombre) DO NOTHING"
            ),
            {**categoria, "id_categoria": generar_uuid4()},
        )
        connection.execute(
            text(
                "INSERT INTO contenido_educativo "
                "(id_contenido, id_categoria, orden, titulo_tema, cuerpo_texto, fecha_publicacion, url_video, url_guia, "
                "resumen, palabras_clave, preguntas) "
                "SELECT :id_contenido, id_categoria, :orden, :titulo_tema, :cuerpo_texto, :fecha_publicacion, "
                ":url_video, :url_guia, :resumen, :palabras_clave, CAST(:preguntas AS jsonb) FROM categorias_educativas WHERE nombre = :modulo_categoria"
            ),
            {
                **modulo,
                "id_contenido": generar_uuid4(),
                # Solo los módulos ya reescritos traen quiz (issue #964).
                "resumen": modulo.get("resumen", []),
                "palabras_clave": modulo.get("palabras_clave", []),
                "preguntas": json.dumps(modulo.get("preguntas", [])),
            },
        )
        nuevos += 1
    print(f"[seed] Contenido educativo revisado: {len(modulos)} módulos en el archivo, {nuevos} nuevos.")


def poner_portadas_de_categorias(connection: Connection, carpeta: Path | None = None) -> None:
    """
    ¿Qué? Copia la portada de cada categoría del archivo a /uploads/adjuntos/ y la asigna a la que no tenga.
    ¿Para qué? Las portadas vienen en el repositorio (data/categorias/); lo subido no.
    ¿Impacto? No pisa una portada puesta en la pantalla. Si se quitó la de una de las 8, el seed la vuelve a poner.
    """
    carpeta = carpeta or CARPETA_ADJUNTOS
    puestas = 0
    for categoria in json.loads(CATEGORIAS_JSON.read_text(encoding="utf-8")):
        sin_portada = connection.execute(
            text("SELECT 1 FROM categorias_educativas WHERE nombre = :nombre AND url_portada IS NULL"), categoria
        ).first()
        if not sin_portada:
            continue
        nombre_archivo = f"{generar_uuid4()}.jpg"
        carpeta.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(CARPETA_PORTADAS / categoria["portada"], carpeta / nombre_archivo)
        connection.execute(
            text("UPDATE categorias_educativas SET url_portada = :url WHERE nombre = :nombre"),
            {"url": f"/uploads/adjuntos/{nombre_archivo}", "nombre": categoria["nombre"]},
        )
        puestas += 1
    print(f"[seed] Portadas de categorías: {puestas} nuevas.")


def main() -> None:
    with engine.connect() as connection:
        nucleo_ya_sembrado = ya_esta_sembrada(connection)

        if not nucleo_ya_sembrado:
            sql = SEED_FILE.read_text(encoding="utf-8")
            connection.exec_driver_sql(sql)
            connection.commit()

            sembrar_datos_con_uuid_generado(connection)
            connection.commit()
        else:
            print("[seed] Los datos base (roles, localidades, superadmin, etc.) ya existen, no se siembran de nuevo.")

        # ¿Qué? Revisión aparte de la del núcleo — ver conjuntos_ya_importados().
        if not conjuntos_ya_importados(connection):
            importar_conjuntos_reales(connection)
            connection.commit()
        else:
            print("[seed] Los conjuntos residenciales reales ya están importados, no se vuelven a traer del CSV.")

        # ¿Qué? Se revisa siempre (es idempotente): quien ya tenía la base sembrada recibe las ECA nuevas.
        importar_eca_inventario(connection)
        connection.commit()

        # ¿Qué? Igual que las ECA: se revisa siempre, así quien ya tenía la base sembrada recibe los módulos nuevos.
        importar_contenido_educativo(connection)
        poner_portadas_de_categorias(connection)
        connection.commit()

        if not nucleo_ya_sembrado:
            sembrar_usuarios_prueba(connection)
            connection.commit()

        print("[seed] Siembra verificada/completada.")


if __name__ == "__main__":
    main()
