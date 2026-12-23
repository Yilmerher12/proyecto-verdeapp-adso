# Requisitos

Qué debe hacer VerdeApp y con qué reglas. Cada historia de usuario y cada requisito funcional tiene un campo **Estado**, que es la fuente más confiable de qué tan avanzado está algo.

- **Historias de usuario (HU):** una por funcionalidad, contada desde la persona que la usa. Están en [`HUs/`](HUs/) y el índice con todas es [`HUs/historias-de-usuario.md`](HUs/historias-de-usuario.md).
- **Requisitos funcionales (RQF):** qué debe hacer el sistema, con sus reglas de negocio y endpoints. Cada HU apunta al RQF que le corresponde.
- **Requisitos no funcionales (RNF):** cómo debe comportarse (seguridad, disponibilidad, rendimiento, usabilidad, accesibilidad, mantenibilidad).
- **Restricciones:** las reglas que no se negocian (idioma del código, ramas y commits, versiones de dependencias): [`restricciones.md`](restricciones.md).

## Requisitos funcionales

| Documento | Qué cubre |
| --- | --- |
| [RFs/RF-001_validar_usuario.md](RFs/RF-001_validar_usuario.md) | Validar Usuario |
| [RFs/RF-002_registro_de_usuarios.md](RFs/RF-002_registro_de_usuarios.md) | Registro de Usuarios |
| [RFs/RQF-003_alerta_shut_bidireccional.md](RFs/RQF-003_alerta_shut_bidireccional.md) | Alerta SHUT Bidireccional |
| [RFs/RQF-004_catalogo_educativo.md](RFs/RQF-004_catalogo_educativo.md) | Catálogo Educativo |
| [RFs/RQF-005_directorio_integral.md](RFs/RQF-005_directorio_integral.md) | Directorio Integral |
| [RFs/RQF-006_notificacion_llegada_reciclador.md](RFs/RQF-006_notificacion_llegada_reciclador.md) | Notificación llegada del reciclador al conjunto |
| [RFs/RQF-007_cerrar_sesion.md](RFs/RQF-007_cerrar_sesion.md) | Cerrar sesión |
| [RFs/RQF-008_actualizar_perfil.md](RFs/RQF-008_actualizar_perfil.md) | Actualizar Perfil |
| [RFs/RQF-009 — Semáforo de Gestión de Residuos.md](RFs/RQF-009%20%E2%80%94%20Sem%C3%A1foro%20de%20Gesti%C3%B3n%20de%20Residuos.md) | Semáforo de Gestión de Residuos |
| [RFs/RQF-010 — Gestionar Contenido Educativo.md](RFs/RQF-010%20%E2%80%94%20Gestionar%20Contenido%20Educativo.md) | Gestionar Contenido Educativo |
| [RFs/RQF-011 — Gestionar Directorio de Acopio.md](RFs/RQF-011%20%E2%80%94%20Gestionar%20Directorio%20de%20Acopio.md) | Gestionar Directorio de Acopio |
| [RFs/RQF-012_gestion_vinculacion_conjuntos.md](RFs/RQF-012_gestion_vinculacion_conjuntos.md) | Invitación y Vinculación Inicial de Administradores de Conjunto y Recicladores |
| [RFs/RQF-013_recomendacion_contenido_educativo.md](RFs/RQF-013_recomendacion_contenido_educativo.md) | Recomendación de Contenido Educativo por Auditoría |
| [RFs/RQF-014_gestionar_comunicados_conjunto.md](RFs/RQF-014_gestionar_comunicados_conjunto.md) | Gestionar Comunicados del Conjunto |
| [RFs/RQF-015_publicar_novedades_generales.md](RFs/RQF-015_publicar_novedades_generales.md) | Publicar Novedades Generales |
| [RFs/RQF-016_desvinculacion_reasignacion_conjuntos.md](RFs/RQF-016_desvinculacion_reasignacion_conjuntos.md) | Desvinculación y Reasignación de Conjuntos |
| [RFs/RQF-017_cambio_de_idioma.md](RFs/RQF-017_cambio_de_idioma.md) | Cambio de Idioma de la Interfaz (i18n) |
| [RFs/RQF-018_gestion_usuarios_admin_sistema.md](RFs/RQF-018_gestion_usuarios_admin_sistema.md) | Gestión de Usuarios (Admin Sistema) |
| [RFs/RQF-019_recuperacion_cambio_contrasena.md](RFs/RQF-019_recuperacion_cambio_contrasena.md) | Recuperación y Cambio de Contraseña |
| [RFs/RQF-020_agenda_interna_conjunto.md](RFs/RQF-020_agenda_interna_conjunto.md) | Agenda Interna del Conjunto |
| [RFs/RQF-021_novedades_enviadas_admin_sistema.md](RFs/RQF-021_novedades_enviadas_admin_sistema.md) | Novedades Enviadas al Administrador del Sistema y Bandeja de Solicitudes Pendientes |

## Requisitos no funcionales

| Documento | Qué cubre |
| --- | --- |
| [RNFs/RNF-001 — Seguridad de la Información.md](RNFs/RNF-001%20%E2%80%94%20Seguridad%20de%20la%20Informaci%C3%B3n.md) | Seguridad de la Información |
| [RNFs/RNF-002 — Disponibilidad del Sistema.md](RNFs/RNF-002%20%E2%80%94%20Disponibilidad%20del%20Sistema.md) | Disponibilidad del Sistema |
| [RNFs/RNF-003 — Usabilidad y Adaptabilidad.md](RNFs/RNF-003%20%E2%80%94%20Usabilidad%20y%20Adaptabilidad.md) | Usabilidad y Adaptabilidad |
| [RNFs/RNF-004 — Tiempo de Respuesta.md](RNFs/RNF-004%20%E2%80%94%20Tiempo%20de%20Respuesta.md) | Tiempo de Respuesta |
| [RNFs/RNF-005 — Accesibilidad.md](RNFs/RNF-005%20%E2%80%94%20Accesibilidad.md) | Accesibilidad |
| [RNFs/RNF-006 — Mantenibilidad y Calidad.md](RNFs/RNF-006%20%E2%80%94%20Mantenibilidad%20y%20Calidad.md) | Mantenibilidad y Calidad |
