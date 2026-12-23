# Investigación — Estilos de la app móvil: `StyleSheet` con tokens o NativeWind

<!--
  ¿Qué? Investigación previa al esqueleto de la app móvil: cómo se le da forma (colores, márgenes,
        tamaños) a las pantallas de `mobile/`: con `StyleSheet` y un archivo de tokens, o con NativeWind.
  ¿Para qué? Decidir ANTES de escribir la primera pantalla real, porque la forma de estilar se repite
             en todas las pantallas y cambiarla después obliga a reescribirlas.
  ¿Impacto? Sin esto, el esqueleto (colores, idiomas, login) tendría que elegir por intuición y,
            si NativeWind falla con nuestra versión de Expo, se descubriría con el código ya escrito.
-->

**Issue:** N/A
**Fecha:** 2026-12-01
**Rama:** `docs/investigacion-estilos-nativewind-o-stylesheet`

---

## Contexto

En la web (`fe/`) los estilos se escriben con **Tailwind**: clases de texto en cada elemento. Los colores no van sueltos: son **tokens** (nombres como `accent-600` o `night-card`) que se definen una sola vez en `fe/src/index.css`. Hoy ese archivo tiene 46 colores definidos como tokens y 106 archivos de `fe/src` usan el prefijo `dark:` para el modo oscuro.

La app móvil no tiene navegador, así que no existe CSS ni Tailwind: los estilos son objetos de JavaScript. `mobile/src/app/index.tsx` ya usa `StyleSheet.create`, que es lo que trae React Native. La regla del proyecto se mantiene: **nunca un color suelto, siempre un token**.

Esta investigación no instala nada ni escribe código de la app.

## Preguntas a responder

1. ¿Qué opciones hay para dar estilo en la app y cómo se definen los tokens y el modo oscuro en cada una?
2. ¿NativeWind funciona hoy con Expo SDK 58 y es apto para producción?
3. ¿Qué recomienda la propia Expo?
4. ¿Qué conviene a VerdeApp?

## Qué se investigó

- Documentación de NativeWind v5 (instalación y página principal) y el registro de npm (versiones y dependencias de `nativewind`, `react-native-css` y `tailwindcss`).
- Documentación de Expo sobre temas de color (`useColorScheme`) y la plantilla `default` del SDK 58, que es el código que Expo mismo recomienda como punto de partida.
- Estado del repo: `fe/src/index.css`, `fe/package.json` y `mobile/app.json`.

---

## Hallazgos

### 1. Las dos opciones, explicadas

**`StyleSheet` con tokens.** Los estilos se escriben en el mismo archivo de la pantalla, como un objeto con `StyleSheet.create({...})`. Los colores salen de un archivo compartido de tokens (por ejemplo `theme.ts`), que cumple el papel que hoy cumple `fe/src/index.css`. No se instala nada.

**NativeWind.** Una librería que permite escribir **clases tipo Tailwind** (`className="bg-accent-600 p-4"`) y por dentro las convierte en esos objetos. Se parece más a como se escribe `fe/`.

En las dos se pueden usar tokens. La diferencia es dónde y cómo se escriben, no si hay tokens.

### 2. Lo que dice la plantilla de Expo (SDK 58)

La plantilla `default` que genera `create-expo-app` trae:

- `src/constants/theme.ts`: un objeto `Colors` con dos paletas, `light` y `dark`, con nombres por función (`text`, `background`, `backgroundElement`, `textSecondary`).
- `src/hooks/use-theme.ts`: un hook `useTheme()` que mira el modo del teléfono con `useColorScheme` y devuelve la paleta que corresponde.
- Componentes `ThemedView` y `ThemedText` que usan ese hook.

Es decir, **el camino que Expo trae por defecto es `StyleSheet` + tokens + un hook**. El mismo archivo `theme.ts` comenta que "hay muchas otras maneras de estilar" y nombra a NativeWind, Tamagui y unistyles como alternativas.

### 3. Estado de NativeWind

| Dato | Valor | Fuente |
| --- | --- | --- |
| Versión estable (`latest` en npm) | **4.2.7** | Registro de npm |
| Versión nueva (`rc` en npm) | **5.0.0-rc.2**, candidata a lanzamiento | Registro de npm |
| Qué dice la documentación de la v5 | "pre-release... no está pensada para producción" y "la v4 sigue siendo la estable" | [Instalación v5](https://www.nativewind.dev/v5/getting-started/installation) |
| Con qué se probó la v5 | Expo **57**, React Native 0.86.3, React 19.2.3 | Misma página |
| Nuestro proyecto | Expo **58**, React Native 0.88.1, React 19.3.0 | `mobile/package.json` |
| Tailwind que usa la v5 | Tailwind **4** (igual que `fe/`, que usa 4.3.5) | Registro de npm y documentación |

Lo que esto significa:

- **La v5** usa el mismo Tailwind 4 que `fe/` y se parecería más a lo que ya conocemos, pero es una versión candidata, no recomendada para producción, y la documentación solo declara pruebas con Expo 57. **El SDK 58 no aparece mencionado** en las páginas que se leyeron.
- **La v4** es la estable, pero está pensada para Tailwind 3, no para el Tailwind 4 de `fe/`. Se comprobó que su dependencia acepta `tailwindcss >3.3.0`, pero **no se probó** que funcione con Tailwind 4 ni con el SDK 58.
- **Costo de configuración de la v5:** además de instalar `nativewind`, `react-native-css`, `tailwindcss`, `@tailwindcss/postcss`, `postcss` y `lightningcss`, hay que crear `postcss.config.mjs`, `global.css` y `metro.config.js`, importar el CSS en `_layout.tsx` y fijar `lightningcss` en la versión 1.30.1 (sin eso la documentación advierte de errores con `global.css`). La documentación también pide tratar las subidas de SDK de Expo por separado de la migración de estilos.
- La plantilla de Expo ya tiene activado `reactCompiler` en `mobile/app.json`. La documentación de NativeWind que se leyó **no menciona el React Compiler**; no se sabe si hay conflicto.

### 4. Modo oscuro con `StyleSheet`

La documentación de Expo indica usar el hook `useColorScheme` de React Native para leer el modo del teléfono. Hay un detalle que aplica a nuestro proyecto: con React Compiler activado, un componente puede no volver a dibujarse al cambiar el tema **si no llama a `useColorScheme()`**. Por eso los colores deben llegar a las pantallas **a través de un hook** (como `useTheme()`), nunca leyéndolos de un objeto suelto.

En `fe/` cada color oscuro se duplica con `dark:`. Con tokens por función, el cambio de modo se resuelve una sola vez dentro del hook: cada pantalla pide `theme.card` y recibe el valor claro u oscuro, sin repetir nada.

---

## Alternativas comparadas

| Alternativa | A favor | En contra | Decisión |
| --- | --- | --- | --- |
| **A. `StyleSheet` + archivo de tokens + hook `useTheme`** | Sin dependencias nuevas; es el camino que trae la plantilla de Expo; estable; funciona con SDK 58 y React Native 0.88 sin configuración extra | Más largo de escribir que Tailwind; se parece menos a `fe/` | **Recomendada** |
| **B. NativeWind v5 (candidata)** | Mismo Tailwind 4 y el mismo estilo de escritura de `fe/` | No apta para producción según su documentación; no probada con SDK 58; 6 dependencias nuevas y 3 archivos de configuración; riesgo con React Compiler sin verificar | Descartada por ahora |
| **C. NativeWind v4 (estable)** | Estable y apta para producción | Pensada para Tailwind 3, no para el 4 de `fe/`; tampoco probada con SDK 58 | Descartada |
| **D. Otras librerías** (Tamagui, unistyles) | Existen y la propia plantilla las nombra | No se evaluaron: agregarían una dependencia sin necesidad demostrada | Fuera de alcance |

## Recomendación

Empezar con **`StyleSheet` + tokens + un hook `useTheme()`**, copiando la estructura de la plantilla de Expo pero con los colores de VerdeApp.

Razones:
1. El proyecto va a **producción y a las tiendas**, y NativeWind v5 solo es candidata a lanzamiento y no se probó con el SDK 58.
2. No agrega dependencias ni configuración nueva.
3. Es el patrón que la propia Expo trae por defecto, así que tiene documentación y ejemplos.
4. La regla "nunca un color suelto" se cumple igual: todo sale de `theme.ts`.

Para que la transición desde `fe/` sea fácil, los tokens conservarían los nombres de la web (`accent`, `night`, etc.), con una paleta clara y una oscura.

NativeWind se puede reconsiderar cuando la v5 sea estable y su documentación declare soporte del SDK que usemos. Cambiar después es posible, pero implica reescribir los estilos de las pantallas ya hechas.

## Decisiones

1. **`StyleSheet` con tokens de diseño y un hook `useTheme()`.** Decidido el 2026-12-01. Razones: el proyecto va a producción y a las tiendas; NativeWind v5 es solo una versión candidata y su documentación solo declara pruebas con Expo 57 (nosotros usamos el 58); `StyleSheet` viene con React Native y no agrega dependencias ni configuración; y es el camino que trae la plantilla de Expo.
2. **Dónde vive cada cosa.** Un solo archivo (`theme.ts`) guarda los colores en dos grupos, `light` y `dark`, con los mismos nombres. Un hook `useTheme()` pregunta el modo del teléfono con `useColorScheme` y devuelve el grupo que corresponde. Cada pantalla pide los colores por nombre (`theme.card`) y pone lo que no cambia con el modo (márgenes, esquinas) en su propio `StyleSheet.create`. Los colores siempre llegan por el hook: `StyleSheet.create` se calcula una sola vez al cargar el archivo y no se enteraría de un cambio de modo.
3. **Nombres por función, no por tono.** Los tokens se llaman por lo que hacen (`background`, `card`, `text`), no por su tono (`green-600`), para que cambiar de modo sea cambiar de grupo. Qué nombres exactos tendrá y cómo se pasan los 46 colores de `fe/src/index.css` se decide en el issue de implementación.
4. **"Token" tiene dos significados en el proyecto.** El **token de sesión** (JWT) es la firma que el backend entrega al hacer login. El **token de diseño** es un nombre para un valor de estilo (`night-card` = `#1a2b22`). No tienen relación. En los documentos se escribe siempre con el apellido para no confundirlos.
5. **Cuándo volver a mirar NativeWind.** Cuando la v5 sea estable y su documentación declare soporte del SDK de Expo que usemos. Cambiar después implica reescribir los estilos de las pantallas ya hechas.

## Issues de implementación que nacerían

1. `feat:` colores y tema de la app: `theme.ts` con la paleta clara y oscura (pasada desde `fe/src/index.css`) y el hook `useTheme()`.
2. Los siguientes pasos del esqueleto (idiomas, login y almacenamiento seguro del token) ya estaban previstos y no cambian.

## Documentación que puede cambiar

- La sección "App móvil" del `CLAUDE.md`, que lista esta decisión como pendiente.

## Lo que no se verificó

- Si NativeWind v4 funciona con Tailwind 4 y con el SDK 58.
- Si NativeWind v5 (candidata) funciona con el SDK 58, React Native 0.88 y el React Compiler. La documentación leída es de la `rc.0` (14 de septiembre de 2026) y en npm ya existe la `rc.2`.
- Las páginas de NativeWind sobre temas, colores y modo oscuro (se leyeron la instalación y la página principal).
- Rendimiento comparado entre las dos opciones.

## Fuentes

- [NativeWind v5: instalación](https://www.nativewind.dev/v5/getting-started/installation)
- [NativeWind](https://www.nativewind.dev/)
- [Expo: Color themes](https://docs.expo.dev/develop/user-interface/color-themes/)
- Registro de npm: `nativewind`, `react-native-css` y `tailwindcss` (consultado el 2026-12-01)
- Plantilla `default` de `create-expo-app` (SDK 58)
