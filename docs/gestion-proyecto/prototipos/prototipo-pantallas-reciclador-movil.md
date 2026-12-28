# Prototipo — Pantallas del Reciclador en la app móvil

**Issue:** #765 · **Fecha:** 2026-12-04 · **Estado:** decidido con el equipo. Depende de `prototipo-navegacion-base-movil.md` (#763) y se apoya en `prototipo-pantallas-residente-movil.md` (#764) para lo que los dos roles comparten. Los issues de implementación de la sección 8 se crean cuando terminen todos los issues de documentación de la app móvil (#763 a #768).

Este documento define las pantallas del rol Reciclador (`role_id` 3) en la app móvil. La barra de navegación, el encabezado, la pantalla «Cuenta» y los estados comunes (sin conexión, error del servidor, sin datos, sesión vencida) están en #763. Las pantallas que el Reciclador comparte con el Residente están en #764 y aquí solo se anota cómo cambian.

---

## 1. Pregunta y respuesta corta

| Pregunta | Respuesta |
| --- | --- |
| ¿Qué pantallas tiene el Reciclador? | Inicio, Auditorías, Avisos y Puntos en la barra; Notificaciones, Perfil, Cambiar contraseña y Soporte técnico se abren desde el encabezado y «Cuenta». |
| ¿Qué va en la barra? | 4 botones: **Inicio, Auditorías, Avisos, Puntos**. |
| ¿Qué comparte con el Residente? | Avisos, la campana de notificaciones, Perfil, Cambiar contraseña, Cuenta, Soporte técnico y la ficha de puntos de acopio. |
| ¿Qué es propio? | Invitaciones, conjuntos que atiende, estado, los 4 avisos, la auditoría semanal con fotos y su historial. |

**Por qué «Auditorías» es un botón aparte:** la auditoría es un trabajo propio (formulario con fotos) y no cabe junto a los botones de la calle sin que el Inicio se vuelva larguísimo.

**Principio:** el celular conserva lo que ya hace la web para el Reciclador, que trabaja en la calle y con una mano: lo más usado primero, botones grandes de ancho completo, y los formularios en pantalla completa.

---

## 2. Qué hay hoy

- **Web (Reciclador):** panel con invitaciones, conjuntos autorizados, estado, 4 botones de aviso, auditoría semanal e historial (`RecicladorDashboard.tsx`, `AuditoriaConjuntoForm.tsx`, `HistorialAuditorias.tsx`); Puntos de acopio (`DirectorioPage` con `soloAcopio`); Comunicados y Soporte técnico; Perfil y Cambiar contraseña.
- **App móvil:** `login.tsx` e `index.tsx` provisionales. Los tipos de todos los endpoints de abajo ya están en `mobile/src/api/esquema-api.ts`.
- **Brecha en la app:** no existe el envío de archivos. `mobile/src/api/archivos.ts` solo trae `urlDeArchivo()`. La auditoría sube hasta 3 fotos en `multipart/form-data` y eso se construye en su issue.

---

## 3. Inicio

```text
+------------------------------------------+
| Inicio                         (3)  (CP) |
+------------------------------------------+
| +--------------------------------------+ |
| | Invitación: Laura Gómez - T. del Sol | |   <- compacta, solo si hay
| | [ Aceptar ]  [ Rechazar ]            | |
| +--------------------------------------+ |
| +--------------------------------------+ |
| | Auditoría pendiente · T. del Sol     | |   <- compacta, solo si hay
| | [ Auditar ahora ]                    | |
| +--------------------------------------+ |
| Mis conjuntos                            |
| ( Torres del Sol )( Villa Verde )        |
| Cra 80 # 12-20 · Kennedy                 |
| [No has llegado] [SHUT libre]            |
|                                          |
| Enviar notificación                      |
| [ Llegué al conjunto                 ]   |
| [ SHUT está lleno      (apagado)     ]   |
|    Avisa tu llegada primero              |
| [ SHUT ya está libre   (apagado)     ]   |
| [ Finalicé separación  (apagado)     ]   |
+------------------------------------------+
|  Inicio  Auditorías  Avisos  Puntos      |
+------------------------------------------+
```

**Orden de arriba a abajo:** invitaciones, auditoría pendiente, conjuntos y estado, y los 4 botones de aviso. Las invitaciones y el aviso de auditoría son **tarjetas compactas** y solo aparecen cuando hay algo.

### 3.1 Invitaciones pendientes

Cada invitación dice «Invitado por [nombre]» y tiene «Aceptar» y «Rechazar». Al aceptar, el conjunto pasa a «Mis conjuntos». Dato: `GET /api/v1/reciclador-conjunto/mis-invitaciones` y `POST /api/v1/reciclador-conjunto/invitaciones/{id}/responder`.

### 3.2 Mis conjuntos y estado

- El **selector de conjunto** (fila que abre una hoja desde abajo, con buscador desde 6; regla en `prototipo-navegacion-base-movil.md`) con los conjuntos que atiende; el elegido decide el estado, los botones y la auditoría de todo el Inicio. Un conjunto que necesita auditoría esta semana lo marca. Con un solo conjunto, no se muestra el selector.
- Debajo: dirección y localidad, y el **estado** de ese conjunto: «Estás en el conjunto» o «No has llegado», y «SHUT lleno» o «SHUT libre».
- Sin conjuntos: «Todavía no tienes ningún conjunto autorizado. Cuando un administrador te invite y aceptes, aparecerá aquí.»
- Datos: `GET /api/v1/reciclador-conjunto/mis-conjuntos-autorizados` y `GET /api/v1/notificaciones/mi-estado-reciclador`.
- El componente ya existe (`mobile/src/components/SelectorConjunto.tsx`); esta pantalla solo lo usa.

### 3.3 Los 4 botones de aviso

Cuatro botones de **ancho completo, apilados como lista**, cada uno con ícono, color y texto (el color nunca es lo único que dice algo). Avisan a los residentes y al administrador del conjunto elegido. **Cada uno pide confirmación** («¿Avisar que llegaste?», «Se lo diremos a los residentes y al administrador de [conjunto]», con «Enviar aviso» y «Cancelar»).

| Botón | Tipo que envía | Cuándo se puede |
| --- | --- | --- |
| Llegué al conjunto | `LLEGADA_RECICLADOR` | Si no está ya en el conjunto y no avisó su llegada hace menos de 2 horas |
| SHUT está lleno | `SHUT_LLENO` | Si ya llegó y el SHUT no figura ya como lleno |
| SHUT ya está libre | `SHUT_LIBRE` | Si ya llegó y el SHUT no figura ya como libre |
| Finalicé separación | `FINALIZACION_RECICLADOR` | Si ya llegó |

- Un botón que no se puede usar queda **apagado, con una razón corta debajo** («Avisa tu llegada primero», «Ya llegaste», «Ya está reportado lleno», «Avisaste hace menos de 2 h»), y la ventana de confirmación da el motivo largo. Son las mismas reglas que aplica el backend (`be/app/routers/notificaciones.py`), así que la app explica el rechazo **antes** de intentar.
- Si el envío falla, se usa la franja roja o el «Reintentar» de #763.
- Dato: `POST /api/v1/notificaciones/enviar`.

---

## 4. Auditorías

Pantalla de la barra: lo pendiente arriba y el historial debajo.

```text
Lista                                  Formulario (pantalla completa)
+----------------------------------+   +----------------------------------+
| Auditorías               (CP)    |   | x  Auditar conjunto              |
+----------------------------------+   +----------------------------------+
| Pendiente esta semana            |   | [ Torres del Sol          v ]    |
|  Torres del Sol  [Auditar ahora] |   | Nivel de desempeño               |
| Villa Verde: ya enviada (3 dic)  |   | [Bueno] [Regular*] [Malo]        |
|                                  |   | [ Papel                   v ]    |
| Mis auditorías                   |   | [ Cuéntanos qué encontraste... ] |
|  o Regular · Papel · 3 dic       |   | Fotos de evidencia (1 a 3)       |
|  o Bueno · Vidrio · 26 nov       |   | [foto][foto][ + ]                |
|  o Bueno · Plástico · 19 nov     |   | JPG, PNG o WEBP · 5 MB cada una  |
+----------------------------------+   | [ Enviar auditoría ]             |
                                       +----------------------------------+
```

### 4.1 Pendientes

Una tarjeta por conjunto: «Pendiente esta semana» con «Auditar ahora», o «Ya enviaste la de esta semana ([fecha])». Una auditoría por conjunto por semana. Dato: `GET /api/v1/auditorias-conjunto/mias/ultimas`.

### 4.2 Formulario (pantalla completa, no una ventana)

1. **Conjunto** (si atiende varios; se preselecciona el que tiene pendiente).
2. **Nivel de desempeño:** Bueno, Regular o Malo, con ícono y color; el texto confirma lo elegido («Elegiste: Regular»). Las auditorías **no tienen puntaje**.
3. **Tema relacionado:** lista de los temas del catálogo educativo.
4. **Descripción** opcional.
5. **Fotos de evidencia:** de **1 a 3, obligatorias**, JPG, PNG o WEBP, máximo 5 MB cada una. Se pueden **tomar con la cámara o elegir de la galería** (`expo-image-picker`). Se pueden quitar y agregar otra mientras no se llegue a 3.
6. **«Enviar auditoría»** abre una confirmación: «¿Enviar esta auditoría? Vas a calificar [tema] como [nivel] en [conjunto]. **Después de enviarla no podrás editarla.**»
7. Mientras sube, muestra el progreso («Enviando… 40%») y «Subiendo las fotos…»; si tarda demasiado: «La subida está tardando demasiado — revisa tu conexión e intenta de nuevo».
8. **Validaciones:** conjunto, nivel, tema y al menos una foto son obligatorios; mientras falte algo el botón dice «Completa el formulario».
9. **Si el envío falla** (sin conexión, servidor, tiempo agotado) el formulario **conserva lo escrito y las fotos** y deja reintentar, sin volver a llenarlo todo.

Datos: `POST /api/v1/auditorias-conjunto` en `multipart/form-data` (campos `id_conjunto_residencial`, `nivel_desempeno`, `id_categoria` (antes `tema_educativo`, cambiado en el issue #959), `descripcion` y `evidencias`). La subida de archivos con progreso ya existe en la base de la app (#786): `subirMultipart` y `useSubida`. Las fotos viven en la pantalla hasta enviar; el envío es una sola petición.

### 4.3 Mis auditorías (historial)

Lista paginada de las auditorías enviadas, con nivel, tema, conjunto y fecha. **Al tocar una se abre su detalle en pantalla aparte**, con la descripción y las fotos (se abren con `urlDeArchivo()`). Dato: `GET /api/v1/auditorias-conjunto/mias` y `GET /api/v1/auditorias-conjunto/{id_auditoria}`. Sin auditorías: mensaje amable según #763.

---

## 5. Avisos

**Igual que el Residente** (`prototipo-pantallas-residente-movil.md`, sección 5): pestañas «Comunicados» y «Del sistema», solo lectura, con urgentes fijados, filtros por tipo, detalle en pantalla aparte y adjunto con `urlDeArchivo()`. La única diferencia es de datos: el Reciclador puede estar autorizado en **varios conjuntos**, por eso cada tarjeta muestra a qué conjunto pertenece el comunicado (la tarjeta ya lleva el nombre del conjunto).

---

## 6. Puntos de acopio

Pantalla de la barra: **la misma pantalla de puntos de acopio del Residente** (`prototipo-pantallas-residente-movil.md`, sección 6.2), sin la pestaña de Recicladores. En la web es `DirectorioPage` con `soloAcopio`.

- Buscador por nombre o dirección y filtro por localidad. **El filtro empieza en «Todas las localidades»**: una ruta puede cruzar localidades.
- Lista de ECA; al tocar una se abre la ficha en pantalla aparte, con «Cómo llegar» y «Copiar dirección».
- «¿Qué es una ECA?» plegado, con el **texto propio del Reciclador**: dice que sirve para ubicar la más cercana a su ruta. Incluye la fuente (UAESP) y la advertencia de que la lista no garantiza que esté abierta hoy.
- Dato: `GET /api/v1/directorio/puntos-acopio`.

---

## 7. Lo que se comparte con otros roles

| Pantalla | Dónde está definida | Diferencia para el Reciclador |
| --- | --- | --- |
| Campana y Notificaciones | #763 | Le llegan los reportes de SHUT lleno de los residentes y los avisos de su trabajo |
| Perfil | #763 | Incluye el campo «Asociación» (solo Reciclador) |
| Cambiar contraseña | #763 | Ninguna |
| Cuenta y cerrar sesión | #763 | Ninguna |
| Soporte técnico | #764, sección 8 | Los motivos de la lista son los del rol (por ejemplo, «No puedo enviar una auditoría o mis fotos no se suben») |
| Ficha de punto de acopio | #764, sección 6.2 | Ninguna |

---

## 8. Issues de implementación que nacen de este documento

No se crean todavía: se crean cuando terminen todos los issues de documentación (#763 a #768). Todos dependen de los de #763.

| # | Issue | Tamaño | Depende también de |
| --- | --- | --- | --- |
| 1 | Inicio: invitaciones pendientes y conjuntos con su estado | M | — |
| 2 | Inicio: los 4 botones de aviso con reglas, razón y confirmación | M | 1 |
| 3 | Envío de archivos desde la app: subir fotos en `multipart` con progreso | M | — |
| 4 | Auditorías: formulario (nivel, tema, descripción y fotos con cámara o galería) | L | 3 |
| 5 | Auditorías: pendientes de la semana e historial con detalle | M | 4 |
| 6 | Puntos de acopio del Reciclador (reutiliza la pantalla del Residente) | S | #764, issue 7 |
| 7 | Avisos del Reciclador (reutiliza la pantalla del Residente, con el conjunto en cada tarjeta) | S | #764, issues 3 y 4 |

El issue 3 (envío de archivos) también lo usan Soporte técnico (#764) y, más adelante, el contenido de los administradores; conviene construirlo primero.

---

## 9. Qué se adapta de la web y qué se omite

| Web | Móvil | Por qué |
| --- | --- | --- |
| Panel único con todo | Inicio (calle) y Auditorías (trabajo) separados | El panel completo es muy largo para el celular |
| 4 botones de aviso en cuadrícula | Lista de ancho completo | Más fácil de tocar de pie y con una mano |
| Auditoría en ventana encima | Pantalla completa | Un formulario con fotos necesita espacio |
| Fotos solo desde archivos | Cámara o galería | En la calle se toma la foto en el momento |
| Detalle de auditoría en ventana | Pantalla de detalle | Igual que Comunicados |
| Lista de notificaciones en el panel | Campana con pantalla propia (#763) | Evita repetir y prepara las push |

**No incluye (anotado para el futuro):** otra forma de elegir el conjunto (se cambia primero en la web), notificaciones push, funcionamiento sin conexión y paginación de comunicados.

---

## 10. Decisiones tomadas (resumen)

1. Barra: Inicio, Auditorías, Avisos, Puntos.
2. Inicio: invitaciones y auditoría pendiente en tarjetas compactas, selector de conjunto y estado, y 4 botones de ancho completo con razón cuando están apagados y confirmación.
3. Auditorías: pendientes e historial paginado con detalle aparte; formulario en pantalla completa con fotos de cámara o galería, confirmación irreversible y conservación de lo escrito si falla el envío.
4. Avisos y Puntos de acopio reutilizan lo del Residente; el filtro de localidad empieza en «Todas».
5. El envío de archivos de la app se construye una vez y lo usan Auditorías y Soporte.
6. Los issues de implementación se crean al terminar la documentación (#763 a #768).
