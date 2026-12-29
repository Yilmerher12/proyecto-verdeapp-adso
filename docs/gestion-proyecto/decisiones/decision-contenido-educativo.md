# Decisión: correcciones del contenido educativo

<!--
  ¿Qué? Registro de lo acordado para corregir el contenido educativo en las pantallas del Residente, el
        Administrador del Sistema y el Reciclador, y para hacer los videos y el texto de las lecciones.
  ¿Para qué? Que los issues de implementación salgan de reglas ya acordadas y no se vuelvan a discutir.
  ¿Impacto? Es solo documentación: no cambia código. Nada de lo que dice está construido todavía.
-->

**Fecha:** 2026-12-27
**Rama:** `docs/decisiones-contenido-educativo`
**Relacionado:** [estructura del contenido educativo](../referencia/estructura-contenido-educativo.md), [rediseño «Aprende a reciclar»](../referencia/rediseno-aprende-a-reciclar.md), [investigación de videos educativos](../investigaciones/investigacion-videos-educativos.md), [idea del editor por tarjetas](../ideas/idea-editor-por-tarjetas.md) y [modal o página](decision-modal-o-pagina.md).

## 1. El problema

- Los profesores pidieron que las lecciones no sean solo texto y sugirieron video.
- La pantalla «Aprende a reciclar» no distingue bien cada parte, y las portadas dibujadas en código no se entienden.
- Una lección cuenta como vista con solo abrirla.
- Quien tiene una duda puntual (dónde va una lata, una pila) no tiene cómo buscarla.

## 2. Residente

Todo aplica a web y móvil, con el mismo diseño.

### 2.1 Inicio «Aprende a reciclar»

Orden: ayuda «¿Cómo funciona?», buscador, aviso de la semana, «Tu avance» y categorías.

- **Aviso de la semana:** siempre visible. Verde si el conjunto va bien y ámbar «Toca repasar» si no. Dice que se debe al desempeño del conjunto.
- **Avance:** una franja propia con barra, más una barra por categoría. Falta mostrarlo al profesor cuando esté construido.
- **Ayuda:** ícono con texto. Abre una ventana en la web y una hoja inferior en el móvil, con un video corto subtitulado y tres pasos en texto. Es un solo video para todo el recorrido.

### 2.2 Buscador

- Busca en el nombre, la categoría, el texto y las palabras clave (sinónimos) de cada módulo.
- Las búsquedas sin resultado se guardan sin identificar a la persona.
- Se compara el comienzo de cada palabra: «bota» encuentra «botella», pero «copor» no encuentra «icopor».

### 2.3 Lista de módulos de una categoría

- Orden libre, con una sugerencia («Sigue por aquí»).
- Cada módulo muestra la miniatura de su video y su estado: Aprobado, Sigue por aquí o Toca repasar.
- Sin párrafo de resumen y, por ahora, sin video de introducción de la categoría.

### 2.4 Lección

De arriba abajo: video, «En resumen» (3 o 4 puntos), explicación completa plegada y botón «Hacer el quiz».

No se obliga a terminar el video antes del quiz.

### 2.5 Quiz y avance

- Una lección cuenta como vista **solo al aprobar su quiz**.
- Salen 4 preguntas al azar de un grupo de 6 o 7. Se aprueba con 4 de 4 y se puede reintentar sin límite.
- No se muestra la respuesta correcta: se da la nota, las partes falladas y el botón «Repasar la lección».
- El color y el título del resultado dependen de la nota (2026-12-28): 0 o 1 rojo, 2 ámbar, 3 verde claro y 4 verde intenso.
- Abre en una pantalla aparte, sin video ni texto a la vista, con una pregunta a la vez.
- «Siguiente» y «Ver resultado» están deshabilitados hasta elegir. Las respuestas enviadas no se cambian.
- El resultado se anima (anillo con la nota y confeti al aprobar), respetando «Reducir movimiento». En la web se hace con CSS y SVG; en el móvil, con Reanimated y `react-native-svg`, ya instalados.
- Al aprobar aparece «Siguiente lección». Se puede volver a practicar sin perder el aprobado.
- Tras una auditoría Regular o Mala el avance no se borra: la lección queda en «Toca repasar» hasta aprobar otra vez.

**Construido en la web (issue #961, 2026-12-28):** inicio, buscador, lista de módulos y lección con video y texto plegado, y las búsquedas sin resultado. Con #960 (2026-12-28): resumen, quiz en el servidor, «vista» solo al aprobar y el formulario del Administrador. Con el resto de #961 (2026-12-28): la pantalla del quiz del Residente y el avance sin los módulos sin quiz. Falta: el video de la ayuda.

## 3. Administrador del Sistema

### 3.1 Página de contenido educativo

- «Calificaciones por conjunto» pasa a su propia opción del menú. No se borra. Hecho en el issue #959; en la app móvil es la pestaña «Calificaciones» dentro de «Contenido».
- La página abre en los módulos, en una sola tarjeta y sin las tarjetas de resumen.
- Módulos agrupados por categoría, plegadas al entrar. Se quita el selector de categoría y no hay paginación.
- Al hacer clic en un módulo se abre «Ver», que también está en su menú de tres puntos. «Recomendado a» solo aparece dentro de «Ver».
- Un módulo sin quiz lleva el aviso «Sin quiz».
- Las ventanas «Ver» y «Enviar a conjuntos» no cambian.
- Pestaña nueva «Búsquedas sin resultado»: palabra, número de veces y dos acciones, «Asignar» a una lección o «Descartar».

### 3.2 Categorías

- Botón «+ Nueva categoría» junto a «+ Nuevo módulo», con solo borde.
- Ventana corta: nombre y frase obligatorios, portada opcional (si falta, una imagen genérica de reciclaje). «Crear» queda deshabilitado hasta llenar lo obligatorio y avisa si el nombre ya existe.
- Se pueden editar el nombre, la frase y la portada. Al renombrar hay que actualizar las auditorías que usan ese nombre.
- Solo se elimina una categoría vacía.

### 3.3 Formulario de módulo

Orden: categoría y título, video, resumen (máximo 4 puntos), explicación, fuente oficial (opcional), palabras clave y 7 preguntas (6 si el contenido no da para 7). Al lado va la vista previa del residente.

- **Explicación por tarjetas:** subtítulo, negrita, lista e imagen opcional. Una sola tarjeta abierta, flechas para reordenar, máximo 6 y confirmación antes de quitar.
- La imagen de una tarjeta ocupa todo el ancho y se ve completa, sin recortar.
- El módulo solo elige una categoría que ya existe.
- Se quitan: crear la categoría dentro del formulario, la imagen de portada, los botones de formato generales y «Así se dividirá tu texto».
- Se puede guardar sin las preguntas. Ese módulo se ve como lección, pero no cuenta en el avance.

Acordado al construirlo (issue #960):

- El formulario es una página propia, solo en la web. «Cancelar» y «Guardar» van debajo de la vista previa, y salir con cambios pide confirmación.
- Las tarjetas se guardan dentro del texto de la lección (`## Subtítulo`), así el buscador y la app leen lo mismo.
- Las lecciones anteriores no pierden nada: hay un campo «Introducción», se conserva el texto de la fuente y el máximo de 6 solo impide agregar.
- Cada pregunta puede señalar la tarjeta que la explica («tema»), para mostrar el tema fallado.

## 4. Reciclador

En la auditoría, al elegir Regular o Malo aparece «¿Qué falló?»: una lista con casillas de las lecciones del tema.

Es opcional. Si marca lecciones, solo esas quedan en «Toca repasar»; si no marca ninguna, queda toda la categoría.

Al construirlo (issue #962) se acordó además:

- La lista sale cerrada («Todo el tema») para no alargar el formulario: en la web se despliega y en la app abre una hoja inferior.
- La tarjeta de inicio nombra la lección, cuántas son o el tema, y cuenta cuántas lleva. Al aprobarlas todas sale en verde «Repasaste lo pendiente».
- Aprobar cuenta solo si es después de la auditoría. Manda siempre la última auditoría.
- Sigue siendo una sola categoría por auditoría.

## 5. Contenido

### 5.1 Texto de la explicación

- Tarjetas con subtítulo, en este orden: qué es, qué va, cómo entregarlo, qué no va y para qué sirve.
- Párrafos de máximo 3 líneas, listas para enumerar objetos y negrita solo en la regla clave.
- El texto revisado es la base: de él salen el guion del video y las preguntas.
- Las opciones de cada pregunta tienen un largo parecido, salen en orden aleatorio y las revisa una persona.

### 5.2 Videos

Se aprobó el video de «Bolsa blanca: ¿qué se recicla de verdad?» como modelo.

- Explica todo el texto del módulo, en tono conversado y sin presionar. No es un resumen.
- Lo narra la voz clonada de un integrante del equipo.
- Mascota: un copetón (el pájaro común de Bogotá) con chaleco de reciclaje.
- Objetos ilustrados que caen en la bolsa; los que no van se ponen rojos.
- Subtítulos, sonidos y transiciones. Termina invitando al quiz y con una despedida.

Los demás videos se hacen después de recibir la opinión de los profesores sobre este.

### 5.3 Portadas de categoría

Ilustración plana, solo objetos, sobre fondo verde claro, generadas con IA. Las 8 están aprobadas.

## 6. Lo que se descartó

| Opción | Por qué no |
| --- | --- |
| Quitar el texto y dejar solo video | El texto sirve para consultar rápido y para quien no puede usar audio. |
| Aprobar con 2 de 3, o mostrar la respuesta correcta | Se aprueba adivinando o memorizando. |
| Obligar a seguir un orden | El buscador debe poder abrir cualquier módulo, y los temas son casi independientes. |
| Borrar el avance tras una mala auditoría | Quien separa bien perdería lo suyo. Basta con pedir un repaso. |
| «Video destacado» en el inicio | Salía solo (el primer módulo con video) y nadie lo elegía. |
| Personaje en las portadas | Se notaba hecho con IA. |

## 7. Pendiente

- Escribir los tres pasos de «¿Cómo funciona?» y grabar su video cuando la pantalla exista.
- El móvil no dibuja imágenes dentro del texto Markdown. Hay que definir cómo muestra la imagen de una tarjeta.
- El formulario de módulo crece mucho. Al implementarlo, revisar con [modal o página](decision-modal-o-pagina.md) si pasa a una página.
- Los videos, las imágenes, las portadas y los prototipos de pantallas están fuera del repositorio.
- Cuando se construya cada parte, actualizar sus requisitos (RF y HU) y los documentos relacionados de arriba.
