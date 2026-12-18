# Investigación — Librerías de gráficas y de Markdown para la app móvil

**Issue:** #768 · **Fecha:** 2026-12-04 · **Estado:** decidido con el equipo. Es una investigación: no agrega ninguna dependencia ni construye pantallas. Las dependencias y los componentes se hacen en los issues de implementación de la sección 6, que se crean cuando terminen todos los issues de documentación (#763 a #768).

---

## 1. Pregunta y respuesta corta

| Pregunta | Respuesta |
| --- | --- |
| ¿Qué librería de gráficas usa la app móvil? | **Ninguna librería de gráficas.** Se usa `react-native-svg` (la versión que Expo SDK 58 valida, 15.16.0) y la gráfica de barras apiladas se dibuja con rectángulos y textos propios. |
| ¿Qué librería muestra el Markdown? | **`@ronradtke/react-native-markdown-display` 9.0.3**, con tres reglas de seguridad iguales a las de la web. |
| ¿Se agregó algo al proyecto? | No. Este documento solo decide. |

---

## 2. Qué hace hoy la web

### 2.1 Gráficas

- La web usa `recharts` 3.11.1 y **solo en un componente**: `fe/src/components/desempeno/GraficaDesempenoSemanal.tsx`.
- Es **una gráfica de barras apiladas por semana** (Bueno, Regular, Malo). Cada tramo lleva su número escrito dentro; tocar el rótulo de una semana la selecciona (rayita encima y negrita); en celular se desliza hacia un lado y abre al final, donde está la semana en curso.
- Es accesible (RNF-005): el rótulo de cada semana es un botón con su descripción completa, el color nunca es la única señal y no tiene animación.
- Dato de entrada: `SemanaDesempeno[]` (lunes de la semana y cantidades `bueno`, `regular`, `malo`) de `GET /api/v1/auditorias-conjunto/...` (ver `fe/src/lib/auditoriaConjuntoApi.ts`).
- **Límite de lo revisado:** solo se revisó ese componente. No se revisaron a fondo las pestañas «Todas» y «Por tema» del desempeño; si necesitaran otro tipo de gráfica, se reevalúa esta decisión (sección 7).

### 2.2 Markdown

- La web usa `react-markdown` 10.1.0. El estilo de cada elemento está en `fe/src/config/contenidoEducativoMarkdown.tsx`: subtítulos (`#`, `##`, `###`), párrafos, listas, negrita y enlaces.
- **Las imágenes escritas dentro del Markdown no se dibujan** (`img: () => null`): una imagen de otro sitio haría que el aparato del usuario pida esa dirección sin que nadie la haya revisado, y sirve para rastrearlo. Las imágenes propias de la lección las dibuja otra pieza (`MuroLeccion`) y solo acepta `/uploads/adjuntos/...` (`imagenPropiaSegura`).
- Los enlaces: uno que empieza con `/` es de la propia aplicación y se abre sin recargar; cualquier otro se abre en una pestaña nueva. Los adjuntos pasan por `enlaceAdjuntoSeguro` (solo `/uploads/...` sin `..` ni `%2e` o `%2f`, o `https://`), con las mismas reglas que `validar_enlace_adjunto` del backend.

### 2.3 Qué hay en la app móvil

- `mobile/package.json` no tiene librería de gráficas, de Markdown ni `react-native-svg`.
- `mobile/src/api/archivos.ts` solo trae `urlDeArchivo()`; no existen todavía `enlaceAdjuntoSeguro` ni `imagenPropiaSegura`.
- `mobile/app.json` tiene `reactCompiler: true`. `expo-web-browser` ya está instalado.

---

## 3. Gráficas: alternativas comparadas

Datos consultados el 2026-12-04 (npm y `expo/bundledNativeModules.json` de Expo 58).

| Opción | Qué es | A favor | En contra |
| --- | --- | --- | --- |
| **A. `react-native-svg` + barras propias** (elegida) | Solo la librería de dibujo; los rectángulos y números los escribe el equipo. | Versión validada por Expo (15.16.0, sin peer dependencies que instalar). Una sola dependencia. Se parece al código de la web, que ya dibuja los tramos como rectángulos. Control total de números dentro del tramo, selección, accesibilidad y modo oscuro. | Hay que escribir unas 60 líneas propias y su prueba. |
| **B. `victory-native` 44.0.0** | Librería completa de gráficas. | Muchos tipos de gráfica. | Exige Skia (unos 10 MB), Reanimated y Gesture Handler en versiones atadas entre sí. Los números dentro del tramo, la selección y los botones accesibles igual hay que personalizarlos. Es mucho para una sola gráfica. |
| **C. `react-native-gifted-charts` 1.4.83** | Gráficas listas sobre SVG. | Trae barras apiladas. | Pide también `expo-linear-gradient`. Cuesta personalizar el número dentro de cada tramo y la selección por semana. |
| `react-native-chart-kit` 7.0.4 | Gráficas simples sobre SVG. | — | Descartada: no tiene barras apiladas con etiquetas propias. |

**Por qué la A:** hoy hay una sola gráfica. Una librería completa sumaría peso, dependencias nativas y riesgo de versiones para una función que se resuelve con rectángulos. El código de la web es la guía de la implementación.

**Qué haría falta para reevaluar:** que el equipo pida otros tipos de gráfica (líneas, tortas, animaciones). En ese caso la B es la candidata.

### 3.1 Cómo se dibuja (para el issue de implementación)

- Componente `GraficaDesempenoSemanal` en `mobile/`, con la misma entrada que la web (`SemanaDesempeno[]`, la semana seleccionada y `onSeleccionar`).
- Una barra apilada por semana, con el número dentro de cada tramo (si el tramo es alto para que quepa) y colores y textos de `useTheme()`, nunca colores sueltos.
- Cada rótulo de semana es un botón con `accessibilityRole="button"`, `accessibilityLabel` con la descripción completa y `accessibilityState={{ selected }}`.
- Se desliza hacia un lado y abre en la semana en curso, como la web; con la leyenda de niveles con ícono y nombre.
- Si no hay semanas: estado vacío de #763.

---

## 4. Markdown: alternativas comparadas

| Opción | Qué es | A favor | En contra |
| --- | --- | --- | --- |
| **1. `@ronradtke/react-native-markdown-display` 9.0.3** (elegida) | Continuación de `react-native-markdown-display`, publicada en 2026-06. Usa `markdown-it` 14. | JavaScript puro. Permite reemplazar la forma de dibujar cada elemento (imágenes, enlaces, títulos), que es lo que exigen las reglas de seguridad. `pnpm audit` dio **0 vulnerabilidades** en una instalación de prueba descartable. | La mantiene una sola persona. Arrastra dependencias que no se usarán (íconos y resaltado de código, unos 4 MB en disco en la prueba). |
| **2. `react-native-enriched-markdown` 1.2.0** | Librería nueva de Software Mansion con texto nativo. | Moderna y rápida. | Código nativo de 5,6 MB y pide `katex`. No se verificó si funciona en Expo Go ni con el compilador de React; habría que probarla antes de aceptarla. |
| **3. `react-native-markdown-display` 7.0.2** | La original. | Pocas dependencias. | Sin cambios desde 2023 y usa `markdown-it` 10, una versión vieja que probablemente haría fallar `pnpm audit`. |

**Por qué la 1:** es la única que cumple a la vez que está al día, no necesita código nativo propio y deja personalizar cada elemento. Si resultara incompatible con React 19.3 o React Native 0.88 al instalarla, el plan de respaldo es dibujar el Markdown con `markdown-it` y componentes propios (el parser ya es una dependencia suya).

### 4.1 Las tres reglas de seguridad

Son las mismas de la web, aplicadas con las reglas de dibujo de la librería:

1. **Las imágenes escritas dentro del Markdown no se dibujan.** Las imágenes de la lección las dibuja la app aparte, y solo si pasan `imagenPropiaSegura` (`/uploads/adjuntos/...`).
2. **Un enlace `https://` o de `/uploads/` (que pase `enlaceAdjuntoSeguro`) se abre en el navegador interno** con `expo-web-browser`, que ya está instalado.
3. **Un enlace que empieza con `/` (y no con `//`) navega a esa pantalla de la app** con Expo Router. **Cualquier otro enlace no se muestra como enlace**, solo como texto. Es más estricto que la web, que abre cualquier enlace en una pestaña nueva.

Estilo de los elementos: títulos `#` y `##` con el mismo estilo de subtítulo, `###` menor, párrafos, listas con viñeta y numeradas, negrita y enlaces, con los tamaños y colores de `useTheme()` (modo claro y oscuro) y letra que respete el tamaño del sistema.

---

## 5. Costo de las dependencias

| Dependencia | Versión | Resultado de la prueba (2026-12-04) |
| --- | --- | --- |
| `react-native-svg` | 15.16.0 (la que valida Expo 58) | Instala sin peers extra. **Actualización 2026-12-13 (issue #789):** al instalarla dentro de `mobile/`, `pnpm audit` reportó 3 alertas moderadas de `css-what` 6.2.2 (la trae `css-select`, que usa `react-native-svg` solo para leer estilos CSS de un SVG). Se resolvió con una tercera regla `overrides` en `mobile/pnpm-workspace.yaml` (`css-what@<8.1.0: 8.1.0`); con ella `pnpm audit` da 0, Jest y `expo export` siguen pasando. |
| `@ronradtke/react-native-markdown-display` | 9.0.3 | Instala en un proyecto descartable con `react 19.3.0` y `react-native 0.88.1`; **`pnpm audit`: «No known vulnerabilities found»**. |

La prueba fue solo de instalación y auditoría, en un proyecto temporal fuera del repositorio. **Falta** probar que la librería de Markdown se dibuje bien con Expo y con el compilador de React activado; es el primer paso de su issue de implementación, junto con `pnpm audit` dentro de `mobile/`.

---

## 6. Issues de implementación que nacen de este documento

No se crean todavía: se crean cuando terminen todos los issues de documentación (#763 a #768).

| # | Issue | Tamaño | Depende de |
| --- | --- | --- | --- |
| 1 | Gráfica de barras apiladas del desempeño (`react-native-svg`, selección por semana y accesibilidad) | M | #763 |
| 2 | Enlaces e imágenes seguros en la app (`enlaceAdjuntoSeguro` e `imagenPropiaSegura`, con las mismas pruebas que la web) | S | — |
| 3 | Componente de Markdown con las tres reglas de seguridad (`@ronradtke/react-native-markdown-display`) y prueba de que funciona con Expo | M | 2 |

Los usan: el issue 1, las pantallas de Desempeño del Residente (#764) y del Administrador de Conjunto (#766); el issue 3, la lección del Residente (#764) y el contenido educativo del Administrador del Sistema (#767).

---

## 7. Qué queda para el futuro

- Si el equipo pide más tipos de gráfica, reevaluar `victory-native`.
- Si el contenido educativo se rediseña con más formato que texto (los profesores pidieron lecciones que no sean solo texto), revisar esta decisión de Markdown.
- Si `@ronradtke/react-native-markdown-display` deja de mantenerse, el respaldo es un dibujador propio sobre `markdown-it`.

---

## 8. Decisiones tomadas (resumen)

1. Gráficas: `react-native-svg` y barras dibujadas por nosotros; sin librería de gráficas. Se reevalúa si aparecen más tipos de gráfica.
2. Markdown: `@ronradtke/react-native-markdown-display` 9.0.3.
3. Seguridad del Markdown: imágenes del texto no se dibujan, enlaces seguros se abren en el navegador interno, enlaces internos navegan en la app y el resto queda como texto.
4. Las dependencias se agregan en sus issues de implementación, con versión exacta y `pnpm audit`; este documento no cambia el proyecto.
5. Los issues de implementación se crean al terminar la documentación (#763 a #768).
