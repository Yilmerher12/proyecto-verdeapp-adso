# RNF-001 — Seguridad de la Información

---

## Identificación

| Campo             | Valor                                                  |
| ----------------- | ------------------------------------------------------ |
| **ID** | RNF-001                                                |
| **Nombre** | Seguridad de la Información                            |
| **Categoría** | Seguridad                                              |
| **Prioridad** | Crítica                                                |
| **Estado** | Implementado                                        |

---

## Requisitos

### RNF-001.1 — Hashing de contraseñas
Las contraseñas de los usuarios deben encriptarse en la base de datos utilizando estrictamente el algoritmo de hashing **bcrypt**. Nunca se almacenan en texto plano ni se incluyen en respuestas de la API.

### RNF-001.2 — Tokens JWT
La autenticación debe basarse en tokens JWT (JSON Web Tokens) firmados con algoritmo **HS256**:
- **Access token**: duración de 15 minutos.
- **Refresh token**: duración de 7 días. Cada vez que se usa entrega uno nuevo con otros 7 días (rotación, issue #308).
- **Renovación automática (issue #319)**: cuando el access token vence, el frontend (`fe/src/api/axios.ts`) llama solo a `POST /auth/refresh` y repite la petición que había fallado, sin que el usuario note nada. La sesión solo termina si pasan más de 7 días sin usar la app, si se cierra sesión o si la contraseña cambia en otro dispositivo. Si varias peticiones fallan a la vez, se hace una sola renovación compartida (cada refresh token sirve una sola vez).
- **Uso único garantizado por la BD (issue #359)**: al renovar, el backend revisa y revoca el refresh token en un solo paso (`INSERT ... ON CONFLICT DO NOTHING` sobre `tokens_revocados`, función `revocar_jti` de `be/app/services/auth_service.py`). Si llegan dos `/auth/refresh` con el mismo token al mismo tiempo, solo uno recibe tokens nuevos y el otro recibe 401. Para que dos pestañas abiertas no se choquen, el frontend renueva de a una pestaña a la vez con `navigator.locks`: la segunda espera y renueva con la cookie nueva que dejó la primera.
- **Campos obligatorios (issue #359)**: `decode_token` (`be/app/utils/security.py`) rechaza cualquier token sin `exp`, `type` o `jti`, o con un `jti` que no sea un UUID válido. Esos casos responden 401, nunca 500.
- La clave secreta debe tener mínimo 32 caracteres y almacenarse en variable de entorno.

> **Nota (2026-08-28)**: la duración real del `access_token` es de **15 minutos**, no 60 como decía antes este documento — un valor más estricto, no un incumplimiento. (Corregido arriba el 2026-09-24; `be/.env.example` también decía 60 y se alineó a 15.) El resto (HS256, refresh de 7 días, `SECRET_KEY` con mínimo de 32 caracteres validado al arrancar) coincide exactamente con `be/app/config.py`.

### RNF-001.3 — Prevención de enumeración de usuarios
Los mensajes de error en endpoints de autenticación deben ser genéricos:
- En login: "Credenciales incorrectas" (sin distinguir si el email existe).

> **Nota (2026-10-05, issue #373 — hallazgos CN-026, CN-027 y CN-031)**:
> - **Login**: la cuenta bloqueada por intentos fallidos responde el mismo 401 que una contraseña incorrecta o un correo inexistente: *"Credenciales incorrectas. Si fallaste varias veces, espera 15 minutos e intenta de nuevo."* Antes era un 403 con su propio mensaje, y eso revelaba que el correo existía. Los mensajes de "cuenta no verificada" y "cuenta desactivada" (403) se mantienen: solo aparecen después de acertar la contraseña, así que no revelan nada a quien no la conoce.
> - **Registro**: `/register` responde siempre `201 {"message": "Registro recibido. Revisa tu correo para activar tu cuenta."}`, se haya creado la cuenta o el correo ya tuviera una. En el segundo caso no se crea nada y al dueño le llega un correo de aviso. Las validaciones del conjunto y del código de acceso corren antes de mirar el correo, para que tampoco se pueda distinguir por ellas.
> - **Tiempos de respuesta**: los correos de registro y de recuperación de contraseña salen con `BackgroundTasks`, después de responder, y el hash bcrypt de la contraseña se calcula en los dos caminos del registro. Así la respuesta tarda lo mismo exista o no el correo.
> - **Tokens de un solo uso**: verificar correo, recuperar contraseña e invitación de Admin de Conjunto se guardan en la BD como `sha256` (función `hash_token` de `be/app/utils/security.py`); el correo lleva el token original. La migración `e6f7a8b9c0d1` convirtió los tokens que ya existían.

### RNF-001.4 — Validación de entradas
Todas las entradas del usuario deben validarse tanto en el frontend como en el backend:
- Frontend: validación con lógica React/TypeScript antes de enviar.
- Backend: validación con esquemas Pydantic en FastAPI para restringir campos no permitidos.

### RNF-001.5 — Protección contra inyección SQL
El sistema debe usar el ORM **SQLAlchemy** para todas las consultas a la base de datos PostgreSQL. No se permite SQL crudo sin parametrizar.

### RNF-001.6 — CORS (Cross-Origin Resource Sharing)
- En desarrollo: permitir únicamente el puerto local de Vite (ej. `http://localhost:5173`).
- En producción: configurar los orígenes específicos del dominio de la aplicación; nunca usar `*`.

### RNF-001.7 — Variables de entorno
Toda información sensible (claves secretas, credenciales de BD) debe almacenarse en archivos `.env` o `application.properties` no versionados en GitHub.

### RNF-001.8 — Controles agregados en la auditoría OWASP (2026-08-28)

Una auditoría completa contra el OWASP Top 10 (documentada en `docs/conceptos/owasp-top-10.md`) encontró y corrigió 3 controles que faltaban, no cubiertos por los puntos 001.1-001.7 de arriba:

- **Rate limiting realmente conectado**: existía el límite de intentos de login/registro (`slowapi`) pero nunca se había registrado con FastAPI — superarlo no daba una respuesta 429 real. Corregido y verificado contra el servidor real.
  - **Issue #310 (hallazgo CN-013 del informe Cyber Neo)**: el límite solo cubría `/register` (5/min), `/login` (10/min) y `/forgot-password` (5/min). Se agregó a `/change-password`, `/reset-password`, `/verify-email` y `/admin-conjunto/aceptar` (5/min; sin límite permitían adivinar la contraseña actual o probar tokens al azar), y a `/refresh` y `/uploads/adjunto` (30/min). Pendiente para un despliegue real (issue #317): guardar los contadores en Redis y correr uvicorn con `--proxy-headers`; hoy viven en memoria y detrás de un proxy todos los usuarios compartirían la IP del proxy.
  - **Issue #395 (hallazgos CN-046 y CN-059)**: el límite de `/uploads/adjunto` cuenta por IP, y Residente y Reciclador se registran solos, así que varias cuentas podían llenar el disco. Se agregó una cuota por usuario contada en la tabla `archivos_subidos` (Residente y Reciclador: 3 por minuto y 5 por día; administradores: 30 y 30; 429 al pasarse), que además guarda de quién es cada archivo; un tope de 25 millones de píxeles por imagen (400, antes un 500 con imágenes muy grandes); y el comando manual `app/limpiar_adjuntos.py` que borra los adjuntos sin uso de más de 24 horas.
  - **Issue #403, parte 1 (hallazgos CN-061 y CN-058)**: las tablas `tokens_revocados`, `email_verification_tokens`, `password_reset_tokens` e `invitaciones_admin_conjunto` nunca se purgaban; ahora el comando manual `app/purgar_tokens.py` borra lo vencido (los enlaces con 7 días de gracia, para que un correo viejo siga diciendo "ha expirado"). El correo del formulario de contacto avisa que la dirección de respuesta no está verificada, y el mensaje del login de una cuenta sin verificar ya no nombra a Mailpit.
  - **Issue #403, parte 2 (hallazgo CN-063)**: (1) todo lo que sale de `/uploads` lleva `Content-Security-Policy: default-src 'none'; sandbox`, y los `.pdf`, `.docx` y `.xlsx` además `Content-Disposition: attachment`: se descargan en vez de abrirse en la pestaña, así su contenido no corre con la dirección del backend ni con la sesión de quien lo abre. (2) La cookie `refresh_token` pasa a `Path=/api/v1/auth`, así solo viaja a `/auth/refresh` y `/auth/logout`; al iniciar y cerrar sesión el backend también borra la cookie vieja de ruta `/` para que no queden dos con el mismo nombre. (3) El access token y el refresh token ya no llevan nombre ni apellidos (el contenido de un JWT no está cifrado); el frontend los obtiene de `GET /users/me`, nunca lee el token. (4) `GET /geography/conjuntos/todos` pasó a ser solo del Admin Sistema (lo usan 4 pantallas suyas), el `search` de los tres endpoints de conjuntos mide máximo 255 caracteres, y el buscador público del registro (`/geography/conjuntos/{id_localidad}`) tiene un límite de 120 peticiones por minuto por IP.
- **Cabeceras de seguridad HTTP**: no existía ninguna (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). Agregadas a toda respuesta.
- **Mitigación de ataque de temporización en el login**: corregido con un hash señuelo (`DUMMY_PASSWORD_HASH`) para que "usuario no existe" y "contraseña incorrecta" tarden lo mismo.
- **Registro de auditoría de seguridad**: no existía ningún log de eventos de seguridad (logins fallidos, cambios de contraseña). Se creó `be/app/utils/audit_log.py` y se conectó en login y cambio de contraseña. Issue #309: hasta entonces esos eventos se descartaban en silencio porque el logging de Python nunca se configuraba; ahora salen en la consola de uvicorn (`basicConfig` en `main.py`), también se registran los accesos denegados por rol, y los enlaces con token de los correos ya no se escriben en el log fuera de desarrollo. Issue #376 (CN-012): también se registran las acciones de administración (activar/desactivar cuentas, invitar Admins de Conjunto y Recicladores, revocar Recicladores, resolver solicitudes, asignar conjuntos, regenerar el código de acceso y eliminar definitivamente un punto de acopio) con `log_accion_admin`: quién, qué acción y sobre qué, nunca contraseñas, tokens, el código de acceso ni los motivos escritos a mano. Detalle en `docs/conceptos/owasp-top-10.md` (A09).

> Ver `docs/requisitos/RFs/RF-001_validar_usuario.md` — el límite de intentos por CORREO específico (15 min de bloqueo) ya se implementó también (columnas `intentos_fallidos`/`bloqueado_hasta` en `usuarios`); el rate limiting de este punto es por dirección IP, un control distinto y complementario.

### RNF-001.9 — Cookies httpOnly para los tokens de sesión

Se evaluó (issue #115 del tablero) cambiar dónde vive el `access_token`/`refresh_token`: antes vivían en `sessionStorage` del navegador y se enviaban manualmente en el header `Authorization` en cada petición. La alternativa evaluada era guardarlos en una cookie marcada `httpOnly`, que JavaScript no puede leer bajo ninguna circunstancia.

**Decisión original (2026-08-28): no se implementa por ahora.** En ese momento se consideró un cambio de arquitectura, no una corrección de un hueco existente — no había ningún bug ni vulnerabilidad activa detrás de esa evaluación, y con la fecha de entrega cerca (2026-09-03) se priorizó no introducir un cambio grande y riesgoso en el flujo de login que ya funcionaba y estaba bien probado.

**Actualización (2026-09-09): implementado.** Con la entrega ya hecha y tiempo dedicado para hacerlo bien, se retomó esta evaluación y se migró de verdad. El trade-off que motivó posponerlo (cambiar un riesgo por otro) se resolvió así:

- **Como estaba antes** (token en `sessionStorage`): si algún día existiera una vulnerabilidad XSS (inyección de JavaScript malicioso) en el frontend, ese script podría leer el token directamente de `sessionStorage` y robarlo. A cambio, el sistema quedaba naturalmente protegido contra CSRF (Cross-Site Request Forgery), porque el header `Authorization` nunca se manda solo — un sitio externo no puede forzar al navegador a adjuntarlo.
- **Ahora, con cookie `httpOnly`**: un script malicioso ya no puede leer el token bajo ninguna circunstancia (cierra el riesgo de XSS de raíz). Para no abrir la puerta a CSRF a cambio, las cookies se marcan `SameSite=Strict` — el navegador nunca las manda en una petición que se origine desde otro sitio — combinado con la lista explícita de orígenes que ya exige CORS (`be/app/main.py`, `allow_credentials=True` solo para esos orígenes). Se decidió **no** agregar además un token CSRF aparte: para el tamaño y el caso de uso real de VerdeApp, `SameSite=Strict` más el CORS ya restringido se consideró suficiente, y agregar una segunda capa hubiera sido una migración todavía más invasiva sin un riesgo concreto que la justificara.
- La cookie `Secure` (solo viaja por HTTPS) se apaga únicamente en desarrollo (`ENVIRONMENT=development`; cualquier otro entorno la lleva) — en desarrollo local, donde no hay HTTPS, dejarla activada siempre habría roto el login en las máquinas del equipo.
- El backend sigue aceptando el header `Authorization: Bearer <token>` como vía alterna (pruebas automáticas de `be/app/tests/`, Swagger, Postman) — pero el frontend real de VerdeApp ya no lo usa para nada; solo depende de la cookie.
- **Marca de sesión en `localStorage` (2026-09-30):** como el frontend no puede leer las cookies, guarda una marca sin valor secreto (`verdeapp:sesion-activa` = un código aleatorio distinto en cada login, en `fe/src/lib/sesionActiva.ts`) para saber si vale la pena preguntarle al backend quién es el usuario al abrir la app. Antes vivía en `sessionStorage`, que es de cada pestaña: una pestaña nueva no la veía y mandaba al login aunque las cookies (compartidas y de 7 días) siguieran sirviendo. Ahora vive en `localStorage`, que comparten todas las pestañas y que sobrevive a cerrar el navegador — la sesión dura lo que dicen las cookies (RNF-001.2), no lo que dure la ventana. Cerrar sesión en una pestaña cierra las demás: escuchan el evento `storage` del navegador y quedan sin usuario. Iniciar sesión en una pestaña (con otra cuenta) también se propaga: como la marca vale un código nuevo en cada login, el navegador siempre avisa a las demás, que le piden `GET /users/me` al backend y pasan a mostrar la cuenta nueva (issue #404, CN-064). La marca no es un token, así que tenerla en `localStorage` no agrega riesgo de XSS.
- **Issue #311 (2026-09-23):** `POST /admin-conjunto/aceptar` era el único endpoint que todavía devolvía `access_token`/`refresh_token` en el cuerpo JSON (hallazgo CN-028 del informe Cyber Neo). Como el frontend nunca los usaba (la pantalla manda a iniciar sesión), se quitaron: ahora responde solo un mensaje. Ningún endpoint entrega tokens fuera de las cookies httpOnly, salvo la excepción de la app móvil del punto siguiente.
- **Excepción para la app móvil (2026-12-01):** una app nativa no tiene cookies automáticas, así que no podría guardar ninguna sesión. `POST /auth/login`, `POST /auth/refresh` y `POST /auth/change-password` devuelven además `access_token`, `refresh_token` y `token_type` en el cuerpo, **solo** si la petición trae la cabecera `X-Client: mobile` (la agrega la app; el navegador nunca la manda). La app los guarda en `expo-secure-store` (almacenamiento cifrado del teléfono) y los adjunta con `Authorization: Bearer`. Sin la cabecera, las dos rutas responden como antes y la web no cambia. En ese modo, `refresh` **ignora la cookie** y solo acepta el token del cuerpo: si la leyera, un script malicioso (XSS) podría llamar a `refresh`, dejar que el navegador adjunte la cookie y leer los tokens de la respuesta, y `httpOnly` dejaría de proteger. En `change-password` los tokens nuevos permiten que quien cambió la contraseña conserve su sesión (las demás se cierran, como en la web); el endpoint sigue exigiendo la contraseña actual, que un script malicioso no conoce.

**Archivos tocados**: `be/app/routers/auth.py` (`_fijar_cookies_de_sesion`/`_borrar_cookies_de_sesion`; `_es_cliente_movil` para la excepción de la app), `be/app/dependencies.py` (`get_current_user` lee la cookie primero), `fe/src/api/axios.ts` (`withCredentials: true`, se quitó el interceptor que pegaba el token a mano), `fe/src/context/AuthContext.tsx` (ya no guarda el token, solo una banderita sin valor secreto para saber si hubo sesión).