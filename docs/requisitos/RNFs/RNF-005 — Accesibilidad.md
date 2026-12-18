# RNF-005 — Accesibilidad

<!--
  ¿Qué? Este archivo antes se llamaba "Motor Base de Datos" y solo listaba qué
        tecnología usábamos (PostgreSQL, SQLAlchemy, Alembic) — eso no es un
        requisito no funcional real, es una restricción técnica, y ya vive
        documentada en docs/requisitos/restricciones.md. Se reemplaza por una
        categoría real de calidad que el repositorio de referencia sí exige y
        que a nosotros nos faltaba: Accesibilidad.
  ¿Para qué? Que la aplicación sea usable por personas con distintas
             capacidades (visión reducida, uso solo de teclado, lectores de
             pantalla) — no es un "extra", es parte de que el producto sirva
             para toda la comunidad del conjunto residencial.
  ¿Impacto? Sin esto documentado, no hay un criterio claro de qué tan
            accesible debe ser cada pantalla nueva que se construya.
-->

---

## Identificación

| Campo         | Valor                     |
| ------------- | -------------------------- |
| **ID**        | RNF-005                     |
| **Nombre**    | Accesibilidad               |
| **Categoría** | Accesibilidad               |
| **Prioridad** | Media                        |
| **Estado**    | Implementado                  |

---

## Requisitos

### RNF-005.1 — Uso de atributos ARIA en componentes interactivos

Los componentes de formulario e interactivos deben incluir atributos ARIA correctos (`aria-invalid`, `aria-describedby`, `aria-hidden`, `aria-label`, `role`) para que la información de estado (errores, carga, iconos decorativos) sea comprensible para lectores de pantalla. Verificado: 25 archivos del frontend ya usan atributos `aria-*` (formularios de autenticación, indicador de fortaleza de contraseña, menú de navegación).

> **Re-auditoría (2026-09-08)**: la auditoría original (28 de agosto) cubrió el estado de la app hasta esa fecha — desde entonces se agregaron pantallas nuevas nunca revisadas contra este requisito. Se repitió la revisión manual y se encontraron/corrigieron 4 huecos reales: `aria-sort` faltante en columnas ordenables, un selector de modo sin `role="radiogroup"`, dos selectores de opción única sin `aria-checked`, y botones de colapsar/expandir sin `aria-expanded`. Detalle completo en `docs/conceptos/accesibilidad-aria-wcag.md` (sección "Re-auditoría").

### RNF-005.2 — No depender solo del color para transmitir información

Ningún estado del sistema (error, éxito, fortaleza de una contraseña) debe comunicarse únicamente mediante color. Debe acompañarse siempre de texto o un ícono (WCAG 1.4.1). Verificado en el indicador de fortaleza de contraseña, que combina color con una etiqueta de texto.

> **Estado real (2026-10-22, issue #487)**: **Corregido en el semáforo por semana.** La barra semanal anterior (`HistorialAuditoriasSemanal`, tres tramos de color sin texto ni ícono) incumplía este requisito y se retiró. La página "Desempeño" del Admin de Conjunto la reemplaza: cada tramo de la gráfica lleva su número, la leyenda trae color + ícono (carita) + nombre, cada semana es un botón con su descripción completa para lector de pantalla y "Ver como tabla" da los mismos números. Verificado en el navegador, en claro y oscuro, con teclado (Tab, Enter, Espacio) y en celular (375 px).

### RNF-005.3 — Estructura semántica de la página

El layout principal debe usar elementos HTML semánticos (`<nav>`, `<main>`, `<header>`) con `aria-label` donde el propósito no sea obvio por el contexto, para que la navegación por landmarks funcione con lectores de pantalla. Verificado en `AppShell.tsx`.

### RNF-005.4 — Contraste de color en modo claro y oscuro

Todo componente nuevo debe mantener un contraste de texto legible tanto en modo claro como en modo oscuro — no basta con que se vea bien en uno de los dos modos.

> **Estado real (2026-09-27)**: **Re-medido con la paleta nueva** — `docs/gestion-proyecto/auditorias/auditoria-contraste-paleta-nueva.md`. Todos los colores de la paleta (verdes, tokens `night-*`, colores por rol, hero) pasan AA en claro y oscuro. Los grises de Tailwind con bajo contraste que encontró esa auditoría (`text-gray-400` en texto y en botones de solo ícono, y la pareja invertida `text-gray-400 dark:text-gray-500`) se corrigieron el mismo día.

### RNF-005.5 — Navegación por teclado

Los formularios y modales deben poder usarse completamente sin mouse (tab, enter, escape).

> **Estado real (2026-08-28)**: **Verificado.** La auditoría dedicada ya se hizo — `docs/conceptos/accesibilidad-aria-wcag.md`. `Modal.tsx` ya tenía trampa de foco completa (Tab/Shift+Tab), cierre con Esc y restauración del foco al cerrar. La auditoría encontró y corrigió el único hueco real: las filas de notificación no leída solo respondían al clic del mouse — se les agregó `role="button"`, `tabIndex` y manejo de `Enter`/Espacio.

### RNF-005.6 — Respetar "reducir movimiento" en toda animación

Ninguna transición o animación de la interfaz (aparición de un Modal, una Alert, un mensaje de error, o cualquier otra que se agregue después) debe forzar movimiento a quien configuró `prefers-reduced-motion: reduce` en su sistema operativo — el contenido debe seguir apareciendo, solo que sin el movimiento/fundido, nunca invisible ni retrasado (WCAG 2.3.3).

> **Estado real (2026-09-08, issue #197)**: **Verificado.** Antes esto solo estaba implementado para el Hero del Landing (`.animate-hero-in`) y el `useScrollReveal` de sus tarjetas. Al agregar transiciones de entrada a `Modal.tsx`, `Alert.tsx` y el mensaje de error de `InputField.tsx` (que antes aparecían de golpe, sin ninguna transición), se generalizó el mismo patrón con 2 utilidades CSS nuevas y reutilizables — `.animate-fade-in` y `.animate-scale-in` (`fe/src/index.css`) — en vez de repetir la lógica de `prefers-reduced-motion` en cada componente por separado.

> **Actualización (2026-09-27)**: las animaciones de íconos agregadas con el mapa de íconos (`icon-draw`, `icon-hop`, `icon-shake`, `icon-ring`, `icon-nudge`, `icon-appear` en `fe/src/index.css`) siguen el mismo patrón: todas están dentro de `@media (prefers-reduced-motion: no-preference)`. Verificado en el navegador: con "reducir movimiento" activo, `animation-name` del ícono es `none`; sin esa preferencia, la animación corre.

> **Actualización (2026-10-22, issue #502)**: las animaciones de íconos pasaron de 5 a 3 (`icon-draw` para lo tocable, `icon-hop` e `icon-shake` para mensajes; se borraron `icon-ring` e `icon-nudge`). `icon-draw` ahora también se dispara al **enfocar con el teclado** (antes solo con el mouse), y con "reducir movimiento" las flechas de los acordeones dejan de girar. El `Spinner` sigue girando, a propósito: es un indicador de progreso, no un ícono animado. Regla en `docs/requisitos/restricciones.md` y prueba en `fe/src/__tests__/lib/animacionesIconos.test.ts`.
