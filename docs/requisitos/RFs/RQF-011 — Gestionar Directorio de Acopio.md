# RQF-011 — Gestionar Directorio de Acopio

---

## Identificación

| Campo         | Valor                          |
| ------------- | ------------------------------ |
| **ID** | RQF-011                        |
| **Nombre** | Gestionar Directorio de Acopio |
| **Módulo** | Directorio / Administración    |
| **Prioridad** | Alta                           |
| **Estado** | Implementado                   |
| **Usuarios** | admin_sistema                  |

---

## Descripción

El sistema debe permitir al usuario con rol 'Admin_sistema' registrar, actualizar y dar de baja los puntos de acopio oficiales, asignándolos a una localidad específica para su posterior filtrado por parte de los Residentes.

---

## Entradas

| Campo            | Tipo   | Obligatorio | Validaciones                                                                 |
| ---------------- | ------ | ----------- | ---------------------------------------------------------------------------- |
| `nombre`             | Texto  | Sí          | Máximo 200 caracteres                                                    |
| `direccion`          | Texto  | Sí          | Máximo 255 caracteres                                                    |
| `nombre_encargado`   | Texto  | No          | Máximo 100 caracteres                                                    |
| `telefono_contacto`  | Texto  | No          | Máximo 15 caracteres                                                     |
| `id_localidad`       | Número | Sí          | Debe coincidir obligatoriamente con un ID existente en la tabla `localidades`|
| `url_foto`           | Texto  | No          | Solo una imagen que subió esta misma app: `/uploads/adjuntos/<uuid>.jpg`, `.png` o `.webp` (máximo 500 caracteres); un enlace externo se rechaza con 422. Vacío es "sin foto". Al editar, si no se manda, la foto se quita |
| `motivo_cambio`      | Texto  | No (solo al editar) | Máximo 1000 caracteres. No se guarda en el punto: queda como un comentario |
| `texto` (comentario) | Texto  | Sí (al comentar) | Máximo 1000 caracteres, no puede ir vacío                              |

<!-- ¿Qué? Los nombres de campo y su obligatoriedad se corrigieron para
     coincidir con el modelo real (be/app/models/punto_acopio.py) —
     la versión original de este documento tenía un único campo
     "datos_contacto" que nunca se implementó así; el contacto quedó
     separado en nombre_encargado + telefono_contacto, ambos opcionales. -->

---

## Proceso

1. El `admin_sistema` ingresa al panel de gestión del directorio.
2. Selecciona la opción de registrar un nuevo punto de acopio.
3. Llena el formulario ingresando nombre, dirección, datos de contacto y selecciona la localidad desde un menú desplegable.
4. El frontend envía la petición `POST` o `PUT` al backend.
5. El backend valida los permisos de administrador del usuario.
6. El backend verifica la integridad referencial (asegurando que `localidad_id` exista en PostgreSQL).
7. Se inserta o actualiza el registro en la tabla `Puntos_Acopio`.
8. El sistema notifica el éxito de la operación.

### Panel de gestión (frontend)

- Los puntos se muestran en una tabla (columnas Punto, Localidad y Estado), ordenada por localidad y luego por nombre, con una fila compacta por punto, de a 20 por página (barra "Mostrando X–Y de Z" al pie). Arriba hay un resumen ("798 puntos en 18 localidades · 1 de baja").
- Se puede buscar por nombre, dirección u organización (sin importar tildes) y filtrar por localidad (solo las que tienen puntos) y por estado (Todos / Activos / De baja, con su conteo). Desde el issue #664 todo se calcula en el servidor, porque el inventario de la UAESP trae cientos de puntos: la búsqueda espera unos 350 ms tras la última tecla, y los conteos y la lista de localidades vienen de `GET /admin/puntos-acopio/resumen`, que cuenta todos los puntos sin filtros. Al cambiar la búsqueda, un filtro o la página se pliega la fila abierta y se vuelve a la primera página.
- Cada fila termina con un kebab (tres puntos) con las acciones: "Ver ficha", "Editar" y "Dar de baja" o, si el punto ya está de baja, "Reactivar" y "Eliminar definitivamente". Un clic en la fila no hace nada: la ficha solo se despliega desde el kebab.
- "Ver ficha" despliega la fila (una a la vez) con la ficha del punto (Ubicación con el botón "Cómo llegar", que busca en Google Maps con dirección + localidad + Bogotá, y Contacto, con "Sin teléfono" y "Sin encargado" cuando faltan) y, debajo, los comentarios del administrador (autor y fecha) con su campo para agregar uno.
- "Editar" abre el formulario en un modal centrado, el mismo de "Nuevo punto de acopio".
- El formulario trae el campo opcional "Foto del punto": se sube con `POST /api/v1/uploads/adjunto` (mismo componente de imagen que comunicados y novedades: vista previa, JPG/PNG/WEBP, máximo 5 MB, botón para quitarla) y el punto solo guarda su ruta. Si el punto tiene foto, la ficha la muestra a la izquierda en pantalla grande y arriba en celular, y se amplía al tocarla; sin foto no se muestra nada.
- Al editar, el campo opcional "Motivo del cambio" deja constancia de por qué cambió algo (ej. nuevo encargado o dueño): se guarda como un comentario más del punto, en la misma transacción que el cambio.
- Los comentarios son internos: solo los ve el Admin Sistema, nunca Residentes ni Recicladores.

---

## Salidas

| Escenario           | Código HTTP | Respuesta                                                                                                    |
| ------------------- | ----------- | ------------------------------------------------------------------------------------------------------------ |
| Registro exitoso    | 201         | JSON con los datos del punto creado y mensaje de éxito.                                                      |
| Baja exitosa (HU-017) | 204       | Sin contenido — el punto queda `activo=false`.                                                               |
| Punto no encontrado | 404         | `{"detail": "No se encontró ese punto de acopio."}`                                                          |
| Error de Foránea    | 400         | `{"detail": "La localidad seleccionada no es válida o no existe."}`                                          |
| Foto que no es de la app | 422    | Error de validación de `url_foto`: "La imagen debe ser un archivo JPG, PNG o WEBP subido a VerdeApp."        |
| Acceso denegado     | 403         | `{"detail": "Acceso denegado. Privilegios insuficientes."}`                                                  |

---

## Endpoints asociados

| Método | Ruta                                | Auth requerida  | Descripción                                          |
| ------ | ----------------------------------- | --------------- | ----------------------------------------------------- |
| GET    | `/api/v1/admin/puntos-acopio`       | Sí (Admin)      | Lista por páginas los puntos, incluidos los dados de baja: `{"items", "total"}`. Parámetros: `q`, `id_localidad`, `estado` (`todos`, `activos` o `baja`), `limit` (1 a 100, por defecto 20) y `offset` |
| GET    | `/api/v1/admin/puntos-acopio/resumen` | Sí (Admin)    | Conteos de todos los puntos sin filtros: `total`, `activos`, `de_baja` y las `localidades` que tienen puntos |
| POST   | `/api/v1/admin/puntos-acopio`       | Sí (Admin)      | Registra un nuevo punto de acopio (HU-015)            |
| PUT    | `/api/v1/admin/puntos-acopio/{id}`  | Sí (Admin)      | Modifica los datos de un punto existente (HU-016)     |
| DELETE | `/api/v1/admin/puntos-acopio/{id}`  | Sí (Admin)      | Da de baja un punto — soft-delete (HU-017)            |
| POST   | `/api/v1/admin/puntos-acopio/{id}/reactivar` | Sí (Admin) | Contrapeso de HU-017 — vuelve a marcar el punto como activo |
| DELETE | `/api/v1/admin/puntos-acopio/{id}/definitivo` | Sí (Admin) | Borra el registro por completo — solo si ya está dado de baja |
| GET    | `/api/v1/admin/puntos-acopio/{id}/comentarios` | Sí (Admin) | Lista los comentarios internos del punto, del más reciente al más antiguo |
| POST   | `/api/v1/admin/puntos-acopio/{id}/comentarios` | Sí (Admin) | Agrega un comentario interno firmado por el admin (también en puntos de baja) |
| GET    | `/api/v1/directorio/puntos-acopio`  | Sí (cualquiera) | Lista por páginas solo los puntos activos — vista pública (incluye `url_foto` y `correo_contacto`): `{"items", "total"}`. Parámetros: `localidad_id`, `q`, `limit` (1 a 100, por defecto 20) y `offset` |

---

## Reglas de negocio

- RN-001: Un punto de acopio no puede guardarse en la base de datos si no está estrictamente vinculado a una `localidad_id`. Esto garantiza que el RQF-005 (Filtro por localidad) no falle.
- RN-002: Exclusividad de escritura. La tabla `Puntos_Acopio` solo puede ser modificada por el `admin_sistema`.
- RN-004: La foto de un punto (`url_foto`) solo puede ser una imagen que subió esta misma app. Un enlace externo dejaría que un tercero vea quién abre la ficha. El archivo está en `COLUMNAS_CON_ADJUNTOS` (`app/limpiar_adjuntos.py`): la limpieza de adjuntos no lo borra mientras algún punto lo use, y sí cuando se reemplaza o se quita.
- RN-003: Los comentarios de un punto (`puntos_acopio_comentarios`) son internos del `admin_sistema`. Se borran junto con el punto al eliminarlo definitivamente; si se borra la cuenta del autor, el comentario se conserva sin autor.
- RN-006 (issue #664): Los puntos que vienen del inventario de ECA de la UAESP (Resolución 698 de 2023) se cargan con `uv run python -m app.seed`, desde `be/app/data/eca_inventario_uaesp.csv`. Cada ECA se reconoce por `numero_resolucion` (único): correr el seed otra vez no duplica ni pisa lo que el Admin Sistema haya editado, y nunca borra puntos, porque borrarlos eliminaría sus comentarios. Esas columnas (`numero_resolucion`, `correo_contacto`, `latitud`, `longitud`) son opcionales, de solo lectura para la API (editar un punto no las toca) y `NULL` en un punto creado a mano. El correo de contacto sale de `be/app/data/eca_correos_uaesp.csv`, que no se sube al repositorio (público; correos personales). Fuente, licencia y atribución en `docs/gestion-proyecto/datos/fuente-datos-puntos-acopio-eca.md`.
- RN-005 (actualizada en el issue #665): El aviso "¿Qué es una ECA?" de la página de puntos de acopio le dice al Residente que cualquier persona puede llevar residuos aprovechables a una ECA, según el horario y las condiciones de su organización: la UAESP lo confirmó en el oficio 20265000341921 (issue #500). La nota de la fuente ("Fuente: UAESP, inventario de ECA de la Resolución 698 de 2023 (11 de septiembre de 2023)..."), que dice la fecha del inventario y aclara que estar en la lista no garantiza que la ECA esté abierta hoy ni qué materiales recibe, es siempre visible y no se puede cerrar. Desde el issue #758 lleva dos enlaces: al RUOR y al SUI de la Superservicios. Ver CA-006.8 de HU-006.
