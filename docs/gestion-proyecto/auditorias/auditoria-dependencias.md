# Auditoría de Dependencias

<!--
  ¿Qué? Registro de la auditoría de seguridad de dependencias (backend con
        pip-audit, frontend con pnpm audit) ejecutada el 2026-08-24.
  ¿Para qué? Dejar constancia de qué se encontró, qué se corrigió y qué
             queda pendiente, con la razón de negocio detrás de cada
             decisión — no solo un volcado de la herramienta.
  ¿Impacto? Sin esto, nadie del equipo sabe si las dependencias del proyecto
            tienen vulnerabilidades conocidas, ni si ya se revisaron.
-->

**Fecha:** 2026-08-24
**Herramientas:** `pip-audit` (backend, vía `uvx`) y `pnpm audit` (frontend)

---

## Resumen ejecutivo

| | Antes | Después |
| --- | --- | --- |
| Backend — vulnerabilidades | 24 (en 4 paquetes) | 21 (en 1 paquete, sin corrección disponible) |
| Frontend — vulnerabilidades | 92 (1 crítica, 36 altas, 45 moderadas, 10 bajas) | 44 (0 críticas, 16 altas, 20 moderadas, 8 bajas) |

Todas las vulnerabilidades que afectaban **paquetes que llegan al navegador del usuario o al servidor en producción** con una corrección disponible ya están resueltas. Lo que queda pendiente es, en su mayoría, herramientas que solo corren en la máquina del desarrollador (nunca se despliegan), o un caso sin corrección posible que ya se evaluó como no explotable en nuestro caso de uso.

Después de cada cambio se corrió la batería completa de pruebas (backend: 183/183, frontend: 132/132) y se verificó un login real contra los contenedores de Docker reconstruidos, para confirmar que nada se rompió.

---

## Backend (`pip-audit`)

### Corregido

| Paquete | Antes | Ahora | Motivo |
| --- | --- | --- | --- |
| `cryptography` | 46.0.6 | 50.0.0 | 4 vulnerabilidades, incluida un oráculo de Bleichenbacher en descifrado PKCS#7 y una vulnerable a OpenSSL desactualizado en el wheel. |
| `pydantic-settings` | 2.13.1 | 2.15.0 | Un origen de secretos anidado podía seguir symlinks fuera de `secrets_dir`. |
| `python-multipart` | 0.0.22 | 0.0.32 | 6 vulnerabilidades de denegación de servicio y contrabando de parámetros en el parseo de formularios multipart — FastAPI lo usa para cualquier endpoint que reciba `multipart/form-data`. |

### Aceptado, sin corrección posible

**`ecdsa` 0.19.2** — ataque de temporización "Minerva" sobre la curva P-256 (CVE-2024-23342). El propio proyecto `ecdsa` no publica una versión corregida: su postura oficial es que esto es inherente a cualquier implementación de ECDSA en Python puro, y recomienda usar `pyca/cryptography` para trabajo criptográfico sensible.

**Por qué no nos afecta en la práctica:** `ecdsa` llega como dependencia transitiva de `python-jose` (nuestra librería de JWT), pero **nuestros tokens se firman con `HS256`** (HMAC simétrico, ver `be/app/config.py:69` y RNF-001.2), no con `ES256` (curva elíptica). El código vulnerable de `ecdsa` nunca se ejecuta en nuestros flujos reales. Se documenta como riesgo aceptado, no como pendiente.

---

## Frontend (`pnpm audit`)

### Corregido (paquetes de producción — llegan al navegador)

| Paquete | Antes | Ahora | Motivo |
| --- | --- | --- | --- |
| `axios` | 1.13.5 | 1.19.0 | Más de 15 avisos acumulados: SSRF vía bypass de `NO_PROXY`, inyección de headers, "prototype pollution" que permitía secuestro de peticiones/respuestas. |
| `react-router` (vía `react-router-dom`) | 7.13.0 | 7.18.2 | Varias altas, incluida una deserialización insegura que permitía ejecución remota de código no autenticada. |
| `jspdf-autotable` | 5.0.7 | 5.0.8 | Parche menor. |

### Corregido (solo herramientas de desarrollo — nunca se despliegan)

| Paquete | Antes | Ahora | Motivo |
| --- | --- | --- | --- |
| `vitest` / `@vitest/coverage-v8` | 4.0.18 | 4.1.11 | Única vulnerabilidad **crítica** del reporte: si alguien deja corriendo el servidor de la interfaz de Vitest, se pueden leer/ejecutar archivos arbitrarios en la máquina. Solo importa en desarrollo local. |
| `vite` | 7.3.1 | 7.3.6 | Varias altas: bypass de `server.fs.deny`, lectura arbitraria de archivos vía WebSocket del servidor de desarrollo. Solo aplica mientras corre `pnpm dev`. |

### Hallazgo aparte: dependencias sin usar

Mientras se investigaba una vulnerabilidad de `dompurify` (arrastrada por `jspdf`/`jspdf-autotable`, usados para exportar PDF), se encontró que **`jspdf` y `jspdf-autotable` no se importan en ningún archivo de `fe/src`** — están instalados pero el código no los usa. Quedó pendiente de decisión del equipo: si de verdad no hay un PDF que exportar todavía, se pueden eliminar por completo (`pnpm remove jspdf jspdf-autotable`), lo que de paso elimina esta cadena de vulnerabilidades de raíz.

### Pendiente — herramientas de desarrollo, override de pnpm no efectivo

Se intentó forzar versiones corregidas de `dompurify`, `undici` y `js-yaml` (dependencias transitivas profundas) usando `pnpm.overrides` en `package.json`. A pesar de una reinstalación completamente limpia (borrando `node_modules` y `pnpm-lock.yaml`), pnpm siguió resolviendo las versiones vulnerables — una limitación conocida de pnpm con dependencias opcionales/anidadas muy profundas, no un error de configuración. Se revirtieron esos overrides por ser inefectivos (dejarlos habría sido engañoso: parecían resolver el problema sin hacerlo de verdad).

Todas las vulnerabilidades restantes son de este tipo:

- **`dompurify`** (vía `jspdf`) — varios XSS. Solo se explota si `jspdf` renderiza HTML no confiable; ver el hallazgo de dependencia sin usar arriba — probablemente el fix real es eliminar `jspdf`, no perseguir la versión de `dompurify`.
- **`undici`** (vía `jsdom`, usado solo por Vitest para simular un navegador en las pruebas) — nunca se ejecuta en producción.
- **`js-yaml`, `brace-expansion`, `esbuild`, `postcss`, `@babel/core`, `nanoid`** — todas vía la cadena de ESLint/Vite/TypeScript-ESLint, herramientas de build y lint que nunca se empaquetan ni se sirven a un usuario final.

---

## Actualización — 2026-08-31

Se repitió la auditoría contra lo que está instalado hoy (recomendación explícita de una revisión técnica externa del proyecto, hecha el 2026-08-29). Nada nuevo que corregir — se deja constancia igual, para que quede claro que sí se repitió y qué se encontró.

| | 2026-08-24 | 2026-08-31 |
| --- | --- | --- |
| Backend — vulnerabilidades | 21 (1 paquete, sin corrección) | 21 (mismo 1 paquete, sin corrección) |
| Frontend — vulnerabilidades | 44 (0 críticas, 16 altas, 20 moderadas, 8 bajas) | 19 (0 críticas, 11 altas, 6 moderadas, 2 bajas) |
| Frontend — solo producción (`pnpm audit --prod`) | — | 0 |

**Backend:** sigue siendo únicamente `ecdsa` 0.19.2 (ataque de temporización Minerva) — mismo riesgo aceptado y documentado arriba, sin cambios. El identificador con el que lo reporta la base de datos de vulnerabilidades cambió de `CVE-2024-23342` a `PYSEC-2026-1325`, pero es el mismo problema subyacente, no uno nuevo.

**Frontend:** el número bajó de 44 a 19 sin que se hiciera ningún cambio a propósito para esto — mejoró solo, probablemente por la eliminación de `jspdf`/`jspdf-autotable` (issue #113, ya cerrado) que arrastraba buena parte de la cadena de `dompurify`, y por actualizaciones normales de `pnpm-lock.yaml` en el camino. Las 19 restantes siguen siendo exclusivamente herramientas de desarrollo (`brace-expansion`, `postcss`, `nanoid`, `@babel/core`, todas vía la cadena de ESLint/Vite/TypeScript-ESLint) — ninguna se empaqueta en el build de producción, confirmado con `pnpm audit --prod` (0 resultados).

Se verificó además que `uv.lock` y `pnpm-lock.yaml` siguen sincronizados con sus manifiestos (`uv sync --frozen` y `pnpm install --frozen-lockfile`, ambos sin cambios).

---

## Cómo repetir esta auditoría

```bash
# Backend
cd be
uvx pip-audit --requirement <(uv export --no-hashes --no-dev) -s osv

# Frontend
cd fe
pnpm audit
```

Recomendación: correrlo cada vez que se actualicen dependencias mayores, o al menos una vez por trimestre.

---

## Actualización — automatizada en CI (2026-09-09)

A partir de ahora, `.github/workflows/ci.yml` corre esta misma auditoría en **cada Pull Request**, no solo cuando alguien se acuerda de correrla a mano:

- **Backend:** `pip-audit`, ignorando explícitamente `PYSEC-2026-1325` (`ecdsa`, el único riesgo ya evaluado y aceptado arriba) — así el paso falla ante una vulnerabilidad **nueva**, no ante la ya conocida.
- **Frontend:** `pnpm audit --prod` — revisa solo las dependencias que de verdad llegan al navegador del usuario, sin bloquear el PR por las de desarrollo (ESLint, Vite, Vitest) ya documentadas arriba como riesgo aceptado.

Ambos pasos son bloqueantes: si aparece una vulnerabilidad nueva en ese subconjunto, el Pull Request no se puede mezclar hasta resolverla. La auditoría manual completa (incluyendo dependencias de desarrollo) sigue siendo útil hacerla de vez en cuando, como se recomienda arriba, pero ya no es la única red de seguridad.

---

## Actualización — riesgo de `ecdsa` eliminado (2026-09-24, issue #312)

El riesgo aceptado de `ecdsa` (`PYSEC-2026-1325`, antes `CVE-2024-23342`) ya no existe: el paquete dejó de estar instalado. El informe de seguridad Cyber Neo (hallazgo CN-008) marcó además que las librerías de autenticación estaban sin mantenimiento, así que se reemplazaron:

| Antes | Ahora | Motivo |
|---|---|---|
| `python-jose[cryptography]==3.5.0` | `pyjwt==2.15.0` | python-jose casi no recibe mantenimiento y arrastraba `ecdsa` |
| `passlib[bcrypt]==1.7.4` | `bcrypt==5.0.0` (directo) | passlib no publica versiones desde 2020 y obligaba a quedarse en `bcrypt==4.0.1` |
| `ecdsa==0.19.2`, `cryptography==50.0.0` | — | No las usaba ningún archivo de `be/app/` |
| `pytest==9.0.2` (dev) | `pytest==9.1.1` | CVE-2025-71176 (directorio temporal predecible, solo desarrollo) |

El CI ya no ignora ninguna vulnerabilidad (se quitó `--ignore-vuln PYSEC-2026-1325`). `pip-audit` sobre las dependencias de producción: **No known vulnerabilities found**.

---

## Actualización — frontend en 0 alertas (2026-09-24, issue #313)

El informe de seguridad Cyber Neo (hallazgo CN-009) encontró 24 alertas en el frontend (14 altas, 8 moderadas, 2 bajas), todas en dependencias **de desarrollo** (las herramientas para programar, probar y compilar, que no llegan a la app del usuario). La más relevante para el equipo era la de `esbuild` (GHSA-g7r4-m6w7-qqqr), que en **Windows** permitía leer archivos del equipo a través del servidor de `pnpm dev`.

**Qué se hizo:**

1. Todas las dependencias (de producción y de desarrollo) subieron a su **última versión dentro de la misma versión mayor**, siempre con versión exacta (sin `^` ni `~`): React 19.3.0, axios 1.20.0, react-router-dom 7.18.4, Tailwind 4.3.3, typescript-eslint 8.70.1, ESLint 9.39.5, jsdom 28.1.0, entre otras.
2. `pnpm update --depth Infinity` volvió a resolver las dependencias internas, que el lockfile mantenía en sus versiones viejas.
3. Se quitaron las **12 reglas de `overrides`** de `fe/pnpm-workspace.yaml`. Con las herramientas actualizadas ya no hacían falta, y dos de ellas se habían vuelto el problema: `undici: 7.28.0` y `brace-expansion 1.1.13` clavaban versiones que ya eran vulnerables. Se verificó paquete por paquete que ninguno quedó en una versión más vieja que la que exigía su regla anterior.
4. Se quitó el bloque `pnpm.onlyBuiltDependencies` de `fe/package.json` (pnpm 11 ya no lo lee; la regla real está en `allowBuilds`).

**Resultado:** `pnpm audit` (producción + desarrollo): **No known vulnerabilities found**. `esbuild` quedó en 0.28.2.

**Lo que quedó fuera a propósito:**

- **Saltos de versión mayor** (Vite 8, Vitest 5, ESLint 10, TypeScript 7, jsdom 30, @vitejs/plugin-react 6, @testing-library/jest-dom 7): no corrigen ninguna alerta adicional y pueden romper compatibilidad. Se evalúan en una tarjeta aparte.
- **`eslint-plugin-react-hooks` se mantiene en 7.0.1**: la 7.1.1 trae reglas nuevas de estilo de React que marcan 15 avisos en 11 archivos, varios de ellos del rediseño de dashboards en curso. No es un tema de seguridad; se hace en una tarjeta aparte cuando ese rediseño termine.

---

## Actualización — CI con versiones fijas y Dependabot (2026-09-24, issue #316)

Cierra los hallazgos CN-021, CN-029 y CN-030 del informe de seguridad Cyber Neo:

- **Herramientas del CI con versión exacta:** `setup-uv` instala `uv` 0.12.18 (antes, la más nueva del día) y la auditoría usa `uvx pip-audit@2.10.1` (antes, sin versión). Así el CI se comporta igual en cada ejecución y no descarga sin control una versión nueva, que podría venir con errores o comprometida.
- **Token de GitHub:** los dos pasos `actions/checkout` usan `persist-credentials: false`, para no dejar el `GITHUB_TOKEN` guardado en `.git/config` al alcance de los pasos siguientes.
- **Dependabot** (`.github/dependabot.yml`): cada lunes abre un PR agrupado hacia `develop` por ecosistema (`uv` en `/be`, pnpm en `/fe`, `github-actions`, imágenes de los Dockerfile y de `docker-compose.yml`). Solo propone versiones menores y parches; en Docker, solo parches. Así la regla de versiones exactas ya no significa "versiones que se quedan viejas": las actualizaciones llegan solas y el CI las prueba antes de aceptarlas. `eslint-plugin-react-hooks` se excluye temporalmente (ver la sección del issue #313).

La auditoría manual completa sigue recomendándose de vez en cuando, pero ahora hay tres capas: el CI (bloquea alertas nuevas), Dependabot (propone las actualizaciones) y esta revisión manual.

---

## Seguimiento — tiempo de espera en Dependabot y auditoría completa del frontend (2026-09-24)

Dos ajustes posteriores al issue #316:

- **`cooldown` de 7 días en Dependabot:** no propone una versión hasta que lleve una semana publicada. Protege contra el caso que ninguna auditoría puede detectar a tiempo: una versión **maliciosa recién publicada** (por ejemplo, porque le robaron la cuenta al autor de la librería). Mientras nadie la reporta, `pip-audit` y `pnpm audit` la dan por buena; en la práctica, la comunidad suele descubrirla y retirarla en pocos días.
- **El CI audita también las dependencias de desarrollo del frontend:** `pnpm audit` en vez de `pnpm audit --prod`. Desde el issue #313 están en 0, y una alerta en ellas sí afecta al equipo (la de `esbuild` permitía leer archivos en Windows a través de `pnpm dev`). Con esto, un PR de Dependabot que traiga una versión con una alerta **ya conocida** queda en rojo, tanto en el backend como en el frontend.

---

## Actualización — alertas nuevas en `source-map-js` y `mako` (2026-10-06)

El CI del PR de la opción "¿Administras un conjunto?" quedó en rojo sin que ese PR tocara dependencias: entre un PR y otro se publicaron dos alertas nuevas sobre versiones que ya estaban en los lockfiles. El CI hizo justo lo que debe hacer: bloquear.

- **Frontend — `source-map-js` 1.2.1 → 1.2.2** (GHSA-68fv-2mgg-jv7q, alta: un source map armado a propósito puede congelar el proceso). Llega como dependencia indirecta de Tailwind, PostCSS, Vite y jsdom; todos aceptan la 1.2.2 dentro de su rango, así que bastó con `pnpm update source-map-js --depth Infinity` (solo cambia `fe/pnpm-lock.yaml`, sin overrides).
- **Backend — `mako` 1.4.1 → 1.4.3** (CVE-2026-102991). Llega como dependencia de `alembic` (plantillas de migraciones); se corrigió con `uv lock --upgrade-package mako` (solo cambia `be/uv.lock`).

Verificado: `pnpm audit` y `pip-audit` en 0, y las suites completas de backend (602) y frontend (407) en verde.

---

## Actualización — `e2e/` entra a Dependabot y al CI (2026-10-07, issue #405, CN-066)

La carpeta `e2e/` (pruebas con Playwright, `@playwright/test` 1.63.0) tiene su propio `package.json` y `pnpm-lock.yaml`, pero ni Dependabot ni el CI la vigilaban: una alerta nueva en esa dependencia no habría avisado a nadie.

- **Dependabot** (`.github/dependabot.yml`): bloque `npm` para `/e2e`, con las mismas reglas que `/fe` (lunes, `cooldown` de 7 días, un PR agrupado hacia `develop`, sin saltos de versión mayor).
- **CI** (`.github/workflows/ci.yml`): paso `pnpm audit` con `working-directory: e2e`, dentro del job `frontend` (ya trae Node y pnpm 11.0.9). `pnpm audit` solo lee el lockfile, así que no hace falta instalar nada.
- **Reportes de Playwright:** `playwright-report/` y `test-results/` no se suben como artefacto, porque las trazas pueden contener las credenciales de las cuentas de prueba (quedó escrito en el `README.md` raíz, sección de pruebas).

Verificado: `pnpm audit` en `e2e/` da 0 vulnerabilidades (también sobre una copia solo con `package.json` y `pnpm-lock.yaml`, sin `node_modules`).

---

## Actualización — `follow-redirects` 1.16.1 en el lockfile del frontend (2026-10-21, issue #437)

El paso `pnpm audit` del CI dejó en rojo el PR de la investigación #437 con 2 alertas altas (GHSA-q3jh-wrc6-jgq8 y GHSA-8r9p-f939-6h3c) en `follow-redirects` 1.16.0, que llega como dependencia indirecta de `axios` (`.>axios>follow-redirects`). El PR no tocaba dependencias: la alerta se publicó después de que el lockfile quedó fijado en 1.16.0.

- **Qué se hizo:** `pnpm update follow-redirects --depth Infinity` en `fe/`. Solo cambió `fe/pnpm-lock.yaml` (1.16.0 a 1.16.1, la versión corregida). `axios` sigue en 1.20.0, que ya declaraba `follow-redirects ^1.16.0`, y `package.json` no cambió. No se agregó ninguna regla de `overrides` (se quitaron a propósito en el issue #313).
- **Verificado:** `pnpm audit` en `fe/`: **No known vulnerabilities found**. 516 pruebas del frontend y `pnpm build` pasan.

---

## Actualización — Pillow 13.0.0 y certifi 2026.10.19 en el backend (2026-10-21, issue #437)

El paso `pip-audit` del CI dejó en rojo el PR de la investigación #437 con 11 alertas en 2 paquetes: `pillow` 12.3.0 (9 alertas, `CVE-2026-112395` y otras, todas corregidas solo en 13.0.0, publicada el 2026-10-16) y `certifi` 2026.7.22 (`PYSEC-2026-4320`, corregida en 2026.10.19). El PR no tocaba dependencias: las alertas se publicaron después de fijar esas versiones.

- **Qué se hizo:** `pillow==12.3.0` pasó a `pillow==13.0.0` en `be/pyproject.toml` (es un salto de versión mayor, con versión exacta como pide `restricciones.md`), y `uv lock --upgrade-package pillow --upgrade-package certifi` actualizó `be/uv.lock`. `certifi` es una dependencia indirecta (no está en `pyproject.toml`); ningún otro paquete cambió.
- **Riesgo del salto mayor:** el proyecto solo usa la parte básica de Pillow (`Image.open`, `.verify()`, `.width`/`.height`, `Image.MAX_IMAGE_PIXELS`, `DecompressionBombError`, `UnidentifiedImageError`, `Image.new(...).save(...)` en las pruebas), todo en `app/utils/imagenes.py` y sus pruebas.
- **Verificado:** `pip-audit` con el mismo comando del CI: **No known vulnerabilities found**. 718 pruebas del backend pasan (cobertura 96.82%, umbral 96%) y `ruff` queda limpio.
- **Pendiente para las tarjetas del reporte de la agenda:** `fpdf2` depende de Pillow; al instalarla hay que comprobar que su versión es compatible con Pillow 13.

---

## Actualización — `fpdf2` y `pypdf` entran al backend (2026-10-21, issue #480)

Para el PDF del historial de la agenda se agregaron dos dependencias, ambas con versión exacta y de más de una semana de publicadas (misma regla de espera que usa Dependabot):

- **`fpdf2==2.8.9`** (producción, LGPL-3.0, publicada el 2026-09-29): trae `defusedxml` 0.7.1 y `fonttools` 4.67.0 como dependencias indirectas. Es puro Python y exige `Pillow>=8.3.2` sin tope superior; se probó con Pillow 13.0.0 (tablas, enlaces y varias páginas) y funciona.
- **`pypdf==6.20.1`** (solo desarrollo, BSD-3-Clause, publicada el 2026-10-12): lee el PDF generado en las pruebas. No se eligió la 6.21.2 porque salió el mismo día de la revisión.

**Verificado:** `pip-audit` con el mismo comando del CI (dependencias de producción) y también sobre producción más desarrollo: **No known vulnerabilities found**.

---

## Actualización — `pypdf` 6.21.1 en el backend (2026-10-22, issue #504)

La revisión de seguridad del 2026-10-22 (`pip-audit` sobre las dependencias del backend) encontró 4 vulnerabilidades en `pypdf` 6.20.1: `CVE-2026-113786`, `CVE-2026-113789`, `CVE-2026-113790` y `CVE-2026-113791`, todas corregidas en 6.21.1. El CI no la habría detectado: su paso `pip-audit` usa `--no-dev` y `pypdf` es solo de desarrollo.

- **Qué se hizo:** `pypdf==6.20.1` pasó a `pypdf==6.21.1` en `be/pyproject.toml` (versión exacta) y `uv lock --upgrade-package pypdf` actualizó `be/uv.lock`. Ningún otro paquete cambió.
- **Excepción a la espera de 7 días:** la 6.21.1 se publicó el 2026-10-17 (5 días antes), menos de la semana que exige el `cooldown` de Dependabot. Se adopta igual porque corrige vulnerabilidades conocidas y solo se usa en las pruebas. La 6.21.2 (2026-10-21) sigue descartada por ser demasiado nueva.
- **Verificado:** `pip-audit@2.10.1` sobre producción más desarrollo (`uv export --no-hashes`, `-s osv`): **No known vulnerabilities found**. 817 pruebas del backend pasan (cobertura 97.07%, umbral 96%) y `ruff` queda limpio.

---

## Actualización — `zod` 4.6.7 en el lockfile del frontend (2026-10-23)

El paso `pnpm audit` del CI quedó en rojo en `develop`, justo después de mergear el PR #536 (la investigación del chat de soporte), con 1 alerta alta: GHSA-mrhx-c7xc-m3w5 ("Zod can exhaust memory while validating oversized constrained collections"), en `zod` anterior a 4.6.6. El PR no tocaba dependencias y su CI había pasado unos 50 minutos antes: la alerta se publicó entre uno y otro. `zod` 4.6.5 llega como dependencia indirecta de `eslint-plugin-react-hooks` (`.>eslint-plugin-react-hooks>zod` y `.>eslint-plugin-react-hooks>zod-validation-error>zod`) y el proyecto no lo usa directamente.

- **Qué se hizo:** `pnpm update zod --depth Infinity` en `fe/`. Solo cambió `fe/pnpm-lock.yaml` (`zod` 4.6.5 a 4.6.7, y las referencias de `zod-validation-error`). `package.json` no cambió y no se agregó ninguna regla de `overrides` (se quitaron a propósito en el issue #313). `eslint-plugin-react-hooks` 7.0.1 y `zod-validation-error` aceptan `zod` 4.x dentro de su rango.
- **Versión elegida:** la 4.6.7, publicada el 2026-10-12 (11 días antes), así que cumple la espera de 7 días del `cooldown` de Dependabot. La 4.6.6 también corrige la alerta, pero la 4.6.7 es la última.
- **Verificado:** `pnpm audit` en `fe/`: **No known vulnerabilities found**. `pnpm lint` y `pnpm build` pasan, y las 684 pruebas del frontend también.

---

## Actualización — Dependabot revisa dos veces al mes (2026-10-28)

Dependabot abría PR cada lunes (hasta 6 por semana, uno por ecosistema) y el equipo ya no alcanzaba a revisarlos con calma. Dependabot no ofrece "cada dos semanas": solo `daily`, `weekly`, `monthly`, `quarterly`, `semiannually`, `yearly` y `cron`.

- **Qué se hizo:** los 6 bloques de `.github/dependabot.yml` pasan de `interval: "weekly"` (lunes) a `interval: "cron"` con `cronjob: "0 9 1,15 * *"` y `timezone: "America/Bogota"`: los días 1 y 15 de cada mes, a las 9 a. m.
- **Lo que no cambia:** el `cooldown` de 7 días, un PR agrupado por ecosistema, `target-branch: develop` y la exclusión de saltos de versión mayor.
- **Límite:** las revisiones no siempre caen en lunes. Una alerta de seguridad ya conocida la sigue atrapando el CI (`pip-audit` y `pnpm audit`), y Dependabot puede abrir PR de seguridad aparte del horario.
- **Cuándo se activa:** Dependabot solo lee el archivo desde `main`; el cambio rige cuando llegue ahí.

---

## Actualización — alerta de `picomatch` ignorada de forma temporal (2026-11-18)

> **Resuelto el 30 de noviembre de 2026:** GitHub retiró (*withdrawn*) el aviso GHSA-fc5q-39xc-vjpf el 18 de noviembre, y la regla `auditConfig.ignoreGhsas` se quitó de `fe/pnpm-workspace.yaml` (PR #721). `pnpm audit` da 0 alertas en `fe/` y en `e2e/`. Lo que sigue es el registro de lo que se hizo entonces.

El paso `pnpm audit` del CI quedó en rojo en todos los PR del frontend (se vio el 17 de noviembre) con 1 alerta alta: GHSA-fc5q-39xc-vjpf ("picomatch vulnerable to ReDoS through single-branch repeated extglobs"), en `picomatch` 4.0.7 o anterior. Llega como dependencia indirecta por `.>@tailwindcss/vite>vite>fdir>picomatch`; el proyecto no la usa directamente. La alerta se publicó el 19 de octubre y la base de GitHub no le da versión corregida (`first_patched_version` vacío): el registro de npm solo llega a la 4.0.7 (24 de agosto) y la 4.0.8 que sugiere `pnpm audit` no existe. Las pruebas de los PR no fallaban; fallaba solo este paso.

- **Qué se hizo:** se agregó `auditConfig.ignoreGhsas` con ese identificador en `fe/pnpm-workspace.yaml`, con su comentario. No se tocó `package.json`, `pnpm-lock.yaml` ni `ci.yml`. La regla vale igual en local y en CI.
- **Por qué es aceptable:** la librería solo llega por herramientas de compilación (Vite, Tailwind) y el ReDoS necesita un patrón de glob malicioso; aquí los patrones los escribe el proyecto, no el usuario final. Es un razonamiento, no una prueba.
- **Verificado:** `pnpm audit` en `fe/` termina con código 0 y dice `Severity: 1 high (1 ignored)`. `e2e/` no tiene esta alerta.
- **Es temporal:** quitar la regla cuando exista una versión de `picomatch` posterior a la 4.0.7 y subirla en `pnpm-lock.yaml` (`pnpm update picomatch --depth Infinity`), o revisarla a más tardar el 2 de diciembre de 2026. Cualquier otra alerta sigue haciendo fallar el paso.
- **Nota sobre el estado del paquete:** el repositorio `micromatch/picomatch` no está archivado (último commit el 27 de agosto de 2026), pero publica cada uno o dos meses y tiene muchos issues abiertos.
