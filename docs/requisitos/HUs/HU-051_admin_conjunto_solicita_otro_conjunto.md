# HU-051 — Admin de Conjunto pide que le asignen otro conjunto desde su panel

<!--
  ¿Qué? Historia de usuario de la fila "Solicitar otro conjunto" del panel
        principal del Admin de Conjunto (issue #491).
  ¿Para qué? Dejar escrito cómo un Admin de Conjunto que ya tiene cuenta pide
             administrar otro conjunto, sin repetir el registro.
  ¿Impacto? Es solo información y un mensaje de contacto: la asignación la
            sigue haciendo el Administrador del Sistema (HU-024).
-->

---

## Identificación

| Campo             | Valor                                                              |
| ------------------ | ------------------------------------------------------------------- |
| **ID**             | HU-051                                                              |
| **Título**         | Admin de Conjunto pide que le asignen otro conjunto desde su panel   |
| **Módulo**         | Administración / Conjuntos                                           |
| **Prioridad**      | Media                                                                |
| **Estado**         | Implementada                                                         |
| **RF asociados**   | RQF-012                                                              |

---

## Historia

**Como** Administrador de Conjunto,
**quiero** encontrar en mi panel cómo pedir que me asignen otro conjunto,
**para** no tener que adivinar a quién escribirle ni qué documentos preparar.

---

## Criterios de aceptación

### CA-051.1 — El botón "Solicitar otro conjunto"

- **Dado que** inicié sesión como Administrador de Conjunto,
- **cuando** abro mi panel principal,
- **entonces** veo, arriba a la derecha de la lista "Conjuntos que administras", un botón pequeño "+ Solicitar otro conjunto" (issue #595; antes era una fila grande con borde punteado al final de la página, que obligaba a bajar con un conjunto abierto). Se ve aunque todavía no tenga ningún conjunto asignado.

### CA-051.2 — El paso a paso

- **Dado que** presiono ese botón,
- **cuando** se abre la ventana,
- **entonces** veo dos pasos escritos para quien **ya tiene cuenta** (el segundo dice que el conjunto se asigna a mi cuenta y aparece en el panel), los dos documentos que debo adjuntar y el aviso de que los documentos nunca se suben a VerdeApp.
- **y** la lista de documentos y el aviso de privacidad son **los mismos** que ve quien se registra (RQF-012, `auth.register.adminRequest.*`): al corregirlos, cambian en los dos lugares.

### CA-051.3 — Enviar el correo

- **Dado que** leí el paso a paso,
- **cuando** presiono la dirección `administradorverdeapp@gmail.com` (o la copio con el ícono de al lado),
- **entonces** se abre mi correo con el asunto "Otro conjunto" y el cuerpo ya empezado (mi correo en VerdeApp, nombre y apellido, número de contacto, nombre y dirección del conjunto que quiero administrar); solo falta adjuntar los dos documentos y enviar.
- **y** no hay botón "Solicitar acceso": ya no se pasa por el formulario de contacto (que no puede llevar adjuntos).

### CA-051.4 — El código de acceso a la mano

- **Dado que** despliego uno de mis conjuntos,
- **cuando** miro su contenido,
- **entonces** el **código de acceso** está en la pestaña **Resumen** del conjunto (issue #595), junto a la cobertura (a su derecha en pantallas anchas, debajo de ella en celular), con sus botones de copiar y de generar un código nuevo (HU-044).

---

## En la app móvil

- Se llega con la fila «Solicitar otro conjunto» del «Resumen» de cada conjunto (issue #889) y abre una pantalla, no una ventana.
- La pantalla muestra tres pasos numerados (issue #947): «Prepara dos documentos», «Envía el correo» (la dirección con «Copiar», el asunto y los datos del mensaje) y «Recibe la confirmación». Debajo va el aviso de privacidad.
- «Escribir al equipo de VerdeApp» queda fijo abajo. Si el teléfono no tiene app de correo, se dice y se puede copiar la dirección.

---

## Fuera de alcance

- La solicitud no se crea dentro de VerdeApp ni la aprueba el Administrador del Sistema desde su bandeja: el contacto sigue siendo por correo, y quien asigna el conjunto es el Administrador del Sistema (HU-024).
- Los documentos no se piden ni se guardan en la aplicación.
