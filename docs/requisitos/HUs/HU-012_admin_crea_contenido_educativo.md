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

### CA-012.5 — Vista previa y ayuda para escribir el texto

- **Dado que** estoy escribiendo un módulo,
- **cuando** miro la vista previa en vivo,
- **entonces** debo ver la lección con la misma tarjeta única que verá el Residente (título, video, introducción, secciones, guía y fuente), sobre el fondo gris que ve el Residente, en dos pestañas: "Lección" y "Fila de la lista" (cómo aparece en la lista de lecciones de su categoría; issue #705). La vista previa se queda fija mientras recorro el formulario y, en celular, se alterna con el formulario mediante "Editar | Vista previa". Debajo del campo de contenido veo una línea de ayuda, el botón "Tarjeta" (agrega un párrafo con "Título de la tarjeta: " ya seleccionado) y un recuadro en vivo "Así se dividirá tu texto en el muro" con la introducción, cada tarjeta con su título y el cierre (issue #620).

### CA-012.7 — Categoría que ya existe

- **Dado que** estoy escribiendo un módulo,
- **cuando** elijo la categoría,
- **entonces** escojo una de las categorías ya creadas. Las categorías se crean aparte (CA-012.8, issue #959).

### CA-012.6 — Portada e imágenes dentro del texto

- **Dado que** estoy escribiendo un módulo,
- **cuando** elijo una imagen de portada o uso "Insertar imagen" encima del campo de contenido,
- **entonces** la imagen se sube a VerdeApp (JPG, PNG o WEBP de hasta 5 MB), la portada se ve en miniatura con "Quitar imagen", y la otra se escribe en el texto en su propia línea, donde está el cursor. La vista previa las muestra como las verá el Residente. Si la subida falla, veo un aviso y mi texto no cambia.
- **Y** el sistema no acepta imágenes de otro sitio: la portada y las imágenes del texto solo pueden ser archivos subidos a VerdeApp (el servidor responde 422 si no).

### CA-012.8 — Crear, editar y eliminar categorías (issue #959)

- **Dado que** estoy en el panel de contenido educativo (web o app),
- **cuando** elijo «+ Nueva categoría» o el menú de una categoría,
- **entonces** puedo crearla o editarla con nombre, frase y portada opcional. No se admite un nombre repetido, y solo se puede eliminar una categoría sin módulos ni auditorías.
