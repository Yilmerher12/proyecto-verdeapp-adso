# Prototipo — Navegación base y errores comunes de la app móvil

**Issue:** #763 · **Fecha:** 2026-12-04 · **Estado:** decidido con el equipo. La base de la sección 8 se construyó en el issue #786 (navegación por rol, encabezado, «Cuenta», estados comunes, lista con scroll infinito y subida de archivos); el perfil (ver, editar y cambiar la foto) y «Cambiar contraseña» se construyeron en el issue #804; las notificaciones de la campana (lista, marcar como leída, ir a la pantalla de cada tipo, marcar todas y limpiar leídas) se construyeron en el issue #805. El backend devuelve solo las últimas 30, sin paginar. La pantalla «Soporte técnico» de «Cuenta» (escribir una consulta con su asistente «Prueba esto primero», imagen adjunta opcional e historial de novedades enviadas) se construyó en el issue #792; la respuesta del equipo a una consulta lleva desde la campana directo a «Mis novedades».

Este documento define la estructura que comparten los cuatro roles de la app móvil (Administrador del Sistema, Administrador de Conjunto, Reciclador y Residente): cómo se navega, dónde vive la cuenta de la persona, qué se ve cuando algo falla y cómo se organizan las carpetas. Los prototipos de las pantallas de cada rol (#764 a #767) se apoyan en lo que aquí se decide. De este documento salen los issues de implementación de la sección 8.

---

## 1. Pregunta y respuesta corta

| Pregunta | Respuesta |
| --- | --- |
| ¿Cómo se navega entre las pantallas principales? | Barra de pestañas abajo, con 4 botones por rol (máximo 5). |
| ¿Dónde viven perfil, contraseña, idioma, tema y cerrar sesión? | En la pantalla «Cuenta», que se abre tocando la foto de la persona, arriba a la derecha. |
| ¿Cómo se organizan las carpetas de rutas? | Una carpeta por rol, más una carpeta común para lo que usan varios roles. |
| ¿Cómo se muestran los errores? | Franja roja bajo el encabezado sin conexión; mensaje con «Reintentar» si falla el servidor; mensaje amable si no hay datos; el login con aviso si venció la sesión. |
| ¿Qué formato tienen los prototipos? | Dibujo en texto dentro del documento (como el de la ficha del punto de acopio). |

**Alcance de roles:** los cuatro roles tendrán pantallas en la app. El orden de construcción es Residente y Reciclador primero, luego los dos administradores; eso es secuencia, no exclusión. Por eso se corrigen `RNF-003` y `CLAUDE.md` (sección 9).

**Fuera de alcance, anotado para el futuro:** notificaciones push (necesitan tabla de dispositivos y envío en el backend, y que tocar una abra la pantalla del aviso), funcionamiento sin conexión, versión de la app, soporte técnico y desactivar o eliminar la cuenta dentro de «Cuenta».

---

## 2. Qué hay hoy

- **App móvil:** dos pantallas provisionales, `login.tsx` e `index.tsx` (saludo, foto, rol y cerrar sesión sin confirmación). `_layout.tsx` usa `Stack.Protected` para separar «con sesión» de «sin sesión». Ya existen tema claro y oscuro, i18n (es y en), tokens en `expo-secure-store`, renovación de sesión y aviso «sesión vencida» en el login.
- **Web:** barra lateral en `fe/src/components/layout/AppShell.tsx` con 5 a 7 destinos por rol (contando Panel, Seguridad y Perfil). Campana de notificaciones con lista desplegable (`NotificationBell.tsx`), franja roja global de «sin conexión» (`ServerErrorBanner.tsx`) y pantalla de recuperación (`ErrorFallback.tsx`).
- **Brechas en móvil:** no hay barra de navegación, ni campana, ni pantalla de cuenta, ni franja de «sin conexión» global (el texto `serverError.message` solo lo usa el login), ni estados de error, vacío y carga reutilizables.

---

## 3. Navegación: barra de pestañas abajo

Se compararon tres formas:

| Forma | Cómo funciona | Decisión |
| --- | --- | --- |
| **A. Barra de pestañas abajo** | Tira fija con 4 o 5 botones | **Elegida** |
| B. Menú lateral que se abre | Botón arriba a la izquierda que despliega la lista | Descartada |
| C. Solo pantallas encadenadas | Se entra a una pantalla y se vuelve atrás | Descartada |

**Por qué A:** el pulgar llega a la parte baja con una sola mano; siempre se ve dónde se está; es lo que usan la mayoría de apps y las guías de Material (Google) e iOS (Apple), que recomiendan entre 3 y 5 destinos. B esconde todo detrás de un toque extra y el botón queda lejos del pulgar. C sirve para apps de una sola función, no para varias.

**Reglas de la barra:**

1. Entre 3 y 5 botones por rol; el objetivo son 4, con ícono y palabra, para que el área táctil sea grande.
2. La barra lleva solo lo que se usa a diario. Lo ocasional va dentro de otra pantalla.
3. Si un rol necesita más de 5 destinos, el último botón es «Más» y guarda el resto.
4. Cada rol define su propia barra (en el prototipo de su issue). Lo que unas pantallas comparten entre roles se escribe una sola vez (sección 6).

**Primera propuesta para el Residente** (se confirma en #764):

| Botón | Contenido |
| --- | --- |
| Inicio | Reportar SHUT lleno y desempeño del conjunto |
| Avisos | Comunicados y Novedades, como dos pestañas dentro de la pantalla |
| Directorio | Recicladores y puntos de acopio |
| Aprender | Catálogo educativo |

---

## 4. Encabezado y pantalla «Cuenta»

### Encabezado (en todas las pantallas con sesión)

```text
+------------------------------------------+
| Inicio                         (3)  (YH) |
+------------------------------------------+
|                                          |
|  contenido de la pantalla                |
|                                          |
+------------------------------------------+
|  Inicio   Avisos   Directorio   Aprender |
+------------------------------------------+
```

- `(3)` es la **campana**, con un número rojo cuando hay notificaciones sin leer. Abre una pantalla propia con las notificaciones de la persona.
- `(YH)` es la **foto** (o las iniciales si no tiene). Abre «Cuenta». No hay tuerca aparte: dos botones al mismo sitio confunden.
- En la web, las notificaciones son una lista dentro del Inicio y una campana con menú. En móvil queda **solo la campana**, y se quita la lista del Inicio para no repetir.

**Campana y Avisos no son lo mismo:**

| | Qué es | Quién lo genera | Ejemplo |
| --- | --- | --- | --- |
| Avisos (botón de la barra) | Contenido que publica un administrador para todos | Admin de Conjunto o del Sistema | «Corte de agua el sábado» |
| Campana (arriba) | Algo que le pasó a la persona | El sistema | «El reciclador llegó», «Se publicó tu auditoría» |

Tocar una notificación lleva a la pantalla que le corresponde (como hace `rutaDeNotificacion` en la web). El día que se agreguen notificaciones push, tocar una abrirá esa misma pantalla.

### Pantalla «Cuenta»

```text
+------------------------------------------+
| <  Cuenta                                |
+------------------------------------------+
|              (foto grande)               |
|            Nombre Apellido               |
|               Residente            >     |   <- toda esta tarjeta abre el perfil
+------------------------------------------+
|  Cambiar contraseña                  >   |
|  Idioma                      Español >   |
|  Tema                     Automático >   |
|  Soporte técnico                     >   |   <- agregado por #764 (ver su documento)
+------------------------------------------+
|  Cerrar sesión                (en rojo)  |
+------------------------------------------+
```

- La tarjeta de arriba (foto, nombre y rol) **es el botón del perfil**. No hay una fila «Mi perfil» aparte.
- El rol se muestra siempre: ayuda a los administradores a saber con qué cuenta están.
- **Cerrar sesión pide confirmación**, igual que la web («¿Seguro que quieres salir?»). Hoy la app cierra sin preguntar: se corrige.
- **Perfil completo** (pantalla que abre la tarjeta): foto editable, nombre, apellido y teléfono editables; asociación solo para el Reciclador; aceptar o quitar la visibilidad en el directorio; correo, conjunto, unidad y localidad base solo de lectura (como `ProfilePage.tsx` en la web).
- Cambiar contraseña reutiliza lo que ya existe en el cliente.
- **Soporte técnico** (fila agregada al preparar #764): abre el canal para escribirle al equipo de VerdeApp y ver las consultas ya enviadas. Es lo que la web llama «Soporte técnico» o «Novedades enviadas»; es una acción, no una lectura, y por eso va en Cuenta y no en Avisos. Detalle en `docs/gestion-proyecto/prototipos/prototipo-pantallas-residente-movil.md`.

---

## 5. Estados comunes de las pantallas

```text
1. Sin conexión              2. Error del servidor
+----------------------+     +----------------------+
| Avisos          (YH) |     | Avisos          (YH) |
+----------------------+     +----------------------+
| [!] Sin conexión con |     |        /!\           |
|     el servidor      |     |  El servidor falló   |
+----------------------+     |  Intenta de nuevo    |
|  (el contenido sigue |     |  en un momento.      |
|   como estaba)       |     |    [ Reintentar ]    |
+----------------------+     +----------------------+

3. Sin datos                 4. Sesión vencida
+----------------------+     +----------------------+
| Avisos          (YH) |     | Iniciar sesión       |
+----------------------+     +----------------------+
|     (ícono)          |     |  Correo              |
|  Aún no hay avisos   |     |  Contraseña          |
|  Cuando tu conjunto  |     |  Tu sesión venció.   |
|  publique uno, lo    |     |  Entra de nuevo.     |
|  verás aquí.         |     |  [ Entrar ]          |
+----------------------+     +----------------------+
```

| Estado | Cuándo | Qué se ve | Qué puede hacer la persona |
| --- | --- | --- | --- |
| **Sin conexión** | La petición no recibió respuesta | Franja roja **justo debajo del encabezado**, empujando el contenido (no tapando la hora ni la muesca de la cámara). Se quita sola cuando una petición vuelve a funcionar | Seguir viendo lo que ya cargó |
| **Error del servidor** | El servidor respondió con un 5xx | Mensaje claro en el lugar del contenido, sin franja roja | Botón «Reintentar» |
| **Sin permiso** | El servidor respondió 403 | Mensaje de que no tiene acceso a esa pantalla | Volver |
| **Sin datos** | Una lista llega vacía (no es un error) | El ícono dentro de un círculo suave del verde de la app, un título y un mensaje que dice qué irá ahí, sin «Nada por aquí» y **sin botón**. Solo quien puede crear algo ve la pista «+ Nuevo…» (issue #863) | Según la pantalla |
| **Cargando** | Primera carga | Esqueleto con la forma de lo que va a aparecer (tarjeta, fila o gráfica) que late suave cada 1,2 s, y quieto con «Reducir movimiento»; en recargas, el contenido anterior atenuado (issue #863) | Esperar |
| **Sesión vencida** | La renovación del token falló | La app lleva al **login** y ahí aparece el aviso «Tu sesión venció». Ya funciona hoy | Entrar de nuevo |

**Cómo se detecta «sin conexión»:** igual que la web. Cuando una petición no recibe respuesta se muestra la franja; cuando una petición vuelve a funcionar, se quita. No se agrega una librería para leer el estado de la red.

**Reglas de textos:** en español e inglés (`es.json` y `en.json`, mismas claves). Sin «Error:» ni «por favor». Los mensajes que escribe el backend en `detail` llegan en español: solo se muestran cuando no hay un texto propio del cliente.

### Elegir un conjunto (selector de conjunto)

Cuando una persona tiene más de un conjunto y una pantalla muestra **un conjunto a la vez** (Inicio del Reciclador, Agenda y Desempeño del Administrador de Conjunto), elige cuál mira con **una sola regla en toda la app** (issue #775):

- **Una fila** con el nombre del conjunto actual (y una flecha) que, al tocarla, **abre desde abajo una hoja** con la lista de sus conjuntos. Al tocar uno, la hoja se cierra y la pantalla cambia a ese conjunto.
- **Buscador** arriba de la lista **desde 6 conjuntos** (ignora mayúsculas y tildes). Con menos, la hoja es solo la lista.
- **Con un solo conjunto no se muestra nada**: la pantalla escribe el nombre si hace falta.
- Cada opción puede llevar una **marca** pequeña, como el punto de «necesita auditoría» del Reciclador.
- **Siempre una hoja, nunca pestañas ni pastillas:** en el celular los nombres no caben en una línea y el dedo falla en objetivos pequeños. La web decide por el ancho disponible; la app no necesita decidir.
- Ya está construido el componente: `mobile/src/components/SelectorConjunto.tsx` (con sus textos en `es.json` y `en.json` y pruebas de Jest). Todavía ninguna pantalla lo usa; las pantallas indicadas arriba lo ponen cuando se construyan. El Inicio del Administrador de Conjunto no lo usa: muestra la lista de todos sus conjuntos y abre el detalle de uno.
- Las **pastillas de período** del Desempeño (4, 8 o 12 semanas) son otra cosa y no cambian.
- Para el resto de los controles de elección (listas de pocas opciones, buscadores de catálogo) la regla de la web está en `docs/requisitos/restricciones.md` y su razonamiento en `docs/gestion-proyecto/investigaciones/investigacion-selectores-de-la-app.md`.

### Listas largas y paginación

La web pagina con páginas numeradas («Mostrando 1–20 de 240»). En el celular las páginas numeradas no se usan: son incómodas con el pulgar. La regla depende del tipo de lista:

| Tipo de lista | Cómo se maneja |
| --- | --- |
| Feeds e historiales (comunicados, notificaciones, auditorías, soporte, mis novedades) | **Scroll infinito**: al acercarse al final se pide el siguiente bloque y se agrega abajo |
| Directorios grandes (usuarios, puntos de acopio, conjuntos) | **Buscador y filtros fijos arriba** (el servidor filtra), scroll infinito de apoyo, contador y botón para volver arriba; los puntos de acopio pueden agruparse por localidad |
| Listas cortas (conjuntos de un administrador, pestañas) | Sin paginar |

Detalles comunes:

- **Bloques de 20**, pidiendo el siguiente un poco antes de llegar al final (con `FlatList` de React Native y los parámetros `limit` y `offset` que ya traen los endpoints). Mientras carga, una rueda pequeña al final.
- **Al terminar:** «Mostrando 240 de 240». En directorios grandes el contador va visible y hay un botón para volver al inicio de la lista.
- **Si falla** al cargar más, la lista ya vista **se conserva** y abajo aparece «No se pudo cargar más. Reintentar» (con la franja roja si es por falta de conexión).
- **Deslizar hacia abajo desde arriba** recarga la lista desde cero.
- **Al cambiar un filtro o buscar**, la lista se reinicia desde el principio con la silueta de carga.
- **Provisional:** si una lista grande no se maneja bien en la práctica, la alternativa es mostrar «Anterior» y «Siguiente» al final de cada bloque. Se cambia sin tocar el resto.

---

## 6. Estructura de carpetas de rutas

Cada archivo de `mobile/src/app/` es una pantalla. Una carpeta entre paréntesis agrupa sin aparecer en la dirección.

```text
src/app/
  _layout.tsx                  raíz: SesionProvider, franja sin conexión y qué carpeta se activa
  index.tsx                    la dirección «/»: manda a la carpeta del rol
  login.tsx                    solo sin sesión
  residente/                   solo rol 2
    _layout.tsx                barra del Residente
    index.tsx  avisos.tsx  directorio.tsx  aprender.tsx
  reciclador/                  solo rol 3, con su barra
  admin-conjunto/              solo rol 4, con su barra
  admin-sistema/               solo rol 1, con su barra
  (comun)/                     los cuatro roles (el grupo no aparece en la dirección)
    cuenta.tsx  perfil.tsx  cambiar-contrasena.tsx  notificaciones.tsx
    comunicados.tsx  novedades.tsx
```

- **Carpetas de rol sin paréntesis** (`residente/`, no `(residente)/`): con paréntesis las pantallas de dos roles tendrían la misma dirección (por ejemplo `/avisos`) y la app no sabría a cuál abrir. Así cada rol tiene su propia dirección (`/residente/avisos`) y `index.tsx` lleva a cada persona a la suya (issue #786).
- El `_layout.tsx` de la raíz activa solo la carpeta del rol de la persona, con `Stack.Protected` según `role_id` (hoy decide solo entre «con sesión» y «sin sesión»). Un rol no puede abrir las pantallas de otro, porque esas rutas no existen para él.
- **Pantallas comunes:** Cuenta, perfil, cambiar contraseña, notificaciones, comunicados y novedades se escriben una vez. Cada barra de rol apunta a ellas cuando le corresponde. Si una pantalla común necesita variar por rol (por ejemplo, Novedades también la ve el Admin de Conjunto), se resuelve dentro de la pantalla con una condición pequeña.
- **Descartada:** una sola barra con condiciones «si es residente… si es reciclador…» en cada pantalla. Con cuatro roles tan distintos se vuelve difícil de leer y de probar.
- Los textos de los roles ya existen en `roles.*` de `es.json` y `en.json`.

---

## 7. Formato del prototipo de cada pantalla

Todos los prototipos (#764 a #767) usan este formato:

1. **Dibujo en texto** dentro del documento, como los de este archivo y el de la ficha del punto de acopio. Obligatorio: vive en el repositorio, se revisa en el PR y cualquiera lo abre.
2. Bajo el dibujo, una tabla con: **qué datos muestra** (con el tipo de `esquema-api.ts` o «falta en el backend»), **acciones**, **estados** (cuáles de la sección 5 aplican) y **a quién se ve**.
3. Figma y vistas previas en HTML quedan descartadas por ahora: no hay conexión de Claude con Figma, y mantener páginas aparte cuesta más que el texto.

---

## 8. Issues de implementación que nacen de este documento

Cada uno es una tarjeta con su rama. Tamaños orientativos.

| Orden | Issue | Tamaño | Depende de |
| --- | --- | --- | --- |
| 1 | Armazón de navegación: carpetas por rol y común, `Stack.Protected` por `role_id` y barra de pestañas vacía por rol | M | — |
| 2 | Encabezado con campana y foto, y pantalla «Cuenta» con cerrar sesión confirmado | M | 1 |
| 3 | Pantalla de perfil (ver, editar, foto) y cambiar contraseña dentro de «Cuenta» | M | 2 |
| 4 | Estados comunes: franja sin conexión global, error con «Reintentar», sin permiso, vacío y cargando | M | 1 |
| 5 | Pantalla de notificaciones (campana) con navegación a cada tipo | M | 2, 4 |
| 6 | Textos nuevos en `es.json` y `en.json` y pruebas de Jest de lo anterior | se reparte | cada uno |

Las pantallas propias de cada rol (comunicados, novedades, directorio, etc.) nacen de #764 a #767, no de aquí.

---

## 9. Documentación que cambia en esta misma rama

- `docs/requisitos/RNFs/RNF-003 — Usabilidad y Adaptabilidad.md` (RNF-003.4): la frase «atiende primero a Residente y Reciclador; los administradores llegan después» pasa a decir que los **cuatro roles** tendrán pantallas, con ese orden de construcción.
- `CLAUDE.md`, sección de la app móvil: el «Alcance inicial» se aclara igual, y se agrega un resumen de la navegación decidida con enlace a este documento.

---

## 10. Decisiones tomadas (resumen)

1. Barra de pestañas abajo, 4 botones (máximo 5).
2. Arriba siempre: campana (notificaciones personales) y foto (abre «Cuenta»). Sin tuerca.
3. «Cuenta»: tarjeta de perfil que abre el perfil, cambiar contraseña, idioma, tema y cerrar sesión en rojo con confirmación.
4. Errores: franja roja bajo el encabezado, «Reintentar», vacío amable, sesión vencida en el login.
5. Carpetas: una por rol y una común; Comunicados y Novedades en la común.
6. Listas largas: scroll infinito en feeds e historiales; buscador y filtros primero en directorios grandes (sección 5, «Listas largas y paginación»).
7. Prototipos en texto; los issues de implementación se escriben a partir de estos documentos.
