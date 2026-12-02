# VerdeApp Móvil

Aplicación para celulares de VerdeApp, hecha con React Native y Expo (SDK 58). Vive en esta carpeta porque el repositorio es un monorepo: un mismo PR puede cambiar el backend (`be/`) y la app (`mobile/`).

## Estado

Proyecto de Expo creado, con una sola pantalla provisional que ya usa el tema de colores (claro y oscuro, en `src/constants/theme.ts` y `src/hooks/use-theme.ts`) con idiomas (español e inglés según el teléfono, en `src/i18n/`) y con Jest configurado. Faltan el resto del esqueleto de la app (almacenamiento seguro del token y login) y las pantallas reales. El CI ya revisa esta carpeta (job `Mobile (tsc + eslint + prettier)` en `.github/workflows/ci.yml`) y Dependabot propone sus actualizaciones. La decisión de cómo crearlo está en `docs/gestion-proyecto/investigacion-expo-con-pnpm.md`.

## Alcance inicial

Las pantallas se construyen primero para **Residente** y **Reciclador**. Las de Administrador de Conjunto y Administrador del Sistema llegan después. El login funciona para los 4 roles: un rol sin pantallas todavía ve un aviso sencillo y el botón de cerrar sesión.

## Comandos

Se corren desde esta carpeta (`mobile/`), con `pnpm`, nunca `npm` ni `yarn`:

```bash
pnpm install        # instalar dependencias
pnpm start          # servidor de desarrollo de Expo; muestra un QR para abrir la app en Expo Go
pnpm typecheck      # revisa los tipos de TypeScript sin compilar
pnpm lint           # eslint con la configuración de Expo
pnpm format         # prettier --write
pnpm format:check   # prettier --check
pnpm test           # pruebas con Jest (jest-expo); las pruebas viven en src/__tests__/
```

Para ver la app en un teléfono: instala **Expo Go** (Play Store o App Store), conecta el teléfono y el computador a la misma red Wi-Fi, corre `pnpm start` y escanea el QR. Expo Go debe soportar el SDK 58 (se ve en la propia app de Expo Go).

## Idiomas y textos

La app usa español (por defecto) e inglés, según el idioma del teléfono (`expo-localization`). Si el teléfono está en otro idioma, se usa español. Es la misma lista y el mismo `i18next` que la web.

- Los textos viven en `src/i18n/locales/es.json` y `en.json`, con **las mismas claves que `fe/src/locales/`** (por ejemplo `common.save`). Solo se copian los textos que la app usa; cada pantalla nueva agrega los suyos.
- Ningún texto visible va escrito directo en una pantalla: se pide con `const { t } = useTranslation()` y `t("common.save")`. La única excepción es el nombre de la marca, "VerdeApp".
- Para agregar un texto: se pone la clave en **los dos** archivos. Una prueba (`src/__tests__/i18n.test.ts`) falla si a un idioma le falta una clave que tiene el otro.
- La sección `inicio` solo existe en la app (la pantalla inicial); el resto de las claves viene de la web.
- Los mensajes de error que escribe el backend (`detail`) llegan siempre en español, aunque el teléfono esté en inglés.

## Sesión y conexión con el backend

- **Login:** `src/app/login.tsx`. Sirve para los 4 roles. Después de entrar, la app pide `GET /users/me` y muestra la pantalla inicial; si el rol aún no tiene pantallas (Administrador de Conjunto y del Sistema), ve un aviso.
- **Tokens:** `src/auth/tokens.ts` los guarda en `expo-secure-store`. La sesión **solo funciona en Android e iPhone**: en la web ese almacén no existe y se muestra siempre el login.
- **Cliente de peticiones:** `src/api/cliente.ts`. Manda `X-Client: mobile` siempre y `Authorization: Bearer <token de acceso>` cuando hay sesión. Si el backend responde 401, renueva la sesión una sola vez (aunque fallen varias peticiones juntas) y repite la petición; si no puede renovar, borra los tokens y vuelve al login.
- **Estado de la sesión:** `src/auth/SesionProvider.tsx`, usado con `useSesion()`. La navegación (`src/app/_layout.tsx`) cambia sola entre login y pantalla inicial con `Stack.Protected`.
- **Dirección del backend:** variable `EXPO_PUBLIC_API_URL` (por defecto `http://localhost:8000`). En un teléfono `localhost` es el propio teléfono: para probar contra el backend local hay que poner la IP del computador, por ejemplo en PowerShell `$env:EXPO_PUBLIC_API_URL = "http://192.168.20.22:8000"` antes de `pnpm start`. **Ojo:** por diseño el backend solo acepta conexiones del propio computador (`docker-compose.yml` publica el puerto como `127.0.0.1:8000`, y `uvicorn` escucha en `127.0.0.1` si no se le dice otra cosa), así que un teléfono no puede llegar a él con los comandos normales. Para probar en un teléfono real contra el backend local hay que abrirlo a la red a propósito, solo mientras se prueba: `uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000` (sin Docker) y dejar que el firewall de Windows lo permita (la Wi-Fi debería estar marcada como red privada). Con un backend desplegado en un servidor, la app solo necesita su URL en `EXPO_PUBLIC_API_URL`.
- **Pruebas:** `src/test-utils/adaptador-falso.ts` hace que el cliente responda lo que cada prueba necesita, sin backend.

## Reglas clave

- La app usa el **mismo backend y la misma base de datos** que la web (`be/`). Nunca se copia el backend.
- Los tokens de sesión se guardan en `expo-secure-store`, nunca en un almacenamiento común.
- Es un proyecto pnpm independiente, igual que `fe/` y `e2e/`: tiene su propio `package.json`, `pnpm-lock.yaml` y `node_modules`. `pnpm-workspace.yaml` solo guarda ajustes de pnpm (`nodeLinker: hoisted`); no es un workspace de varios proyectos.
- Las mismas reglas del resto del repo aplican aquí: código en inglés, comentarios en español, versiones exactas de dependencias (sin `^` ni `~`) y pruebas con cada funcionalidad.
- `react-server-dom-webpack` está en `devDependencies` solo porque `jest-expo` lo pide. Se fijó en la 19.3.1 porque la 19.3.0 tiene una alerta crítica. `pnpm peers check` avisa que esa versión pide React 19.3.1 y el SDK 58 fija la 19.3.0: es solo un aviso, y se resuelve cuando Expo suba React.
- Las versiones de las librerías de Expo las fija el SDK 58. Para agregar una librería de Expo se usa `pnpm exec expo install <paquete>`, y después se quita el `^` o `~` del `package.json`.

El detalle de las decisiones tecnológicas está en la sección "App móvil" del `CLAUDE.md` de la raíz.
