# Informe semanal — Semana 06

| Campo | Valor |
|---|---|
| **Scrum Master** | Yilmer Hernández Camargo (@Yilmerher12) |
| **Fechas** | 24/11/2026 al 30/11/2026 |
| **Presentado al profesor** | Por confirmar |

## Resumen de la semana

La semana 6 del bootcamp de testing («Integración con BD») quedó con pruebas en los cuatro ángulos del reto: BD con restricciones y orden de los puntos de acopio contra PostgreSQL real (#722), API del registro de usuarios contra la BD real (#717), Front con los handlers de MSW alineados con las respuestas reales del backend (#712) y E2E que crean su propio Residente y verifican el correo en Mailpit (#723). Los PR #712, #717 y #722 se integraron el 30/11/2026; el #723 tiene el Approve de Juan Carlos y el CI en verde, y está pendiente de integrar.

Lo más importante a tener en cuenta: la tarjeta #701 (E2E) no la hizo su responsable, José, por temas de trabajo; la entregó Yilmer en el PR #723, igual que pasó con la #661 en la semana 5. Además, el PR #697 reconstruyó la BD de pruebas con las migraciones de Alembic y destapó un defecto real (una columna sin valor por defecto) que se corrigió con una migración nueva.

## Trabajo por integrante

### Yilmer Hernández Camargo (@Yilmerher12)

| Campo | Detalle |
|---|---|
| **Tarjeta o HU** | #700 — Pruebas del cliente HTTP: comparar las respuestas inventadas con las del backend real (capa Front). Tipo: `tests`. Además #701, entregada en lugar de José |
| **Rama y PR** | `test/semana-06-front-handlers-auth` — #712; `test/semana-06-e2e` — #723 (de la #701) |
| **Resultado** | Terminada (#700); la #701 está pendiente de integrar |

- **Exploración:** el reto de la semana era la BD y su capa era Front, así que al principio no entendía cómo aplicarlo. Descubrió que el frontend tiene una capa (`fe/src/api/auth.ts`) que se comunica con la API, es decir, con las operaciones del backend, y que los handlers de MSW son el doble de red de esa capa. Los handlers de la semana 5 respondían un `200 "ok"` genérico en casi todos los casos, y decidió compararlos con el backend real.
- **Desarrollo:** no se modificó código de la aplicación; solo se tocó un archivo de pruebas. Levantó el backend sobre `verde_db_test` y mandó unas 48 peticiones con `curl` y desde `/docs` a las 10 funciones de `auth.ts`. Los tokens de `verify-email` y `reset-password` los sacó de Mailpit.
- **Testing:** corrigió 10 handlers para que respondan lo mismo que el backend real (por ejemplo, el registro responde 201 y no 200, y `updateLocale` devuelve el usuario completo de 7 campos). Agregó 4 pruebas de casos de error reales (login con clave incorrecta 401, con cuenta sin verificar 403, registro con contraseña débil 422 y `getMe` sin sesión 401). 2 mutantes, cada uno detectado.
- **Archivos que tocó:** `fe/src/__tests__/api/auth.msw.test.ts` (#712) y `e2e/tests/registro-residente.spec.js`, `README.md` y `docs/matriz-rotacion.md` (#723).
- **Dificultades:**
  - Entender cómo cumplir el objetivo de la semana (BD) desde su capa (Front). Lo resolvió al ver que la forma de acercarse a la BD real, desde el frontend, es que las respuestas de los dobles coincidan con las del backend sobre la BD de pruebas.
  - Cada caso debía responder con los datos reales de su caso y no con una respuesta genérica; eso obligó a corregir los handlers de la semana 5.
  - Hallazgos que no se corrigieron por estar fuera del alcance: el backend repite la contraseña en el 422 del registro (`"input"`), y el límite de peticiones (429) responde sin `detail`. Quedan para issues aparte.
- **Cómo se sintió:** reportó unas 6 horas de las 10 de la semana, entre teoría, práctica y aplicación. Según su comentario, la semana lo estresó porque percibió poco interés de parte del equipo en el proyecto, incluso sin carga de clases. Dijo que eso le quita la confianza para repartir más tareas (por ejemplo, escalar la app a móvil) e incluso para contarles lo que hace.
- **Revisión e integración:** el #712 lo revisó Yordan (capa BD) y se integró el 30/11/2026.

### Yordan Castro Guerrero (@yordancastrog7-pixel)

| Campo | Detalle |
|---|---|
| **Tarjeta o HU** | #698 — Pruebas de BD: consultas y restricciones de los puntos de acopio contra la BD real. Tipo: `tests` |
| **Rama y PR** | `test/semana-06-bd` — #722 |
| **Resultado** | Terminada |

- **Exploración:** escogió la tabla `puntos_acopios`.
- **Desarrollo:** no se modificó código de la aplicación; solo se agregaron pruebas.
- **Testing:** 8 pruebas de integración contra PostgreSQL real: longitud máxima de `nombre`, `direccion` y `telefono_contacto`, campos obligatorios, `numero_resolucion` único, llave foránea de `id_localidad` y orden de `listar_todos`. 1 mutante documentado (quitar el `ORDER BY`), detectado por su prueba. Revisó el #712 corriéndolo y rompiendo el código a propósito.
- **Archivos que tocó:** `be/app/tests/test_puntos_acopio_restricciones_bd.py`.
- **Dificultades:** entender cómo se prueba contra la base de datos real sin ensuciarla, porque al principio no sabía que cada prueba se deshace sola al terminar (transacción con rollback). Abrió el PR hacia `main` por error y lo corrigió a `develop` a tiempo.
- **Cómo se sintió:** la carga fue manejable y la semana fue más tranquila porque ya no era Scrum Master. Según su comentario, lo que más aprendió es que la base de datos real rechaza cosas que un doble no rechaza (un texto de un carácter de más, un número de resolución repetido, una localidad que no existe), y que PostgreSQL siempre da error mientras que MySQL en modo no estricto recortaría el texto sin avisar. Reportó unas 3 horas de las 10 de la semana. Dijo que se apoyó en la IA para escribir las pruebas y entender qué hace cada una, y que ahora se prepara para poder explicarlas él mismo.
- **Revisión e integración:** se integró el 30/11/2026.

### Juan Carlos Barajas (@Juanbarajas90)

| Campo | Detalle |
|---|---|
| **Tarjeta o HU** | #699 — Pruebas de API contra la BD real: registro de usuarios y respuestas ante restricciones. Tipo: `tests` |
| **Rama y PR** | `test/semana-06-api-registro` — #717 |
| **Resultado** | Terminada |

- **Exploración:** escogió el registro de usuarios. Encontró que el issue esperaba un 409 con el correo repetido, pero el sistema responde 201 por diseño (issue #373), y las pruebas verifican lo que de verdad hace el sistema.
- **Desarrollo:** corrigió una línea de `schemas/user.py`: 100 letras `ß` en el nombre daban un 500, porque al pasar a mayúsculas el texto crece y la BD lo rechazaba. Se agregó su prueba unitaria.
- **Testing:** 10 pruebas de API en `be/app/tests/test_registro_bd.py`: caso feliz verificado en la BD, límites de nombre y apellidos, nombre que crece al pasar a mayúsculas, pruebas del valor límite y una carrera real con dos hilos. 2 mutantes; la primera versión de la prueba de la carrera no detectaba el suyo y se corrigió con una barrera que obliga a los dos hilos a pasar el pre-chequeo antes de insertar.
- **Archivos que tocó:** `be/app/tests/test_registro_bd.py` y `be/app/schemas/user.py`.
- **Dificultades:** las primeras corridas de la suite completa fallaron una prueba cada una, distintas y que pasaban solas; coincidieron con el equipo dormido durante la corrida. Con el equipo despierto pasó completa. Dejó un posible hallazgo sin verificar: `asociacion` del reciclador también se guarda con `.upper()` y podría superar la columna con letras como `ﬃ`.
- **Cómo se sintió:** según su comentario, se sintió más cómodo esta semana. Descubrió que un símbolo dentro de los caracteres puede duplicar su número al pasar a mayúsculas, y que eso puede afectar las pruebas de cualquier tipo de registro. Reportó unas 6 horas de las 10 de la semana.
- **Revisión e integración:** se integró el 30/11/2026. Además aprobó el #723.

### José Guerrero (@josperaes-dotcom)

| Campo | Detalle |
|---|---|
| **Tarjeta o HU** | #701 — Pruebas E2E que crean sus propios datos y pasan sobre la BD de pruebas. Tipo: `tests` |
| **Rama y PR** | `test/semana-06-e2e` — #723. Entregada por Yilmer |
| **Resultado** | Terminada por otro integrante (PR pendiente de integrar) |

- **Exploración, desarrollo, testing y archivos:** el trabajo de la tarjeta lo hizo Yilmer, con el acuerdo de José, porque este no pudo hacerlo por temas de trabajo. Ver el trabajo de Yilmer: 2 pruebas E2E nuevas (`e2e/tests/registro-residente.spec.js`) que registran un Residente con correo único, verifican el correo con el enlace que llega a Mailpit e inician sesión hasta ver el panel del Residente. La suite pasó dos veces seguidas y también con la BD de pruebas recreada vacía, y un mutante hizo fallar la prueba de login.
- **Dificultades:** según su comentario, estuvo algo perdido esta semana porque hay conceptos de la base de datos y de cómo se hacen estas pruebas que todavía no domina bien. Le costó entender qué pasaba por debajo cuando fallaba una prueba o por qué la base de datos rechazaba ciertos datos.
- **Cómo se sintió:** según su comentario, ha tenido que ir despacio, apoyándose en buscar ejemplos y en la IA para entender qué hace cada parte. No dejó comentario de cierre en el issue #701.
- **Revisión e integración:** el #723 tiene el Approve de Juan Carlos y el CI en verde. Está pendiente de integrar.

## Otras actividades del Scrum Master

Trabajo de la semana que no es del reto de testing. Cada punto lleva su fecha real.

- **Coordinación (24/11):** creó y asignó los issues #698 a #701 y asignó las capas en la matriz de rotación (#702). Como no hubo clase y prefirió no hacer videollamada, avisó por chat y el equipo confirmó.
- **BD de pruebas (#697, 24/11):** antes la BD de pruebas vivía dentro del mismo contenedor que la de desarrollo, y un `down -v` la borraba sin que nada la recreara. Ahora tiene su propio contenedor (`verde_db_test`, puerto 5434, sin volumen), se arma con las mismas migraciones de Alembic que la BD real y `pytest` se detiene si el nombre de la BD no contiene `_test`. Al armarla así, 60 pruebas fallaron porque la columna `recicladores_conjuntos.fecha_autorizacion` no tenía `DEFAULT now()` en la migración, y el `create_all()` anterior lo ocultaba. Se corrigió con la migración nueva `cb3fe0a910f3`.
- **Contenido educativo (24/11 al 26/11, #694, #704, #708, #709, #710):** propuesta de ampliarlo a 8 categorías y 33 módulos con fuentes, y rediseño de «Aprende a reciclar» con lista de categorías, una página por lección y progreso real. Hubo malentendidos al inicio por falta de claridad al comunicarlo; se aclaró en clase y el grupo lo aceptó. Es un prototipo.
- **Paleta de colores (25/11):** investigación y decisiones por rol en las ramas `docs/investigacion-paleta-colores` y `feat/aplicar-paleta-colores`. Sin fusionar; todavía no se presentó al equipo, se presentará después de la presentación del proyecto.
- **Documentos de estudio (#711, 27/11):** serie de documentos de estudio del proyecto con un generador de PDF.
- **Mantenimiento y móvil (30/11):** Prettier en todo `fe/src` y revisión en el CI (#719), carpeta `mobile/` y documentación de la app móvil en `CLAUDE.md` (#720) y alerta de picomatch retirada (#721). Rama `feat/login-tokens-en-cuerpo-para-mobile` abierta, sin PR todavía.
- **UAESP (trabajo previo, no reportado antes):** el 13/11 se registró la respuesta de la UAESP sobre el inventario de ECA (#667) y el 16/11 se importó ese inventario con una migración de las tablas de puntos de acopio (#668, #675), que llegó a `main` el 23/11 (#690 y #691). El 16/11 también se radicó una petición nueva con preguntas sobre el inventario. Esto ocurrió antes de la semana 6 y se anota aquí porque no estaba en ningún informe.

## Tarjetas bloqueadas

Ninguna. La #701 está terminada y pendiente de integrar el PR #723.

## Cobertura al cierre de la semana

| Capa | Cobertura de líneas | Umbral configurado | Piso del bootcamp |
|---|---|---|---|
| Backend | 97.56 % (30/11/2026, 1086 pruebas en verde, medido en el equipo local) | `fail_under` = 97 (sin cambio) | Por confirmar con el reto de la semana |
| Frontend | 89.96 % de líneas; sentencias 88.36, ramas 85.03 y funciones 84.23 (30/11/2026, 1181 pruebas en verde, medido en el equipo local) | 89 / 88 / 84 / 83 (sin cambio) | Por confirmar con el reto de la semana |

## Para la próxima semana

- Semana 7 del bootcamp: las capas se asignan en la matriz; el Scrum Master de la semana siguiente lo decide el grupo según la rotación.
- Integrar el #723 y cerrar el issue #701.
- Issues aparte, sin abrir todavía: el backend repite la contraseña en el 422 del registro, la pantalla de login muestra «Request failed with status code 500» ante un 500 real, y la posible falla de `asociacion` al pasar a mayúsculas.
- Rama móvil (`feat/login-tokens-en-cuerpo-para-mobile`) y presentación de la paleta de colores.
- Riesgos o dudas para consultarle al profesor:
  - Dos semanas seguidas una tarjeta la entrega otro integrante (#661 y #701), y no hay forma de evaluar el aporte individual de su responsable.
  - Cuál es el piso de cobertura del bootcamp para la semana 6.
