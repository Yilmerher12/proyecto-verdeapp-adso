# RQF-004 — Catálogo Educativo

<!--
  ¿Qué? Requisito funcional que define la visualización de material educativo sobre reciclaje.
  ¿Para qué? Fomentar la correcta separación de residuos desde la fuente.
  ¿Impacto? Mejora la calidad del material entregado a los recicladores, facilitando su labor.
-->

---

## Identificación

| Campo         | Valor               |
| ------------- | ------------------- |
| **ID** | RQF-004             |
| **Nombre** | Catálogo Educativo  |
| **Módulo** | Educación           |
| **Prioridad** | Media               |
| **Estado** | Implementado        |
| **Usuarios** | sistema (Residente) |

---

## Descripción

El sistema debe mostrar al rol 'Residente' una interfaz de solo lectura con el contenido educativo sobre clasificación de residuos organizado por módulos.

---

## Entradas

Sin parámetros de entrada — la petición trae el catálogo completo, sin filtrar por categoría en el backend. El filtrado por categoría (por ejemplo, al entrar a `/catalogo-educativo/:categoria`) lo hace el frontend sobre la lista ya recibida.

---

## Proceso

1. El usuario navega a la sección "Aprende a Reciclar" (antes "Educación").
2. El frontend hace una petición `GET` a `/api/v1/contenido-educativo`.
3. El backend consulta la tabla `contenido_educativo` y devuelve todo el catálogo, ordenado del módulo más reciente al más antiguo.
4. El frontend pide también `GET /api/v1/categorias-educativas` y dibuja una tarjeta por cada categoría con módulos, en el orden de las categorías, con su portada (o una genérica si no tiene), su frase y el avance del Residente (issues #959 y #961).
5. Arriba muestra la ayuda «¿Cómo funciona?», el buscador y el aviso de la semana: con la misma consulta del historial de auditorías del conjunto (`listarHistorial`) toma la última auditoría; Bueno sale en verde y Regular o Malo, en ámbar «Toca repasar» con un botón a la primera lección sin ver de esa categoría (issue #961).
5a. El buscador trabaja en el navegador, sobre el catálogo ya cargado (título, categoría, texto y `palabras_clave`), comparando el comienzo de cada palabra. Si no encuentra nada y la persona deja de escribir 1,5 segundos, hace `POST /api/v1/busquedas-sin-resultado` (RQF-010).
6. Si el usuario entra a una categoría específica (`/catalogo-educativo/:categoria`), el frontend filtra la lista ya cargada y dibuja la lista de sus lecciones en su orden de lectura (`orden`), con el avance del Residente. Cada lección vive en su propia página (`/catalogo-educativo/leccion/:id`), donde se dibuja como una sola tarjeta (la introducción es el primer párrafo sin título; cada párrafo con título es una sección; regla en `fe/src/lib/muroLeccion.ts`) y se marca como vista solo esa lección (issue #705, [decisiones](../../gestion-proyecto/referencia/rediseno-aprende-a-reciclar.md)).
7. Lecciones vistas: al cargar el catálogo el frontend hace `GET /api/v1/contenido-educativo/vistos` para saber cuáles módulos ya abrió el Residente (cada categoría dice cuánto lleva, y una barra muestra "N de M lecciones vistas"). Al abrir una lección hace `POST /api/v1/contenido-educativo/vistos` con su id. Si alguna de las dos llamadas falla, las páginas se ven igual, sin la marca.

---

## Salidas

| Escenario           | Código HTTP | Respuesta                                                                                                    |
| ------------------- | ----------- | ------------------------------------------------------------------------------------------------------------ |
| Consulta exitosa    | 200         | JSON con la lista de módulos: `[{"id_contenido": "...", "id_categoria": "...", "modulo_categoria": "...", "titulo_tema": "...", "cuerpo_texto": "...", "url_video": "...", "url_guia": "...", "url_imagen": "...", "palabras_clave": [], "fecha_publicacion": "...", "orden": 1}]`. Sale agrupado por categoría y, dentro de cada una, en su orden de lectura (`orden`, issue #705) |
| Sin contenido       | 200         | Array vacío `[]`                                                                                             |

---

## Endpoints asociados

<!-- ¿Qué? La ruta original de esta tabla (/api/v1/educacion) nunca existió
     así en código — se corrigió a la real, igual que ya se había hecho en
     RQF-010 (documento hermano) para los endpoints de escritura. -->

| Método | Ruta                             | Auth requerida        | Descripción                     |
| ------ | --------------------------------- | ---------------------- | -------------------------------- |
| GET    | `/api/v1/contenido-educativo`     | Sí (cualquier usuario) | Lista todo el catálogo educativo |
| GET    | `/api/v1/contenido-educativo/vistos` | Sí (solo Residente) | Ids de los módulos que el Residente ya abrió. Cualquier otro rol recibe 403 |
| POST   | `/api/v1/contenido-educativo/vistos` | Sí (solo Residente) | Recibe `{"ids": [...]}` (máximo 100) y los marca como vistos. Es idempotente: repetir un id no duplica nada, y un id que no existe se ignora. Devuelve todos los ids vistos |
| POST | `/api/v1/busquedas-sin-resultado` | Sí (cualquier usuario) | Reporta `{"palabra": "..."}` (3 a 60 caracteres). Responde 204. Límite: 20 por minuto. No guarda quién fue |

---

## Reglas de negocio

- RN-001: El catálogo educativo es de acceso exclusivo de lectura para los usuarios finales. No pueden crear, editar ni eliminar contenido.
- RN-002: Ninguna imagen escrita dentro del texto de un módulo se muestra al Residente. Solo se pinta el video y, para el enlace de la guía, lo que permite `enlaceAdjuntoSeguro`.
- RN-003: Las lecciones vistas se guardan una vez por Residente y módulo (tabla `contenido_educativo_vistos`). "Visto" significa que el Residente abrió la lección, no que reprodujo el video completo. Si el módulo se elimina, sus marcas se eliminan con él; si se edita, se mantienen.
- RN-004: Solo se muestran imágenes subidas a VerdeApp (`/uploads/adjuntos/...`), tanto la portada como las que van dentro del texto, que se pegan a la sección que sigue. El frontend las revisa con `imagenPropiaSegura` y una imagen de otro sitio no se pinta (RQF-010, RN-005).
