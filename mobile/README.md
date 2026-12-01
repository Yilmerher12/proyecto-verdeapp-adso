# VerdeApp Móvil

Aplicación para celulares de VerdeApp, hecha con React Native y Expo (SDK 58). Vive en esta carpeta porque el repositorio es un monorepo: un mismo PR puede cambiar el backend (`be/`) y la app (`mobile/`).

## Estado

Proyecto de Expo creado, con una sola pantalla provisional. Faltan el esqueleto de la app (colores, idiomas, almacenamiento seguro del token y login), las pantallas reales, y las pruebas con Jest. El CI ya revisa esta carpeta (job `Mobile (tsc + eslint + prettier)` en `.github/workflows/ci.yml`) y Dependabot propone sus actualizaciones. La decisión de cómo crearlo está en `docs/gestion-proyecto/investigacion-expo-con-pnpm.md`.

## Alcance inicial

Solo dos roles: **Residente** y **Reciclador**. Administrador de Conjunto y Administrador del Sistema llegan después.

## Comandos

Se corren desde esta carpeta (`mobile/`), con `pnpm`, nunca `npm` ni `yarn`:

```bash
pnpm install        # instalar dependencias
pnpm start          # servidor de desarrollo de Expo; muestra un QR para abrir la app en Expo Go
pnpm typecheck      # revisa los tipos de TypeScript sin compilar
pnpm lint           # eslint con la configuración de Expo
pnpm format         # prettier --write
pnpm format:check   # prettier --check
```

Para ver la app en un teléfono: instala **Expo Go** (Play Store o App Store), conecta el teléfono y el computador a la misma red Wi-Fi, corre `pnpm start` y escanea el QR. Expo Go debe soportar el SDK 58 (se ve en la propia app de Expo Go).

## Reglas clave

- La app usa el **mismo backend y la misma base de datos** que la web (`be/`). Nunca se copia el backend.
- Los tokens de sesión se guardan en `expo-secure-store`, nunca en un almacenamiento común.
- Es un proyecto pnpm independiente, igual que `fe/` y `e2e/`: tiene su propio `package.json`, `pnpm-lock.yaml` y `node_modules`. `pnpm-workspace.yaml` solo guarda ajustes de pnpm (`nodeLinker: hoisted`); no es un workspace de varios proyectos.
- Las mismas reglas del resto del repo aplican aquí: código en inglés, comentarios en español, versiones exactas de dependencias (sin `^` ni `~`) y pruebas con cada funcionalidad.
- Las versiones de las librerías de Expo las fija el SDK 58. Para agregar una librería de Expo se usa `pnpm exec expo install <paquete>`, y después se quita el `^` o `~` del `package.json`.

El detalle de las decisiones tecnológicas está en la sección "App móvil" del `CLAUDE.md` de la raíz.
