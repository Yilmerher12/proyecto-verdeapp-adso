# Prototipo — Pantallas del Residente en la app móvil

**Issue:** #764 · **Fecha:** 2026-12-04 · **Estado:** decidido con el equipo. Depende de `prototipo-navegacion-base-movil.md` (#763). Los issues de implementación de la sección 9 se crean cuando terminen todos los issues de documentación de la app móvil (#763 a #768).

Este documento define las pantallas del rol Residente (`role_id` 2) en la app móvil: qué muestran, qué datos usan, qué acciones tienen y qué estados cubren. La barra de navegación, el encabezado, la pantalla «Cuenta» y los estados comunes (sin conexión, error del servidor, sin datos, sesión vencida) están en #763 y aquí no se repiten.

---

## 1. Pregunta y respuesta corta

| Pregunta | Respuesta |
| --- | --- |
| ¿Qué pantallas tiene el Residente? | Inicio, Avisos, Directorio y Aprender en la barra de abajo; Notificaciones, Perfil, Cambiar contraseña y Soporte técnico se abren desde el encabezado y «Cuenta». |
| ¿Qué va en la barra? | 4 botones: **Inicio, Avisos, Directorio, Aprender**. |
| ¿Cómo se ve cada pantalla? | Secciones 3 a 8. |
| ¿Qué se adapta de la web? | Sección 10. |

**Principio de las decisiones:** el celular conserva lo que ya hace la web para el Residente, con tres adaptaciones: lo largo se resume y se abre en una pantalla aparte, lo que antes se desplegaba en la misma fila ahora es una pantalla, y las acciones del teléfono (llamar, abrir un archivo, abrir un video) usan lo que el sistema ya trae.

---

## 2. Qué hay hoy

- **Web (Residente):** panel con reporte de SHUT lleno, notificaciones y desempeño del conjunto (`ResidenteDashboard.tsx`); Directorio (`DirectorioPage.tsx`); Aprende a reciclar (`CatalogoEducativoPage.tsx`, `CategoriaEducativaPage.tsx`, `LeccionEducativaPage.tsx`); Comunicados (`ComunicadosFeedPage.tsx`); Soporte técnico (`NovedadesFeedPage.tsx`, con las pestañas «Avisos del sistema», «Escribir novedad» e «Historial de novedades»); Perfil y Cambiar contraseña.
- **App móvil:** `login.tsx` e `index.tsx` provisionales. Ya existen los tipos generados de todos los endpoints de abajo en `mobile/src/api/esquema-api.ts`.
- **Backend:** todos los endpoints que necesitan estas pantallas existen. Solo `/api/v1/comunicados/feed` no está paginado (ver sección 5).

---

## 3. Inicio

```text
+------------------------------------------+
| Inicio                         (3)  (YH) |
+------------------------------------------+
| Hola, Yilmer                             |
|                                          |
| +--------------------------------------+ |
| | Reportar SHUT lleno                  | |
| | Avisa al reciclador y al             | |
| | administrador que el cuarto de       | |
| | basuras está lleno. Es anónimo.      | |
| | [ Reportar SHUT lleno ]              | |
| +--------------------------------------+ |
| +--------------------------------------+ |
| | Mi conjunto · últimas 8 semanas      | |
| | 9 de 12 Bueno        Última: 12 mar  | |
| | Ver desempeño completo  >            | |
| +--------------------------------------+ |
+------------------------------------------+
|  Inicio   Avisos   Directorio   Aprender |
+------------------------------------------+
```

### 3.1 Tarjeta «Reportar SHUT lleno» (va primero)

Tres estados, como la web:

| Estado | Qué se ve |
| --- | --- |
| **Normal** | Título, explicación («Avisa al reciclador y al administrador que el cuarto de basuras está lleno. El reporte es anónimo.») y botón «Reportar SHUT lleno». |
| **Confirmación** | Ventana encima: «¿Reportar que el SHUT está lleno? Se notificará al reciclador y al administrador de [conjunto]. Tu reporte es anónimo.» con «Reportar» y «Cancelar». Se usa siempre, porque en el celular es fácil tocar sin querer. |
| **Ya reportado** | Tarjeta ámbar: «El SHUT está lleno. Reportado hace 20 minutos. No bajes más material reciclable hasta que el reciclador indique que está libre.» Botón apagado «Ya reportado». Vuelve al estado normal cuando el reciclador lo marca libre. |

Si el envío falla por falta de conexión o por el servidor, se usa la franja roja o el mensaje con «Reintentar» de #763, y el botón sigue disponible.

| Dato | Endpoint y tipo |
| --- | --- |
| Estado del SHUT | `GET /api/v1/notificaciones/estado-shut` |
| Enviar el reporte | `POST /api/v1/notificaciones/enviar` con `tipo: SHUT_LLENO` |

### 3.2 Tarjeta «Mi conjunto» (resumen)

Muestra dos datos del período fijo de **8 semanas**: cuántas auditorías salieron Bueno sobre el total («9 de 12») y la fecha de la última. Toda la tarjeta abre la pantalla de Desempeño. Sin auditorías dice «Aún no hay auditorías en tu conjunto».

### 3.3 Qué sale del Inicio

La **lista de notificaciones** que hoy está en el panel de la web ya no va aquí: pasa a la campana del encabezado (#763), que abre su propia pantalla.

---

## 4. Desempeño del conjunto

Se abre desde la tarjeta «Mi conjunto». Pantalla interna (flecha atrás), sin botón en la barra.

```text
+------------------------------------------+
| <  Desempeño del conjunto                |
+------------------------------------------+
| +----------------+  +------------------+ |
| | 12             |  | 9 de 12          | |
| | auditorías     |  | calificadas Bueno| |
| +----------------+  +------------------+ |
| +----------------+  +------------------+ |
| | Papel          |  | 12 mar           | |
| | tema a reforzar|  | última auditoría | |
| +----------------+  +------------------+ |
|                                          |
| Auditorías por semana                    |
|  (barras apiladas Bueno / Regular / Malo)|
|  [ Ver como tabla ]                      |
|                                          |
| ( Semana ) ( Todas ) ( Por tema )        |
|  12 mar   Bueno                          |
|  10 mar   Regular                        |
+------------------------------------------+
```

- **Cuatro números:** auditorías del período, calificadas Bueno («9 de 12»), tema a reforzar (el que más sale Regular o Malo; si ninguno, «Ninguno por ahora») y última auditoría.
- **Gráfica de barras** de las últimas 8 semanas, con los niveles Bueno, Regular y Malo apilados, y el botón «Ver como tabla». Con menos de 4 auditorías en el período no se dibuja y se avisa («Todavía no hay suficientes auditorías para mostrar la gráfica»), y se muestra la lista.
- **Tres pestañas** que se deslizan si no caben: «Semana» (las auditorías de la semana elegida al tocar una barra), «Todas» (historial) y «Por tema» (ranking de temas con más Regular o Malo).
- **Período fijo:** 8 semanas, sin selector, igual que el Residente en la web.
- **Las auditorías se califican Bueno, Regular o Malo**; no tienen puntaje.

| Dato | Endpoint |
| --- | --- |
| Resumen y barras | `GET /api/v1/auditorias-conjunto/desempeno` |
| Una semana | `GET /api/v1/auditorias-conjunto/desempeno/semana` |
| Historial | `GET /api/v1/auditorias-conjunto/historial` |
| Última auditoría | `GET /api/v1/auditorias-conjunto/mias/ultimas` |

**Dependencia:** la gráfica necesita la librería que decida #768. Si no hubiera librería a tiempo, la pantalla sale con la tabla («Ver como tabla»), que ya existe como alternativa en la web. Una pantalla no se deja afuera por esto.

---

## 5. Avisos

Pantalla de la barra con dos pestañas arriba: **Comunicados** y **Del sistema**. Las dos son solo de lectura.

### 5.1 Comunicados

```text
+------------------------------------------+
| Avisos                         (3)  (YH) |
+------------------------------------------+
| ( Comunicados )  ( Del sistema )         |
| ( Todos )(Urgente)(Convocatoria)(Mant..) |
| +--------------------------------------+ |
| | [!] Urgente   Torres del Sol    hoy  | |   <- fijado arriba, en rojo
| | Corte de agua mañana de 8 a 12 h...  | |
| +--------------------------------------+ |
| Esta semana                              |
| +--------------------------------------+ |
| | Convocatoria  Torres del Sol  2 dic  | |
| | Reunión de residentes el viernes...  | |
| +--------------------------------------+ |
| Anteriores                               |
+------------------------------------------+
```

- Cada tarjeta lleva el **tipo** (Informativo, Urgente, Convocatoria, Mantenimiento o Reciclaje), el nombre del conjunto, la fecha, el texto recortado y, si se modificó, la marca «Editado».
- Los **Urgentes** se fijan arriba, en rojo.
- **Filtro por tipo** y secciones **«Esta semana»** y **«Anteriores»**: aparecen con 4 o más comunicados, como en la web. El filtro solo ofrece los tipos que existen.
- **Al tocar una tarjeta se abre una pantalla** con el texto completo y, si tiene, el adjunto («Ver adjunto»). En la web el texto se expande en la misma tarjeta.
- El adjunto se abre con `urlDeArchivo()` (mismas reglas de seguridad que `enlaceAdjuntoSeguro` de la web) y el visor del teléfono.
- Sin comunicados: «No hay comunicados activos por ahora.»
- **Carga:** `GET /api/v1/comunicados/feed` devuelve **todos** los activos de una vez, sin paginación. La primera versión los carga todos. Paginarlos exigiría un cambio del backend y queda como mejora futura; hoy los comunicados activos son pocos.

### 5.2 Del sistema

Lista de avisos de la plataforma, solo lectura, con tarjeta de título, texto y fecha. Es la pestaña «Avisos del sistema» de la web. `GET /api/v1/novedades/feed` ya está paginado (`limit` y `offset`), así que se carga por partes al deslizar hacia abajo. Sin avisos: «No hay novedades activas por ahora.»

---

## 6. Directorio

Pantalla de la barra con dos pestañas: **Recicladores** y **Puntos de acopio**.

### 6.1 Recicladores

```text
+------------------------------------------+
| Directorio                     (3)  (YH) |
+------------------------------------------+
| ( Recicladores )  ( Puntos de acopio )   |
| [map] Tu localidad: Kennedy              |
| +--------------------------------------+ |
| | Carlos Pérez                         | |
| | Asoc. Recicladores del Sur · Kennedy | |
| | [ Llamar ]                           | |
| +--------------------------------------+ |
| | Marta Ruiz · Kennedy                 | |
| | No comparte su teléfono              | |
| +--------------------------------------+ |
| ¿Qué es este directorio?  (plegado)      |
+------------------------------------------+
```

- Solo recicladores de la **localidad del Residente**, fija: se muestra «Tu localidad: …» y no se puede cambiar (HU-006, CA-006.6). Si no se detecta, «No se pudo detectar tu localidad».
- Cada fila: nombre, asociación y localidad. **«Llamar»** abre el marcador del teléfono (no necesita librería). Si el reciclador no autorizó compartir su teléfono, dice «No comparte su teléfono».
- «¿Qué es este directorio?» va **plegado** tras un enlace, no abierto arriba de la lista.
- Vacío: «No hay recicladores registrados en esta localidad.»
- Dato: `GET /api/v1/directorio/recicladores` (tipo `RecicladorDirectorioResponse`).

### 6.2 Puntos de acopio

- **Buscador** por nombre o dirección y **filtro por localidad** («Todas las localidades» por defecto).
- Lista de puntos (ECA) con nombre, dirección y localidad. Paginada.
- **Al tocar un punto se abre su ficha en pantalla aparte**: foto (si tiene), nombre, dirección y localidad, teléfono y encargado si existen («sin dato» si no), botón **«Cómo llegar»** (abre Google Maps con la dirección, igual que `mapsLink.ts` en la web) y **«Copiar dirección»**. En la web la ficha se despliega dentro de la fila.
- «¿Qué es una ECA?» va plegado tras un enlace, con la fuente (UAESP) y la advertencia de que la lista no garantiza que una ECA esté abierta hoy.
- Vacío: «No hay puntos de acopio registrados en esta localidad.» y, con búsqueda: «Ningún punto coincide con tu búsqueda.»
- Dato: `GET /api/v1/directorio/puntos-acopio` (tipo `PuntoAcopioDirectorioResponse`).
- Las coordenadas para un «Cómo llegar» más preciso son otra tarjeta de la web (puntos de acopio) y no bloquean la app.

---

## 7. Aprender

Pantalla de la barra con tres niveles: catálogo, categoría y lección.

```text
Catálogo                Categoría               Lección
+----------------+      +----------------+      +----------------+
| Aprender       |      | < Papel y cart |      | < Papel y cart |
| Tu semana      |      | 2 de 4 vistas  |      | Papel sucio... |
|  Salió Regular |      | [ Continuar ]  |      | (imagen)       |
|  en Papel >    |      | (v) Qué papel  |      | texto...       |
| Tu avance      |      | (v) Cómo doblar|      | [ Ver video ]  |
|  3 de 12       |      | (3) Papel sucio|      | [ Ver guía ]   |
| Categorías     |      | (4) Dónde ent. |      | < Anterior  >  |
|  Papel  2/4    |      +----------------+      +----------------+
|  Vidrio 0/3    |
+----------------+
```

- **Catálogo:** «Tu semana» (cómo salió la última auditoría del conjunto y, si salió Regular o Malo, la lección recomendada), «Tu avance» («3 de 12 lecciones vistas»), las categorías con su avance y el video destacado.
- **Categoría:** cabecera con avance y botón «Empezar» o «Continuar», y una fila por lección con su número o la marca de visto, título y una línea de resumen. El orden lo da el servidor.
- **Lección:** título, imagen, texto con formato, botón **«Ver video»** (abre YouTube, sin librería; incrustarlo es una mejora posible más adelante), botón **«Ver guía»** (se abre en el visor del teléfono, con la misma regla de seguridad que los adjuntos) y «Anterior» y «Siguiente» dentro de la categoría. **Una lección se marca como vista solo al abrirla.**
- Si falla la lista de vistas, el catálogo se ve igual, sin marcas. Si la lección ya no existe, se avisa con un botón al catálogo.
- Datos: `GET /api/v1/contenido-educativo`, `GET /api/v1/contenido-educativo/vistos` y `GET /api/v1/contenido-educativo/{id_contenido}`.

**Dependencia:** el texto de la lección es Markdown y necesita la librería que decida #768.

**Esta sección es provisional.** El profesor sugirió que las lecciones no sean solo texto. Ese rediseño será otra tarjeta; estas pantallas se construyen como están hoy en la web y se ajustan después.

---

## 8. Soporte técnico

Se abre desde una fila nueva de «Cuenta» (ver `prototipo-navegacion-base-movil.md`). En la web es la página «Soporte técnico», que además trae los avisos del sistema (ya cubiertos en Avisos). Aquí queda lo que es una acción: escribir al equipo de VerdeApp y ver lo enviado.

```text
+------------------------------------------+
| <  Soporte técnico                       |
+------------------------------------------+
| ( Escribir )  ( Mis novedades )          |
| ¿Sobre qué es tu consulta?               |
| [ Tengo una sugerencia para mejorar  v ] |
| Prueba esto primero: pasos...            |
| ¿Esto resolvió tu duda? [Sí] [No, enviar]|
| [ Escribe tu mensaje...               ]  |
| [ Adjuntar imagen ]                      |
| [ Enviar consulta ]                      |
+------------------------------------------+
```

- **Escribir:** elegir el **motivo** de una lista según el rol (por ejemplo, «Mi reporte de SHUT no se registró bien», «No puedo iniciar sesión», «Tengo una sugerencia»); el **asistente «Prueba esto primero»** da pasos para resolverlo solo, y pregunta «¿Esto resolvió tu duda?»; el mensaje; una **imagen opcional** (con `expo-image-picker`; hoy `mobile/src/api/archivos.ts` solo trae `urlDeArchivo()`, así que la función de subir la imagen la construye el issue de Soporte); y «Enviar consulta». Le llega al Administrador del Sistema con los datos de la persona (nombre, conjunto y unidad), sin que los escriba.
- **Mis novedades:** lo ya enviado, con su estado (**Enviada, En revisión, Resuelta**) y la respuesta del equipo cuando la hay. Paginado.
- Datos: `POST /api/v1/novedades-enviadas`, `GET /api/v1/novedades-enviadas/mias`, más la subida de la imagen adjunta (por construir en ese issue).
- El asistente es la parte más larga de construir: se conserva porque ahorra consultas al Administrador del Sistema.

---

## 9. Issues de implementación que nacen de este documento

No se crean todavía: se crean cuando terminen todos los issues de documentación (#763 a #768). Todos dependen de los de #763 (armazón de navegación, encabezado y Cuenta, estados comunes).

| # | Issue | Tamaño | Depende también de |
| --- | --- | --- | --- |
| 1 | Inicio: tarjeta de reporte de SHUT lleno, con confirmación | S | — |
| 2 | Inicio: resumen «Mi conjunto» y pantalla de Desempeño | L | #768 (gráfica) |
| 3 | Avisos: Comunicados (lista, filtros, detalle y adjunto) | M | — |
| 4 | Avisos: «Del sistema» | S | — |
| 5 | Soporte técnico desde Cuenta: escribir (con asistente e imagen) y mis novedades | L | — |
| 6 | Directorio: Recicladores | S | — |
| 7 | Directorio: Puntos de acopio (lista, búsqueda y ficha) | M | — |
| 8 | Aprender: catálogo y categoría | M | — |
| 9 | Aprender: lección (video, guía, anterior y siguiente) | M | #768 (Markdown) |

---

## 10. Qué se adapta de la web y qué se omite

| Web | Móvil | Por qué |
| --- | --- | --- |
| Barra lateral con 7 destinos | Barra de 4 botones; el resto en el encabezado y Cuenta | Pulgar y espacio (#763) |
| Notificaciones como lista en el panel | Campana con pantalla propia | Evita repetir y prepara las push |
| Panel de desempeño en el mismo panel | Resumen en el Inicio y pantalla aparte | El panel completo es muy largo en el celular |
| Texto del comunicado se expande en la tarjeta | Pantalla de detalle | Más cómodo en el celular |
| Ficha del punto desplegable en la fila | Pantalla de ficha | Igual |
| Avisos del sistema junto al soporte | Avisos del sistema en Avisos, soporte en Cuenta | Una cosa se lee, la otra se hace |
| Video incrustado | Botón que abre YouTube | Sin librería nueva |
| Avisos explicativos siempre abiertos | Plegados tras un enlace | Ahorra pantalla |
| Selector de período del desempeño (otros roles) | No hay: 8 semanas fijas | Igual que el Residente en la web |

**No incluye (anotado para el futuro):** notificaciones push, funcionamiento sin conexión, paginación de comunicados (requiere backend), video incrustado, coordenadas en «Cómo llegar» y el rediseño de las lecciones sugerido por el profesor.

---

## 11. Decisiones tomadas (resumen)

1. Barra: Inicio, Avisos, Directorio, Aprender.
2. Inicio: saludo de una línea, tarjeta SHUT primero (con confirmación) y resumen «Mi conjunto» que abre el Desempeño.
3. Desempeño: 4 números, gráfica (o tabla), tres pestañas, 8 semanas fijas.
4. Avisos: Comunicados (urgentes fijados, filtros, detalle aparte) y Del sistema (solo lectura).
5. Directorio: Recicladores (localidad fija, Llamar) y Puntos de acopio (búsqueda, ficha aparte, Cómo llegar).
6. Aprender: catálogo, categoría y lección con «Tu semana»; provisional.
7. Soporte técnico: fila nueva en Cuenta, con Escribir (asistente e imagen) y Mis novedades.
8. Los issues de implementación se crean al terminar la documentación (#763 a #768).
