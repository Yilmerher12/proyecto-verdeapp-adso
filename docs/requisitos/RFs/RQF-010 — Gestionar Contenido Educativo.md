# RQF-010 — Gestionar Contenido Educativo

---

## Identificación

| Campo         | Valor                          |
| ------------- | ------------------------------ |
| **ID** | RQF-010                        |
| **Nombre** | Gestionar Contenido Educativo  |
| **Módulo** | Educación / Administración     |
| **Prioridad** | Media                          |
| **Estado** | Implementado                   |
| **Usuarios** | admin_sistema                  |

---

## Descripción

El sistema debe permitir al usuario con rol 'Admin_sistema' crear, modificar y eliminar artículos o módulos del catálogo educativo en la base de datos, garantizando que los Residentes siempre visualicen la información más reciente.

---

## Entradas

> **Corrección (2026-09-24, issue #284)**: la tabla de Entradas describía un solo endpoint con un campo `accion` (crear/editar/eliminar) y un `contenido_id` en el cuerpo; faltaban la categoría y los enlaces, y las Salidas mostraban un mensaje que el backend no devuelve. Se actualizaron a lo que hace el código real: `be/app/schemas/contenido_educativo.py` y `be/app/routers/contenido_educativo.py`.

La acción no es un campo: la define el método HTTP (`POST` crea, `PUT /{id_contenido}` edita, `DELETE /{id_contenido}` elimina), y el id del módulo va en la URL. Crear y editar reciben el mismo cuerpo:

| Campo              | Tipo  | Obligatorio | Validaciones                                                                 |
| ------------------ | ----- | ----------- | ---------------------------------------------------------------------------- |
| `id_categoria`     | UUID  | Sí          | Una categoría que ya exista (issue #959). Las categorías se crean aparte, ver «Categorías». |
| `titulo_tema`      | Texto | Sí          | Mínimo 5 caracteres, máximo 255.                                             |
| `cuerpo_texto`     | Texto | Sí          | Mínimo 20 y máximo 10000 caracteres. Markdown simple. El formulario guarda cada tarjeta como `## Subtítulo`, con su imagen en la primera línea. |
| `url_video`        | Texto | No          | Solo `https://` de YouTube (RN-004). Máximo 500 caracteres.                  |
| `url_guia`         | Texto | No          | Solo `https://` o un archivo subido a VerdeApp (`/uploads/...`) (RN-004). Máximo 500 caracteres. |
| `resumen`          | Lista de texto | No | Hasta 4 puntos de 200 caracteres. |
| `palabras_clave`   | Lista de texto | No | Hasta 20, de 3 a 60 caracteres; se guardan en minúsculas y sin tildes. |
| `preguntas`        | Lista | No | Hasta 7. Cada una: `texto` (200), 3 `opciones` distintas, `correcta` (0 a 2) y `tema` opcional. Con menos de 6, el módulo queda sin quiz. |

Al editar, `resumen`, `palabras_clave` o `preguntas` que no se envían se conservan; una lista vacía los borra.

---

## Proceso

1. El usuario con rol `admin_sistema` entra al panel "Contenido educativo": las categorías salen plegadas y se abre una a la vez.
2. Elige "Nuevo módulo" o "Editar", que abren el formulario en su propia página (issue #960), o elimina uno.
3. Completa categoría y título, video de YouTube, resumen, explicación por tarjetas, fuente (texto, enlace o archivo), palabras clave y preguntas. A la derecha ve la vista previa de la lección y del quiz, y debajo «Cancelar» y «Guardar».
4. El frontend envía `POST`, `PUT` o `DELETE` a `/api/v1/contenido-educativo`.
5. El backend valida que el usuario sea Administrador del Sistema y los campos del cuerpo.
6. Inserta, actualiza o borra el registro en la tabla `contenido_educativo`.
7. El catálogo de los residentes (RQF-004) muestra el cambio en la siguiente consulta.

---

## Salidas

| Escenario           | Código HTTP | Respuesta                                                                                                    |
| ------------------- | ----------- | ------------------------------------------------------------------------------------------------------------ |
| Módulo creado       | 201         | El módulo creado: `id_contenido`, `id_categoria`, `modulo_categoria` (nombre actual de la categoría), `titulo_tema`, `cuerpo_texto`, `url_video`, `url_guia`, `resumen`, `palabras_clave`, `tiene_quiz`, `fecha_publicacion`, `orden` (la asigna el servidor: un módulo nuevo, o uno que cambia de categoría, queda al final de su categoría; no se envía al crear ni al editar) |
| Módulo editado      | 200         | El módulo actualizado, con los mismos campos                                                                 |
| Módulo eliminado    | 204         | Sin cuerpo                                                                                                   |
| Otro rol            | 403         | `{"detail": "Solo un Administrador del Sistema puede gestionar el contenido educativo."}`                   |
| Módulo inexistente  | 404         | `{"detail": "No se encontró ese módulo de contenido educativo."}`                                            |
| Datos inválidos     | 422         | Detalle por campo (ej. "El título debe tener al menos 5 caracteres.", "El cuerpo de texto debe tener al menos 20 caracteres.") |

---

## Endpoints asociados

| Método | Ruta                                | Auth requerida | Descripción                                          |
| ------ | ------------------------------------ | -------------- | ----------------------------------------------------- |
| GET    | `/api/v1/contenido-educativo`        | Sí (cualquiera)| Lista todo el catálogo                                |
| POST   | `/api/v1/contenido-educativo`        | Sí (Admin)     | Crea un nuevo módulo educativo                        |
| PUT    | `/api/v1/contenido-educativo/{id}`   | Sí (Admin)     | Actualiza un módulo existente                         |
| DELETE | `/api/v1/contenido-educativo/{id}`   | Sí (Admin)     | Elimina un módulo del catálogo                        |
| POST   | `/api/v1/uploads/adjunto?permitir_pdf=true` | Sí (Admin) | Sube el archivo real de la guía de apoyo (imagen o PDF) |
| GET    | `/api/v1/contenido-educativo/{id}/preguntas` | Sí (Admin) | Preguntas del módulo, con la correcta |
| GET    | `/api/v1/contenido-educativo/{id}`          | Sí (cualquiera) | Detalle de un módulo puntual |
| GET    | `/api/v1/contenido-educativo/{id}/envios`   | Sí (Admin) | Lista los conjuntos a los que se envió ese módulo a mano, con fecha |
| POST   | `/api/v1/contenido-educativo/{id}/enviar`   | Sí (Admin) | Envía un módulo a uno o varios conjuntos a la vez (`{"conjuntos": ["<uuid>", ...]}`) |

<!-- ¿Qué? La ruta original de esta tabla (/api/v1/educacion) nunca existió
     así en código — se corrigió a la real. Además, `cuerpo_texto` ahora
     admite sintaxis Markdown simple (##, listas, negrita) para que el
     admin pueda estructurar el contenido, y `url_guia` puede venir de un
     archivo subido (vía el endpoint de uploads) o de un link externo
     escrito a mano — ambos casos se guardan igual, como texto.

     Los 3 endpoints agregados al final son del "envío manual": el Admin
     Sistema, desde la panel de Contenido educativo, puede
     recomendar un módulo a mano a uno o varios conjuntos — no solo esperar
     a que una auditoría Regular/Mala lo dispare automáticamente (RQF-013).
     Cada envío queda registrado en la tabla `contenido_educativo_envios` y
     genera una notificación `CONTENIDO_RECOMENDADO_MANUAL` a los Residentes
     de ese conjunto (mismo tipo de notificación que RQF-013, pero con
     `id_referencia` apuntando al módulo en vez de a una auditoría). Ver
     RQF-013 (Flujo C) para el detalle de negocio de este envío. -->

---

## Reglas de negocio

- RN-001: Control de Acceso Estricto. Ningún usuario con rol residente o reciclador puede ejecutar estos endpoints bajo ninguna circunstancia.
- RN-002: Las eliminaciones deben ser lógicas (cambiar un estado a inactivo) o físicas dependiendo de las políticas de auditoría del proyecto, asegurando que no se rompa la vista del frontend.
- RN-003: El envío manual no reemplaza ni bloquea la recomendación automática de RQF-013 — si un conjunto ya recibió el módulo automáticamente por una auditoría Regular/Mala, ese origen ("automático") tiene prioridad visual sobre un envío manual duplicado al mismo conjunto. **Implementado.**
- RN-004: `url_video` solo acepta enlaces `https://` de YouTube (`youtube.com`, `youtu.be`, `youtube-nocookie.com`), y `url_guia` solo acepta enlaces `https://` o un archivo subido a VerdeApp (`/uploads/...`). Se valida en el backend (`be/app/utils/enlaces.py`, 422 si no cumple) y en el formulario, con el error debajo del campo. Evita que se publiquen enlaces a sitios de suplantación (issue #314, hallazgo CN-015 del informe de seguridad). **Implementado.**
- RN-005: Las imágenes de un módulo (las que van dentro de `cuerpo_texto` como `![descripción](ruta)`) solo pueden ser archivos que subió la propia app a `/uploads/adjuntos/` (JPG, PNG o WEBP). Se valida en el backend (`validar_imagen_propia` en `be/app/utils/enlaces.py`, 422 si no cumple) y el frontend solo pinta rutas propias (`imagenPropiaSegura`). Evita que una imagen de otro sitio permita rastrear a quien abre la lección. La limpieza de adjuntos (`app.limpiar_adjuntos`) las cuenta como "en uso". La portada de módulo se quitó en el issue #960. **Implementado.**
- RN-006: La respuesta correcta de una pregunta solo la recibe el Administrador del Sistema; el intento del Residente nunca la lleva. **Implementado.**


---

## Categorías (issue #959)

Cada categoría existe una sola vez en la tabla `categorias_educativas`. Módulos y auditorías la señalan por su `id`, así que renombrarla cambia una sola fila.

| Campo | Obligatorio | Validaciones |
| --- | --- | --- |
| `nombre` | Sí | Máximo 255. No se repite, sin mirar mayúsculas, tildes ni espacios de más (409). |
| `frase` | Sí | Máximo 255. Solo en español, como el texto de los módulos. |
| `url_portada` | No | Solo una imagen subida a VerdeApp (RN-005). |

El orden, si la categoría se puede auditar (`auditable`) y su nombre corto (`nombre_corto`, el que ve el Reciclador) no se editan desde la pantalla: una categoría nueva queda al final, auditable y sin nombre corto.

| Método | Ruta | Auth requerida | Descripción |
| --- | --- | --- | --- |
| GET | `/api/v1/categorias-educativas` | Sí (cualquiera) | Lista las categorías con `total_modulos` y `puede_eliminarse` |
| POST | `/api/v1/categorias-educativas` | Sí (Admin) | Crea (201) |
| PUT | `/api/v1/categorias-educativas/{id}` | Sí (Admin) | Edita (200). Al renombrar corrige los enlaces a esa categoría escritos dentro de las lecciones |
| DELETE | `/api/v1/categorias-educativas/{id}` | Sí (Admin) | Elimina (204). Con módulos o auditorías responde 409 |

En la **app móvil**, la pestaña «Contenido» del Administrador del Sistema lista las categorías y sus módulos (solo lectura), y crea, edita y elimina categorías. Los módulos se crean y editan solo en la web.

---

## Búsquedas sin resultado y palabras clave (issue #961)

La página «Contenido educativo» de la web tiene dos pestañas dentro de la misma tarjeta: «Módulos» y «Búsquedas sin resultado», con el número de pendientes.

La lista muestra cada palabra que alguien buscó sin encontrar ninguna lección, cuántas veces y la fecha; **no guarda quién**. La palabra se guarda en minúsculas, sin tildes ni espacios de más, y las repetidas suman una vez (tabla `busquedas_sin_resultado`).

| Acción | Qué hace |
| --- | --- |
| Asignar | Agrega la palabra a `contenido_educativo.palabras_clave` del módulo elegido y la saca de la lista |
| Descartar | Pide confirmación; la palabra deja de salir, aunque la busquen otra vez |

| Método | Ruta | Auth requerida | Descripción |
| --- | --- | --- | --- |
| POST | `/api/v1/busquedas-sin-resultado` | Sí (cualquiera) | Reporta una palabra (204) |
| GET | `/api/v1/busquedas-sin-resultado?limit=&offset=` | Sí (Admin) | Pendientes, de la más buscada a la menos: `{"items", "total"}` |
| POST | `/api/v1/busquedas-sin-resultado/{id}/asignar` | Sí (Admin) | `{"id_contenido": "..."}` (204). 404 si la búsqueda o el módulo ya no existen |
| DELETE | `/api/v1/busquedas-sin-resultado/{id}` | Sí (Admin) | Descarta (204) |

Las palabras clave también se escriben a mano en el formulario del módulo (issue #960). La app móvil no tiene todavía esta pestaña.

