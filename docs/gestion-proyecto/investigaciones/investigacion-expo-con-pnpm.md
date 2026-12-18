# Investigación — Cómo crear el proyecto de Expo en `mobile/` con pnpm

<!--
  ¿Qué? Investigación previa a crear el proyecto de la app móvil: cómo se crea un
        proyecto de Expo con pnpm dentro de la carpeta `mobile/` sin molestar a `fe/`,
        `e2e/` ni al CI, y qué versión de Expo conviene usar.
  ¿Para qué? Decidir el comando, la configuración de pnpm y los riesgos ANTES de
             instalar nada, porque la documentación de Expo cambia seguido y se
             contradice en un punto (ver "El punto que la documentación no resuelve").
  ¿Impacto? Sin esto, la tarjeta que crea el proyecto tendría que descubrir los
            problemas de pnpm con Expo a mitad del trabajo, con el repo ya modificado.
-->

**Issue:** Por definir
**Fecha:** 2026-12-01
**Rama:** `docs/investigacion-expo-con-pnpm`

---

## Contexto

La app móvil de VerdeApp vive en la carpeta `mobile/` del mismo repo (ya creada, solo con un `README.md`). Está decidido que se hace con React Native sobre Expo y que el gestor de paquetes es `pnpm`, igual que `fe/` y `e2e/`. Falta saber **cómo se crea el proyecto con pnpm sin que las dos cosas se peleen** y qué versión de Expo usar.

Esta investigación no instala nada ni escribe código de la app.

## Preguntas a responder

1. ¿Cuál es el comando vigente para crear el proyecto con pnpm?
2. ¿Hay problemas conocidos entre pnpm y Expo, y cómo se evitan?
3. ¿Afecta esto a `fe/`, a `e2e/` o al CI actual?
4. ¿Qué versión de Expo conviene usar y cómo se prueba la app en un teléfono?
5. ¿Cómo se cumple la regla del repo de dependencias con versión exacta?

## Qué se investigó

- La documentación oficial de Expo (páginas `create-expo-app`, `Work with monorepos`, `Create a project`, la tabla de versiones y el changelog del SDK 58). Las páginas de monorepos y de `create-expo-app` indican como fecha de última modificación el 2026-11-17.
- El estado real del repo: cómo están configurados pnpm en `fe/` y `e2e/`, y qué jobs tiene `.github/workflows/ci.yml`.

---

## Hallazgos

### 1. Versión vigente de Expo

| Dato | Valor | Fuente |
| --- | --- | --- |
| SDK estable | **58**, publicado el 2026-10-15 | [Changelog SDK 58](https://expo.dev/changelog/sdk-58) |
| React Native / React que trae | 0.88 / 19.3.0 | [Tabla de versiones](https://docs.expo.dev/versions/latest/) |
| Node.js mínimo | 22.13.x | [Tabla de versiones](https://docs.expo.dev/versions/latest/) |

El CI de este repo usa Node 22 (`ci.yml`) y esta máquina de desarrollo tiene Node 24.16.0. El mínimo del SDK 58 es 22.13; una de las lecturas del changelog menciona también 24.3 o superior, pero esa parte **no se verificó textualmente**.

### 2. Comando para crear el proyecto

La documentación indica `pnpm create expo-app`, con estas opciones útiles:

- `--template <nombre>`: plantillas `default`, `blank`, `blank-typescript`, `tabs` y `bare-minimum`.
- `--no-install`: crea el proyecto sin instalar dependencias. Sirve para revisar y fijar versiones antes de instalar.
- `--yes`: acepta los valores por defecto.

Las páginas leídas **no documentan una opción para fijar el SDK**. Una búsqueda mostró `--template default@sdk-58` en la documentación de integración con apps nativas, pero hay que confirmarlo al crear el proyecto (ver "Lo que no se verificó").

### 3. pnpm y Expo: el punto que la documentación no resuelve

- Una página dice que un proyecto creado con `create-expo-app` y pnpm trae `nodeLinker: hoisted` escrito por defecto en `pnpm-workspace.yaml`.
- Otra dice que pnpm instala por defecto de forma **aislada** (cada paquete solo ve lo que declaró) y que Expo lo soporta desde el SDK 54, pero que "algunas librerías de React Native pueden dar errores de compilación o resolución". La solución que da esa página es justo `nodeLinker: hoisted`.

Resumen sencillo: el modo aislado es más estricto y más limpio, pero algunas librerías móviles fallan con él. El modo `hoisted` es más permisivo y el que Expo escribe por defecto al crear un proyecto.

### 4. Estado real del repo (lo que sí se puede afirmar)

- `fe/` y `e2e/` son **proyectos pnpm independientes**, cada uno con su `pnpm-lock.yaml`. No hay un `pnpm-workspace.yaml` en la raíz; el de `fe/` solo guarda ajustes (`allowBuilds`, `overrides` para vulnerabilidades).
- `fe/package.json` fija `"packageManager": "pnpm@11.0.9"` y el CI activa esa misma versión con Corepack.
- El CI tiene tres jobs (`be`, `fe` y `e2e`), todos con `working-directory`. **No hay ninguno para `mobile/`**: una prueba rota en la app no la detendría nadie.
- La carpeta `node_modules/` de la raíz existe, está vacía y la ignora git.

La documentación de Expo para monorepos habla de repos con un workspace de pnpm en la raíz. **No es nuestro caso**, y no dice con claridad qué pasa con una app suelta en una carpeta de un repo sin workspace.

### 5. Probar la app en un teléfono

- El changelog del SDK 58 anuncia que Expo Go (la app de pruebas de las tiendas) para el SDK 58 saldría "en unas semanas" desde el 2026-10-15. **No se pudo confirmar que ya esté publicada**.
- **Confirmado el 2026-12-01 en un teléfono del equipo:** la app Expo Go de las tiendas muestra "client 58.0.5" y soporta el SDK 58. Ya no hace falta una *development build* ni una vía alterna para empezar a probar.
- Antes de esa confirmación, el SDK 58 se podía probar con Expo Go por la línea de comandos de Expo (Android y emuladores) o con `eas go` (iPhone).
- La documentación recomienda una *development build* (una compilación propia de la app, no Expo Go) para proyectos nuevos del SDK 58.
- Las páginas leídas **no dicen** qué limitaciones tiene Expo Go con `expo-notifications`, así que no se puede afirmar que el push funcione ahí.

### 6. Cambios del SDK 58 que importan al proyecto

Según el resumen del changelog (no verificado textualmente):

- React Native 0.87 pasa a tipos estrictos de TypeScript, y los imports profundos de `react-native/Libraries/*` dan error.
- Expo Router reorganizó su núcleo: algunas APIs de `expo-router/react-navigation` se movieron o se quitaron.

Esto conviene al proyecto porque se parte con TypeScript estricto desde cero, sin código viejo que migrar.

### 7. Versiones exactas

`create-expo-app` genera un `package.json` con `^` en las versiones, y este repo exige versiones exactas (`CLAUDE.md`). Hay que quitar los `^` después de crear el proyecto. Las páginas leídas mencionan `pnpm expo install`, pero **no** el comando que revisa que las versiones coincidan con el SDK; eso se confirma al implementar.

---

## Alternativas comparadas

| Alternativa | A favor | En contra | Decisión |
| --- | --- | --- | --- |
| **A. Proyecto independiente en `mobile/`**, como `fe/` y `e2e/` | Mismo patrón que ya funciona; no toca `fe/` ni `e2e/`; cada carpeta con su lockfile | Hay que cuidar la CI de `mobile/` aparte | **Recomendada** |
| **B. Un workspace de pnpm en la raíz** con `fe/`, `e2e/` y `mobile/` | Un solo lockfile | Cambia la instalación de la web y del e2e; riesgo de romper el CI actual sin necesidad | Descartada |
| **C. Usar `npm` o `yarn` en `mobile/`** | Evita problemas de pnpm | Rompe la regla del repo (solo `pnpm`) | Descartada. Solo como último recurso si pnpm resulta inviable |

**Sub-decisión `nodeLinker`:**

| Modo | A favor | En contra | Decisión |
| --- | --- | --- | --- |
| `hoisted` | Lo que Expo escribe por defecto; menos errores con librerías de React Native | Más permisivo con dependencias no declaradas | **Recomendado para empezar** |
| Aislado | Más estricto y limpio | Algunas librerías de React Native fallan | Se puede probar más adelante |

## Recomendación

1. Crear el proyecto como **proyecto pnpm independiente dentro de `mobile/`**, con su propio `pnpm-workspace.yaml` (con `nodeLinker: hoisted` y `allowBuilds` si hace falta, como en `fe/`) y su propio `pnpm-lock.yaml`. No crear ningún workspace en la raíz.
2. Crear con `pnpm create expo-app --no-install`, quitar los `^` de `package.json`, y recién ahí instalar.
3. Fijar la versión de pnpm con `packageManager` en `mobile/package.json` (`pnpm@11.0.9`, igual que `fe/` y el CI).
4. Agregar un job de CI para `mobile/` en una tarjeta aparte.

## Decisiones

1. **SDK 58.** Decidido el 2026-12-01: Expo Go de las tiendas ya soporta el SDK 58 (ver hallazgo 5), así que no hay razón para empezar en el 57 y migrar después.
2. **`nodeLinker: hoisted`.** Decidido el 2026-12-01: es lo que Expo escribe por defecto al crear un proyecto con pnpm y evita errores con librerías de React Native. El modo aislado se puede probar más adelante.
3. **Teléfono de prueba.** La app funciona en Android y en iPhone con el mismo código; cada integrante prueba en el teléfono que tenga (la mayoría usa Android y uno usa iPhone). Un iPhone real necesita cuenta de desarrollador de Apple solo para instalar la app propia o publicarla, no para probar con Expo Go. No bloquea nada por ahora.

## Issues de implementación que nacerían

1. `feat:` crear el proyecto de Expo en `mobile/` (con lo de la recomendación).
2. `chore:` job de CI para `mobile/` (tipos, lint, pruebas y auditoría).
3. `docs:` investigación NativeWind o `StyleSheet` con tokens (pendiente antes del esqueleto).
4. `feat:` esqueleto de la app: tokens de color, idiomas, almacenamiento seguro del token y pantalla de login.

## Lo que no se verificó

- Que `pnpm create expo-app` funcione en una carpeta que ya tiene un `README.md` (`mobile/` no está vacía). Se prueba al implementar.
- Cómo fijar el SDK al crear el proyecto (`--template default@sdk-58` o similar).
- Las limitaciones de Expo Go con `expo-notifications` y `expo-secure-store`.
- Si pnpm 11 pide `allowBuilds` para librerías de React Native.
- Los cambios del SDK 58 que vienen del resumen del changelog y no de su texto completo.

## Fuentes

- [create-expo-app](https://docs.expo.dev/more/create-expo/)
- [Work with monorepos](https://docs.expo.dev/guides/monorepos/)
- [Create a project](https://docs.expo.dev/get-started/create-a-project/)
- [Expo SDK reference](https://docs.expo.dev/versions/latest/)
- [Changelog de Expo SDK 58](https://expo.dev/changelog/sdk-58)
