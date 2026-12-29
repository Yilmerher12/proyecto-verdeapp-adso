# Sistema de Gestión de Reciclaje para Conjuntos Residenciales

> **Nota (2026-09-08)**: este diagrama estaba muy desactualizado — solo documentaba 16 de las 22 tablas reales (le faltaban `auditorias_conjunto`, `comunicados`, `novedades`, `solicitudes_desvinculacion`, `password_reset_tokens`, `email_verification_tokens`, `tokens_revocados`), y todos los IDs seguían marcados como `INT` desde antes de cualquier migración a UUID. Se reconstruyó leyendo directamente `be/app/models/*.py`, mismo criterio que ya se había aplicado en `diagrama-clases.md` el 28 de agosto.

> **Nota (2026-11-20)**: se comparó este diagrama, columna por columna y relación por relación, contra `Base.metadata` de SQLAlchemy (las 30 tablas de `be/app/models/`). Se agregó `usuarios.version_sesion`, `agenda_conjunto.archivado_en`, las 5 columnas del inventario ECA en `puntos_acopios` y la relación `usuarios` → `invitaciones_reciclador_conjunto`. El modelo relacional (llaves, tipos y restricciones) está en [`diagrama-mr.md`](diagrama-mr.md).

El sistema permite:

* Administrar usuarios y roles (Administrador del Sistema, Administrador de Conjunto, Reciclador, Residente).
* Gestionar residentes y sus unidades dentro de un conjunto.
* Gestionar recicladores y su autorización — con historial — en uno o varios conjuntos.
* Registrar conjuntos residenciales verificados y sus unidades.
* Administrar puntos de acopio (ECA) por localidad.
* Publicar contenido educativo, comunicados de conjunto y novedades generales.
* Coordinar notificaciones automáticas (llegada del reciclador, SHUT lleno/vaciado) y auditorías de desempeño.

---

# Tecnologías Utilizadas

| Categoría            | Tecnología   |
| --------------------- | ------------ |
| Frontend             | React        |
| Lenguaje Frontend    | TypeScript   |
| Build Tool           | Vite         |
| Estilos              | Tailwind CSS |
| Backend              | FastAPI      |
| Lenguaje Backend     | Python       |
| Base de Datos        | PostgreSQL   |
| Control de Versiones | Git          |
| Repositorio          | GitHub       |

---

# Modelo Entidad Relación

```mermaid
erDiagram

    ROLES {
        INT id_rol PK
        VARCHAR tipo_rol
    }

    LOCALIDADES {
        INT id_localidad PK
        VARCHAR nombre_localidad
    }

    USUARIOS {
        UUID id_usuario PK
        INT id_rol FK
        VARCHAR correo_electronico
        VARCHAR password
        BOOLEAN is_active
        BOOLEAN habilitado
        TIMESTAMP fecha_desactivacion
        VARCHAR motivo_desactivacion
        VARCHAR locale
        INT intentos_fallidos
        TIMESTAMP bloqueado_hasta
        INT version_sesion
        VARCHAR foto_perfil_url
    }

    RESIDENTES {
        UUID id_residente PK
        UUID id_usuario FK
        UUID id_unidad FK
        VARCHAR nombre
        VARCHAR apellidos
        VARCHAR numero_telefonico
    }

    RECICLADORES {
        UUID id_reciclador PK
        UUID id_usuario FK
        INT localidad_id FK
        VARCHAR nombre
        VARCHAR apellidos
        VARCHAR asociacion
        VARCHAR numero_telefonico
        BOOLEAN mostrar_contacto_directorio
    }

    ADMINISTRADORES_CONJUNTO {
        UUID id_administrador PK
        UUID id_usuario FK
        VARCHAR nombre
        VARCHAR apellidos
        VARCHAR numero_telefonico
    }

    CONJUNTOS_RESIDENCIALES {
        UUID id_conjunto_residencial PK
        INT id_localidad FK
        VARCHAR nombre_conjunto
        VARCHAR nit
        VARCHAR direccion
        INT total_apartamentos
        BOOLEAN verificado
        UUID verificado_por_id FK
        VARCHAR codigo_acceso
    }

    UNIDADES {
        UUID id_unidad PK
        UUID id_conjunto_residencial FK
        VARCHAR torre
        VARCHAR apto
    }

    PUNTOS_ACOPIOS {
        UUID id_punto_acopio PK
        INT id_localidad FK
        VARCHAR nombre
        VARCHAR nombre_encargado
        VARCHAR direccion
        VARCHAR telefono_contacto
        VARCHAR url_foto
        BOOLEAN activo
        VARCHAR numero_resolucion
        VARCHAR correo_contacto
        NUMERIC latitud
        NUMERIC longitud
    }

    PUNTOS_ACOPIO_COMENTARIOS {
        UUID id_comentario PK
        UUID id_punto_acopio FK
        UUID id_autor FK
        TEXT texto
        TIMESTAMP created_at
    }

    CATEGORIAS_EDUCATIVAS {
        UUID id_categoria PK
        VARCHAR nombre
        VARCHAR frase
        VARCHAR url_portada
        INTEGER orden
        BOOLEAN auditable
        VARCHAR nombre_corto
    }

    CONTENIDO_EDUCATIVO {
        UUID id_contenido PK
        UUID id_categoria FK
        VARCHAR titulo_tema
        TEXT cuerpo_texto
        DATE fecha_publicacion
        INTEGER orden
        VARCHAR url_video
        VARCHAR url_guia
        VARCHAR[] resumen
        JSONB preguntas
    }

    CONTENIDO_EDUCATIVO_ENVIOS {
        UUID id PK
        UUID id_contenido FK
        UUID id_conjunto_residencial FK
        UUID enviado_por_id FK
        TIMESTAMP created_at
    }

    CONTENIDO_EDUCATIVO_VISTOS {
        UUID id_usuario PK, FK
        UUID id_contenido PK, FK
        TIMESTAMP visto_at
    }

    RECICLADORES_CONJUNTOS {
        UUID id PK
        UUID id_reciclador FK
        UUID id_conjunto_residencial FK
        TIMESTAMP fecha_autorizacion
        TIMESTAMP fecha_revocacion
        UUID revocado_por_id FK
    }

    ADMINISTRADORES_CONJUNTOS {
        UUID id_administrador_conjunto PK
        UUID id_administrador FK
        UUID id_conjunto_residencial FK
        TIMESTAMP fecha_asignacion
        TIMESTAMP fecha_desvinculacion
    }

    INVITACIONES_ADMIN_CONJUNTO {
        UUID id PK
        VARCHAR correo_electronico
        VARCHAR token
        TEXT conjuntos_asignados
        UUID invitado_por_id FK
        TIMESTAMP expires_at
        BOOLEAN used
        TIMESTAMP created_at
    }

    INVITACIONES_RECICLADOR_CONJUNTO {
        UUID id PK
        UUID id_reciclador FK
        UUID id_conjunto_residencial FK
        UUID invitado_por_id FK
        VARCHAR estado
        TIMESTAMP expires_at
        TIMESTAMP created_at
    }

    SOLICITUDES_DESVINCULACION {
        UUID id PK
        UUID id_administrador FK
        UUID id_conjunto_residencial FK
        TEXT motivo
        VARCHAR estado
        TEXT motivo_rechazo
        TIMESTAMP created_at
        TIMESTAMP resuelta_at
        UUID resuelta_por_id FK
    }

    AGENDA_CONJUNTO {
        UUID id PK
        UUID id_conjunto_residencial FK
        UUID autor_id FK
        TEXT texto
        VARCHAR url_evidencia
        VARCHAR estado
        TIMESTAMP created_at
        TIMESTAMP archivado_en
    }

    NOVEDADES_ENVIADAS {
        UUID id PK
        UUID autor_id FK
        UUID id_conjunto_residencial FK
        TEXT texto
        VARCHAR url_imagen
        VARCHAR motivo
        VARCHAR prioridad
        VARCHAR estado
        TEXT respuesta
        TIMESTAMP respondida_at
        TIMESTAMP created_at
        TIMESTAMP resuelta_at
    }

    COMUNICADOS {
        UUID id_comunicado PK
        UUID id_conjunto_residencial FK
        UUID id_administrador FK
        VARCHAR destinatarios
        VARCHAR tipo
        TEXT texto
        VARCHAR url_adjunto
        DATE fecha_evento
        TIMESTAMP fecha_expiracion
        TIMESTAMP created_at
        TIMESTAMP fecha_edicion
    }

    NOVEDADES {
        UUID id_novedad PK
        UUID id_admin_sistema FK
        VARCHAR alcance
        TEXT texto
        VARCHAR url_adjunto
        VARCHAR url_video
        TIMESTAMP fecha_expiracion
        TIMESTAMP created_at
        TIMESTAMP fecha_edicion
        TIMESTAMP fecha_archivado
    }

    NOVEDADES_CONJUNTOS {
        UUID id_novedad PK,FK
        UUID id_conjunto_residencial PK,FK
    }

    NOTIFICACIONES {
        UUID id PK
        VARCHAR tipo
        UUID id_conjunto_residencial FK
        UUID id_emisor FK
        TEXT mensaje
        UUID id_referencia
        TIMESTAMP created_at
    }

    NOTIFICACIONES_DESTINATARIOS {
        UUID id_notificacion PK,FK
        UUID id_usuario PK,FK
        BOOLEAN leida
        TIMESTAMP leida_at
    }

    AUDITORIAS_CONJUNTO {
        UUID id_auditoria PK
        UUID id_reciclador FK
        UUID id_conjunto_residencial FK
        VARCHAR nivel_desempeno
        UUID id_categoria FK
        TEXT descripcion
        VARCHAR ruta_evidencia
        VARCHAR ruta_evidencia_2
        VARCHAR ruta_evidencia_3
        TIMESTAMP created_at
        BIGINT orden_interno
    }

    PASSWORD_RESET_TOKENS {
        UUID id PK
        UUID id_usuario FK
        VARCHAR token
        TIMESTAMP expires_at
        BOOLEAN used
        TIMESTAMP created_at
    }

    EMAIL_VERIFICATION_TOKENS {
        UUID id PK
        UUID id_usuario FK
        VARCHAR token
        TIMESTAMP expires_at
        BOOLEAN used
        TIMESTAMP created_at
    }

    TOKENS_REVOCADOS {
        UUID jti PK
        TIMESTAMP expira_en
    }

    ARCHIVOS_SUBIDOS {
        UUID id PK
        UUID id_usuario FK
        VARCHAR ruta
        TIMESTAMP created_at
    }

    ROLES ||--o{ USUARIOS : posee

    USUARIOS ||--|| RESIDENTES : pertenece
    USUARIOS ||--|| RECICLADORES : pertenece
    USUARIOS ||--|| ADMINISTRADORES_CONJUNTO : pertenece
    USUARIOS ||--o{ PASSWORD_RESET_TOKENS : solicita
    USUARIOS ||--o{ EMAIL_VERIFICATION_TOKENS : solicita
    USUARIOS ||--o{ INVITACIONES_ADMIN_CONJUNTO : invita
    USUARIOS ||--o{ INVITACIONES_RECICLADOR_CONJUNTO : invita_reciclador
    USUARIOS ||--o{ SOLICITUDES_DESVINCULACION : resuelve
    USUARIOS ||--o{ ARCHIVOS_SUBIDOS : sube
    USUARIOS ||--o{ NOVEDADES : publica
    NOVEDADES ||--o{ NOVEDADES_CONJUNTOS : dirige
    CONJUNTOS_RESIDENCIALES ||--o{ NOVEDADES_CONJUNTOS : recibe
    USUARIOS ||--o{ NOTIFICACIONES : emite
    USUARIOS ||--o{ NOTIFICACIONES_DESTINATARIOS : recibe
    USUARIOS ||--o{ CONJUNTOS_RESIDENCIALES : verifica
    USUARIOS ||--o{ RECICLADORES_CONJUNTOS : revoca

    LOCALIDADES ||--o{ CONJUNTOS_RESIDENCIALES : contiene
    LOCALIDADES ||--o{ PUNTOS_ACOPIOS : contiene
    PUNTOS_ACOPIOS ||--o{ PUNTOS_ACOPIO_COMENTARIOS : tiene
    USUARIOS |o--o{ PUNTOS_ACOPIO_COMENTARIOS : escribe
    LOCALIDADES ||--o{ RECICLADORES : ubica

    CONJUNTOS_RESIDENCIALES ||--o{ UNIDADES : tiene
    UNIDADES ||--o{ RESIDENTES : habita

    RECICLADORES ||--o{ RECICLADORES_CONJUNTOS : autoriza
    CONJUNTOS_RESIDENCIALES ||--o{ RECICLADORES_CONJUNTOS : asocia

    RECICLADORES ||--o{ AUDITORIAS_CONJUNTO : registra
    CONJUNTOS_RESIDENCIALES ||--o{ AUDITORIAS_CONJUNTO : recibe

    ADMINISTRADORES_CONJUNTO ||--o{ ADMINISTRADORES_CONJUNTOS : administra
    CONJUNTOS_RESIDENCIALES ||--o{ ADMINISTRADORES_CONJUNTOS : asignado

    ADMINISTRADORES_CONJUNTO ||--o{ SOLICITUDES_DESVINCULACION : solicita
    CONJUNTOS_RESIDENCIALES ||--o{ SOLICITUDES_DESVINCULACION : origina

    CONJUNTOS_RESIDENCIALES ||--o{ AGENDA_CONJUNTO : agenda
    USUARIOS |o--o{ AGENDA_CONJUNTO : escribe

    USUARIOS |o--o{ NOVEDADES_ENVIADAS : envia
    CONJUNTOS_RESIDENCIALES |o--o{ NOVEDADES_ENVIADAS : menciona

    ADMINISTRADORES_CONJUNTO ||--o{ COMUNICADOS : publica
    CONJUNTOS_RESIDENCIALES ||--o{ COMUNICADOS : recibe

    RECICLADORES ||--o{ INVITACIONES_RECICLADOR_CONJUNTO : recibe
    CONJUNTOS_RESIDENCIALES ||--o{ INVITACIONES_RECICLADOR_CONJUNTO : origina

    CONJUNTOS_RESIDENCIALES ||--o{ NOTIFICACIONES : genera
    NOTIFICACIONES ||--o{ NOTIFICACIONES_DESTINATARIOS : envia

    CATEGORIAS_EDUCATIVAS ||--o{ CONTENIDO_EDUCATIVO : agrupa
    CATEGORIAS_EDUCATIVAS ||--o{ AUDITORIAS_CONJUNTO : clasifica
    CONTENIDO_EDUCATIVO ||--o{ CONTENIDO_EDUCATIVO_ENVIOS : se_envia
    CONJUNTOS_RESIDENCIALES ||--o{ CONTENIDO_EDUCATIVO_ENVIOS : recibe
    USUARIOS ||--o{ CONTENIDO_EDUCATIVO_ENVIOS : envia
    CONTENIDO_EDUCATIVO ||--o{ CONTENIDO_EDUCATIVO_VISTOS : se_abre
    USUARIOS ||--o{ CONTENIDO_EDUCATIVO_VISTOS : abre
```

---

# Arquitectura General

```text
ROLES
   │
   ▼
USUARIOS ── PASSWORD_RESET_TOKENS / EMAIL_VERIFICATION_TOKENS
   │
   ├── RESIDENTES
   ├── RECICLADORES
   └── ADMINISTRADORES_CONJUNTO
              │
              ├── ADMINISTRADORES_CONJUNTOS ── CONJUNTOS_RESIDENCIALES
              ├── SOLICITUDES_DESVINCULACION ── CONJUNTOS_RESIDENCIALES
              ├── AGENDA_CONJUNTO ── CONJUNTOS_RESIDENCIALES
              └── COMUNICADOS ── CONJUNTOS_RESIDENCIALES

LOCALIDADES
   │
   ├── CONJUNTOS_RESIDENCIALES
   │          │
   │          ▼
   │      UNIDADES
   │          │
   │          ▼
   │     RESIDENTES
   │
   ├── PUNTOS_ACOPIOS
   │
   └── RECICLADORES

RECICLADORES
      ▲
      │
      ▼
RECICLADORES_CONJUNTOS  (con historial: fecha_autorizacion / fecha_revocacion / revocado_por_id)
      ▲
      │
      ▼
CONJUNTOS_RESIDENCIALES ── AUDITORIAS_CONJUNTO ── RECICLADORES

USUARIOS ── INVITACIONES_ADMIN_CONJUNTO
RECICLADORES + CONJUNTOS_RESIDENCIALES ── INVITACIONES_RECICLADOR_CONJUNTO

CONJUNTOS_RESIDENCIALES
   │
   ▼
NOTIFICACIONES
   │
   ▼
NOTIFICACIONES_DESTINATARIOS ── USUARIOS

USUARIOS (Admin_sistema) ── NOVEDADES

TOKENS_REVOCADOS  (lista negra de JWT, sin relación a otras tablas)

USUARIOS ── ARCHIVOS_SUBIDOS  (registro de quién subió cada adjunto, para la cuota de subidas)

CONTENIDO_EDUCATIVO
   │
   ▼
CONTENIDO_EDUCATIVO_ENVIOS ── CONJUNTOS_RESIDENCIALES / USUARIOS (quién lo envió)

CONTENIDO_EDUCATIVO ──▶ CONTENIDO_EDUCATIVO_VISTOS ◀── USUARIOS (qué Residente abrió qué módulo)
```

---

# Diccionario de Datos

## roles

| Campo    | Tipo    |
| -------- | ------- |
| id_rol   | INT     |
| tipo_rol | VARCHAR |

---

## localidades

| Campo            | Tipo    |
| ---------------- | ------- |
| id_localidad     | INT     |
| nombre_localidad | VARCHAR |

---

## usuarios

| Campo              | Tipo      |
| ------------------ | --------- |
| id_usuario         | UUID      |
| id_rol             | INT       |
| correo_electronico | VARCHAR   |
| password           | VARCHAR   |
| is_active          | BOOLEAN   |
| habilitado         | BOOLEAN   |
| fecha_desactivacion | TIMESTAMP |
| motivo_desactivacion | VARCHAR  |
| locale             | VARCHAR   |
| intentos_fallidos  | INT       |
| bloqueado_hasta    | TIMESTAMP |
| version_sesion     | INT       |
| foto_perfil_url    | VARCHAR   |

`version_sesion` es un contador que sube cada vez que el usuario cambia o restablece su contraseña (issue #308). Cada JWT lleva la versión vigente al emitirse y se rechaza si ya no coincide, así que cambiar la contraseña cierra las sesiones abiertas en otros equipos.

`is_active` refleja si el correo ya fue verificado al registrarse; `habilitado` es un interruptor manual aparte, que solo el Admin Sistema puede apagar (RQF: gestión de usuarios). Una cuenta puede tener `is_active = true` y `habilitado = false` — no puede iniciar sesión de todas formas. Al desactivarla se guardan `fecha_desactivacion` y `motivo_desactivacion` (opcional, máx. 200 caracteres); al reactivarla se borran.

---

## residentes

| Campo             | Tipo    |
| ----------------- | ------- |
| id_residente      | UUID    |
| id_usuario        | UUID    |
| id_unidad         | UUID    |
| nombre            | VARCHAR |
| apellidos         | VARCHAR |
| numero_telefonico | VARCHAR |

---

## recicladores

| Campo                       | Tipo    |
| ---------------------------- | ------- |
| id_reciclador                | UUID    |
| id_usuario                   | UUID    |
| localidad_id                 | INT     |
| nombre                       | VARCHAR |
| apellidos                    | VARCHAR |
| asociacion                   | VARCHAR |
| numero_telefonico            | VARCHAR |
| mostrar_contacto_directorio  | BOOLEAN |

`localidad_id` es opcional (`NULL` permitido) — un reciclador puede no tener localidad asignada. `mostrar_contacto_directorio` controla si su teléfono se expone en el Directorio (privacidad, apagado por defecto).

---

## administradores_conjunto

| Campo             | Tipo    |
| ----------------- | ------- |
| id_administrador  | UUID    |
| id_usuario        | UUID    |
| nombre            | VARCHAR |
| apellidos         | VARCHAR |
| numero_telefonico | VARCHAR |

---

## conjuntos_residenciales

| Campo                   | Tipo    |
| ----------------------- | ------- |
| id_conjunto_residencial | UUID    |
| id_localidad            | INT     |
| nombre_conjunto         | VARCHAR |
| nit                     | VARCHAR |
| direccion               | VARCHAR |
| total_apartamentos      | INT     |
| verificado              | BOOLEAN |
| verificado_por_id       | UUID    |
| codigo_acceso           | VARCHAR |

`codigo_acceso` es único por conjunto — el Admin de Conjunto lo reparte fuera de la app para que un Residente demuestre que vive ahí al registrarse.

`total_apartamentos` (opcional, entre 1 y 20000) lo escribe el Admin de Conjunto; con él su panel calcula cuántos apartamentos ya tienen residentes registrados y cuántos faltan (HU-044). `NULL` = todavía no definido.

---

## unidades

| Campo                   | Tipo    |
| ----------------------- | ------- |
| id_unidad               | UUID    |
| id_conjunto_residencial | UUID    |
| torre                   | VARCHAR |
| apto                    | VARCHAR |

---

## puntos_acopios

| Campo             | Tipo    |
| ----------------- | ------- |
| id_punto_acopio   | UUID    |
| id_localidad      | INT     |
| nombre            | VARCHAR |
| nombre_encargado  | VARCHAR |
| direccion         | VARCHAR |
| telefono_contacto | VARCHAR |
| url_foto          | VARCHAR |
| activo            | BOOLEAN |
| numero_resolucion | VARCHAR (único, opcional) |
| correo_contacto   | VARCHAR (opcional) |
| latitud           | NUMERIC(10,7) (opcional) |
| longitud          | NUMERIC(10,7) (opcional) |

Las cuatro últimas columnas vienen del inventario de ECA de la UAESP (Resolución 698 de 2023, issue #664) y quedan en `NULL` en un punto creado a mano. `numero_resolucion` es la clave con la que la importación reconoce cada ECA (único). La columna `organizacion` se quitó en el issue #757: la UAESP aclaró que no es un dato oficial y el nombre de cada ECA ya la trae.

`activo` es un soft-delete (HU-017): un punto dado de baja no se borra, solo deja de verse en el directorio público hasta reactivarse. `url_foto` es opcional (issue #581): la sube el Admin del Sistema desde el formulario del punto y se ve en la ficha para los tres roles; si es `NULL` se muestra un dibujo por defecto.

---

## puntos_acopio_comentarios

| Campo            | Tipo      |
| ---------------- | --------- |
| id_comentario    | UUID      |
| id_punto_acopio  | UUID      |
| id_autor         | UUID      |
| texto            | TEXT      |
| created_at       | TIMESTAMP |

Comentarios internos del Admin Sistema sobre un punto de acopio (RQF-011): notas y el "motivo del cambio" que se escribe al editar. Se borran con el punto (ON DELETE CASCADE); si se borra la cuenta del autor, `id_autor` queda `NULL` y el comentario se conserva (ON DELETE SET NULL).

---

## contenido_educativo

| Campo             | Tipo    |
| ----------------- | ------- |
| id_contenido      | UUID    |
| id_categoria      | UUID    |
| titulo_tema       | VARCHAR |
| cuerpo_texto      | TEXT    |
| fecha_publicacion | DATE    |
| orden             | INTEGER |
| url_video         | VARCHAR |
| url_guia          | VARCHAR |
| resumen           | VARCHAR[] |
| palabras_clave    | VARCHAR[] |
| preguntas         | JSONB   |

`orden` es la posición del módulo dentro de su categoría (1 es el primero que se lee); el servicio le pone el siguiente número al crearlo, así que queda al final. `cuerpo_texto` admite Markdown, renderizado en el frontend. `url_guia` puede ser un archivo subido (PDF/imagen) o un link externo. Las imágenes escritas dentro de `cuerpo_texto` solo pueden ser archivos subidos a VerdeApp (`/uploads/adjuntos/...`). `resumen` son hasta 4 puntos y `preguntas`, hasta 7 preguntas del quiz; con menos de 6 el módulo no tiene quiz (issue #960). `palabras_clave` son otras formas de pedir la lección; se escriben en el formulario o se llenan al asignar una búsqueda sin resultado (issues #960 y #961).

---

## busquedas_sin_resultado

| Campo       | Tipo      |
| ----------- | --------- |
| id_busqueda | UUID      |
| palabra     | VARCHAR   |
| veces       | INTEGER   |
| descartada  | BOOLEAN   |
| ultima_vez  | TIMESTAMP |

Lo que se buscó en «Aprende a reciclar» sin encontrar ninguna lección. No se relaciona con ninguna tabla porque no guarda quién buscó.

---

## contenido_educativo_envios

| Campo                   | Tipo      |
| ------------------------ | --------- |
| id                      | UUID      |
| id_contenido            | UUID      |
| id_conjunto_residencial | UUID      |
| enviado_por_id          | UUID      |
| created_at              | TIMESTAMP |

Registra el envío manual de un módulo del catálogo a un conjunto (RQF-013, Flujo C) — el Admin Sistema decide recomendar un módulo aunque no haya habido una auditoría Regular/Mala que lo dispare automáticamente. `enviado_por_id` queda `NULL` si el usuario que lo envió se elimina después (`ON DELETE SET NULL`), para no perder el registro histórico del envío.

---

## contenido_educativo_vistos

| Campo        | Tipo      |
| ------------ | --------- |
| id_usuario   | UUID      |
| id_contenido | UUID      |
| visto_at     | TIMESTAMP |

Los módulos que cada Residente ya abrió en "Aprende a reciclar" (HU-005). La clave primaria es compuesta (`id_usuario`, `id_contenido`): una fila por Residente y módulo, así que abrir la misma lección otra vez no duplica nada. "Visto" significa que abrió la lección, no que reprodujo el video completo. Si se elimina el usuario o el módulo, sus filas se eliminan con él (`ON DELETE CASCADE`). `id_contenido` tiene un índice propio para que el borrado de un módulo no recorra toda la tabla.

---

## auditoria_contenidos

| Campo        | Tipo |
| ------------ | ---- |
| id_auditoria | UUID |
| id_contenido | UUID |

Las lecciones que el Reciclador marcó en «¿Qué falló?» (issue #962). Clave primaria compuesta; sus filas se eliminan con la auditoría o con el módulo (`ON DELETE CASCADE`). Una auditoría sin filas pide repasar toda su categoría.

---

## recicladores_conjuntos

| Campo                   | Tipo      |
| ------------------------ | --------- |
| id                      | UUID      |
| id_reciclador           | UUID      |
| id_conjunto_residencial | UUID      |
| fecha_autorizacion      | TIMESTAMP |
| fecha_revocacion        | TIMESTAMP |
| revocado_por_id         | UUID      |

Tabla de asociación **con historial** (HU-038) — no es una tabla puente simple. `fecha_revocacion` queda `NULL` mientras el acceso está activo; se llena al revocarse, junto con `revocado_por_id`. Un índice único parcial garantiza solo **una** autorización activa por pareja (reciclador, conjunto) a la vez.

---

## administradores_conjuntos

| Campo                     | Tipo      |
| -------------------------- | --------- |
| id_administrador_conjunto | UUID      |
| id_administrador          | UUID      |
| id_conjunto_residencial   | UUID      |
| fecha_asignacion          | TIMESTAMP |
| fecha_desvinculacion      | TIMESTAMP |

Mismo patrón que `recicladores_conjuntos` — historial de asignación/desvinculación, no una tabla puente simple. Índice único parcial: solo un administrador activo por conjunto a la vez.

---

## invitaciones_admin_conjunto

| Campo                | Tipo      |
| --------------------- | --------- |
| id                    | UUID      |
| correo_electronico    | VARCHAR   |
| token                 | VARCHAR   |
| conjuntos_asignados   | TEXT      |
| invitado_por_id       | UUID      |
| expires_at            | TIMESTAMP |
| used                  | BOOLEAN   |
| created_at            | TIMESTAMP |

---

## invitaciones_reciclador_conjunto

| Campo                    | Tipo      |
| ------------------------- | --------- |
| id                        | UUID      |
| id_reciclador             | UUID      |
| id_conjunto_residencial   | UUID      |
| invitado_por_id           | UUID      |
| estado                    | VARCHAR   |
| expires_at                | TIMESTAMP |
| created_at                | TIMESTAMP |

`estado` puede ser `PENDIENTE`, `ACEPTADA` o `RECHAZADA`. Al aceptarse, se crea la fila correspondiente en `recicladores_conjuntos`.

---

## solicitudes_desvinculacion

| Campo                    | Tipo      |
| ------------------------- | --------- |
| id                        | UUID      |
| id_administrador          | UUID      |
| id_conjunto_residencial   | UUID      |
| motivo                    | TEXT      |
| estado                    | VARCHAR   |
| motivo_rechazo            | TEXT      |
| created_at                | TIMESTAMP |
| resuelta_at                | TIMESTAMP |
| resuelta_por_id            | UUID      |

Solicitud de un Admin de Conjunto para dejar de administrar un conjunto (RQF-016) — requiere aprobación del Admin Sistema. Índice único parcial: solo una solicitud `PENDIENTE` a la vez por (administrador, conjunto).

---

## agenda_conjunto

| Campo                    | Tipo      |
| ------------------------- | --------- |
| id                        | UUID      |
| id_conjunto_residencial   | UUID      |
| autor_id                  | UUID      |
| texto                     | TEXT      |
| url_evidencia             | VARCHAR   |
| estado                    | VARCHAR   |
| created_at                | TIMESTAMP |
| archivado_en              | TIMESTAMP |

Temas privados del Admin de Conjunto para llevar al comité de un conjunto (RQF-020). `estado` es `PENDIENTE` o `ARCHIVADA`; `archivado_en` solo tiene valor mientras está archivado. Se borra con el conjunto (`CASCADE`); si se borra el autor, el tema queda sin autor (`SET NULL`).

---

## novedades_enviadas

| Campo                    | Tipo      |
| ------------------------- | --------- |
| id                        | UUID      |
| autor_id                  | UUID      |
| id_conjunto_residencial   | UUID      |
| texto                     | TEXT      |
| url_imagen                | VARCHAR   |
| motivo                    | VARCHAR   |
| prioridad                 | VARCHAR   |
| estado                    | VARCHAR   |
| respuesta                 | TEXT      |
| respondida_at             | TIMESTAMP |
| created_at                | TIMESTAMP |
| resuelta_at               | TIMESTAMP |

Consulta de soporte que un Residente, Reciclador o Admin de Conjunto le envía al Admin Sistema (RQF-021). `estado` es `NUEVA`, `EN_REVISION` o `RESUELTA`. `prioridad` es `ALTA`, `MEDIA` o `BAJA` y la calcula el backend según `motivo` (la clave del motivo que el autor eligió en el formulario; es `NULL` en las filas anteriores a esa columna, que quedaron en `MEDIA`); el Admin Sistema puede corregirla. `respuesta` y `respondida_at` guardan lo que el Admin Sistema le contesta al autor. El Admin Sistema la atiende en la pestaña "Soporte técnico" de su bandeja; las desvinculaciones (`solicitudes_desvinculacion`) van en la pestaña "Desvinculaciones". El conjunto es opcional (un Reciclador no tiene uno solo). No confundir con `novedades` (RQF-015), que publica el Admin Sistema.

---

## comunicados

| Campo                    | Tipo      |
| ------------------------- | --------- |
| id_comunicado             | UUID      |
| id_conjunto_residencial   | UUID      |
| id_administrador          | UUID      |
| destinatarios             | VARCHAR   |
| tipo                      | VARCHAR   |
| texto                     | TEXT      |
| url_adjunto               | VARCHAR   |
| fecha_evento              | DATE      |
| fecha_expiracion          | TIMESTAMP |
| created_at                | TIMESTAMP |
| fecha_edicion             | TIMESTAMP |

Avisos que un Admin de Conjunto publica para los residentes y/o recicladores de **su** conjunto (RQF-014). `destinatarios` distingue a quién va dirigido (residentes, recicladores o ambos). `url_adjunto` acepta imagen, PDF o documento de Office.

---

## novedades

| Campo             | Tipo      |
| ------------------ | --------- |
| id_novedad         | UUID      |
| id_admin_sistema   | UUID      |
| alcance            | VARCHAR   |
| texto              | TEXT      |
| url_adjunto        | VARCHAR   |
| url_video          | VARCHAR   |
| fecha_expiracion   | TIMESTAMP |
| created_at         | TIMESTAMP |
| fecha_edicion      | TIMESTAMP |
| fecha_archivado    | TIMESTAMP |

Avisos de alcance general que el Admin Sistema publica (RQF-015) — `alcance` decide si va a todos los usuarios o a un rol concreto. A qué conjuntos llega (uno o varios) se guarda en `novedades_conjuntos`: sin filas = llega a todos los conjuntos del alcance (lo de siempre); con filas = solo a esos conjuntos. No se puede cambiar después de publicar, igual que `alcance`. `url_video` guarda un enlace de YouTube opcional. Puede archivarse manualmente antes de expirar (`fecha_archivado`); al vencer cuenta como archivada sin escribir esa columna, y una archivada no se reactiva (RN-005 de RQF-015). No confundir con `novedades_enviadas`, que van en sentido contrario: ver [novedades y novedades enviadas](../../conceptos/novedades-y-novedades-enviadas.md).

---

## novedades_conjuntos

| Campo                   | Tipo |
| ------------------------ | ---- |
| id_novedad              | UUID |
| id_conjunto_residencial | UUID |

Tabla de asociación (RQF-015): un conjunto al que va dirigida una novedad. La llave primaria es compuesta (novedad + conjunto), así que un conjunto no se repite dentro de una misma novedad. Se borra sola si se borra la novedad o el conjunto.

---

## notificaciones

| Campo                    | Tipo      |
| ------------------------- | --------- |
| id                        | UUID      |
| tipo                      | VARCHAR   |
| id_conjunto_residencial   | UUID      |
| id_emisor                 | UUID      |
| mensaje                   | TEXT      |
| id_referencia             | UUID      |
| created_at                | TIMESTAMP |

Avisos automáticos del sistema (llegada del reciclador, SHUT lleno/vaciado, revocación de acceso). `id_referencia` apunta opcionalmente a la entidad que originó la notificación.

---

## notificaciones_destinatarios

| Campo           | Tipo      |
| ----------------- | --------- |
| id_notificacion | UUID      |
| id_usuario      | UUID      |
| leida           | BOOLEAN   |
| leida_at        | TIMESTAMP |

**Clave primaria compuesta:**

```sql
PRIMARY KEY (id_notificacion, id_usuario)
```

`notificaciones` guarda el evento una sola vez; esta tabla registra, por cada destinatario, si ya lo leyó.

---

## auditorias_conjunto

| Campo                    | Tipo      |
| ------------------------- | --------- |
| id_auditoria              | UUID      |
| id_reciclador              | UUID      |
| id_conjunto_residencial    | UUID      |
| nivel_desempeno            | VARCHAR   |
| tema_educativo             | VARCHAR   |
| descripcion                | TEXT      |
| ruta_evidencia              | VARCHAR   |
| ruta_evidencia_2            | VARCHAR   |
| ruta_evidencia_3            | VARCHAR   |
| created_at                  | TIMESTAMP |
| orden_interno                | BIGINT    |

Calificación de desempeño que un Reciclador registra tras visitar un conjunto (RQF-009/RQF-013). Solo `ruta_evidencia` es obligatoria al crear la auditoría (la exige el servicio); las otras 2 fotos son opcionales. Pasados 6 meses las tres rutas quedan en `NULL` porque la foto se borra (issue #587), y la auditoría se conserva; por eso la columna acepta `NULL`. `orden_interno` es un contador autoincremental aparte del `id` (UUID, no ordenable) para mostrar el historial en el orden real en que ocurrió.

---

## password_reset_tokens / email_verification_tokens

| Campo       | Tipo      |
| ----------- | --------- |
| id          | UUID      |
| id_usuario  | UUID      |
| token       | VARCHAR   |
| expires_at  | TIMESTAMP |
| used        | BOOLEAN   |
| created_at  | TIMESTAMP |

Estructura idéntica entre ambas tablas — tokens de un solo uso, con expiración (1 hora para recuperar contraseña, 24 horas para verificar correo).

---

## archivos_subidos

| Campo      | Tipo      |
| ---------- | --------- |
| id         | UUID      |
| id_usuario | UUID      |
| ruta       | VARCHAR   |
| created_at | TIMESTAMP |

Un registro por cada archivo que alguien sube con `POST /api/v1/uploads/adjunto`: quién lo subió, la ruta pública y cuándo. Sirve para la cuota de subidas por usuario (cuántas lleva en el último minuto y en el último día) y para saber de quién es cada archivo. **No es una referencia de uso**: que la tabla tenga la ruta no significa que el archivo se use (`app/limpiar_adjuntos.py` la ignora a propósito). `id_usuario` es `NULL` si la cuenta se borra (`SET NULL`).

---

## tokens_revocados

| Campo      | Tipo      |
| ---------- | --------- |
| jti        | UUID      |
| expira_en  | TIMESTAMP |

Lista negra de tokens JWT invalidados por un logout real (HU-008/RQF-007). `jti` no se genera con `generar_uuid4()` propio — viene ya incluido dentro del JWT. Es la única tabla sin ninguna relación hacia otra.

---

# Relaciones

| Entidad A                    | Entidad B                       | Cardinalidad |
| ------------------------------ | --------------------------------- | ------------ |
| Roles                          | Usuarios                         | 1:N          |
| Usuarios                       | Archivos_subidos                 | 1:N          |
| Usuarios                       | Residentes                       | 1:1          |
| Usuarios                       | Recicladores                     | 1:1          |
| Usuarios                       | Administradores de Conjunto      | 1:1          |
| Usuarios                       | Password Reset Tokens            | 1:N          |
| Usuarios                       | Email Verification Tokens        | 1:N          |
| Usuarios                       | Invitaciones Admin Conjunto      | 1:N (invita) |
| Usuarios                       | Solicitudes Desvinculación       | 1:N (resuelve) |
| Usuarios                       | Novedades                        | 1:N (publica) |
| Usuarios                       | Notificaciones                   | 1:N (emite) |
| Usuarios                       | Notificaciones Destinatarios     | 1:N          |
| Usuarios                       | Conjuntos Residenciales          | 1:N (verifica) |
| Usuarios                       | Recicladores Conjuntos           | 1:N (revoca) |
| Usuarios                       | Puntos Acopio Comentarios        | 1:N (escribe) |
| Puntos Acopios                 | Puntos Acopio Comentarios        | 1:N          |
| Localidades                    | Conjuntos Residenciales          | 1:N          |
| Localidades                    | Puntos de Acopio                 | 1:N          |
| Localidades                    | Recicladores                     | 1:N          |
| Conjuntos Residenciales        | Unidades                         | 1:N          |
| Unidades                       | Residentes                       | 1:N          |
| Recicladores                   | Recicladores Conjuntos           | 1:N          |
| Conjuntos Residenciales        | Recicladores Conjuntos           | 1:N          |
| Recicladores                   | Auditorías de Conjunto           | 1:N          |
| Conjuntos Residenciales        | Auditorías de Conjunto           | 1:N          |
| Administradores de Conjunto    | Administradores Conjuntos        | 1:N          |
| Conjuntos Residenciales        | Administradores Conjuntos        | 1:N          |
| Administradores de Conjunto    | Solicitudes Desvinculación       | 1:N          |
| Conjuntos Residenciales        | Solicitudes Desvinculación       | 1:N          |
| Conjuntos Residenciales        | Agenda Conjunto                  | 1:N          |
| Usuarios                       | Agenda Conjunto                  | 1:N (escribe) |
| Usuarios                       | Novedades Enviadas               | 1:N (envía)  |
| Conjuntos Residenciales        | Novedades Enviadas               | 1:N (opcional) |
| Administradores de Conjunto    | Comunicados                      | 1:N          |
| Conjuntos Residenciales        | Comunicados                      | 1:N          |
| Recicladores                   | Invitaciones Reciclador Conjunto | 1:N          |
| Conjuntos Residenciales        | Invitaciones Reciclador Conjunto | 1:N          |
| Conjuntos Residenciales        | Notificaciones                   | 1:N          |
| Notificaciones                 | Notificaciones Destinatarios     | 1:N          |

---

# Reglas de Negocio

* Todo usuario debe tener un rol asignado.
* Una cuenta con `habilitado = false` (desactivada por el Admin Sistema) no puede iniciar sesión ni renovar su token, sin importar el valor de `is_active`.
* Un residente pertenece a una única unidad residencial, y se registra únicamente aportando el `codigo_acceso` real de su conjunto.
* Un conjunto residencial puede contener múltiples unidades.
* Un conjunto residencial solo es visible públicamente si `verificado = true`; queda registrado qué usuario lo verificó (`verificado_por_id`).
* Una localidad puede contener múltiples conjuntos residenciales, puntos de acopio y recicladores.
* Un punto de acopio dado de baja (`activo = false`) no se borra — solo deja de verse en el directorio público hasta reactivarse.
* Un reciclador puede estar autorizado en varios conjuntos residenciales a la vez, y opcionalmente pertenecer a una localidad. La autorización queda registrada con historial (`recicladores_conjuntos`): solo puede haber **una** activa por pareja (reciclador, conjunto) en un momento dado, pero pueden existir varias históricas (revocadas) para la misma pareja.
* Un Admin de Conjunto puede revocar el acceso de un reciclador que ya autorizó — el vínculo no se borra, queda marcado con `fecha_revocacion` y `revocado_por_id`, y el reciclador recibe una notificación.
* Un Administrador de Conjunto puede administrar varios conjuntos, y un conjunto puede tener más de un administrador asignado a lo largo del tiempo (uno activo, otros históricos).
* La cuenta de Administrador de Conjunto nunca se crea por registro público: solo se origina desde una `invitacion_admin_conjunto` emitida por un Admin Sistema, con token de un solo uso y fecha de expiración.
* Un Reciclador solo puede trabajar en un conjunto tras aceptar una `invitacion_reciclador_conjunto` emitida por el Admin de Conjunto de ese conjunto.
* Un Admin de Conjunto puede solicitar dejar de administrar un conjunto (`solicitud_desvinculacion`) — requiere aprobación del Admin Sistema, y solo puede haber una solicitud `PENDIENTE` a la vez por (administrador, conjunto).
* Un Admin de Conjunto lleva una agenda privada de temas por cada conjunto que administra; nadie más la ve.
* Un Residente, Reciclador o Admin de Conjunto puede enviarle novedades (consultas de soporte) al Admin Sistema; este les cambia el estado (`NUEVA`, `EN_REVISION`, `RESUELTA`), corrige su prioridad y le responde al autor. No son las `novedades` que el Admin Sistema publica (ver [novedades y novedades enviadas](../../conceptos/novedades-y-novedades-enviadas.md)).
* Un Admin de Conjunto publica comunicados dirigidos a los residentes y/o recicladores de su propio conjunto; un Admin Sistema publica novedades de alcance general (todos los usuarios, o un rol específico).
* Las notificaciones (llegada del reciclador, SHUT lleno/vaciado, revocación de acceso) se generan una sola vez por evento y se reparten a varios destinatarios, cada uno con su propio estado de lectura.
* Cada adjunto subido (`POST /uploads/adjunto`) deja un registro en `archivos_subidos` con su dueño, para aplicar la cuota de subidas por usuario.
* Un logout real invalida el token de sesión agregando su `jti` a `tokens_revocados` — no basta con que el frontend "olvide" el token.
* El contenido educativo puede ser consultado por los usuarios del sistema, y puede recibir texto en formato Markdown.
