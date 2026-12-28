# Prototipo — Pantallas del Administrador del Sistema en la app móvil

**Issue:** #767 · **Fecha:** 2026-12-04 · **Estado:** decidido con el equipo, pero **provisional**: todo lo de este documento puede cambiar, porque primero se ajusta en la web y después en la app. Depende de `prototipo-navegacion-base-movil.md` (#763) y reutiliza partes de `prototipo-pantallas-residente-movil.md` (#764) y `prototipo-pantallas-administrador-conjunto-movil.md` (#766). Los issues de implementación de la sección 9 se crean cuando terminen todos los issues de documentación de la app móvil (#763 a #768).

Este documento define las pantallas del rol Administrador del Sistema (`role_id` 1) en la app móvil. La barra de navegación, el encabezado, la pantalla «Cuenta», los estados comunes (sin conexión, error del servidor, sin datos, sesión vencida) y la regla de listas largas están en #763. Aquí solo se define lo propio de este rol.

---

## 1. Pregunta y respuesta corta

| Pregunta | Respuesta |
| --- | --- |
| ¿Qué pantallas tiene el Administrador del Sistema? | Inicio, Solicitudes, Novedades, Contenido y Puntos en la barra; Notificaciones y Cuenta se abren desde el encabezado. |
| ¿Qué va en la barra? | 5 botones: **Inicio, Solicitudes, Novedades, Contenido, Puntos**. |
| ¿Qué es propio de este rol? | Todo: gestionar usuarios, atender soporte y desvinculaciones, publicar avisos del sistema, el contenido educativo y los puntos de acopio. |
| ¿Qué se reutiliza? | La ficha de punto de acopio, el formato de lista con detalle de #764 y #766, el envío de archivos y el selector de fechas. |

**Principio:** el celular conserva lo que ya hace la web, pero este rol hace trabajo de oficina (leer, decidir, escribir). Por eso las listas son tarjetas que abren un detalle, los formularios van en pantalla completa y **toda acción que cambia o borra algo pide confirmación**.

---

## 2. Qué hay hoy

- **Web (Admin del Sistema):** panel con totales y usuarios en 3 pestañas (`AdminDashboard.tsx`), Solicitudes (`AdminSolicitudesPage.tsx`: soporte y desvinculaciones), Novedades (`AdminNovedadesPage.tsx`), Contenido educativo (`AdminContenidoEducativoPage.tsx`) y Puntos de acopio (`AdminPuntosAcopioPage.tsx`).
- **App móvil:** `login.tsx` e `index.tsx` provisionales. Los tipos de los endpoints de abajo ya están en `mobile/src/api/esquema-api.ts`.
- **Brecha en la app:** no existe el envío de archivos (`mobile/src/api/archivos.ts` solo trae `urlDeArchivo()`). Lo necesitan las fotos de los puntos de acopio, las imágenes de novedades y el contenido educativo; se construye en su issue (el mismo de #765).

---

## 3. Barra y encabezado

```text
+------------------------------------------+
| Inicio                         (3)  (CP) |   <- campana y foto (#763)
+------------------------------------------+
|                 ...                      |
+------------------------------------------+
| Inicio  Solicit.  Novedades  Contenido  Puntos |
+------------------------------------------+
```

- «Solicitudes» muestra un **contador** con lo pendiente (soporte sin resolver + desvinculaciones pendientes).
- Con 5 botones los textos son cortos; si en un celular angosto no caben, se acortan («Solicit.») y se mantiene el ícono.
- «Cuenta» es la de #763 (idioma, tema, cambiar contraseña, cerrar sesión con confirmación). Si la web del Admin del Sistema no muestra un perfil propio, la app tampoco; se confirma al implementar.

---

## 4. Inicio

```text
+------------------------------------------+
| Inicio                         (3)  (CP) |
+------------------------------------------+
| ! Tienes 4 solicitudes pendientes   [Ver]|   <- solo si hay
| [ Residentes 128 ][ Recicl. 14 ][ Admin 9 ] |   <- tocables
| ( Residentes )( Recicladores )( Admins )  |
| [ Buscar por nombre o correo           ] |
| ( Localidad v )( Conjunto v )( Inactivos 3 ) |
| [ + Invitar administrador ][ Asignar conj. ] |   <- solo pestaña Administradores
| +--------------------------------------+ |
| | Laura Gómez · Torres del Sol  [Activo]| |
| +--------------------------------------+ |
| Mostrando 20 de 128                      |
+------------------------------------------+
```

### 4.1 Aviso y totales

- Una **franja de aviso** arriba cuando hay solicitudes pendientes, con «Ver» que abre la pestaña Solicitudes. Sin pendientes, no aparece.
- **Tres totales** (residentes, recicladores, administradores de conjunto); al tocar uno se abre su pestaña. **Provisional:** el diseño exacto de los totales se ajusta al implementar.
- Dato: `GET /api/v1/admin/vista-residentes`, `GET /api/v1/admin/sp-recicladores` y `GET /api/v1/admin/administradores-conjunto`.

### 4.2 Usuarios en tres pestañas

- Pestañas **Residentes | Recicladores | Administradores**, con buscador y **pastillas de filtro**: Localidad, Conjunto (solo en Residentes) e «Inactivos N».
- Cada usuario es una **tarjeta** (nombre, conjunto o asociación, estado). Al tocarla se abre la **ficha** en pantalla aparte.
- Paginación: es un directorio grande, así que sigue la regla de #763: buscador y filtros fijos arriba, scroll infinito de apoyo, «Mostrando 20 de 128» y botón para volver arriba.

### 4.3 Ficha del usuario

Datos del usuario (`GET /api/v1/admin/usuarios/{correo}`) y un único botón de ancho completo: **«Desactivar»** (rojo) o **«Activar»** si ya está inactivo. Pide confirmación con un **motivo opcional**. Dato: `PATCH /api/v1/admin/usuarios/{correo}/habilitado`.

### 4.4 Invitar administrador y asignar conjunto

Solo en la pestaña Administradores, en una **fila de dos botones** arriba de la lista: «+ Invitar administrador» (más ancho, principal) y «Asignar conjunto».

- **Invitar administrador** (`POST /api/v1/admin-conjunto/invitar`): pantalla completa con el correo y la búsqueda de conjuntos con casillas, **localidad primero**.
- **Asignar conjunto** (`POST /api/v1/admin-conjunto/asignar-conjunto-adicional`): pantalla completa con la elección del administrador y los conjuntos adicionales.
- Ambas piden confirmación; al terminar vuelven a la pestaña Administradores con un aviso de éxito. Si fallan, conservan lo escrito.

**En la versión construida (issue #800), con estas diferencias respecto al texto de arriba:**

- **Los totales son las pestañas.** En vez de una fila de tres números aparte, cada pestaña lleva su total («Residentes 128»): tocarla abre su lista. Es el diseño que el prototipo dejó como provisional.
- **La franja de pendientes** suma las consultas de soporte nuevas o en revisión y las solicitudes de desvinculación; «Ver solicitudes» abre la pantalla Solicitudes.
- **Filtros:** buscador, localidad, conjunto (solo en Residentes, buscado en el servidor con una hoja que acota por la localidad) e «Inactivos N». No hay orden por columna.
- **Ficha:** pantalla aparte con los datos del usuario según su rol y el botón «Desactivar» o «Activar» con confirmación y motivo opcional (hasta 200 caracteres). La ficha repite el nombre completo solo en el encabezado, no otra vez en «Datos personales».
- **Invitar administrador y asignar conjunto:** la fila de dos botones existe (el primero principal, el segundo secundario). **Asignar conjunto da un conjunto por vez**, no varios: es lo que permite el backend. La búsqueda de conjuntos de «Asignar» usa solo los que no tienen administrador.
- **Confirmación:** invitar y asignar usan la ventana nativa de confirmación; activar y desactivar usan una ventana propia porque llevan el motivo.
- No agrega dependencias.

---

## 5. Solicitudes

Dos pestañas: **Soporte | Desvinculaciones**. El contador de la barra suma las dos.

### 5.1 Soporte

- Lista paginada (scroll infinito) con filtros por **estado** y **prioridad**. Dato: `GET /api/v1/novedades-enviadas/soporte`.
- La tarjeta resume autor, motivo, estado y prioridad. Al tocarla se abre el **detalle**: texto, foto adjunta (se abre con `urlDeArchivo()`) y la respuesta si ya existe.
- Acciones del detalle, apiladas y de ancho completo: **Responder**, **Marcar en revisión** y **Cambiar prioridad**. Todas piden confirmación.
- **Al escribir una respuesta, la novedad queda «Resuelta» automáticamente** y se notifica al autor (lo hace el backend). La pantalla lo dice antes de enviar. Dato: `PATCH /api/v1/novedades-enviadas/soporte/{id}`.

### 5.2 Desvinculaciones

Los administradores de conjunto piden dejar de administrar un conjunto. Cada tarjeta muestra quién lo pide y de qué conjunto, con dos botones **lado a lado**: **Aprobar** y **Rechazar**. Ambos piden confirmación; **rechazar exige un motivo**. Dato: `GET /api/v1/admin-conjunto/solicitudes-desvinculacion` y `POST .../{id}/resolver`.

**En la versión construida (issue #801), con estas diferencias respecto al texto de arriba:**

- **Número en la barra:** el botón «Solicitudes» muestra la suma de pendientes (soporte más desvinculaciones). Baja al resolver una solicitud, sin esperar a que la app vuelva a primer plano.
- **Soporte:** dos filas de pastillas, estado (Pendientes, Nuevas, En revisión, Resueltas) y prioridad (Todas, Alta, Media, Baja). La prioridad se ve con palabra, no solo con color. El detalle toma lo que trajo la lista, porque el backend no tiene un endpoint para pedir una sola consulta.
- **Acciones del detalle:** además de las tres del prototipo, trae **«Cambiar respuesta»** (cuando ya hay una, reemplaza a «Responder»), **«Marcar como resuelta»** y **«Reabrir»**, que son las que la web ya tiene. Todas con confirmación. «Marcar en revisión» solo aparece en una consulta nueva.
- **Responder:** la ventana avisa «Al enviar, la novedad queda Resuelta y se avisa al autor.» antes de enviar, y no deja enviar una respuesta vacía.
- **Desvinculaciones:** lista simple (el backend las manda todas juntas) con deslizar para actualizar. «Aprobar» y «Rechazar» lado a lado; rechazar exige el motivo antes de poder enviar.
- No agrega dependencias.

---

## 6. Novedades (avisos del sistema)

Tiene la **misma estructura de Comunicados del Administrador de Conjunto** (#766), pero para toda la plataforma:

- Lista con «+ Nueva novedad» arriba, tarjeta que abre su **detalle**, y botones **Editar** (principal) y **Archivar** apilados de ancho completo; archivar siempre pide confirmación.
- Formulario en pantalla completa: título, mensaje, **destino** (todos los conjuntos o conjuntos elegidos), video de YouTube opcional y fechas con el selector de #766.
- Etiqueta **«Expira pronto»** en las que están por vencer, y «Ver archivadas» al final de la lista.
- **Archivar no se puede deshacer**, y la confirmación lo dice.
- Datos: `GET /api/v1/novedades/todas`, `POST /api/v1/novedades`, `PATCH /api/v1/novedades/{id}` y `PATCH /api/v1/novedades/{id}/archivar`.

**En la versión construida (issue #802), con estas diferencias respecto al texto de arriba:**

- **No hay título:** ni la web ni el backend lo tienen; el formulario lleva solo el mensaje (hasta 2000 caracteres).
- **Archivar es `POST`**, no `PATCH`: `POST /api/v1/novedades/{id}/archivar`.
- **«Ver archivadas» es un interruptor arriba**, junto a las pastillas, y no un botón al final de la lista: con scroll infinito el final casi no se ve. Al activarlo, las archivadas salen mezcladas, atenuadas y con la etiqueta «Archivada».
- **Filtros:** buscador por el texto y pastillas por rol (Todas, Residentes, Recicladores, Administradores de Conjunto). Viajan al servidor.
- **Destino:** el rol y, aparte, los conjuntos («Todos los conjuntos» o los que se elijan con el buscador). Al editar no se pueden cambiar.
- **Adjunto:** solo imagen. El PDF que acepta la web queda para la tarjeta de documentos.
- **El video no se incrusta:** el botón «Ver video» lo abre en el navegador del teléfono.
- **Guardar una edición vuelve a la lista**, no al detalle, que mostraría los datos viejos.

---

## 7. Contenido educativo

**Igual que la web, por ahora.** Esto es **provisional** por dos razones:

- Escribir y editar contenido largo desde un celular es incómodo; puede que la app deje solo lo básico (ver, enviar, calificaciones) y la edición larga quede en la web.
- Los profesores pidieron rediseñar las lecciones para que no sean solo texto; se cambia primero en la web.

Lo que hace hoy la web y se copia tal cual:

- Lista de contenidos con «+ Nuevo contenido», detalle en pantalla aparte, **Editar** y **Eliminar** (rojo, separado, con confirmación).
- **Enviar a conjuntos** (`POST /api/v1/contenido-educativo/{id}/enviar`) con la búsqueda de conjuntos de #4.4, e **historial de envíos** (`GET .../{id}/envios`).
- **Calificaciones por conjunto** (`GET /api/v1/auditorias-conjunto/admin`). Construido en el issue #959 como pestaña de «Contenido», junto con la gestión de categorías.
- Datos: `GET/POST /api/v1/contenido-educativo` y `PUT/DELETE .../{id}`.

El Markdown y el video dependen de las decisiones de #768.

---

## 8. Puntos de acopio

Pantalla de la barra para administrar los puntos que ve el resto de los roles.

```text
Lista                          Detalle                       Formulario
+------------------------+     +------------------------+    +--------------------------+
| Puntos de acopio       |     | < ECA Kennedy          |    | x Nuevo punto de acopio  |
| 9 puntos · 5 localid.  |     | [foto]                 |    | [ Nombre               ] |
| [ + Nuevo punto      ] |     | ECA Kennedy  (Activo)  |    | [ Dirección            ] |
| [ Buscar            ]  |     | Cra 84 # 11A-34        |    | [ Localidad          v ] |
| (Todos)(Activos)(Baja) |     | Encargado · Teléfono   |    | [ Encargado (opcional) ] |
| ECA Kennedy   Activo   |     | Comentarios (3)  >     |    | [ Teléfono (opcional)  ] |
| ECA Suba      De baja  |     | [ Editar             ] |    | [ Foto (opcional)      ] |
+------------------------+     | [ Dar de baja        ] |    | [ Guardar punto        ] |
                               | [ Eliminar definit.  ] |    +--------------------------+
                               +------------------------+
```

### 8.1 Lista

- Cabecera con el resumen («9 puntos en 5 localidades») y la fila de un botón «+ Nuevo punto» arriba. Dato: `GET /api/v1/admin/puntos-acopio` y `GET .../resumen`.
- Buscador por nombre o dirección, pastillas **Todos | Activos | De baja** y filtro de localidad (solo las localidades que tienen puntos).
- Cada punto es una tarjeta con nombre, dirección, localidad y estado. Paginación como directorio grande (#763): filtros primero, scroll infinito de apoyo y contador.

### 8.2 Detalle

Pantalla aparte con la foto, los datos y el estado. Reutiliza la ficha de #764 y le suma las acciones, **apiladas y de ancho completo**, con lo borrable separado y en rojo:

| Botón | Qué hace | Confirmación |
| --- | --- | --- |
| Editar | Abre el formulario | — |
| Dar de baja | El punto deja de verse para los demás roles; se puede revertir | Sí |
| Reactivar | Solo en puntos de baja; lo vuelve a mostrar | Sí |
| Eliminar definitivamente | Borra el punto para siempre | Sí, avisa que **no se puede deshacer** y sugiere dar de baja |

Datos: `PUT /api/v1/admin/puntos-acopio/{id}`, `DELETE .../{id}` (baja), `POST .../{id}/reactivar` y `DELETE .../{id}/definitivo`.

### 8.3 Formulario (nuevo y editar)

Pantalla completa con **nombre, dirección, localidad, encargado (opcional), teléfono (opcional) y foto (opcional)**; son los campos de la web. Al editar, además, un «motivo del cambio» opcional que queda como comentario. Si falla el guardado, conserva lo escrito. La foto depende del issue de envío de archivos.

### 8.4 Comentarios internos

Desde el detalle («Comentarios (3)») se abre una pantalla aparte con la lista, del más reciente al más antiguo, con autor y fecha, y un campo para **agregar** uno. **Solo los ve el Administrador del Sistema** y **no se editan ni se borran**. Dato: `GET/POST /api/v1/admin/puntos-acopio/{id}/comentarios`.

**En la versión construida (issue #803), con estas diferencias respecto al texto de arriba:**

- **La tabla de la web pasa a tarjetas** (nombre, dirección, localidad y estado con ícono y palabra).
- **Cada pastilla lleva su número** (Todos 9, Activos 7, De baja 2) y el filtro de localidad ofrece solo las localidades que tienen puntos. Ambos salen de `GET .../resumen`.
- **«+ Nuevo punto» y la lista usan scroll infinito de a 20**, sin contador aparte: el resumen de la cabecera ya dice cuántos hay.
- **«Editar» es la acción principal del detalle**, arriba de «Dar de baja» o «Reactivar». «Eliminar definitivamente» va en rojo y separado, y la confirmación sugiere dar de baja.
- **El detalle reutiliza la ficha del Directorio** con la variante de gestión: dice «Sin teléfono» y «Sin encargado» y no ofrece la línea de la UAESP.
- **El botón de comentarios dice «Ver comentarios»**, sin el «(3)»: el backend no entrega la cantidad junto con el punto.
- **Guardar una edición vuelve a la lista**, no al detalle, que mostraría los datos viejos.
- **El formulario valida al intentar guardar**: nombre, dirección y localidad son obligatorios; encargado, teléfono y foto son opcionales.

---

## 9. Issues de implementación que nacen de este documento

No se crean todavía: se crean cuando terminen todos los issues de documentación (#763 a #768). Todos dependen de los de #763.

| # | Issue | Tamaño | Depende también de |
| --- | --- | --- | --- |
| 1 | Inicio: aviso, totales y usuarios en 3 pestañas con búsqueda y filtros | L | — |
| 2 | Ficha de usuario con Activar y Desactivar | S | 1 |
| 3 | Invitar administrador y asignar conjunto (con búsqueda de conjuntos) | M | 1 |
| 4 | Solicitudes: soporte (lista, detalle, responder, revisión, prioridad) | L | Envío de archivos (#765) |
| 5 | Solicitudes: desvinculaciones (aprobar y rechazar) | S | — |
| 6 | Novedades: lista, detalle, formulario y archivar | L | selector de fechas (#766) |
| 7 | Contenido educativo: lista, formulario, envío a conjuntos y calificaciones | XL | #768, issue 3 |
| 8 | Puntos de acopio: lista, detalle y acciones con confirmación | M | #764 (ficha) |
| 9 | Puntos de acopio: formulario con foto y comentarios internos | M | 8, envío de archivos (#765) |
| 10 | Lista con scroll infinito (componente común de paginación) | M | — |

El issue 10 conviene construirlo primero: lo usan los issues 1, 4, 6, 7 y 8, y también los Administradores de Conjunto.

---

## 10. Qué se adapta de la web y qué se omite

| Web | Móvil | Por qué |
| --- | --- | --- |
| Tablas con muchas columnas | Tarjetas que abren una ficha | Una tabla no cabe en el ancho del celular |
| Menú de acciones por fila | Botones apilados en el detalle | Más fácil de tocar y con el nombre de la acción visible |
| Edición en ventana encima | Formulario en pantalla completa | Igual que #765 y #766 |
| Paginación con páginas | Scroll infinito y contador, con filtros primero | Regla de listas largas de #763 |
| Totales en la cabecera | Totales tocables que abren su pestaña | Aprovechan el espacio del Inicio |

**No incluye (anotado para el futuro):** edición larga de contenido educativo si resulta incómoda (puede quedar solo en la web), notificaciones push y funcionamiento sin conexión.

---

## 11. Decisiones tomadas (resumen)

1. Barra: Inicio, Solicitudes, Novedades, Contenido, Puntos, con contador en Solicitudes.
2. Inicio: aviso de pendientes, totales tocables y usuarios en tres pestañas con tarjetas, ficha y Activar o Desactivar con confirmación y motivo opcional.
3. Invitar administrador y asignar conjunto: pantallas completas con búsqueda de conjuntos con casillas, localidad primero.
4. Solicitudes: Soporte (responder deja la novedad «Resuelta») y Desvinculaciones (aprobar y rechazar lado a lado, rechazo con motivo).
5. Novedades: misma estructura que Comunicados del Administrador de Conjunto; archivar es irreversible.
6. Contenido educativo: igual que la web, provisional.
7. Puntos de acopio: lista con estados, detalle con acciones separadas (eliminar definitivamente en rojo, con aviso), formulario en pantalla completa y comentarios internos solo para agregar.
8. Toda acción que cambia o borra datos pide confirmación.
9. Los issues de implementación se crean al terminar la documentación (#763 a #768).
