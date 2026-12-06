# Investigación — Cómo se elige una opción en la app (listas, buscadores, pestañas)

**Issue:** #777 · **Fecha:** 2026-12-06 · **Estado:** decidido con el equipo. Es una investigación: no cambia ningún componente ni pantalla. El cambio que sale de aquí se hace en el issue de implementación de la sección 6, que se crea al cerrar esta rama.

---

## 1. Pregunta y respuesta corta

| Pregunta | Respuesta |
| --- | --- |
| ¿Dónde se elige una opción en `fe/` y cuántas opciones tiene cada lugar? | Hay **22 listas nativas (`<select>`)**, **2 buscadores de catálogo** (`ConjuntoCombobox` y `ConjuntoComboboxMultiple`), **el selector de «mis conjuntos»** (hecho en el issue #775) y **pestañas** (`Pestanas`). El inventario completo está en la sección 3. |
| ¿Qué control corresponde a cada caso? | Lo decide la cantidad de opciones y si esa cantidad **crece** o es **fija** (sección 4). |
| ¿Qué cambia? | **Solo 3 listas**: las que eligen entre «mis conjuntos» con una lista nativa, donde la cantidad sí crece (sección 5). Todo lo demás se queda como está. |
| ¿Hay selects de mes o de año? | **No.** Lo más parecido son «Este mes» y «Mes pasado» en la descarga de la Agenda (una lista de 4 opciones fijas) y los campos de fecha. |

---

## 2. Qué dicen las guías de diseño

Consultadas el 2026-12-06. Ninguna da una regla única: cada una pone la raya en un número distinto, y por eso la regla de la sección 4 es una decisión del equipo apoyada en ellas, no una copia de una sola.

- **Pocas opciones, mejor visibles que escondidas.** Cuando hay pocas opciones, las guías prefieren botones de radio a una lista desplegable: el [Design System del Parlamento del Reino Unido](https://designsystem.parliament.uk/forms/select/) dice que no se use la lista si se pueden usar radios. La raya cambia según la guía: menos de 4 opciones ([sistema del SIS](https://design.sis.gov.uk/components/select)), menos de 7 (USWDS), 6 (Material Design) o 3 (Carbon), según lo que recoge [Nielsen Norman Group](https://www.nngroup.com/articles/dropdown-list/).
- **Nielsen Norman Group** pide usar las listas desplegables con moderación: bien usadas ayudan, mal usadas hacen más daño que las alternativas ([artículo](https://www.nngroup.com/articles/drop-down-menus/)).
- **Pestañas que no caben.** No hay acuerdo en qué hacer. [Adobe Spectrum](https://spectrum.adobe.com/page/tabs) acepta dos salidas: dejar que las pestañas se deslicen hacia un lado, o pasarlas todas a un selector, y pide no cortar los nombres para que quepan. **Material Design usa pestañas deslizables** (su [guía anterior](https://m2.material.io/go/design-tabs) limita a cuatro las pestañas fijas), no un selector; el selector es la salida que Apple describe como alternativa. El selector de «mis conjuntos» del issue #775 sigue la salida de Adobe Spectrum.
- **Accesibilidad al cambiar de pestañas a selector.** Adobe tuvo que corregir que el panel apuntara a una pestaña que ya no existía y que el selector no quedara dentro de la lista de pestañas. En VerdeApp esto no ocurre: `SelectorConjunto` dibuja o la lista de pestañas o el botón, nunca los dos, y ninguna de sus pantallas enlaza un panel con sus pestañas de conjunto (no se les pasa `idBase`).

**Límite:** no se pudo abrir la guía actual de Material 3 sobre pestañas y menús; lo de Material sale de su guía anterior (M2) y de resúmenes de terceros. Antes de citarla como estándar del proyecto conviene revisar m3.material.io.

---

## 3. Inventario de `fe/src`

Se revisó el código real (no la documentación). «Fija» quiere decir que la cantidad no crece sola.

### 3.1 Localidad — 20 opciones, fija

La lista de localidades de Bogotá (20). Es una lista nativa en todos los sitios:

| Dónde | Archivo |
| --- | --- |
| Registro (residente y reciclador) | `pages/RegisterPage.tsx` |
| Asignar conjunto adicional (primero la localidad, luego el conjunto) | `components/AsignarConjuntoAdicionalForm.tsx` |
| Invitar Administrador de Conjunto | `components/InvitarAdminConjuntoForm.tsx` |
| Formulario de punto de acopio | `components/PuntoAcopioForm.tsx` |
| Directorio y Administración de puntos de acopio (filtro) | `pages/DirectorioPage.tsx`, `pages/AdminPuntosAcopioPage.tsx` |
| Filtro del panel del Administrador del Sistema | `pages/dashboards/AdminDashboard.tsx` |
| Calificaciones por conjunto y Enviar a conjuntos (educativo) | `components/educativo/CalificacionesPorConjunto.tsx`, `components/educativo/EnviarAConjuntosModal.tsx` |

### 3.2 «Mis conjuntos» elegidos con una lista nativa — crece

| Dónde | Archivo | Qué elige |
| --- | --- | --- |
| Auditoría del Reciclador | `components/AuditoriaConjuntoForm.tsx` (`auditoria-conjunto`) | El conjunto que está auditando, entre los que tiene autorizados. |
| Novedades enviadas (filtro) | `components/NovedadesEnviadas.tsx` (`novedad-conjunto`) | Filtrar por uno de sus conjuntos. |
| Crear un comunicado | `pages/AdminConjuntoComunicadosPage.tsx` (`comunicado-conjunto`) | El conjunto al que va el comunicado. |

### 3.3 Catálogo completo de conjuntos — miles, con buscador

`ConjuntoCombobox` (uno) y `ConjuntoComboboxMultiple` (varios), en Registro, Asignar conjunto adicional, Invitar Administrador de Conjunto, Novedades y el panel del Administrador del Sistema. Piden al servidor solo lo que se escribe. **Ya están bien.**

### 3.4 Listas fijas y chicas — 3 a 5 opciones

| Dónde | Opciones |
| --- | --- |
| Período de descarga de la Agenda | 4 (Todo, Este mes, Mes pasado, Personalizado) |
| Estado de los temas de la descarga de la Agenda | 3 |
| Tipo de comunicado | 5 |
| Tipo de unidad en el registro (torre, interior, bloque, casa) | 4 |
| Orden de las calificaciones | 3 |
| Período de Desempeño | 3 (4, 8 o 12 semanas) |

### 3.5 Categorías y temas educativos — pocas, crecen despacio

Categoría del módulo educativo (`CategoriaField`, `AdminContenidoEducativoPage`) y tema de la auditoría del Reciclador (`AuditoriaConjuntoForm`, `auditoria-tema`). Salen de las categorías que el Administrador del Sistema crea; hoy son pocas.

### 3.6 Pestañas (`Pestanas`) y selector de «mis conjuntos» (`SelectorConjunto`)

Las pestañas son para **cambiar de vista**, no para llenar un campo: Por tratar / Archivadas, vigencia de comunicados, pestañas del panel de Desempeño, del soporte técnico, de las solicitudes y del módulo educativo. Todas tienen 2 a 4 pestañas fijas. `SelectorConjunto` ya cubre Agenda, Desempeño, panel del Administrador de Conjunto y panel del Reciclador.

---

## 4. Regla recomendada

| Cuántas opciones | ¿Crece? | Control |
| --- | --- | --- |
| 2 a 5 | No | Lista nativa (`<select>`). Las guías de la sección 2 preferirían radios en un formulario, pero aquí se queda la lista: ya existe en todos los formularios, funciona bien con teclado y en el celular, y cambiar 7 listas por radios cuesta más de lo que mejora. |
| 6 a unas 20 | No | Lista nativa. En Localidad (20) escribir la primera letra salta a la opción, y en el celular el sistema abre su propio selector. |
| Más de unas 20 | Sí o no | Buscador (`ConjuntoCombobox`), que pide al servidor solo lo escrito. |
| «Mis conjuntos» (ya cargados en la pantalla) | Sí | Para **cambiar de vista**: `SelectorConjunto` (pestañas si caben, botón con lista si no; buscador desde 6). Para **llenar un campo de un formulario o un filtro**: ver la sección 5. |
| Cambiar de vista (no llenar un campo) | No | Pestañas (`Pestanas`), 2 a 4. |

En la app móvil la regla es la misma, con una diferencia: una lista nativa abre el selector del sistema del teléfono (buena opción, se deja), y la elección de «mis conjuntos» es siempre la hoja desde abajo (ya decidido en el issue #775).

---

## 5. Decisión por lugar

| Lugar | Decisión | Motivo |
| --- | --- | --- |
| Localidad (todos los sitios de 3.1) | **Se queda** | 20 opciones fijas; la lista nativa sirve. |
| Catálogo de conjuntos (3.3) | **Se queda** | Ya usa buscador con el servidor. |
| Listas fijas y chicas (3.4) | **Se queda** | La cantidad no crece. Radios serían una mejora posible, no necesaria. |
| Categorías y temas educativos (3.5) | **Se queda** | Pocas hoy. Se revisa si pasan de unas 20. |
| Pestañas (3.6) | **Se queda** | Son de 2 a 4 y fijas. |
| «Mis conjuntos» en Auditoría, Novedades enviadas y Comunicados (3.2) | **Cambia** | Un Reciclador o un Administrador puede tener muchos conjuntos y una lista nativa larga, sin buscador, es lenta de recorrer. |

**Cómo cambia (3.2).** Estos tres no son «cambiar de vista», son un **campo** o un **filtro**. Por eso no llevan pestañas: se les da un botón con el conjunto actual que abre la lista con buscador (la misma que ya existe dentro de `SelectorConjunto` desde 6 conjuntos). Con pocos conjuntos (menos de 6) la lista se ve sin buscador. Con un solo conjunto no se muestra la lista y el nombre queda escrito.

**Lo que no se probó:** el comportamiento con teclado, a 375 px y con lector de pantalla se tomó de lo que hace cada control (la lista nativa es la del navegador; `ConjuntoCombobox` y `SelectorConjunto` tienen pruebas automáticas de teclado). No se hizo una revisión manual con lector de pantalla de las 31 listas.

---

## 6. Issue de implementación que nace de este documento

| # | Título propuesto | Qué incluye | Tamaño |
| --- | --- | --- | --- |
| 1 | Usar una lista con buscador para elegir entre «mis conjuntos» en Auditoría, Novedades enviadas y Comunicados | Sacar del `SelectorConjunto` la parte «botón + lista con buscador» como pieza reutilizable que no dependa del ancho; usarla en los tres formularios; pruebas de los tres; ajustar `restricciones.md` con la regla de la sección 4. | M |

El mismo issue puede aprovechar para corregir un comentario de `SelectorConjunto.tsx` que dice que «Material y Adobe Spectrum» siguen esta regla: solo Adobe Spectrum la documenta (sección 2).

---

## 7. Qué queda para el futuro

- Revisar si Categoría y Tema educativo necesitan buscador cuando pasen de unas 20.
- Revisar con lector de pantalla las listas nativas en un celular real.
- Si el equipo quiere seguir al pie de la letra las guías, cambiar las listas de 2 a 5 opciones fijas por radios es una mejora posible (issue aparte, sin urgencia).

---

## 8. Decisiones tomadas (resumen)

1. Las listas nativas se quedan para 2 a unas 20 opciones fijas, incluida Localidad.
2. Más de unas 20 opciones, o que crecen, usan buscador.
3. Cambiar de vista se hace con pestañas (2 a 4) o, para «mis conjuntos», con `SelectorConjunto`.
4. Solo cambian las 3 listas de «mis conjuntos» de Auditoría, Novedades enviadas y Comunicados: botón con lista y buscador.
5. Un solo issue de implementación nace de esta investigación.
