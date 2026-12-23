# RNF-003 — Usabilidad y Adaptabilidad

---

## Identificación

| Campo             | Valor                                                  |
| ----------------- | ------------------------------------------------------ |
| **ID** | RNF-003                                                |
| **Nombre** | Usabilidad y Adaptabilidad                             |
| **Categoría** | UX / UI (Experiencia e Interfaz de Usuario)            |
| **Prioridad** | Alta                                                   |
| **Estado** | Implementado (003.4 pendiente)                         |

---

## Requisitos

### RNF-003.1 — Diseño Responsivo (Mobile-First)
El sistema debe contar con un diseño responsivo que garantice la correcta visualización y operatividad en dispositivos móviles (smartphones, tablets) y de escritorio (laptops, PCs). Dada la naturaleza del rol 'Reciclador', la interfaz debe priorizar la experiencia en pantallas pequeñas.

### RNF-003.2 — Compatibilidad de Navegadores
El frontend debe ejecutarse sin errores de renderizado o funcionalidad en las versiones recientes de los navegadores web modernos, soportando explícitamente:
- Google Chrome
- Mozilla Firefox
- Microsoft Edge

### RNF-003.3 — Accesibilidad Básica
La interfaz (construida en React) debe utilizar un contraste de colores adecuado, tamaños de letra legibles en móviles y botones de acción con áreas táctiles suficientemente grandes para evitar toques accidentales.

### RNF-003.4 — Aplicación móvil nativa
El sistema debe poder usarse desde la web y también desde una aplicación móvil nativa (Android e iPhone), con la misma cuenta, el mismo backend y los mismos datos. La aplicación tendrá pantallas para los **cuatro roles**; se construyen primero las de **Residente** y **Reciclador**, y después las de Administrador de Conjunto y Administrador del Sistema (el orden es de construcción, no de exclusión). La navegación común está en `docs/gestion-proyecto/prototipos/prototipo-navegacion-base-movil.md`. Se construye con React Native sobre Expo, vive en la carpeta `mobile/` de este repositorio y no copia el backend.

> **Estado de 003.4 (2026-12-01): Pendiente.** Es un requisito, no una funcionalidad ya disponible. Hecho hasta ahora: el proyecto de Expo (SDK 58) en la carpeta `mobile/`, con una sola pantalla provisional, y la entrega de tokens en el cuerpo de `login` y `refresh` para la app (ver RNF-001.9). Falta el proyecto de la app, sus pantallas y las notificaciones push.

> **Estado real (2026-08-28)**: **Implementado y verificado**, con auditoría propia documentada en `docs/gestion-proyecto/auditorias/auditoria-rnf-003-*.md` (6 archivos, 2026-08-24/25): contraste corregido en dashboards y páginas restantes (003.3), responsive verificado en tablet sin problemas de overflow (003.1), y verificado en escritorio (1280px) + cross-browser (Chrome/Edge/Firefox) sin problemas (003.2). El propio cierre de esa auditoría dice textualmente: *"Con esto, RNF-003 queda completamente verificado (contraste + responsive + cross-browser)."* Solo queda un detalle cosmético menor sin confirmar en el footer de `AuthLayout`, no bloqueante.

> **Re-auditoría de adaptación a celular y tableta (2026-10-19)**: la verificación de agosto no había revisado el celular en las pantallas con sesión (solo las públicas y el panel del Administrador del Sistema), y después se agregaron pantallas. Se revisaron los 4 roles y las páginas públicas en 375x812, 768x1024 y 1024x768 (`docs/gestion-proyecto/auditorias/auditoria-rnf-003-adaptacion-octubre-2026.md`). Se encontraron y corrigieron: el menú lateral abierto en celular (ocupaba hasta el 75% de la pantalla y no se cerraba al navegar), etiquetas partidas y una pestaña y un buscador cortados en el panel del Administrador del Sistema, el título cortado del panel del Administrador de Conjunto, nombres cortados con "…", el doble margen lateral en celular y los controles de menos de 36 px (ahora con un área táctil de 44 px en celular, 003.3). 003.1 y 003.3 quedan **verificados en esos tamaños**, salvo los modales del Reciclador con datos reales, que quedan pendientes, y sin prueba en un celular real (se usó emulación).

> **Pantallas grandes y televisor 4K (2026-10-28)**: en la feria el televisor 4K mostraba el contenido en una columna angosta y con letra de computador, y no se leía desde lejos. El tamaño base de la letra ahora crece con el ancho de la pantalla (16 px hasta 1536 px, 20 px a 1920 px, 40 px a 3840 px), se subió un paso el tope de ancho de las páginas desde `2xl` y los tamaños fijos en px pasaron a `rem`. Probado en emulación a 375, 1280, 1920 y 3840 px; celular y laptop quedan igual que antes. **Después se probó en un televisor 4K real (el de la feria) y se vio bien**; no se anotaron la resolución ni la escala usadas. Refuerza 003.1 y 003.3.

> **Ancho de las páginas (2026-11-03)**: las páginas ya no tienen cada una su propio ancho. Hay tres (`normal`, `lectura` y `formulario`, en `fe/src/config/anchoPagina.ts`) y el margen lateral lo pone solo el `AppShell`; antes los cuatro paneles sumaban relleno propio y se veían más angostos que el resto. Como todo está en `rem`, los tres anchos escalan solos en un televisor 4K. Ver `docs/gestion-proyecto/decisiones/decision-ancho-de-paginas.md`. Refuerza 003.1 y 003.3.

> **Barrido de pantallas medianas (2026-11-03, issue #602)**: las auditorías anteriores midieron 375, 768, 1024 y 1280 px, antes de los rediseños de los paneles. Se midieron las páginas de los 4 roles y las públicas con la ventana en 375, 640, 768, 900, 1024, 1100 y 1280 px, en español y en inglés (`docs/gestion-proyecto/auditorias/auditoria-rnf-003-barrido-pantallas-medianas.md`). Se corrigieron: un scroll horizontal de hasta 377 px en el panel del Admin del Sistema (causado por el texto oculto de la última columna de las tablas, arreglado para todas con `th, td { position: relative }`), el botón "Nuevo punto de acopio" partido en 3 líneas, los avisos del Reciclador en 2 columnas muy angostas, un ícono encogido en las notificaciones y las pestañas del Directorio que se salían de su tarjeta a 375 px. Sin prueba en dispositivos reales (emulación). Refuerza 003.1.

> **Elementos clicables (2026-10-22, issue #501)**: la auditoría de accesibilidad no había revisado si lo que se puede tocar se reconoce sin pasar el mouse (en celular no hay mouse). Se revisaron los 260 elementos clicables del frontend (lista en `docs/gestion-proyecto/auditorias/barrido-elementos-clicables.md`) y se corrigieron los que no cumplían: enlaces de texto que solo cambiaban de color (ahora llevan subrayado siempre, clase `link-text`), botones de acción con fondo suave y sin borde que se leían como etiquetas, botones de solo ícono sin pista visible (ahora `title`), fotos clicables sin indicio (insignia siempre visible) y un foco con teclado casi invisible en el componente `Button` (anillo al 20% de opacidad). La regla quedó escrita en `docs/requisitos/restricciones.md` y la comprueba una prueba automática (`elementosClicables.test.ts`). Refuerza 003.3 (accesibilidad básica) y RNF-005.

> **Coherencia entre tema claro y oscuro (2026-10-22, issue #503)**: las auditorías de contraste anteriores midieron el texto, pero no compararon los dos temas ni midieron los bordes. Se midió el contraste real (script en el navegador) en los 4 roles y las páginas públicas, en los dos temas (`docs/gestion-proyecto/auditorias/auditoria-coherencia-temas.md`). Se corrigieron: el selector de idioma (4.19:1 y 3.7:1), un aviso del Directorio, un título de cookies (2.4:1), el botón peligroso en oscuro (3.81:1), trece `text-gray-400` sin pareja, el botón de tema de la barra del Landing, la escala de grises del modo claro (`gray-200` estaba más clara que `gray-100`) y el borde de los campos de formulario (1.13–1.47:1 en claro y 1.32–1.36:1 en oscuro, ahora 3.4:1 y 4.1:1, WCAG 1.4.11) con los tokens nuevos `edge` y `night-edge`. La tabla de equivalencias claro/oscuro quedó en `docs/requisitos/restricciones.md` y la protege una prueba automática (`coloresTemas.test.ts`). Refuerza 003.3. Tras revisar esa primera versión con el equipo se rediseñó el tema oscuro (capas casi neutras con borde visible, el menta como único acento, avisos translúcidos y los 4 roles con el mismo acento; segunda parte de la auditoría). La tarjeta contra la página sigue en 1.20:1, porque separar más las capas cambiaría la identidad visual.

> **Re-auditoría de contraste (2026-09-27)**: la identidad visual cambió después de esa auditoría (paleta "Páramo Fresco" / "Bosque Andino", tokens `night-*` del modo oscuro, colores por rol), así que el contraste se volvió a medir: `docs/gestion-proyecto/auditorias/auditoria-contraste-paleta-nueva.md`. La paleta nueva pasa WCAG AA en todos sus pares (texto, enlaces, botones, mensajes, badges de rol, sidebar y hero). Los grises de Tailwind que aparecieron con bajo contraste (`text-gray-400` en texto, la pareja invertida `text-gray-400 dark:text-gray-500`, y el antetítulo y los números de "Nuestros pilares") **se corrigieron el mismo día** (sección "Corrección" de esa auditoría). 003.3 queda **implementado y verificado** con la paleta nueva.