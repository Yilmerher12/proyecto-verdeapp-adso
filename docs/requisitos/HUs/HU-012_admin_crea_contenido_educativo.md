# HU-012 — Admin Sistema crea un módulo de contenido educativo

<!--
  ¿Qué? Historia de usuario para que el Admin Sistema publique nuevo contenido educativo.
  ¿Para qué? Alimentar el catálogo que consultan los residentes (HU-005).
  ¿Impacto? Sin esto, el catálogo educativo nunca tendría contenido nuevo.
-->

---

## Identificación

| Campo             | Valor                                                  |
| ------------------ | --------------------------------------------------------|
| **ID**             | HU-012                                                    |
| **Título**         | Admin Sistema crea un módulo de contenido educativo         |
| **Módulo**         | Educación / Administración                                 |
| **Prioridad**      | Media                                                        |
| **Estado**         | Implementada                                                 |
| **RF asociados**   | RQF-010                                                     |

---

## Historia

**Como** Admin Sistema,
**quiero** crear un nuevo módulo de contenido educativo con título y cuerpo de texto,
**para** que los residentes tengan material actualizado sobre cómo reciclar.

---

## Criterios de aceptación

### CA-012.1 — Formulario de creación

- **Dado que** estoy en el panel de administración de contenido educativo,
- **cuando** elijo "+ Nuevo módulo" (el único botón para crear; issue #620),
- **entonces** debo poder ingresar un título (mínimo 5 caracteres) y un cuerpo de texto (mínimo 20 caracteres).

### CA-012.2 — Publicación exitosa

- **Dado que** completé el formulario correctamente,
- **cuando** guardo,
- **entonces** el módulo debe quedar disponible de inmediato para los residentes en el catálogo educativo (HU-005).

### CA-012.3 — Validación de campos

- **Dado que** el título o el cuerpo de texto no cumplen la longitud mínima,
- **cuando** intento guardar,
- **entonces** debo ver un mensaje de error indicando el problema.

> **Nota (2026-08-29)**: implementado y verificado — `ContenidoEducativoBase` valida ahora el mínimo de 5/20 caracteres (backend), con el mismo chequeo replicado en el formulario del frontend antes de enviar. Probado en navegador con título corto, contenido corto, y guardado exitoso.

### CA-012.4 — Acceso exclusivo de administrador

- **Dado que** no tengo el rol admin_sistema,
- **cuando** intento acceder a esta función,
- **entonces** el sistema debe negarme el acceso.

### CA-012.5 — Vista previa

- **Dado que** estoy escribiendo un módulo,
- **cuando** miro la vista previa en vivo,
- **entonces** debo ver, al lado del formulario, lo que verá el Residente, en dos pestañas: «Lección» (video, «En resumen», explicación plegada si hay video, fuente y «Hacer el quiz») y «Quiz» (una pregunta a la vez). La vista previa se queda quieta mientras bajo por el formulario; en pantalla angosta queda debajo (issue #960).

### CA-012.7 — Categoría que ya existe

- **Dado que** estoy escribiendo un módulo,
- **cuando** elijo la categoría,
- **entonces** escojo una de las categorías ya creadas. Las categorías se crean aparte (CA-012.8, issue #959).

### CA-012.6 — Explicación por tarjetas

- **Dado que** estoy escribiendo un módulo,
- **cuando** armo la explicación,
- **entonces** escribo tarjeta por tarjeta: subtítulo, texto con negrita o lista e imagen opcional (JPG, PNG o WEBP de hasta 5 MB, que se ve completa). Puedo moverlas con flechas, quitar una con confirmación y agregar hasta 6. Las lecciones anteriores conservan su introducción, su fuente y sus tarjetas, aunque sean más de 6.
- **Y** el sistema no acepta imágenes de otro sitio: solo archivos subidos a VerdeApp (el servidor responde 422 si no). Los módulos ya no tienen imagen de portada.

### CA-012.9 — Resumen, palabras clave y quiz (issue #960)

- **Dado que** estoy creando o editando un módulo en su propia página de la web,
- **cuando** lleno el formulario,
- **entonces** puedo escribir hasta 4 puntos de resumen, palabras clave separadas por comas y hasta 7 preguntas con 3 opciones, la correcta marcada y, si quiero, la tarjeta que la explica.
- **Y** con menos de 6 preguntas el módulo se guarda y sale «Sin quiz». Una pregunta a medias no deja guardar.
- **Y** si salgo con cambios sin guardar (botón, menú o flecha del navegador) el sistema pide confirmación.

### CA-012.8 — Crear, editar y eliminar categorías (issue #959)

- **Dado que** estoy en el panel de contenido educativo (web o app),
- **cuando** elijo «+ Nueva categoría» o el menú de una categoría,
- **entonces** puedo crearla o editarla con nombre, frase y portada opcional. No se admite un nombre repetido, y solo se puede eliminar una categoría sin módulos ni auditorías.
