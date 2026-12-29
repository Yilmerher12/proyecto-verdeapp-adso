# Investigación — Rediseño visual de la app móvil

<!--
  ¿Qué? Investigación del issue #847: cómo debe verse y comportarse la app en el celular, pantalla por pantalla, con
        prototipos y con el origen de cada decisión.
  ¿Para qué? Que el equipo apruebe un diseño antes de implementarlo, y que cada decisión diga si es una regla del proyecto,
             un estándar de una guía externa o una preferencia propuesta. Así no se llama «estándar» a un gusto propio.
  ¿Impacto? El documento se escribe por partes, una por grupo de pantallas. Las partes escritas hasta ahora cubren
            las pantallas sin sesión (arranque, bienvenida, login, registro y «Olvidé mi contraseña»), «Cuenta» con
            «Perfil» y el lenguaje visual básico (tarjetas, botones, barra inferior e iconos). Lo demás está listado
            como pendiente en la sección 17. No cambia ninguna regla de docs/requisitos/restricciones.md todavía.
-->

**Issue:** [#847](https://github.com/Yilmerher12/proyecto-verdeapp-adso/issues/847)
**Fecha de consulta de las fuentes:** 2026-12-16
**Rama:** `docs/movil-rediseno-pantallas`
**Estado:** partes 1 (pantallas sin sesión), 2 («Cuenta» y «Perfil»), 3 (lenguaje visual básico), 4 (Inicio del Residente), 5 (Inicio del Reciclador), 6 (Inicio del Administrador de Conjunto) 7 (Inicio del Administrador del Sistema) 8 (puntos de acopio: lista, ficha y formulario) 9 (comunicados, novedades y notificaciones) 10 (soporte técnico, solicitudes y cambiar contraseña) 11 (auditorías) y 12 (avisos que se leen), 13 (directorios), 14 (notas internas de un punto de acopio), 15 (ficha de un usuario del Administrador del Sistema), 16 (detalle y edición de una novedad), 17 (la Agenda del Administrador de Conjunto), 18 (el Desempeño del Administrador de Conjunto y del Residente), 19 (la pestaña Recicladores y los formularios de invitar, editar los datos del conjunto y solicitar otro conjunto del Administrador de Conjunto), 20 (las ventanas de confirmación), 21 (la imagen adjunta y el botón de descarga), 22 (el arranque y las animaciones pequeñas), 23 (los estados de carga, vacío y error) y 24 (la comparación con la web y de dónde sale cada decisión). Las decisiones están acordadas con quien las discutió y **faltan por revisar con el equipo**. Es una investigación: no cambia código de la app.
**Prototipos:** [`prototipos-rediseno-movil/sin-sesion.html`](../prototipos/prototipos-rediseno-movil/sin-sesion.html), un archivo HTML que se abre en el navegador (con botón de modo claro y oscuro). Los de «Cuenta» y «Perfil» están en [`cuenta-y-perfil.html`](../prototipos/prototipos-rediseno-movil/cuenta-y-perfil.html) y en un recorrido que se toca, [`cuenta-y-perfil-recorrido.html`](../prototipos/prototipos-rediseno-movil/cuenta-y-perfil-recorrido.html). El lenguaje visual básico está en [`lenguaje-visual.html`](../prototipos/prototipos-rediseno-movil/lenguaje-visual.html). El Inicio del Residente está en [`inicio-residente.html`](../prototipos/prototipos-rediseno-movil/inicio-residente.html) y el del Reciclador, que se toca, en [`inicio-reciclador.html`](../prototipos/prototipos-rediseno-movil/inicio-reciclador.html). El del Administrador de Conjunto está en [`inicio-admin-conjunto.html`](../prototipos/prototipos-rediseno-movil/inicio-admin-conjunto.html) y el del Administrador del Sistema en [`inicio-admin-sistema.html`](../prototipos/prototipos-rediseno-movil/inicio-admin-sistema.html). Los de los puntos de acopio están en [`puntos-de-acopio.html`](../prototipos/prototipos-rediseno-movil/puntos-de-acopio.html) los de comunicados, novedades y notificaciones en [`avisos.html`](../prototipos/prototipos-rediseno-movil/avisos.html) los de soporte técnico, solicitudes y cambiar contraseña en [`soporte.html`](../prototipos/prototipos-rediseno-movil/soporte.html) los de las auditorías en [`auditorias.html`](../prototipos/prototipos-rediseno-movil/auditorias.html) los de los avisos que se leen en [`avisos-lectura.html`](../prototipos/prototipos-rediseno-movil/avisos-lectura.html) los de los directorios en [`directorios.html`](../prototipos/prototipos-rediseno-movil/directorios.html) los de las notas internas de un punto en [`notas-internas-punto.html`](../prototipos/prototipos-rediseno-movil/notas-internas-punto.html) los de la ficha de un usuario en [`ficha-usuario.html`](../prototipos/prototipos-rediseno-movil/ficha-usuario.html) y los del detalle de una novedad en [`novedades-detalle.html`](../prototipos/prototipos-rediseno-movil/novedades-detalle.html) y los de la Agenda en [`agenda.html`](../prototipos/prototipos-rediseno-movil/agenda.html) y los del Desempeño en [`desempeno.html`](../prototipos/prototipos-rediseno-movil/desempeno.html) y los de la pestaña Recicladores y el formulario de invitar en [`recicladores-conjunto.html`](../prototipos/prototipos-rediseno-movil/recicladores-conjunto.html), los de editar los datos del conjunto en [`editar-conjunto.html`](../prototipos/prototipos-rediseno-movil/editar-conjunto.html) y los de solicitar otro conjunto en [`solicitar-otro-conjunto.html`](../prototipos/prototipos-rediseno-movil/solicitar-otro-conjunto.html) y los de las ventanas de confirmación en [`ventanas-confirmacion.html`](../prototipos/prototipos-rediseno-movil/ventanas-confirmacion.html) y los de la imagen adjunta y el botón de descarga en [`imagen-y-descarga.html`](../prototipos/prototipos-rediseno-movil/imagen-y-descarga.html). Este documento se entiende sin abrirlos: las opciones se nombran por lo que son, no por los códigos del prototipo y los del arranque y las animaciones pequeñas en [`arranque-y-animaciones.html`](../prototipos/prototipos-rediseno-movil/arranque-y-animaciones.html) y los de los estados de carga, vacío y error en [`estados.html`](../prototipos/prototipos-rediseno-movil/estados.html).

---

## 1. Respuesta corta de estas partes

| Pantalla | Decisión |
| --- | --- |
| Pantalla de arranque | Logo y nombre de VerdeApp sobre el verde de la app, con una rueda pequeña si la carga tarda y un desvanecido hacia la primera pantalla. Va contra la guía de Apple de un arranque sin marca; el equipo lo decidió sabiéndolo. Hoy es el azul de la plantilla de Expo. |
| **Bienvenida (nueva)** | Pantalla previa al login con logo, nombre, frase y dos botones: «Unirme a VerdeApp» y «Ya tengo una cuenta», y los enlaces de términos y privacidad al pie. |
| **Iniciar sesión** | Solo el formulario, arriba: correo, contraseña, el enlace «¿Olvidaste tu contraseña?» a la derecha y pegado a la contraseña, el botón y «¿No tienes cuenta? Regístrate» debajo. Sin logo ni título repetidos. |
| **Elegir rol** | Dos filas grandes con ícono y una línea cada una (Residente y Reciclador), más un aviso para quien administra un conjunto. |
| **Registro** | Por pasos, con «Tu cuenta» al final. Residente: Tus datos, Tu conjunto y Tu cuenta. Reciclador: Tus datos y Tu cuenta. |
| **Olvidé mi contraseña** | Un campo y un botón; al enviar, la misma pantalla cambia a «Revisa tu correo» con «Volver a iniciar sesión» y «Usar otro correo». |
| **Cuenta** | Lista agrupada: una fila compacta con la foto, el nombre y el rol que abre el perfil; grupos «Cuenta», «Preferencias» y «Ayuda y legal». Idioma y tema abren una hoja inferior. Se agregan los enlaces a términos y privacidad. |
| **Perfil** | La foto lleva una cámara y se toca para cambiarla (desaparece «Cambiar foto»); «Editar» va a la derecha de la barra superior; sin la fila repetida del nombre. |
| **Términos y privacidad en «Cuenta»** | Se abren en el navegador del teléfono, igual que hoy en el registro. El equipo no tuvo preferencia entre las tres opciones y el profesor puede cambiarla. |
| **Tarjetas y superficies** | Sin bordes. Contenedor relleno de esquinas redondeadas para agrupar, filas separadas por línea fina dentro de él, y contenido de lectura larga también en tarjeta (cambio del issue #963). Botones en píldora. |
| **Barra inferior** | Íconos más grandes y etiqueta siempre visible; la opción activa en negrita y con color. Sin indicador en píldora. |
| **Inicio del Residente** | Saludo, aviso del SHUT, una tarjeta de desempeño del conjunto con un punto por semana (✓, ! o ✕; la sección 14 los cambia por caras) y una tarjeta de avisos recientes. El desempeño completo sigue en su pantalla. |
| **Inicio del Reciclador** | Selector de conjunto como hoy; una tarjeta «Tu visita» en tres pasos (llegada, estado del SHUT, final de la separación) que muestra solo el aviso que toca, con un color por función. |
| **Inicio del Administrador de Conjunto** | Selector de conjunto (como la web y el Reciclador) y, debajo, sus tres pestañas. El Resumen son dos tarjetas (información del conjunto y código de acceso) y un botón de peligro. |
| **Recicladores y formularios del Administrador de Conjunto** | Lista de recicladores con tarjetas que se tocan y abren una hoja con «Revocar acceso» en rojo; invitar reciclador y editar los datos del conjunto en hojas inferiores; «Solicitar otro conjunto» como fila con flecha al final del Resumen, con una pantalla de tres tarjetas; «Dejar de administrar este conjunto» pasa a botón de peligro. |
| **Ventanas de confirmación** | Una ventana propia, centrada e igual en Android y en iPhone, con título, mensaje y dos botones en la misma fila («Cancelar» secundario y el de confirmar, un poco más ancho). El rojo se usa una sola vez por acción: si la acción sale de un botón de peligro, la ventana confirma en verde. |
| **Imagen adjunta y botón de descarga** | «Cambiar imagen» y «Quitar imagen» pasan a dos botones redondos con ícono (lápiz y papelera) sobre la esquina de una miniatura de ancho completo; sin imagen hay un recuadro punteado con «+». El botón de descarga es verde si descargar es lo único que se puede hacer en la pantalla (Desempeño) y secundario si ya hay otra acción principal (Agenda). |
| **Animaciones pequeñas** | Barras que crecen, hoja que sube, botón que se achica, tarjetas que aparecen y desvanecido en los cambios de pestaña; ninguna en textos, campos ni listas largas; nada si el teléfono tiene «Reducir movimiento». |
| **Estados de carga, vacío y error** | Carga con esqueleto de la forma de la tarjeta y pulso suave; vacío con un círculo verde suave, un título y un mensaje, sin botón; el error se queda como está. |
| **Inicio del Administrador del Sistema** | Aviso de solicitudes como una fila delgada, las tres pestañas de usuarios con línea debajo, y todos los filtros visibles y ordenados. «Invitar» y «Asignar conjuntos» lado a lado, y los dos formularios con etiqueta arriba de cada campo y botones fijos al fondo. |
| **Ficha de un usuario (Administrador del Sistema)** | Encabezado dentro de una tarjeta con una línea de estado que dice si la persona puede entrar («Puede entrar», «Bloqueada por intentos», «Correo sin verificar» o «Cuenta desactivada»), datos según el rol, sin la tarjeta «Cuenta» ni el idioma; «Desactivar cuenta» (o «Activar cuenta») como botón secundario al final, con confirmación y motivo opcional; sin «Editar» hasta que exista. |
| **Puntos de acopio** | Lista con pestañas de estado y «+ Nuevo» en la barra; ficha de lectura en tres tarjetas con «Cómo llegar» como acción principal; gestión del administrador en un menú «⋯» junto a «Editar»; formulario con la localidad antes de la dirección y la foto como botón. |
| **Notas internas del punto** | Antes «Comentarios». Una fila «Notas internas» en la ficha del Administrador del Sistema que abre una pantalla con una tarjeta por nota (correo del autor, fecha y texto); «+ Nueva» arriba a la derecha sube una hoja inferior para escribir. Sin «Ver más»: el backend devuelve todas. |
| **Agenda (Administrador de Conjunto)** | Selector de conjunto a todo el ancho, «Descargar agenda» como botón secundario de ancho completo debajo, «+ Nuevo» arriba a la derecha; cada tema se abre en una hoja desde abajo; el tema nuevo es una pantalla con dos tarjetas y botones fijos; la hoja de descarga queda con sus burbujas, sin «Cerrar». |
| **Desempeño (Administrador de Conjunto y Residente)** | Selector de conjunto de ancho completo con las burbujas de período debajo; «Descargar desempeño» en verde debajo de los filtros y apagado sin auditorías; resumen en una tarjeta destacada con el porcentaje de Bueno; gráfica de barras con franja de detalle, sin tabla ni leyenda; tres pestañas («Semana elegida», «Todas» y «Por tema») para los dos roles. |
| **Novedad: detalle y edición** | Tres tarjetas (mensaje, a quién llega y fechas); «Editar» y un ícono de archivar en la barra, con una confirmación en rojo que avisa que no se puede deshacer; la edición usa el formulario de tres tarjetas con el alcance y los conjuntos como texto. |
| **Comunicados, novedades y notificaciones** | Comunicados con tarjeta corta, detalle sin fechas repetidas y edición en tarjetas; formulario de novedad en tres tarjetas con los conjuntos elegidos por localidad; notificaciones con punto para la nueva y dos acciones con su nombre a la vista. |
| **Soporte técnico** | Tres pasos (elegir el problema, ver la solución y contactar a VerdeApp), con el comentario opcional salvo en «Otros»; «Mis reportes» como tarjetas cortas que abren un detalle con la foto grande y la respuesta. |
| **Solicitudes del Administrador del Sistema** | Estado y prioridad en dos campos lado a lado, detalle en tarjetas, «Responder» principal abajo; en las desvinculaciones, «Aprobar» principal y «Rechazar» secundario, cada uno con confirmación. |
| **Auditorías** | Detalle con la foto deslizable, tres tarjetas y quién auditó (público); formulario en cuatro tarjetas con botones de nivel con tinte; «Mis auditorías» agrupada por semana de lunes a domingo; el nivel con caras (sonrisa, neutra y triste) en toda la app, que reemplazan a ✓ ! ✕. |
| **Directorios** | Texto «¿Qué es…?» en una tarjeta plegable separada de la lista; en Recicladores, la localidad como encabezado de la lista («Recicladores en Usaquén · 4»), tarjeta con nombre, asociación y botón «Llamar» sin repetir la localidad; ficha del punto con la foto dentro de la primera tarjeta y visor al tocarla. |
| **Avisos que se leen** | Comunicados con el filtro de tipo como campo, urgentes juntos arriba con el color de peligro (sin fondo rosado) y tarjeta corta; detalle en dos tarjetas con el vencimiento; novedades «Del sistema» como tarjeta que abre su detalle (carrusel pospuesto); la pestaña «Novedades» del Administrador de Conjunto con la misma lista y un estado vacío más claro. |
| **Cambiar contraseña** | Casi igual: campos y requisitos en tarjetas y el botón fijo abajo. |
| Animación | **Sin intro fija de varios segundos.** Arranque con marca y animaciones pequeñas (sección 9.7). |
| Iniciar sesión con Google o Facebook | **Fuera por ahora.** |

---

## 2. Cómo se leen las etiquetas

Cada argumento lleva una de estas etiquetas, para no mezclar lo que dice una guía con lo que prefiere el equipo:

- **Regla del proyecto:** ya está decidida en `CLAUDE.md`, en `docs/requisitos/` o en el código.
- **Guía externa:** viene de una guía de Android, iPhone, de la web o de un estudio de usabilidad, con su enlace en la sección 9.
- **Preferencia propuesta:** criterio propio, sin una guía que lo exija.
- **Por verificar:** se leyó en una fuente secundaria o no se confirmó.

---

## 3. Pantalla de arranque y animaciones

**Hoy** (código revisado el 2026-12-18). `mobile/app.json` configura el arranque con fondo `#208AEF` (el azul de la plantilla de Expo) y el ícono por defecto de Expo (`splash-icon.png`); ninguno es de VerdeApp. Después del arranque hay una pantalla vacía con una rueda mientras se revisa si hay sesión (`src/app/_layout.tsx`) y luego la primera pantalla: tres cambios seguidos. En Expo Go no se ve el arranque de la app, solo el de Expo (no confirmado en un teléfono); se vería en una app instalada. La app no tiene hoy ninguna animación propia, aunque `react-native-reanimated` 4.7.1 está instalado.

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Hoy | Azul de Expo, pantalla vacía con rueda, primera pantalla. | Descartada: tres cambios seguidos y el azul no tiene que ver con VerdeApp. |
| Marca fija y desvanecido | El logo quieto y, al estar lista la sesión, un desvanecido hacia la pantalla. | Descartada: si la carga tarda, solo se ve el logo quieto, sin señal de que algo se carga. |
| **Marca fija con rueda pequeña si tarda y desvanecido** | El logo con el nombre y, solo si la carga pasa de unos 0,8 s, una rueda pequeña debajo; al final, un desvanecido de unos 0,5 s. | **Elegida** *(opción propuesta, aceptada por el equipo)* |
| Marca que late y desvanecido | El logo se agranda y se achica un poco mientras carga. | Descartada: más código y exige una pantalla propia con tiempo fijo. |

**Decisiones.**
- **Arranque con la marca:** el logo de VerdeApp **con el nombre «VerdeApp»**, sobre el verde de la app. Con el nombre y no solo el logo porque la hoja sola no dice cómo se llama la app. *Preferencia propuesta; el equipo la delegó.* Prototipo: [`arranque-y-animaciones.html`](../prototipos/prototipos-rediseno-movil/arranque-y-animaciones.html).
- **Rueda y desvanecido:** la rueda pequeña solo aparece si la carga tarda más de unos 0,8 s, y al estar lista la sesión la pantalla se desvanece (unos 0,5 s) hacia la primera pantalla. Quita el salto azul → vacío → pantalla. *Elegida por el equipo.*
- **Va contra una guía externa, y el equipo lo decidió sabiéndolo.** Apple pide que la pantalla de lanzamiento se parezca a la primera pantalla, sin texto ni marca, y que no sea una pantalla de presentación (guía externa, HIG «Launching»). El equipo prefirió la continuidad de marca, como en apps conocidas como Duolingo. No se verificó si esto afecta la publicación en la App Store. Si un revisor o el profesor lo piden, se cambia a un arranque de color liso y la marca queda en la bienvenida. Reemplaza mi propuesta inicial de un arranque sin marca.
- **El arranque nativo no se anima.** El del teléfono es fijo: la rueda y el desvanecido son una pantalla propia de la app que se muestra encima mientras carga. No suma una espera fija: se desvanece en cuanto la sesión está lista. Cómo mantener el arranque nativo hasta ese momento y ocultarlo con desvanecido (`expo-splash-screen`) queda por verificar al implementar.
- **Sin intro fija de varios segundos:** el arranque dura lo que tarde la carga. Una animación obligatoria estorbaría en una app que se usa varias veces al día, por ejemplo para avisar que el contenedor está lleno. *Preferencia propuesta.*
- **Modo oscuro:** el arranque necesita otro fondo en modo oscuro; la configuración del arranque admite una variante oscura. *Por verificar.*
- **Animaciones pequeñas:** sección 9.7.
- **`lottie-react-native`** (logos animados) está en la lista que Expo valida para el SDK 58 pero no está instalada; solo haría falta para una intro animada, y el equipo no la quiere.

---

## 4. Pantalla de bienvenida (nueva)

> **Hecho** en el issue #876: la bienvenida con dos botones es la primera pantalla sin sesión (`mobile/src/app/bienvenida.tsx`) y el login quedó solo con el formulario (sección 5).
>
> El diseño de las cuatro pantallas cambió en el issue #948 (ver el final de esta sección y de la sección 5).

**Por qué.** Hoy la app abre directo en el login. Residente y Reciclador se registran solos en la app, así que registrarse es una de las dos entradas principales, y la web ya lo resuelve así: el hero de la portada ofrece «Ya tengo cuenta» y «Unirse». Duolingo, Facebook y YouTube abren primero en una pantalla con esos dos caminos. *Observación del equipo, no una guía.*

**Quién la ve.** Solo quien es nuevo o cerró sesión. La sesión se guarda (`expo-secure-store`), así que quien ya entró no la ve al abrir la app. Por eso el costo de «un toque más» para quien ya tiene cuenta es pequeño. Las apps de dinero (Nequi, Nu) piden entrar cada vez por seguridad financiera; no es comparable.

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| **Bienvenida con dos botones** | Logo, nombre, frase, dos botones, legales al pie. | **Elegida** |
| Bienvenida con beneficios | La anterior más tres líneas que explican para qué sirve la app. | Descartada: más texto en una app que ya tiene mucho, y la mayoría llega sabiendo qué es. |

**Argumentos de la bienvenida con dos botones.**
- Una acción principal (verde) y una secundaria. *Preferencia propuesta.*
- El enlace de política de privacidad debe estar dentro de la app: Google Play lo pide en la ficha y dentro de la app (guía externa); Apple lo pide en la regla 5.1.1 (*por verificar*: leído en fuentes secundarias). En la bienvenida queda visible antes de crear la cuenta.
- Botones de 48 px de alto y 8 px de separación (Material: 48×48 dp; iPhone: 44×44). *Guía externa.*
- Costo: una pantalla más que mantener y probar.

**Cambio (issue #948, 2026-12-26): ola y ficha del logo.** Con la cabecera verde del login, la bienvenida se veía anticuada. Se compararon tres estilos con la misma organización: verde completo, **ola verde con el logo en una ficha** (elegida por el equipo, conserva los botones de la app) y titular grande sobre blanco. Después se acortó la ola (40 % de la pantalla): con la ola alta quedaba media pantalla verde sin contenido y lo de abajo apretado. Se descartó también subir el nombre y la frase dentro del verde.

---

## 5. Iniciar sesión

**Hoy.** Todo centrado en vertical: logo, título «Ingresa a VerdeApp» (que repite lo que ya dice la barra de arriba), frase, dos campos, enlace de olvido, botón y enlace de registro. El enlace de olvido queda lejos de la contraseña y del botón: cada enlace mide 44 px de alto (la medida correcta para tocar) y hay 12 px entre bloques, más el centrado.

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Login actual | Lo descrito arriba. | Para comparar. |
| Login estilo Duolingo | Como describió el equipo a Duolingo: campos arriba, botón, enlace de olvido bajo el botón, legales y redes al fondo. | Parcial: se toma «campos arriba»; se descarta el resto. |
| **Login solo formulario** | Solo el formulario, arriba; enlace de olvido a la derecha pegado a la contraseña; «Regístrate» bajo el botón. | **Elegida** |
| Login con logo pequeño | El anterior con logo pequeño arriba y legales al pie. | Descartada: los legales ya están en la bienvenida y en «Cuenta». |
| Login sin bienvenida | Una sola pantalla: login con botón «Crear cuenta». | Descartada: mezcla dos tareas en una pantalla y no tiene sitio para los legales. |

**Argumentos del login solo formulario.**
- **Formulario arriba:** web.dev advierte que el teclado del móvil puede tapar el formulario o el botón de entrar. Arriba casi nunca los tapa. *Guía externa.* Esto es más sólido que el ajuste del #844.
- **Enlace de olvido a la derecha o debajo del campo de contraseña y cerca de él:** Baymard y SitePoint. NN/g recomienda tener el enlace pero no dice dónde. *Guía externa, fuentes secundarias.*
- **Sin logo ni título repetidos:** la marca vive en la bienvenida. *Preferencia propuesta.*
- **Legales fuera del login:** aceptar términos se pide al crear la cuenta, no al entrar. *Guía externa* (Apple trata la aceptación de términos como un dato legal del momento de crear la cuenta).
- Sin bienvenida, esta pantalla quedaría muy desnuda: el login solo formulario depende de la bienvenida con dos botones.

**Cambio (2026-12-26): cabecera verde y hoja.** El equipo veía el login anticuado: dos campos sueltos sobre el fondo, sin identidad, y «Iniciar Sesión» repetido en la barra y en el botón.

| Opción | Veredicto |
| --- | --- |
| Logo, saludo y formulario en tarjeta | Descartada: repite el logo de la bienvenida y el saludo se sentía extraño. |
| Franja verde y tarjeta con el enlace de registro fuera | Descartada: contenido suelto sobre el fondo. |
| **Cabecera verde y hoja hasta abajo, sin logo** | **Elegida por el equipo** |
| La anterior con logo pequeño | Descartada: repite marca. |
| Toda blanca con título grande | Descartada: menos carácter. |

- Reemplaza «sin título» de arriba: el título es «Inicia sesión» y la barra del sistema no se muestra. Se conserva «sin logo» y «formulario arriba».
- Con el teclado abierto la cabecera se encoge (sin la frase).
- El registro y «Olvidé mi contraseña» usan el mismo estilo (`PantallaConCabecera`).
- No se pudo confirmar qué apps publicadas usan este formato; no se toma como argumento.
- Por comprobar en un teléfono: el teclado en una pantalla pequeña y la barra de estado clara en iPhone y Android.

**Registro y «Olvidé mi contraseña» (issue #948).** Usan la misma cabecera verde. En el registro por pasos, la barra de avance y el título del paso van en la cabecera. Las pantallas de resultado («Revisa tu correo») también.

### 5.1 Iniciar sesión con Google o Facebook

**Decisión: fuera por ahora.** *Preferencia propuesta.* No es un tema de dinero. Las razones:
- El backend no lo tiene: habría que implementarlo.
- No corre en Expo Go; pide una app instalada.
- Apple pide ofrecer su propio inicio de sesión («Iniciar con Apple») cuando se ofrece otro de terceros (*por verificar*: leído en un foro de Apple, no en el texto oficial de la regla 4.8).
- Los administradores de conjunto entran por invitación al correo.

---

## 6. Registro (Residente y Reciclador)

**Quién se registra.** Solo Residente y Reciclador se registran solos en la app. El Administrador de Conjunto y el Administrador del Sistema reciben una invitación al correo. *Regla del proyecto.*

> **Hecho** en el issue #878: elegir rol con filas con ícono y aviso (`EleccionDeRol`) y formulario por pasos con barra de avance (`mobile/src/app/registro.tsx`).
>
> Desde el issue #948 lleva la cabecera verde: «Crea tu cuenta» al elegir rol, y en los pasos el título y la barra de avance van arriba. Lo que se describe abajo sobre campos y pasos sigue igual.

### 6.1 Elegir rol

Hoy son dos tarjetas simples con solo el nombre del rol. No hay nada que le diga a un administrador que su cuenta no se crea aquí.

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| **Filas con ícono** | Dos filas de 72 px con ícono, una línea y flecha, más un aviso: «¿Administras un conjunto? Tu cuenta se crea con una invitación que llega a tu correo». | **Elegida** |
| Mosaicos grandes | Dos mosaicos grandes con descripción larga. | Descartada: más texto, ocupa toda la pantalla y puede no caber. |
| Rol dentro de la barra de avance | El rol como paso 1 de la barra de avance. | Descartada: el total depende del rol (Residente 4 pasos, Reciclador 3) y en el paso 1 la barra no sabe cuántos son. |

Los íconos del prototipo son emojis de prueba; los reales saldrían de un solo conjunto de íconos de la app.

> **Ajuste** después de usarlo: el aviso no decía cómo pedir la cuenta y quedaba perdido abajo. Ahora es una tercera fila, como en la web, que abre los pasos (`/cuenta-administrador`).

### 6.2 Formulario

Hoy el formulario del Residente es una pantalla larga con 12 campos y una casilla. Se propone partirlo en pasos.

**Orden decidido.**
- **Residente (3 pasos):** Tus datos (nombres, apellidos, teléfono), Tu conjunto (localidad, conjunto, unidad, apartamento, código de acceso) y Tu cuenta (correo y su confirmación, contraseña y su confirmación, casilla de términos, «Crear cuenta»).
- **Reciclador (2 pasos):** Tus datos (con localidad y asociación) y Tu cuenta.

**Por qué «Tu cuenta» al final.**
1. Es el mismo paso para los dos roles, y tiene la contraseña, los términos y el botón final. *Preferencia propuesta.*
2. La casilla de términos queda en el momento de crear la cuenta (Apple HIG, Sign in with Apple, trata esa aceptación como un dato legal). *Guía externa.*
3. Lo fácil va primero (nombre y apellido) y lo que pide pensar después. *Preferencia propuesta.*

**Más argumentos a favor de partirlo.** Apple pide minimizar lo que se escribe y habilitar «Siguiente» solo cuando los campos requeridos están llenos (HIG, «Managing accounts» y «Entering data»). *Guía externa.* Menos campos por pantalla también ayuda con el teclado.

**Costos.**
- Más toques y más código: hay que guardar lo escrito entre pasos y validar cada paso. Las 29 pruebas del registro actual se reescriben.
- El código de acceso del conjunto se valida en el servidor al enviar todo, así que, si está mal, el error sale en el último paso. Pasa igual hoy. Se arreglaría con un endpoint que valide el código en el paso 2; no existe.
- **Por verificar:** ninguna guía dice a partir de cuántos campos conviene dividir un formulario. Es criterio del equipo.

---

## 7. Olvidé mi contraseña

> **Hecho** en el issue #877: la pantalla cambia a «Revisa tu correo» (`mobile/src/app/olvide-contrasena.tsx`).
>
> Desde el issue #948 lleva la cabecera verde («Recupera tu cuenta» y «Revisa tu correo») y el contenido en una hoja.

**Cómo funciona.** Un solo campo, el correo. La app le pide al backend que envíe el enlace (`POST /auth/forgot-password`, máximo 5 intentos por minuto) y el backend responde con el mismo mensaje exista o no la cuenta, para no revelar qué correos están registrados. El enlace se abre en el navegador del teléfono, donde se escribe la contraseña nueva. No hay código de verificación como en Duolingo: este flujo no lo tiene. *Regla del proyecto.*

**Hoy.** Texto, campo y botón pegados arriba; el resto queda vacío. Al enviar aparece una franja pequeña con el aviso, el botón sigue activo (se puede enviar dos veces) y no hay un siguiente paso claro.

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Pantalla actual | Lo descrito arriba. | Para comparar. |
| **Pantalla que cambia a «Revisa tu correo»** | Al enviar, la **misma pantalla** cambia a «Revisa tu correo», con el correo escrito, «Volver a iniciar sesión» y «¿No llegó? Usar otro correo». | **Elegida** |
| Aviso destacado | Aviso más grande y botón apagado «Enlace enviado». | Descartada: sigue siendo un formulario con un aviso. |

**Cómo es el recorrido elegido.**
1. En el login se toca «¿Olvidaste tu contraseña?» y se abre la pantalla del campo. El botón «Enviar enlace» está apagado hasta escribir un correo válido; el error sale al salir del campo (así funciona hoy).
2. Se toca «Enviar enlace».
3. La pantalla no es otra ruta: cambia su contenido a «Revisa tu correo». El texto dice «Si … está registrado, te enviamos un enlace…», igual que hoy: no confirma que la cuenta exista.
4. Quedan dos opciones: volver al login o volver al campo con otro correo. La flecha de atrás siempre lleva al login.

**Argumentos.** El resultado ocupa la pantalla y el botón de enviar desaparece, así que no se envía dos veces por error. Siempre hay un siguiente paso. *Preferencia propuesta: es un patrón común, pero no encontré una guía que lo exija.* Costo: un estado más que programar y probar.

**Fuera de alcance:** «Reenviar enlace» con cuenta atrás. Pide más lógica por el límite de intentos.

---

## 8. Cuenta y perfil

**Qué son.** Dos pantallas distintas. «Cuenta» se abre tocando la foto del encabezado y reúne lo de la cuenta y de la app. «Perfil» muestra y edita los datos de la persona.

**Cómo están hoy.**
- **Cuenta:** una tarjeta grande con foto, nombre y rol que abre el perfil; «Cambiar contraseña»; «Soporte técnico» (no lo ve el Administrador del Sistema); idioma y tema como listas abiertas, cinco filas en total; y «Cerrar sesión» en rojo con confirmación. No hay enlaces a términos ni a la política de privacidad.
- **Perfil:** foto, botón «Cambiar foto», nombre y rol; una tarjeta «Información personal» con botón «Editar» (nombre, teléfono, correo y, en el Reciclador, su visibilidad en el directorio); y una tarjeta con los datos propios del rol.
- **Lo que no funciona bien:** la foto, el nombre y el rol salen en las dos pantallas; dentro del perfil el nombre sale dos veces (título y «Nombre completo»); «Cambiar foto» y «Editar» son dos botones sueltos; y «Cuenta» es larga, porque idioma y tema empujan «Cerrar sesión» hacia abajo.

**Lo que dicen las guías.**
- Android pide una pantalla de cuenta aparte, con destinos como cuenta, ayuda y comentarios, y los ajustes en lista con su valor a la vista ([Material, patrón de ajustes](https://developer.android.com/design/ui/mobile/guides/patterns/settings)). *Guía externa.*
- Apple dice que los ajustes pueden ofrecerse desde una vista de perfil o cuenta ([HIG, Settings](https://developer.apple.com/design/human-interface-guidelines/settings.md)). *Guía externa.*
- **Límite:** ninguna guía define «Cuenta» y «Perfil» como dos pantallas distintas. Esa estructura, que el equipo observó en aplicaciones como Facebook, es una *preferencia propuesta*.

### 8.1 Cuenta

> **Hecho** en el issue #879: lista agrupada con idioma y tema en hoja inferior (`mobile/src/app/(comun)/cuenta.tsx`).

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Actual | Lo descrito arriba. | Para comparar. |
| **Lista agrupada, preferencias en filas** | Una fila compacta de perfil arriba; grupos con título («Cuenta», «Preferencias», «Ayuda y legal»); idioma y tema son filas con su valor, que abren una lista corta. | **Elegida** |
| Lista agrupada, preferencias a la vista | Igual, pero idioma y tema se eligen con selectores pequeños, sin abrir nada. | Descartada: un toque menos, pero los selectores pequeños son más difíciles de tocar (Material pide 48 × 48 dp) y tres opciones de tema apretadas pueden no caber. |
| Una sola pantalla | Perfil y ajustes juntos, sin pantalla de perfil aparte. | Descartada: mezcla dos tareas, es larga (el Administrador de Conjunto puede tener varios conjuntos), Material pide evitar la gestión de la cuenta dentro de los ajustes y es el cambio más grande. |

**Argumentos de la elegida.**
- La foto, el nombre y el rol van en una sola fila: el perfil completo está un toque más allá y no se repite. *Preferencia propuesta.*
- Los grupos con título ordenan lo que hoy son tarjetas sueltas. *Preferencia propuesta.*
- Mide unos 110 px menos que la actual en el dibujo (570 contra 680), así que «Cerrar sesión» queda más cerca de la vista. No se comprobó en un teléfono real.
- Se agregan «Términos de uso» y «Política de privacidad» en «Ayuda y legal». Google Play pide el enlace a la política de privacidad dentro de la app (*guía externa*); Apple lo pide en la regla 5.1.1 (*por verificar*).
- «Soporte técnico» pasa a «Ayuda y legal» y no sale para el Administrador del Sistema, que atiende las consultas en «Solicitudes». *Regla del proyecto.*
- **Costo:** cambiar idioma o tema cuesta dos toques (abrir y elegir) en vez de uno.

**Idioma y tema.** Al tocar la fila se abre una **hoja inferior**: un panel que sube desde abajo con las opciones y una marca en la elegida. Al elegir, se aplica al instante y se cierra. Es como funciona hoy, pero en dos pasos. La hoja inferior es una *preferencia propuesta*, porque queda al alcance del pulgar; no encontré una guía que la exija. Se podría usar un diálogo centrado o una pantalla aparte; no se compararon.

**Cerrar sesión** queda al final, en rojo, con su confirmación. Hoy esa confirmación es una ventana nativa de Android; se cambia junto con las demás en el issue de ventanas propias.

### 8.2 Perfil

> **Hecho** en el issue #880: foto tocable con `HojaDeFoto`, «Editar», «Cancelar» y «Guardar» en la barra (`mobile/src/app/(comun)/perfil.tsx`), datos en dos grupos y la misma hoja en `FotosEvidencia` (`mobile/src/components/HojaDeFoto.tsx`).

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Actual | Lo descrito arriba. | Para comparar. |
| **Foto tocable y «Editar» en la barra** | La foto lleva una cámara y se toca para cambiarla; «Editar» va a la derecha de la barra superior; datos en lista agrupada, sin la fila repetida del nombre. | **Elegida** |
| Como hoy, sin la repetición | Igual que ahora, pero sin el nombre repetido y con «Editar mis datos» a ancho completo. | Descartada: sigue habiendo dos botones separados para foto y datos. |

**Argumentos de la elegida.**
- Se quita el botón «Cambiar foto»: tocar la foto la cambia, con un ícono de cámara que lo avisa. Es un patrón que el equipo observó en muchas aplicaciones. *Preferencia propuesta.*
- Al tocar la cámara se abre una hoja inferior con «Tomar foto» y «Elegir de la galería» (hoy es una ventana nativa con las mismas dos opciones). No existe «Quitar foto» y no se agrega. *Regla del proyecto (alcance actual).*
- «Editar» va en la barra superior. No encontré una página de Material que lo exija: es un patrón de uso común (*por verificar*).
- Al tocar «Editar» la misma pantalla pasa a formulario, con «Cancelar» a la izquierda y «Guardar» a la derecha, en lugar de los dos botones al pie. El equipo descartó un botón de ancho completo debajo de los datos.
- **Costos:** «Guardar» en la barra queda lejos del pulgar, y algunos formularios largos prefieren un botón al pie (*por verificar*); si hay cambios sin guardar, conviene preguntar antes de perderlos al tocar «Cancelar».
- **Accesibilidad:** una foto que se toca no se entiende sola; la cámara lo avisa a la vista, y el lector de pantalla debe decir «Cambiar foto».
- **Reglas que se conservan.** El Administrador del Sistema no edita sus datos (sin «Editar») pero sí cambia su foto. El Reciclador edita también su asociación y si aparece en el directorio. El correo no se edita. *Regla del proyecto.*

### 8.3 Términos de uso y política de privacidad

**Dónde aparecen:** en la bienvenida, en el registro y en «Cuenta», con el mismo destino. Hoy, en el registro, abren las rutas `/terminos-de-uso` y `/privacidad` de la web en el navegador del teléfono (`EXPO_PUBLIC_WEB_URL`).

**Decisión:** navegador del teléfono, que es lo que ya hace la app en el registro (`abrirDocumentoLegal` en `mobile/src/api/documentos-legales.ts`); «Cuenta» solo agrega los dos enlaces. El equipo dijo que las tres opciones le parecían bien y delegó la elección; el profesor puede cambiarla. *Preferencia propuesta, apoyada en una prueba real del #841.*

| Opción | Ventajas | Costos |
| --- | --- | --- |
| **Navegador del teléfono** (lo de hoy) | Un solo texto, siempre vigente. Sin dependencias nuevas y sin código nuevo: ya está hecho. Siempre carga la dirección pedida. | Sale de la app y hay que volver. Necesita internet y la dirección de la web bien configurada. |
| Pestaña del navegador dentro de la app (`expo-web-browser`, ya instalado) | Un solo texto vigente, y se siente parte de la app: una «✕» vuelve sin cambiar de aplicación. | **Ya se probó en el #841 y falló:** al tocar el enlace por segunda vez mostraba la página donde la persona había dejado de navegar, no la pedida. Por eso se cambió al navegador del teléfono. Descartada salvo que se encuentre cómo evitarlo. |
| Pantalla propia con el texto | No sale de la app y se lee sin internet. | Unos 22 KB en español y otros tantos en inglés duplicados respecto a la web. Un cambio legal en la web se ve al instante; en la app solo llega con una versión nueva, y quien no actualice vería términos viejos. Dos pantallas largas más sus traducciones y pruebas. |

**Nota:** la pestaña dentro de la app sí se usa hoy para abrir adjuntos (`abrir-archivo.ts`), donde ese problema no molesta porque cada archivo tiene su propia dirección.

### 8.4 Lo que no cambia en esta parte

«Cambiar contraseña» (tres campos, requisitos que se marcan solos y aviso de que las contraseñas coinciden) y «Soporte técnico» (pestañas «Escribir» y «Mis novedades») se dejan como están; solo cambian de lugar dentro de «Cuenta».

---

## 9. Lenguaje visual básico

**Qué se compara.** Tarjetas, botones, barra inferior e íconos, usando como ejemplo la ficha de un punto de acopio en sus dos versiones: la de lectura (Residente y Reciclador) y la de gestión (Administrador del Sistema). Todos los estilos usan la paleta actual de `theme.ts`: cambia la forma, no los colores (la marca queda fuera de este issue).

**Cómo está hoy** (revisado en el código el 2026-12-16).
- Esquinas redondeadas: radio 8 en 76 sitios, 12 en 55, 16 en 8 y píldoras en 23. No son cuadradas.
- Bordes de 1 px en 97 sitios y ninguna sombra.
- La barra inferior es la que trae la librería de navegación, con solo el color y el borde cambiados (`BarraDePestanas.tsx`).
- Los íconos se dibujan con `expo-symbols`: Material Symbols en Android y SF Symbols en iPhone. Por eso se ven distintos en cada teléfono y no coinciden con los de la web.
- **Hipótesis, no comprobada con usuarios:** lo que da la sensación de aplicación antigua son los muchos bordes finos (cada pieza parece una caja), más la barra y los íconos, y no las esquinas.

### 9.1 Tarjetas y superficies

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Actual | Tarjeta con borde de 1 px, esquinas de 12. | Descartada: demasiados bordes finos; cada pieza parece una caja. |
| **Suave** | Tarjeta rellena sin borde, esquinas de 16 y botones en píldora; el fondo de la pantalla usa el color `inset` que ya existe. | **Elegida como base** |
| **Plano** | Sin tarjetas: una sola superficie, con líneas finas y espacio entre secciones. | **Elegida para listas** (la lectura larga pasó a tarjeta en el issue #963) |
| Con sombra | Como la suave, pero con sombra. | Descartada: el equipo la vio igual a la suave; además la sombra casi no se nota en modo oscuro. |

**Cómo se combinan** *(preferencia propuesta; el equipo dijo que le gustaban los dos y pidió que se decidiera aquí)*. Ninguna de las guías consultadas obliga a usar un solo estilo ni prohíbe combinarlos; la regla se propone para que no se mezclen al azar:
1. **Sin bordes en ninguna parte.**
2. Un **contenedor relleno** de esquinas redondeadas agrupa lo que va junto: una ficha, un comunicado, un grupo de ajustes.
3. Dentro del contenedor, las filas se separan con una **línea fina**.
4. El **contenido de lectura larga** (el texto de un comunicado, un detalle) va dentro de una tarjeta, con sus partes separadas por línea fina. **Cambio (issue #963):** antes decía «plano sobre el fondo, sin contenedor», pero las pantallas de detalle de la app ya usaban tarjeta, y en las lecciones el texto plano se veía desordenado.
5. Los botones tienen forma de **píldora**.

**Guía externa.** Material 3 distingue la tarjeta rellena, la elevada (con sombra) y la de contorno (con borde); la actual es de contorno (Compose, *Card*). *Guía externa.* Las esquinas de 16 salen de lo que el equipo observó en otras aplicaciones y de la escala común de Material; las fuentes consultadas **no coinciden** en el valor exacto de cada paso de esa escala (*por verificar*).

**Costos.** En modo claro el contraste entre la tarjeta y el fondo del estilo suave es bajo: hay que probarlo en un teléfono real.

### 9.2 Botones y enlaces *(propuesta: se confirma pantalla por pantalla; ya se aplicó a la ficha del punto de acopio, sección 11)*

**Observación del equipo.** En el prototipo de la ficha, «Editar», «Dar de baja» y «Copiar dirección» salen en gris y «Eliminar» sale en un rojo muy suave, así que el prototipo no cumple su propia regla de peligro. Tampoco convence cómo se organizan la ficha y sus tres botones de gestión. Por eso esta regla queda solo como punto de partida: se vuelve a decidir al diseñar la ficha del punto de acopio, junto con las demás listas y fichas (sección 11, punto 3).

- **Botón principal** (verde): la acción que se espera de la pantalla, una por pantalla. Ejemplos: «Guardar», «Enviar», «Cómo llegar».
- **Botón secundario** (relleno suave): otras acciones que cambian algo o abren otra cosa: «Copiar dirección», «Editar», «Desactivar cuenta» y «Archivar».
- **Botón de peligro** (rojo suave): «Eliminar», «Dar de baja», «Dejar de administrar este conjunto» y «Revocar acceso», siempre con confirmación (el color de la ventana de confirmación se decide en la sección 9.5). *Decisión del equipo (2026-12-18):* «Dejar de administrar este conjunto» se sumó al rojo porque, aunque no borra el registro, envía una petición de desvinculación y se parece a eliminar; como botón secundario se veía igual que «Generar código nuevo», que es una acción de rutina. Por la misma razón se sumó «Revocar acceso» (quitar el acceso de un reciclador a un conjunto). «Desactivar cuenta» y «Archivar» no llevan este estilo, aunque pidan confirmación; «Archivar» una novedad no se puede deshacer y se deja como secundario por decisión del equipo.
- **Enlace** (texto verde, sin caja): leer o navegar sobre un dato que ya se ve: el teléfono para llamar, el correo para escribir, «¿Olvidaste tu contraseña?».
- **Botón de descarga:** sigue las mismas reglas; su color se explica en la sección 9.6.
- **Tamaño de toque:** 48 dp en Android y 44 pt en iPhone, también para los enlaces: por eso miden 44 px de alto aunque se vea solo el texto. *Guía externa.*
- Qué color exacto lleva cada botón es del issue de colores, no de este.

### 9.3 Barra inferior

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Actual | La de la librería, con íconos por defecto y etiqueta de 10. | Descartada: todo pequeño y sin una marca fuerte de cuál está activa. |
| Indicador en píldora | La barra de Material 3: píldora detrás del ícono de la opción activa, etiqueta de 12. | Descartada: el equipo no vio que aportara. |
| Íconos grandes, texto solo en la activa | Íconos de 28; la etiqueta aparece solo en la opción activa. | Descartada: sin etiqueta, el ícono carga solo con el significado, y los íconos actuales no son claros. |
| **Íconos grandes con etiqueta siempre visible** | Íconos de unos 28 y etiqueta en todas las opciones; la activa en negrita y con color. | **Elegida** *(el equipo delegó la decisión)* |

**Por qué.** NN/g recomienda que los íconos de navegación lleven siempre una etiqueta visible, porque casi ningún ícono tiene un significado estándar (*guía externa*, leída en resúmenes de sus artículos: [Icon usability](https://www.nngroup.com/articles/icon-usability/)). Material usa solo íconos en las opciones inactivas cuando hay 4 o 5 destinos; esa lectura sale de un artículo de terceros, no de la página oficial (*por verificar*). Que sean más grandes responde a que el equipo los vio pequeños; las medidas exactas se deciden al implementar.

### 9.4 Íconos

- **Hoy:** el conjunto del sistema en cada teléfono (ver arriba).
- **Opción:** un solo conjunto para toda la app, el mismo de la web (`lucide`), para que queden iguales en Android, iPhone y la web. *Preferencia propuesta.*
- **Verificado el 2026-12-21 (issue #864):** `lucide-react-native` funciona con React 19 y `react-native-svg`, y `pnpm audit` sale limpio, pero instalado de la forma normal suma 1,7 MB (+30 %) al empaquetado de Android. La investigación recomendó dibujar los 54 íconos que usa la app con `react-native-svg`, sin dependencia nueva. Detalle, alternativas y horas de migración en [`investigacion-iconos-movil.md`](investigacion-iconos-movil.md).
- **Decidido el 2026-12-22 (issue #872):** el equipo eligió instalar `lucide-react-native` 0.577.0, la misma versión que usa la web, y que cada pantalla importe el ícono que necesita (`import { Inbox } from "lucide-react-native"`). Se aceptó el peso: con la librería el empaquetado de Android pasó de 5,76 a 7,36 MB (+1,6 MB). No se crea una tabla de dibujos propia. `expo-symbols` se quitó del proyecto. Los íconos rellenos de iPhone pasaron a línea, porque `lucide` no tiene versión rellena.

### 9.5 Ventanas de confirmación

**Cómo está hoy** (código revisado el 2026-12-18). La app usa la ventana del sistema: título, mensaje y dos botones de texto en azul, a la derecha. El azul lo pone el teléfono, no VerdeApp, y en iPhone se ve distinta. Se contaron antes 12 usos; en el código hay **11 llamadas**: ocho confirmaciones y tres listas para elegir una foto. Las ocho confirmaciones son cerrar sesión, borrar las notificaciones leídas, regenerar el código de acceso, eliminar un comunicado, eliminar un tema de la Agenda, revocar el acceso de un reciclador, asignar un conjunto a un administrador y enviar una invitación a un administrador. Las tres de elegir foto (foto de perfil, evidencia de una auditoría e imagen adjunta de soporte) no son confirmaciones: pasan a una hoja inferior, como ya se decidió para la foto de perfil (sección 8.2).

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Botones de texto lado a lado | Como hoy, con los colores de VerdeApp. | Descartada: un botón de texto no se ve como botón y no usa los botones de la regla de la sección 9.2. |
| **Botones con relleno lado a lado** | «Cancelar» secundario y el de confirmar principal o de peligro, en la misma fila. | **Elegida** |
| Botones apilados a ancho completo | El de confirmar arriba y «Cancelar» debajo. | Descartada: es casi igual a la elegida, pero ocupa más alto. |

**Qué queda decidido.**
- Una ventana propia, centrada e igual en Android y en iPhone, con el título (la pregunta), el mensaje (el efecto) y dos botones en la misma fila: «Cancelar» (secundario) y el de confirmar, un poco más ancho. *Preferencia propuesta.*
- El botón de confirmar nombra la acción («Sí, cerrar sesión», «Sí, revocar») y no es un «Aceptar» suelto: lo piden las guías de eBay y Visa (*guía externa, leída en resúmenes*). Se conservan los textos que la app ya tiene.
- **Cuándo es rojo** *(regla del equipo, 2026-12-18)*: **el rojo se usa una sola vez por acción.** Si la acción sale de un botón de peligro, ya se anunció y la ventana solo confirma, en verde. Si sale de algo que no es un botón de peligro (un enlace, un botón verde o gris, un menú «⋯») y quita algo, el rojo va en el botón de confirmar de la ventana. El equipo descartó «siempre verde» y «siempre rojo» porque no distinguen si la acción ya se anunció.

| Ventana | Sale de | Confirmar |
| --- | --- | --- |
| Cerrar sesión | Botón rojo al final de «Cuenta» | Verde |
| Eliminar tema | Botón de peligro | Verde |
| Eliminar comunicado | Botón de peligro | Verde |
| Revocar acceso | Botón rojo de la hoja del reciclador | Verde |
| Regenerar código | Botón secundario «Generar código nuevo» | Verde |
| Asignar conjunto | Botón principal | Verde |
| Enviar invitación | Botón principal | Verde |
| Borrar leídas | Enlace en rojo | Verde |

- Con las pantallas de hoy, las ocho confirman en verde. El rojo en la ventana aparecería, por ejemplo, para «Eliminar definitivamente» de un punto de acopio, que sale de un menú «⋯» (sección 11).
- **Dos ajustes frente a lo decidido antes.** La ventana de «Borrar leídas» confirma en verde, no con el botón de peligro (sección 12.3): su enlace ya es rojo. «Regenerar código» confirma en verde porque el equipo lo ve como una acción de rutina, aunque el mensaje avisa que el código actual deja de funcionar de inmediato.
- Apple sugiere que «Cancelar» sea el botón por defecto en las acciones destructivas (*guía externa:* [Apple, Alertas](https://developer.apple.com/design/human-interface-guidelines/alerts.md)); no se decidió.
- **Costo:** más código que la ventana del sistema, y hay que cuidar el botón de atrás de Android y el lector de pantalla.

### 9.6 Imagen adjunta y botón de descarga

**Imagen adjunta: cómo está hoy** (código revisado el 2026-12-18). Cuando adjuntas una imagen en comunicados, novedades, puntos de acopio, soporte y agenda, ves una miniatura de 72 px y, a su lado, dos enlaces de texto apilados: «Cambiar imagen» (verde) y «Quitar imagen» (rojo). Al editar un comunicado o una novedad que ya tiene imagen, solo sale el texto «Imagen actual» y el enlace «Quitar imagen», sin la imagen. El formulario de auditoría usa otra forma: miniaturas con una × y una casilla «+», hasta tres fotos.

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Dos enlaces de texto al lado de la miniatura | Como hoy. | Descartada: los enlaces no se ven como botones y quedan juntos, así que un toque en falso quita la imagen sin avisar; además la miniatura es tan chica que casi no se ve cuál es. |
| Miniatura grande y dos botones secundarios | La miniatura a todo el ancho y debajo «Cambiar imagen» y «Quitar imagen» lado a lado. | Elegida primero y **reemplazada el 2026-12-21**: al probarla en un teléfono, el relleno del botón se confundía con el fondo y «Adjuntar imagen» parecía texto suelto. |
| **Recuadro con «+», hoja de filas y dos íconos sobre la foto** | Sin imagen, un recuadro punteado con «+»; con imagen, la miniatura con un lápiz y una papelera redondos en la esquina; la hoja trae dos filas con ícono («Tomar foto» y «Elegir de la galería»), no botones. | **Elegida** *(decisión del equipo tras probar en el teléfono, 2026-12-21)* |
| Miniatura con × y enlace «Cambiar imagen» | La × sobre la esquina quita la imagen, como en la auditoría. | Descartada: una × sin texto no dice qué hace, y el equipo ya descartó un ícono sin texto en la Agenda (sección 10.11). |

**Qué queda decidido.**
- Es un solo componente para comunicados, novedades, puntos de acopio, soporte y agenda. Sin imagen se ve un recuadro punteado con «+» y «Adjuntar imagen».
- «Cambiar imagen» abre la misma hoja inferior de «Adjuntar imagen» («Tomar foto» y «Elegir de la galería», dos filas con ícono a la izquierda).
- **«Cambiar imagen» y «Quitar imagen» son dos botones redondos con ícono (lápiz y papelera) sobre la esquina de la foto**, con su nombre para los lectores de pantalla. **«Quitar imagen» no es rojo y no pide confirmación:** no borra nada guardado, se puede volver a adjuntar y, en comunicados, el cambio solo se guarda al enviar el formulario (verificado en el formulario de comunicados, no en los demás).
- Al editar un comunicado o una novedad, se muestra la imagen actual como miniatura con los mismos dos botones de la esquina. El código ya guarda la dirección de la imagen actual, así que se puede mostrar; no se probó en un teléfono.
- **La auditoría no cambia:** conserva las miniaturas con × y la casilla «+», porque con tres fotos los botones de texto no caben.

**Botón de descarga.** La Agenda lo tiene secundario (gris) y Desempeño lo tiene verde (secciones 10.11 y 10.13). *Regla del equipo (2026-12-18):* **no se unifica el color; se escribe la regla.** Es verde (principal) cuando descargar es lo único que se puede hacer en la pantalla, como en Desempeño. Es secundario cuando la pantalla ya tiene otra acción principal, como en la Agenda, donde esa acción es «+ Nuevo». Es la regla de la sección 9.2 de una sola acción principal por pantalla. Se descartó poner los dos en verde (la Agenda tendría dos principales) y poner Desempeño en gris (la pantalla quedaría sin acción principal). Prototipo: [`imagen-y-descarga.html`](../prototipos/prototipos-rediseno-movil/imagen-y-descarga.html).

### 9.7 Animaciones pequeñas

**Hoy.** La app no tiene ninguna animación propia. Lo que se ve es del sistema: el deslizamiento al abrir una pantalla y al volver (el código no lo apaga; no se probó en un teléfono) y, en la barra inferior, un cambio de pestaña **instantáneo**: en la librería instalada la opción `animation` de la barra viene por defecto en `none`, y ofrece `fade` y `shift`.

**Qué se anima** *(decidido por el equipo; el prototipo muestra las cuatro primeras: [`arranque-y-animaciones.html`](../prototipos/prototipos-rediseno-movil/arranque-y-animaciones.html))*:
1. **Barras del desempeño:** crecen desde abajo, una tras otra (unos 600 ms cada una).
2. **Hoja inferior:** sube desde abajo (unos 280 ms) y el fondo se oscurece suave.
3. **Botón al tocarlo:** se achica un poco mientras se presiona (unos 100 ms).
4. **Tarjetas de una lista:** aparecen subiendo unos 8 px, una tras otra, solo las primeras 6 (unos 250 ms cada una).
5. **Arranque:** rueda y desvanecido de la sección 3.
6. **Cambio de pestaña de la barra inferior:** un desvanecido corto (unos 150 ms), no un deslizamiento. *Preferencia propuesta, sin prototipo.* Material pide el desvanecido para la barra inferior y advierte contra el movimiento lateral, porque da a entender que las pestañas están en fila y que se puede arrastrar entre ellas (guía externa: [sistema de movimiento](https://material.io/design/motion/the-motion-system.html) y [barra inferior](https://material.io/components/bottom-navigation)). De Apple no se encontró una guía oficial; un foro de desarrolladores dice que en iPhone ese cambio es instantáneo por diseño (opinión de la comunidad, no norma: [foro de Apple](https://developer.apple.com/forums/thread/722475)).
7. **Cambio de contenido de las pestañas dentro de una pantalla** (por ejemplo «Activos» y «Vencidos»): un desvanecido del contenido de unos 150 ms. *Preferencia propuesta, sin fuente;* se apoya en el cambio brusco que se vio al cambiar de pestaña en el Desempeño.
8. **Esqueleto de carga:** un pulso suave de unos 1,2 s (sección 9.8).

**Qué no se anima.** Los textos, los campos de formulario y las listas largas (solo las primeras tarjetas visibles). El paso entre pantallas se queda con el deslizamiento del sistema, que es el que se ve en apps como Duolingo.

**Reglas.**
- Cortas, entre 100 y 300 ms, y solo cuando ayudan a entender qué pasó (algo aparece, algo cambia de lugar). *Preferencia propuesta; falta compararla con las guías oficiales de Apple y de Material.*
- Si el teléfono tiene activado «Reducir movimiento», no se anima nada y todo aparece de golpe. React Native avisa de esa opción y `react-native-reanimated` la respeta. *Por verificar en un teléfono.*
- Un solo juego de tiempos y curvas, guardado en un archivo de la app como los colores de `theme.ts`, para que todo se sienta igual y se cambie en un lugar.
- **Costo:** cada animación es código y pruebas que mantener, y el desvanecido de la barra hay que probarlo en un teléfono (la pantalla anterior se ve mientras se desvanece).

### 9.8 Estados de carga, vacío y error

**Cómo está hoy** (código revisado el 2026-12-18). La app ya tiene un conjunto común, `EstadosComunes`, que usan unas 24 pantallas:
- **Carga:** cuatro barras grises iguales de 72 px, sin movimiento, las mismas en todas las listas. Al terminar, las tarjetas reales tienen otra forma y el contenido «salta».
- **Vacío:** un ícono, un título y un mensaje en gris, centrados.
- **Error:** tres mensajes según la causa (el servidor falló, otro error y sin permiso) con «Reintentar» en verde (en «sin permiso», «Volver»), y una franja roja «Sin conexión con el servidor» arriba de la pantalla.
- **Falla con datos ya en pantalla:** si falla «cargar más», la lista se conserva y al pie sale un mensaje con «Reintentar». Si falla al **actualizar** (jalar para refrescar), el código conserva la lista y **no muestra ningún aviso**. No se probó en un teléfono.

| Parte | Opción | Veredicto |
| --- | --- | --- |
| Carga | Hoy: cuatro barras grises lisas | Descartada: el contenido salta al terminar y, quieta, parece congelada. |
| Carga | **Esqueleto con la forma de la tarjeta y pulso suave** | **Elegida** *(opción propuesta, aceptada por el equipo)* |
| Carga | Rueda centrada | Descartada: deja la pantalla vacía y todo aparece de golpe. |
| Vacío | Hoy: ícono, título y mensaje en gris | Descartada: se ve apagado, como deshabilitado, y no dice qué hacer. |
| Vacío | **Círculo suave del verde de la app, sin botón** | **Elegida** *(opción propuesta, aceptada por el equipo)* |
| Vacío | Círculo suave con un botón «+ Nuevo …» dentro | Descartada por el equipo: repite el «+ Nuevo» de la barra de arriba, dos botones para lo mismo; y choca con una sola acción principal por pantalla (sección 9.2). |
| Error | **Hoy: pantalla completa con la causa y «Reintentar»** | **Elegida** *(el equipo prefirió dejarla)* |
| Error | Franja suave «No se pudo actualizar» cuando falla al actualizar con datos | **No adoptada por ahora:** el equipo no la vio clara. Queda como hallazgo (abajo). |

**Qué queda decidido.**
- **Carga:** el esqueleto toma la forma de lo que va a aparecer (una tarjeta, una fila, una gráfica); cada tipo de lista necesita el suyo, y reemplaza las barras lisas de hoy. El pulso dura unos 1,2 s y respeta «Reducir movimiento» (sección 9.7). *Preferencia propuesta.*
- **Vacío:** un círculo suave del verde de la app con un ícono, un título y un mensaje, sin botón. El mensaje apunta a «+ Nuevo» solo para quien puede crear; para quien solo lee (por ejemplo el residente) no habla de crear. Es la misma forma en todas las listas, incluido el vacío de «Novedades» (sección 12.3). El verde suave es el color de acento con poca opacidad; el valor exacto es del issue de colores. *Preferencia propuesta.*
- **Error:** se queda como está.
- **Hallazgo para verificar:** si de verdad falla en silencio al actualizar con datos en pantalla, la persona cree que se actualizó. Se debe probar en un teléfono (sin conexión, jalando para actualizar). Si se confirma, se abre un issue aparte, no se resuelve de paso en un issue de rediseño.

Prototipo: [`estados.html`](../prototipos/prototipos-rediseno-movil/estados.html).

---

## 10. Navegación e Inicio: los cuatro roles

**Qué se revisó.** La barra de abajo y la pantalla de Inicio del Residente, tal como están hoy (código revisado el 2026-12-17) y como las ve el equipo en el teléfono. Prototipos: [`inicio-residente.html`](../prototipos/prototipos-rediseno-movil/inicio-residente.html).

**Cómo está hoy.**
- La barra tiene 4 pestañas: Inicio, Avisos, Directorio y Aprender («Aprender» todavía sin contenido). Desempeño **no** es una pestaña: es una pantalla interna a la que solo se llega con la tarjeta «Mi conjunto» del Inicio.
- El Inicio tiene un saludo de una línea, la tarjeta «Reportar SHUT lleno» y la tarjeta «Mi conjunto · últimas 8 semanas», que solo trae texto («9 de 12 Bueno» y la fecha de la última auditoría) y abre Desempeño.
- Los avisos y las notificaciones no están en el Inicio: viven en la campana y en la pestaña Avisos. En la web, en cambio, el Residente los ve en su panel.
- **Por qué es una pantalla aparte.** No es porque el Residente tenga varios conjuntos (tiene uno). El documento del prototipo del Residente (`prototipo-pantallas-residente-movil.md`) decidió separarlo porque el panel completo de la web «es muy largo en el celular». Fue una decisión de ese momento y no se comprobó con un teléfono lleno de datos.
- **Problema que ve el equipo:** el Inicio se siente corto y vacío, y la única tarjeta con información útil es de puro texto y obliga a un toque extra.

### 10.1 Qué se compara

| Opción | Qué hace | Veredicto |
| --- | --- | --- |
| Como está hoy | Tarjeta de texto que abre Desempeño. | Descartada: espacio grande sin mostrar nada visual. |
| Tarjeta con gráfica | Nombre real del conjunto y mini-gráfica de 8 barras. | Descartada: las barras pequeñas se leen mal. |
| Tarjeta dinámica | Estado de la última auditoría con mensaje y color. | Descartada: se carga de elementos y pide textos y lógica por cada resultado. |
| Todo el desempeño en el Inicio | Como la web: números, gráfica y pestañas. | Descartada: aleja el aviso del SHUT (la acción urgente) del resto y repite la pantalla de Desempeño. |
| Barra de proporción | «9 de 12» y una sola barra apilada. | Válida, pero pierde la tendencia semana a semana. |
| **Un punto por semana** | Número, chip de la última auditoría y 8 puntos con ✓, ! o ✕ (la sección 14 los cambia por caras). | **Elegida** |
| Resumen y gráfica separados | Dos tarjetas. | Descartada: casi la opción de todo en el Inicio y ocupa más alto. |

### 10.2 La elección y sus argumentos *(el equipo delegó la decisión; preferencia propuesta)*

**Tarjeta de desempeño: «un punto por semana».**
- Muestra el nombre del conjunto, «9 de 12 Bueno», un chip «✓ Última: Bueno», ocho puntos (uno por semana) y el tema a reforzar. Toda la tarjeta abre Desempeño.
- **Por qué:** los puntos se leen aunque sean pequeños, porque cada uno lleva un ícono además del color; muestran la tendencia y la última auditoría en poco espacio; y funciona aunque haya pocas auditorías, mientras que la gráfica de Desempeño no se dibuja con menos de 4 y por eso una mini-gráfica quedaría vacía. El resultado va en texto y en ícono, no solo en color (*regla del proyecto*: `TarjetaMiConjunto` ya lo exige).
- **Regla nueva que hay que decidir:** el punto de cada semana lleva el **peor** nivel de esa semana. Si una semana tuvo un Bueno y un Regular, sale Regular. Una semana sin auditorías sale gris con «–». *Preferencia propuesta; no se comprobó con usuarios.*

**Tarjeta nueva: «Avisos recientes».** Dos filas con los últimos avisos (quién los mandó y cuándo); «›» lleva a la pestaña Avisos.
- **Por qué:** el Inicio se siente vacío por falta de contenido útil, no por la forma de la gráfica. Al abrir la app, el Residente quiere saber si pasó algo y cómo va su conjunto. La web ya muestra las notificaciones en el panel del Residente.
- **Costos:** es una tarjeta nueva, con su estado vacío («Aún no hay avisos») y su error de carga, y textos nuevos en español e inglés. Hay que ver qué trae el endpoint de avisos para pedir solo los dos últimos.

**Hecho (issue #887).** Las dos tarjetas están en la app. La tarjeta de avisos muestra las dos últimas notificaciones con su conjunto, porque la API no dice quién las envió. La regla del peor nivel sigue sin confirmar en un teléfono.

**Lo que se conserva.** El saludo plano sobre el fondo y la tarjeta «Reportar SHUT lleno» arriba, porque es la acción urgente. *Regla del proyecto* (decisión anterior del prototipo del Residente).

**Barra de abajo.** Las mismas 4 pestañas, con los íconos grandes y la etiqueta siempre visible que se decidieron en la sección 9. Desempeño sigue siendo una pantalla interna.

### 10.3 Lo que no se pudo comprobar
- Que la composición quepa sin deslizar en un teléfono real (el prototipo es más bajo que un teléfono).
- Que los puntos con ✓, ! y ✕ (ahora caras, sección 14) se distingan bien a ese tamaño y en modo oscuro.
- Qué devuelve el endpoint de avisos y si permite pedir solo los dos últimos.
- Que la regla del peor nivel de la semana le parezca justa a un residente.

---

### 10.4 El Reciclador

**Cómo está hoy** (código revisado el 2026-12-17 y prueba en teléfono del equipo).
- **Barra:** Inicio, Auditorías, Avisos y Puntos. «Auditar» es una pantalla interna a la que se llega desde el Inicio.
- **Inicio**, de arriba abajo: las invitaciones pendientes y el aviso «Auditoría pendiente» (solo cuando hay), «Mis conjuntos» con el selector, la dirección y dos etiquetas de estado, y «Enviar notificación» con cuatro botones.
- **Selector:** una fila que abre una hoja inferior con los conjuntos que atiende; el elegido decide el estado, los avisos y la auditoría de todo el Inicio. Es el componente `SelectorConjunto`, que ya se reutiliza en otras pantallas.
- **Los cuatro avisos** («Llegué al conjunto», «SHUT está lleno», «SHUT ya está libre» y «Finalicé separación») salen siempre, y los que no aplican salen apagados con una razón corta. Cada uno pide confirmación y avisa a los residentes y al administrador de ese conjunto.
- **Reglas** (en `mobile/src/reciclador/reglas.ts` y en el backend, que son las mismas): «Llegué» solo se puede si aún no estás presente y si pasaron más de 2 horas del último aviso de llegada; los otros tres exigen haber llegado; «SHUT está lleno» no se puede si ya está lleno, ni «ya está libre» si ya está libre. El estado «presente» sale del aviso más reciente: tras «Finalicé», el estado vuelve a «No has llegado».
- **Lo que ve el equipo:** el selector parece un campo de formulario; las etiquetas de estado son pequeñas, con los círculos cortados y en gris cuando no ha llegado, y la pantalla se siente monótona; y los cuatro botones pesan igual, así que no queda claro cuál toca ahora. El Reciclador sigue un orden (llegar, avisar el estado del SHUT y finalizar), pero la pantalla no lo cuenta.

**Qué se compara.**

| Opción | Qué hace | Veredicto |
| --- | --- | --- |
| Como está hoy | Cuatro botones del mismo peso, los que no aplican apagados. | Descartada: no dice cuál toca ni cuenta el orden de la visita. |
| Conjuntos como botones horizontales | Los conjuntos como chips que se tocan sin abrir nada. | Descartada: el equipo la vio fea, y solo sirve con pocos conjuntos (no se sabe cuántos atiende un Reciclador real). |
| Estado grande y avisos como filas | Un bloque grande de estado y cuatro filas con ícono. | Descartada: agrega una tarjeta de estado sin más información. |
| Mosaicos 2×2 | Los cuatro avisos como mosaicos con ícono. | Descartada: sigue siendo cuatro opciones del mismo peso. |
| **Tu visita en tres pasos** | Una línea de tiempo: llegada, estado del SHUT y final de la separación; solo se ofrece el aviso que toca. | **Elegida** |

**La elección y sus argumentos** *(el equipo la eligió entre las opciones; preferencia propuesta)*.
- **Qué hace:** el selector queda como hoy, con la dirección y la localidad debajo. La tarjeta «Tu visita a [conjunto]» tiene tres pasos:
  1. **Llegada.** Antes de llegar solo hay un botón, «Llegué al conjunto». Al confirmar, el paso pasa a «Ya avisaste tu llegada» y se activan los siguientes. Si se vuelve a esta pantalla tras finalizar, sale «Avisaste hace menos de 2 h».
  2. **Estado del SHUT.** Muestra el estado actual («Libre» o «Lleno», este último en ámbar) y ofrece solo el cambio que aplica: «SHUT está lleno» o «SHUT ya está libre». Puede cambiar varias veces durante una visita, y eso es parte del diseño, no un defecto.
  3. **Final de la separación.** «Finalicé la separación»: avisa que se retira y todo vuelve al paso 1.
- **Por qué:** cuenta la visita en el orden en que ocurre; en cada momento hay una sola cosa para tocar y se entiende por qué lo demás no está disponible; la pareja «lleno / libre» se vuelve un solo paso que muestra el estado; y no pierde ninguno de los cuatro avisos ni sus reglas.
- **Un color por función:** «Llegué al conjunto» en verde (principal), «SHUT está lleno» en ámbar (el mismo del aviso del SHUT del Residente), «SHUT ya está libre» en neutro y «Finalicé la separación» en oscuro. Son colores que la app ya tiene; no se agrega ninguno. «Ya está libre» va neutro y no verde porque hoy la app tiene dos verdes casi iguales (principal y éxito). *Preferencia propuesta.*
- **Lo que se conserva:** el selector con la hoja inferior, las tarjetas de invitación y de auditoría pendiente (que solo salen cuando hay algo), y las confirmaciones antes de cada aviso.
- **Lo que queda fuera de este issue:** el tono general de la app, que el equipo describe como «muy WhatsApp» (fondo verde grisáceo y blanco), viene de la paleta base. La marca, el logo y los colores base se tratan en el issue de colores.

**Hecho (issue #888).** «Tu visita» en tres pasos está en la app. Al llegar quedan dos botones activos (el cambio del SHUT y finalizar): las reglas de los avisos no cambiaron. Las dos etiquetas de estado se quitaron de «Mis conjuntos»: la llegada y el SHUT se ven en los pasos.

### 10.5 Lo que no se pudo comprobar (Reciclador)
- Cómo se ve en un teléfono real, con letra grande y en modo oscuro (sobre todo el botón oscuro de «Finalicé»).
- Si el estado del SHUT debe seguir visible tras finalizar: se dejó así porque el SHUT es del conjunto y no de la visita, pero no se verificó con el backend.
- Cuántos conjuntos atiende un Reciclador real (afecta cómo se ve el selector con muchos).
- Los íconos de los prototipos son de ejemplo; los definitivos salen de la investigación de íconos.

---

### 10.6 El Administrador de Conjunto

**Cómo está hoy** (código revisado el 2026-12-17 y prueba en teléfono del equipo).
- **Barra:** Inicio, Comunicados, Agenda, Desempeño y Novedades. Comunicados es lo que el administrador envía a residentes y recicladores; Novedades es lo que escribe el Administrador del Sistema.
- **Inicio:** arriba, los banners de aviso (por ejemplo, el resultado de una auditoría). Después depende de cuántos conjuntos administra: con **uno solo** se muestra directo el detalle; con **varios** sale una lista de tarjetas (nombre, dirección, porcentaje registrado y avisos nuevos) y, al tocar una, el mismo detalle se abre en otra pantalla. Al final, un botón gris, «Solicitar otro conjunto».

**Cambio (2026-12-26): avisos agrupados.** Cada auditoría nueva era una caja con su botón, todas iguales, y con varias empujaban el conjunto fuera de la pantalla. Se compararon una tarjeta con dos filas y «Ver más», y **una sola fila por las auditorías que abre una hoja** (elegida: ocupa lo mismo con 1 que con 10). Las auditorías llevan ícono verde (hay algo por revisar) y la desvinculación, ícono gris y botón secundario (solo informa). La invitación del Reciclador, «Copiar», «Regenerar» y «Listo» pasan al botón común.

- **Detalle de un conjunto:** nombre, dirección y localidad, y tres pestañas: Resumen, Avisos (las respuestas del equipo de VerdeApp a sus consultas) y Recicladores. El **Resumen** son cuatro bloques, cada uno en su tarjeta: cobertura («X de Y apartamentos ya tienen residentes», con barra), código de acceso (compartir y generar uno nuevo), datos del conjunto (NIT y apartamentos, con un botón «Editar datos del conjunto») y «Dejar de administrar este conjunto».
- **La web** usa un selector: se elige el conjunto y debajo aparece su información.
- **Lo que ve el equipo:** la lista de tarjetas se siente anticuada; los apartamentos del conjunto salen dos veces (en la cobertura y en los datos); cada dato va en su propia tarjeta y todo se ve desordenado; y el botón de «Solicitar otro conjunto» se ve raro.

**Qué se compara.**

| Opción | Qué hace | Veredicto |
| --- | --- | --- |
| Lista de tarjetas, con el detalle en otra pantalla | Lo de hoy. | Descartada: pide un toque más y un botón de atrás para ver lo mismo, y con un solo conjunto la pantalla es distinta. |
| **Selector de conjunto** | Se elige el conjunto con la hoja inferior y debajo está su detalle. | **Elegida** |
| Selector con tres números arriba | Porcentaje, apartamentos y avisos nuevos antes de las pestañas. | Descartada: repite datos de la cobertura y ocupa más alto antes del contenido. |

**Qué queda decidido** *(preferencia propuesta; el equipo la eligió entre las opciones)*.
- **Selector.** El mismo componente que ya usa el Reciclador: una fila que abre una hoja inferior. Un punto ● marca el conjunto que tiene avisos sin leer, para no perder lo que hoy se ve de un vistazo en la lista. Con un solo conjunto no hay selector: se muestra su nombre. «Solicitar otro conjunto» ya no es un botón gris suelto ni va dentro del selector: es una fila con flecha al final del Resumen (sección 10.15).
- **Resumen en dos tarjetas**, y no tres ni una sola. Se compararon cuatro formas:
  - Las tres tarjetas de hoy: descartada porque los apartamentos salen dos veces y cada dato queda en su propia tarjeta.
  - Una sola tarjeta larga con secciones separadas por una línea: descartada, el equipo la vio rara.
  - El código de acceso primero: descartada, porque la cobertura, que es lo que más dice de cómo va el conjunto, baja.
  - **Una tarjeta de información del conjunto y una de código de acceso:** elegida.
- **La tarjeta de información** junta la cobertura (barra, «X de Y apartamentos» una sola vez, residentes con cuenta) y el NIT, que no se mostraba en ningún otro lado. Lleva «Editar» en el encabezado, a la derecha. Edita el NIT y la cantidad de apartamentos.
- **«Editar» como enlace de texto en el encabezado**, no como un botón ancho ni como un lápiz solo: un botón ancho ocupa una fila entera para una acción que se usa poco, y un ícono suelto necesita una etiqueta (NN/g, leído en resúmenes). Es el mismo criterio que el Perfil. *Preferencia propuesta.*
- **Orden por importancia:** cobertura, código de acceso y, al final, lo que se usa poco: editar y dejar de administrar.
- **«Dejar de administrar este conjunto»** usa el botón de peligro (rojo suave) que la app ya tiene, al final y separado. El equipo pidió que se siguiera el estándar de botones y que no se escogiera un rojo propio; si ese rojo se siente muy fuerte, es una decisión del issue de colores. La sección 10.15 explica por qué se agregó a la regla de peligro.
- **Pestañas y píldoras.** Las tres pestañas (Resumen, Avisos y Recicladores) sirven para cambiar de vista dentro de un mismo conjunto, con la línea de color debajo de la activa: es el mismo componente que usa la app en nueve pantallas, y no se cambia a «burbujas». Las píldoras se reservan para estados («Libre», «Lleno», «Nuevo»). *Preferencia propuesta; no se verificó la guía de Material para pestañas.*

> **Hecho** en el issue #889: selector de conjunto en el Inicio con ● en los que tienen avisos sin leer (al entrar queda elegido el primero con avisos sin leer), Resumen con «Información del conjunto» y «Código de acceso», y «Solicitar otro conjunto» como fila con flecha (`mobile/src/app/admin-conjunto/index.tsx`, `ResumenConjuntoAdmin.tsx`).

> **Ajuste** de la pestaña «Avisos»: la etiqueta «Reporte» salía igual para todo, así que cada aviso pasa a llevar ícono y título según su tipo, como las tarjetas de comunicados y novedades.

**Lo que queda para otras partes.**
- La pasarela de imágenes que el equipo vio en otra app para anunciar funcionalidades nuevas: es un tema de cómo se presentan las Novedades, y se trata con las listas.
- El ícono de Agenda, que se ve como un calendario: se decide en la investigación de íconos.
- Las pestañas Comunicados, Agenda, Desempeño y Novedades son listas y pantallas de otro tipo: van con el paquete de listas y fichas.

### 10.7 Lo que no se pudo comprobar (Administrador de Conjunto)
- Qué muestran de verdad las pestañas Avisos y Recicladores: en el prototipo son de ejemplo.
- Que el formulario de «Editar» se entienda abriéndose desde una tarjeta de cobertura.
- Cómo se ve en un teléfono real y cuántos conjuntos administra un administrador real (afecta cómo se ve la hoja del selector).
- Si el botón de peligro resulta demasiado fuerte al lado del código de acceso.

---

### 10.8 El Administrador del Sistema

**Cómo está hoy** (código revisado el 2026-12-17 y prueba en teléfono del equipo).
- **Barra:** Inicio, Solicitudes (con un globo rojo con la cantidad pendiente), Novedades, Contenido y Puntos. Solicitudes reúne las peticiones de otros roles y las desvinculaciones; Novedades y Contenido son los formularios para publicar; Puntos lista y edita los puntos de acopio.
- **Inicio:** un aviso en una tarjeta amarilla («6 solicitudes por resolver») con el botón «Ver solicitudes», tres pestañas con el total de cada una (Residentes, Recicladores y Administradores) y una lista de tarjetas de usuario. Cada pestaña tiene búsqueda por nombre o correo, selector de localidad, selector de conjunto (apagado hasta elegir una localidad) y una píldora «Inactivos». En Administradores, antes de los filtros, hay dos botones apilados: «Invitar administrador» y «Asignar conjunto».
- **Lo que ve el equipo:** es mucho texto y muchas tarjetas, pero lo reconoce como propio del rol. En Administradores hay seis elementos antes de la primera tarjeta; la píldora «Inactivos» tiene más espacio arriba que abajo; el botón de desactivar a un usuario se ve como un borde rojo con texto rojo; en los formularios, la caja de rayitas que dice «Selecciona una localidad primero…» se ve rara y la tarjeta de un administrador enumera todos sus conjuntos.

**Qué se compara.**

| Opción | Qué hace | Veredicto |
| --- | --- | --- |
| Como está hoy | Aviso en tarjeta; búsqueda, dos selectores y píldora cada uno en su fila; dos botones anchos apilados. | Descartada: seis elementos antes de la primera tarjeta en Administradores. |
| Filtros en una hoja inferior y acciones flotantes | Una fila de búsqueda con un botón «Filtros» que abre una hoja con localidad, conjunto y «Solo inactivos»; «Invitar» y «Asignar» salen de un botón flotante. | Descartada: la lista empieza antes, pero los filtros quedan a un toque de distancia y el botón flotante obliga a elegir entre dos acciones en una hoja aparte. |
| **Todo visible, ordenado** | Aviso en fila delgada, búsqueda, localidad y conjunto lado a lado, «Solo inactivos» como interruptor, y «Invitar» y «Asignar conjuntos» en una sola línea. | **Elegida** |

**Qué queda decidido** *(preferencia propuesta; el equipo la eligió entre las opciones)*.
- **Aviso en una fila delgada**, no una tarjeta: es un número que lleva a Solicitudes, y la pestaña de Solicitudes ya muestra el globo rojo.
- **Las tres pestañas con la línea debajo de la activa**, el mismo componente de toda la app (nueve pantallas). Se descartaron las «burbujas»; las píldoras se reservan para estados, como «Inactivo».
- **Filtros siempre visibles.** Se pidió que no hubiera toques de más: elegir localidad y después conjunto ocurre en la misma pantalla, sin pasar por una hoja de filtros. Localidad y conjunto comparten fila.
- **«Solo inactivos» como interruptor** y no como píldora: así se entiende que es un estado que se prende y se apaga, y se evita el espacio dispar.
- **«Invitar» y «Asignar conjuntos» en una sola línea**, solo en la pestaña Administradores, con tamaño de botón más pequeño. Siguen el estándar de botones: uno principal y uno secundario.
- **Escala de espacios.** Hoy los espacios entre elementos son valores sueltos (8, 12, 14…) y ningún estándar los respalda. Se propone una escala corta (4, 8, 12, 16 y 24) en `theme.ts`, para que el espacio entre una píldora y su vecino no dependa de quién escribió la pantalla. *Preferencia propuesta; no se verificó si Material fija una cuadrícula de 8, y los valores actuales no se contaron uno por uno.*

**Los dos formularios son dos tareas distintas, no dos formas de lo mismo.**
- **Invitar administrador:** para alguien que todavía no tiene cuenta. Se escribe su correo, la localidad y el conjunto; le llega un correo, define su contraseña y queda como Administrador de ese conjunto.
- **Asignar conjuntos:** para alguien que ya es Administrador de Conjunto y debe administrar otro conjunto. Se busca por nombre, apellido o correo, y al elegirlo se escogen la localidad y los conjuntos sin administrador.

**Qué cambia en los dos formularios** *(preferencia propuesta)*.
- La etiqueta va arriba de cada campo.
- El conjunto, mientras no hay localidad, aparece apagado con la frase «Elige primero una localidad» debajo, en vez de una caja con borde de rayitas.
- Los botones Cancelar y Enviar (o Asignar) quedan fijos al fondo, y no al final de un formulario que se desliza.
- La tarjeta de un administrador con varios conjuntos dice «5 conjuntos» y nombra los primeros, y ya no los enumera todos.
- El texto de ayuda debajo del conjunto es el mismo en los dos formularios: hoy cambia a «Selecciona el conjunto sin administrador» en uno de ellos.
- Al elegir a un administrador, su resumen queda arriba, con un enlace «Cambiar», y debajo los dos selectores.

> **Hecho** en el issue #890: aviso en una fila, filtros ordenados con «Solo inactivos» como interruptor, un solo botón «Invitar o asignar» que abre una hoja con las dos acciones (en el teléfono, dos botones en una línea se veían como etiquetas y dos filas fijas no hacían juego), la línea de las pestañas corta y deslizante en toda la app, y los dos formularios con botones fijos. En la lista del Inicio los conjuntos de un administrador siguen como texto: el servidor los entrega unidos por comas y algunos nombres llevan coma, así que no se pueden contar; el resumen «N conjuntos» quedó en «Asignar conjunto».

**Lo que queda para otras partes.**
- El detalle de un usuario y su botón de desactivar, que hoy es un borde rojo: se trata en la sección 10.9.
- Las pestañas Solicitudes, Novedades, Contenido y Puntos: son listas y formularios.
- El ícono de cada pestaña y la barra con íconos grandes: ya están en el paquete de la barra y de íconos.
- Que la app genere los comunicados desde el rol de sistema, que a una persona del equipo le pareció raro en un celular: se anota como una pregunta de producto, no de diseño.

### 10.9 La ficha de un usuario (Administrador del Sistema)
Es la pantalla que se abre al tocar un usuario en la lista de Usuarios del Inicio. Hoy solo permite desactivar o activar la cuenta, pero el equipo quiere sumar la edición más adelante, por ejemplo cambiar a un residente de conjunto. Nombres que usa este documento: **ficha** o **detalle** (lo que se abre al tocar una tarjeta), **tarjeta** (cada recuadro) y **hoja inferior** (lo que sube desde abajo). *Revisado en el código el 2026-12-17 y en el teléfono por el equipo.*

**Cómo está hoy.**
- **Arriba, centrado sobre el fondo:** foto en círculo, nombre, rol y «Activo» o «Inactivo».
- **Tarjeta «Datos personales»:** muestra lo que aplica al rol. Un residente: correo, teléfono, conjunto, torre y apartamento, y localidad. Un reciclador: correo, teléfono, asociación, si su contacto es visible en el Directorio y sus conjuntos. Un administrador de conjunto: correo, teléfono y sus conjuntos.
- **Tarjeta «Cuenta»:** tres datos sueltos: correo verificado, idioma y «Bloqueo por intentos» («Sin bloqueo» o «Bloqueada hasta las 3:40 p. m.»).
- **Tarjeta «Cuenta desactivada»,** solo si está inactiva, con la fecha y el motivo.
- **Un botón de ancho completo:** «Desactivar» con borde y texto rojos, o «Activar» en verde. Siempre pide confirmación con un motivo opcional. Es la única acción.
- **Qué impide entrar a una cuenta** (se comprobó en el código del inicio de sesión): estar desactivada por un administrador, tener el correo sin verificar o estar bloqueada por intentos. Tras 5 contraseñas incorrectas seguidas la cuenta se bloquea 15 minutos y se libera sola.
- **Lo que ve el equipo:** la ficha es anticuada y desordenada; el encabezado queda suelto sobre el fondo; no se entiende para qué sirve la tarjeta «Cuenta» ni qué es el bloqueo; y el botón no sigue el estándar.

**Qué se compara**

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Encabezado | Centrado y suelto sobre el fondo | Descartada: queda sin agrupar. |
| Encabezado | **Dentro de una tarjeta, con la foto, el nombre, el rol y la línea de estado** | **Elegida** |
| Estado de la cuenta | Tarjeta «Cuenta» con tres datos | Descartada: obliga a deducir si la persona puede entrar, y el idioma no le sirve al administrador. |
| Estado de la cuenta | **Una línea de estado** | **Elegida** |
| Desactivar | Botón con borde rojo al final | Descartada: el rojo es para «Eliminar», «Dar de baja», «Dejar de administrar este conjunto» y «Revocar acceso» (sección 9.2). |
| Desactivar | «Editar» y un menú «⋯» arriba a la derecha | Descartada por el equipo: «Editar» todavía no existe y el menú tendría una sola opción. |
| Desactivar | **Botón secundario «Desactivar cuenta» al final, sin «Editar»** | **Elegida** |

**Qué queda decidido**
*Preferencia propuesta; falta revisarla con el equipo.*
- **El encabezado va dentro de una tarjeta** con la foto, el nombre y el rol. La línea de estado va dentro de la misma tarjeta, separada por una línea fina.
- **Una línea de estado responde «¿puede entrar?»:** «Puede entrar» (con «Correo verificado y sin bloqueo»), «Bloqueada por intentos» (con la hora y la explicación de que se libera sola), «Correo sin verificar» o «Cuenta desactivada» (con la fecha y el motivo). Ninguna usa el rojo de peligro: las dos primeras usan el color de aviso y la última el gris.
- **Desaparece la tarjeta «Cuenta» y el idioma.** El correo verificado y el bloqueo pasan a la línea de estado; el idioma no le sirve a quien administra, y sigue visible para la persona en su propia pantalla «Cuenta».
- **Los datos personales son los del rol,** como hoy.
- **«Desactivar cuenta» es un botón secundario al final de la ficha**, o «Activar cuenta» si está desactivada. Sin «Editar» ni menú «⋯»: todavía no hay edición. Cuando llegue (por ejemplo, cambiar a un residente de conjunto), se decide dónde va.
- **La confirmación de desactivar** conserva el motivo opcional y confirma con «Desactivar» **en rojo**: sale de un botón secundario y quita el acceso, que es cuando la regla de las ventanas (sección 9.5) pide el rojo. Activar confirma en verde. *Ajuste del 2026-12-22 tras verlo en el teléfono: antes confirmaba en verde, y un botón gris seguido de uno verde para quitar el acceso se veía raro.*

> **Hecho** en el issue #891. Si una cuenta tiene varias razones para no entrar, la línea de estado muestra una, en este orden: desactivada (solo el administrador la reactiva), correo sin verificar (la persona tiene que hacer algo) y bloqueada por intentos (se libera sola).

### 10.10 Lo que no se pudo comprobar (Administrador del Sistema)
- Cómo se ven las dos columnas de localidad y conjunto en un teléfono pequeño. Si quedan angostas, se apilan.
- Cuántos usuarios y conjuntos reales hay: con muchos, los selectores necesitan el buscador que hoy tienen los de conjuntos.
- Que el interruptor «Solo inactivos» se entienda como filtro y no como una acción sobre el usuario.
- Qué espacios usa hoy cada pantalla: la escala propuesta no se contrastó con un recuento.
- **Ficha de usuario:** qué línea de estado mostrar cuando una cuenta tiene más de una razón para no entrar (por ejemplo, desactivada y sin verificar). El prototipo muestra una a la vez y falta fijar un orden.
- **Ficha de usuario:** dónde va «Editar» cuando exista la edición.

### 10.11 La Agenda (Administrador de Conjunto)
La Agenda son los **temas que el comité de un conjunto lleva a su reunión**, por ejemplo «Arreglar la puerta del sótano». Es una pestaña de la barra del Administrador de Conjunto y solo la ve el administrador de ese conjunto. Nombres que usa este documento: **lista** (la pantalla con las pestañas «Por tratar» y «Archivadas»), **hoja inferior** (lo que sube desde abajo) y **tarjeta** (cada tema). Esta subsección trata la lista, cómo se abre un tema, el formulario de tema nuevo y la hoja de descarga. *Revisado en el código el 2026-12-18 y en el teléfono por el equipo.*

**Cómo está hoy.**
- **Arriba:** el selector de conjunto (solo si administra varios) y dos botones anchos: «+ Agregar tema» (verde) y «Descargar PDF» (gris, con un ícono). El texto «PDF» no es exacto: la hoja de descarga también ofrece CSV.
- **Pestañas «Por tratar» y «Archivadas».** En «Archivadas» hay un texto de ayuda («Aquí quedan los temas que ya se resolvieron…»).
- **Cada tema es una tarjeta** con hasta tres líneas del texto y la fecha («Creado…» o «Archivado…»). Se piden de a 20.
- **Al tocar una tarjeta se abre una pantalla completa** con el conjunto, la fecha, el texto, la foto de soporte en miniatura y dos botones anchos: «Archivar» (o «Volver a por tratar») en verde y «Eliminar tema» con borde rojo. Eliminar abre la ventana nativa del teléfono.
- **Al archivar** sale un aviso con «Deshacer» durante 6 segundos.
- **«Agregar tema»** abre una pantalla con el conjunto, el campo «Tema» (hasta 1000 caracteres), la foto de soporte opcional y los botones «Cancelar» y «Guardar tema».
- **La hoja de descarga** tiene tres grupos de burbujas (formato PDF o CSV, período y tipo de temas), el número de temas que se descargarán, un botón «Descargar» y otro «Cerrar».
- **Lo que ve el equipo:** el botón de descargar es gris y el de Desempeño es verde, sin una regla; la organización no gusta; y abrir una pantalla entera para un texto corto es demasiado.

**Qué se compara**

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Cabecera | Dos botones anchos antes de las pestañas, como hoy | Descartada: «Descargar PDF» gris y sin regla. |
| Cabecera | «Descargar» como enlace en la línea «N temas · Descargar» bajo las pestañas | Descartada por el equipo: un enlace pequeño pasa desapercibido. |
| Cabecera | «Descargar» como ícono en la barra, junto a «+ Nuevo» | Descartada por el equipo: un ícono sin texto no dice qué hace. |
| Cabecera | «Descargar agenda» como botón al final de la lista | Descartada por el equipo: con 20 temas hay que bajar. |
| Cabecera | Círculo flotante «+» abajo a la derecha, con «Descargar agenda» como botón ancho | Descartada por ahora: sería un estándar nuevo (ver abajo). |
| Cabecera | Un círculo flotante que despliega «Nuevo tema» y «Descargar agenda» | Descartada por ahora: dos toques por acción y estándar nuevo. |
| Cabecera | **Selector a todo el ancho, «Descargar agenda» como botón de ancho completo debajo y «+ Nuevo» arriba a la derecha** | **Elegida por el equipo** |
| Tema abierto | Pantalla completa, como hoy | Descartada: demasiado para un texto corto. |
| Tema abierto | Pantalla con dos tarjetas | Descartada por el equipo: sigue siendo una pantalla más. |
| Tema abierto | **Hoja inferior** | **Elegida por el equipo** |
| Hoja de descarga | Formato y tipo de temas como pestañas de pantalla, y el período como campo que abre una hoja | Descartada por el equipo: las pestañas ya significan «cambiar de pantalla» y no «elegir una opción». |
| Hoja de descarga | **La actual, con las burbujas, sin el botón «Cerrar»** | **Elegida por el equipo** |

**Qué queda decidido**
- **El selector de conjunto ocupa todo el ancho,** sin ningún botón al lado: apretarlo para dar lugar a «Descargar» se veía mal.
- **«Descargar agenda» es un botón secundario de ancho completo, debajo del selector.** Pasa de gris suelto a la regla de la sección 9.2 y deja de decir «PDF», porque se puede bajar en PDF o en CSV. Gasta una fila de altura, que es el precio de dejarlo a la vista.
- **«+ Nuevo» queda arriba a la derecha,** como en las demás listas (sección 11.3).
- **Pestañas y tarjetas** se mantienen: «Por tratar» y «Archivadas», con el texto de ayuda en «Archivadas», la tarjeta con hasta tres líneas y la fecha.
- **Cada tema se abre en una hoja inferior,** no en una pantalla: muestra el conjunto, la fecha, el texto completo (con scroll si es largo), la foto de soporte (se amplía al tocarla) y dos botones. «Archivar» (o «Volver a por tratar») es **secundario**, por la decisión del equipo de la sección 9.2. «Eliminar tema» es de **peligro**, siempre con una confirmación propia y no la nativa («Se borra para siempre… mejor archívalo»).
- **Al archivar,** el aviso con «Deshacer» durante 6 segundos se mantiene.
- **Tema nuevo es una pantalla** (se abre con «+ Nuevo») con dos tarjetas: la primera trae el conjunto en lectura y el campo «Tema» con un contador de 1000 caracteres; la segunda, la foto de soporte opcional, con «Agregar foto» y, ya elegida, «Cambiar foto» y «Quitar foto». Los botones «Cancelar» y «Guardar tema» van fijos abajo, y «Guardar tema» queda apagado mientras el campo esté vacío. Si se cancela con texto escrito, una ventana pregunta «¿Descartar el tema?» con «Seguir escribiendo» y «Descartar», igual que en las notas internas (sección 11.4). Al guardar, el tema aparece primero en «Por tratar» con el aviso «Tema agregado.». Es una pantalla y no una hoja porque lleva una foto y un campo largo, y con el teclado abierto no caben bien en una hoja.
- **La hoja de descarga se queda como está: con las burbujas de formato, período y tipo de temas.** El único cambio es quitar el botón «Cerrar»: la hoja ya se cierra tocando afuera o con el gesto de atrás, y así queda un solo botón, «Descargar». Se probó una versión con pestañas y con un campo selector y el equipo la descartó: las pestañas ya significan «cambiar de pantalla» en la app y no conviene usarlas para elegir una opción. El equipo dice que la hoja de Desempeño es casi la misma; **se revisó después (sección 10.13)**: Desempeño no tiene hoja de descarga, baja el PDF directo, así que no hay nada que cambiar allí.
- **Los estados vacíos** se mantienen: «Todavía no hay temas por tratar en este conjunto.» y «Todavía no has archivado ningún tema en este conjunto.».
- **Por qué una hoja:** un tema es un texto corto con a veces una foto, y la hoja deja la lista a la vista; es el mismo patrón que ya se decidió para escribir una nota interna (sección 11.4). *Preferencia propuesta.*

**Lo que cambió al programarlo (issue #940, 2026-12-24).**
- **«+ Agregar tema» es de ancho completo**, como en Comunicados, y no «+ Nuevo» arriba a la derecha. «Descargar» (con ícono; el lector de pantalla oye «Descargar agenda») va debajo, en su propia línea. Se compararon los dos en una fila (con letra grande, «+ Agregar tema» se parte) y «Descargar» pequeño a la derecha (no ahorra alto).
- **El selector y los botones se desplazan con la lista.** Fijos ocupaban unos 170 px y dejaban ver pocos temas.
- **La tarjeta de un tema con foto dice «Con foto»**, para saberlo sin abrirlo.
- **La hoja tiene jerarquía:** encabezado con ícono, conjunto, fecha y etiqueta de estado; el texto en un recuadro suave; la foto en 16:9. Como texto suelto se veía plana.
- **«Eliminar tema» se lee «Eliminar»** para que los dos botones midan igual; el lector de pantalla y la confirmación siguen diciendo «tema». Solo en un archivado el botón «Volver a por tratar» es más ancho.
- **En la hoja, «Archivar» y «Eliminar tema» van en la misma fila**, como los dos botones de la ventana de confirmación: apilados le quitaban alto al texto. «Eliminar tema» pide confirmación, así que un toque equivocado no borra.

**El círculo flotante, que no se adopta por ahora.** El equipo propuso un círculo en la esquina de abajo, sobre la barra de navegación, que abra el formulario o la descarga. Se armó con dos variantes y se descartó por ahora porque **sería un estándar nuevo**: todas las listas decididas llevan «+ Nuevo» arriba (sección 11.3), así que habría que cambiarlas todas o la Agenda quedaría distinta. Además tapa el final de la última tarjeta y es un patrón de Android, no nativo en iPhone. Si el equipo quiere adoptarlo para toda la app, es una decisión aparte con su propio issue. *Por verificar: que es un patrón de Material Design; no se contrastó con la guía oficial.*

**Lo que cambió al programarlo (issue #941, 2026-12-24).**

- **Tema nuevo en una sola tarjeta,** no en dos: el equipo pidió el tema y la foto juntos.
- **La ventana de descarte es la común** («¿Descartar los cambios?», «Seguir editando», «Sí, descartar»), la misma de Comunicados y Novedades.
- **El período es un campo que abre una lista.** Cuatro burbujas ocupaban cuatro líneas. Se había descartado antes un diseño con el período como campo y pestañas para formato y temas; aquí no hay pestañas.
- **Formato y temas van en una fila** cada uno, y «Desde» y «Hasta» comparten línea con la fecha corta (en iPhone van apiladas: el calendario se dibuja dentro del campo).
- **La opción elegida de formato y temas es blanca,** con borde, texto verde y ✓. Verde lleno competía con «Descargar», y ese color es del botón principal (sección 9.2). La nota de qué fecha cuenta va debajo de «Período».
- **El conteo y «Descargar» quedan fijos** al pie de la hoja, sin botón «Cerrar».

### 10.12 Lo que no se pudo comprobar (Agenda)
- Cómo se ve la hoja de un tema con un texto muy largo y una foto, en un teléfono pequeño: puede ocupar casi toda la pantalla.
- Que «Descargar agenda» como botón de ancho completo no estorbe cuando hay pocos temas.
- Cómo se ve el formulario de tema nuevo con el teclado abierto y con una foto elegida, en un teléfono pequeño.
- El selector de fecha real de «Personalizado» en la hoja de descarga, y qué pasa cuando hay más de 500 temas (el aviso de la app existe; no se dibujó).
- Que la hoja de Desempeño sea igual a la de la Agenda, como recordaba el equipo: no lo es, Desempeño baja el PDF directo (sección 10.14).

### 10.13 Desempeño (Administrador de Conjunto y Residente)
Desempeño es la pantalla que dice **cómo va la separación de residuos de un conjunto**: cuántas auditorías salieron Bueno, Regular o Malo. El Administrador de Conjunto la tiene como pestaña de la barra; el Residente llega desde la tarjeta de su Inicio (sección 10.2) y vuelve con la flecha de atrás, porque no está en su barra. Nombres que usa este documento: **cabecera** (conjunto, período y descarga), **resumen** (las cifras de arriba), **gráfica de semanas** (las barras), **franja de detalle** (el recuadro que sale al tocar una barra) y **pestañas** (las de debajo de la gráfica). *Revisado en el código el 2026-12-18 y en el teléfono por el equipo.*

**Cómo está hoy.**
- **Cabecera:** el selector de conjunto (solo si administra varios), tres burbujas de período (4, 8 o 12 semanas) y un botón gris «Descargar PDF». Ese botón baja el PDF del conjunto y del período elegidos; se apaga y muestra un texto cuando no hay auditorías. Descarga el PDF directo con el menú de compartir del teléfono, sin una hoja de opciones.
- **Resumen:** cuatro tarjetas sueltas en dos filas: «Auditorías del período», «Calificadas Bueno» («19 de 30»), «Tema a reforzar» (con «Regular o Malo: 5 de 7» debajo) y «Última auditoría».
- **«Auditorías por semana»:** barras de colores por semana, una leyenda de caritas y un botón «Ver como tabla» que **reemplaza** la gráfica por una tabla de solo texto (Semana, Bueno, Regular, Malo, Total). Ese botón está encima de las pestañas, así que se ve con cualquiera de ellas.
- **Pestañas:** «Semana elegida» y «Por tema» para el Administrador; el Residente tiene además «Todas». «Por tema» trae su propio «Ver como tabla» o «Ver como lista».
- **Pocos datos:** con menos de tres auditorías sale «Aún no hay gráfica» y la lista del período.
- **Lo que ve el equipo:** las burbujas del período no gustan; el botón de descarga y la cabecera no tienen un orden claro; los cuatro cuadros ocupan mucho y están pegados al fondo; las gráficas y la tabla se ven mal, la tabla es solo texto y no se distingue el nivel; hay **dos** «Ver como tabla» y no queda claro para qué sirve el segundo.

**Qué se compara**

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Conjunto y período | Período como campo que abre una hoja, como el conjunto | No elegida por el equipo: prefiere conservar las burbujas. |
| Conjunto y período | Dos filas con flecha dentro de una tarjeta | Descartada por el equipo: ese patrón de «Cuenta» sirve para entrar a otra pantalla, no para filtrar. |
| Conjunto y período | Período como enlace dentro del resumen, o el conjunto como título de la barra | No elegidas: la segunda sería un patrón nuevo (el selector va en el cuerpo, sección 10.6). |
| Conjunto y período | **Selector de conjunto de ancho completo y las burbujas de período debajo** | **Elegida por el equipo** |
| Botón de descarga | Gris y con el texto «PDF», como hoy | Descartada: el equipo pide verde. |
| Botón de descarga | **Verde, debajo de los filtros, con el texto «Descargar desempeño» y apagado sin auditorías** | **Elegida por el equipo** |
| Resumen | Cuatro tarjetas en dos filas, como hoy | Descartada por el equipo. |
| Resumen | Una tarjeta con cuatro filas | Descartada: parece una tarjeta cualquiera con datos, no se distingue. |
| Resumen | Una tarjeta con una barra de los tres colores (Bueno, Regular, Malo) | Descartada: usa los mismos colores y caritas de la gráfica de abajo y se confunden. |
| Resumen | **Una tarjeta con borde de color, el porcentaje de Bueno en grande y una barra de un solo color** | **Elegida por delegación del equipo** |
| Gráfica de semanas | Barras con un interruptor gráfica ⇄ tabla | Descartada por el equipo: un interruptor se ve raro para esto. |
| Gráfica de semanas | Una fila por semana con barra horizontal | Descartada: confundió al equipo («las gráficas están al revés»). |
| Gráfica de semanas | Barras con «Detalle por semana ▾» que despliega la tabla | No elegida: repite lo que ya dice la gráfica. |
| Gráfica de semanas | **Barras con una franja de detalle al tocar una semana** | **Elegida por el equipo** |

**Qué queda decidido**
- **Cabecera.** El selector de conjunto ocupa todo el ancho (y no aparece con un solo conjunto). Debajo van las burbujas de 4, 8 y 12 semanas, como hoy. Después, el botón.
- **«Descargar desempeño» es un botón verde,** el principal de la pantalla, **debajo de los filtros**, porque descarga justo lo que esos filtros eligieron. Deja de decir «PDF». Sin auditorías queda **apagado** y, si se toca, avisa «No hay auditorías en este período para descargar». Ojo: la Agenda (sección 10.11) usa un botón *secundario* para descargar; quedaron distintos por decisión del equipo y unificarlos es tema de los componentes comunes (sección 17).
- **Resumen en una sola tarjeta destacada:** borde del color de la app, el **porcentaje de auditorías que salieron Bueno** en grande («63 % de las auditorías salieron Bueno») con una barra de un solo color, una línea «19 de 30 auditorías en el período» y debajo dos filas, «Tema a reforzar» y «Última auditoría». **No usa los colores de Bueno, Regular y Malo**: esos quedan solo para la gráfica, para que no se mezclen. Sin auditorías dice «Todavía no hay auditorías». *Preferencia propuesta.*
- **«Tema a reforzar» dice una frase completa:** «Plástico» y debajo «En 5 de 7 auditorías salió Regular o Malo» (el tema se calificó 7 veces y en 5 no salió bien). Hoy dice «Regular o Malo: 5 de 7», que no se entiende. Si ningún tema salió mal, dice «Ninguno por ahora».
- **Gráfica de semanas:** las barras de hoy (la semana más vieja a la izquierda, la actual a la derecha), con la semana elegida resaltada y **una franja de detalle** debajo que dice cuántas auditorías salieron Bueno, Regular y Malo esa semana, con su carita. **Se quitan la tabla, el botón «Ver como tabla» y la leyenda de caritas de debajo de las barras**: la franja ya dice qué es cada color, así que no se repite. Con 12 semanas las barras quedan más angostas.
- **Pestañas, las mismas tres para los dos roles:** «Semana elegida» (las auditorías de la semana tocada, la actual al abrir, cada una con su nivel y su tema; al tocar una se abre el detalle de la sección 14), «Todas» (todo el historial del conjunto, de la más nueva a la más vieja, con «Mostrando N de N»; **no depende del período**) y «Por tema». Tocar una barra siempre lleva a «Semana elegida».
- **«Por tema»:** una tarjeta por tema, de mayor a menor número de veces que salió Regular o Malo. Cada tarjeta trae el nombre, la frase completa, una barra de colores en proporción y cuántas salieron de cada nivel. Se quita el cambio entre lista y tabla.
- **«Todas» para el Administrador** pide el historial solo del conjunto elegido (issue #932 en el servidor).
- **El Residente** ve la misma pantalla sin selector, sin período y sin descarga: sus últimas 8 semanas, con la nota «Últimas 8 semanas de» y el nombre de su conjunto.
- **Pocas auditorías o ninguna:** con menos de tres sale «Aún no hay gráfica» y la lista; sin ninguna, «Sin auditorías» y el botón apagado.

**Cambios al implementar (issue #933):**
- El resumen son **dos tarjetas** como las demás de la app (sin borde): «cómo vamos» (porcentaje, cuántas, barra y última auditoría) y «tema a reforzar» con aviso ámbar. Una sola tarjeta verde se veía confusa al probarla en el teléfono.
- El período va en **una sola fila** («4 semanas», «8 semanas», «12 semanas»): las burbujas con el texto largo se partían en dos líneas.
- El botón dice **«Descargar»**, con ícono.
- Las pestañas se llaman «Semana», «Todas» y «Por tema»: los nombres largos no caben en tres.
- Las filas llevan la carita grande, como el historial del Reciclador, y «Todas» se agrupa por semana.
- La gráfica **se desliza** cuando las semanas no caben (mínimo 56 px por columna), sin barra a la vista, y la fecha va en una línea.
- La gráfica aparece desde 4 auditorías en el período, como ya funcionaba la app.

### 10.14 Lo que no se pudo comprobar (Desempeño)
- Cómo se tocan las 12 barras en un teléfono pequeño y que la franja de detalle quede a la vista sin bajar.
- Que el borde de color del resumen no se confunda con el botón verde de arriba, y que con todo Bueno (100 %) la barra llena no parezca un error.
- Si hoy el Administrador de Conjunto ve «Todas» en su teléfono: el código dice que no, el equipo recordaba que sí. Se resuelve al cambiar el servidor.
- Que el PDF de Desempeño se vea bien en el menú de compartir de iPhone y de Android; no se probó.
- Que el equipo recordaba que la hoja de descarga de Desempeño se parece a la de la Agenda: en el código Desempeño no tiene hoja, baja el PDF directo, así que el cambio de quitar «Cerrar» (sección 10.11) no aplica aquí.

### 10.15 Pestaña Recicladores y formularios del Administrador de Conjunto

**Cómo está hoy** (código revisado el 2026-12-18).
- **Pestaña Recicladores** (dentro del conjunto, junto a Resumen y Avisos): un botón verde ancho «+ Invitar reciclador»; la lista «Autorizados» (nombre, correo y asociación, con un botón cuadrado de ícono «persona con menos», en rojo, que revoca el acceso con una ventana nativa); y la lista «Invitaciones enviadas», con una pastilla de estado (Pendiente, Aceptada o Rechazada).
- **Invitar reciclador:** una pantalla con una pista, el campo de correo y los botones «Cancelar» (secundario) e «Invitar» (verde).
- **Editar datos del conjunto:** un botón ancho, la última tarjeta del Resumen, casi pegado a «Dejar de administrar este conjunto». Abre una pantalla con el NIT y la cantidad de apartamentos, los dos opcionales. **La cantidad la escribe el administrador: el servidor no la calcula.** Sí calcula aparte los apartamentos registrados, y con los dos números sale la cobertura (registrados entre el total).
- **Solicitar otro conjunto:** una pantalla de solo texto, sin formulario ni petición al servidor. Dice qué documentos preparar y a qué correo escribir, y un botón abre la app de correo con el asunto «Otro conjunto» y el mensaje ya armado. Los documentos viajan por correo y no se suben a VerdeApp.
- **Lo que ve el equipo:** el ícono con el «−» no dice qué hace y se ve antiguo; cada reciclador es un recuadro de borde fino; en «Solicitar otro conjunto» el texto toca el fondo y el botón no convence.

**Lista de recicladores.**

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| Como hoy | Botón verde ancho, ícono con «−» y recuadros. | Para comparar. |
| **Dos listas con tarjetas que se tocan** | «+ Invitar» como enlace en el encabezado de la lista; al tocar un reciclador sube una hoja inferior con sus datos, un aviso y «Revocar acceso» en rojo. | **Elegida** |
| Una sola lista con el estado de cada uno | Autorizado, Pendiente o Rechazó en una pastilla con texto; la invitación «Aceptada» no se repite. | Descartada: mezcla personas con invitaciones y depende de lo que haga el servidor con las aceptadas (por verificar). |

**Argumentos de la elegida.**
- El ícono con «−» desaparece: revocar se hace tocando al reciclador y luego el botón con texto, lo que evita tocarlo por error. *Preferencia propuesta.*
- «+ Invitar» como enlace de texto en el encabezado usa el mismo estilo que «+ Nuevo» de las demás listas, y no gasta una fila entera.
- En la hoja, el texto de lo que pasa («ya no podrá recoger material ni auditar este conjunto; se le notificará») va en un **bloque de aviso** con ícono de advertencia, encima del botón. Así se distingue de los datos del reciclador y se lee antes de tocar.
- **«Revocar acceso» es botón de peligro (rojo suave):** quita el acceso a una persona y no es fácil de deshacer, la misma razón de «Dejar de administrar este conjunto».
- La confirmación es una ventana propia (no la nativa) que dice el efecto y confirma con **«Sí, revocar»** como botón principal (verde) y «Cancelar» como secundario. No repite «Revocar acceso» para que el botón rojo y el de la ventana no digan lo mismo, y nombra la acción en vez de un «Aceptar» suelto, que es lo que piden las guías de eBay y Visa (*guía externa, leída en resúmenes*). *Preferencia propuesta.*
- **Se descartaron** el rojo también en la ventana (rojo dos veces seguidas y distinto de las demás ventanas, que confirman con el botón principal) y la palabra «Revocar» en rojo dentro de la fila, sin hoja (se toca por error al desplazar la lista y no sigue el estilo de botón de peligro).
- **Costo:** revocar cuesta un toque más que hoy.

**Invitar reciclador.** Se compararon una pantalla con botones fijos y una **hoja inferior**; el equipo eligió la hoja, el mismo patrón de las notas internas (sección 11.4). Lleva el texto de ayuda, el campo de correo y «Cancelar» e «Invitar» lado a lado; «Invitar» se apaga hasta que el correo sea válido. Si el servidor falla, el error sale bajo el campo («No se pudo enviar la invitación. Verifica el correo.»). Al enviar, la hoja se cierra, la invitación aparece como «Pendiente» y sale el aviso «Invitación enviada. Cuando la acepte, podrá auditar este conjunto.».

> **Hecho** en el issue #945 la lista de recicladores y la hoja de invitar. Cambian dos cosas frente a lo elegido: «+ Invitar reciclador» sigue como botón verde a todo el ancho (como «+ Agregar tema» de la Agenda) y no como enlace en el encabezado, y la tarjeta de un autorizado lleva una flecha «›» para que se note que se toca. Cerrar la hoja de invitar con un correo escrito no pregunta si se descarta.

**Editar los datos del conjunto.** Se compararon una pantalla y una **hoja inferior**; el equipo eligió la hoja, por el mismo criterio. «Editar» es un enlace en el encabezado de la tarjeta del conjunto (sección 10.6) y reemplaza al botón ancho. La hoja trae el NIT (hasta 50 caracteres) y la cantidad de apartamentos, los dos opcionales y con la aclaración «Apartamentos del conjunto, no residentes». «Guardar» se apaga si la cantidad no es un número entero entre 1 y 20 000. Al guardar, la hoja se cierra y la barra de cobertura se actualiza detrás.

> **Hecho** en el issue #889 el acceso a «Solicitar otro conjunto» (fila al final del Resumen) y en el #947 la pantalla con el botón fijo. Frente a lo elegido, en el teléfono las tres tarjetas no se leían como pasos y se cambiaron por una línea de tres pasos numerados («Prepara dos documentos», «Envía el correo» y «Recibe la confirmación»); además se agrega el aviso de privacidad que ya tiene la web.

> **Hecho** en el issue #946 la hoja de editar. Se agrega una cosa frente a lo elegido: cerrarla con algo cambiado pregunta «¿Descartar los cambios?», como los demás formularios de la app.

> **Ajuste** del «Resumen» después de probar en el teléfono: el NIT y los apartamentos van aparte de las cifras de cobertura, y «Copiar» pasa a ser un ícono junto al código, con «Regenerar» como único botón.

**Solicitar otro conjunto: dónde está el acceso.** Pedir otro conjunto no depende de ningún conjunto, y el Inicio muestra uno a la vez. Por eso todo lugar dentro del Inicio se repite en cada conjunto, y los lugares de fuera se esconden o llenan la barra.

| Opción | Veredicto |
| --- | --- |
| Última fila del selector de conjunto (lo que decía la sección 10.6) | Descartada: queda escondida, con un solo conjunto no hay selector, y un selector sirve para elegir un dato, no para ir a otra función. |
| Fila en «Cuenta» | Descartada: nadie pensaría en buscarla ahí cuando quiere administrar otro conjunto. |
| «+» o «+ Otro conjunto» en la barra de arriba | Descartadas: llenan la barra, que ya lleva el título, la campana y el avatar. |
| **Fila con flecha al final del Resumen** | **Elegida** |

- Las condiciones del equipo (que se vea sin buscarla, que no se repita en cada conjunto, que no llene la barra, que no vaya en el selector y que no vaya en «Cuenta») no se pueden cumplir juntas. Se cedió la de no repetirse. **Es la única opción que se encontró y el equipo está abierto a cambiarla.**
- **Un solo conjunto:** no hay selector; el nombre del conjunto va arriba de las pestañas Resumen, Avisos y Recicladores. **Varios conjuntos:** el selector de la sección 10.6, sin la fila dentro.
- La fila es una tarjeta «Solicitar otro conjunto ›» después del código de acceso y antes de «Dejar de administrar este conjunto». La flecha avisa que abre otra pantalla.
- **Costo:** con varios conjuntos la fila aparece dentro del Resumen de cada uno, aunque no depende de ninguno.

**La pantalla de instrucciones.** Se compararon tres ordenaciones con la misma información; el equipo eligió **tres tarjetas**: «Qué necesitas» (los dos documentos: el Certificado de Representación Legal de la Propiedad Horizontal vigente y la cédula ampliada al 150 %), «A dónde escribir» (el correo con «Copiar», el asunto y los datos que se incluyen) y «Después». «Escribir al equipo de VerdeApp» queda fijo abajo como botón principal, y el título no se repite. Se descartaron una tarjeta con tres pasos numerados (todo en un bloque) y dos tarjetas (lo que pasa después se nota menos). Si el teléfono no tiene app de correo, se dice y se puede copiar la dirección, como hoy.

**«Dejar de administrar este conjunto» pasa a ser botón de peligro** (rojo suave), al final y separado, y la regla de la sección 9.2 lo incluye. *Argumento del equipo:* no borra el registro, pero envía una petición de desvinculación al Administrador del Sistema y se parece a eliminar; como botón secundario se veía igual que «Generar código nuevo», una acción de rutina.

### 10.16 Lo que no se pudo comprobar (Recicladores y formularios)
- Si una invitación «Aceptada» aparece también en «Autorizados» (el código lo sugiere) y qué pasa con la invitación de alguien al que luego se le revoca el acceso.
- Las dos hojas con el teclado abierto en un teléfono pequeño: invitar, y editar los datos con dos campos, su ayuda y el teclado numérico.
- Qué hace el servidor si la cantidad de apartamentos que se escribe es menor que los registrados: en el prototipo la barra queda en 100 %.
- Si la fila con flecha se encuentra sin buscarla cuando hay varios conjuntos.
- Que «Escribir al equipo de VerdeApp» abra el correo con el mensaje armado en iPhone y en Android, y el aviso cuando no hay app de correo.

---

## 11. Puntos de acopio: lista, ficha y formulario

Es la primera pantalla de listas y fichas, y la que más molestó al equipo. Los prototipos se tocan en [`puntos-de-acopio.html`](../prototipos/prototipos-rediseno-movil/puntos-de-acopio.html).

### 11.1 Cómo está hoy
Revisado en el código el 2026-12-17 y en el teléfono por el equipo.
- **Lista del Administrador del Sistema:** un botón ancho «+ Nuevo punto», una línea de resumen («N puntos en N localidades»), la búsqueda, tres píldoras de estado y el selector de localidad. Son cinco filas de controles antes de la primera tarjeta. Cada tarjeta lleva el nombre, un chip con el estado, la dirección y la localidad.
- **Ficha:** la misma que ven el Residente y el Reciclador (nombre, dirección, «Obtener direcciones», «Copiar dirección», teléfono, correo y encargado). Al Administrador del Sistema se le suman el chip de estado, el enlace «Comentarios» y, al final, «Editar», «Desactivar» (o «Reactivar») y «Eliminar definitivamente». Son seis botones y los textos van directo sobre el fondo, sin tarjetas.
- **Formulario:** nombre, dirección, localidad, contacto opcional, teléfono, un aviso de datos personales, foto opcional en una caja de borde discontinuo (la línea de rayitas) y los botones al final.
- **Lo que ve el equipo:** todo se siente desordenado y anticuado; la ficha mezcla lo que se lee con lo que se gestiona; no se ve por qué el administrador necesita abrir o copiar la dirección; y en el formulario se escribe la dirección antes de elegir la localidad.

### 11.2 Qué se compara

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Lista | Como está hoy | Descartada: cinco filas de controles y un botón ancho para una acción que se usa poco. |
| Lista | **Pestañas de estado, búsqueda y localidad; «+ Nuevo punto» a todo el ancho** | **Elegida** |
| Ficha de lectura | Como está hoy, suelta sobre el fondo | Descartada: nada agrupa los textos y los dos botones de dirección ocupan casi una pantalla. |
| Ficha de lectura | **Tres tarjetas rellenas: nombre y foto, dirección y contacto** | **Elegida** |
| Gestión | **«Editar» y un menú «⋯» en la barra; desactivar y eliminar dentro del menú** | **Elegida** |
| Gestión | Una tarjeta «Gestión» al final con dos botones anchos | Descartada: son parte de lo que hoy molesta y obliga a bajar. |
| Formulario | Como está hoy | Descartada: dirección antes que localidad, foto en caja de rayitas y botones al final de un formulario largo. |
| Formulario | **Localidad antes de la dirección, contacto en su tarjeta y botones fijos abajo** | **Elegida** |

### 11.3 Qué queda decidido
*Preferencia propuesta; el equipo delegó la elección y falta revisarla con el equipo.*
- **Lista.** Las pestañas Activos, De baja y Todos son el mismo componente que las de Residentes, Recicladores y Administradores. Debajo de las pestañas va «+ Nuevo punto», un botón a todo el ancho, como «Invitar o asignar» en el Inicio: «Puntos» es una pestaña de la barra inferior y arriba ya están la campana y la foto. El resumen se quitó: no cambiaba al filtrar y las pestañas ya dan los números.
- **Ficha de lectura (Residente y Reciclador).** Tres tarjetas rellenas, sin borde, según la sección 9.1. «Cómo llegar» es el botón principal; «Copiar dirección» es un ícono sin fondo al lado de la dirección, porque es la acción menos usada (decidido en el issue #898; antes era un enlace de texto). El teléfono y el correo son enlaces que llaman o escriben. Todo el texto va alineado a la izquierda dentro de su tarjeta.
- **Ficha del Administrador del Sistema.** Es la de lectura sin «Cómo llegar» ni «Copiar dirección»: no se encontró en el código ni se argumentó una razón para que los necesite. La dirección queda como texto que se puede seleccionar. *Preferencia propuesta.*
- **Gestión.** «Editar» como enlace de texto arriba a la derecha y un menú «⋯» con «Dar de baja» (o «Reactivar») y «Eliminar definitivamente», los dos con el estilo de peligro (sección 9.2). El prototipo de puntos de acopio todavía dice «Desactivar». Los dos piden confirmación. «Notas internas» (antes «Comentarios») es una fila de la ficha; se detalla en la sección 11.4. Con esto, la regla de botones de la sección 9.2 queda aplicada así: una acción principal por pantalla, las acciones que cambian algo como secundarias, y el botón de peligro solo para borrar.
- **Formulario.** El orden es nombre, localidad y dirección: se piensa un lugar de lo general a lo particular. El backend no filtra la dirección por localidad, así que es un cambio de orden y no de lógica. La foto usa el componente común de imagen adjunta de la sección 9.6 (recuadro punteado, igual que en los demás formularios). La idea anterior de una fila rellena sin borde quedó sin efecto en el issue #899. El contacto va en su propia tarjeta con el aviso de datos personales dentro. «Guardar punto» queda apagado hasta tener nombre, localidad y dirección (cada error sale al salir de su campo) y los botones quedan fijos abajo.

> **Hecho** en el issue #898 (lista y ficha): pestañas que abren en «Activos», botón «+ Nuevo punto», ficha en tres tarjetas (la localidad solo en «Dirección») y gestión con «Editar» y «⋯» arriba. En «Activos» la tarjeta no repite la etiqueta «Activo». El formulario quedó hecho en el issue #899. Las notas internas van en #900.

### 11.4 Notas internas de un punto de acopio
Hoy se llaman «Comentarios» y se llega a ellas con un botón blanco con borde verde y una flecha, dentro de la ficha del Administrador del Sistema. *Revisado en el código el 2026-12-17 y en el teléfono por el equipo.*

**Cómo está hoy.**
- **Qué son.** Notas privadas del Administrador del Sistema sobre un punto (requisito RQF-011): dejan constancia de por qué cambió algo, por ejemplo un nuevo encargado o un cambio de dueño. El «Motivo del cambio» que se escribe al editar un punto se guarda también como una nota.
- **Quién las ve.** Solo el Administrador del Sistema: las rutas del backend son solo de administrador y el Residente y el Reciclador nunca las reciben. El equipo lo comprobó en el teléfono: no aparecen en sus directorios, y es lo correcto.
- **No se editan ni se borran.** Solo se borran junto con el punto.
- **Qué entrega la API de cada nota:** el texto (hasta 1000 caracteres), la fecha y la hora, y el **correo** de quien la escribió, vacío si esa cuenta ya no existe. No entrega el nombre. Devuelve **todas** las notas del punto, de la más nueva a la más vieja, sin paginación (a diferencia de la lista de puntos).
- **La pantalla de hoy:** un texto largo que explica la regla, el campo con «Agregar» y las notas debajo en tarjetas. Lo que ve el equipo: el nombre suena a algo público y no se entiende para qué sirve.

**Qué se compara**

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Nombre | «Comentarios» | Descartada: suena a algo público; el equipo lo buscó en el Residente y no estaba. |
| Nombre | «Historial del punto» | Descartada por el equipo. |
| Nombre | **«Notas internas»** | **Elegida** (decisión del equipo) |
| Dónde viven | Una tarjeta dentro de la ficha, con el campo siempre visible | Descartada: alarga la ficha y deja el campo y el botón siempre a la vista. |
| Dónde viven | **Pantalla propia con la lista** | **Elegida** |
| Cómo se escribe | Pantalla de formulario aparte | Descartada: un paso más para algo corto. |
| Cómo se escribe | Campo y botón fijos abajo, como un chat | Descartada por el equipo: forma rara y se puede quedar detrás del teclado. |
| Cómo se escribe | Campo arriba de la lista, en la misma pantalla | Descartada: campo y botón siempre ahí, y el campo es corto. |
| Cómo se escribe | **Hoja inferior abierta con «+ Nueva»** | **Elegida** |

**Qué queda decidido**
*Hecho en el issue #900.*
- **Nombre «Notas internas»**, el mismo en la ficha, en la pantalla y en los mensajes (por ejemplo, la confirmación de eliminar un punto avisa que se borran el registro y sus notas internas).
- **Una fila «Notas internas ›» en la ficha del Administrador del Sistema**, que reemplaza el botón con flecha. Sin contador ni adelanto de la última nota: mostrarlos obligaría a pedir las notas al abrir la ficha.
- **Pantalla propia.** Arriba, un aviso corto: «Solo las ven los administradores del sistema. No se pueden editar ni borrar». Después, una tarjeta por nota con el correo del autor, la fecha con la hora y el texto, de la más nueva a la más vieja. Sin notas: «Todavía no hay notas sobre este punto.»
- **«+ Nueva nota» a todo el ancho**, encima de las notas, igual que «+ Nuevo punto» en la lista (issue #898). La idea anterior de ponerlo arriba a la derecha quedó sin efecto en el issue #900.
- **Se escribe en una hoja inferior** con un campo de varias líneas, un contador de hasta 1000 caracteres y «Guardar» como botón principal, apagado mientras no haya texto. Con el teclado abierto, la hoja sube encima del teclado. «Guardar» pregunta «¿Guardar la nota?» porque no se puede editar ni borrar después; al confirmar, la hoja se cierra y la nota aparece primera; tocar afuera también la cierra. **Si ya hay texto escrito, antes de cerrar pregunta «¿Descartar la nota?» con «Seguir escribiendo» y «Descartar»** (decisión del equipo); con la hoja vacía se cierra sin preguntar. Una nota es corta (un motivo, un aviso) y las ventanas con texto ya funcionaron bien en la prueba del #843.
- **Con muchas notas, la lista sigue hacia abajo con scroll y sin «Ver más».** El backend las entrega todas y un punto tiene pocas. Paginar sería un cambio del backend: se abre un issue aparte si algún día crece.
- **Nombre fuera de la app:** el backend y la web siguen llamándolas «comentarios».

### 11.5 Lo que no se pudo comprobar
- Que el equipo encuentre «Desactivar» y «Eliminar» dentro del menú «⋯»: un ícono sin etiqueta puede esconderlas. NN/g pide etiqueta en la navegación; no se verificó la guía para menús de acciones.
- Cuánto se usa «Copiar dirección», que baja a enlace.
- Que «+ Nuevo» como enlace se vea tanto como el botón de hoy para quien crea puntos a menudo.
- Cómo se ve con una dirección larga, un nombre largo o sin foto.
- El directorio de Residente y Reciclador no se revisó con el equipo: se tomó lo que dice el código, que comparte la ficha.
- **Notas internas:** con el teclado abierto en un teléfono pequeño, la hoja deja unas 4 líneas para escribir; una nota de 1000 caracteres se vería por tramos.
- **Notas internas:** la ventana «¿Descartar la nota?» debe usar el estándar de ventanas de confirmación propias que todavía se define en este issue (hoy la app usa las nativas).
- **Notas internas:** qué mostrar cuando el autor ya no existe (la API lo entrega vacío). Para elegir la hoja inferior no se consultó una guía externa: sale de la prueba del equipo.

---

## 12. Avisos: comunicados, novedades y notificaciones

Son tres pantallas que muestran mensajes: lo que el Administrador del Sistema publica (novedades), lo que el Administrador de Conjunto envía (comunicados) y lo que le llega a cada usuario (notificaciones, la campana). Los prototipos se tocan en [`avisos.html`](../prototipos/prototipos-rediseno-movil/avisos.html).

### 12.1 Cómo está hoy
Revisado en el código el 2026-12-17 y en el teléfono por el equipo.
- **Novedades, lista (Administrador del Sistema):** un botón verde «nueva», una búsqueda por el texto (la novedad no tiene título, solo texto), píldoras de alcance (Todas, Residentes, Recicladores, Administradores), un interruptor «Ver archivadas» y las tarjetas.
- **Novedades, formulario:** píldoras «¿Quién la recibe?»; píldoras «¿A qué conjuntos llega?» (Todos o Elegir); con «Elegir», un botón que abre el buscador de conjuntos (primero la localidad, luego la búsqueda con selección múltiple); mensaje; foto en una caja de borde discontinuo; enlace de YouTube; y fecha de expiración. «Publicar» está activo con el mensaje vacío y avisa al presionarlo. En inglés, «Todos» del formulario es «Everyone» y «Todas» del filtro es «All»: no es un error, porque uno significa «para todos los roles» y el otro «sin filtro», pero se parecen demasiado.
- **Comunicados (Administrador de Conjunto):** un botón ancho «nuevo anuncio», pestañas Activos y Vencidos y tarjetas con una barra de color por tipo, la etiqueta del tipo, un chip de destinatarios («Ambos» es residentes y recicladores), un chip del conjunto, las fechas de creación y de vencimiento y tres líneas del texto. El detalle repite esos datos y suma dos botones. Los vencidos se ven igual que los activos.
- **Notificaciones (la campana):** dos botones anchos, «Marcar todas como leídas» y «Borrar leídas». La nueva lleva un borde verde grueso y la leída pasa a un borde fino con el texto apagado, así que parece deshabilitada aunque se puede abrir. «Borrar leídas» abre la ventana nativa del sistema.

### 12.2 Qué se compara

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Comunicados | Como está hoy | Descartada: la tarjeta repite seis datos, los vencidos se ven igual y el botón ocupa todo el ancho. |
| Comunicados | **Tarjeta corta, detalle sin repetir y edición en tarjetas** | **Elegida** |
| Novedad, formulario | Como está hoy | Descartada: píldoras que parecen filtros, un botón para elegir conjuntos y «Publicar» activo sin mensaje. |
| Novedad, formulario | **Tres tarjetas: destinatarios, mensaje, adjuntos y vencimiento** | **Elegida** |
| Notificaciones | Texto «Marcar todas» y papelera | Descartada: la papelera es un ícono solo. |
| Notificaciones | Menú «⋯» con las dos acciones | Descartada: esconde las dos. |
| Notificaciones | **Fila con las dos acciones escritas** | **Elegida** |

### 12.3 Qué queda decidido
*Preferencia propuesta; el equipo delegó la elección de las notificaciones y falta revisar todo con el equipo.*

**Comunicados.**
- **Lista:** pestañas Vigentes y Vencidos con la línea debajo, «+ Nuevo comunicado» a todo el ancho (como en Puntos de acopio). Cada tarjeta lleva el tipo, la fecha de vencimiento, dos líneas del texto y una línea con para quién y el conjunto. La de un vencido es la misma tarjeta y solo dice «Venció…»: no se apaga el texto.
- **Detalle:** la primera tarjeta lleva el tipo, el estado («Vigente» o «Vencido») y el texto; la tarjeta «Detalles» lleva para quién, conjunto, creado y vence. El vencimiento aparece **una sola vez**: el equipo vio que se repetía y se quitó de la primera tarjeta. «Editar» y una papelera roja en la barra; al ser la única otra acción no hay menú «⋯». La confirmación va en verde (sección 9.5).
- **Edición:** el formulario agrupa los campos en tarjetas: destinatarios (conjunto y para quién), contenido (tipo y mensaje) y adjuntos y vencimiento. «Para» y «Tipo» son listas que suben desde abajo, no burbujas.
- *Implementado el 2026-12-23 (issue #904).* La papelera en lugar del menú «⋯» la decidió el equipo al ver el prototipo.
- **Ajustes después de probarlo en el teléfono (2026-12-23, issue #904).**
  - *Fecha completa* («sáb, 26 de dic de 2026») en los campos de fecha: «26 dic» no mostraba el año y un comunicado puede vencer hasta 365 días después.
  - *Sin «Quitar fecha»:* la fecha se cambia tocando otra vez el campo. El enlace solo servía para volver al vencimiento automático después de elegir una fecha, un caso raro, y era un texto rojo suelto que el equipo rechazó; también se descartaron una ✕ dentro del campo y un interruptor por agregar controles para ese mismo caso. *Contra aceptada:* para volver al automático hay que cancelar y empezar de nuevo.
  - *Preguntar antes de descartar* al salir con cambios («Cancelar», la flecha o el botón atrás), porque se perdía lo escrito sin avisar. Tocar otra pestaña de la barra de abajo no pregunta. Confirma en rojo (sección 9.5: «Cancelar» no es un botón de peligro). Guardar no pregunta: el botón ya es la confirmación.
  - *Los botones siguen fijos abajo*, como en el formulario de puntos de acopio.
  - *Pendiente de revisar:* un salto de la pantalla al tocar el mensaje con el teclado cerrado; no se reprodujo fuera del teléfono.

**Formulario de novedad.**
- **Tres tarjetas** y ningún campo suelto: Destinatarios («Para» y «Conjuntos»), Mensaje, y Adjuntos y vencimiento. Se pidió que no hubiera campos dentro y fuera de tarjetas a la vez.
- **«Para» y «Conjuntos» son campos que abren una hoja con la lista**, como los demás selectores de la app. Las opciones de «Para» son Todos los roles, Residentes, Recicladores y Administradores de conjunto. «Conjuntos» ofrece «Todos los conjuntos» o «Elegir conjuntos».
- **Cómo se eligen los conjuntos.** «Conjuntos» es **un solo campo** que abre **una sola hoja**, y la hoja va cambiando: (1) «Todos los conjuntos» o «Elegir conjuntos»; (2) las localidades, sin buscador; (3) al tocar una, sus conjuntos con casillas y un buscador por nombre dentro de esa localidad. «‹ Localidades» y el botón atrás de Android vuelven a la pantalla anterior. El campo dice «Todos los conjuntos», el nombre (si es uno), «3 conjuntos de Suba» o «3 conjuntos de 3 localidades»; si se entró a elegir y no se marcó nada, dice «Elige uno o más» y «Publicar» queda apagado (no vuelve solo a «Todos», para no publicar a toda la ciudad sin querer). Tope de 100 por novedad (backend) y 50 resultados por consulta. Componente nuevo: `SelectorConjuntosPorLocalidad`. *Se descartaron tras probarlos:* localidades que se despliegan en la misma lista (mezclaba localidades y conjuntos), dos campos con un resumen «Bosa 2», botones de opción con un botón «Agregar» y una lista de nombres en el formulario (se alarga), y un buscador general. *Contra aceptada:* sin buscador general hay que saber la localidad del conjunto; los nombres elegidos se ven dentro de la hoja, no en el formulario.
- **«Publicar» apagado** hasta tener el mensaje, y los botones fijos abajo.
- **«Urgente» no se agrega.** La novedad no tiene ese campo; sería un cambio del backend, fuera de este issue. Los comunicados sí lo tienen como tipo.
- **«Todos» y «Todas».** El filtro de la lista dice «Todas las novedades» y el formulario dice «Todos los roles», para que no se confundan, en español y en inglés.

**Notificaciones.**
- **La nueva se ve nueva y la leída se ve normal.** Todas son la misma tarjeta rellena; la nueva lleva un punto verde y el texto en negrita, y la leída pierde el punto y el peso, pero se lee igual. Así no parece deshabilitada.
- **Las dos acciones, escritas, en una fila debajo de la barra:** «Marcar todas como leídas» en verde y «Borrar leídas» en rojo. Cada una se apaga si no hay nada que hacer (sin nuevas, sin leídas).
- **Por qué esta y no las otras.** La papelera es un ícono solo y el menú «⋯» esconde las dos acciones; con la fila, cada acción tiene su nombre completo a la vista. El costo es una fila encima de la lista. *Se eligió entre tres opciones que el equipo no pudo separar: cada una tiene sus pros y sus contras.*
- **Borrar leídas** abre una ventana propia; confirma en verde porque su enlace ya es rojo (regla de la sección 9.5). Dice cuántas se borran **solo si la app recibió menos de 30**: el backend entrega las últimas 30 pero borra todas las leídas, así que con la lista llena el número sería falso y se avisa que también se borran las más antiguas. Tocar una notificación la marca como leída y abre su destino.
- *Implementado el 2026-12-23 (issue #906).* La web conserva «Marcar leídas» y «Limpiar leídas».

**Lo que queda para otras partes.**
- Lo que lee quien recibe estos avisos (la pestaña «Avisos» del Residente y del Reciclador y la pestaña «Novedades» del Administrador de Conjunto) está en la sección 15, con la idea del carrusel de imágenes.

### 12.4 Detalle y edición de una novedad (Administrador del Sistema)
Es lo que se abre al tocar una novedad en la pestaña «Novedades» del Administrador del Sistema. La lista y el formulario de nueva novedad están en 12.1 a 12.3. Nombres que usa este documento: **detalle** (lo que se abre al tocar una tarjeta) y **tarjeta** (cada recuadro). *Revisado en el código el 2026-12-18 y en el teléfono por el equipo.*

**Cómo está hoy.**
- **Todo suelto sobre el fondo, sin agrupar:** las etiquetas («Residentes», «Expira en 3 días», «Archivada»), «Conjuntos» con «Todos los conjuntos» o la cantidad, el texto, la imagen con «Ver video», y «Creada el…» y «Expira el…».
- **Dos botones anchos apilados al final:** «Editar novedad» (principal, verde) y «Archivar novedad» (de peligro, rojo).
- **Archivar** pide confirmación y avisa «Esta acción no se puede deshacer»; no existe desarchivar, y una novedad archivada ya no se edita.
- **Editar** abre el mismo formulario de nueva novedad con los datos cargados. El alcance y los conjuntos salen apagados porque no se pueden cambiar después de publicar: si te equivocaste, se archiva y se crea otra. El mensaje, la imagen, el enlace de video y la fecha de expiración sí se editan.
- **Lo que ve el equipo:** el detalle se ve «horrendo» y desordenado, y no se sabe si los botones siguen el estándar.

**Qué se compara**

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Detalle | Como está hoy, todo suelto sobre el fondo | Descartada: nada agrupa los datos y los botones no siguen la regla de la sección 9.2. |
| Detalle | **Tres tarjetas: el mensaje, a quién llega y las fechas** | **Elegida** |
| Acciones | Dos botones anchos al final, con «Archivar» en rojo | Descartada: el equipo decidió que «Archivar» no lleva el estilo de peligro. |
| Acciones | «Archivar» y «Editar» en una barra fija abajo | Descartada: el equipo prefirió «Editar» arriba, como en la ficha del punto. |
| Acciones | «Editar» arriba a la derecha y «Archivar novedad» como botón secundario al final | Descartada al ver el prototipo (2026-12-23): el botón no seguía ningún patrón de la app. |
| Acciones | **«Editar» y un ícono de archivar, los dos en la barra** | **Elegida** |

**Qué queda decidido**
*Preferencia propuesta; falta revisarla con el equipo.*
- **Tres tarjetas.** La primera trae el mensaje, con la imagen (que se amplía al tocarla) y el enlace «Ver video»; los avisos de estado («Expira en 3 días», «Archivada») van arriba dentro de ella. La segunda, «A quién llega», dice el rol y los conjuntos (con sus nombres si son pocos). La tercera, «Fechas», dice cuándo se creó y cuándo expira.
- **«Editar» arriba a la derecha,** como en la ficha del punto de acopio (sección 11.3) y en el Perfil.
- **Archivar es un ícono gris en la barra, junto a «Editar»**, como la papelera de Comunicados. Se descartó el botón al final. La confirmación («Sí, archivar») va **en rojo** (sección 9.5): el ícono no es de peligro y archivar no se puede deshacer. Coincide con la web.
- **La archivada no se atenúa en la lista:** la etiqueta «Archivada» basta; atenuada parecía que no se podía abrir.
- *Implementado el 2026-12-23 (issue #905).* También: sin «Quitar fecha» y se pregunta antes de descartar los cambios, igual que en Comunicados (sección 12.3).
- **Archivada:** no hay botones y una tarjeta dice «Esta novedad está archivada y ya no se puede editar.».
- **La edición** es el formulario de tres tarjetas ya decidido, con los datos cargados. La tarjeta de destinatarios sale apagada con la explicación de que no se puede cambiar y que, si hubo un error, se archiva y se crea otra. Abajo, botones fijos: «Cancelar» y «Guardar cambios».

### 12.5 Lo que no se pudo comprobar
- Cómo se ven con textos largos, en un teléfono real y en modo oscuro.
- Cuánto tarda y qué tan engorroso es elegir conjuntos de varias localidades.
- Si el punto verde se entiende como «nuevo» sin una guía de Material o de Apple que lo respalde.
- Si la fila de acciones de las notificaciones molesta al ocupar un renglón.
- Que tocar una notificación abra su destino para cada rol.
- **Detalle de una novedad:** cómo se ve con textos largos, una imagen grande y muchos conjuntos nombrados (el prototipo muestra tres).
- **Detalle de una novedad:** que «Editar», como texto arriba a la derecha, no pase desapercibido.

---

## 13. Soporte técnico, solicitudes y cambiar contraseña

Son tres pantallas que se usan para pedir ayuda y para atenderla: el soporte técnico que ven el Residente, el Reciclador y el Administrador de Conjunto, las solicitudes donde el Administrador del Sistema las atiende (soporte y desvinculaciones) y el cambio de contraseña. El Administrador del Sistema no ve el soporte técnico porque él atiende en «Solicitudes». Los prototipos se tocan en [`soporte.html`](../prototipos/prototipos-rediseno-movil/soporte.html).

### 13.1 Cómo está hoy
Revisado en el código el 2026-12-17 y en el teléfono por el equipo.
- **Soporte técnico, escribir:** una sola pantalla con dos pestañas («Escribir» y «Mis reportes»). «Escribir» junta un título largo («Cuéntale al equipo de VerdeApp»), un texto de ayuda, el selector de conjunto (solo para el Administrador de Conjunto), una lista de problemas frecuentes según el rol, los pasos para resolverlo con la pregunta «¿Esto resolvió tu duda?» y el formulario. Todo está en la misma pantalla.
- **El comentario solo existe con «Otros».** Con cualquier otro problema no se puede escribir nada extra, y el aviso «Con Otros, el comentario es obligatorio» sale al final, debajo del botón, donde es fácil no verlo. El texto que se envía con un problema de la lista es el nombre del problema.
- **Mis reportes:** cada reporte es una tarjeta completa (estado, prioridad, texto y la imagen). No se abre. Un texto largo la vuelve muy alta. La foto sí se amplía al tocarla.
- **Solicitudes, lista:** pestañas «Soporte técnico» y «Desvinculaciones», dos filas de píldoras (estado y prioridad) y tarjetas con el autor, el conjunto, el estado y la prioridad.
- **Solicitudes, detalle:** los datos de quién envió y de qué conjunto, la consulta, la respuesta enviada en un cuadro gris y tres botones («Responder» o «Cambiar respuesta», «Marcar…» y «Cambiar la prioridad»); dos de ellos con el mismo diseño. Todo va directo sobre el fondo.
- **Desvinculaciones:** una tarjeta con el conjunto, el administrador, la fecha y el motivo, y dos botones, «Aprobar» y «Rechazar», que no usan el botón estándar.
- **Cambiar contraseña:** un subtítulo, tres campos (actual, nueva y confirmación) con el ojo para mostrarla, una lista de requisitos que se marca sola (mínimo 8 caracteres, mayúscula, minúscula y número) y el botón, apagado hasta cumplirlo todo. Funciona bien.

### 13.2 Qué se compara

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Soporte, escribir | Como está hoy (todo en una pantalla) | Descartada: mezcla la lista, la solución y el formulario; el comentario solo existe con «Otros». |
| Soporte, escribir | **Tres pasos: elegir el problema, ver la solución y contactar a VerdeApp** | **Elegida** |
| Soporte, mis reportes | Como está hoy (tarjeta completa) | Descartada: no se abre y se alarga con textos largos. |
| Soporte, mis reportes | **Tarjeta corta con miniatura y detalle** | **Elegida** |
| Solicitudes | Como está hoy | Descartada: dos filas de píldoras, dos botones iguales y todo sobre el fondo. |
| Solicitudes | **Dos campos de filtro, detalle en tarjetas y acciones fijas abajo** | **Elegida** |
| Desvinculaciones | Como está hoy | Descartada: «Aprobar» y «Rechazar» no siguen el estándar de botones. |
| Desvinculaciones | **«Aprobar» principal y «Rechazar» secundario, cada uno con confirmación** | **Elegida** |
| Cambiar contraseña | Como está hoy | Se conserva la organización; mejora por las piezas base. |
| Cambiar contraseña | **Campos y requisitos en tarjetas, botón fijo abajo** | **Elegida** |

### 13.3 Qué queda decidido
*Preferencia propuesta; el equipo delegó la elección («tus recomendaciones») y falta revisar todo con el equipo.*

**Soporte técnico, escribir.**
- **Tres pasos.** Primero la lista «¿Sobre qué es tu consulta?»; al elegir un problema, una pantalla con los pasos para resolverlo y la pregunta «¿Esto resolvió tu duda?»; y, solo si no sirvió, el formulario «Tu consulta». «Sí, ya la resolví» es el botón principal, porque evita enviar una consulta; «No, contactar a VerdeApp» es el secundario.
- **Los problemas sin pasos** («Sugerencia» y «Otros») saltan directo a un aviso («Esta consulta la revisa una persona») y a «Contactar a VerdeApp».
- **El comentario es opcional para cualquier problema y obligatorio solo con «Otros»**, con el aviso pegado al campo y no al final. **Por verificar con el backend:** hoy el texto enviado es el nombre del problema y un comentario aparte puede pedir un campo nuevo en la API.
- **La foto es una fila rellena** («Agregar foto», con «Quitar» cuando hay una), no una caja de borde discontinuo. El conjunto solo aparece para el Administrador de Conjunto, como un campo que abre una hoja.
- **Cancelar y Enviar consulta fijos abajo.** «Enviar consulta» se apaga con «Otros» sin comentario.
- **El título largo «Cuéntale al equipo de VerdeApp» y el texto de ayuda se quitan:** la pantalla ya dice qué hacer en cada paso.

**Soporte técnico, mis reportes.**
- **Tarjeta corta:** estado, fecha, el motivo (o las primeras líneas del comentario si es «Otros») y una miniatura si hay foto. No muestra el texto completo ni la imagen grande.
- **Al tocarla se abre el detalle** con el estado y la prioridad, el comentario, la foto grande (que se amplía) y la respuesta de VerdeApp, o un aviso de que todavía no hay respuesta. Tocar el espacio de la foto no la abre: se abre la tarjeta, como ya se corrigió en el #842.

**Solicitudes del Administrador del Sistema.**
- **Filtros:** estado y prioridad son dos campos lado a lado que abren una lista, como localidad y conjunto en Usuarios. Dejan de ser píldoras.
- **Tarjeta corta:** quién, conjunto y fecha, dos líneas del texto y estado y prioridad como los dos únicos chips.
- **Detalle en tarjetas:** la consulta con su foto; el estado y la prioridad en una tarjeta aparte, donde cambiar la prioridad es una fila con «Cambiar» (no un botón); y la respuesta enviada con «Cambiar respuesta».
- **Acciones fijas abajo:** «Responder» como principal; «Marcar en revisión» o «Marcar como resuelta» como secundario; «Reabrir» si ya está resuelta. Cada cambio mantiene su confirmación o aviso actual. Antes dos botones tenían el mismo diseño.
- **Desvinculaciones:** «Aprobar» principal y «Rechazar» secundario, cada uno con una ventana de confirmación propia. «Rechazar» **no usa el rojo**, porque no destruye nada: el administrador sigue en su conjunto. El número de pendientes va en la pestaña.
- **El costo:** los estados pendientes y resueltos quedan dentro de un campo y no a la vista como píldoras. Quien resuelve a diario podría preferir las píldoras; **por verificar con el Administrador del Sistema**.

**Cambiar contraseña.**
- **Casi igual:** contraseña actual, nueva y confirmación, el ojo para mostrarla y los requisitos que se marcan solos. Funcionan bien y no se tocan.
- **Cambia la presentación:** los campos en una tarjeta, los requisitos en otra con un punto que pasa a ✓, la línea «Las contraseñas coinciden» al escribir la confirmación, un subtítulo corto y el botón fijo abajo, apagado hasta cumplirlo todo. Mejora por las piezas base (tarjeta y botón), no por la organización.

**Lo que queda aparte.**
- **El canal de WhatsApp** que los profesores sugirieron para el soporte es una decisión de producto, no de diseño: no se trata aquí.
- El soporte técnico se parece mucho al de la web, pero la app no tiene que copiarlo: en el teléfono es mejor un paso por pantalla.

### 13.4 Lo que no se pudo comprobar
- Cómo se ven en un teléfono real, con textos largos y en modo oscuro.
- Si el comentario opcional para cualquier problema necesita un cambio en el backend (el texto enviado hoy es el nombre del problema).
- Si el Administrador del Sistema prefiere las píldoras de estado a la vista.
- Si un paso más (la pantalla de la solución) molesta a quien ya sabe que su problema no tiene solución propia.

### 13.5 Lo que cambió al implementar el soporte (issue #923, 2026-12-23)
- **Sin campo nuevo en la API:** el comentario viaja dentro de `texto`.
- **La foto usa `<ImagenAdjunta>`** (issue #862), no la «fila rellena».
- **La solución y el formulario van en una sola hoja**, no en pantallas: al verlo se sintió mejor que cambiar de página.
- **El detalle es una hoja** con el avance del estado y los mensajes a modo de conversación; reemplaza las etiquetas de estado y prioridad. La prioridad queda en gris, porque HU-047 pide mostrarla.
- **La lista es una sola tarjeta con filas**, con punto y palabra para el estado; reemplaza las tarjetas con etiquetas.
- **La pestaña se sigue llamando «Mis novedades»** (no «Mis reportes»), como en la web.
- **Sin pasos hay más problemas que «Sugerencia» y «Otros»:** todos los que no los tenían muestran que los revisa una persona. No se escribieron pasos nuevos.
- **Sin enlace «Cambiar» en el formulario:** se cierra la hoja, que pregunta antes de borrar lo escrito.

---

## 14. Auditorías: detalle, formulario y «Mis auditorías»

Son tres pantallas: el detalle de una auditoría (lo ven el Residente y el Administrador de Conjunto desde la campana o desde su desempeño, el Administrador del Sistema desde la campana, y el Reciclador desde su lista), el formulario con el que el Reciclador la crea y su lista «Mis auditorías». El Administrador del Sistema no tiene una pantalla de auditorías propia en la app; su tabla de calificaciones de la web queda fuera de este issue. Los prototipos se tocan en [`auditorias.html`](../prototipos/prototipos-rediseno-movil/auditorias.html).

### 14.1 Cómo está hoy
Revisado en el código el 2026-12-17 y en el teléfono por el equipo.
- **Detalle:** es la misma pantalla para todos los roles. Muestra un chip con el nivel, el tema, el conjunto, la fecha, la descripción y las fotos de evidencia, como líneas sueltas sobre el fondo. **No muestra quién hizo la auditoría**, aunque la API trae el nombre del Reciclador y el proyecto decidió que es público (es una evaluación hecha en su rol formal, a diferencia del teléfono del directorio). La web sí lo muestra.
- **Formulario:** conjunto, nivel, tema, descripción y evidencias en cuadrados, sueltos sobre el fondo. El nivel son tres botones con borde grueso de color. El botón de enviar apagado se ve totalmente gris porque no usa el botón estándar.
- **Qué exige el backend:** el Reciclador debe estar autorizado en el conjunto, haber avisado su llegada, no haber auditado ese conjunto en las últimas 24 horas y adjuntar de 1 a 3 fotos. El selector de conjunto solo ofrece los conjuntos donde está autorizado, no cualquiera, así que no hay un hueco: el aviso «Auditoría pendiente» es un recordatorio, no un candado. **La descripción es opcional** en el formulario y en el backend.
- **«Mis auditorías»:** las pendientes de la semana como tarjetas amarillas, un selector de conjunto y una fila por auditoría con un cuadrito de color y un símbolo directo sobre el fondo.

### 14.2 Qué se compara

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Detalle | Como está hoy | Descartada: líneas sueltas, sin tarjetas y sin quién auditó. |
| Detalle | **Foto deslizable arriba y tres tarjetas (resultado, quién y cuándo, descripción)** | **Elegida** |
| Detalle | Foto con dos cuadritos para las demás | Descartada: el equipo prefirió deslizar entre las fotos, también dentro del visor. |
| Íconos del nivel | Caras (sonrisa, neutra y triste) | **Elegida** |
| Íconos del nivel | Pulgares; formas (círculo, triángulo y cuadrado) | Descartadas |
| Formulario | Como está hoy | Descartada: bordes gruesos que parecen un filtro y botón gris. |
| Formulario | **Cuatro tarjetas y botones de nivel con tinte** | **Elegida** |
| Formulario | Lo mismo con un destello de color en el borde de la pantalla | Pospuesta: queda para la parte de animaciones pequeñas. |
| Mis auditorías | Barra de color a la izquierda; ícono redondo con tres líneas | Descartadas |
| Mis auditorías | **Agrupada, una semana por encabezado** | **Elegida** |
| Mis auditorías | Semanas y luego meses; sin encabezados | Descartadas |

### 14.3 Qué queda decidido
*Preferencia propuesta; el equipo eligió cada opción tras probarla y falta revisar todo con el equipo.*

**Íconos del nivel.**
- **Caras:** sonrisa para Bueno, cara neutra para Regular y cara triste para Malo, de línea (no emojis), dentro de un círculo del color del nivel (verde, ámbar y rojo de la gráfica). Se distinguen aunque no se vea el color y el nombre del nivel siempre está escrito, así el color no es lo único que informa. *Guía externa, de uso general: no usar solo el color.*
- **Cambia lo ya documentado:** reemplazan a los símbolos ✓, ! y ✕ que usan los puntos del Inicio del Residente (sección 10.3), la gráfica de Desempeño y las demás pantallas con el nivel. Deben ser **los mismos en toda la app**; por eso van en el issue de piezas base.

**Detalle de una auditoría.**
- **La foto arriba, una sola, deslizable.** Puntos debajo y un contador «1 / 3». Tocarla abre el visor, que **también se desliza** entre las fotos y, al cerrar, deja la galería en la foto donde quedó.
- **Dos tarjetas** *(cambió al implementar el issue #929, por decisión del equipo; antes eran tres)*: la del **resultado**, con una franja del color del nivel (carita, nombre grande y tema) y debajo la descripción («Sin descripción» si está vacía), y la tarjeta común **«Detalles»** con quién auditó, la fecha y el conjunto. Con tres, la descripción quedaba muy abajo y la carita sola no dejaba ver de un vistazo cómo salió.
- **Destello de borde al abrir** *(issue #929, decisión del equipo)*: una vez, unos 1,6 s, con el color del nivel; no sale con «Reducir movimiento». Se puede quitar si al probarlo cansa o no convence.
- **Quién auditó es público,** como ya decidió el proyecto. *Regla del proyecto.*
- **El conjunto no se muestra al Residente** (solo tiene uno) y sí al Administrador de Conjunto y al del Sistema. *Preferencia propuesta.*
- **Fotos borradas por el plazo de retención:** la parte de arriba dice «La foto ya no está disponible» en vez de quedar vacía.

**Formulario de auditar.**
- **Tres tarjetas** *(cambió al implementar el issue #930, por decisión del equipo; antes eran cuatro)*: conjunto y tema; **resultado y descripción** juntos, como en el detalle; y «Fotos».
- **La tarjeta del resultado reacciona:** antes de elegir, franja gris con «Elige una carita»; al elegir toma el color del nivel, muestra su nombre y la carita grande da un salto (nada con «Reducir movimiento»). Debajo, tres caritas redondas en tono suave; la elegida se rellena. Reemplaza al borde de color y a «Elegiste: …».
- **Fotos:** una fila de miniaturas con una × para quitar y una casilla «+» hasta llegar a 3. Es la misma forma de adjuntar de los demás formularios.
- **«Cancelar» y «Enviar auditoría» fijos abajo,** con el botón estándar. Se apaga hasta tener conjunto, nivel, tema y al menos una foto. Antes de enviar se conserva la confirmación.
- **Qué falta y qué se pierde** *(issue #930)*: encima de los botones una línea «Falta: …». «Cancelar» con algo elegido, escrito o con fotos pregunta antes de descartar (botón rojo); vacío, sale directo. La ventana de enviar es la común de la app, con los botones lado a lado.
- **La descripción sigue opcional** porque el backend la acepta vacía. **El equipo cree que debería ser obligatoria** (para explicar qué se encontró). Eso es un cambio de la API, de la web y de sus pruebas, así que va en un issue aparte.
- **En el formulario no hay destello** *(issue #930)*: se repetiría al cambiar de nivel; queda solo al abrir el detalle. Contexto anterior: **el destello de color en el borde de la pantalla** (idea del equipo, parecida a la luz de borde de algunos teléfonos) se probó en el prototipo y se deja para la parte de animaciones pequeñas: no informa nada nuevo, debe respetar la opción de reducir movimiento y cuesta una animación con `react-native-reanimated`.

**«Mis auditorías».**
- **Dos pestañas** *(cambió al implementar el issue #931, por decisión del equipo)*: «Por auditar» e «Historial». En una sola pantalla el selector y el título quedaban sueltos, sin conectar con las semanas.
- **«Por auditar»:** una sola tarjeta con «N de M conjuntos al día», una barra de avance y una fila por conjunto: «Falta auditar» con el botón «Auditar» (abre el formulario con ese conjunto) o «Auditado el (fecha)» con un visto bueno. No dice «esta semana»: la regla es de 7 días y las semanas del historial van de lunes a domingo.
- **Filtro de conjunto** como un campo que abre una lista, como los demás selectores.
- **Agrupada por semana, una semana por encabezado:** cada grupo es una tarjeta con el título dentro y filas separadas por una línea fina, como la lista de «Cuenta». La fila lleva el ícono del nivel, el tema, el conjunto, y a la derecha la fecha y el nivel escrito.
- **La regla de las semanas:** de **lunes a domingo**, igual que las barras de la gráfica de Desempeño (*regla del proyecto*). Las dos más recientes se llaman «Esta semana» y «Semana pasada»; las anteriores llevan sus fechas («Semana del 30 nov al 6 dic»). Una semana sin auditorías **no tiene encabezado**. La lista sigue paginada: «Cargar más» trae las siguientes y el grupo continúa donde quedó.
- **Por qué esta y no las otras.** Un solo criterio, el mismo de la gráfica, y el número de encabezados no es un problema porque la lista se pagina. Agrupar un historial con encabezados de fecha es un patrón muy común (galerías de fotos, correo), pero no se comprobó en una guía oficial: es una *preferencia propuesta*.

**Lo que queda aparte.**
- Que la descripción sea obligatoria (cambio del backend).
- La tabla de calificaciones del Administrador del Sistema, que existe en la web y no en la app.

### 14.4 Lo que no se pudo comprobar
- Cómo se ven los tres tintes a la vez y los íconos de cara en un teléfono real, a tamaño pequeño y en modo oscuro.
- Que el botón «Auditar» de los pendientes abra el formulario con el conjunto elegido (el código recibe el conjunto por parámetro, pero no se probó en el teléfono).
- Cómo se ve la lista con muchas semanas y con textos largos.
- El destello de borde en un teléfono real (queda para animaciones).

---

## 15. Avisos que se leen: comunicados y novedades

Es el lado de quien **recibe** lo que se publica. La pestaña «Avisos» del Residente y del Reciclador tiene dos partes: «Comunicados» (lo que publica el Administrador de su conjunto) y «Del sistema» (las novedades del Administrador del Sistema). El Administrador de Conjunto lee esas mismas novedades en su pestaña «Novedades». Cómo se publican y cómo los ve quien los publica está en la sección 12. Los prototipos se tocan en [`avisos-lectura.html`](../prototipos/prototipos-rediseno-movil/avisos-lectura.html).

### 15.1 Cómo está hoy
Revisado en el código el 2026-12-17 y en el teléfono por el equipo.
- **Comunicados, lista:** un filtro de tipo con píldoras («Todos», Urgente, Convocatoria, Mantenimiento, Reciclaje e Informativo), un título «Esta semana» y una tarjeta por comunicado con una barra de color a la izquierda. El urgente se ve con fondo y barra rosados. La tarjeta lleva el tipo, el conjunto y el comienzo del texto.
- **Comunicados, detalle:** repite el tipo y el conjunto, y muestra la fecha de publicación y el texto, con la imagen si la hay. Ocupa poca pantalla y todo va directo sobre el fondo. **No muestra cuándo vence ni la fecha del evento**, aunque la API trae las dos. Tampoco dice quién lo envió: la API no trae el nombre del Administrador de Conjunto, solo el conjunto.
- **Del sistema:** una tarjeta por novedad con una burbuja de para quién va, el texto, la imagen y un enlace «Ver video» de YouTube. Al tocarla, **la misma tarjeta se alarga** para mostrar todo; no abre otra pantalla.
- **Novedades del Administrador de Conjunto:** la misma lista que «Del sistema» (es la misma pantalla con otra ruta). Sin novedades se ve vacía y gris.

**Reglas del backend que el equipo preguntó** (revisadas en el código):
- El feed de comunicados trae solo los **activos** (cuya fecha de vencimiento no ha pasado), dirigidos al rol de quien lee y de su(s) conjunto(s). Ordena los **urgentes primero** y, dentro de cada grupo, del más reciente al más antiguo.
- **Un urgente vencido desaparece del feed.** No se borra: el Administrador de Conjunto lo sigue viendo en «Vencidos».
- El feed de novedades trae solo las **no vencidas y no archivadas** dirigidas al rol de quien lee, con paginación. Quien lee no las puede borrar: desaparecen al vencer o al archivarlas el Administrador del Sistema.
- El Residente ve los comunicados de su único conjunto; el Reciclador, los de cada conjunto donde está autorizado.
- Al publicar una novedad, el Administrador del Sistema puede adjuntar una imagen y un enlace de YouTube.

### 15.2 Qué se compara

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Comunicados, lista | Como está hoy | Descartada: píldoras de tipo, urgentes con fondo rosado y tarjetas con barra. |
| Comunicados, lista | **Filtro de tipo como campo, urgentes fijados con encabezado y tarjeta corta** | **Elegida** |
| Comunicados, detalle | Como está hoy | Descartada: sin vencimiento ni fecha del evento y todo sobre el fondo. |
| Comunicados, detalle | **Dos tarjetas: el aviso y sus detalles** | **Elegida** |
| Del sistema | Tarjeta que se alarga al tocarla | Descartada: se comporta distinto que los comunicados. |
| Del sistema | **Tarjeta que abre su detalle** | **Elegida** |
| Del sistema | Con un carrusel de imágenes arriba | Pospuesta: solo sirve si se suben imágenes con frecuencia. |
| Novedades del Administrador de Conjunto | **La misma lista, con un estado vacío más claro** | **Elegida** |

### 15.3 Qué queda decidido
*Preferencia propuesta; el equipo delegó la elección («tus recomendaciones») y falta revisar todo con el equipo.*

**Comunicados, lista.**
- **El filtro de tipo es un campo «Tipo»** que abre una lista, como los demás filtros de la app. Las píldoras se quitan.
- **Los urgentes van juntos arriba bajo un encabezado «Urgentes»**, con el ícono y el texto en el color de peligro del estándar de botones. Se acaban el fondo y la barra rosados. El resto va bajo «Otros avisos». Es el orden que el backend ya entrega, así que no se calcula en la app.
- **Tarjeta corta:** el tipo con su ícono (advertencia, calendario, llave, hoja o información), «Vence…» a la derecha, dos líneas del texto y, solo para el Reciclador, el conjunto. **El Residente no ve el conjunto** porque solo tiene uno. *Preferencia propuesta.*
- **Un comunicado vencido no aparece:** el backend ya lo quita del feed.

**Comunicados, detalle.**
- **Dos tarjetas.** La primera lleva el tipo, el texto completo y la imagen si la hay. «Detalles» lleva cuándo se publicó y **cuándo vence**; una convocatoria suma la fecha y la hora del evento; y el Reciclador ve también el conjunto.
- **No se muestra quién lo envió.** La API no trae el nombre del Administrador de Conjunto; mostrarlo sería un cambio de la API, que va en un issue aparte si el equipo lo quiere.

- *Implementado el 2026-12-23 (issue #907).* **Cambio al verlo en el teléfono:** no hay encabezados «Urgentes» ni «Otros avisos» (la palabra se repetía y quedaba suelta sobre el fondo); los urgentes van primero con el círculo del ícono lleno en color de peligro, y los demás tipos con un círculo suave. Las pestañas que van justo bajo el título toman su fondo para separarse de la lista. El evento se muestra sin hora: la API solo entrega el día. Con menos de 4 comunicados el filtro sigue oculto, como hoy; los encabezados salen siempre que haya un urgente. «Editado» queda solo en el detalle. Convocatoria conserva el ícono de personas que ya usan la web y el Administrador de Conjunto.

**Del sistema.**
- **La tarjeta abre su detalle,** igual que un comunicado, en vez de alargarse. Así las dos pestañas funcionan igual. La hoja desde abajo se descartó: sirve para elegir cosas, no para leer un texto largo.
- *Cambiado al implementar (2026-12-23, issue #908):* se usa **una hoja desde abajo que crece según el contenido**, no una pantalla. Con un aviso corto, la pantalla quedaba casi vacía; la hoja se ajusta y se desliza por dentro si el texto es largo. Se descartó mezclar hoja y pantalla según el contenido: quien toca la tarjeta no sabría qué va a pasar. Los comunicados siguen abriendo pantalla.
- **La tarjeta** lleva «Novedad», la fecha, tres líneas del texto y una línea gris que avisa si trae imagen o video. Sin burbujas.
- **El detalle** lleva el texto completo, la imagen grande, el botón secundario «Ver video en YouTube» (abre el navegador del teléfono) y una tarjeta con para quién es, cuándo se publicó y cuándo vence. «Para quién» pasa al detalle porque en la lista no le sirve a quien lee.
- **El carrusel de imágenes se pospone.** La idea (de la app de TransMilenio, que el equipo mencionó) pone arriba las novedades con imagen en una franja deslizable. Solo funciona si el Administrador del Sistema sube imágenes con frecuencia; si publica solo texto, queda vacío. Faltaría decidir cuántas entran y cada cuánto cambian. Se retoma si el equipo empieza a usar imágenes.

**Novedades del Administrador de Conjunto.**
- **Es la misma lista que «Del sistema»,** así que lleva el mismo diseño y se arregla una sola vez.
- **Estado vacío:** un ícono, «No hay novedades por ahora» y una línea que explica que las novedades vencidas se quitan solas. Hoy se ve gris y vacío.

### 15.4 Lo que no se pudo comprobar
- Cómo se ven con textos largos, con imágenes reales, en un teléfono real y en modo oscuro.
- Que el color de peligro sin fondo rosado distinga bien a un urgente de los demás avisos.
- Si el equipo del sistema sube imágenes con frecuencia (de eso depende el carrusel).
- Que la hoja del selector de tipo se entienda sin ver los tipos a la vez.

---

## 16. Directorios: recicladores y puntos de acopio

Es el directorio que ven los usuarios que no gestionan. La pestaña «Directorio» del **Residente** tiene dos pestañas dentro: «Recicladores» y «Puntos de acopio». El **Reciclador** no tiene directorio de recicladores: su pestaña «Puntos» es solo la lista de puntos de acopio. La lista de puntos y su ficha, tal como las ve el Administrador del Sistema, están en la sección 11. Aquí se decide cómo se ven en el Residente y el Reciclador. Los prototipos se tocan en [`directorios.html`](../prototipos/prototipos-rediseno-movil/directorios.html).

Nombres que usa este documento: **pestaña de la barra** (cada lugar al que se llega con la barra de abajo), **pantalla** (lo que ocupa toda la pantalla), **pestañas de la pantalla** (los textos con una línea debajo, dentro de una pantalla), **tarjeta** (cada elemento de una lista), **ficha** o **detalle** (lo que se abre al tocar una tarjeta) y **hoja inferior** (lo que sube desde abajo).

### 16.1 Cómo está hoy
Revisado en el código el 2026-12-17 y en el teléfono por el equipo.
- **Recicladores:** arriba, un ícono con «Tu localidad: Usaquén» suelto sobre el fondo; debajo, una fila plegable «¿Qué es este directorio?» que se abre al tocar cualquier punto de la línea y también va suelta sobre el fondo. Cada tarjeta lleva el nombre, la asociación («Independiente» si no tiene) **y la localidad otra vez**, más un botón «Llamar». Si el Reciclador no comparte su teléfono, la tarjeta lo dice.
- **Regla de la lista:** el Residente solo ve los recicladores de su localidad; por eso la localidad de cada tarjeta repite lo que ya dice el encabezado.
- **«Llamar»:** abre el marcador del teléfono con el número. No ofrece elegir WhatsApp ni copiar el número.
- **Puntos de acopio:** búsqueda por nombre o dirección, filtro de localidad, una fila plegable «¿Qué es una ECA?» con la fuente de la UAESP y los enlaces a las organizaciones registradas (RUOR) y al estado de operación (SUI), y una tarjeta por punto con el nombre, la dirección y la localidad. La ficha es la misma para el Residente y el Reciclador.
- **Lo que ve el equipo:** las tarjetas son aburridas, los textos de ayuda tocan el fondo y se pierden (más aún en modo oscuro), y la localidad aparece dos veces.

### 16.2 Qué se compara

| Pieza | Opción | Veredicto |
| --- | --- | --- |
| Texto «¿Qué es…?» | Fila suelta sobre el fondo | Descartada: toca el fondo y se pierde. |
| Texto «¿Qué es…?» | Ícono ⓘ que abre una hoja inferior | Descartada: le quita ancho al filtro de localidad y esconde la fuente de la UAESP. |
| Texto «¿Qué es…?» | **Tarjeta plegable con ícono, separada de la lista** | **Elegida** |
| Localidad en Recicladores | Línea suelta («Tu localidad: Usaquén») | Descartada: es lo que molesta hoy. |
| Localidad en Recicladores | Etiqueta con borde | Descartada: parece un botón que no hace nada. |
| Localidad en Recicladores | **Encabezado de la lista («Recicladores en Usaquén · 4»)** | **Elegida** |
| Tarjeta de Reciclador | **Nombre, asociación y botón «Llamar»; sin localidad** | **Elegida** |
| Ficha del punto con foto | **Foto dentro de la primera tarjeta, sobre el nombre** | **Elegida** |

### 16.3 Qué queda decidido
*Preferencia propuesta; el equipo delegó parte de la elección y falta revisarla con el equipo.*

**Texto «¿Qué es…?».**
- **Va en una tarjeta plegable con ícono**, separada de la lista y de la localidad. Cerrada ocupa una fila; al tocarla se abre con la explicación y la fuente de la UAESP. El equipo eligió esta forma sobre el ícono ⓘ.
- **La explicación y la localidad no forman una sola tarjeta:** son dos cosas distintas.

**Recicladores.**
- **La localidad pasa a un encabezado de la lista:** «Recicladores en Usaquén · 4», un título pequeño en gris sobre las filas, con la cantidad. Une la localidad con la lista que describe y es la forma estándar de rotular una lista. *Guía externa.* Sigue siendo texto sobre el fondo, pero como título de la lista y no como dato suelto. *Por verificar en modo oscuro.*
- **Cada Reciclador es una tarjeta** con el nombre, la asociación (o «Independiente») y, a la derecha, el botón «Llamar» como acción visible. **Sin la localidad:** ya está en el encabezado. Si no comparte su teléfono, en el lugar del botón va una línea gris que lo dice.
- **«Llamar» abre el marcador del teléfono**, como hoy. *Idea aparte, por verificar:* ofrecer también WhatsApp (otro botón o un menú «Llamar» y «WhatsApp») sería una función nueva, no un cambio de diseño; necesita comprobar el formato del número y se anota para otro issue.

**Puntos de acopio (Residente y Reciclador).**
- **La lista es la misma en los dos roles:** búsqueda, filtro de localidad como campo y una tarjeta por punto con el nombre, la dirección y la localidad en gris. En el Reciclador no hay pestañas encima, y la explicación habla de su ruta («Aquí puedes ubicar la más cercana a tu ruta»).
- **La ficha** sigue la sección 11: tres tarjetas (nombre y foto, dirección, contacto), «Cómo llegar» como acción principal y «Copiar dirección» como secundaria. **La foto va dentro de la primera tarjeta, sobre el nombre y la localidad.** Un punto tiene como máximo una foto, así que no hay carrusel. Tocarla abre el visor a pantalla completa con zoom, y se cierra con ✕. Sin foto, la tarjeta empieza directo en el nombre, sin hueco.

**Lo que cambió al programarlo (issue #939, 2026-12-24).**
- **«Llamar» es un botón secundario**, a la derecha. Razones: la sección 9.2 reserva el botón principal para «la acción que se espera de la pantalla, una por pantalla» y da el secundario a las acciones que «abren otra cosa» (aquí, el marcador); el botón se repite en cada tarjeta, y con varios botones verdes ninguno destaca y compiten con los nombres, que es lo que la persona compara. Se descartó el enlace de la sección 9.2 porque el número no se ve en la tarjeta. En contra: es la única acción de la tarjeta, así que el verde también era defendible.
- **La tarjeta plegable lleva un círculo azul** con el ícono de información (`CirculoIcono`, el mismo azul de «Informativo»): sobre una tarjeta blanca igual a las demás, el ícono solo no la distinguía. Se descartó pintar toda la tarjeta porque competía con la lista.
- **Copiar la dirección desde la lista de puntos:** un ícono a la derecha, además del que ya tiene la ficha, para quien está en la calle y no necesita abrirla.
- **La explicación se desplaza con la lista.** Fija arriba y abierta, en «Puntos de acopio» dejaba ver una sola tarjeta. Se descartó bloquear la lista mientras está abierta: la persona quedaba sin poder moverse hasta cerrarla.
- **El buscador de puntos usa esquinas de 12**, como el selector de localidad que va debajo.

### 16.4 Lo que no se pudo comprobar
- Cómo se ve todo con nombres, asociaciones y direcciones largas, con fotos reales y en un teléfono real.
- Que el encabezado «Recicladores en Usaquén · 4» se lea bien en modo oscuro, donde el texto gris sobre el fondo se pierde con más facilidad. Si no, la alternativa es la etiqueta con borde.
- Que «Llamar» se entienda como abrir el marcador sin marcar solo, y si el equipo quiere WhatsApp.
- Que una foto de 150 px de alto no empuje «Cómo llegar» fuera de la vista en pantallas pequeñas.
- Cómo se comporta el directorio del Reciclador con varios conjuntos en distintas localidades: hoy filtra una localidad a la vez y no hay búsqueda por cercanía (sería un cambio de funcionalidad, no de diseño).

---

## 17. Qué falta por tratar en este issue

Estas partes cubren las pantallas sin sesión, «Cuenta» con «Perfil», el lenguaje visual básico y el Inicio de los cuatro roles. Faltan, en este orden:
1. **Las pantallas que cuelgan de cada Inicio** (Contenido del Administrador del Sistema, porque Puntos está en la sección 11, Novedades en la 12 y Solicitudes en la 13; y Novedades del Administrador de Conjunto, porque la Agenda está en la sección 10.11, el Desempeño en la 10.13 y Comunicados en la 12).
2. **Componentes comunes:** decididos: el botón de descarga y «Cambiar imagen» / «Quitar imagen» (sección 9.6), las animaciones pequeñas (sección 9.7) y los estados de carga, vacío y error (sección 9.8).
3. **Listas y fichas** que faltan (el punto de acopio está en la sección 11 y los comunicados, novedades y notificaciones en la 12 (el directorio de recicladores y el de puntos para el Residente y el Reciclador están en la sección 16); falta aplicar la regla de botones de la sección 9.2 a las demás pantallas): (los formularios y la pestaña Recicladores del Administrador de Conjunto están en la sección 10.15, la Agenda en la 10.11, el detalle de un usuario en la sección 10.9, las notas internas de los puntos en la 11.4 y el detalle de una novedad en la 12.4).
4. **Modo oscuro.** En la prueba en teléfono, el rojo de los botones se ve rosado y el verde se ve fosforescente. Es lo bastante grande para tratarse con cuidado.
5. **Ventanas de confirmación:** tratadas en la sección 9.5 (queda el issue de implementación 24). Las tres listas de elegir una foto pasan a una hoja inferior, junto con la foto de perfil (sección 8.2).
6. **Comparación con la web:** hecha (sección 20). No se pierde ninguna función; el orden de los usuarios queda fuera por ahora.
7. **De dónde sale cada decisión:** hecha (sección 21), en lugar de revisar apps de referencia, que no se pueden abrir desde aquí. Las guías de Material, Apple y otros sitios ya están en la sección 22.

Otros hallazgos de las pruebas para esas partes: el modo claro con muchos botones en un mismo formulario, colores distintos de los botones de afuera de las ventanas, y que el login no ofrece las cuentas guardadas del teléfono en Expo Go (probablemente porque Expo Go no es la app de VerdeApp).

---

## 18. Issues de implementación que nacen de estas partes (propuesta, en orden)

Se crean en GitHub, no desde Claude. Cada uno se prueba en un teléfono antes del siguiente.

1. **Bienvenida y login nuevos.** Pantalla de bienvenida como primera pantalla sin sesión, y el login solo formulario. Van juntos porque el login depende de la bienvenida. Tamaño estimado: S.
2. **«Olvidé mi contraseña» con pantalla de confirmación.** Tamaño S.
3. **Elegir rol con filas con ícono y registro por pasos.** El registro es lo más largo: se reescriben las pruebas. Tamaño M.
4. **Pantalla de arranque de la marca:** el logo con el nombre de VerdeApp sobre el verde de la app (en lugar del azul de Expo), con una rueda pequeña si la carga tarda más de unos 0,8 s y un desvanecido hacia la primera pantalla; variante para modo oscuro por definir. Se prueba en una app instalada, no en Expo Go. Tamaño M.
5. **Animaciones pequeñas y archivo de tiempos:** las cuatro de la sección 9.7 (barras, hoja, botón y tarjetas) más el desvanecido del cambio de pestaña, con un solo archivo de tiempos y respetando «Reducir movimiento»; usa `react-native-reanimated`. Tamaño M.
6. **«Cuenta» nueva:** lista agrupada con la fila de perfil, idioma y tema en hoja inferior, y enlaces legales. Tamaño M.
7. **«Perfil» nuevo:** foto tocable con cámara, «Editar» en la barra y formulario con «Cancelar» y «Guardar». Tamaño M. Se puede hacer junto con el anterior.
8. **Enlaces de términos y privacidad** en la bienvenida y en «Cuenta», con `abrirDocumentoLegal` que ya existe. Tamaño XS; se puede incluir en el issue 1 y en el 6.
9. **Piezas base nuevas:** tarjeta rellena sin borde, botón en píldora, filas con línea fina y barra inferior con íconos grandes y etiqueta siempre visible, con sus medidas en `theme.ts`. Es la base de las demás pantallas, así que va antes que ellas. Tamaño M.
10. **Investigación de íconos:** probar el conjunto de la web en la app (Expo SDK 58, React 19, `pnpm audit`) y recomendar. Tarjeta de investigación, tamaño S.
11. **Inicio del Residente:** tarjeta de desempeño con un punto por semana y tarjeta de avisos recientes, con sus estados vacío y de error. Tamaño M.
12. **Inicio del Reciclador:** tarjeta «Tu visita» en tres pasos con los cuatro avisos, un color por función, y la barra con los íconos nuevos. Tamaño M.
13. **Inicio del Administrador de Conjunto:** selector de conjunto con la hoja inferior, Resumen en dos tarjetas con «Editar» en el encabezado, y «Solicitar otro conjunto» como fila con flecha al final del Resumen, no dentro del selector. Tamaño M.
14. **Inicio del Administrador del Sistema:** aviso en fila, filtros ordenados, «Invitar» y «Asignar conjuntos» en una línea y los dos formularios con etiqueta arriba y botones fijos, más la ficha de un usuario con línea de estado y «Desactivar cuenta» al final (sección 10.9). Tamaño M; la ficha se puede partir en un issue aparte. La escala de espacios (4, 8, 12, 16 y 24) entra en el issue de piezas base (el 9).
15. **Puntos de acopio:** lista con pestañas de estado, ficha de lectura en tarjetas, gestión con menú «⋯» y formulario con la localidad antes de la dirección, y las notas internas del punto (pantalla propia con hoja inferior para escribir; sección 11.4). Tamaño L; se puede partir en la lista y la ficha por un lado, el formulario por otro y las notas internas por un tercero.
16. **Comunicados, novedades y notificaciones:** tarjeta corta de comunicado con detalle y edición, formulario de novedad en tres tarjetas, detalle y edición de una novedad (sección 12.4), y notificaciones con punto para la nueva y la fila de acciones. Tamaño L; se puede partir en tres issues, uno por pantalla.
17. **Soporte técnico, solicitudes y cambiar contraseña:** soporte en tres pasos con «Mis reportes» como tarjetas que abren un detalle, solicitudes del Administrador del Sistema con filtros en dos campos y acciones fijas, desvinculaciones con «Aprobar» y «Rechazar» según el estándar de botones, y cambiar contraseña en tarjetas. Tamaño L; se puede partir en soporte, solicitudes y contraseña. Antes de empezar hay que verificar si el comentario opcional necesita un campo nuevo en la API.
18. **Auditorías:** detalle con foto deslizable, resultado y «Detalles» (con quién auditó), formulario en tres tarjetas con la del resultado que reacciona al nivel, y «Mis auditorías» en dos pestañas («Por auditar» e «Historial» agrupado por semana). Tamaño L; se puede partir en detalle, formulario y lista. Los íconos de cara del nivel se cambian en toda la app (puntos del Inicio del Residente, gráfica y listas), así que la pieza base va dentro del issue 9. La descripción obligatoria es un issue de backend aparte.
19. **Avisos que se leen:** comunicados con filtro de tipo como campo, urgentes fijados y tarjeta corta; detalle del comunicado en dos tarjetas con el vencimiento; novedades «Del sistema» como tarjeta que abre su detalle; y el estado vacío de «Novedades» del Administrador de Conjunto. Tamaño M, partible en comunicados y novedades. Mostrar quién envió el comunicado necesita un cambio de la API, en un issue aparte. El carrusel de imágenes queda para otro issue si el equipo sube imágenes con frecuencia.
20. **Directorios:** tarjeta plegable para el texto «¿Qué es…?», encabezado de lista con la localidad, tarjeta de Reciclador sin la localidad repetida y ficha del punto con foto en la primera tarjeta. Tamaño M, partible en recicladores y puntos. Ofrecer WhatsApp además de llamar es una función nueva y va en un issue aparte si el equipo la quiere.
21. **Agenda:** selector a todo el ancho, «Descargar agenda» como botón secundario de ancho completo bajo el selector sin el texto «PDF», «+ Nuevo» arriba, cada tema en una hoja inferior con «Archivar» secundario y «Eliminar tema» de peligro con confirmación propia, tema nuevo como pantalla con dos tarjetas y botones fijos, y la hoja de descarga sin el botón «Cerrar». Tamaño M, partible en lista y hoja del tema, y formulario de tema nuevo. Si la hoja de Desempeño es igual, el cambio de «Cerrar» se aplica en las dos.
22. **Desempeño:** selector de conjunto de ancho completo con las burbujas de período, «Descargar desempeño» en verde debajo de los filtros (apagado sin auditorías), resumen en una tarjeta destacada con el porcentaje de Bueno y una barra de un solo color, «Tema a reforzar» con frase completa, gráfica de barras con franja de detalle (sin tabla ni leyenda de caritas) y tres pestañas con «Todas» para los dos roles. Tamaño L. Dar «Todas» al Administrador exige un cambio de backend (`GET /auditorias-conjunto/historial` hoy devuelve todos los conjuntos del usuario y debe aceptar el conjunto elegido); se puede partir en un issue de servidor y otro de pantalla. Unificar el botón de descarga con el de la Agenda es de los componentes comunes.
23. **Recicladores y formularios del Administrador de Conjunto:** lista de recicladores con tarjetas que abren una hoja inferior con un aviso y «Revocar acceso» en rojo (ventana de confirmación propia con «Sí, revocar») y «+ Invitar» en el encabezado; invitar reciclador y editar los datos del conjunto en hojas inferiores, con el botón apagado hasta que los datos sean válidos; «Solicitar otro conjunto» como fila con flecha al final del Resumen con la pantalla de tres tarjetas; y «Dejar de administrar este conjunto» con el botón de peligro. Tamaño L, partible en recicladores, editar datos y solicitar otro conjunto.
24. **Ventanas de confirmación propias:** un solo componente, centrado e igual en Android y en iPhone, con título, mensaje y dos botones en la misma fila («Cancelar» secundario y el de confirmar), que reemplaza las ocho ventanas del sistema (cerrar sesión, borrar leídas, regenerar código, eliminar comunicado, eliminar tema, revocar acceso, asignar conjunto e invitar administrador) conservando sus textos. El de confirmar va en verde, salvo que la acción no salga de un botón de peligro y quite algo (regla de la sección 9.5). Incluye el botón de atrás de Android y el lector de pantalla. Tamaño M. Las tres listas de elegir foto van aparte, como hoja inferior con la foto de perfil.
25. **Imagen adjunta con miniatura grande y regla del botón de descarga:** un componente de imagen adjunta (miniatura a todo el ancho, «Cambiar imagen» y «Quitar imagen» como botones secundarios lado a lado) para comunicados, novedades, puntos de acopio, soporte y agenda, que al editar muestra la imagen actual; la auditoría conserva sus miniaturas con ×. Incluye dejar escrita la regla del botón de descarga (verde si es lo único que se puede hacer en la pantalla; si no, secundario), sin cambiar los colores de hoy. Tamaño M.
26. **Estados de carga y vacío comunes:** reemplazar las cuatro barras grises por un esqueleto con la forma de lo que va a aparecer (uno por tipo de lista: tarjeta, fila, gráfica) con pulso suave, y el estado vacío gris por un círculo verde suave con ícono, título y mensaje, sin botón. El estado de error no cambia. Usa el archivo de tiempos del issue 5 y respeta «Reducir movimiento». Tamaño M.

---

## 19. Lo que no se pudo comprobar

- Que Expo Go no muestre la pantalla de arranque de la app. Se vería al instalar la app.
- El arranque con marca en una app instalada: cómo se ve, la variante de modo oscuro y cómo encaja la rueda con el arranque nativo (sección 3).
- Si un arranque con marca afecta la publicación en la App Store, por la guía de Apple «Launching» (sección 3).
- El desvanecido del cambio de pestaña de la barra inferior en un teléfono real (sección 9.7).
- Qué pasa hoy cuando falla actualizar con datos en pantalla (según el código, no se muestra ningún aviso) y el esqueleto con pulso en un teléfono real y con letra grande (sección 9.8).
- El texto oficial de Apple sobre la regla 5.1.1 (política de privacidad dentro de la app) y la regla 4.8 (iniciar con Apple). Se leyeron un foro y resúmenes de terceros.
- Dónde recomienda el NN/g colocar el enlace de olvido. Su lista de comprobación recomienda tenerlo, sin dar el lugar.
- Los puntos de la tarjeta de desempeño del Inicio del Residente en un teléfono real, y la regla del peor nivel de la semana (sección 10.3).
- El Inicio del Reciclador en un teléfono real y con letra grande (sección 10.5).
- El Inicio del Administrador de Conjunto en un teléfono real y con la hoja del selector llena (sección 10.7).
- La imagen adjunta con miniatura grande en un teléfono real y que al editar se pueda mostrar la imagen actual de un comunicado y de una novedad (sección 9.6).
- El Inicio del Administrador del Sistema en un teléfono pequeño y con muchos usuarios (sección 10.10).
- La ficha de un usuario en un teléfono real, con textos largos, por ejemplo un administrador con varios conjuntos (sección 10.10).
- Los puntos de acopio en un teléfono real, y si el menú «⋯» se encuentra (sección 11.5).
- Los comunicados, las novedades y las notificaciones en un teléfono real y con textos largos (sección 12.5).
- El detalle de una novedad en un teléfono real, con textos largos y muchos conjuntos (sección 12.5).
- El soporte técnico, las solicitudes y el cambio de contraseña en un teléfono real, y si el comentario opcional necesita un cambio en el backend (sección 13.4).
- Los directorios en un teléfono real, con textos largos y fotos, y el encabezado de la lista en modo oscuro (sección 16.4).
- Los avisos que se leen en un teléfono real, con textos largos e imágenes, y el color de peligro de los urgentes sin fondo rosado (sección 15.4).
- Las auditorías en un teléfono real: el tinte de los tres botones, las caras a tamaño pequeño y que «Auditar» abra el formulario con el conjunto elegido (sección 14.4).
- La Agenda en un teléfono real: la hoja de un tema con un texto largo y una foto, y el formulario de tema nuevo con el teclado abierto (sección 10.12).
- El Desempeño en un teléfono real: las 12 barras de la gráfica y el borde del resumen junto al botón verde (sección 10.14).
- La pestaña Recicladores y los formularios del Administrador de Conjunto en un teléfono real: las hojas con el teclado abierto y si la fila «Solicitar otro conjunto» se encuentra con varios conjuntos (sección 10.16).
- Las ventanas de confirmación en un teléfono real: los dos botones con «Sí, cerrar sesión» en un teléfono angosto, y qué botón queda por defecto (sección 9.5).
- Que el contraste del estilo suave en modo claro alcance en un teléfono real, y las medidas exactas de la barra inferior.
- Cómo se ven y se sienten la hoja inferior de idioma, tema y foto, y el navegador del teléfono al volver a la app, en un teléfono real.
- Que los prototipos se vean igual en un teléfono real. Son dibujos con los colores de `theme.ts`.

---

## 20. Comparación con la web

La web (`fe/`) y la app son el mismo producto con los mismos cuatro roles. Esta sección revisa que el rediseño de la app no deje sin una función a un rol que sí la tiene. Se hizo comparando las páginas de la web (`fe/src/pages/`), las pantallas de la app (`mobile/src/app/`) y las 53 historias de usuario de `docs/requisitos/HUs/`, que hoy figuran todas como «Implementada». Es una revisión del código, no una prueba en pantalla.

### 20.1 Lo que la app ya tiene y el rediseño conserva

| Rol | Funciones (historia de usuario) |
| --- | --- |
| Todos | Iniciar sesión, cerrar sesión, olvidé mi contraseña, cambiar la contraseña, cambiar el idioma (HU-001, 008, 036, 037, 042, 043) y notificaciones dentro de la app |
| Residente y Reciclador | Registro con los datos de su rol (HU-002), directorio (HU-006), avisos y comunicados (HU-028, 033) |
| Residente | Avisar que el SHUT está lleno (HU-003) y ver el desempeño de su conjunto (HU-053) |
| Reciclador | Avisar la llegada, marcar el SHUT vaciado, auditar y responder invitaciones (HU-004, 007, 010, 021) |
| Administrador de Conjunto | Comunicados (HU-027, 029, 030), agenda y su descarga (HU-046, 049), desempeño (HU-052), invitar y revocar recicladores (HU-020, 038), datos del conjunto y código (HU-044), pedir otro conjunto o dejar uno (HU-051, 022), novedades al sistema (HU-047) y avisos de cada conjunto (HU-050) |
| Administrador del Sistema | Usuarios, ficha y activar o desactivar (HU-039, 040, 045), solicitudes y soporte (HU-023, 048), asignar conjunto e invitar administradores (HU-018, 024), novedades (HU-032, 034, 035) y puntos de acopio con notas internas (HU-015, 016, 017) |

### 20.2 Lo que la web tiene y la app no tiene todavía

| Función | Qué hay hoy | Qué hace el rediseño |
| --- | --- | --- |
| Catálogo educativo, contenido recomendado y administrar contenido (HU-005, 012, 013, 014, 025, 026) | La app tiene las pantallas «Aprender» y «Contenido», en construcción | No se diseñan: llegan en su propia tarjeta. |
| Aceptar la invitación de Administrador de Conjunto (HU-019) | Se completa en la web con el enlace del correo | Se queda en la web; la app no la necesita. |
| Verificar el correo y restablecer la contraseña desde el enlace del correo | El enlace abre la web | Se queda así; el estado «Revisa tu correo» ya está en la sección 7. |
| Notificaciones en el teléfono con la app cerrada (HU-031) | La app muestra las notificaciones al abrirla; `expo-notifications` no está instalada y el backend aún no las envía | Fuera del rediseño: es una tarjeta de backend y app. |
| Ordenar las columnas de los listados de usuarios (HU-041) | En la web hay tabla con encabezados que ordenan; en la lista de la app no encontré cómo ordenar | **Fuera por ahora:** con filtros y búsqueda se encuentra a cualquier usuario y en tarjetas no hay columnas que tocar. Queda como diferencia conocida; si más adelante hace falta, es una tarjeta aparte. *Decisión del equipo.* |
| Página de inicio pública, cookies y contacto | Solo en la web; los términos y la privacidad se abren en la web desde la app (sección 8.3) | No se diseñan. |

### 20.3 Diferencias hechas a propósito

- **Tablas por tarjetas.** La web usa tablas; en un teléfono se vuelven tarjetas (puntos de acopio, usuarios, solicitudes).
- **Desempeño.** La web lo muestra con el mismo orden de la pantalla ancha; la app lo reorganiza (sección 10.13): resumen en una tarjeta, barras con la franja de color y la tabla como vista aparte.
- **Selectores y formularios.** Los filtros en fila de la web pasan a un selector a todo el ancho, y los formularios cortos pasan a una hoja inferior.
- **Una sola acción principal por pantalla** (sección 9.2): la web a veces pone varias a la vez.

**Hallazgo.** El rediseño no quita ninguna función que la app ya tenga. El orden de los usuarios (HU-041) queda fuera por ahora, por decisión del equipo.

---

## 21. De dónde sale cada decisión

Cada decisión del documento dice si es una regla del proyecto, una guía externa o una preferencia propuesta. Esta tabla las junta, para responder «¿por qué lo hicieron así?» sin recorrer el documento. Los números de sección son los de este documento.

| Decisión | Se apoya en | Qué tan firme es |
| --- | --- | --- |
| Colores de los botones: principal, secundario, peligro (9.2) | Regla del equipo: eliminar, dar de baja y quitar un acceso van en peligro | Regla del proyecto |
| Una acción principal por pantalla (9.2) | Preferencia propuesta | Preferencia |
| Barra inferior con etiqueta visible (9.3) | Nielsen Norman Group sobre íconos de navegación (leído en resúmenes) y Material (resultados de búsqueda) | Guía externa |
| Tamaño de los objetivos táctiles: 48 dp y 44 pt (9.3) | Material «Applying density» y la guía de Apple | Guía externa |
| Ajustes en la pantalla «Cuenta» (8) | Material «Settings» y Apple «Settings» | Guía externa |
| Enlace «Olvidé mi contraseña» bajo la contraseña (5) | Baymard, SitePoint y Nielsen Norman Group | Guía externa |
| Teclado que no tapa el campo (issue #846) | web.dev, formularios de inicio de sesión | Guía externa |
| No iniciar sesión con Google o Facebook (5.1) | Apple, regla 4.8 (leída en un foro) y el costo de mantenerlo | Preferencia con apoyo parcial |
| Enlace a la política de privacidad dentro de la app (8.3) | Google Play, «Prepare your app for review»; Apple 5.1.1 sin leer el texto oficial | Guía externa, parcial |
| Arranque con logo, rueda y desvanecido (3) | Preferencia del equipo; **contradice** la guía de Apple «Launching» | Decisión del equipo, a sabiendas |
| Animaciones pequeñas y sus tiempos (9.7) | Material (sistema de movimiento, en resultados de búsqueda). Apple no tiene guía oficial para el cambio de pestaña | Guía parcial y preferencia |
| Desvanecido en las pestañas internas (9.7) | Preferencia propuesta, sin fuente | Preferencia |
| Ventanas de confirmación propias y la regla del rojo (9.5) | Preferencia propuesta | Preferencia |
| Imagen adjunta y botón de descarga (9.6) | Preferencia propuesta y lo que ya hace el código | Preferencia |
| Estados de carga, vacío y error (9.8) | Lo que ya hay en el código y preferencia propuesta | Preferencia |
| Tarjetas y su forma (9.1) | Android «Card» y la preferencia del equipo por el estilo plano o suave | Guía y preferencia |
| Inicio y fichas de cada rol (10, 11, 12, 13, 14, 15, 16) | Lo que el equipo describió de la app en un teléfono y el código real | Preferencia propuesta, elegida por el equipo o delegada |

**Cómo leerla.**
- **Regla del proyecto:** ya estaba acordada; solo se aplica.
- **Guía externa:** hay una fuente pública que lo respalda; se cita en la sección 22 y se dice cuáles se leyeron completas y cuáles solo en resúmenes.
- **Preferencia:** nadie lo exige; es una decisión de diseño con sus argumentos. Si el profesor o la práctica real dicen otra cosa, se cambia.
- **Lo que no se pudo comprobar** está en la sección 19: sobre todo, cómo se ven el arranque, las animaciones y el modo oscuro en un teléfono real.

**Hallazgo.** Casi todo el rediseño es preferencia propuesta, no regla ni guía. Eso no lo invalida, pero conviene decirlo: son decisiones argumentadas que se validan en un teléfono y con las personas que usan la app, no «lo que dice la industria».

---

## 22. Fuentes

- Apple, Human Interface Guidelines: [Launching](https://developer.apple.com/design/human-interface-guidelines/launching.md) y [Managing accounts](https://developer-mdn.apple.com/design/human-interface-guidelines/patterns/managing-accounts). Las menciones a «Onboarding», «Sign in with Apple» y «Entering data» salen de las mismas páginas y de resúmenes; no se verificaron una por una.
- Material, [sistema de movimiento](https://material.io/design/motion/the-motion-system.html) y [barra inferior](https://material.io/components/bottom-navigation) (leídas en resultados de búsqueda, no completas), y Apple, [barras de pestañas](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md) y un [foro de desarrolladores](https://developer.apple.com/forums/thread/722475) (opinión de la comunidad). Usadas para el cambio de pestaña animado (sección 9.7).
- Apple, foro de desarrolladores sobre la regla 4.8: [hilo 757631](https://developer.apple.com/forums/thread/757631) (fuente secundaria).
- Material Design, [Settings](https://developer.android.com/design/ui/mobile/guides/patterns/settings) y Apple, [HIG, Settings](https://developer.apple.com/design/human-interface-guidelines/settings.md): dónde van los ajustes y la cuenta.
- Nielsen Norman Group, [Icon usability](https://www.nngroup.com/articles/icon-usability/): los íconos de navegación necesitan etiqueta visible (leído en resúmenes).
- Android, [Card](https://developer.android.com/develop/ui/compose/components/card): tarjeta rellena, elevada y de contorno.
- Google Play, [Prepare your app for review](https://support.google.com/googleplay/android-developer/answer/9815348): enlace a la política de privacidad dentro de la app.
- Material Design, [Applying density](https://material.io/design/layout/applying-density.html): 48×48 dp y 8 dp entre objetivos; iPhone 44×44.
- web.dev, [Sign-in form best practices](https://web.dev/articles/sign-in-form-best-practices): el teclado del móvil puede tapar el formulario o el botón.
- Baymard, [Simplifying sign-in](https://baymard.com/research-articles/simplifying-sign-in) y SitePoint, [3 rules for painless account UX: login](https://www.sitepoint.com/3-rules-painless-account-ux-login-screens/): lugar del enlace de olvido.
- Nielsen Norman Group, [Checklist for registration and login](https://www.nngroup.com/articles/checklist-registration-login/).
- Código y configuración del repositorio revisados el 2026-12-16: `mobile/app.json`, `mobile/src/app/login.tsx`, `mobile/src/app/registro.tsx`, `mobile/src/app/olvide-contrasena.tsx`, `mobile/src/constants/theme.ts`.

## Pestañas dentro de una pantalla (issue #917, 2026-12-23)

En toda pantalla con pestañas: si la pestaña cambia la lista de la pantalla, va pegada al título (`bajoElTitulo`) y las tarjetas quedan separadas; si cambia solo un bloque (Inicio del Administrador de Conjunto, Desempeño), las pestañas y su contenido forman una sola tarjeta, con líneas entre las partes (`GrupoDeTarjeta` en `Tarjeta.tsx`). Se descartó una sola tarjeta para las listas: con muchos elementos queda un bloque enorme y no se ve dónde empieza cada uno.

### 13.6 Lo que cambió al implementar las solicitudes (issue #924, 2026-12-24)
- **La lista es una sola tarjeta con filas**, con punto y palabra para el estado, como «Mis novedades»; reemplaza las tarjetas con etiquetas.
- **El detalle es una pantalla completa**, no una hoja ni tarjetas: se probó la hoja y quedaban ventanas una sobre otra.
- **Se responde en la misma pantalla**, con el campo fijo abajo; solo pregunta al enviar.
- **Estado y prioridad son dos campos arriba**, como los filtros. La prioridad se guarda sin preguntar; el estado pregunta, porque avisa al autor.
- **Los avisos se quitan solos** a los 4 segundos.
- **El campo de prioridad dice «Prioridad: todas»**, más corto que «Todas las prioridades».
- **La tarjeta de desvinculación no trae la localidad:** el backend no la envía.

### 13.7 Lo que cambió al implementar «Cambiar contraseña» (issue #925, 2026-12-24)
- **Una sola tarjeta**, no dos: con los requisitos en otra tarjeta, debajo de «Confirmar», el teclado los tapaba al escribir la contraseña nueva.
- **Los requisitos van debajo de «Nueva contraseña»**, en lista y sin título. En el registro siguen en su propia tarjeta.
- **Sin subtítulo:** «Actualiza la contraseña de tu cuenta» repetía el título.
