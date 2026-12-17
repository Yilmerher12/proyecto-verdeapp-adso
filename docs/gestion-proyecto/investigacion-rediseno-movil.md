# Investigación — Rediseño visual de la app móvil

<!--
  ¿Qué? Investigación del issue #847: cómo debe verse y comportarse la app en el celular, pantalla por pantalla, con
        prototipos y con el origen de cada decisión.
  ¿Para qué? Que el equipo apruebe un diseño antes de implementarlo, y que cada decisión diga si es una regla del proyecto,
             un estándar de una guía externa o una preferencia propuesta. Así no se llama «estándar» a un gusto propio.
  ¿Impacto? El documento se escribe por partes, una por grupo de pantallas. Esta primera parte cubre las pantallas sin
            sesión: pantalla de arranque, bienvenida, login, registro y «Olvidé mi contraseña». Lo demás está listado
            como pendiente en la sección 8. No cambia ninguna regla de docs/requisitos/restricciones.md todavía.
-->

**Issue:** [#847](https://github.com/Yilmerher12/proyecto-verdeapp-adso/issues/847)
**Fecha de consulta de las fuentes:** 2026-12-16
**Rama:** `docs/movil-rediseno-pantallas`
**Estado:** primera parte. Las decisiones están acordadas con quien las discutió y **faltan por revisar con el equipo**. Es una investigación: no cambia código de la app.
**Prototipos:** [`prototipos-rediseno-movil/sin-sesion.html`](prototipos-rediseno-movil/sin-sesion.html), un archivo HTML que se abre en el navegador (con botón de modo claro y oscuro). Este documento se entiende sin abrirlo: las opciones se nombran por lo que son, no por los códigos del prototipo.

---

## 1. Respuesta corta de esta primera parte

| Pantalla | Decisión |
| --- | --- |
| Pantalla de arranque | Solo el fondo, sin logo ni texto, y que se parezca a la primera pantalla. Hoy está en azul `#208AEF` (parece el de la plantilla de Expo), no en el verde de la marca. |
| **Bienvenida (nueva)** | Pantalla previa al login con logo, nombre, frase y dos botones: «Unirme a VerdeApp» y «Ya tengo una cuenta», y los enlaces de términos y privacidad al pie. |
| **Iniciar sesión** | Solo el formulario, arriba: correo, contraseña, el enlace «¿Olvidaste tu contraseña?» a la derecha y pegado a la contraseña, el botón y «¿No tienes cuenta? Regístrate» debajo. Sin logo ni título repetidos. |
| **Elegir rol** | Dos filas grandes con ícono y una línea cada una (Residente y Reciclador), más un aviso para quien administra un conjunto. |
| **Registro** | Por pasos, con «Tu cuenta» al final. Residente: Tus datos, Tu conjunto y Tu cuenta. Reciclador: Tus datos y Tu cuenta. |
| **Olvidé mi contraseña** | Un campo y un botón; al enviar, la misma pantalla cambia a «Revisa tu correo» con «Volver a iniciar sesión» y «Usar otro correo». |
| Animación | **Sin intro animada.** Sí pantalla de arranque y animaciones pequeñas (por definir en la parte siguiente). |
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

**Hoy.** `mobile/app.json` configura la pantalla de arranque con fondo `#208AEF` (azul) y `splash-icon.png`. El azul no es de la marca de VerdeApp. En Expo Go no se ve la de la app, solo la de Expo (no confirmado en un teléfono); se vería en una app instalada.

**Decisiones.**
- **Sin intro animada:** una animación obligatoria de varios segundos estorba en una app que se usa varias veces al día, por ejemplo para avisar que el contenedor está lleno. *Preferencia propuesta.*
- **Pantalla de arranque sin marca:** Apple pide que la pantalla de lanzamiento se parezca a la primera pantalla, sin texto ni marca, y que no sea una pantalla de presentación ni de bienvenida (guía externa, HIG «Launching»). La marca va en la bienvenida. *Guía externa.* Por eso se corrige mi propuesta inicial de un arranque con logo.
- **Animaciones pequeñas** (una tarjeta que aparece suave, un botón que responde al toque, el cambio entre pantallas): sí entran en este issue, aunque su texto no las nombre. `react-native-reanimated` 4.7.1 ya está instalado. Cuáles y cómo se define en la parte de componentes comunes. *Preferencia propuesta.*
- **`lottie-react-native`** (logos animados) está en la lista que Expo valida para el SDK 58 pero no está instalada; solo haría falta si el equipo quiere una intro, y no la quiere.

---

## 4. Pantalla de bienvenida (nueva)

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

### 5.1 Iniciar sesión con Google o Facebook

**Decisión: fuera por ahora.** *Preferencia propuesta.* No es un tema de dinero. Las razones:
- El backend no lo tiene: habría que implementarlo.
- No corre en Expo Go; pide una app instalada.
- Apple pide ofrecer su propio inicio de sesión («Iniciar con Apple») cuando se ofrece otro de terceros (*por verificar*: leído en un foro de Apple, no en el texto oficial de la regla 4.8).
- Los administradores de conjunto entran por invitación al correo.

---

## 6. Registro (Residente y Reciclador)

**Quién se registra.** Solo Residente y Reciclador se registran solos en la app. El Administrador de Conjunto y el Administrador del Sistema reciben una invitación al correo. *Regla del proyecto.*

### 6.1 Elegir rol

Hoy son dos tarjetas simples con solo el nombre del rol. No hay nada que le diga a un administrador que su cuenta no se crea aquí.

| Opción | Qué es | Veredicto |
| --- | --- | --- |
| **Filas con ícono** | Dos filas de 72 px con ícono, una línea y flecha, más un aviso: «¿Administras un conjunto? Tu cuenta se crea con una invitación que llega a tu correo». | **Elegida** |
| Mosaicos grandes | Dos mosaicos grandes con descripción larga. | Descartada: más texto, ocupa toda la pantalla y puede no caber. |
| Rol dentro de la barra de avance | El rol como paso 1 de la barra de avance. | Descartada: el total depende del rol (Residente 4 pasos, Reciclador 3) y en el paso 1 la barra no sabe cuántos son. |

Los íconos del prototipo son emojis de prueba; los reales saldrían de un solo conjunto de íconos de la app.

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

## 8. Qué falta por tratar en este issue

Esta parte cubre solo las pantallas sin sesión. Faltan, en este orden:
1. **Pantalla de Inicio de cada uno de los cuatro roles** (hoy se ven vacías).
2. **Componentes comunes:** botones de descarga con estilos distintos (en Agenda es gris y en Desempeño verde), el texto «PDF» en la Agenda cuando también se baja CSV, «Cambiar imagen» y «Quitar imagen» como texto o como ícono, tarjetas, y las animaciones pequeñas.
3. **Listas:** el directorio de puntos de acopio (que comparten varios roles), los comunicados y las notificaciones.
4. **«Cuenta» y perfil.**
5. **Modo oscuro.** En la prueba en teléfono, el rojo de los botones se ve rosado y el verde se ve fosforescente. Es lo bastante grande para tratarse con cuidado.
6. **Ventanas de confirmación nativas** (`Alert.alert`, 12 usos): cambiarlas por ventanas propias con el botón estándar.
7. **Comparación con la web:** qué se conserva y qué no.
8. **Revisión de apps de referencia** para las listas, los botones y las pantallas de inicio, con su origen.

Otros hallazgos de las pruebas para esas partes: el modo claro con muchos botones en un mismo formulario, colores distintos de los botones de afuera de las ventanas, y que el login no ofrece las cuentas guardadas del teléfono en Expo Go (probablemente porque Expo Go no es la app de VerdeApp).

---

## 9. Issues de implementación que nacen de esta parte (propuesta, en orden)

Se crean en GitHub, no desde Claude. Cada uno se prueba en un teléfono antes del siguiente.

1. **Bienvenida y login nuevos.** Pantalla de bienvenida como primera pantalla sin sesión, y el login solo formulario. Van juntos porque el login depende de la bienvenida. Tamaño estimado: S.
2. **«Olvidé mi contraseña» con pantalla de confirmación.** Tamaño S.
3. **Elegir rol con filas con ícono y registro por pasos.** El registro es lo más largo: se reescriben las pruebas. Tamaño M.
4. **Pantalla de arranque de la marca** (color y ícono de VerdeApp), probada en una app instalada, no en Expo Go. Tamaño S.
5. **Animaciones pequeñas** de esta parte (cambio suave bienvenida → login, respuesta del botón), con `react-native-reanimated`. Tamaño S, y se define mejor en la parte de componentes comunes.

---

## 10. Lo que no se pudo comprobar

- Que Expo Go no muestre la pantalla de arranque de la app. Se vería al instalar la app.
- El texto oficial de Apple sobre la regla 5.1.1 (política de privacidad dentro de la app) y la regla 4.8 (iniciar con Apple). Se leyeron un foro y resúmenes de terceros.
- Dónde recomienda el NN/g colocar el enlace de olvido. Su lista de comprobación recomienda tenerlo, sin dar el lugar.
- Que los prototipos se vean igual en un teléfono real. Son dibujos con los colores de `theme.ts`.

---

## 11. Fuentes

- Apple, Human Interface Guidelines: [Launching](https://developer.apple.com/design/human-interface-guidelines/launching.md) y [Managing accounts](https://developer-mdn.apple.com/design/human-interface-guidelines/patterns/managing-accounts). Las menciones a «Onboarding», «Sign in with Apple» y «Entering data» salen de las mismas páginas y de resúmenes; no se verificaron una por una.
- Apple, foro de desarrolladores sobre la regla 4.8: [hilo 757631](https://developer.apple.com/forums/thread/757631) (fuente secundaria).
- Google Play, [Prepare your app for review](https://support.google.com/googleplay/android-developer/answer/9815348): enlace a la política de privacidad dentro de la app.
- Material Design, [Applying density](https://material.io/design/layout/applying-density.html): 48×48 dp y 8 dp entre objetivos; iPhone 44×44.
- web.dev, [Sign-in form best practices](https://web.dev/articles/sign-in-form-best-practices): el teclado del móvil puede tapar el formulario o el botón.
- Baymard, [Simplifying sign-in](https://baymard.com/research-articles/simplifying-sign-in) y SitePoint, [3 rules for painless account UX: login](https://www.sitepoint.com/3-rules-painless-account-ux-login-screens/): lugar del enlace de olvido.
- Nielsen Norman Group, [Checklist for registration and login](https://www.nngroup.com/articles/checklist-registration-login/).
- Código y configuración del repositorio revisados el 2026-12-16: `mobile/app.json`, `mobile/src/app/login.tsx`, `mobile/src/app/registro.tsx`, `mobile/src/app/olvide-contrasena.tsx`, `mobile/src/constants/theme.ts`.
