# HU-046 — Admin de Conjunto lleva la agenda de temas para el comité

<!--
  ¿Qué? Historia de usuario de la agenda interna del conjunto (RQF-020),
        que ya existía en código (commit 513c76d) sin documentarse.
  ¿Para qué? Escribir desde el punto de vista del Admin de Conjunto qué
             debe poder hacer y qué debe pasar en cada caso.
  ¿Impacto? Issue #368.
-->

---

## Identificación

| Campo             | Valor                                                    |
| ------------------ | --------------------------------------------------------- |
| **ID**             | HU-046                                                      |
| **Título**         | Admin de Conjunto lleva la agenda de temas para el comité   |
| **Módulo**         | Administración / Conjuntos                                   |
| **Prioridad**      | Baja                                                          |
| **Estado**         | Implementada                                                  |
| **RF asociados**   | RQF-020                                                      |

---

## Historia

**Como** Administrador de Conjunto,
**quiero** anotar los temas que me piden en el conjunto (con una foto si hace falta) y archivarlos cuando se resuelven,
**para** no olvidar nada y llevarlos organizados a la reunión del comité.

---

## Criterios de aceptación

### CA-046.1 — Agregar un tema

- **Dado que** administro un conjunto,
- **cuando** abro la opción "Agenda" del menú, elijo el conjunto con el selector de conjunto compartido (si administro más de uno; pestañas si sus nombres caben, un botón con lista si no; issue #775), escribo un tema (máximo 1000 caracteres) y lo guardo,
- **entonces** el tema aparece como una nota en "Por tratar", en estado **Pendiente**. La foto de soporte es opcional.

> **App móvil (issue #940, 2026-12-24):** al tocar un tema se abre una hoja inferior sobre la lista, con el conjunto, la fecha, el texto completo, la foto y, en una fila, «Archivar» (o «Volver a por tratar») y «Eliminar tema». La tarjeta de un tema con foto dice «Con foto».

> **App móvil (issue #941, 2026-12-24):** el tema nuevo se escribe en una tarjeta con la foto, con «Cancelar» y «Guardar tema» fijos abajo. «Guardar tema» está apagado sin texto. Salir con algo escrito pregunta «¿Descartar los cambios?».

### CA-046.2 — La agenda es privada

- **Dado que** agregué temas a la agenda de mi conjunto,
- **cuando** otro usuario usa la app (residente, reciclador, otro Admin de Conjunto o el Administrador del Sistema),
- **entonces** nadie más ve esos temas ni recibe notificaciones por ellos.

### CA-046.3 — Archivar un tema resuelto o devolverlo a Por tratar

- **Dado que** un tema ya se resolvió en el comité,
- **cuando** presiono "Archivar",
- **entonces** el tema sale de "Por tratar" y pasa a la vista "Archivadas", con su fecha de archivado; la pantalla me ofrece "Deshacer". Desde "Archivadas", "Volver a por tratar" lo devuelve a la lista.

### CA-046.4 — Eliminar un tema

- **Dado que** ya no quiero un tema ni como historial,
- **cuando** presiono "Eliminar tema" (en "Por tratar" o en "Archivadas"),
- **entonces** el sistema me pide confirmar y, si confirmo, el tema se borra para siempre.

### CA-046.7 — Historial de archivadas

- **Dado que** archivé temas de un conjunto,
- **cuando** abro la vista "Archivadas",
- **entonces** veo el historial de ese conjunto, el último archivado primero, de a 10 por página, con el total en el contador. Cada conjunto tiene su propio historial.

### CA-046.5 — Solo mis conjuntos

- **Dado que** no administro un conjunto,
- **cuando** intento ver o modificar su agenda (por ejemplo, llamando la API directamente),
- **entonces** el sistema responde 403 y no muestra ni cambia nada.

### CA-046.6 — Agenda vacía

- **Dado que** el conjunto todavía no tiene temas,
- **cuando** abro la agenda,
- **entonces** veo el mensaje "Todavía no hay temas por tratar en este conjunto." (y, en "Archivadas", "Todavía no has archivado ningún tema en este conjunto.")
