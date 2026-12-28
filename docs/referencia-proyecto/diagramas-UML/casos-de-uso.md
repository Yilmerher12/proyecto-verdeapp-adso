# Casos de Uso - VerdeApp

## Descripción General

Este documento describe los casos de uso identificados para la plataforma **VerdeApp**, orientada a la gestión de reciclaje en conjuntos residenciales.

> **Nota (2026-08-29)**: este documento tenía dos problemas reales. Primero, **RQF012 describía por error el flujo de desvinculación/reasignación** — ese flujo en realidad vive en un requisito aparte, RQF-016 (`docs/requisitos/RFs/RQF-016_desvinculacion_reasignacion_conjuntos.md`), que nunca se había agregado aquí. Segundo, faltaban **RQF-016** y **RQF-017** (cambio de idioma) por completo — el catálogo real de requisitos funcionales llega hasta RQF-017, no hasta RQF-015. Corregido.
>
> **Nota (2026-09-08)**: RQF012 le agregó un tercer flujo — el Admin_conjunto ahora puede revocar el acceso de un reciclador que ya autorizó (HU-038), no solo invitarlo. Se documenta abajo como "Flujo C" de ese mismo caso de uso.
>
> **Nota (2026-11-20)**: se revisó el catálogo contra `docs/requisitos/RFs/`: están los 21 requisitos (RQF001 a RQF021), uno por archivo. Se actualizaron RQF005 y RQF011, que habían quedado atrás con el inventario de ECA de la UAESP (#664, #665): la lista del Admin_sistema ahora se pagina, se busca y se filtra, y "eliminar" es baja lógica con eliminación definitiva solo después.

---

# Actores

## Residente

Usuario principal de la plataforma encargado de:

* Registrarse en el sistema.
* Consultar información educativa.
* Consultar recicladores y puntos de acopio (directorio).
* Reportar niveles de capacidad SHUT (notificación).
* Ver el resultado de las auditorías de su conjunto y su desempeño semanal (gráfica, historial y temas).
* Gestionar su perfil(editarlo).
* Enviarle novedades al Admin_sistema (RQF-021).
* Cambiar el idioma de la interfaz (español/inglés).
* Recuperar su contraseña si la olvida, o cambiarla estando autenticado.

---

## Reciclador

Usuario encargado de:

* Consultar alertas de residuos.
* Gestionar información relacionada con los conjuntos asignados.
* Actualizar información de perfil.
* Comunicar llegada al conjunto.
* Auditar el desempeño de separación de un conjunto con fotos de evidencia.
* Reportar niveles de capacidad SHUT (notificación).
* Enviarle novedades al Admin_sistema (RQF-021).
* Cambiar el idioma de la interfaz (español/inglés).
* Recuperar su contraseña si la olvida, o cambiarla estando autenticado.

---

## Admin_sistema

Usuario responsable de:

* Administrar el contenido educativo y enviar un módulo a mano a un conjunto.
* Ver las calificaciones de los conjuntos por localidad, conjunto y fecha.
* Gestionar directorios de recicladores y puntos de acopio.
* Consultar, buscar, filtrar y ordenar los usuarios registrados de cada rol, y activar o desactivar cualquier cuenta.
* Supervisar el funcionamiento general del sistema.
* Aprobar o rechazar solicitudes de desvinculación de un Admin_conjunto, y asignarle conjuntos adicionales.
* Atender "Soporte técnico" (consultas que le envían los usuarios: cambiar estado y prioridad y responder al autor) y revisar las desvinculaciones en su propia pestaña (RQF-021).
* Cambiar el idioma de la interfaz (español/inglés).
* Recuperar su contraseña si la olvida, o cambiarla estando autenticado.

---

## Admin_conjunto

Usuario responsable de la gestión de uno o más conjuntos residenciales:

* Registrarse en el sistema.
* Consultar y administrar los conjuntos que gestiona.
* Invitar recicladores autorizados a sus conjuntos, y revocarles el acceso si ya no trabajan ahí.
* Solicitar su desvinculación de un conjunto que ya no administra.
* Gestionar su perfil.
* Editar el NIT y la cantidad de apartamentos, y regenerar el código de acceso de los conjuntos que administra.
* Llevar una agenda privada de temas para el comité de cada conjunto (RQF-020).
* Ver el desempeño semanal de sus conjuntos y descargarlo en PDF.
* Enviarle novedades al Admin_sistema (RQF-021).
* Cambiar el idioma de la interfaz (español/inglés).
* Recuperar su contraseña si la olvida, o cambiarla estando autenticado.
* Cerrar sesión.

---

# 📋 Catálogo de Casos de Uso

| Código | Caso de Uso                                              | Actor(es)                            |
| ------ | -------------------------------------------------------- | ------------------------------------ |
| RQF001 | Validar Usuario                                          | Residente, Reciclador, Admin_sistema |
| RQF002 | Registrar usuarios                                       | Residente, Reciclador                |
| RQF003 | Alertar máxima capacidad SHUT                            | Residente, Reciclador, Admin_conjunto |
| RQF004 | Visualizar catálogo educativo                            | Residente                            |
| RQF005 | Visualizar directorio de recicladores y puntos de acopio | Residente, Reciclador                |
| RQF006 | Notificar llegada al conjunto residencial                | Reciclador, Admin_conjunto           |
| RQF007 | Cerrar sesión                                            | Residente, Reciclador, Admin_sistema, Admin_conjunto |
| RQF008 | Actualizar perfil                                        | Residente, Reciclador, Admin_conjunto |
| RQF009 | Visualizar gestión de residuos del conjunto              | Residente, Reciclador, Admin_conjunto, Admin_sistema |
| RQF010 | Gestionar contenido educativo                            | Admin_sistema                        |
| RQF011 | Gestionar directorio de puntos de acopio y recicladores  | Admin_sistema                        |
| RQF012 | Invitación, vinculación y revocación (admin de conjunto, reciclador) | Admin_sistema, Admin_conjunto, Reciclador |
| RQF013 | Recomendar contenido educativo por auditoría             | Reciclador (dispara), Residente (recibe), Admin_sistema (envío manual) |
| RQF014 | Gestionar comunicados del conjunto                       | Admin_conjunto, Residente, Reciclador |
| RQF015 | Publicar novedades generales                             | Admin_sistema, Residente, Reciclador, Admin_conjunto |
| RQF016 | Desvinculación y reasignación de conjuntos               | Admin_conjunto, Admin_sistema         |
| RQF017 | Cambiar idioma de la interfaz                            | Residente, Reciclador, Admin_sistema, Admin_conjunto |
| RQF018 | Gestión de usuarios (Admin Sistema)                      | Admin_sistema |
| RQF019 | Recuperación y cambio de contraseña                      | Residente, Reciclador, Admin_sistema, Admin_conjunto |
| RQF020 | Agenda interna del conjunto                              | Admin_conjunto |
| RQF021 | Novedades enviadas al Admin Sistema y bandeja de solicitudes | Residente, Reciclador, Admin_conjunto, Admin_sistema |

---

# 🧩 Diagrama General de Casos de Uso

```mermaid
flowchart TB

    Residente([Residente])
    Reciclador([Reciclador])
    Admin([Admin_sistema])
    AdminConjunto([Admin_conjunto])

    RQF001([RQF001\nValidar Usuario])
    RQF002([RQF002\nRegistrar Usuarios])
    RQF003([RQF003\nAlertar máxima capacidad SHUT])
    RQF004([RQF004\nVisualizar Catálogo Educativo])
    RQF005([RQF005\nVisualizar Directorio])
    RQF006([RQF006\nNotificar llegada al conjunto])
    RQF007([RQF007\nCerrar Sesión])
    RQF008([RQF008\nActualizar Perfil])
    RQF009([RQF009\nVisualizar Gestión de Residuos])
    RQF010([RQF010\nGestionar Contenido Educativo])
    RQF011([RQF011\nGestionar Directorio])
    RQF012([RQF012\nInvitación, Vinculación y Revocación])
    RQF013([RQF013\nRecomendar Contenido por Auditoría])
    RQF014([RQF014\nGestionar Comunicados del Conjunto])
    RQF015([RQF015\nPublicar Novedades Generales])
    RQF016([RQF016\nDesvinculación y Reasignación])
    RQF017([RQF017\nCambiar Idioma de la Interfaz])
    RQF018([RQF018\nGestión de Usuarios - Admin Sistema])
    RQF019([RQF019\nRecuperación y Cambio de Contraseña])
    RQF020([RQF020\nAgenda Interna del Conjunto])
    RQF021([RQF021\nNovedades Enviadas y Bandeja de Solicitudes])

    Residente --> RQF001
    Residente --> RQF002
    Residente --> RQF003
    Residente --> RQF004
    Residente --> RQF005
    Residente --> RQF007
    Residente --> RQF008
    Residente --> RQF009
    Residente --> RQF013
    Residente --> RQF014
    Residente --> RQF015
    Residente --> RQF017
    Residente --> RQF019
    Residente --> RQF021

    Reciclador --> RQF001
    Reciclador --> RQF002
    Reciclador --> RQF003
    Reciclador --> RQF005
    Reciclador --> RQF006
    Reciclador --> RQF007
    Reciclador --> RQF008
    Reciclador --> RQF009
    Reciclador --> RQF013
    Reciclador --> RQF014
    Reciclador --> RQF015
    Reciclador --> RQF017
    Reciclador --> RQF019
    Reciclador --> RQF021

    Admin --> RQF001
    Admin --> RQF007
    Admin --> RQF009
    Admin --> RQF010
    Admin --> RQF011
    Admin --> RQF012
    Admin --> RQF013
    Admin --> RQF015
    Admin --> RQF016
    Admin --> RQF017
    Admin --> RQF018
    Admin --> RQF019
    Admin --> RQF021

    AdminConjunto --> RQF001
    AdminConjunto --> RQF002
    AdminConjunto --> RQF003
    AdminConjunto --> RQF006
    AdminConjunto --> RQF007
    AdminConjunto --> RQF008
    AdminConjunto --> RQF009
    AdminConjunto --> RQF012
    AdminConjunto --> RQF014
    AdminConjunto --> RQF015
    AdminConjunto --> RQF016
    AdminConjunto --> RQF017
    AdminConjunto --> RQF019
    AdminConjunto --> RQF020
    AdminConjunto --> RQF021
```

---

# 📖 Especificación de Casos de Uso

---

## RQF001 - Validar Usuario

### Actores

* Residente
* Reciclador
* Admin_sistema

### Descripción

Permite autenticar un usuario mediante sus credenciales de acceso.

### Flujo Principal

1. El usuario ingresa correo electrónico.
2. El usuario ingresa contraseña.
3. El sistema valida las credenciales.
4. El sistema concede acceso.

### Flujo Alternativo

* Si las credenciales son incorrectas, el sistema muestra un mensaje de error.

---

## RQF002 - Registrar Usuarios

### Actores

* Residente
* Reciclador

### Descripción

Permite crear una nueva cuenta dentro del sistema.

### Flujo Principal

1. El usuario elige su rol en la primera pantalla del registro.
2. El usuario diligencia el formulario de ese rol.
3. El sistema valida la información.
4. El sistema registra la cuenta.
5. Se envía un correo electrónico de validación.

---

## RQF003 - Alertar Máxima Capacidad SHUT

### Actores

* Residente
* Reciclador
* Admin_conjunto (recibe los avisos, no los envía)

### Descripción

Permite reportar que el SHUT ha alcanzado su capacidad máxima.

### Flujo Principal

1. El usuario genera la alerta.
2. El sistema registra la novedad.
3. El sistema notifica a los responsables correspondientes.

### Flujo Alternativo (Admin_conjunto, HU-050)

1. El Admin_conjunto ve el aviso dentro de la pestaña del conjunto donde ocurrió, con un contador de avisos sin leer en la cabecera de ese conjunto.
2. Marca ese aviso como leído, o usa "Marcar leídas" y "Limpiar leídas", que solo afectan a los avisos de ese conjunto.

---

## RQF004 - Visualizar Catálogo Educativo

### Actor

* Residente

### Descripción

Permite consultar contenido educativo relacionado con reciclaje y separación de residuos.

---

## RQF005 - Visualizar Directorio de Recicladores y Puntos de Acopio

### Actores

* Residente (directorio de recicladores y puntos de acopio de su localidad)
* Reciclador (solo "Puntos de acopio", en lectura)

### Descripción

Permite consultar el listado de recicladores (con "Llamar" y "WhatsApp" si el reciclador autorizó compartir su teléfono) y la tabla de puntos de acopio (solo los activos, con la UAESP citada como fuente del inventario, issue #665), cuya fila se despliega en una ficha con la ubicación, "Cómo llegar", el contacto y la foto.

---

## RQF006 - Notificar Llegada al Conjunto Residencial

### Actores

* Reciclador
* Admin_conjunto (recibe los avisos, no los envía)

### Descripción

Permite informar que el reciclador ha llegado al conjunto residencial para realizar la recolección. El Admin_conjunto ve ese aviso dentro de la pestaña de su conjunto (mismo flujo que RQF003, HU-050).

---

## RQF007 - Cerrar Sesión

### Actores

* Residente
* Reciclador
* Admin_sistema

### Descripción

Permite finalizar la sesión activa del usuario.

---

## RQF008 - Actualizar Perfil

### Actores

* Residente
* Reciclador

### Descripción

Permite modificar la información personal registrada en el sistema.

---

## RQF009 - Visualizar Gestión de Residuos del Conjunto

### Actores

* Reciclador (audita el conjunto y ve sus propias auditorías)
* Residente (ve el resultado y el desempeño semanal de su conjunto)
* Admin_conjunto (ve el historial y el desempeño semanal de sus conjuntos, y lo descarga en PDF)
* Admin_sistema (ve las calificaciones de todos los conjuntos, filtradas por localidad, conjunto y fecha)

### Descripción

Permite calificar y consultar la gestión de residuos de un conjunto: el Reciclador registra una auditoría (nivel Bueno, Regular o Malo, tema, observaciones y de 1 a 3 fotos); el conjunto ve el resultado, el historial y un desempeño semanal con gráfica, auditorías de la semana y temas donde más falla. Las fotos se guardan 6 meses y después se borran; la auditoría se conserva.

---

## RQF010 - Gestionar Contenido Educativo

### Actor

* Admin_sistema

### Descripción

Permite administrar el contenido educativo de la plataforma.

### Funciones

* Crear contenido.
* Editar contenido.
* Eliminar contenido.
* Publicar contenido.
* Crear, editar y eliminar categorías (solo se elimina una sin módulos ni auditorías).

---

## RQF011 - Gestionar Directorio de Puntos de Acopio y Recicladores

### Actor

* Admin_sistema

### Descripción

Permite administrar los puntos de acopio del directorio. Desde el issue #664 el directorio parte del inventario de ECA de la UAESP (798 puntos), así que la lista se pagina, se busca y se filtra en el servidor.

### Funciones

* Crear y editar puntos de acopio, con foto opcional y un "motivo del cambio" que queda como comentario del punto.
* Dar de baja un punto (baja lógica: deja de verse en el directorio público) y reactivarlo.
* Eliminar definitivamente un punto que ya está de baja.
* Buscar por nombre, dirección u organización, y filtrar por localidad y por estado (Todos, Activos o De baja).
* Ver la ficha del punto y comentar.

---

## RQF012 - Invitación y Vinculación Inicial de Administradores de Conjunto y Recicladores

### Actores

* Admin_sistema
* Admin_conjunto
* Reciclador

### Descripción

Cubre cómo alguien se convierte en Admin_conjunto por primera vez, cómo un Admin_conjunto autoriza a un Reciclador ya existente a trabajar en su conjunto, y cómo puede revocarle esa autorización más adelante. Un Admin_conjunto **nunca** se crea por registro público — solo por invitación.

### Flujo Principal (invitación a Admin_conjunto)

1. El Admin_sistema envía una invitación por correo a una persona, indicando qué conjunto(s) administrará.
2. La persona invitada abre el enlace (con un token de un solo uso, antes de que expire) y define su propia contraseña.
3. El sistema crea la cuenta de Admin_conjunto y la vincula a los conjuntos indicados.

### Flujo Alternativo (autorización de Reciclador)

1. El Admin_conjunto invita a un Reciclador ya registrado a trabajar en uno de sus conjuntos.
2. El Reciclador acepta o rechaza la invitación desde su panel.
3. Si acepta, queda autorizado a operar en ese conjunto (visible en el directorio y habilitado para auditarlo).

### Flujo C (revocación de acceso, HU-038)

1. El Admin_conjunto selecciona, entre los recicladores ya autorizados en su conjunto, a cuál quitarle el acceso.
2. El sistema pide confirmación antes de aplicar el cambio.
3. Al confirmar, el reciclador deja de estar autorizado de inmediato — a diferencia del RQF-016 (desvinculación de Admin_conjunto), esto no pasa por una solicitud/aprobación aparte.
4. El vínculo no se borra — queda marcado como revocado (con fecha y quién lo hizo), y el reciclador recibe una notificación.
5. El Admin_conjunto puede volver a invitar al mismo reciclador más adelante; el historial de la revocación anterior no lo impide.

### Flujo E (pedir otro conjunto desde el panel, HU-051)

1. El Admin_conjunto presiona "Solicitar otro conjunto" en su panel principal, arriba a la derecha de la lista de sus conjuntos.
2. Lee el paso a paso y los dos documentos que debe adjuntar (los mismos del registro; no se suben a la aplicación).
3. Presiona la dirección del equipo, que abre su correo con el asunto "Otro conjunto" y los datos a escribir ya puestos (o la copia con el ícono); adjunta los documentos y envía. El resto sigue por correo y el Admin_sistema le asigna el conjunto.

---

## RQF013 - Recomendar Contenido Educativo por Auditoría

> **Estado: Implementado** (ver `docs/requisitos/RFs/RQF-013_recomendacion_contenido_educativo.md`). Hasta el 2026-11-03 este caso de uso decía "Por implementar" y describía un diseño con categorías negativas (Separación, Preparación, Presentación o Contaminación) que no es el que se construyó; se reescribió con lo que hace el código.

### Actores

* Reciclador (dispara el evento al calificar)
* Residente (recibe la recomendación)
* Admin_sistema (puede enviar un módulo a mano a un conjunto)
* Sistema (proceso automático)

### Descripción

Cuando un reciclador registra una auditoría (RQF-009) de nivel Regular o Malo, el sistema avisa a los residentes del conjunto auditado con una notificación de contenido recomendado (RQF-010, RQF-004). Los módulos recomendados son los de la categoría que la auditoría señala por su id: es una relación directa, sin inteligencia artificial.

### Flujo Principal

1. El reciclador guarda la auditoría del conjunto.
2. Si el nivel es Regular o Malo, el sistema crea una notificación de contenido recomendado para los residentes de ese conjunto, que apunta a la auditoría.
3. El residente la ve en "Notificaciones recibidas" y, al tocarla, el sistema lo lleva directo a la categoría de "Aprende a reciclar" que corresponde al tema.

### Flujo Alternativo

* Si el nivel es Bueno, no se genera ninguna notificación.
* Envío manual: el Admin_sistema elige un módulo y uno o varios conjuntos; el sistema registra el envío y notifica a sus residentes aunque no haya una auditoría de por medio. Si el conjunto no tiene residentes, el envío se guarda pero no se notifica a nadie.

---

## RQF014 - Gestionar Comunicados del Conjunto

### Actores

* Admin_conjunto
* Residente
* Reciclador

### Descripción

Permite que el Admin_conjunto publique comunicados (texto, imágenes, video, PDF, documentos de office) dirigidos a los residentes y/o recicladores de su conjunto, con fecha de expiración según el tipo (Informativo, Urgente, Convocatoria, Mantenimiento, Reciclaje).

### Flujo Principal

1. El Admin_conjunto redacta el comunicado y selecciona destinatarios (residentes y/o recicladores) y tipo.
2. Adjunta archivos si aplica.
3. El sistema publica el comunicado en el feed de los destinatarios y les notifica.
4. El comunicado se oculta automáticamente al expirar según su tipo.

### Flujo Alternativo

* El Admin_conjunto puede editar o eliminar un comunicado antes de que expire.

---

## RQF015 - Publicar Novedades Generales

### Actores

* Admin_sistema
* Residente
* Reciclador
* Admin_conjunto

### Descripción

Permite que el Admin_sistema publique novedades de alcance general (no ligadas a un conjunto específico) dirigidas a todos los usuarios o a grupos de roles concretos, con adjuntos y expiración configurable.

### Flujo Principal

1. El Admin_sistema redacta la novedad y elige el alcance (todos, solo residentes, solo recicladores o solo Admin_conjunto).
2. Adjunta archivos o links externos si aplica.
3. El sistema sugiere una fecha de expiración, que el Admin_sistema puede modificar.
4. Los usuarios del alcance seleccionado ven la novedad hasta que expire o sea archivada.

### Flujo Alternativo

* El Admin_sistema puede editar la novedad o archivarla manualmente antes de que expire.

---

## RQF016 - Desvinculación y Reasignación de Conjuntos

### Actores

* Admin_conjunto
* Admin_sistema

### Descripción

Permite que un Admin_conjunto solicite desvincularse de un conjunto que ya no administra, que el Admin_sistema apruebe o rechace esa solicitud, y que el Admin_sistema asigne un conjunto adicional a un Admin_conjunto ya existente (sin invitarlo de nuevo). Es manual y requiere aprobación humana, para evitar que un conjunto quede sin administrador sin aviso previo.

### Flujo Principal — Solicitar desvinculación

1. El Admin_conjunto ve la lista de conjuntos que administra en su perfil.
2. Selecciona uno y envía una solicitud de desvinculación, con motivo opcional.
3. La solicitud queda `PENDIENTE` hasta que el Admin_sistema la gestione.
4. El Admin_sistema aprueba o rechaza la solicitud (con motivo de rechazo opcional).
5. El Admin_conjunto recibe el resultado.

### Flujo Alternativo — Asignar conjunto adicional

1. El Admin_sistema selecciona un Admin_conjunto ya existente y un conjunto disponible (sin administrador activo).
2. El sistema crea la asignación directamente, sin pasar por invitación ni token.

---

## RQF017 - Cambiar Idioma de la Interfaz (i18n)

### Actores

* Residente
* Reciclador
* Admin_sistema
* Admin_conjunto

### Descripción

Permite a cualquier usuario cambiar el idioma de la interfaz entre español e inglés desde un selector en la barra de navegación, sin recargar la página.

### Flujo Principal

1. El usuario hace clic en el selector de idioma (ES/EN).
2. El sistema cambia el idioma visible de inmediato y lo guarda en el navegador.
3. Si el usuario tiene sesión activa, el sistema también guarda la preferencia en su cuenta.
4. Al iniciar sesión desde otro dispositivo, el sistema aplica automáticamente el idioma guardado en la cuenta.

---

## RQF018 - Gestión de Usuarios (Admin Sistema)

### Actor

* Admin_sistema

### Descripción

Permite al Admin_sistema consultar, buscar, filtrar y ordenar los usuarios registrados de cada rol (Residentes, Recicladores, Administradores de Conjunto), y activar o desactivar cualquier cuenta. El listado de Residentes se obtiene mediante una Vista SQL y el de Recicladores mediante un Procedimiento Almacenado (criterios técnicos pedidos por el profesor).

### Funciones

* Consultar los 3 listados (Residentes, Recicladores, Administradores de Conjunto), con búsqueda, filtro por localidad y paginación.
* Ordenar cualquier listado por cualquiera de sus columnas.
* Activar o desactivar la cuenta de cualquier usuario (excepto la propia).

---

## RQF019 - Recuperación y Cambio de Contraseña

### Actores

* Residente
* Reciclador
* Admin_sistema
* Admin_conjunto

### Descripción

Permite a cualquier usuario recuperar el acceso a su cuenta si olvidó su contraseña (sin estar autenticado, vía correo electrónico), y cambiar su contraseña estando autenticado (sabiendo la actual).

### Flujo Principal (recuperación)

1. El usuario, desde el login, pide "¿Olvidaste tu contraseña?" e ingresa su correo.
2. El sistema envía un correo con un enlace de un solo uso, válido 1 hora — responde el mismo mensaje genérico exista o no una cuenta con ese correo.
3. El usuario abre el enlace e ingresa su nueva contraseña.
4. El sistema la actualiza y marca el token como usado.

### Flujo Alternativo (cambio autenticado)

1. El usuario, desde su perfil, ingresa su contraseña actual y la nueva.
2. El sistema verifica la contraseña actual antes de aplicar el cambio.

---

## RQF020 - Agenda Interna del Conjunto

### Actor

* Admin_conjunto

### Descripción

Permite al Admin_conjunto llevar, por cada conjunto que administra, una lista privada de temas para llevar al comité, con foto opcional. Nadie más la ve y no genera notificaciones.

### Flujo Principal

1. El Admin_conjunto abre la opción "Agenda" del menú y elige uno de sus conjuntos.
2. Agrega un tema (texto y foto opcional); queda como Pendiente.
3. Después del comité, archiva los temas resueltos (quedan en el historial "Archivadas") y, si hace falta, elimina los que ya no quiere.

---

## RQF021 - Novedades Enviadas al Admin Sistema y Bandeja de Solicitudes

### Actores

* Residente
* Reciclador
* Admin_conjunto
* Admin_sistema

### Descripción

Permite que un Residente, Reciclador o Admin_conjunto le envíe una consulta de soporte al Admin_sistema (motivo, comentario e imagen opcionales). El Admin_sistema la recibe en la pestaña "Soporte técnico" de su bandeja; las solicitudes de desvinculación (RQF016) van en la pestaña "Desvinculaciones".

### Flujo Principal

1. El usuario abre Soporte técnico → "Escribir novedad", elige el motivo y lo envía.
2. El sistema la guarda como NUEVA, con los datos de la cuenta del autor y una prioridad calculada según el motivo.
3. El Admin_sistema la ve en "Soporte técnico", puede marcarla en revisión, corregir su prioridad y escribirle una respuesta al autor.
4. El autor recibe una notificación y ve en "Historial de novedades" el estado y la respuesta.

### Flujo Alternativo

1. El Admin_sistema filtra "Soporte técnico" por estado (pendientes, nuevas, en revisión o resueltas) y por prioridad.
2. Las desvinculaciones se aprueban o rechazan en su propia pestaña, con el flujo de RQF016.
