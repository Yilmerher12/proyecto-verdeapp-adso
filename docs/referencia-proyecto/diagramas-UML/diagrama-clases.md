# 📘 Diagrama de Clases - VerdeApp

## Descripción General

Este documento describe la estructura de clases del sistema **VerdeApp**, identificando atributos, métodos y relaciones entre las entidades principales del dominio.

> **Nota (2026-08-29)**: este diagrama estaba muy desactualizado — le faltaban 7 entidades completas (`AuditoriaConjunto`, `Comunicado`, `Novedad`, `SolicitudDesvinculacion`, `PasswordResetToken`, `EmailVerificationToken`, `TokenRevocado`) y todos los IDs seguían marcados como `int`, cuando el proyecto migró 20 de sus 22 tablas a UUIDv7 (a pedido del profesor, para que las llaves primarias no sean adivinables). Se reconstruyó leyendo directamente `be/app/models/*.py`. También se dejó de listar un getter/setter por cada atributo (ruido que no aporta, y Python no los usa explícitamente) — ahora solo se muestran los métodos de negocio reales.
>
> **Nota (2026-09-08)**: 3 correcciones más, encontradas en una auditoría general de documentación. (1) El proyecto migró de UUIDv7 a UUIDv4 (issue #167) después de la nota de arriba — v7 seguía sin ser adivinable, pero codificaba la marca de tiempo de creación dentro del propio ID, algo que v4 no filtra. Todo el diagrama ya refleja `generar_uuid4()`. (2) `RecicladorConjunto` pasó de tabla puente plana a entidad completa con historial (`fecha_autorizacion`, `fecha_revocacion`, `revocado_por_id`) para poder revocar el acceso de un reciclador sin borrar el vínculo (HU-038) — ya se dibuja igual que `AdministradorConjuntoAsignacion`. (3) `PuntoAcopio` ganó un campo `activo` (soft-delete, HU-017).
>
> **Nota (2026-11-20)**: se comparó cada clase contra los modelos de `be/app/models/` (30 clases) y se agregó lo que faltaba: `Usuario.version_sesion` (contador que cierra las sesiones abiertas al cambiar la contraseña, issue #308), `ContenidoEducativo.url_imagen` (retirada en el issue #960) y la relación `Usuario` → `InvitacionRecicladorConjunto`.

---

# 📊 Diagrama de Clases

```mermaid
classDiagram

class Role {
    +int id_rol
    +string tipo_rol
}

class Localidad {
    +int id_localidad
    +string nombre_localidad
}

class Usuario {
    +UUID id_usuario
    +int id_rol
    +string correo_electronico
    +string password
    +bool is_active
    +bool habilitado
    +datetime fecha_desactivacion
    +string motivo_desactivacion
    +string locale
    +int intentos_fallidos
    +datetime bloqueado_hasta
    +int version_sesion
    +string foto_perfil_url

    +registrarUsuario()
    +validarCredenciales()
    +cerrarSesion()
    +encriptarPassword()
}

class Residente {
    +UUID id_residente
    +UUID id_usuario
    +UUID id_unidad
    +string nombre
    +string apellidos
    +string numero_telefonico

    +actualizarPerfil()
}

class Reciclador {
    +UUID id_reciclador
    +UUID id_usuario
    +int localidad_id
    +string nombre
    +string apellidos
    +string asociacion
    +string numero_telefonico
    +bool mostrar_contacto_directorio

    +enviarNotificacionLlegada()
    +registrarAuditoria()
    +actualizarPerfil()
}

class AdministradorConjunto {
    +UUID id_administrador
    +UUID id_usuario
    +string nombre
    +string apellidos
    +string numero_telefonico

    +invitarReciclador()
    +publicarComunicado()
    +solicitarDesvinculacion()
    +actualizarPerfil()
}

class AdministradorConjuntoAsignacion {
    +UUID id_administrador_conjunto
    +UUID id_administrador
    +UUID id_conjunto_residencial
    +datetime fecha_asignacion
    +datetime fecha_desvinculacion
}

class RecicladorConjunto {
    +UUID id
    +UUID id_reciclador
    +UUID id_conjunto_residencial
    +datetime fecha_autorizacion
    +datetime fecha_revocacion
    +UUID revocado_por_id
}

class InvitacionAdminConjunto {
    +UUID id
    +string correo_electronico
    +string token
    +string conjuntos_asignados
    +UUID invitado_por_id
    +datetime expires_at
    +bool used
    +datetime created_at

    +crearInvitacion()
    +aceptarInvitacion()
}

class InvitacionRecicladorConjunto {
    +UUID id
    +UUID id_reciclador
    +UUID id_conjunto_residencial
    +UUID invitado_por_id
    +string estado
    +datetime expires_at
    +datetime created_at

    +crearInvitacion()
    +responderInvitacion()
}

class SolicitudDesvinculacion {
    +UUID id
    +UUID id_administrador
    +UUID id_conjunto_residencial
    +string motivo
    +string estado
    +string motivo_rechazo
    +datetime created_at
    +datetime resuelta_at
    +UUID resuelta_por_id

    +crearSolicitud()
    +aprobar()
    +rechazar()
}

class AgendaConjunto {
    +UUID id
    +UUID id_conjunto_residencial
    +UUID autor_id
    +string texto
    +string url_evidencia
    +string estado
    +datetime created_at
    +datetime archivado_en

    +agregarTema()
    +archivar()
    +restaurar()
    +eliminar()
}

class NovedadEnviada {
    +UUID id
    +UUID autor_id
    +UUID id_conjunto_residencial
    +string texto
    +string url_imagen
    +string motivo
    +string prioridad
    +string estado
    +string respuesta
    +datetime respondida_at
    +datetime created_at
    +datetime resuelta_at

    +enviar()
    +cambiarEstado()
    +cambiarPrioridad()
    +responder()
}

class Comunicado {
    +UUID id_comunicado
    +UUID id_conjunto_residencial
    +UUID id_administrador
    +string destinatarios
    +string tipo
    +string texto
    +string url_adjunto
    +date fecha_evento
    +datetime fecha_expiracion
    +datetime created_at
    +datetime fecha_edicion

    +publicar()
    +editar()
    +eliminar()
}

class Novedad {
    +UUID id_novedad
    +UUID id_admin_sistema
    +string alcance
    +string texto
    +string url_adjunto
    +string url_video
    +datetime fecha_expiracion
    +datetime created_at
    +datetime fecha_edicion
    +datetime fecha_archivado

    +publicar()
    +editar()
    +archivar()
}

class NovedadConjunto {
    +UUID id_novedad
    +UUID id_conjunto_residencial
}

class Notificacion {
    +UUID id
    +string tipo
    +UUID id_conjunto_residencial
    +UUID id_emisor
    +string mensaje
    +UUID id_referencia
    +datetime created_at

    +enviarNotificacion()
}

class NotificacionDestinatario {
    +UUID id_notificacion
    +UUID id_usuario
    +bool leida
    +datetime leida_at

    +marcarLeida()
}

class AuditoriaConjunto {
    +UUID id_auditoria
    +UUID id_reciclador
    +UUID id_conjunto_residencial
    +string nivel_desempeno
    +UUID id_categoria
    +string descripcion
    +string ruta_evidencia
    +string ruta_evidencia_2
    +string ruta_evidencia_3
    +datetime created_at
    +bigint orden_interno

    +registrarAuditoria()
}

class PasswordResetToken {
    +UUID id
    +UUID id_usuario
    +string token
    +datetime expires_at
    +bool used
    +datetime created_at
}

class EmailVerificationToken {
    +UUID id
    +UUID id_usuario
    +string token
    +datetime expires_at
    +bool used
    +datetime created_at
}

class TokenRevocado {
    +UUID jti
    +datetime expira_en
}

class ConjuntoResidencial {
    +UUID id_conjunto_residencial
    +int id_localidad
    +string nombre_conjunto
    +string nit
    +string direccion
    +int total_apartamentos
    +bool verificado
    +UUID verificado_por_id
    +string codigo_acceso
}

class Unidad {
    +UUID id_unidad
    +UUID id_conjunto_residencial
    +string torre
    +string apto
}

class PuntoAcopio {
    +UUID id_punto_acopio
    +int id_localidad
    +string nombre
    +string nombre_encargado
    +string direccion
    +string telefono_contacto
    +string url_foto
    +bool activo
    +string numero_resolucion
    +string correo_contacto
    +decimal latitud
    +decimal longitud
}

class PuntoAcopioComentario {
    +UUID id_comentario
    +UUID id_punto_acopio
    +UUID id_autor
    +string texto
    +datetime created_at
}

class CategoriaEducativa {
    +UUID id_categoria
    +string nombre
    +string frase
    +string url_portada
    +int orden
    +bool auditable
    +string nombre_corto
}

class ContenidoEducativo {
    +UUID id_contenido
    +UUID id_categoria
    +string titulo_tema
    +string cuerpo_texto
    +date fecha_publicacion
    +int orden
    +string url_video
    +string url_guia
    +string[] resumen
    +string[] palabras_clave
    +json preguntas
}

class BusquedaSinResultado {
    +UUID id_busqueda
    +string palabra
    +int veces
    +bool descartada
    +datetime ultima_vez
}

class ContenidoEducativoEnvio {
    +UUID id
    +UUID id_contenido
    +UUID id_conjunto_residencial
    +UUID enviado_por_id
    +datetime created_at
}

class ContenidoEducativoVisto {
    +UUID id_usuario
    +UUID id_contenido
    +datetime visto_at
}

class ArchivoSubido {
    +UUID id
    +UUID id_usuario
    +string ruta
    +datetime created_at
}

Role "1" --> "*" Usuario
Usuario "1" --> "1" Residente
Usuario "1" --> "1" Reciclador
Usuario "1" --> "1" AdministradorConjunto
Usuario "1" --> "*" PasswordResetToken
Usuario "1" --> "*" EmailVerificationToken
Usuario "1" --> "*" InvitacionAdminConjunto : invita
Usuario "1" --> "*" SolicitudDesvinculacion : resuelve
Usuario "1" --> "*" Novedad : publica
Novedad "1" --> "*" NovedadConjunto : dirige
ConjuntoResidencial "1" --> "*" NovedadConjunto : recibe
Usuario "1" --> "*" Notificacion : emite
Usuario "1" --> "*" NotificacionDestinatario
Usuario "1" --> "*" ConjuntoResidencial : verifica

Localidad "1" --> "*" ConjuntoResidencial
Localidad "1" --> "*" PuntoAcopio
PuntoAcopio "1" --> "*" PuntoAcopioComentario : tiene
Usuario "1" --> "*" PuntoAcopioComentario : escribe
Localidad "1" --> "*" Reciclador

ConjuntoResidencial "1" --> "*" Unidad
Unidad "1" --> "*" Residente

Reciclador "1" --> "*" AuditoriaConjunto

note for RecicladorConjunto "Tabla puente CON atributos propios (fecha_autorizacion, fecha_revocacion, revocado_por_id) — no es un simple N:M (issue de revocación de acceso)"
Reciclador "1" --> "*" RecicladorConjunto
ConjuntoResidencial "1" --> "*" RecicladorConjunto
Usuario "1" --> "*" RecicladorConjunto : revoca

note for AdministradorConjuntoAsignacion "Tabla puente CON atributos propios (fecha_asignacion, fecha_desvinculacion) — no es un simple N:M"
AdministradorConjunto "1" --> "*" AdministradorConjuntoAsignacion
ConjuntoResidencial "1" --> "*" AdministradorConjuntoAsignacion

AdministradorConjunto "1" --> "*" SolicitudDesvinculacion
ConjuntoResidencial "1" --> "*" SolicitudDesvinculacion

ConjuntoResidencial "1" --> "*" AgendaConjunto
Usuario "0..1" --> "*" AgendaConjunto : escribe

Usuario "0..1" --> "*" NovedadEnviada : envia
ConjuntoResidencial "0..1" --> "*" NovedadEnviada

AdministradorConjunto "1" --> "*" Comunicado
ConjuntoResidencial "1" --> "*" Comunicado

Usuario "1" --> "*" InvitacionRecicladorConjunto : invita
InvitacionRecicladorConjunto "*" --> "1" Reciclador
InvitacionRecicladorConjunto "*" --> "1" ConjuntoResidencial

ConjuntoResidencial "1" --> "*" Notificacion
ConjuntoResidencial "1" --> "*" AuditoriaConjunto
Notificacion "1" --> "*" NotificacionDestinatario

CategoriaEducativa "1" --> "*" ContenidoEducativo : agrupa
CategoriaEducativa "1" --> "*" AuditoriaConjunto : clasifica
ContenidoEducativo "1" --> "*" ContenidoEducativoEnvio
ConjuntoResidencial "1" --> "*" ContenidoEducativoEnvio : recibe
Usuario "1" --> "*" ContenidoEducativoEnvio : envia
Usuario "1" --> "*" ContenidoEducativoVisto : abre
ContenidoEducativo "1" --> "*" ContenidoEducativoVisto
Usuario "1" --> "*" ArchivoSubido : sube
```

---

# 📋 Descripción de Clases

## Role

Representa los tipos de usuario disponibles en la plataforma. Catálogo fijo de 4 filas — es una de las 2 únicas tablas del sistema que **no** se migró a UUID (junto con `Localidad`): con solo 4 valores públicamente conocidos, un ID adivinable no representa ningún riesgo real, y migrarla obligaría a reescribir el enum de roles del backend y del frontend sin ningún beneficio de seguridad.

---

## Usuario

Gestiona la autenticación y acceso a la plataforma — es la única tabla que guarda credenciales. El nombre y apellidos de la persona **no** viven aquí: cada rol (Residente, Reciclador, AdministradorConjunto) tiene su propia tabla de perfil, enlazada 1 a 1.

### Responsabilidades

* Registro de usuarios, inicio y cierre de sesión, validación de credenciales.
* Bloqueo temporal de la cuenta tras 5 intentos fallidos de login (`intentos_fallidos`/`bloqueado_hasta`).
* Activación/desactivación manual de una cuenta por el Admin Sistema (`habilitado`) — distinto de `is_active` (verificación de correo al registrarse). Una cuenta con `habilitado = false` no puede iniciar sesión ni renovar su token, sin importar `is_active`.

---

## Residente

Representa los habitantes de los conjuntos residenciales, ligados a una `Unidad` (torre + apartamento) específica.

---

## Reciclador

Representa los recicladores vinculados al sistema. Puede estar autorizado en varios conjuntos (relación N:M vía `recicladores_conjuntos`) y es quien registra las auditorías de desempeño (`AuditoriaConjunto`) de cada conjunto que visita.

---

## AdministradorConjunto

Representa a la persona que gestiona uno o varios conjuntos residenciales por contrato. A diferencia de Residentes/Recicladores, esta cuenta nunca se crea por registro público: solo un Admin_sistema puede originarla, mediante una invitación (`InvitacionAdminConjunto`).

### Responsabilidades

* Administrar los conjuntos que tiene asignados y publicar comunicados dirigidos a ellos.
* Invitar recicladores a trabajar en sus conjuntos.
* Solicitar desvincularse de un conjunto que ya no administra (`SolicitudDesvinculacion`).
* Llevar una agenda privada de temas para el comité de cada conjunto (`AgendaConjunto`).

---

## AdministradorConjuntoAsignacion

Tabla de asociación **con atributos propios** (`fecha_asignacion`, `fecha_desvinculacion`) entre `AdministradorConjunto` y `ConjuntoResidencial`: un administrador puede manejar varios conjuntos a la vez, y un conjunto puede tener más de un administrador asignado a lo largo del tiempo (uno activo, otros históricos). Un índice único parcial garantiza que solo exista **una** asignación activa por conjunto en un momento dado.

---

## RecicladorConjunto

Tabla de asociación **con atributos propios** (`fecha_autorizacion`, `fecha_revocacion`, `revocado_por_id`) entre `Reciclador` y `ConjuntoResidencial` — mismo patrón que `AdministradorConjuntoAsignacion`. Antes era una tabla puente plana sin historial; se convirtió en esta entidad para que un Admin de Conjunto pueda revocar el acceso de un reciclador sin borrar el vínculo (HU-038): la fila queda marcada como revocada, con fecha y quién lo hizo, en vez de desaparecer. Un índice único parcial garantiza que solo exista **una** autorización activa por pareja reciclador/conjunto en un momento dado — el mismo reciclador puede ser invitado de nuevo después de una revocación, generando una fila nueva.

---

## InvitacionAdminConjunto

Representa una invitación que el Admin_sistema envía por correo a una persona para que se convierta en Administrador de Conjunto. Al aceptarla (con un token único, antes de expirar) se crea la cuenta nueva — la contraseña la define únicamente la persona invitada.

---

## InvitacionRecicladorConjunto

Representa la solicitud de autorización que un Admin_conjunto envía a un Reciclador ya existente para que trabaje en su conjunto. A diferencia de la anterior, aquí el reciclador ya tiene cuenta: aceptar solo crea el vínculo en `recicladores_conjuntos`. Puede quedar `PENDIENTE`, `ACEPTADA` o `RECHAZADA`.

---

## SolicitudDesvinculacion

Representa la solicitud que un Admin_conjunto envía para dejar de administrar un conjunto (RQF-016). Requiere aprobación del Admin_sistema — evita que un conjunto quede sin administrador sin aviso previo. Un índice único parcial impide más de una solicitud `PENDIENTE` a la vez para el mismo (administrador, conjunto).

---

## AgendaConjunto

Representa un tema de la agenda **privada** del Admin_conjunto para un conjunto (RQF-020) — algo que le pidieron y quiere llevar al comité, con foto opcional. Su `estado` es `PENDIENTE` o `ARCHIVADA`; cuando el comité lo resuelve, se archiva (queda como historial y se puede restaurar) en vez de borrarse. Nunca genera notificaciones ni la ve nadie más.

---

## NovedadEnviada

Representa una consulta de soporte que un Residente, Reciclador o Admin_conjunto le **envía** al Admin_sistema (RQF-021) — la dirección contraria a `Novedad`. Su `estado` es `NUEVA`, `EN_REVISION` o `RESUELTA`, y su `prioridad` (`ALTA`, `MEDIA` o `BAJA`) la calcula el sistema según el `motivo` elegido. El Admin_sistema la atiende en la pestaña "Soporte técnico" (las `SolicitudDesvinculacion` van en su propia pestaña "Desvinculaciones"): cambia su estado, corrige la prioridad y le responde al autor, que ve la respuesta en su historial; una consulta no se aprueba ni se rechaza.

---

## Comunicado

Representa los avisos que un Admin_conjunto publica para los residentes y/o recicladores de **su** conjunto (RQF-014) — texto, imagen, video, PDF u office adjunto, con un tipo (`INFORMATIVO`, `URGENTE`, `CONVOCATORIA`, `MANTENIMIENTO`, `RECICLAJE`) y una fecha de expiración automática.

---

## Novedad

Representa los avisos de alcance general que el Admin_sistema publica (RQF-015) — no ligados a un conjunto específico, dirigidos a todos los usuarios o a un rol concreto (`alcance`). Puede archivarse manualmente antes de expirar.

---

## Notificacion / NotificacionDestinatario

Representa los avisos automáticos del sistema (llegada del reciclador, SHUT lleno/vaciado) enviados a los usuarios de un conjunto. `Notificacion` guarda el evento una sola vez; `NotificacionDestinatario` es la tabla — con **llave primaria compuesta** (`id_notificacion` + `id_usuario`) — que registra si cada destinatario ya la leyó.

---

## AuditoriaConjunto

Representa la calificación de desempeño que un Reciclador registra tras visitar un conjunto (RQF-009/RQF-013): un nivel (`BUENA`, `REGULAR`, `DEFICIENTE`), un tema educativo relacionado, y hasta 3 fotos de evidencia (solo la primera es obligatoria). `orden_interno` es un contador autoincremental aparte de la UUID (que no es ordenable) — permite mostrar el historial de auditorías de un conjunto en el orden real en que ocurrieron.

---

## PasswordResetToken / EmailVerificationToken

Tokens de un solo uso (`used: bool`), con expiración, para los flujos de recuperación de contraseña (1 hora) y verificación de correo al registrarse (24 horas). Estructura idéntica entre ambas; solo cambia su duración y qué acción disparan al usarse.

---

## TokenRevocado

Lista negra de tokens JWT invalidados por un logout real en el servidor (HU-008/RQF-007). Guarda el `jti` (identificador único que cada token lleva desde que se emite) y su fecha de expiración original — es la única tabla del sistema sin ninguna relación hacia otra, y la única cuya llave primaria (`jti`) no se genera con `generar_uuid4()` propio: viene ya incluida dentro del JWT.

---

## ConjuntoResidencial

Representa los conjuntos registrados en la plataforma — 14.515 filas reales importadas de datos abiertos de la Alcaldía de Bogotá. `verificado` indica si el conjunto puede recibir residentes; solo un Admin_sistema puede verificarlo (`verificado_por_id`). `codigo_acceso` es un código único que el Admin de Conjunto reparte fuera de la app (cartelera, grupo del conjunto) para que un Residente demuestre que de verdad vive ahí al registrarse.

---

## Unidad

Representa apartamentos o unidades habitacionales (torre + apto) dentro de un conjunto — asocia a los residentes con su conjunto.

---

## PuntoAcopio

Representa los puntos ECA (Estación de Clasificación y Aprovechamiento) autorizados para entrega de material reciclable — salen del inventario vigente de la UAESP (Resolución 698 de 2023, versión corregida entregada el 1 de diciembre de 2026: 798 ECA en 18 de las 20 localidades; detalle y licencia en `docs/gestion-proyecto/datos/fuente-datos-puntos-acopio-eca.md`). `numero_resolucion` identifica cada ECA del inventario (única en el Excel corregido) y permite repetir la importación sin duplicar; `correo_contacto`, `latitud` y `longitud` también vienen del inventario (no hay columna de organización: la UAESP dijo que no es oficial y el nombre ya la trae). Los cuatro son opcionales y quedan en `NULL` en un punto creado a mano por el Admin Sistema; la edición no los toca. `activo` es un soft-delete (HU-017): un punto dado de baja por el Admin Sistema no se borra ni deja de aparecer en el panel de administración, pero sí desaparece del directorio público hasta que se reactive. `url_foto` es una foto opcional (issue #581) que sube el Admin Sistema y se ve en la ficha del punto.

---

## PuntoAcopioComentario

Nota interna del Admin Sistema sobre un punto de acopio (RQF-011), con autor y fecha — incluye el "motivo del cambio" que se escribe al editar el punto. Solo la ve el Admin Sistema. Se borra junto con el punto; si se borra la cuenta del autor, `id_autor` queda `NULL` y el comentario se conserva.

---

## ContenidoEducativo

Representa los módulos educativos publicados en la plataforma — texto, video y guía descargable, organizados por módulo/categoría.

---

## BusquedaSinResultado

Palabra que se buscó en «Aprende a reciclar» sin encontrar ninguna lección, con cuántas veces (issue #961). No guarda quién buscó.

---

## ContenidoEducativoEnvio

Registra que el Admin Sistema envió un módulo del catálogo a mano a un conjunto puntual (RQF-013, Flujo C) — independiente de la recomendación automática que dispara una auditoría Regular/Mala. `enviado_por_id` queda `NULL` si el usuario que lo envió se elimina después, para no perder el historial del envío.

---

## ContenidoEducativoVisto

Un módulo del catálogo que un Residente ya abrió (issue #545). Una fila por Residente y módulo (clave compuesta `id_usuario` + `id_contenido`): abrir la misma lección otra vez no duplica nada. "Visto" significa que abrió la lección, no que vio el video completo. Alimenta "Visto" en cada tarjeta y el avance de "Aprende a reciclar".

---

## ArchivoSubido

Un registro por cada archivo que alguien sube con `POST /uploads/adjunto`: quién lo subió, la ruta pública y cuándo. Sirve para la cuota de subidas por usuario y para saber de quién es cada archivo. No es una referencia de uso: `limpiar_adjuntos` la ignora a propósito.

---

## Localidad

Catálogo fijo de las 20 localidades de Bogotá. Junto con `Role`, es la única tabla que se quedó con llave primaria `Integer` — es información pública (todo el mundo sabe que hay 20 localidades), así que no hay nada que un ID adivinable pudiera exponer.

---

# 🔗 Relaciones Entre Clases

| Clase Origen               | Clase Destino                    | Relación |
| --------------------------- | --------------------------------- | -------- |
| Role                        | Usuario                           | 1 : N    |
| Usuario                     | Residente                         | 1 : 1    |
| Usuario                     | Reciclador                        | 1 : 1    |
| Usuario                     | AdministradorConjunto             | 1 : 1    |
| Usuario                     | PasswordResetToken                | 1 : N    |
| Usuario                     | EmailVerificationToken            | 1 : N    |
| Usuario                     | InvitacionAdminConjunto           | 1 : N (invita) |
| Usuario                     | SolicitudDesvinculacion           | 1 : N (resuelve) |
| Usuario                     | Novedad                           | 1 : N (publica) |
| Usuario                     | Notificacion                      | 1 : N (emite) |
| Usuario                     | NotificacionDestinatario          | 1 : N    |
| Usuario                     | ConjuntoResidencial               | 1 : N (verifica) |
| Localidad                   | ConjuntoResidencial               | 1 : N    |
| Localidad                   | PuntoAcopio                       | 1 : N    |
| PuntoAcopio                 | PuntoAcopioComentario             | 1 : N    |
| Usuario                     | PuntoAcopioComentario             | 1 : N (escribe) |
| Usuario                     | ArchivoSubido                     | 1 : N (sube) |
| Usuario                     | ContenidoEducativoVisto           | 1 : N (abre) |
| ContenidoEducativo          | ContenidoEducativoVisto           | 1 : N    |
| Localidad                   | Reciclador                        | 1 : N    |
| ConjuntoResidencial         | Unidad                            | 1 : N    |
| Unidad                      | Residente                         | 1 : N    |
| Reciclador                  | RecicladorConjunto                | 1 : N    |
| ConjuntoResidencial         | RecicladorConjunto                | 1 : N    |
| Usuario                     | RecicladorConjunto                | 1 : N (revoca) |
| Reciclador                  | AuditoriaConjunto                 | 1 : N    |
| AdministradorConjunto       | AdministradorConjuntoAsignacion   | 1 : N    |
| ConjuntoResidencial         | AdministradorConjuntoAsignacion   | 1 : N    |
| AdministradorConjunto       | SolicitudDesvinculacion           | 1 : N    |
| ConjuntoResidencial         | SolicitudDesvinculacion           | 1 : N    |
| ConjuntoResidencial         | AgendaConjunto                    | 1 : N    |
| Usuario                     | AgendaConjunto                    | 1 : N (escribe) |
| Usuario                     | NovedadEnviada                    | 1 : N (envía) |
| ConjuntoResidencial         | NovedadEnviada                    | 1 : N (opcional) |
| AdministradorConjunto       | Comunicado                        | 1 : N    |
| ConjuntoResidencial         | Comunicado                        | 1 : N    |
| Reciclador                  | InvitacionRecicladorConjunto      | 1 : N    |
| ConjuntoResidencial         | InvitacionRecicladorConjunto      | 1 : N    |
| Usuario                     | InvitacionRecicladorConjunto      | 1 : N (invita) |
| ConjuntoResidencial         | Notificacion                      | 1 : N    |
| ConjuntoResidencial         | AuditoriaConjunto                 | 1 : N    |
| Notificacion                | NotificacionDestinatario          | 1 : N    |

---

# 📌 Observaciones

* El modelo sigue una estructura orientada a objetos alineada con la base de datos del proyecto (`be/app/models/`).
* Solo `Role` y `Localidad` usan llave primaria `Integer` — las demás 28 tablas usan `UUID` versión 4 (`generar_uuid4()`). El proyecto migró de UUIDv7 a UUIDv4 (issue #167): v7 sigue sin ser adivinable, pero codifica la marca de tiempo de creación dentro del propio ID — v4 no filtra esa información.
* Las clases `Residente`, `Reciclador` y `AdministradorConjunto` representan perfiles especializados asociados 1:1 a un `Usuario`, uno por cada rol (2, 3 y 4 respectivamente). El rol 1 (Admin_sistema) no tiene una clase de perfil propia: sus datos viven directamente en `Usuario`.
* `AdministradorConjunto` nunca se crea por registro público — únicamente mediante `InvitacionAdminConjunto`, aceptada con un token de un solo uso.
* Las relaciones N:M con historial propio (`AdministradorConjuntoAsignacion` entre `AdministradorConjunto`↔`ConjuntoResidencial`, y `RecicladorConjunto` entre `Reciclador`↔`ConjuntoResidencial`) se dibujan como entidad completa, no como asociación directa, porque ambas tienen atributos propios (fechas de asignación/revocación) — no son simples tablas puente.
* `NotificacionDestinatario` tiene llave primaria **compuesta** (`id_notificacion` + `id_usuario`), no un `id` propio.
* `TokenRevocado` es la única entidad sin ninguna relación — es una lista negra de propósito único (invalidar tokens al cerrar sesión), no forma parte del modelo de dominio de reciclaje.
* Las relaciones mantienen coherencia con el modelo entidad-relación definido para VerdeApp.
