# Prototipo — Pantallas del Administrador de Conjunto en la app móvil

**Issue:** #766 · **Fecha:** 2026-12-04 · **Estado:** decidido con el equipo, con partes marcadas como provisionales (ver sección 9). Depende de `prototipo-navegacion-base-movil.md` (#763) y se apoya en `prototipo-pantallas-residente-movil.md` (#764) y `prototipo-pantallas-reciclador-movil.md` (#765) para lo que los roles comparten. Los issues de implementación de la sección 8 se crean cuando terminen todos los issues de documentación de la app móvil (#763 a #768).

Este documento define las pantallas del rol Administrador de Conjunto (`role_id` 4) en la app móvil. La navegación general, el encabezado, la pantalla «Cuenta» y los estados comunes están en #763. Lo que este rol comparte con otros se anota en la sección 7.

---

## 1. Pregunta y respuesta corta

| Pregunta | Respuesta |
| --- | --- |
| ¿Qué pantallas tiene el Administrador de Conjunto? | Inicio, Comunicados, Agenda, Desempeño y Novedades en la barra; Notificaciones, Perfil, Cambiar contraseña y Soporte técnico se abren desde el encabezado y «Cuenta». |
| ¿Qué va en la barra? | **5 botones**: Inicio, Comunicados, Agenda, Desempeño, Novedades. |
| ¿Por qué 5 y no 4? | Los avisos del sistema son contenido para leer, no algo de la cuenta; no tiene sentido esconderlos en «Cuenta». 5 es el máximo recomendado por las guías de Material (Google) e iOS (Apple). |
| ¿Por qué «Novedades» y no «Avisos»? | Dentro de cada conjunto ya existe una pestaña llamada «Avisos» (reportes de residentes y recicladores); repetir el nombre confunde. Además así se llama en la web. |
| ¿Qué es propio de este rol? | Sus conjuntos, publicar comunicados, la agenda del comité y el desempeño con selector de conjunto y período. |

**Principio:** el celular conserva lo que ya hace la web para este rol, con las adaptaciones de #763: lo largo se resume y se abre en pantalla aparte, los formularios van en pantalla completa y toda acción delicada pide confirmación.

**Patrón nuevo, útil para otras pantallas:** cuando una pantalla tiene una acción principal y otra secundaria, van en una **fila de dos botones** arriba de la lista (la principal más ancha). Un ícono suelto en el encabezado no dice qué hace y lo sobrecarga.

---

## 2. Qué hay hoy

- **Web:** panel con los conjuntos que administra (`AdminConjuntoDashboard.tsx` y `components/adminConjunto/`), Comunicados (`AdminConjuntoComunicadosPage.tsx`), Agenda (`AdminConjuntoAgendaPage.tsx`), Desempeño (`AdminConjuntoDesempenoPage.tsx`, que usa `PanelDesempeno`), Novedades y Soporte, Perfil y Cambiar contraseña.
- **App móvil:** `login.tsx` e `index.tsx` provisionales. Los tipos de los endpoints de abajo ya están en `mobile/src/api/esquema-api.ts`.
- **Brechas en la app:** no existe el envío de archivos (`mobile/src/api/archivos.ts` solo trae `urlDeArchivo()`), ni la descarga de archivos, ni el selector de fechas.

---

## 3. Inicio

El Inicio es la lista de los conjuntos que administra; cada uno abre su detalle en una pantalla aparte.

```text
Lista                                    Detalle del conjunto
+----------------------------------+     +----------------------------------+
| Inicio                  (3) (LG) |     | <  Torres del Sol                |
+----------------------------------+     +----------------------------------+
| [banner: auditoría publicada]    |     | (Resumen)(Avisos 2)(Recicladores)|
| Conjuntos que administras        |     | Apartamentos registrados         |
| +------------------------------+ |     |  58 de 100  [=====     ]         |
| | Torres del Sol               | |     |  42 por registrar                |
| | Cra 80 # 12-20 · Kennedy     | |     | Código de acceso   K7M2QX        |
| | 58% registrado · 2 nuevos  > | |     |  [Copiar]  [Regenerar]           |
| +------------------------------+ |     | Datos del conjunto               |
| | Villa Verde                  | |     |  NIT · 100 apartamentos          |
| +------------------------------+ |     |  [Editar datos del conjunto]     |
| [ + Solicitar otro conjunto ]    |     | Pedir dejar de administrar       |
+----------------------------------+     +----------------------------------+
```

- **Un solo conjunto:** el Inicio abre directo su detalle, sin la lista.
- **Banners** arriba de la lista: resultado de auditoría publicado y desvinculación aprobada.
- **Tarjeta de la lista:** nombre, dirección y localidad, porcentaje de apartamentos registrados y un contador de avisos nuevos.

### 3.1 Detalle del conjunto: tres pestañas

**Resumen**
- **Cobertura:** «Apartamentos registrados en VerdeApp», con «X de Y apartamentos», una barra, cuántos faltan y cuántos residentes tienen cuenta. Un apartamento cuenta como registrado si tiene al menos un residente con cuenta. Sin total definido: «Define los apartamentos del conjunto con "Editar datos del conjunto" para ver cuántos faltan».
- **Código de acceso:** se muestra y se **copia** con un toque (se comparte con los residentes para que se registren). «Regenerar» abre una confirmación: el código actual **deja de funcionar de inmediato**, y quien aún no se haya registrado necesita el nuevo.
- **Datos del conjunto:** NIT y cantidad de apartamentos, con «Editar datos del conjunto» (formulario en pantalla completa con los dos campos opcionales; apartamentos es un entero entre 1 y el máximo permitido).
- Al final, apartado y poco visible, **«Dejar de administrar este conjunto»** (el texto de la web: el botón envía una solicitud, y la aclaración de abajo lo explica), con un motivo opcional y confirmación (RQF-016, HU-022). Con una solicitud ya pendiente sale el aviso «Solicitud de desvinculación pendiente» en lugar del botón.

**Avisos** (del conjunto)
Reportes que llegaron de residentes y recicladores, y respuestas de VerdeApp a sus solicitudes. Sin avisos: «Todavía no hay avisos de este conjunto.» El contador de la pestaña dice cuántos hay sin leer.

**Recicladores**
- Botón **«+ Invitar reciclador»**: una pantalla con un solo campo, el correo, que deja la invitación como pendiente hasta que se acepte.
- **Autorizados:** lista con el botón de revocar acceso, que siempre pide confirmación.
- **Invitaciones:** cada una con su estado (**Pendiente, Aceptada o Rechazada**), con su color y su texto (el color nunca es lo único que dice algo).

### 3.2 Solicitar otro conjunto

Pantalla de texto, no un formulario. Se abre con **«+ Solicitar otro conjunto»** al final del Inicio, y ese botón se muestra también cuando hay un solo conjunto (en la versión construida, issue #796; el dibujo de arriba lo ponía solo en la lista, donde con un solo conjunto no hay lista). Explica que el equipo de VerdeApp verifica primero el cargo, los pasos (enviar un correo con el asunto «Otro conjunto», con los datos y dos documentos; recibir la confirmación) y trae un botón que abre el correo del teléfono con el asunto ya escrito.

### 3.3 Datos y endpoints

| Qué | Endpoint |
| --- | --- |
| Mis conjuntos | `GET /api/v1/conjunto-panel/mis-conjuntos` |
| Editar NIT y apartamentos | `PATCH /api/v1/conjunto-panel/mis-conjuntos/{id}` |
| Regenerar el código | `POST /api/v1/conjunto-panel/mis-conjuntos/{id}/regenerar-codigo-acceso` |
| Pedir desvincularse | `POST /api/v1/conjunto-panel/mis-conjuntos/{id}/solicitar-desvinculacion` |
| Avisos del conjunto | `GET /api/v1/notificaciones/por-conjunto/{id}` y `GET /api/v1/notificaciones/no-leidas-por-conjunto` |
| Invitar y revocar recicladores | `POST /api/v1/reciclador-conjunto/invitar`, `GET .../mi-conjunto/{id}/invitaciones`, `GET .../mi-conjunto/{id}/autorizados`, `DELETE .../autorizados/{id_reciclador}` |

**Acciones delicadas.** Regenerar el código, revocar a un reciclador y pedir dejar de administrar **siempre piden confirmación**, para evitar toques sin intención.

---

## 4. Comunicados (publicar y gestionar)

```text
Lista                                  Detalle                          Formulario
+--------------------------+           +--------------------------+     +--------------------------+
| Comunicados      (3) (LG)|           | < Comunicado             |     | x  Nuevo comunicado      |
+--------------------------+           +--------------------------+     +--------------------------+
| [ + Nuevo comunicado ]   |           | Convocatoria · Residentes|     | [ Torres del Sol      v ]|
| (Vigentes)( Vencidos )   |           | Torres del Sol           |     | Destinatarios            |
| Convocatoria Residentes  |           | Creado 2 dic · Evento 6  |     | [Resid][Recic][Ambos]    |
| Reunión del viernes...>  |           | Expira 7 dic             |     | [ Convocatoria        v ]|
| Reciclaje Ambos          |           | Texto completo...        |     | Fecha del evento         |
| Recuerda el vidrio... >  |           | [ Editar ]               |     | Mensaje...               |
+--------------------------+           | [ Eliminar ] (rojo)      |     | [ Imagen opcional ]      |
                                       +--------------------------+     | Expira: sugerida 7 dic   |
                                                                        | [ Publicar comunicado ]  |
                                                                        +--------------------------+
```

- **Lista:** botón «+ Nuevo comunicado» arriba, pestañas **Vigentes** y **Vencidos**, y tarjetas de resumen (tipo, destinatarios, primeras líneas del mensaje, conjunto y fechas). **Tocar una tarjeta abre el detalle.** La lista es paginada.
- **Detalle:** el comunicado completo y, abajo, **Editar** (principal) y **Eliminar** (rojo y separado), **uno encima del otro a ancho completo**. Eliminar siempre pide confirmación («Los residentes dejarán de verlo. Esta acción no se puede deshacer»). Dos botones lado a lado aumentan el riesgo de tocar Eliminar sin querer, y los enlaces de texto pequeños no alcanzan el tamaño táctil mínimo.
- **Formulario (pantalla completa):** conjunto (si administra varios), destinatarios (Residentes, Recicladores o Ambos), tipo (Informativo, Urgente, Convocatoria, Mantenimiento o Reciclaje), **fecha del evento (obligatoria solo en Convocatoria)**, mensaje (obligatorio), imagen opcional y fecha de expiración opcional. El campo de expiración **muestra la fecha sugerida por tipo** («Expira: sugerida 7 dic»), para que se vea qué pasará si no se toca.
- **Editar:** el conjunto y los destinatarios aparecen **apagados** con la nota «No se pueden cambiar después de publicar; si te equivocaste, elimina este comunicado y crea otro».
- **Después de publicar o editar:** vuelve a la lista con el aviso «Comunicado publicado», y el nuevo arriba.
- **Validaciones:** texto obligatorio; conjunto obligatorio; fecha del evento obligatoria en Convocatoria.

**En la versión construida (issue #797), con estas diferencias respecto al dibujo:**

- Solo se adjuntan **imágenes**. La web también acepta documentos (PDF, Word, Excel) en un comunicado, pero eso pide otra librería (`expo-document-picker`) y se decide en otra tarjeta; los comunicados con documento publicados desde la web se siguen viendo y abriendo desde «Avisos».
- Una fecha elegida con el calendario solo puede estar entre hoy y 365 días (la regla del backend). La fecha se arma con el día, mes y año del teléfono, sin pasar por UTC, para que no se corra un día.
- La expiración sugerida se muestra debajo del campo y cambia sola con el tipo y la fecha del evento. Es solo informativa y se puede cambiar; la que vale cuando el campo queda vacío es la que calcula el backend.
- Al editar un comunicado **vencido**, el formulario avisa que ya venció y pide una fecha de expiración nueva para guardarlo; al guardar, la lista pasa a «Vigentes».
- Al guardar una edición, la app vuelve a la lista y no al detalle, porque el detalle mostraría los datos viejos.

| Qué | Endpoint |
| --- | --- |
| Mis comunicados (con `vigencia`, `limit` y `offset`) | `GET /api/v1/comunicados/mis-comunicados` |
| Publicar | `POST /api/v1/comunicados` |
| Editar y eliminar | `PATCH` y `DELETE /api/v1/comunicados/{id_comunicado}` |

**Dependencias nuevas:** el **envío de archivos** (imagen adjunta) y el **selector de fechas** del sistema, con `@react-native-community/datetimepicker`, que se agrega a las dependencias de `mobile/` con versión exacta (sin `^` ni `~`) y revisión de `pnpm audit`.

---

## 5. Agenda del comité

```text
Lista                                  Detalle del tema                 Hoja «Descargar»
+--------------------------+           +--------------------------+     +--------------------------+
| Agenda            (3)(LG)|           | < Tema                   |     |  ------ (agarrador)      |
+--------------------------+           +--------------------------+     | Descargar agenda         |
| (T. del Sol)(Villa Verde)|           | Arreglar la puerta del   |     | Formato                  |
| (Por tratar)(Archivadas) |           | sótano                   |     | [PDF] [CSV (Excel)]      |
| [+ Agregar tema][Descarg]|           | Creado el 28 de nov      |     | Período                  |
| Arreglar la puerta... >  |           | (foto de soporte)        |     | [Todo][Este mes][Mes p.] |
| Pintar el pasillo...  >  |           | [ Archivar ]             |     |  [Personalizado]         |
+--------------------------+           | [ Eliminar ] (rojo)      |     | Temas                    |
                                       +--------------------------+     | [Todos][Por tratar][Arch]|
                                                                        | Se descargarán 12 temas. |
                                                                        | [ Descargar ]            |
                                                                        +--------------------------+
```

La agenda es una lista de **temas para llevar a la reunión del comité**; **solo la ve el administrador**, no llega al Administrador del Sistema.

- **Selector de conjunto** arriba (fila que abre una hoja desde abajo, con buscador desde 6; regla en `prototipo-navegacion-base-movil.md`); con un solo conjunto no se muestra. La agenda es **por conjunto**.
- **Pestañas «Por tratar» y «Archivadas».** Cuando un tema se resuelve se **archiva**: sale de la lista pero queda como historial. Un tema archivado puede **volver a «Por tratar»**.
- **Fila de dos botones** arriba de la lista: **«+ Agregar tema»** (más ancho, acción principal) y **«Descargar»** (secundario, con ícono y texto).
- **Agregar tema:** formulario en pantalla completa con el tema (texto, obligatorio) y una foto de soporte opcional.
- **Detalle del tema** (al tocar la tarjeta): el texto, la fecha de creación (o de archivado), la foto («Ver foto») y, abajo, **Archivar** (principal; es lo normal cuando se resuelve) o **Volver a por tratar**, y **Eliminar** en rojo, separado, con la advertencia «Se borra para siempre y no queda en el historial. Si solo se resolvió, mejor archívalo».
- **Deshacer:** al archivar aparece, unos segundos, «Tema archivado. Lo encuentras en Archivadas» con la opción **Deshacer**.
- **Descargar:** al tocar «Descargar» **sube una hoja desde abajo** (con el componente `Modal` de React Native, sin librería) con el **formato** (PDF o CSV), el **período** (todo el historial, este mes, el mes pasado o personalizado, con selector de fechas) y los **temas** (todos, por tratar o archivados). Antes de descargar muestra el conteo («Se descargarán 12 temas») y avisa si pasan de 500 («Elige un período más corto o un solo tipo de temas»). Las fechas de archivado cuentan por la fecha en que se archivó, y las de por tratar, por la de creación.
- **El archivo descargado** se guarda y se comparte con el menú del teléfono (WhatsApp, correo, Drive).

| Qué | Endpoint |
| --- | --- |
| Por tratar y crear | `GET` y `POST /api/v1/conjunto-panel/mis-conjuntos/{id}/agenda` |
| Archivadas | `GET .../agenda/archivadas` |
| Cambiar estado y eliminar | `PATCH` y `DELETE .../agenda/{id_item}` |
| Conteo, CSV y PDF | `GET .../agenda/historial/conteo`, `.../csv` y `.../pdf` |

**Dependencias nuevas:** `expo-file-system` y `expo-sharing` (descarga y compartir), el envío de archivos (foto del tema) y el selector de fechas. Todas con versión exacta y `pnpm audit`.

**En la versión construida (issue #798), con estas diferencias respecto al texto de arriba:**

- **No agrega dependencias:** `expo-file-system` y `expo-sharing` ya llegaron con el issue #799, el calendario con el #797 y la subida de la foto con la base (#786).
- **Selector y botones fijos:** `ListaPaginada` los deja arriba también cuando no hay temas, así se puede agregar el primero.
- **«Deshacer» dura 6 segundos** y luego desaparece (la web lo deja fijo). El tema archivado siempre se recupera desde «Archivadas».
- **Hoja «Descargar»:** arranca en la pestaña que se veía («Por tratar» o «Archivadas»), cuenta los temas antes de bajar y no deja descargar si son 0 o pasan de 500. El período «Personalizado» pide las dos fechas con el calendario del sistema. La fecha de «Este mes» y «Mes pasado» es la de Bogotá, no la del teléfono.
- **Detalle sin endpoint propio:** usa lo que trajo la lista; si se llega sin pasar por ella, dice que el tema ya no está disponible.

---

## 6. Desempeño

Es **el mismo panel que ve el Residente** (`prototipo-pantallas-residente-movil.md`, sección 4: 4 números, gráfica o tabla y las pestañas «Semana», «Todas» y «Por tema»), con tres diferencias propias de este rol:

1. **Selector de conjunto** arriba (el mismo de la Agenda; con un solo conjunto no se muestra). En el Residente no existe porque tiene un único conjunto.
2. **Selector de período:** **4, 8 o 12 semanas** (pastillas), con 8 por defecto. En el Residente el período es fijo.
3. **«Descargar PDF»** como botón secundario arriba de los 4 números, con la misma descarga y el mismo menú de compartir de la agenda.

| Qué | Endpoint |
| --- | --- |
| Resumen y barras | `GET /api/v1/auditorias-conjunto/desempeno` (con `id_conjunto` y `semanas`; el backend responde 422 a períodos distintos de 4, 8 o 12) |
| Una semana | `GET /api/v1/auditorias-conjunto/desempeno/semana` |
| PDF | `GET /api/v1/auditorias-conjunto/desempeno/pdf` |
| Historial | `GET /api/v1/auditorias-conjunto/historial` |

**Dependencia:** la gráfica necesita la librería que decida #768; si no hubiera a tiempo, la pantalla sale con «Ver como tabla».

**En la versión construida (issue #799), con estas diferencias respecto al texto de arriba:**

- **No tiene la pestaña «Todas».** El endpoint del historial (`GET /auditorias-conjunto/historial`) no recibe el conjunto y mezclaría los de todos los que administra; la web tampoco la muestra para este rol. Las pestañas son «Semana elegida» y «Por tema».
- «Descargar PDF» va **debajo** del selector de período (no arriba de los 4 números), porque el PDF es del período elegido. En el teléfono no hay carpeta de descargas: el archivo se guarda en la carpeta temporal y se abre el menú de compartir.
- El PDF y la Agenda comparten la misma descarga (`descargarYCompartir` y `BotonDescargar`, con `expo-file-system` y `expo-sharing`).

---

## 7. Lo que se comparte con otros roles

| Pantalla | Dónde está definida | Diferencia para el Administrador de Conjunto |
| --- | --- | --- |
| Campana y Notificaciones | #763 | Le llegan los reportes de sus conjuntos |
| Perfil y Cambiar contraseña | #763 | Ninguna |
| Cuenta y cerrar sesión | #763 | Ninguna |
| Soporte técnico | #764, sección 8 | Los motivos de la lista son los del rol (por ejemplo, «Los datos de mi conjunto están mal» o «Necesito ayuda con el código de acceso») |
| **Novedades** (botón de la barra) | #764, sección 5.2 | Es solo la lista de **avisos del sistema**, sin pestañas: este rol no lee comunicados porque los publica |
| Desempeño | #764, sección 4 | Selector de conjunto, de período y descarga en PDF (sección 6) |

---

## 8. Issues de implementación que nacen de este documento

No se crean todavía: se crean cuando terminen todos los issues de documentación (#763 a #768). Todos dependen de los de #763.

| # | Issue | Tamaño | Depende también de |
| --- | --- | --- | --- |
| 1 | Inicio: lista de conjuntos y banners (apertura directa con un solo conjunto) | M | — |
| 2 | Detalle del conjunto: pestaña Resumen (cobertura, código con copiar y regenerar, datos y editar, pedir dejar de administrar) | L | 1 |
| 3 | Detalle del conjunto: pestañas Avisos y Recicladores (invitar, estados, revocar) | M | 1 |
| 4 | Solicitar otro conjunto (pantalla de texto con correo) | S | — |
| 5 | Comunicados: lista, detalle, Editar y Eliminar | M | Envío de archivos (#765, issue 3) |
| 6 | Comunicados: formulario (publicar y editar) con imagen y selector de fechas | L | 5, selector de fechas |
| 7 | Dependencia: selector de fechas (`@react-native-community/datetimepicker`) | S | — |
| 8 | Dependencia: descarga y compartir archivos (`expo-file-system` y `expo-sharing`) | S | — |
| 9 | Agenda: lista, detalle, archivar, restaurar, eliminar y «Deshacer» | M | Envío de archivos |
| 10 | Agenda: agregar tema (con foto) y hoja «Descargar» | L | 7, 8, 9 |
| 11 | Desempeño del Administrador de Conjunto (selectores, PDF) | M | #764 (Desempeño), #768, 8 |
| 12 | Novedades: avisos del sistema como botón de la barra | S | #764, issue 4 |

---

## 9. Qué se adapta de la web y qué se omite

| Web | Móvil | Por qué |
| --- | --- | --- |
| Panel con todos los conjuntos desplegados | Lista y detalle en pantalla aparte | Un panel así de largo no cabe en el celular |
| Formularios en ventana encima | Pantalla completa | Más espacio y menos errores |
| Editar y Eliminar en cada fila | Botones en el detalle, ancho completo, apilados | Tamaño táctil y menos toques sin intención |
| Descargar en CSV o PDF desde un diálogo | Hoja que sube desde abajo y menú de compartir del teléfono | Es el patrón natural del celular |
| Avisos del sistema junto al soporte | Botón «Novedades» de la barra (soporte en Cuenta) | Una cosa se lee, la otra se hace |
| Barra lateral con 7 destinos | Barra de 5 botones | Máximo recomendado |

**Provisional (puede cambiar, primero en la web):** la división en lista y detalle del Inicio y la pantalla de «Solicitar otro conjunto» como texto. El selector de conjunto ya no es provisional: está decidido y construido como componente (issue #775). No bloquea esta versión.

**No incluye (anotado para el futuro):** notificaciones push, funcionamiento sin conexión y paginación de comunicados.

---

## 10. Decisiones tomadas (resumen)

1. Barra de 5 botones: Inicio, Comunicados, Agenda, Desempeño, Novedades (avisos del sistema como botón, no en «Cuenta»).
2. Inicio: lista de conjuntos y detalle con tres pestañas; con un solo conjunto abre directo el detalle; toda acción delicada pide confirmación.
3. Comunicados: tarjeta de resumen que abre el detalle con Editar y Eliminar apilados; formulario en pantalla completa; al publicar vuelve a la lista con aviso.
4. Agenda: fila de dos botones («+ Agregar tema» y «Descargar»), detalle con Archivar y Eliminar, hoja desde abajo para descargar, «Deshacer» al archivar.
5. Desempeño: el del Residente más selector de conjunto, selector de período y PDF.
6. Dependencias nuevas aprobadas: `@react-native-community/datetimepicker`, `expo-file-system` y `expo-sharing`, con versión exacta y `pnpm audit`.
7. Los issues de implementación se crean al terminar la documentación (#763 a #768).
