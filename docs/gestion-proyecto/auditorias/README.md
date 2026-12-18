# Auditorías

Una auditoría **revisa la app de forma sistemática contra un criterio** (contraste de color, adaptación a pantallas, seguridad de las dependencias…) y deja registrado qué se revisó, qué no cumplía y qué se corrigió.

Un archivo nuevo se llama `auditoria-<tema>.md`. Las partes de la auditoría de RNF-003 (usabilidad y adaptabilidad) van numeradas, de la 1 a la 6.

| Documento | De qué trata |
| --- | --- |
| [auditoria-coherencia-temas.md](auditoria-coherencia-temas.md) | Si cada color cumple el mismo papel en el tema claro y en el oscuro y el contraste cumple WCAG AA en ambos (issue #503). |
| [auditoria-contraste-paleta-nueva.md](auditoria-contraste-paleta-nueva.md) | Medición del contraste de color después del cambio de identidad visual (paleta nueva, tokens `night-*`). |
| [auditoria-dependencias.md](auditoria-dependencias.md) | Auditoría de seguridad de las dependencias del backend y del frontend. |
| [auditoria-indicadores-de-carga.md](auditoria-indicadores-de-carga.md) | Revisión de las pantallas y acciones que hablan con el servidor: cada una que puede tardar más de 500 ms muestra que está cargando (RNF-004.3). |
| [auditoria-rnf-003-contraste-responsive.md](auditoria-rnf-003-contraste-responsive.md) | RNF-003, parte 1: contraste de color y adaptación a pantallas pequeñas. |
| [auditoria-rnf-003-contraste-dashboards.md](auditoria-rnf-003-contraste-dashboards.md) | RNF-003, parte 2: contraste en los tres paneles que quedaron pendientes. |
| [auditoria-rnf-003-contraste-paginas-restantes.md](auditoria-rnf-003-contraste-paginas-restantes.md) | RNF-003, parte 3: contraste en las páginas restantes. |
| [auditoria-rnf-003-vista-escritorio.md](auditoria-rnf-003-vista-escritorio.md) | RNF-003, parte 4: revisión a 1280x800 (escritorio). |
| [auditoria-rnf-003-tablet.md](auditoria-rnf-003-tablet.md) | RNF-003.1, parte 5: revisión a 768x1024 (tableta). |
| [auditoria-rnf-003-cross-browser.md](auditoria-rnf-003-cross-browser.md) | RNF-003.2, parte 6: compatibilidad con Chrome, Firefox y Edge. |
| [auditoria-rnf-003-adaptacion-octubre-2026.md](auditoria-rnf-003-adaptacion-octubre-2026.md) | RNF-003.1 y 003.3: cómo se ve y se usa en celular, tableta y escritorio pequeño, en los cuatro roles (octubre 2026). |
| [auditoria-rnf-003-barrido-pantallas-medianas.md](auditoria-rnf-003-barrido-pantallas-medianas.md) | RNF-003.1: ventana entre 640 y 1100 px, en los cuatro roles y las páginas públicas (noviembre 2026). |
| [barrido-elementos-clicables.md](barrido-elementos-clicables.md) | Si una persona que no conoce la app puede señalar qué se toca en cada pantalla (issue #501). |
