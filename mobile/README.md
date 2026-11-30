# VerdeApp Móvil

Aplicación para celulares de VerdeApp, hecha con React Native y Expo. Vive en esta carpeta porque el repositorio es un monorepo: un mismo PR puede cambiar el backend (`be/`) y la app (`mobile/`).

## Estado

Carpeta preparada, sin proyecto todavía. El proyecto de Expo se crea en una tarjeta aparte, cuando estén decididos el gestor de paquetes (pnpm con Expo) y el sistema de estilos.

## Alcance inicial

Solo dos roles: **Residente** y **Reciclador**. Administrador de Conjunto y Administrador del Sistema llegan después.

## Reglas clave

- La app usa el **mismo backend y la misma base de datos** que la web (`be/`). Nunca se copia el backend.
- Los tokens de sesión se guardan en `expo-secure-store`, nunca en un almacenamiento común.
- Las mismas reglas del resto del repo aplican aquí: código en inglés, comentarios en español, versiones exactas de dependencias y pruebas con cada funcionalidad.

El detalle de las decisiones tecnológicas está en la sección "App móvil" del `CLAUDE.md` de la raíz.
