# Investigación — Íconos de la app móvil: probar el conjunto de la web (`lucide`) y recomendar

<!--
  ¿Qué? Investigación del issue #864 (parte del rediseño #847): si la app móvil puede usar los mismos íconos
        que la web (`lucide`) en lugar de los que dibuja cada teléfono (`expo-symbols`), y cómo conviene hacerlo.
  ¿Para qué? La sección 9.4 de la investigación del rediseño propuso un solo conjunto para toda la app pero dejó
             sin comprobar que funcionara. Antes de cambiar 46 archivos hay que verificarlo.
  ¿Impacto? Con esto se sabe qué funciona, qué se midió, qué no se pudo comprobar y cuántas horas cuesta migrar.
            No cambia ningún ícono de la app ni deja nada instalado en `mobile/`.
-->

**Issue:** #864
**Fecha:** 2026-12-21
**Rama:** `docs/investigacion-iconos-movil`

---

## Contexto

Hoy los íconos de la app salen de `expo-symbols` (versión 58.0.5): en Android dibuja los **Material Symbols** de Google y en iPhone los **SF Symbols** de Apple. Por eso cada teléfono muestra un dibujo distinto y ninguno coincide con la web, que usa `lucide-react` 0.577.0.

La sección 9.4 de la [investigación del rediseño](investigacion-rediseno-movil.md) propone, como preferencia, un solo conjunto para toda la app: el de la web. Esta investigación comprueba si se puede.

## Preguntas a responder

1. ¿La versión de `lucide` para React Native funciona con Expo SDK 58 y React 19 en esta app, y `pnpm audit` sale limpio?
2. ¿Conviene reemplazar `expo-symbols`, o hay una alternativa mejor? ¿Cuánto trabajo es migrar?

## Qué se investigó

- El registro de npm: versiones, dependencias pares (las librerías que el paquete exige que existan), licencia y última publicación de `lucide-react-native`.
- Una **prueba real, descartable**: se copió `mobile/` a una carpeta fuera del proyecto, se instaló `lucide-react-native` 0.577.0 allí y se midió `pnpm audit`, el empaquetado de Android (`expo export`), el dibujo de un ícono en Jest y el chequeo de tipos. La copia se borró; en `mobile/` no quedó nada instalado.
- Un recuento de dónde usa la app `expo-symbols` y de qué íconos concretos.
- La comparación de esos íconos con los que existen en `lucide` y con los que ya usa la web (`fe/`).

## Hallazgos

### 1. El paquete existe y declara soporte

- Se llama **`lucide-react-native`** (no existe uno llamado `@lucide/react-native`). Última versión: 1.94.0, publicada el 2026-12-17. Licencia ISC. El repositorio es el mismo de `lucide` (`lucide-icons/lucide`).
- Declara como pares `react` hasta la 19, `react-native` cualquiera y `react-native-svg` de la 12 a la 15. La app tiene React 19.3.0 y `react-native-svg` 15.16.0, así que **cumple**.
- Se probó la **0.577.0**, que es la misma versión que usa la web, para que los nombres y los dibujos coincidan. La 1.94.0 **no se probó**.

### 2. Funciona en la prueba, con una salvedad en la importación

| Prueba | Resultado |
| --- | --- |
| `pnpm add --save-exact lucide-react-native@0.577.0` | Instala sin problemas |
| `pnpm audit` con el paquete instalado | **Sin vulnerabilidades** |
| Dibujar un ícono en Jest (`jest-expo`) | Se dibuja |
| `tsc --noEmit` con la importación normal | Sin errores de tipos |
| `expo export --platform android` | Genera el paquete sin errores |

La salvedad es **cuánto pesa**. El archivo de la app para Android (`.hbc`, el código ya compilado) midió:

| Forma de importar un ícono | Tamaño | Diferencia |
| --- | --- | --- |
| Sin `lucide` (como está hoy) | 5.759.615 bytes | — |
| `import { Inbox } from "lucide-react-native"` | 7.495.944 bytes | **+1,74 MB (+30 %)** |
| `import { Inbox } from "lucide-react-native/icons"` | 6.999.283 bytes | +1,24 MB (+21 %) |
| `import Inbox from "lucide-react-native/dist/esm/icons/inbox"` (solo ese ícono) | 5.762.418 bytes | +2,8 KB |

Importado de la forma normal, el empaquetado arrastra **los 1.704 íconos** aunque se use uno. Solo la importación directa de cada ícono evita ese peso, y **esa ruta no la permite el paquete**: sus reglas internas (`exports`) no la declaran. Metro (el empaquetador de Expo) la aceptó al exportar, pero **Jest y TypeScript no la encuentran** (`Cannot find module`). Para usarla habría que agregar atajos de configuración en Jest y en `tsconfig`, que no se probaron.

No se probó el **tree shaking** de Expo (descartar lo que no se usa), que es experimental y desactivado por defecto.

### 3. Los íconos de la app existen en `lucide`

La app usa 46 archivos con `expo-symbols`, 69 usos de `SymbolView` y 65 con `tintColor`. Los íconos distintos son 60 nombres de iPhone (cada uno con su par de Android), que corresponden a **54 conceptos** de `lucide` (varios nombres se repiten con otra forma, por ejemplo con y sin relleno). Se emparejó cada uno con su ícono de `lucide` por nombre y significado y se comprobó que **los 54 existen** en la 0.577.0.

- **34 de los 54 ya los usa la web** (campana, reloj, megáfono, ojo, clip, flecha, etc.). Los otros 20 solo los usaría la app (casa, calendario, usuarios, archivar, camión, reciclaje, llave inglesa, entre otros).
- Hay una **lámina** con los 54 dibujos, hecha con los datos reales del paquete, en la conversación de la investigación. Los íconos de nivel de la auditoría (caritas) no entran: ya se dibujan con `react-native-svg` desde #859.
- El emparejamiento es de significado, no de un parecido visual medido. Algunos (por ejemplo «checklist» frente a `list-checks`, o «newsmode» frente a `newspaper`) pueden tener que ajustarse a gusto.

### 4. Lo que cambia al pasar a `lucide`

- **No hay íconos rellenos.** `lucide` solo dibuja con línea. Hoy la app usa rellenos de iPhone en 10 lugares, con 7 íconos distintos (`checkmark.circle.fill`, `exclamationmark.triangle.fill`, `bell.fill`, `phone.fill`, `location.fill`, `box.truck.fill` y `circle.fill`). Pasarían a línea, o habría que pintar el relleno con la propiedad `fill`.
- **Cambia la forma de pedir un ícono.** Hoy cada sitio escribe un par `{ ios, android }` y siete archivos tipan ese par con `SymbolViewProps["name"]` (`Boton`, `BotonesDeAviso`, `Chip`, `EstadosComunes`, `ImagenAdjunta`, `TarjetaConjuntoReciclador` y `navegacion/barras.ts`). Con `lucide` pasan a recibir un solo ícono.
- **Los dos mapas centrales** (`navegacion/barras.ts` y `desempeno/niveles.ts`) guardan los pares `ios`/`android`. Hay que reescribirlos.
- Ninguna prueba de Jest depende de los nombres de `expo-symbols`: no hay referencias en `src/__tests__/`.

## Alternativas comparadas

| Alternativa | Qué es | Veredicto |
| --- | --- | --- |
| **A. Instalar `lucide-react-native` e importar de la forma normal** | Un paquete nuevo, importando por el nombre | Funciona y es lo más simple de escribir, pero suma **1,7 MB (+30 %)** al empaquetado de Android y agrega una dependencia más al `pnpm audit` y a Dependabot. |
| **B. Copiar a la app solo los dibujos que se usan** (un componente `Icono` sobre `react-native-svg`, que ya está instalado) | Los 54 dibujos son datos pequeños (unos 19 KB de texto medidos al extraerlos). Sin paquete nuevo | **Recomendada.** Mismo dibujo que la web, sin dependencia nueva, sin peso extra y sin tocar `pnpm audit`. Costo: agregar un ícono nuevo es copiar sus trazos, y no hay actualizaciones automáticas. La licencia ISC pide **conservar su aviso de copyright** en lo copiado. |
| **C. Instalar `lucide-react-native` e importar cada ícono por su ruta** | Como A, pero con la ruta directa de cada ícono | Descartada por ahora: el peso queda bien (+2,8 KB), pero la ruta no la reconocen Jest ni TypeScript sin atajos de configuración que no se probaron. |
| **D. Seguir con `expo-symbols`** | No cambiar nada | **Funciona y no cuesta nada**, pero deja los íconos distintos en cada teléfono y distintos a los de la web. Es la alternativa a elegir si el equipo no ve valor en el cambio. |
| **E. Otro conjunto** (por ejemplo, el que trae `@expo/vector-icons`) | Íconos como fuente tipográfica | **No se probó.** `@expo/vector-icons` no está instalado en `mobile/` y sus dibujos no coinciden con los de la web, que era el motivo del cambio. |

## Recomendación

> **Decisión del equipo (2026-12-22, issue #872):** se eligió la **alternativa A** (instalar `lucide-react-native`) en vez de la recomendación de abajo. Se aceptó el peso extra del empaquetado, que midió +1,6 MB (de 5,76 a 7,36 MB). El texto que sigue se conserva como el análisis que se tuvo a la vista al decidir.

**Migrar a los dibujos de `lucide`, con la alternativa B**: un componente `Icono` propio sobre `react-native-svg`, con solo los dibujos que usa la app. El estilo de línea fue visto y aceptado por el equipo con la lámina de los 54 íconos.

Por qué se descartan las otras:

- **A** funciona, pero cuesta 1,7 MB de empaquetado para dibujar 54 íconos y suma una dependencia. B da el mismo resultado sin eso.
- **C** es la mejor versión del paquete, pero obliga a configurar atajos en Jest y TypeScript que no se probaron.
- **D** es válida si no se quiere el cambio, pero no resuelve el motivo del issue.
- **E** no coincide con la web.

Si el equipo prefiere no mantener los dibujos a mano, **A** es la salida simple y el costo es el peso. Es una decisión del equipo.

## Qué issues de implementación nacerían

Dependen de #859 (piezas base), que ya está fusionado. Los tamaños son **estimaciones**, no se midieron.

| Issue | Qué hace | Tamaño |
| --- | --- | --- |
| Componente `Icono` y mapa de dibujos | `mobile/src/components/Icono.tsx` sobre `react-native-svg`, con los 54 dibujos, el aviso de licencia y pruebas (se dibuja, tamaño, color, `fill`) | S (4 h) |
| Migrar las pantallas y los dos mapas | Reemplazar `SymbolView` en los 46 archivos y reescribir `barras.ts` y `niveles.ts`; ajustar los 10 rellenos y los 7 tipos `SymbolViewProps` | M (8 a 10 h) |
| Quitar `expo-symbols` y documentar | Quitar la dependencia, actualizar `CLAUDE.md` y `mobile/README.md` con la regla «un solo conjunto de íconos» | XS (1 a 2 h) |

Total estimado: **13 a 16 horas**. La migración tiene sentido en un solo bloque: dos conjuntos de íconos a la vez se ven peor que uno.

## Qué no se pudo comprobar

- **No se vio en un teléfono.** Ni en Expo Go ni en una app instalada, ni en Android ni en iPhone. La prueba fue en Jest, en tipos y en el empaquetado. Es de bajo riesgo porque `lucide` dibuja con `react-native-svg`, que la app ya usa en las gráficas y en las caritas de nivel, pero no se verificó en pantalla.
- **La versión 1.94.0** (la última) no se instaló ni se auditó.
- **El tree shaking de Expo** no se probó.
- **La alternativa B no se construyó**: sus 19 KB se midieron sobre el texto de los 54 dibujos extraídos, no sobre un empaquetado real.
- **El parecido de los emparejamientos** se juzgó por nombre y significado, no con una comparación visual contra los íconos actuales de Android e iPhone.

## Documentación afectada

- [`investigacion-rediseno-movil.md`](investigacion-rediseno-movil.md), sección 9.4: se enlaza este resultado.
- `CLAUDE.md` (sección «App móvil» → «Tecnología (decidida)») **no cambia todavía**: la recomendación necesita la decisión del equipo antes de tocar la tecnología decidida.
