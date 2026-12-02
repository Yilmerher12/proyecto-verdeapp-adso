<!--
  Título del PR en inglés, descripción en español.
  PR de tests del bootcamp: agrega ?template=tests.md a la URL del PR para usar la plantilla de tests.
-->

## ¿Qué cambia y por qué?

<!-- Explica el problema y la solución en pocas líneas, sin pegar código. -->

## Issue relacionado

<!-- Número de la tarjeta. "Closes #N" no la cierra sola (el PR va a develop): muévela a Done a mano. -->

## Tipo de cambio

- [ ] `feat` — funcionalidad nueva
- [ ] `fix` — corrección de un error
- [ ] `docs` — documentación o investigación
- [ ] `chore` — mantenimiento
- [ ] `content` — contenido educativo o datos
- [ ] `test` — pruebas

## Checklist

- [ ] La rama salió de `develop` actualizado y el PR va hacia `develop`
- [ ] Agregué o actualicé las pruebas que correspondían
- [ ] Las pruebas y el lint pasan en local
- [ ] Actualicé la documentación afectada (README, `docs/requisitos/` con su campo Estado, diagramas)
- [ ] Si hay migración de Alembic, la revisé a mano y dejé el comando para actualizar la BD
- [ ] Si cambié un endpoint o un schema del backend, regeneré `be/openapi.json` y los tipos de `fe/` y `mobile/` (`uv run python -m app.generar_openapi`, y `pnpm generate:api` en cada una) y subí los archivos
- [ ] Si el cambio es de interfaz: probé modo claro y oscuro, y las claves `es` y `en` de i18n

## ¿Cómo lo pruebo?

<!-- Pasos para comprobar el cambio a mano, con la cuenta de prueba de cada rol que aplique. -->
