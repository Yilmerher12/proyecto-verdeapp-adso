# Documentación de VerdeApp

Aquí está todo lo que se escribió sobre el proyecto, en Markdown y versionado junto con el código. Esta página es el mapa: dice qué hay en cada carpeta y a cuál ir según lo que busques.

## ¿Qué estás buscando?

| Quiero… | Ve a |
| --- | --- |
| Entender el proyecto desde cero, para estudiarlo o exponerlo | [`estudio/`](estudio/README.md) |
| Saber qué debe hacer la app y con qué reglas | [`requisitos/`](requisitos/README.md) |
| Ver cómo está hecha: capas, endpoints, base de datos | [`arquitectura.md`](arquitectura.md), [`api.md`](api.md) y [`referencia-proyecto/`](#diagramas-referencia-proyecto) |
| Correr o desplegar el proyecto | [`despliegue.md`](despliegue.md) y el [`README.md`](../README.md) de la raíz |
| Saber cómo se prueba y qué resultado dio | [`pruebas/`](#pruebas) |
| Aprender seguridad, accesibilidad o patrones con ejemplos del código | [`conceptos/`](#conceptos) |
| Saber qué se investigó, qué se decidió y cómo trabaja el equipo | [`gestion-proyecto/`](gestion-proyecto/README.md) |

## Carpetas

- [`estudio/`](estudio/README.md): doce documentos (con su PDF) que explican VerdeApp paso a paso.
- [`requisitos/`](requisitos/README.md): historias de usuario, requisitos funcionales y no funcionales, y restricciones.
- [`gestion-proyecto/`](gestion-proyecto/README.md): investigaciones, decisiones, ideas, auditorías, prototipos, planeación y referencia.
- [`conceptos/`](#conceptos), [`pruebas/`](#pruebas) y [`referencia-proyecto/`](#diagramas-referencia-proyecto): se listan abajo.

## Documentos sueltos

| Documento | De qué trata |
| --- | --- |
| [`api.md`](api.md) | Lista de todos los endpoints del backend: qué hace cada uno y quién puede usarlo. |
| [`arquitectura.md`](arquitectura.md) | Diagramas del sistema completo, las capas del backend, el frontend y el recorrido de una petición autenticada. |
| [`despliegue.md`](despliegue.md) | Cómo arranca el backend, qué variables de entorno necesita cada parte y cómo se desplegaría. |
| [`matriz-rotacion.md`](matriz-rotacion.md) | Qué capa (Front, API, BD, E2E) prueba cada integrante en cada semana del bootcamp de testing. |

## Conceptos

Explicaciones pedagógicas con ejemplos reales del código.

| Documento | De qué trata |
| --- | --- |
| [conceptos/accesibilidad-aria-wcag.md](conceptos/accesibilidad-aria-wcag.md) | Accesibilidad web (WCAG y ARIA) explicada con ejemplos reales del código. |
| [conceptos/novedades-y-novedades-enviadas.md](conceptos/novedades-y-novedades-enviadas.md) | Qué es una «novedad» y en qué se diferencian las que publica el Administrador del Sistema de las que envían los usuarios. |
| [conceptos/owasp-top-10.md](conceptos/owasp-top-10.md) | Las 10 vulnerabilidades más críticas según OWASP y cómo las mitiga VerdeApp. |
| [conceptos/patrones-arquitectonicos.md](conceptos/patrones-arquitectonicos.md) | Patrones de arquitectura y diseño aplicados en VerdeApp, con ejemplos del código. |

## Pruebas

| Documento | De qué trata |
| --- | --- |
| [pruebas/informe-pruebas-automatizadas.md](pruebas/informe-pruebas-automatizadas.md) | Resultado de una ejecución real de las pruebas de backend y frontend. |
| [pruebas/plan-de-pruebas.md](pruebas/plan-de-pruebas.md) | Qué se prueba, con qué niveles y cuándo se da una prueba por superada. |
| [pruebas/reporte-ejecucion-y-defectos.md](pruebas/reporte-ejecucion-y-defectos.md) | Reporte de la ejecución de pruebas del 20 de noviembre de 2026 y registro de defectos. |

## Diagramas (referencia-proyecto)

Los diagramas están en `referencia-proyecto/diagramas-UML/`.

| Documento | De qué trata |
| --- | --- |
| [referencia-proyecto/diagramas-UML/casos-de-uso.md](referencia-proyecto/diagramas-UML/casos-de-uso.md) | Casos de uso de la plataforma, por rol. |
| [referencia-proyecto/diagramas-UML/diagrama-clases.md](referencia-proyecto/diagramas-UML/diagrama-clases.md) | Diagrama de clases. |
| [referencia-proyecto/diagramas-UML/diagrama-er.md](referencia-proyecto/diagramas-UML/diagrama-er.md) | Diagrama entidad-relación de la base de datos. |
| [referencia-proyecto/diagramas-UML/diagrama-mr.md](referencia-proyecto/diagramas-UML/diagrama-mr.md) | Modelo relacional: las 30 tablas de PostgreSQL con sus columnas, tipos y llaves. |
