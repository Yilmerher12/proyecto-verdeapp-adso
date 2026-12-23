# Investigación — Adjuntar documentos (PDF, Word y Excel) desde el celular

<!--
  ¿Qué? Investigación del issue #848: si la app móvil debe dejar adjuntar documentos (no solo fotos), en qué
        formularios, qué tendría que cambiar y qué riesgos trae.
  ¿Para qué? Decidir con datos del código real antes de instalar una librería o tocar el backend. El issue se escribió
             pensando solo en PDF y suponiendo que el backend solo aceptaba imágenes; al revisar el código resultó que
             el backend ya acepta tres tipos de documento y la web ya los usa en dos formularios.
  ¿Impacto? La conclusión es hacerlo, pero solo en Comunicados del Administrador de Conjunto. El backend no cambia.
            Lo que no se pudo comprobar sin un teléfono está marcado como tal.
-->

**Issue:** [#848](https://github.com/Yilmerher12/proyecto-verdeapp-adso/issues/848)
**Fecha de consulta del código y de las fuentes:** 2026-12-16
**Rama:** `docs/movil-adjuntar-documentos`
**Estado:** propuesta para revisar con el equipo. Es una investigación: no instala nada ni cambia el backend.

---

## 1. Pregunta y respuesta corta

| Pregunta | Respuesta |
| --- | --- |
| ¿Solo PDF? | **No.** El backend ya acepta tres tipos de documento: PDF, Word (`.docx`) y Excel (`.xlsx`). La investigación los trata juntos. Los formatos viejos (`.doc`, `.xls`) no se aceptan y no se propone agregarlos. |
| ¿El backend necesita cambios? | **No.** `POST /api/v1/uploads/adjunto?permitir_documentos=true` ya valida, limita y cuenta esos archivos. |
| ¿Algún caso real necesita documentos? | **Sí, uno:** el Administrador de Conjunto que publica un comunicado y adjunta el documento de la alcaldía o de la empresa de aseo. El RF lo pide y la web ya lo permite. |
| ¿En qué formularios de la app? | **Solo en Comunicados del Administrador de Conjunto.** Agenda y Novedades quedan por decidir con el grupo. Soporte, Auditoría y todo lo de Residente y Reciclador se descartan. |
| ¿Qué hay que agregar a la app? | `expo-document-picker` (el selector de archivos del teléfono) y una función que suba el documento con `permitir_documentos=true`. |
| ¿Se agregó algo al proyecto? | No. Este documento solo decide. |

---

## 2. Qué hace hoy el backend

Todo esto se revisó en `be/app/utils/imagenes.py`, `be/app/routers/uploads.py`, `be/app/services/cuota_subidas_service.py`, `be/app/limpiar_adjuntos.py` y `be/app/main.py`.

- **Tipos aceptados.** Imágenes (JPG, PNG, WEBP) siempre. PDF, Word y Excel **solo si quien llama pide `permitir_documentos=true`** (`TIPOS_DOCUMENTO_PERMITIDOS`).
- **Quién puede subir documentos.** El Administrador de Conjunto y el Administrador del Sistema. **Residente y Reciclador solo suben imágenes**: el router les ignora `permitir_documentos` (`ROLES_SOLO_IMAGEN`).
- **Cómo se valida.** El `Content-Type` que declara el cliente no se cree: se revisa el contenido real.
  - Imagen: se abre con Pillow, con tope de 25 millones de píxeles.
  - PDF: el archivo debe empezar con la firma `%PDF-`.
  - Word y Excel: el archivo debe empezar con la firma de un ZIP, porque por dentro son ZIP.
- **Tamaño.** Tope de 5 MB, leído con un byte de más para no cargar archivos enormes en memoria.
- **Cuota por usuario** (tabla `archivos_subidos`). El Administrador de Conjunto y el del Sistema: 30 archivos por minuto y 30 por día. Residente y Reciclador: 3 por minuto y 5 por día. Además hay un límite de 30 por minuto por dirección IP.
- **Cómo se sirven.** Todo lo que sale de `/uploads/` lleva `Content-Security-Policy: default-src 'none'; sandbox` y `X-Content-Type-Options: nosniff`. Los `.pdf`, `.docx` y `.xlsx` llevan además `Content-Disposition: attachment`: el navegador los **descarga** en vez de abrirlos.
- **Limpieza.** `uv run python -m app.limpiar_adjuntos --simular` lista los adjuntos que ninguna fila usa. Ya incluye `Comunicado.url_adjunto`.

**Límites que ya existen y conviene saber:** Word y Excel solo se comprueban como «ZIP real». El backend no abre el ZIP, así que no distingue un Word de un Excel ni de un ZIP cualquiera con otra extensión. Está documentado en el propio código como una decisión de tamaño del proyecto. La defensa es que el archivo se sirve como descarga, dentro de un sandbox y sin ejecutarse.

---

## 3. Qué hace hoy la web

- `fe/src/components/ui/ImagenAdjuntaField.tsx` tiene la opción `permitirDocumentos` (issue #194).
- La usan **dos** formularios: Comunicados del Administrador de Conjunto (`AdminConjuntoComunicadosPage.tsx`) y la guía de apoyo del contenido educativo (`GuiaApoyoField.tsx`).
- **No** la usan Agenda, Novedades ni ninguno de Residente o Reciclador: ahí solo se adjunta una imagen.

---

## 4. Qué hace hoy la app móvil

- **Adjuntar.** `mobile/src/hooks/use-imagen-adjunta.ts` elige una foto con `expo-image-picker` (`mobile/src/imagenes/selector.ts`) y la sube a `POST /api/v1/uploads/adjunto` **sin** `permitir_documentos`. `mobile/src/api/subida.ts` además rechaza en el teléfono todo lo que no sea JPG, PNG o WEBP (`TIPOS_DE_IMAGEN`).
- **Ver.** Un adjunto que no es imagen se muestra con el botón «Ver adjunto» (`MiniaturaImagen`), que lo abre con el navegador del teléfono. Como el backend lo manda como descarga, el teléfono lo baja y lo abre con la aplicación que tenga para ese formato. Esto último **no se probó en un teléfono**.
- **El formulario de Comunicados** (`FormularioComunicado.tsx`) ya guarda `url_adjunto` en el mismo campo que usa la web.
- **Hoy no existe** ningún selector de documentos en la app.

---

## 5. En qué formularios tendría sentido

| Formulario | Quién lo usa | ¿Documentos en la web? | ¿Lo pide un requisito? | ¿Lo permite el backend? | Conclusión |
| --- | --- | --- | --- | --- | --- |
| **Comunicados** | Administrador de Conjunto | Sí | **Sí:** RQF-014 (paso 4) dice «imagen, PDF, Word o Excel» | Sí | **Hacerlo** |
| Tema de la agenda | Administrador de Conjunto | No | No | Sí (el rol puede) | Por decidir con el grupo; no hay caso real todavía |
| Novedades (publicar) | Administrador del Sistema | No | No | Sí (el rol puede) | Por decidir; no hay caso real todavía |
| Contenido educativo (guía de apoyo) | Administrador del Sistema | Sí | Sí (RQF-010) | Sí | No existe en la app todavía; se vería cuando se construya |
| Soporte técnico, «Mis novedades» | Residente y Reciclador | No | No | **No** (solo imagen) | Descartar |
| Auditoría (evidencias) | Reciclador | No | No | **No**, a propósito | Descartar |

**Sobre adjuntar las fotos de una auditoría dentro de un Word.** Se descarta por tres razones:
1. El backend dice en su código que la evidencia de una auditoría debe ser «solo imágenes reales, nunca un documento».
2. Las fotos pegadas dentro de un `.docx` no se verían con el visor de imágenes con zoom de la app; habría que descargar el archivo.
3. Un Word no se puede validar a fondo (solo se comprueba que sea un ZIP). Una foto sí se valida con Pillow.

Si el problema real fuera «el Reciclador necesita más fotos por auditoría», se resuelve con más fotos, no con documentos.

---

## 6. La librería

| Opción | Compatible con Expo Go y el SDK 58 | Dependencias | Veredicto |
| --- | --- | --- | --- |
| **`expo-document-picker`** `~58.0.5` | **Sí, según la lista de Expo.** Figura en `bundledNativeModules.json` del SDK 58, la misma lista donde está `expo-image-picker`; por eso `expo install` la deja en una versión probada con el SDK. | Ninguna propia; solo pide `expo` como peer. Licencia MIT. | **Recomendada** |
| `@react-native-documents/picker` `12.1.0` (antes `react-native-document-picker`, que npm marca como renombrada) | No figura en la lista de Expo; probablemente pide una compilación propia y no corre en Expo Go. | Sin revisar. | Descartada: sin ventaja y rompería el flujo de pruebas con Expo Go |
| `expo-image-picker` (ya instalada) | Sí | Ninguna nueva | No sirve: solo elige fotos y videos, no documentos |

**Cómo se usaría.** `getDocumentAsync({ type: [...], copyToCacheDirectory: true })` abre el selector de archivos del teléfono y devuelve el nombre, el tipo, el tamaño y una ruta temporal. Ese resultado tiene la misma forma que el `ArchivoParaSubir` que ya espera `subirMultipart` (`uri`, `name`, `type`, `size`), así que la subida se reutiliza tal cual.

**`pnpm audit`.** No se puede ejecutar sin agregar el paquete al proyecto, y esta tarjeta no lo hace. Como no trae dependencias propias, no se esperan vulnerabilidades nuevas; se confirma en el issue de implementación. **No se probó en un teléfono.**

---

## 7. Riesgos y cómo quedan cubiertos

| Riesgo | Cómo queda |
| --- | --- |
| Un archivo que se hace pasar por PDF o Word | El backend revisa la firma real del archivo, no solo el tipo que declara. |
| Un ZIP cualquiera con extensión `.docx` | Pasa la validación del backend (solo se mira que sea ZIP). Se sirve como descarga, con `nosniff` y sandbox; no se ejecuta. Riesgo aceptado por el equipo ya en el backend. |
| Archivos enormes | Tope de 5 MB en el servidor. En la app se debe avisar antes de subir, como ya se hace con las fotos. |
| Llenar el disco | La cuota por usuario y por minuto del backend. La app debe mostrar el mensaje del 429 con claridad. |
| Archivos que nadie usa (el usuario sube y cancela) | `limpiar_adjuntos` ya los detecta; es una tarea manual. No cambia. |
| Que un Residente o Reciclador suba un documento | Imposible: el backend lo bloquea por rol. |
| Que el teléfono no tenga una app para abrir un `.docx` o un `.xlsx` | Pasa hoy con los adjuntos que sube la web. El usuario puede instalar una o descargarlo en otro equipo. No se arregla en la app. |

---

## 8. Recomendación

**Hacerlo, con alcance corto.**

1. **Qué:** que el Administrador de Conjunto pueda adjuntar un PDF, un Word o un Excel a un comunicado desde la app, como ya puede desde la web.
2. **Dónde:** solo el formulario de Comunicados.
3. **Qué no:** no cambiar el backend, no abrir documentos dentro de la app, y no adjuntar documentos en ningún formulario de Residente o Reciclador.
4. **Agenda y Novedades:** posponerlas hasta que alguien describa un caso real. La web tampoco los tiene.

---

## 9. Issues de implementación que nacen de este documento

Se crean en GitHub, no desde Claude.

1. **Adjuntar un documento en Comunicados del Administrador de Conjunto (app móvil).** Tamaño estimado S.
   - Agregar `expo-document-picker` con versión exacta (`expo install` y quitar el `~`) y correr `pnpm audit`.
   - En `use-imagen-adjunta.ts` (o un hook hermano), subir con `?permitir_documentos=true` y aceptar `application/pdf`, `.docx` y `.xlsx` además de las imágenes; `subida.ts` hoy rechaza todo lo que no sea imagen.
   - Un botón «Adjuntar documento» junto al de la foto, con el límite de 5 MB y los mensajes de cuota.
   - Textos en `es.json` y `en.json` con las mismas claves.
   - Pruebas de Jest.
   - Probar en Expo Go con un PDF, un Word y un Excel, y abrirlos desde «Ver adjunto».
   - Documentar en `mobile/README.md`.
2. **Decidir si la agenda y las novedades del Administrador del Sistema aceptan documentos.** Solo si el grupo describe un caso real; si no, se descarta.

---

## 10. Decisiones tomadas (resumen)

- La investigación trata PDF, Word y Excel, no solo PDF.
- El backend no cambia.
- Solo Comunicados del Administrador de Conjunto lleva documentos en la primera versión.
- La librería recomendada es `expo-document-picker`, la que Expo ya valida para el SDK 58.
- No se adjuntan documentos en formularios de Residente ni de Reciclador, ni como evidencia de auditoría.

---

## 11. Fuentes

- Código del repositorio revisado el 2026-12-16: `be/app/utils/imagenes.py`, `be/app/routers/uploads.py`, `be/app/services/cuota_subidas_service.py`, `be/app/limpiar_adjuntos.py`, `be/app/main.py`, `fe/src/components/ui/ImagenAdjuntaField.tsx`, `fe/src/components/ui/GuiaApoyoField.tsx`, `mobile/src/hooks/use-imagen-adjunta.ts`, `mobile/src/api/subida.ts`, `mobile/src/imagenes/selector.ts`.
- `docs/requisitos/RFs/RQF-014_gestionar_comunicados_conjunto.md` (paso 4 del flujo) y `RQF-010 — Gestionar Contenido Educativo.md`.
- Registro de npm (`npm view`, 2026-12-16): `expo-document-picker@58.0.5` (MIT, sin dependencias propias, peer `expo`) y `react-native-document-picker` (marcada como renombrada a `@react-native-documents/picker`).
- `mobile/node_modules/expo/bundledNativeModules.json` del SDK 58: `expo-document-picker ~58.0.5`.
