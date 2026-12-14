# VerdeApp Móvil

Aplicación para celulares de VerdeApp, hecha con React Native y Expo (SDK 58). Vive en esta carpeta porque el repositorio es un monorepo: un mismo PR puede cambiar el backend (`be/`) y la app (`mobile/`).

## Estado

Proyecto de Expo con la **base de la app construida** (issue #786): la navegación por rol, el encabezado con campana y foto, la pantalla «Cuenta», el perfil (ver, editar y cambiar la foto) y «Cambiar contraseña» (issue #804), las notificaciones de la campana (issue #805, con la tabla de tipo a pantalla en `src/notificaciones/ruta.ts`), «Soporte técnico» (issue #792), el Inicio del Residente con «Reportar SHUT lleno» y «Mi conjunto» (issue #788), el Desempeño del Residente con la gráfica de barras por semana (issue #789), los Avisos del Residente y del Reciclador (issue #790), el Directorio del Residente y los Puntos del Reciclador (issue #791), el Inicio del Reciclador con invitaciones, conjuntos y los 4 botones de aviso (issue #793), las Auditorías del Reciclador con su formulario de fotos (issue #794), el Inicio del Administrador de Conjunto con la lista de sus conjuntos y el «Resumen» de cada uno (issue #795), las pestañas «Avisos» y «Recicladores», «Invitar reciclador» y «Solicitar otro conjunto» (issue #796), los Comunicados del Administrador de Conjunto (issue #797), su Desempeño con «Descargar PDF» y sus Novedades (issue #799), su Agenda del comité con descarga en PDF y CSV (issue #798), el Inicio del Administrador del Sistema con la lista de usuarios (issue #800), sus Solicitudes de soporte y de desvinculación (issue #801), los estados comunes, la lista con scroll infinito y la subida de archivos (secciones de abajo). Las pantallas de cada barra son todavía de relleno («Esta pantalla está en construcción»); se construyen con los issues de cada rol (Residente, Reciclador, Administrador de Conjunto y Administrador del Sistema), a partir de los prototipos en `docs/gestion-proyecto/prototipo-*-movil.md`. Ya existen también el tema claro y oscuro (`src/constants/theme.ts` y `src/hooks/use-theme.ts`), los idiomas (español e inglés, en `src/i18n/`), Jest, y el componente `src/components/SelectorConjunto.tsx` (fila que abre una hoja desde abajo para elegir entre «mis conjuntos», con buscador desde 6; issue #775), que usan Soporte técnico (issue #792) y el filtro de localidad del Directorio (issue #791). El CI revisa esta carpeta (job `Mobile (tsc + eslint + prettier)` en `.github/workflows/ci.yml`) y Dependabot propone sus actualizaciones. La decisión de cómo crearlo está en `docs/gestion-proyecto/investigacion-expo-con-pnpm.md`.

## Alcance inicial

Las pantallas se construyen primero para **Residente** y **Reciclador**. Las de Administrador de Conjunto y Administrador del Sistema llegan después. El login funciona para los 4 roles: un rol sin pantallas todavía ve un aviso sencillo y el botón de cerrar sesión.

## Comandos

Se corren desde esta carpeta (`mobile/`), con `pnpm`, nunca `npm` ni `yarn`:

```bash
pnpm install        # instalar dependencias
pnpm start          # servidor de desarrollo de Expo; muestra un QR para abrir la app en Expo Go
pnpm typecheck      # revisa los tipos de TypeScript sin compilar
pnpm generate:api   # regenera los tipos de la API (src/api/esquema-api.ts) desde ../be/openapi.json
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

- **Login:** `src/app/login.tsx`. Sirve para los 4 roles. Después de entrar, la app pide `GET /users/me` y lleva a la persona a la carpeta de su rol (ver «Navegación por rol»).
- **Tokens:** `src/auth/tokens.ts` los guarda en `expo-secure-store`. La sesión **solo funciona en Android e iPhone**: en la web ese almacén no existe y se muestra siempre el login.
- **Cliente de peticiones:** `src/api/cliente.ts`. Manda `X-Client: mobile` siempre y `Authorization: Bearer <token de acceso>` cuando hay sesión. Si el backend responde 401, renueva la sesión una sola vez (aunque fallen varias peticiones juntas) y repite la petición; si no puede renovar, borra los tokens y vuelve al login.
- **Estado de la sesión:** `src/auth/SesionProvider.tsx`, usado con `useSesion()`. La navegación (`src/app/_layout.tsx`) cambia sola entre login y pantalla inicial con `Stack.Protected`.
- **Dirección del backend:** variable `EXPO_PUBLIC_API_URL` (por defecto `http://localhost:8000`). En un teléfono `localhost` es el propio teléfono: para probar contra el backend local hay que poner la IP del computador, por ejemplo en PowerShell `$env:EXPO_PUBLIC_API_URL = "http://192.168.20.22:8000"` antes de `pnpm start`. Sin barra al final. Con un backend desplegado en un servidor, la app solo necesita su URL en esta variable. Para probar contra el backend local en un teléfono real, ver "Probar en un teléfono real" más abajo.
- **Pruebas:** `src/test-utils/adaptador-falso.ts` hace que el cliente responda lo que cada prueba necesita, sin backend.

## Tipos de la API (generados)

Los tipos de **lo que responde el backend** no se escriben a mano: se generan de `be/openapi.json` (la descripción completa de la API, ver `be/README.md` sección 10.5) con `openapi-typescript`. El archivo `src/api/esquema-api.ts` está en el repositorio, trae el aviso "auto-generated" y **no se edita**.

- Se usan así: `export type Perfil = components["schemas"]["PerfilResponse"]` (ver `src/auth/SesionProvider.tsx`) y `Tokens` en `src/auth/tokens.ts`. Las pruebas arman el perfil con `perfilDePrueba()` (`src/test-utils/perfil.ts`), que trae los 15 campos reales.
- Si el backend cambia o quita un campo, `pnpm typecheck` falla en el código que lo usa, en vez de romper una pantalla en silencio.
- **Cuando cambie un endpoint o un schema del backend:** en `be/` correr `uv run python -m app.generar_openapi`, luego `pnpm generate:api` aquí (y en `fe/`) y subir los archivos que cambien. El CI regenera los tipos y deja el PR en rojo si el archivo subido no coincide.
- Los campos que el backend declara con valor por defecto aparecen como opcionales (`campo?: ...`) aunque la respuesta siempre los trae: se leen con `?.` o `?? valor`.

## Navegación por rol

- Cada rol tiene su carpeta de rutas en `src/app/`: `residente/` (rol 2), `reciclador/` (3), `admin-conjunto/` (4) y `admin-sistema/` (1), cada una con su `_layout.tsx` (la barra de pestañas de abajo) y una pantalla por botón. Las carpetas **no llevan paréntesis**: así cada rol tiene direcciones propias (`/residente/avisos`) y no chocan entre sí. `src/app/index.tsx` lleva a cada persona a la carpeta de su rol.
- `src/app/(comun)/` tiene las pantallas de los cuatro roles (`cuenta`, `perfil`, `cambiar-contrasena`, `notificaciones`); se abren por encima de la barra, con flecha de volver.
- Una pantalla de la carpeta de un rol que **no lleva botón en la barra** (por ejemplo `residente/desempeno.tsx`, que se abre desde la tarjeta «Mi conjunto») se declara en `internas` de `<BarraDePestanas>` (`residente/_layout.tsx`). Se esconde con `tabBarButton: () => null`; **no** con `href: null`, porque en Expo Router 58 esa pestaña queda «oculta» y navegar a ella redirige.
- `src/navegacion/barras.ts` es la **única tabla** que dice qué carpeta le toca a cada `role_id` y qué botones lleva cada barra. Para agregar un botón: crear su archivo en la carpeta del rol y anotarlo ahí, con su texto en `es.json` y `en.json`.
- La guarda está en `src/app/_layout.tsx` (`Stack.Protected` por `role_id`): una persona no puede abrir las rutas de otro rol. El encabezado de la barra lleva la campana (con el número de sin leer) y la foto, que abre «Cuenta» (`src/components/EncabezadoAcciones.tsx`).
- «Cuenta» guarda el idioma y el tema elegidos en el teléfono (`src/preferencias/preferencias.ts`, en `expo-secure-store`). Sin elección, la app sigue al teléfono.

## Estados comunes y listas

- **Toda pantalla envuelve su contenido en `<Pantalla>`** (`src/components/Pantalla.tsx`): pone la franja roja «Sin conexión con el servidor» justo debajo del encabezado. La franja se prende cuando una petición no recibe respuesta y se quita cuando una recibe cualquiera (`src/api/conexion.ts`, enganchado en `cliente.ts`); no usa ninguna librería de red.
- `src/components/EstadosComunes.tsx` trae `EstadoVacio` (lo que irá ahí, con el texto de cada pantalla), `EstadoErrorServidor` (5xx, con «Reintentar»), `EstadoSinPermiso` (403), `EstadoDeError` (elige entre ellos según el error, con `tipoDeError`) y `EsqueletoLista` (cargando).
- **Listas largas:** `<ListaPaginada pedir={(limit, offset) => ...} clave="filtros" ... />` (`src/components/ListaPaginada.tsx`, lógica en `src/hooks/use-paginado.ts`). Pide bloques de 20 a un endpoint que responda `{ items, total }`, pide el siguiente al llegar al final, conserva lo visto si falla («No se pudo cargar más. Reintentar»), se recarga al deslizar hacia abajo y se reinicia cuando cambia `clave` (filtros o búsqueda). Con `directorio` muestra el contador arriba y «Volver arriba». El `encabezado` (buscador, filtros) queda fijo arriba. La `cabecera` es un bloque largo (resumen, gráfica) que va arriba de la lista **y se desplaza con ella**: una lista no puede ir dentro de otra pantalla con scroll, así que una pantalla con bloques y una lista larga usa `cabecera`.

## Avisos (comunicados y novedades)

- `src/components/PantallaAvisos.tsx` es la pantalla «Avisos» del Residente y del Reciclador (los dos archivos `avisos.tsx` solo la exportan): dos pestañas de solo lectura, «Comunicados» y «Del sistema». `/…/avisos?vista=sistema` abre directo «Del sistema» (lo usa el aviso de una novedad en `src/notificaciones/ruta.ts`).
- «Comunicados» (`ListaComunicados`) pide `GET /comunicados/feed`, que devuelve **todos** los activos sin paginar. Las reglas (urgentes fijados, máximo 3; filtro y secciones «Esta semana» y «Anteriores» solo con 4 o más) están en `src/comunicados/organizar.ts`, copia de `fe/src/lib/organizarComunicados.ts`. Tocar una tarjeta abre `/comunicado?id=...` (`DetalleComunicado`), que busca el comunicado entre los activos.
- «Del sistema» (`ListaNovedades`) usa `GET /novedades/feed` con `<ListaPaginada>`. Es una pieza reutilizable: el botón «Novedades» del Administrador de Conjunto (issue #799) la pone tal cual.
- Los adjuntos se abren con `abrirArchivo()` (`src/api/abrir-archivo.ts`): pasa siempre por `urlDeArchivo()` y usa el navegador interno de `expo-web-browser`; una ruta no segura no muestra el botón. El video de una novedad es un botón «Ver video» que abre el enlace en el navegador (`abrirVideo()`, solo enlaces de YouTube válidos, `src/api/youtube.ts`): el video incrustado queda para después.

## Directorio y puntos de acopio

- `src/app/residente/directorio.tsx` es el Directorio del Residente con dos pestañas: «Recicladores» (`ListaRecicladores`) y «Puntos de acopio» (`ListaPuntosAcopio`). `src/app/reciclador/puntos.tsx` es la misma lista de puntos, sin la pestaña de Recicladores y con el texto propio de «¿Qué es una ECA?» (`rol="reciclador"`).
- «Recicladores» pide `GET /directorio/recicladores` (una lista simple, no `{items, total}`, con `limit` hasta 100 y sin `offset`): se arma el formato de `<ListaPaginada>` con el total igual a lo recibido. La localidad es fija: sale del perfil y además el servidor la fuerza para el Residente. El teléfono solo llega si el reciclador lo autorizó; «Llamar» abre el marcador (`tel:`).
- «Puntos de acopio» usa `GET /directorio/puntos-acopio` con `<ListaPaginada directorio>` (contador y «Volver arriba»). El buscador espera 350 ms después de la última letra y el filtro de localidad reutiliza `<SelectorConjunto>` con sus propios textos (`textos`); empieza en «Todas las localidades» para los dos roles.
- La ficha (`FichaPuntoAcopio`, pantalla `src/app/(comun)/punto-acopio.tsx`) no tiene endpoint propio: la lista le pasa los datos como parámetros de la dirección. «Cómo llegar» abre Google Maps con la dirección y «Copiar dirección» usa `expo-clipboard`. Los enlaces (`tel:`, `mailto:` y Maps) se arman en `src/directorio/enlaces.ts` y devuelven `null` si el dato no sirve. El Administrador del Sistema la reutilizará en el issue #803.

## Inicio del Reciclador

- `src/app/reciclador/index.tsx` es el Inicio: de arriba a abajo, las invitaciones pendientes (`TarjetaInvitacion`), la tarjeta «Auditoría semanal pendiente» (`TarjetaAuditoriaPendiente`), el conjunto que atiende con su estado (`TarjetaConjuntoReciclador`) y los 4 botones de aviso (`BotonesDeAviso`). Las invitaciones y la auditoría solo salen si hay algo.
- `useInicioReciclador` pide juntas cuatro cosas (`mis-invitaciones`, `mis-conjuntos-autorizados`, `mi-estado-reciclador` y `auditorias-conjunto/mias/ultimas`) con `allSettled`: si una falla conserva su último dato y las otras se pintan igual. La web lo repite cada 20 segundos; la app lo pide al abrir, al volver a primer plano y al deslizar hacia abajo.
- `src/reciclador/reglas.ts` guarda las reglas: `claveBloqueo` (por qué un aviso no se puede enviar ahora), `necesitaAuditoria` (nunca auditado o 7 días o más) y `conjuntoActivo` (el elegido, si no donde ya está presente, si no el primero). `claveBloqueo` espeja `be/app/routers/notificaciones.py` y `fe/src/pages/dashboards/RecicladorDashboard.tsx`: si el backend cambia las reglas hay que cambiar las dos.
- Un conjunto a la vez: lo que se elige en el `SelectorConjunto` decide el estado, los botones y la auditoría. Un botón apagado no responde al toque y dice por qué debajo. Cada aviso pide confirmación y se manda al conjunto que había al abrirla.
- «Auditar ahora» abre el formulario `/reciclador/auditar?conjunto=<id>` (ver «Auditorías del Reciclador»). Al volver a la pestaña del Inicio se piden los datos de nuevo (`useFocusEffect`), para que la tarjeta de auditoría pendiente desaparezca después de auditar: la barra de pestañas deja las pantallas montadas y no se enteraría sola.

## Auditorías del Reciclador

- `src/app/reciclador/auditorias.tsx` es la pantalla de la barra: arriba «Pendiente esta semana» (`PendientesAuditoria`: una tarjeta por conjunto, con «Auditar ahora» o «Ya enviaste la de esta semana (fecha)», con la misma regla de 7 días del Inicio) y debajo «Mis auditorías», el historial de `GET /auditorias-conjunto/mias` con `ListaPaginada` (los pendientes son su `cabecera`). Al volver a la pantalla se piden de nuevo los pendientes y el historial.
- Tocar una fila abre `/auditoria?id=...` (`DetalleAuditoria`, en `(comun)` para que lo reutilicen otros roles): nivel, tema, conjunto, fecha, descripción y las fotos, que se arman con `urlDeArchivo()` y se abren completas al tocarlas. El backend solo entrega la auditoría a quien puede verla; un 404 dice «no disponible».
- El formulario es `src/app/reciclador/auditar.tsx` (pantalla interna, con flecha de volver): `FormularioAuditoria` (conjunto —con selector solo si atiende más de uno—, nivel Bueno/Regular/Malo con ícono y «Elegiste: …», tema y descripción de hasta 255), `FotosEvidencia` (de 1 a 3 fotos con cámara o galería, JPG/PNG/WEBP de hasta 5 MB) y `ConfirmarAuditoria` («Después de enviarla no podrás editarla»). El botón dice «Completa el formulario» y está apagado mientras falte algo, igual que la web.
- Los temas salen de `GET /contenido-educativo` agrupado por categoría (`src/auditoria/temas.ts`): se excluyen las dos categorías que no se pueden calificar en una visita y se muestra el nombre simple, pero lo que se guarda es el nombre real de la categoría. Las listas `CATEGORIAS_NO_AUDITABLES`, `ORDEN_CATEGORIAS` y `NOMBRE_SIMPLE_CATEGORIA` copian `fe/src/config/categoriasEducativas.ts`: si la web las cambia hay que cambiarlas aquí.
- El envío es un solo `POST /auditorias-conjunto` en multipart (`subirMultipart`, campos `id_conjunto_residencial`, `nivel_desempeno`, `tema_educativo`, `descripcion` —solo si se escribió— y una `evidencias` por foto) con `useSubida`: progreso, «Subiendo las fotos…» y, si tarda más de 60 segundos, el aviso de conexión. Las fotos solo viven en la pantalla hasta enviar: si el envío falla (sin conexión, servidor o tiempo agotado) no se borra nada y la ventana deja «Reintentar». Al enviar bien se vuelve a «Auditorías» con «Auditoría enviada.» y el formulario se vacía.

## Inicio del Administrador de Conjunto

- `src/app/admin-conjunto/index.tsx` es el Inicio: arriba los avisos (`BannersInicioAdmin`) y debajo la lista de los conjuntos que administra (`TarjetaConjuntoAdmin`: nombre, dirección y localidad, «% registrado» y «N avisos nuevos»). Con **un solo conjunto** no hay lista: se muestra directo su detalle. Con varios, cada tarjeta abre `/admin-conjunto/conjunto?id=...` (pantalla interna, con flecha de volver). En la web hay un selector de conjunto; en el teléfono cada conjunto tiene su pantalla. Los datos salen de `GET /conjunto-panel/mis-conjuntos` y `GET /notificaciones/no-leidas-por-conjunto` (`useConjuntosAdministrados`); si falla la segunda, la lista se ve sin los contadores. Al volver a la pestaña se piden de nuevo, y también al deslizar hacia abajo.
- Los avisos de arriba salen de las mismas notificaciones de la campana (`useNotificaciones`): «Nueva auditoría de tu conjunto» (el botón «Ver» abre `/auditoria?id=...`, el detalle de la auditoría, y la marca como leída) y «Desvinculación aprobada» (solo si ese conjunto ya no está en la lista, para no mostrarla de más mientras carga; «Entendido» la marca como leída). Si marcar como leída falla, el aviso se queda y se dice.
- `DetalleConjunto` tiene tres pestañas: «Resumen», «Avisos» (con el contador de no leídos) y «Recicladores». «Resumen» trae, una tarjeta debajo de otra:
  - **Cobertura** (`CoberturaConjuntoAdmin`): apartamentos registrados, barra, cuántos faltan y cuántos residentes hay. Sin total de apartamentos no hay barra ni «faltan» y se explica cómo definirlo. El porcentaje (`admin-conjunto/cobertura.ts`) nunca pasa de 100.
  - **Código de acceso** (`CodigoAccesoAdmin`): «Copiar» usa `expo-clipboard` y avisa «Código copiado» (también a los lectores de pantalla). «Regenerar» siempre pide confirmación (el código actual deja de funcionar al instante) y llama a `POST …/regenerar-codigo-acceso`.
  - **Datos del conjunto** (`DatosConjuntoAdmin`): NIT y apartamentos, con «Editar datos del conjunto», que abre `/admin-conjunto/editar-conjunto?id=...` en pantalla completa (`FormularioConjunto`). Los dos datos son opcionales: uno vacío se manda como `null` y el backend lo borra. Apartamentos solo acepta dígitos y debe ser un entero entre 1 y 20000 (`admin-conjunto/validacion.ts`, igual que `be/app/schemas/conjunto_panel.py` y `fe/src/lib/validacion.ts`: si el backend cambia un tope hay que cambiarlo aquí también). Al guardar bien se avisa a los lectores de pantalla y se vuelve con los datos nuevos; si falla, no se pierde lo escrito.
  - **«Dejar de administrar este conjunto»** (`DesvinculacionConjuntoAdmin`), apartado al final: pide un motivo opcional (hasta 1000 caracteres) en una ventana de confirmación y manda `POST …/solicitar-desvinculacion`. Con una solicitud ya pendiente sale el aviso «Solicitud de desvinculación pendiente» en lugar del botón.
- **«Avisos»** (`AvisosConjuntoAdmin`, issue #796): los reportes de residentes y recicladores y las respuestas de VerdeApp a ese conjunto (`GET /notificaciones/por-conjunto/{id}`, de a 20). Es solo lectura: tocar uno nuevo lo marca como leído (`POST /notificaciones/{id}/leer`), baja el contador de la pestaña y de la tarjeta, y avisa a la campana. Reutiliza `FilaNotificacion`, la misma fila de la pantalla «Notificaciones». Como vive dentro del scroll de la pantalla, **no usa `ListaPaginada`** (una `FlatList` no puede ir dentro de otro scroll): usa `usePaginado` con el botón «Ver más avisos». «Marcar todas» y «Limpiar leídas» de la web no están.
- **«Recicladores»** (`RecicladoresConjuntoAdmin`): los autorizados (`GET /reciclador-conjunto/mi-conjunto/{id}/autorizados`) con el botón de revocar, que siempre pide confirmación (`DELETE …/autorizados/{id_reciclador}`; el backend le avisa al reciclador), y las invitaciones enviadas con su estado, Pendiente, Aceptada o Rechazada, siempre con ícono y palabra además del color. Si falla una de las dos listas, la otra se ve igual. Al volver de «Invitar reciclador» se piden de nuevo.
- **«Invitar reciclador»** (`/admin-conjunto/invitar-reciclador?id=...`, `FormularioInvitarReciclador`): un solo campo, el correo, validado al salir del campo y al invitar (`admin-conjunto/correo.ts`, igual que la web). `POST /reciclador-conjunto/invitar` deja la invitación como pendiente hasta que se acepte; si el servidor rechaza se dice el motivo y no se pierde lo escrito.
- **«Solicitar otro conjunto»** (`/admin-conjunto/solicitar-otro-conjunto`, `SolicitudOtroConjunto`): pantalla de texto, sin formulario ni petición al backend. Explica que el equipo verifica el cargo, los dos pasos y los dos documentos, y trae «Copiar correo» y «Escribir al equipo de VerdeApp», que abre la app de correo con el asunto «Otro conjunto» y el cuerpo ya escritos (`mailto:`, sin librería nueva). El correo está en `admin-conjunto/solicitud.ts` (el mismo de `fe/src/config/solicitudAdminConjunto.ts`). Se llega con el botón «+ Solicitar otro conjunto» al final del Inicio, tenga uno o varios conjuntos (el prototipo lo ponía solo en la lista, y con un solo conjunto no hay lista).

## Comunicados del Administrador de Conjunto

La pantalla «Comunicados» de la barra (`src/app/admin-conjunto/comunicados.tsx`, issue #797) es donde el administrador publica y gestiona lo que leen residentes y recicladores en «Avisos».

- **Lista:** `GET /comunicados/mis-comunicados` de a 20 con `ListaPaginada` y las pestañas «Vigentes» y «Vencidos» (el servidor filtra con `vigencia`). Cada tarjeta (`TarjetaComunicadoAdmin`) dice tipo, destinatarios, conjunto, las primeras líneas, y «Expira el» o «Venció el». Al publicar, editar o eliminar, la lista vuelve a pedir desde el principio y muestra arriba el aviso («Comunicado publicado.»); lo hace con un aviso interno de `src/comunicados/admin.ts` (`avisarCambioDeComunicados`), igual que la campana. Lo que nace o vuelve vigente la lleva a «Vigentes».
- **Detalle** (`/admin-conjunto/comunicado?id=...`, `DetalleComunicadoAdmin`): texto completo, fechas, «Ver adjunto», «Editar comunicado» y «Eliminar comunicado» apilados. Eliminar siempre pide confirmación y dice quién deja de verlo según los destinatarios. El backend no tiene un endpoint para pedir un solo comunicado: la lista guarda el tocado en memoria (`elegirComunicado`/`comunicadoElegido`) y, si la pantalla se abre sin pasar por la lista, dice que ya no está disponible.
- **Formulario** (`/admin-conjunto/nuevo-comunicado` y `/admin-conjunto/editar-comunicado?id=...`, `FormularioComunicado`): conjunto (selector solo si administra varios), destinatarios y tipo (`OpcionesDeUna`), fecha del evento (solo Convocatoria, obligatoria), mensaje de hasta 2000 caracteres, imagen opcional y fecha de expiración opcional. Debajo de la expiración se muestra la sugerida («Expira: sugerida 7 dic») que cambia con el tipo y la fecha del evento; es solo informativa, la que vale es la del backend (`expiracionSugerida` copia su tabla: Informativo 30 días, Urgente 48 horas, Mantenimiento 7 días, Reciclaje 14 días y Convocatoria el día siguiente al evento). Al editar, el conjunto y los destinatarios se ven apagados y un comunicado vencido exige una fecha nueva.
- **Calendario** (`CampoDeFecha`): el del sistema, con `@react-native-community/datetimepicker` 9.2.1 (la versión que valida Expo SDK 58, no la última de npm). Solo deja elegir entre hoy y 365 días. El valor es el texto «AAAA-MM-DD» armado con día, mes y año locales (`fechaDeSelector`), sin pasar por UTC, para que elegir «6 dic» de noche no se corra a «7 dic».
- **Imagen:** solo imágenes (`useImagenAdjunta`). Los documentos (PDF, Word, Excel) que la web acepta quedan para otra tarjeta, porque piden otra librería.
- **Pantallas internas de la barra:** la barra usa `backBehavior="history"`: «atrás» vuelve a la pantalla de donde se vino y no al Inicio.

## Desempeño y Novedades del Administrador de Conjunto

- **Desempeño** (`src/app/admin-conjunto/desempeno.tsx`, issue #799): el mismo `PanelDesempeno` del Residente, con `idConjunto` y `semanas`, y tres cosas más que le llegan por la prop `cabecera` (se dibuja arriba de todo, dentro del mismo scroll, también al cargar o fallar): el `SelectorConjunto` (solo con 2 o más conjuntos), las pastillas de período **4, 8 o 12 semanas** (8 por defecto; el backend responde 422 a otros, ver `src/desempeno/periodos.ts`) y «Descargar PDF». Cambiar de conjunto o de período recarga el panel. **No tiene la pestaña «Todas las auditorías»**: `GET /auditorias-conjunto/historial` no recibe el conjunto y mezclaría los de todos los que administra (la web tampoco la muestra para este rol).
- **Novedades** (`src/app/admin-conjunto/novedades.tsx`): la lista de avisos del sistema (`ListaNovedades`, issue #790), sin pestañas, porque este rol publica comunicados y no los lee.

## Agenda del Administrador de Conjunto

La pantalla «Agenda» de la barra (`src/app/admin-conjunto/agenda.tsx`, issue #798) es la lista de temas que el comité lleva a su reunión. Solo la ve el administrador de ese conjunto. Es la `AdminConjuntoAgendaPage.tsx` de la web, partida en pantallas de teléfono.

- **Lista:** `SelectorConjunto` (solo con 2 o más conjuntos), pestañas «Por tratar» y «Archivadas» y una fila con «+ Agregar tema» y «Descargar». Usa `<ListaPaginada>` (de a 20), así que el selector y los botones quedan fijos arriba también cuando no hay temas. Cambiar de conjunto o de pestaña reinicia la lista. Los endpoints son `.../mis-conjuntos/{id}/agenda` y `.../agenda/archivadas` (`src/agenda/api.ts`).
- **Detalle** (`tema-agenda.tsx`, `DetalleTemaAgenda`): el texto completo, la fecha, «Ver foto», «Archivar» (o «Volver a por tratar») y «Eliminar tema» en rojo y separado. El backend no tiene un endpoint para pedir un solo tema: el detalle usa lo que trajo la lista, guardado al tocarlo (`src/agenda/estado.ts`). Si se llega sin pasar por la lista dice que el tema ya no está disponible.
- **Archivar no pide confirmación; eliminar sí** (se borra para siempre y sugiere archivar). Al archivar, la lista muestra «Tema archivado. Lo encuentras en Archivadas.» con **«Deshacer»** durante 6 segundos (la web lo deja fijo; en el teléfono estorbaría). Pasado ese tiempo el tema se recupera desde «Archivadas» con «Volver a por tratar».
- **Agregar tema** (`nuevo-tema-agenda.tsx`, `FormularioTemaAgenda`): el texto (obligatorio, hasta 1000 caracteres) y una foto de soporte opcional, que se sube al elegirla (`useImagenAdjunta`) y se guarda como `url_evidencia`.
- **Descargar** (`HojaDescargarAgenda`): una hoja que sube desde abajo (`Modal` de React Native, sin librería) con el formato (PDF o CSV), el período (todo, este mes, el mes pasado o personalizado con el calendario del sistema) y qué temas incluir; arranca en la pestaña que se veía. Antes de bajar cuenta los temas (`.../agenda/historial/conteo`, 400 ms después del último cambio) y no deja descargar si son 0 o pasan de 500. «Este mes» y «el mes pasado» se arman con la fecha de **Bogotá** (`hoyEnBogota`), no con la del teléfono. Los temas archivados cuentan por su fecha de archivado y los que siguen por tratar, por la de creación. El archivo se baja con `descargarYCompartir` y `BotonDescargar` (sección «Descargar archivos»), y se llama `historial-agenda-<conjunto>-<desde>_<hasta>.<pdf|csv>`.
- No agrega dependencias: usa `expo-file-system` y `expo-sharing` (issue #799), el calendario (issue #797) y la subida de imágenes (issue #786).

## Inicio del Administrador del Sistema

El Inicio (`src/app/admin-sistema/index.tsx`, issue #800) es la lista de usuarios de la plataforma. Es el `AdminDashboard.tsx` de la web, partido en pantallas de teléfono.

- **Aviso y totales:** la franja «N solicitudes pendientes por resolver» (consultas de soporte nuevas o en revisión más solicitudes de desvinculación; `contarSolicitudesPendientes` en `src/admin-sistema/api.ts`) lleva a «Solicitudes» y solo aparece si hay pendientes. Los tres totales **son las propias pestañas** («Residentes 128»): tocar uno abre su lista, y así no se gasta una fila entera en números repetidos. Cada total se saca pidiendo 1 solo elemento a la lista y leyendo su `total` (`useTotalesAdmin`); si uno falla, esa pestaña queda sin número y las demás se ven igual. Se piden al abrir, al volver a primer plano y cada vez que la pantalla vuelve a verse.
- **Lista:** tres pestañas (Residentes, Recicladores, Administradores), cada una con su endpoint (`/admin/vista-residentes`, `/admin/sp-recicladores`, `/admin/administradores-conjunto`) y su tarjeta (`TarjetaUsuario`: nombre, conjunto o asociación, correo y estado con ícono y palabra). Usa `<ListaPaginada>` (de a 20); cambiar de pestaña o de filtro reinicia la lista. No se ordena por columna (la web sí): queda el orden del backend.
- **Filtros** (`FiltrosUsuarios`): buscador por nombre o correo (350 ms después de la última letra), localidad (hoja de `SelectorConjunto`), conjunto (solo en Residentes) y la pastilla «Inactivos N». El conjunto se busca **en el servidor** con `BuscadorDeConjuntos` (hoja desde abajo, de a 20, acotada a la localidad si hay una); cambiar la localidad borra el conjunto elegido. Los recicladores y los administradores no tienen filtro por conjunto en el backend.
- **Ficha** (`usuario.tsx`, `FichaUsuario`): foto, nombre, rol y estado, y los bloques «Datos personales» (según el rol), «Cuenta» (correo verificado, idioma, bloqueo por intentos) y, si está inactiva, «Cuenta desactivada» con desde cuándo y por qué. Un solo botón de ancho completo: «Desactivar» (rojo) o «Activar», **siempre con confirmación** (`ConfirmarCuenta`) y, al desactivar, un motivo opcional de hasta 200 caracteres. Si el servidor rechaza, el motivo sale dentro de la ventana, que no se cierra. Al cambiar, la ficha se vuelve a pedir y la lista y los totales del Inicio se actualizan (`src/admin-sistema/estado.ts`).
- **Invitar administrador** (`invitar-administrador.tsx`, `FormularioInvitarAdministrador`): correo, localidad primero y los conjuntos con casillas (`BuscadorDeConjuntos` con `multiple`); pide confirmación, manda `POST /admin-conjunto/invitar` y vuelve a la pestaña Administradores con «Invitación enviada a …». Si falla, conserva lo escrito y lo elegido.
- **Asignar conjunto** (`asignar-conjunto.tsx`, `FormularioAsignarConjunto`): en tres pasos, busca al administrador (`GET /admin-conjunto/listar`), elige la localidad y **un** conjunto sin administrador (`BuscadorDeConjuntos` con la ruta `/geography/conjuntos/sin-administrador`) y confirma (`POST /admin-conjunto/asignar-conjunto-adicional`). Elegir a otro administrador borra la localidad y el conjunto.
- No agrega dependencias.

## Solicitudes del Administrador del Sistema

La pantalla «Solicitudes» (`src/app/admin-sistema/solicitudes.tsx`, issue #801) es `AdminSolicitudesPage.tsx` de la web, partida en pantallas de teléfono. Es el destino del aviso del Inicio y del número de la barra.

- **Número en la barra:** el botón «Solicitudes» lleva sobre su ícono la suma de consultas de soporte pendientes y desvinculaciones (`usePendientesSolicitudes`, que reutiliza `contarSolicitudesPendientes` del Inicio). `BarraDePestanas` recibe `insignias` (un número por ruta) y lo pasa como `tabBarBadge`; con cero no se dibuja nada. Se pide al abrir, al volver a primer plano y cada vez que algo se resuelve. Si la petición falla se conserva el último número bueno. Es un cambio compartido por los cuatro roles: la barra solo lo usa donde se le pasa `insignias`.
- **Dos pestañas** (`Pestanas`, dentro de la lista para desplazarse con ella): «Soporte técnico» y «Desvinculaciones».
- **Soporte** (`ListaSoporte`): `GET /novedades-enviadas/soporte` paginado de a 20. Dos filas de pastillas: estado (Pendientes, Nuevas, En revisión, Resueltas) y prioridad (Todas, Alta, Media, Baja). «Pendientes» no manda `estado` (el backend entonces trae nuevas y en revisión) y «Todas» no manda `prioridad`. Cambiar un filtro reinicia la lista. Cada tarjeta (`TarjetaSoporte`) dice autor, conjunto, fecha, el texto recortado, y el estado (ícono y palabra) y la prioridad (palabra, y rojo si es alta).
- **Detalle** (`solicitud-soporte.tsx`, `DetalleSoporte`): el backend no tiene un endpoint para pedir una sola consulta, así que toma lo que se tocó en la lista (`soporteElegido`, igual que la agenda). Muestra texto, foto («Ver foto» con `abrirArchivo`, que pasa por `urlDeArchivo()`) y la respuesta si ya existe. Acciones apiladas de ancho completo, **todas con confirmación** (`ConfirmarSolicitud`): «Responder» (o «Cambiar respuesta» si ya tiene una), «Marcar en revisión» (solo en una nueva), «Marcar como resuelta» (nueva o en revisión), «Reabrir» (una resuelta vuelve a revisión) y «Cambiar la prioridad». Es el menú de acciones de `SoporteTecnico.tsx` (`cambiosDeEstado` en `src/solicitudes/reglas.ts`).
- **Responder** deja la consulta «Resuelta» y le avisa al autor (lo hace el backend); la ventana lo dice **antes** de enviar («Al enviar, la novedad queda Resuelta y se avisa al autor.»). La respuesta tiene hasta 1000 caracteres y no se puede enviar vacía. El backend solo contesta «ok»: tras un cambio bueno la app actualiza su copia con lo enviado y avisa a la lista y a la barra (`src/solicitudes/estado.ts`) para que vuelvan a pedir sus datos y la lista diga qué pasó.
- **Desvinculaciones** (`ListaDesvinculaciones`): `GET /admin-conjunto/solicitudes-desvinculacion` devuelve todas juntas, sin paginar, así que es una lista simple con deslizar para actualizar. Cada tarjeta dice el conjunto, quién lo pide, su motivo («Sin motivo indicado» si no lo escribió) y los botones «Aprobar» y «Rechazar» lado a lado (de 48 px, con etiqueta de lectura que nombra a la persona). Los dos piden confirmación; **rechazar exige escribir el motivo** (hasta 1000 caracteres) y no se puede enviar vacío. La tarjeta se quita al resolverse. Si el servidor rechaza, el motivo sale dentro de la ventana, que no se cierra, y lo escrito se conserva.
- **Notificaciones:** el aviso de una consulta nueva ya llevaba a esta pantalla (issue #805).
- **Sin dependencias nuevas.**

## Descargar archivos

`descargarYCompartir` (`src/api/descargas.ts`) pide el archivo al backend con el mismo cliente (`api`, con el token y la renovación de sesión) como bytes (`responseType: "arraybuffer"`), lo guarda en `Paths.cache` con `expo-file-system` y abre el menú de compartir del teléfono con `expo-sharing`. En el teléfono no hay «una descarga» como en la web: la persona elige ahí si lo guarda en Archivos, lo manda por WhatsApp o por correo. Versiones exactas `58.0.15` y `58.0.24` (las que valida Expo SDK 58), con `pnpm audit` limpio. El archivo vive en la carpeta temporal: el sistema puede borrarlo cuando necesite espacio.

- Si el backend rechaza (por ejemplo 422 «no hay auditorías en el período»), el JSON del error llega también como bytes: se lee a mano y se muestra su motivo (`DescargaRechazada`). Sin menú de compartir se avisa (`SinMenuDeCompartir`).
- `BotonDescargar` es el botón con su estado («Generando PDF...») y su error; la Agenda (issue #798) lo reutiliza para sus descargas en CSV y PDF.
- En Jest las dos librerías se simulan (no hay almacenamiento ni menú nativos): lo que se prueba es qué se pide, cómo se llama el archivo y qué se comparte.

## Gráfica de desempeño

- `react-native-svg` 15.16.0 (la versión que valida Expo SDK 58) dibuja las barras; **no hay librería de gráficas** (decisión de `docs/gestion-proyecto/investigacion-librerias-graficas-y-markdown-movil.md`). `pnpm audit` quedó en 0 con una regla más en `mobile/pnpm-workspace.yaml` (`css-what`, que trae `react-native-svg` por dentro; explicada ahí).
- `src/components/PanelDesempeno.tsx` es el panel reutilizable: recibe `idConjunto` (opcional, sin él el backend usa el conjunto del Residente) y `semanas` (el período), y con `cargarHistorial` agrega la pestaña «Todas las auditorías». El Administrador de Conjunto lo reutiliza con sus selectores de conjunto y período; esos selectores y el PDF no están en el panel.
- `GraficaDesempenoSemanal` es una barra apilada por semana con el número dentro de cada tramo. Las barras son un dibujo y los lectores de pantalla no las leen: lo que se enfoca es el rótulo de cada semana (un botón con su descripción hablada). Cada columna mide 72 px y se desliza hacia un lado, abriendo en la semana en curso. Con menos de 4 auditorías en el período no se dibuja la gráfica (`MINIMO_AUDITORIAS_GRAFICA`). «Ver como tabla» muestra los mismos números.
- Los colores de cada nivel (`nivelBueno`, `nivelRegular`, `nivelMalo` y sus `on...`) están en `src/constants/theme.ts`, y su ícono en `src/desempeno/niveles.ts`: el color nunca es la única señal. Los cálculos (ranking de temas, porcentaje Bueno, rango de una semana) están en `src/desempeno/calculos.ts`, el equivalente de `fe/src/lib/desempeno.ts`.

## Subir archivos

- `subirMultipart(ruta, { campos, archivos, alProgreso })` (`src/api/subida.ts`) envía un formulario con fotos en `multipart/form-data`, con el progreso de 0 a 100 y 60 segundos de plazo. Cada pantalla elige la foto (cámara o galería, con `expo-image-picker`) y la pasa como `{ uri, name, type, size }`.
- Antes de enviar revisa las reglas de la web: **JPG, PNG o WEBP, máximo 5 MB cada una** (`problemaDeImagen`). Una imagen que no cumple lanza `ErrorDeImagen` sin gastar datos.
- `mensajeDeSubida(error, t)` da el texto para cada fallo (muy pesada, tardando demasiado, sin conexión, mensaje del backend).
- `useSubida()` (`src/hooks/use-subida.ts`) lleva el estado (`subiendo`, `progreso`, `error`, `listo`); `reintentar()` repite el mismo envío sin volver a elegir las fotos. Si falla, la pantalla **no debe borrar lo escrito**.
- `elegirImagen(origen, cuadrada)` (`src/imagenes/selector.ts`) abre la cámara o la galería y devuelve el archivo sin enviarlo; la foto de perfil la recorta en cuadrado y las imágenes adjuntas no.
- `useImagenAdjunta()` (`src/hooks/use-imagen-adjunta.ts`) y `<ImagenAdjunta>` (`src/components/ImagenAdjunta.tsx`) son la imagen opcional de un formulario: se sube a `POST /uploads/adjunto` en cuanto se elige y el formulario envía después la dirección `/uploads/adjuntos/...` en un JSON (así lo hace Soporte técnico). Mientras sube, el formulario debe apagar su botón de enviar.

## Archivos subidos (fotos)

Las fotos que suben los usuarios (perfil, puntos de acopio, lecciones, evidencias) las guarda el backend en `be/app/uploads/`, y la base de datos solo anota la ruta, por ejemplo `/uploads/adjuntos/0151aba1-....jpg`. Para mostrarlas hay que completarla con la dirección del backend:

- **`urlDeArchivo(ruta)`** (`src/api/archivos.ts`) devuelve la dirección completa, o `null` si la ruta no es segura. Solo acepta una ruta que empiece por `/uploads/` (sin `..` ni `%2e`/`%2f`) o un enlace `https://`. Son las mismas reglas de `enlaceAdjuntoSeguro` (`fe/src/lib/enlaceSeguro.ts`) y de `validar_enlace_adjunto` (`be/app/utils/enlaces.py`). Toda pantalla que muestre un archivo subido debe pasar la ruta por esta función, y no armar la dirección a mano.
- Los archivos de `/uploads/` se piden **sin sesión** (el backend no los protege con token), así que no hace falta mandar `Authorization` para mostrarlos.
- Para mostrar una imagen se usa `Image` de `expo-image` con `source={{ uri: urlDeArchivo(ruta) }}`. Si la función devuelve `null`, la pantalla no pinta nada.

## Probar en un teléfono real

Por diseño el backend solo acepta conexiones del propio computador (`docker-compose.yml` publica el puerto como `127.0.0.1:8000`, y `uvicorn` escucha en `127.0.0.1` si no se le dice otra cosa), así que un teléfono no puede llegar a él con los comandos normales. Hay que abrirlo a la red a propósito, solo mientras se prueba. Con un backend desplegado en un servidor, nada de esto hace falta: basta su URL en `EXPO_PUBLIC_API_URL`.

**Una sola vez por computador (Windows):**

1. Marcar la Wi-Fi como **red privada** (Configuración → Red e Internet → Wi-Fi → tu red → Tipo de perfil de red). Es una etiqueta de Windows, no del router: Windows pone "pública" a toda red nueva, y en una pública el firewall bloquea casi todo lo que entra. Hacerlo solo en una red de confianza, como la de la casa.
2. Dejar que el firewall permita **Node.js** (lo corre Expo, puerto `8081`) y **python.exe** (lo corre el backend, puerto `8000`) **en redes privadas**. Windows pregunta la primera vez que cada uno recibe una conexión; marcar solo "Redes privadas". Si el aviso no aparece, o quedó detrás de otras ventanas, crear la regla con una terminal de administrador: `New-NetFirewallRule -DisplayName "Node.js JavaScript Runtime (Privada)" -Direction Inbound -Program "C:\Program Files\nodejs\node.exe" -Action Allow -Profile Private`. Las reglas de Node.js que ya existían podían ser solo de redes públicas: con la red en privado dejan de aplicar, y el teléfono se queda cargando la app sin ningún error.

**Cada vez que se prueba (el teléfono y el computador en la misma Wi-Fi, no con datos móviles):**

1. Abrir el backend (en `be/`, sin Docker): `uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`. `0.0.0.0` significa "acepta conexiones de cualquier dispositivo de la red".
2. Comprobar desde el navegador del teléfono `http://<IP del computador>:8000/api/v1/health` (debe mostrar `"status":"ok"`) y `http://<IP del computador>:8081/status` (debe mostrar `packager-status:running`). La IP se ve con `ipconfig` (la de la Wi-Fi, por ejemplo `192.168.20.22`) y cambia si se cambia de red.
3. En `mobile/`, poner la dirección y arrancar Expo con la caché limpia (Expo copia la variable dentro del paquete al armarlo, por eso `--clear`). En PowerShell: `$env:EXPO_PUBLIC_API_URL = "http://<IP del computador>:8000"` y `pnpm exec expo start --clear`; en Git Bash: `export EXPO_PUBLIC_API_URL=http://<IP del computador>:8000`.
4. Cerrar Expo Go por completo y escanear el QR otra vez.
5. **Al terminar, volver a arrancar el backend con el comando normal** (sin `--host 0.0.0.0`): solo mientras corre así queda abierto a la Wi-Fi. Las reglas de `python.exe` que permiten también la red pública deberían limitarse a privada, para que un `--host 0.0.0.0` en un sitio público no deje el backend abierto.

Si la app dice "No se pudo conectar con el servidor", casi siempre es la dirección (`EXPO_PUBLIC_API_URL` sin definir, que usa `localhost`, es decir, el propio teléfono) o el backend sin `--host 0.0.0.0`. Las cuentas de prueba están en el `README.md` de la raíz. En la web (`http://localhost:8081`) solo se ve el login: el almacén seguro de los tokens no existe en el navegador.

## Reglas clave

- La app usa el **mismo backend y la misma base de datos** que la web (`be/`). Nunca se copia el backend.
- Los tokens de sesión se guardan en `expo-secure-store`, nunca en un almacenamiento común.
- Es un proyecto pnpm independiente, igual que `fe/` y `e2e/`: tiene su propio `package.json`, `pnpm-lock.yaml` y `node_modules`. `pnpm-workspace.yaml` solo guarda ajustes de pnpm (`nodeLinker: hoisted`); no es un workspace de varios proyectos.
- Las mismas reglas del resto del repo aplican aquí: código en inglés, comentarios en español, versiones exactas de dependencias (sin `^` ni `~`) y pruebas con cada funcionalidad.
- `react-server-dom-webpack` está en `devDependencies` solo porque `jest-expo` lo pide. Se fijó en la 19.3.1 porque la 19.3.0 tiene una alerta crítica. `pnpm peers check` avisa que esa versión pide React 19.3.1 y el SDK 58 fija la 19.3.0: es solo un aviso, y se resuelve cuando Expo suba React.
- Las versiones de las librerías de Expo las fija el SDK 58. Para agregar una librería de Expo se usa `pnpm exec expo install <paquete>`, y después se quita el `^` o `~` del `package.json`.

El detalle de las decisiones tecnológicas está en la sección "App móvil" del `CLAUDE.md` de la raíz.
