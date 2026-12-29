# HU-005 — Residente consulta el catálogo educativo

<!--
  ¿Qué? Historia de usuario para que el residente lea contenido educativo sobre reciclaje.
  ¿Para qué? Ayudarlo a separar mejor los residuos desde la fuente.
  ¿Impacto? Mejora la calidad de la separación, lo que beneficia a todo el ciclo de reciclaje.
-->

---

## Identificación

| Campo             | Valor                                |
| ------------------ | ------------------------------------ |
| **ID**             | HU-005                                |
| **Título**         | Residente consulta el catálogo educativo |
| **Módulo**         | Educación                             |
| **Prioridad**      | Media                                  |
| **Estado**         | Implementada                           |
| **RF asociados**   | RQF-004                               |

---

## Historia

**Como** residente,
**quiero** ver una lista de módulos educativos sobre cómo separar los residuos,
**para** aprender a reciclar correctamente.

---

## Criterios de aceptación

### CA-005.1 — Lista de módulos

- **Dado que** entro a la sección "Educación",
- **cuando** la página carga,
- **entonces** debo ver, de arriba abajo: el título con la ayuda «¿Cómo funciona?» y el buscador; el aviso de la semana y «Tu avance»; y una tarjeta por categoría con su portada (o una genérica), su frase, su nombre y cuánto llevo (issue #961).

### CA-005.2 — Abrir un módulo

- **Dado que** estoy viendo la lista de módulos,
- **cuando** selecciono uno,
- **entonces** debo ver la lista de lecciones de esa categoría, en su orden de lectura, cada una con su número, su título, la miniatura de su video (o un ícono) y su estado: «Visto», «Sigue por aquí» o «Toca repasar». Arriba veo la cabecera de la categoría (frase, «N lecciones · M vistas», la barra de avance y el botón «Empezar» o «Continuar», o «Categoría completa»). Entrar a la categoría no marca nada como visto (issue #705).

**Y al abrir una lección** veo su propia página: un enlace «‹ categoría», el título, el video y la lección en una sola tarjeta (con video, el texto queda plegado en «Leer la explicación completa»; sin video, abierto), el botón de la guía oficial y la fuente. Si tiene quiz, al final de la misma tarjeta sale «4 preguntas. Apruebas con las 4.» y el botón «Hacer el quiz» (issue #961). Abajo, «Anterior / Siguiente» dentro de la categoría; en la primera y la última, el lado que falta lleva a «Todas las lecciones». Abrirla no la marca como vista (issue #960). Si el módulo tiene resumen, sale como lista «En resumen» antes de la explicación. Si el módulo tiene imágenes subidas por el Administrador, se ven dentro de su sección; una imagen que no sea de VerdeApp nunca se muestra. Si la lección ya no existe, se avisa con un botón al catálogo.

### CA-005.3 — Solo lectura

- **Dado que** soy residente,
- **cuando** navego por el catálogo educativo,
- **entonces** no debo ver ninguna opción para crear, editar o eliminar contenido — solo para leerlo.

### CA-005.4 — Catálogo vacío

- **Dado que** todavía no hay módulos educativos publicados,
- **cuando** entro a la sección "Educación",
- **entonces** debo ver un mensaje indicando que aún no hay contenido disponible, en vez de una lista vacía sin explicación.

### CA-005.5 — Aviso de la semana

- **Dado que** entro a "Aprende a reciclar",
- **cuando** la página carga,
- **entonces** veo siempre un aviso según la última auditoría de mi conjunto: verde si salió Bueno; ámbar «Toca repasar», con el botón «Repasar», si salió Regular o Malo; y, si no hay auditorías, lo dice. Salen como «Toca repasar» las lecciones que el Reciclador marcó o, si no marcó, todas las de la categoría. Cada una deja de salir al aprobar su quiz otra vez, y al aprobarlas todas el aviso queda en verde «Repasaste lo pendiente» (issue #962). Una lección sin quiz no se puede aprobar: su aviso solo se quita con una auditoría nueva. Si la consulta falla, el resto del catálogo se ve igual.

### CA-005.6 — Lecciones vistas y avance

- **Dado que** respondo el quiz de una lección,
- **cuando** envío las respuestas,
- **entonces** si acierto las 4 preguntas la lección queda marcada como vista para mí en el servidor (se mantiene si cambio de equipo o de navegador). Abrirla ya no la marca (issue #960).
- **Y** el catálogo dice "N de M lecciones vistas" con una barra de progreso, y cada categoría dice cuánto llevo.
- **Y** un módulo sin quiz no cuenta en el avance ni se propone como el siguiente, porque no se puede aprobar (issue #961).
- **Y** si no se puede consultar o guardar lo visto, las páginas se ven igual, sin la marca y sin mensaje de error.
- Solo un Residente tiene lecciones vistas: los demás roles reciben 403 en esos endpoints. Cada Residente ve únicamente las suyas.

**En la app móvil (issue #963).** El Residente hace lo mismo desde la pestaña «Aprender»: buscar, leer, ver el video dentro de la pantalla y responder el quiz a pantalla completa.

**Volver en el quiz (issue #963, web y app).** «Anterior» conserva la respuesta elegida, y salir con respuestas sin enviar pide confirmación.

**El quiz (issue #961, web).** Se abre en su propia página, sin video ni texto a la vista, con una pregunta a la vez y «Salir del quiz». «Siguiente» y «Ver resultado» están apagados hasta elegir una opción. El resultado muestra la nota en un anillo, con color y título según los aciertos, sin decir cuál era la respuesta correcta:

| Aciertos | Color | Título |
| --- | --- | --- |
| 0 o 1 | Rojo | Todavía no |
| 2 | Ámbar | Vas por la mitad |
| 3 | Verde claro | ¡Casi! |
| 4 | Verde | ¡Aprobaste! |

Si no aprueba: «Intentar otra vez», «Repasar la lección» (abre la explicación en la primera parte que falló) y una línea con las partes falladas. Si aprueba: confeti, «Siguiente lección» (o «Volver a la categoría») y «Volver a practicar». Con «Reducir movimiento» no hay animaciones.

### CA-005.7 — Buscar una lección

- **Dado que** tengo una duda puntual,
- **cuando** escribo al menos 3 letras en el buscador,
- **entonces** veo las lecciones que tienen palabras que empiezan así en el título, la categoría, el texto o las palabras clave, sin importar tildes ni mayúsculas.
- **Y** si no hay ninguna, se avisa, y la palabra queda guardada sin decir quién la buscó.
