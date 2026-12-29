# 🐍 Backend — VerdeApp

<!--
  ¿Qué? Guía pedagógica paso a paso para construir el backend del VerdeApp.
  ¿Para qué? Permitir que cualquier aprendiz pueda reproducir la construcción del backend
             sin necesitar ver los videos, entendiendo el "por qué" de cada decisión.
  ¿Impacto? Una guía bien estructurada evita errores de configuración y consolida el aprendizaje.
-->

> Este documento es la documentación técnica del backend de VerdeApp.
> Cada sección explica **qué se hace**, **por qué se hace así** y **qué pasaría si no se hiciera**.

---

## Índice

| #   | Sección                                                                                     | Qué aprenderás               |
| --- | ------------------------------------------------------------------------------------------- | ---------------------------- |
| 1   | [Prerrequisitos](#1-prerrequisitos)                                                         | Herramientas necesarias      |
| 2   | [Estructura del backend](#2-estructura-del-backend)                                         | Cómo se organiza el código   |
| 3   | [Entorno virtual con uv](#3-entorno-virtual-con-uv)                                          | Aislamiento de dependencias  |
| 4   | [Dependencias (`pyproject.toml`)](#4-dependencias-pyprojecttoml)                             | Cada librería y su rol       |
| 5   | [Variables de entorno](#5-variables-de-entorno)                                             | Configuración segura         |
| 6   | [Configuración (`config.py`)](#6-configuración-configpy)                                    | Pydantic Settings            |
| 7   | [Base de datos (`database.py`)](#7-base-de-datos-databasepy)                                | SQLAlchemy engine y sesión   |
| 8   | [Modelos ORM (`models/`)](#8-modelos-orm-models)                                            | Tablas en Python             |
| 9   | [Migraciones con Alembic](#9-migraciones-con-alembic)                                       | Alterar la BD versionado     |
| 10  | [Schemas Pydantic (`schemas/`)](#10-schemas-pydantic-schemas)                               | Validación de datos          |
| 11  | [Seguridad (`utils/security.py`)](#11-seguridad-utilssecuritypy)                            | Hashing y JWT                |
| 12  | [Dependencias inyectables (`dependencies.py`)](#12-dependencias-inyectables-dependenciespy) | get_db y get_current_user    |
| 13  | [Servicios (`services/`)](#13-servicios-services)                                           | Lógica de negocio            |
| 14  | [Routers y endpoints (`routers/`)](#14-routers-y-endpoints-routers)                         | La API REST                  |
| 15  | [Utilidades adicionales (`utils/`)](#15-utilidades-adicionales-utils)                       | Email, rate limiting, logs   |
| 16  | [Punto de entrada (`main.py`)](#16-punto-de-entrada-mainpy)                                 | FastAPI + middleware         |
| 17  | [Tests con pytest](#17-tests-con-pytest)                                                    | Verificar que todo funciona  |
| 18  | [Ejecutar el servidor](#18-ejecutar-el-servidor)                                            | Comandos del día a día       |
| 19  | [Ejecutar sin Docker](#19-ejecutar-sin-docker)                                              | Alternativa sin contenedores |

---

## 1. Prerrequisitos

El backend de VerdeApp requiere las siguientes herramientas instaladas:

```bash
# uv — instalador y gestor de dependencias de Python (reemplaza a pip + venv)
uv --version
# Si no lo tienes: https://docs.astral.sh/uv/getting-started/installation/
# uv puede descargar por su cuenta la versión exacta de Python que pide el
# proyecto (3.12) — no hace falta instalar Python por separado a mano.

# Docker y Docker Compose (para la base de datos)
docker --version
docker compose version
```

> 🖥️ **En Windows** — Se recomienda usar **PowerShell** o **Git Bash** para los comandos
> de este proyecto. Con `uv` no hace falta activar manualmente ningún entorno virtual —
> los comandos `uv run ...` lo usan automáticamente por debajo.

También se necesita tener la base de datos PostgreSQL corriendo. Desde la **raíz del repositorio**:

```bash
# Levanta SOLO PostgreSQL y Mailpit en Docker (el backend corre en consola con uvicorn)
docker compose up -d verde_db verde_mailpit

# Verifica que está corriendo
docker compose ps
```

> **¿Por qué Docker para la BD?**
> Usar Docker para la base de datos en desarrollo permite que todos los miembros del equipo
> tengan exactamente la misma configuración, sin instalar PostgreSQL directamente en el sistema.
> Un solo comando y la BD está lista.

---

## 2. Estructura del backend

```
be/
├── .env                    # Variables de entorno — NO versionado en git
├── .env.example            # Plantilla de variables — SÍ versionado en git
├── pyproject.toml          # Dependencias del proyecto y metadatos (lo lee uv)
├── uv.lock                 # Versiones EXACTAS resueltas de cada dependencia — SÍ versionado
├── alembic.ini             # Configuración de Alembic (migraciones)
├── openapi.json            # Descripción completa de la API, GENERADA (no se edita a mano): de ella salen los tipos de fe/ y mobile/ (ver 10.5)
├── alembic/
│   ├── env.py              # Conecta Alembic con la BD y los modelos
│   └── versions/           # Archivos de migración (uno por cambio en el esquema)
└── app/                    # Todo el código fuente de la aplicación
    ├── main.py             # Punto de entrada: crea la app, CORS, cabeceras de seguridad, routers, /uploads
    ├── config.py           # Configuración centralizada desde variables de entorno
    ├── database.py         # Engine y sesión de SQLAlchemy
    ├── dependencies.py     # get_db, get_current_user, require_role, require_admin_conjunto
    ├── seed.py             # Siembra roles, localidades, cuentas de prueba, conjuntos reales, las ECA de la UAESP y los módulos educativos (idempotente)
    ├── seed_demo.py        # Comando manual: historia de demostración para presentar (3 conjuntos, auditorías con fotos, etc.)
    ├── generar_openapi.py  # Comando manual: escribe be/openapi.json sin encender el servidor (ver 10.5)
    ├── limpiar_adjuntos.py # Comando manual: borra de uploads/adjuntos/ lo que ninguna fila usa (ver abajo)
    ├── limpiar_evidencias.py # Comando manual: borra las fotos de evidencia de auditorías con más de 6 meses (ver abajo)
    ├── purgar_tokens.py    # Comando manual: borra los tokens vencidos de 4 tablas (ver abajo)
    ├── data/               # CSV de conjuntos residenciales reales de Bogotá y de las 798 ECA de la UAESP (fuente del seed)
    │                       #   eca_correos_uaesp.csv (correos de contacto) NO está en el repositorio: ver "Correos de las ECA" en el README de la raíz
    ├── models/             # Un archivo por tabla (usuario.py, residente.py, reciclador.py,
    │                       #   administrador_conjunto.py, conjunto_residencial.py, comunicado.py,
    │                       #   novedad.py, auditoria_conjunto.py, notificacion.py, punto_acopio.py…)
    ├── schemas/            # Schemas Pydantic de entrada/salida, uno por dominio
    ├── routers/            # Endpoints, un archivo por dominio (17 — tabla completa en la sección 14)
    ├── services/           # Lógica de negocio cuando el router hace más que un CRUD
    │                       #   (auth_service, comunicado_service, auditoria_conjunto_service,
    │                       #   cuota_subidas_service, notificaciones_helpers…)
    ├── utils/              # Herramientas compartidas:
    │   ├── security.py     #   hash de contraseñas y JWT
    │   ├── email.py        #   envío de correos (SMTP / Resend / solo log)
    │   ├── imagenes.py     #   validación de imágenes subidas (Pillow, 5 MB, 25 millones de píxeles, jpg/png/webp)
    │   ├── limiter.py      #   rate limiting (slowapi)
    │   ├── audit_log.py    #   log de eventos de seguridad y acciones de administración
    │   ├── codigo_acceso.py #  código de acceso de 6 caracteres de cada conjunto
    │   ├── pdf_agenda.py, pdf_desempeno.py #  PDF del historial de la agenda y del desempeño semanal (fpdf2)
    │   └── fechas.py, enlaces.py, ids.py
    ├── uploads/            # Imágenes subidas (una subcarpeta por feature), servidas en /uploads
    └── tests/
        ├── conftest.py     # Fixtures compartidos (BD de pruebas verdeapp_test_db, cliente, usuarios)
        └── test_*.py       # Un archivo por dominio (35); el conteo actual: uv run pytest -q
```

> **El patrón de capas**
> El código está organizado en capas con responsabilidades bien separadas:
>
> - **Routers**: reciben la petición HTTP y la delegan al servicio correcto.
> - **Services**: ejecutan la lógica de negocio (consultar BD, hashear, generar tokens).
> - **Models**: representan las tablas de la BD como clases Python.
> - **Schemas**: validan los datos que entran y los que salen.
> - **Utils**: herramientas que usan varias capas (seguridad, email, logs).
>
> Esto se llama **Separation of Concerns** — cada pieza tiene una sola responsabilidad.
> Si el día de mañana cambias de PostgreSQL a MySQL, solo tocas `database.py` y los modelos.
>
> `docker compose up -d` sin nombrar servicios levanta **también** el backend en Docker (`verde_be`), que choca con `uv run uvicorn` en el puerto 8000. Si corres el backend en consola, levanta solo `verde_db` y `verde_mailpit`.

---

## 3. Entorno virtual con `uv`

> **Convención del proyecto:** No se instalan paquetes en el Python del sistema.
> `uv` crea y administra un entorno virtual aislado por proyecto automáticamente —
> ya no hace falta crearlo ni activarlo a mano como con `venv` + `pip`.

```bash
# Entrar a la carpeta del backend
cd be

# Instala Python 3.12 (si hace falta) y todas las dependencias exactas de uv.lock,
# creando .venv/ automáticamente dentro de be/
uv sync

# Cualquier comando del proyecto se corre con "uv run" adelante — uv se encarga
# de usar el entorno virtual correcto, sin que tengas que activarlo tú mismo:
uv run python --version
# Debe mostrar: Python 3.12.x

# Ejemplo: correr un script cualquiera dentro del entorno del proyecto
uv run python -c "import fastapi; print(fastapi.__version__)"
```

> **¿Por qué `uv` en vez de `venv` + `pip`?**
> `uv` resuelve e instala dependencias mucho más rápido, y genera `uv.lock`: un archivo
> que fija la versión EXACTA de cada dependencia, incluidas las transitivas (las que tus
> dependencias necesitan, no solo las que tú pediste). Con `pip install -r requirements.txt`,
> dos personas podían terminar con versiones ligeramente distintas de una dependencia
> indirecta sin darse cuenta; con `uv sync`, todo el equipo instala exactamente lo mismo.

**Ya no hace falta "activar" ni "desactivar" nada manualmente** — cada comando que necesite
el entorno del proyecto se corre con `uv run <comando>` delante, y `uv` se encarga del resto.

---

## 4. Dependencias (`pyproject.toml`)

Las dependencias ya no viven en un archivo de texto plano (`requirements.txt`) sino en
`pyproject.toml`, agrupadas en dependencias normales (las que corren en producción) y
dependencias de desarrollo (solo para testing y linting, nunca se instalan en la imagen
de producción — ver el `Dockerfile`, que usa `uv sync --no-dev`).

```toml
# pyproject.toml (resumen). Las versiones exactas (siempre con ==) están en pyproject.toml:
# aquí se escriben "==…" a propósito, porque Dependabot las sube cada 15 días y esta copia se desactualizaría.
[project]
dependencies = [
    "fastapi==…",              # El framework web — maneja rutas, requests, responses
    "uvicorn[standard]==…",    # Servidor ASGI que ejecuta FastAPI
    "python-multipart==…",     # Necesario para leer form data (como el login)
    "sqlalchemy==…",           # ORM — permite manejar la BD con clases Python
    "alembic==…",              # Migraciones versionadas de la BD
    "psycopg2-binary==…",      # Driver que conecta Python con PostgreSQL
    "pydantic==…",             # Validación de datos con tipos Python
    "pydantic-settings==…",    # Leer y validar variables de entorno
    "email-validator==…",      # Validar formato de emails (lo usa Pydantic)
    "pyjwt==…",                # Crear y verificar tokens JWT (HS256)
    "bcrypt==…",               # Hashear y verificar contraseñas
    "resend==…",               # SDK del servicio de envío de emails Resend
    "slowapi==…",              # Rate limiting — limita peticiones por IP (OWASP A04)
    "pillow==…",               # Valida el contenido real de las imágenes subidas
    "fpdf2==…",                # Genera los PDF (historial de la agenda y desempeño semanal)
    "uuid-utils==…",           # Solo la importa una migración histórica (ver pyproject.toml)
    # + pines de seguridad de dependencias transitivas con CVEs conocidos
    # (pygments, requests) — ver pyproject.toml para el detalle.
    # Issue #312: antes se usaban python-jose y passlib (sin mantenimiento),
    # que arrastraban ecdsa (con una vulnerabilidad sin corrección).
]

[dependency-groups]
dev = [
    "pytest==…",           # Framework de testing
    "pytest-asyncio==…",   # Soporte para funciones async en tests
    "httpx==…",            # Cliente HTTP para llamar a la API en los tests
    "pytest-cov==…",       # Medir cobertura de código
    "pypdf==…",            # Lee los PDF generados para comprobar su contenido
    "ruff==…",             # Linter y formateador ultrarrápido
]
```

> **¿Por qué todas las versiones fijas con `==`?**
> Es la misma regla que ya seguíamos en `requirements.txt`: nunca `>=` ni sin versión.
> `uv.lock` refuerza esto un nivel más abajo, fijando también las dependencias transitivas
> que `pyproject.toml` ni siquiera menciona directamente.

**Para agregar una dependencia nueva:**

```bash
uv add nombre-del-paquete==X.Y.Z          # dependencia normal
uv add --dev nombre-del-paquete==X.Y.Z    # solo para desarrollo/testing
```

Esto actualiza `pyproject.toml` y `uv.lock` automáticamente — nunca se editan a mano.

---

## 5. Variables de entorno

Las variables de entorno almacenan configuración sensible (contraseñas, claves, URLs)
fuera del código fuente. **Nunca** van en el código ni en git. La tabla completa de
variables, los errores de arranque y cómo se desplegaría están en
[`docs/despliegue.md`](../docs/despliegue.md).

**Paso 1:** Se copia el archivo de ejemplo:

```bash
# Desde be/
cp .env.example .env
```

**Paso 2:** Se edita `.env` con los valores del entorno:

```bash
# be/.env

# Cadena de conexión a PostgreSQL
# Formato: postgresql://usuario:contraseña@host:puerto/nombre_bd
DATABASE_URL=postgresql://verde_user:verde_password@localhost:5432/verdeapp_db

# Clave secreta para firmar los tokens JWT
# IMPORTANTE: debe tener mínimo 32 caracteres y ser aleatoria
# Genera una con: python3 -c "import secrets; print(secrets.token_hex(32))"
SECRET_KEY=cambia-esto-por-una-clave-aleatoria-de-al-menos-32-chars

# Algoritmo para firmar JWT (HS256 es el estándar para la mayoría de casos)
ALGORITHM=HS256

# Duración del access token en minutos (15 min es el estándar OWASP)
ACCESS_TOKEN_EXPIRE_MINUTES=15

# Duración del refresh token en días
REFRESH_TOKEN_EXPIRE_DAYS=7

# API key de Resend para enviar emails
# Si está vacía, los emails se simulan imprimiendo el enlace en la terminal
RESEND_API_KEY=

# Email remitente (visible para el destinatario)
RESEND_FROM_EMAIL=onboarding@resend.dev
RESEND_FROM_NAME=VerdeApp

# ── Email — SMTP (alternativa a Resend, sin cuenta ni dominio) ──
# Con Docker Compose (automático): SMTP_HOST=mailpit ya está en docker-compose.yml
# Sin Docker — Mailpit binario standalone: SMTP_HOST=localhost, SMTP_PORT=1025
#   → Mailpit captura emails localmente, no los envía a internet
#   → Ver todos los emails capturados en http://localhost:8025
# Sin nada — solo logs: dejar SMTP_HOST vacío → enlace aparece en logs de uvicorn
SMTP_HOST=
SMTP_PORT=1025
SMTP_USERNAME=
SMTP_PASSWORD=

# Buzón que recibe los mensajes del formulario de contacto de la landing
# (POST /api/v1/contact). En desarrollo llegan a Mailpit.
CONTACT_EMAIL=contacto@verdeapp.local

# URL del frontend (se usa para construir los enlaces en los emails)
FRONTEND_URL=http://localhost:5173

# URL pública del backend (opcional). Con ella se arman los enlaces de las fotos en
# las descargas de la agenda (CSV y PDF). Vacía en desarrollo: se usa la dirección de
# la petición. Al publicar detrás de un proxy, el dominio público (ej. https://verdeapp.com),
# porque la dirección que ve el backend es la interna y los enlaces quedarían rotos.
API_PUBLIC_URL=

# Entorno de ejecución
# En "production", Swagger UI (/docs) queda desactivado por seguridad
ENVIRONMENT=development
```

> **¿Por qué `.env.example` sí va en git y `.env` no?**
> El `.env.example` muestra QUÉ variables existen (sin valores reales) para que cualquier
> desarrollador nuevo sepa qué configurar. El `.env` tiene las credenciales reales — si
> lo subes a GitHub, cualquiera con acceso al repositorio podría robar tus contraseñas.
> Por eso está en `.gitignore`.

---

## 6. Configuración (`config.py`)

```
app/config.py
```

Este archivo define una clase `Settings` que **lee y valida** todas las variables de entorno
al momento de importarse. Si falta alguna variable obligatoria, la aplicación falla inmediatamente
con un mensaje claro — en lugar de fallar silenciosamente más tarde.

```python
# Fragmento simplificado para entender la estructura
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    DATABASE_URL: str                       # obligatorio — falla si no existe
    SECRET_KEY: str                         # obligatorio — validado: min 32 caracteres
    ALGORITHM: str = "HS256"               # opcional — tiene valor por defecto
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15  # opcional — con default
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7     # opcional — con default
    RESEND_API_KEY: str = ""               # opcional — si vacío, simula emails
    API_PUBLIC_URL: str = ""               # opcional — si vacío, los enlaces de fotos usan la dirección de la petición
    ENVIRONMENT: Literal["development", "production"]  # obligatorio — sin default: si falta, no arranca

    model_config = SettingsConfigDict(
        env_file=".env",            # lee desde el archivo .env
        env_file_encoding="utf-8",
        case_sensitive=True         # DATABASE_URL ≠ database_url
    )

settings = Settings()  # singleton — se valida UNA SOLA VEZ al importar
```

**El patrón singleton:** `settings = Settings()` se ejecuta cuando Python importa el módulo.
Todos los archivos que hagan `from app.config import settings` obtienen la **misma instancia**,
por lo que la validación ocurre una sola vez al arrancar.

> **¿Por qué Pydantic Settings y no `os.getenv()`?**
> Con `os.getenv("SECRET_KEY")` obtienes un string (o `None` si no existe) sin ninguna
> validación. Con Pydantic Settings obtienes tipado, valores por defecto, validadores
> personalizados, y un error claro si algo falta. Es más seguro y más mantenible.

---

## 7. Base de datos (`database.py`)

```
app/database.py
```

Este archivo configura la conexión con PostgreSQL usando SQLAlchemy.

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.config import settings

# Engine: objeto que gestiona el pool de conexiones con PostgreSQL
# pool_pre_ping=True → verifica que las conexiones del pool siguen vivas
# echo=False → no imprime cada SQL en la terminal (usar True solo para debug)
engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True, echo=False)

# SessionLocal: fábrica de sesiones de base de datos
# autocommit=False → los cambios solo se guardan con db.commit() explícito
# autoflush=False  → no sincroniza automáticamente con BD antes de cada query
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base: clase padre de todos los modelos ORM
# Al heredar de Base, SQLAlchemy sabe que esa clase es una tabla
class Base(DeclarativeBase):
    pass
```

**Tres conceptos clave:**

| Concepto    | Qué es                              | Analogía                              |
| ----------- | ----------------------------------- | ------------------------------------- |
| **Engine**  | Administra las conexiones con la BD | El "gerente" de la conexión           |
| **Session** | Una transacción activa con la BD    | Una "conversación" abierta            |
| **Base**    | Clase padre de los modelos          | El "molde" del que heredan las tablas |

> **¿Por qué `autocommit=False`?**
> Con `autocommit=False`, los cambios en la BD solo se aplican cuando llamas `db.commit()`
> de forma explícita. Esto es fundamental para la **atomicidad**: si un proceso tiene
> 3 pasos y el 2do falla, puedes hacer `db.rollback()` y ningún cambio queda a medias.

---

## 8. Modelos ORM (`models/`)

Los modelos ORM son clases Python que representan tablas en la base de datos.
SQLAlchemy traduce operaciones sobre esas clases a SQL automáticamente.

### 8.1 Tabla `usuarios`

```python
# app/models/usuario.py — VerdeApp usa el estilo clásico Column(), no Mapped[]/mapped_column()
class Usuario(Base):
    __tablename__ = "usuarios"

    id_usuario = Column(
        UUID(as_uuid=True), primary_key=True, index=True, default=generar_uuid7
        # UUIDv7 (no autoincremental) — un atacante no puede adivinar que existe
        # otro usuario solo porque vio un id consecutivo en la URL.
    )
    id_rol = Column(Integer, ForeignKey("roles.id_rol"), nullable=False)
    correo_electronico = Column(String(255), unique=True, index=True, nullable=False)
    password = Column(String(255), nullable=False)
    # ↑ NUNCA almacenamos la contraseña real, solo su hash bcrypt

    is_active = Column(Boolean, default=True)
    locale = Column(String(10), nullable=False, default="es", server_default="es")

    # RN-003/RQF-001 — bloqueo temporal tras intentos fallidos de login
    intentos_fallidos = Column(Integer, nullable=False, default=0, server_default="0")
    bloqueado_hasta = Column(DateTime(timezone=True), nullable=True)

    # Relaciones — Usuario solo guarda credenciales y rol; el nombre, apellidos
    # y demás datos de perfil viven en la tabla del rol correspondiente
    rol = relationship("Role", back_populates="usuarios")
    residente = relationship("Residente", back_populates="usuario", uselist=False)
    reciclador = relationship("Reciclador", back_populates="usuario", uselist=False)
    administrador_conjunto = relationship("AdministradorConjunto", back_populates="usuario", uselist=False)
```

> **¿Por qué `Usuario` no tiene `nombre`/`apellidos` propios?** Los 4 roles de VerdeApp necesitan
> campos de perfil distintos (un Reciclador tiene `asociacion`, un Residente tiene `id_unidad`) —
> en vez de una tabla `usuarios` con columnas que no aplican a todos los roles, cada rol tiene su
> propia tabla (`residentes`, `recicladores`, `administradores_conjunto`) enlazada 1-a-1 por `id_usuario`.

### 8.2 Tabla `password_reset_tokens`

```python
# app/models/password_reset_token.py
class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id = Column(UUID(as_uuid=True), primary_key=True, default=generar_uuid7)
    id_usuario = Column(
        UUID(as_uuid=True), ForeignKey("usuarios.id_usuario", ondelete="CASCADE"), nullable=False
        # ondelete="CASCADE" → si se elimina el usuario, se elimina el token
    )
    token = Column(String(255), unique=True, index=True, nullable=False)
    # token → guarda el sha256 del token (hash_token, issue #373), nunca el original:
    #         quien lea la BD no puede usarlo. El original solo viaja en el correo.
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used = Column(Boolean, default=False, nullable=False)
    # used=True → token de un solo uso, no puede volver a usarse
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    usuario = relationship("Usuario", backref="password_reset_tokens")
```

### 8.3 Tabla `email_verification_tokens`

Estructura idéntica a `password_reset_tokens` (mismos campos, mismo patrón de un solo uso) pero con
`expires_at` de **24 horas** en lugar de 1 hora — verificar el correo apura menos que restablecer
una contraseña olvidada. Al usarse, activa `Usuario.is_active` (ver flujo de registro más abajo).

> **¿Por qué usar UUID como primary key en lugar de INTEGER autoincremental?**
> Los UUIDs son globalmente únicos — puedes crear registros en múltiples servidores sin
> que los IDs colisionen. Además, son impredecibles: un atacante no puede adivinar que
> el usuario con `id=5` existe simplemente porque ve que existe `id=4` en la URL.

### 8.4 El resto de tablas

Las 3 tablas de arriba son las de autenticación. El dominio de VerdeApp suma 26 más, cada una con su archivo en `app/models/`:

| Grupo | Tablas |
| ----- | ------ |
| Roles y personas | `roles`, `usuarios`, `residentes`, `recicladores`, `administradores_conjunto` |
| Conjuntos | `localidades`, `conjuntos_residenciales`, `unidades`, `administradores_conjuntos` (asignación admin ↔ conjunto), `recicladores_conjuntos`, `agenda_conjunto` |
| Invitaciones y solicitudes | `invitaciones_admin_conjunto`, `invitaciones_reciclador_conjunto`, `solicitudes_desvinculacion` |
| Operación | `auditorias_conjunto`, `notificaciones`, `notificaciones_destinatarios`, `comunicados` |
| Contenido y novedades | `contenido_educativo`, `contenido_educativo_envios`, `contenido_educativo_vistos`, `auditoria_contenidos`, `novedades`, `novedades_conjuntos`, `novedades_enviadas` |
| Directorio | `puntos_acopios`, `puntos_acopio_comentarios` |
| Seguridad | `tokens_revocados` (lista negra de tokens invalidados al cerrar sesión, HU-008/RQF-007) |

Los datos propios de cada rol viven en su tabla (`residentes`, `recicladores`, `administradores_conjunto`), enlazada a `usuarios` por `id_usuario`; `usuarios` solo guarda lo común a los 4 roles. Todas las PK/FK son UUIDv4, salvo `roles.id_rol` y `localidades.id_localidad` (catálogos fijos, `Integer`).

---

## 9. Migraciones con Alembic

Alembic gestiona los cambios en el esquema de la base de datos de forma **versionada**.
En lugar de ejecutar SQL directamente (que nadie sabe cuándo ni quién lo hizo), cada
cambio es un archivo Python con fecha y descripción.

### 9.1 Inicializar Alembic (ya hecho — solo para referencia)

```bash
# Este comando ya fue ejecutado al crear el proyecto
uv run alembic init alembic
```

### 9.2 El archivo `alembic/env.py`

El archivo más importante de Alembic. Conecta el sistema de migraciones con los modelos
ORM y con la base de datos:

```python
# Fragmento pedagógico del env.py real
from app.database import Base
from app.models import Usuario, PasswordResetToken, EmailVerificationToken  # ← importa modelos
from app.config import settings

# Sobreescribe la URL de BD con el valor del .env (nunca hardcodeada)
config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)

# Target metadata: Alembic compara el estado actual de la BD contra estos modelos
# para saber qué cambios hay que aplicar
target_metadata = Base.metadata
```

> **¿Por qué importar los modelos en `env.py` si no los usamos directamente?**
> Los imports hacen que Python registre esas clases en `Base.metadata`. Sin esos imports,
> Alembic no "sabe" que esas tablas existen y no las incluiría en el auto-detect de cambios.

### 9.3 Crear una migración

```bash
# Desde be/ — no hace falta activar nada, "uv run" usa el entorno del proyecto solo

# Auto-generar una migración basada en los modelos actuales
# Alembic compara los modelos ORM con el estado real de la BD y genera el diff
uv run alembic revision --autogenerate -m "create users and password reset tokens"
# Se crea: alembic/versions/xxxx_create_users_and_password_reset_tokens.py
```

### 9.4 Aplicar migraciones

```bash
# Aplicar todas las migraciones pendientes (actualiza la BD al estado más reciente)
uv run alembic upgrade head

# Ver el historial de migraciones aplicadas
uv run alembic history --verbose

# Revertir la última migración (útil para pruebas)
uv run alembic downgrade -1
```

> **Regla fundamental:** NUNCA modificar las tablas directamente con SQL en producción.
> Siempre crear una migración Alembic. Así el historial queda documentado y cualquier
> desarrollador puede reproducir exactamente el mismo estado de la BD ejecutando
> `alembic upgrade head`.

---

## 10. Schemas Pydantic (`schemas/`)

Los schemas definen la "forma" de los datos que entran y salen de la API.
Pydantic valida automáticamente cada campo y retorna errores HTTP 422 si algo no cumple.

### 10.1 Separación REQUEST / RESPONSE

```
Datos que ENTRAN (REQUEST)   →  schemas de entrada  →  validan y limpian datos del cliente
Datos que SALEN  (RESPONSE)  →  schemas de salida   →  controlan qué campos se devuelven
```

Esta separación es crucial por seguridad: aunque el modelo `Usuario` tiene `password` (el hash bcrypt),
el schema `UserResponse` NO incluye ese campo, por lo que nunca se expone en ninguna respuesta.

### 10.2 Ejemplo comentado

```python
# app/schemas/user.py

# Función auxiliar reutilizable para validar fortaleza de contraseña (DRY)
def _validate_password_strength(v: str) -> str:
    if len(v) < 8:
        raise ValueError("La contraseña debe tener al menos 8 caracteres")
    if not re.search(r"[A-Z]", v):
        raise ValueError("La contraseña debe contener al menos una mayúscula")
    if not re.search(r"[a-z]", v):
        raise ValueError("La contraseña debe contener al menos una minúscula")
    if not re.search(r"\d", v):
        raise ValueError("La contraseña debe contener al menos un número")
    return v

class UserCreate(BaseModel):
    """Schema de REQUEST para registrar un usuario nuevo."""
    rol: Literal["residente", "reciclador"]   # Pydantic rechaza cualquier otro valor con 422
    correo_electronico: EmailStr              # valida el formato de email automáticamente
    password: str
    nombre: str
    apellidos: str
    numero_telefonico: Optional[str] = "N/A"
    localidad_id: Optional[int] = None              # solo aplica a reciclador
    id_conjunto_residencial: Optional[UUID] = None  # solo aplica a residente
    torre: Optional[str] = None
    apto: Optional[str] = None
    asociacion: Optional[str] = None

    @field_validator("apellidos")
    @classmethod
    def validate_apellidos_no_vacio(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Los apellidos son obligatorios")
        return v

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        return _validate_password_strength(v)

class UserResponse(BaseModel):
    """Schema de RESPONSE — define qué campos se devuelven al cliente."""
    id: UUID
    email: EmailStr
    role_id: int
    is_active: bool
    first_name: str
    last_name: str
    locale: Optional[str] = "es"
    # ← password (el hash) NO aparece aquí → nunca se expone

    model_config = ConfigDict(from_attributes=True)
    # from_attributes=True → permite crear este schema desde un objeto SQLAlchemy
```

### 10.3 Todos los schemas del proyecto

| Schema                  | Tipo     | Campos principales                                                                |
| ----------------------- | -------- | ---------------------------------------------------------------------------------- |
| `UserCreate`            | Request  | rol, correo_electronico, password, nombre, apellidos, ...datos según el rol        |
| `UserLogin`             | Request  | correo_electronico (o email/username), password                                   |
| `ChangePasswordRequest` | Request  | current_password, new_password                                                    |
| `ForgotPasswordRequest` | Request  | email                                                                              |
| `ResetPasswordRequest`  | Request  | token, new_password                                                                |
| `RefreshTokenRequest`   | Request  | refresh_token                                                                      |
| `LogoutRequest`         | Request  | refresh_token (HU-008/RQF-007 — revoca también el refresh token al cerrar sesión)   |
| `VerifyEmailRequest`    | Request  | token                                                                              |
| `UserResponse`          | Response | id, email, role_id, is_active, first_name, last_name, locale                       |
| `TokenResponse`         | Response | access_token, refresh_token, token_type                                           |
| `MessageResponse`       | Response | message                                                                            |
| `PerfilResponse`        | Response | los 15 campos de `GET /users/me` (el perfil de quien tiene la sesión abierta)      |
| `OkResponse`            | Response | ok (confirma que una acción se hizo: `{"ok": true}`)                               |

Esta tabla muestra solo los schemas de autenticación y perfil. Cada router tiene los suyos en `app/schemas/`, uno por tipo de respuesta.

### 10.4 Todo endpoint declara su respuesta (`response_model`)

Cada endpoint que devuelve JSON lleva `response_model=` con un schema de este directorio:

```python
@router.get("/me", response_model=PerfilResponse)
def get_me(...):
    ...
```

Tiene tres efectos: FastAPI **filtra** lo que no esté en el schema (nunca sale un campo por accidente), **valida** la respuesta antes de enviarla, y **describe** la respuesta en `/openapi.json`. Esto último es lo que usan la web y la app móvil para generar sus tipos de TypeScript (sección 10.5).

Dos casos no llevan `response_model` JSON:

- **Respuestas 204** (sin cuerpo), como borrar un registro.
- **Descargas de archivos** (CSV y PDF): declaran su tipo con `response_class=Response` y `responses={200: {"content": {"text/csv": ...}}}`. Ejemplo: `conjunto_panel.py`, `auditoria_conjunto.py`.

Cualquier otro endpoint sin esquema hace fallar `TestContratoOpenapiCompleto` (`app/tests/test_contrato_api_frontend.py`), que recorre toda la API.

**Diferencia que conviene conocer:** con `response_model`, una fecha en UTC sale como `2026-12-02T15:30:45Z` y no como `2026-12-02T15:30:45+00:00`. Es el mismo instante; el frontend lee ambas con `new Date(...)`.

### 10.5 `be/openapi.json` y los tipos del frontend

`be/openapi.json` es la descripción completa de la API (cada endpoint y la forma exacta de su respuesta), guardada en el repositorio. De ella generan sus tipos de TypeScript la web (`fe/src/types/esquemaApi.ts`) y la app móvil (`mobile/src/api/esquema-api.ts`). Así, si un campo cambia en el backend, el chequeo de tipos del frontend falla en vez de romper una pantalla en silencio.

**Cuando cambias un endpoint o un schema**, corre esto en orden y sube los tres archivos que cambien en el mismo commit:

```bash
# 1. Desde be/: regenera la descripción de la API (no hace falta tener el servidor encendido)
uv run python -m app.generar_openapi

# 2. Desde fe/: regenera los tipos de la web
pnpm generate:api

# 3. Desde mobile/: regenera los tipos de la app
pnpm generate:api
```

Si lo olvidas, el CI lo detecta: `pytest` incluye `app/tests/test_openapi_actualizado.py` (falla si `be/openapi.json` está desactualizado), y los jobs del frontend y de la app móvil regeneran sus tipos y fallan si el resultado no es idéntico al archivo subido.

---

## 11. Seguridad (`utils/security.py`)

Este módulo concentra toda la lógica criptográfica del sistema.

### 11.1 Hashing de contraseñas

```python
import bcrypt

# bcrypt es lento por diseño: eso dificulta los ataques de fuerza bruta
# Un atacante que robe la BD tardaría años en romper contraseñas bien hasheadas

def hash_password(password: str) -> str:
    """Genera el hash bcrypt de una contraseña en texto plano."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
    # Resultado: "$2b$12$XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
    # El hash incluye: algoritmo + factor de trabajo + salt + hash → todo en una cadena

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifica si una contraseña plana coincide con su hash."""
    contrasena = plain_password.encode("utf-8")
    if len(contrasena) > 72:  # bcrypt solo usa 72 bytes; bcrypt 5 lanza error si hay más
        return False
    return bcrypt.checkpw(contrasena, hashed_password.encode("utf-8"))
    # bcrypt extrae el salt del hash y re-hashea la contraseña plana para comparar
```

> **Issue #312:** antes se usaba `passlib` (`CryptContext`), que no saca versiones desde 2020
> y obligaba a quedarse en `bcrypt==4.0.1`. Ahora se usa `bcrypt` directo (5.0). Los hashes
> ya guardados (`$2b$12$...`) son el mismo formato estándar, así que ninguna contraseña
> existente tuvo que cambiarse. Los JWT se firman con `PyJWT` en vez de `python-jose`.

> **¿Por qué bcrypt y no SHA-256 o MD5?**
> MD5 y SHA son algoritmos _rápidos_ — diseñados para verificar integridad de archivos.
> bcrypt es deliberadamente _lento_ (configurable), lo que hace inviable el ataque
> de diccionario. Un hash MD5 se puede romper en microsegundos; un hash bcrypt, en años.

### 11.2 Tokens JWT

Un **JWT (JSON Web Token)** es un string firmado que contiene información (claims).
La firma garantiza que nadie puede alterar el contenido sin que lo detectemos.

```
Estructura de un JWT:
eyJhbGciOiJIUzI1NiJ9  .  eyJzdWIiOiJ1c2VyQGV4LmNvbSIsImV4cCI6MTcwMH0  .  firma
      HEADER                              PAYLOAD                          SIGNATURE
(algoritmo)                    (email, expiración, tipo)             (verifica integridad)
```

```python
from datetime import datetime, timedelta, timezone
import jwt  # PyJWT (issue #312: reemplazó a python-jose)
from app.config import settings

def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    """Crea un JWT de corta duración (15 min) para autenticar peticiones."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire, "type": "access", "jti": str(generar_uuid4())})  # jti: id único para poder revocarlo
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def create_refresh_token(data: dict, expires_delta: timedelta | None = None) -> str:
    """Crea un JWT de larga duración (7 días) para renovar el access token."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS))
    to_encode.update({"exp": expire, "type": "refresh", "jti": str(generar_uuid4())})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def decode_token(token: str) -> dict | None:
    """Verifica y decodifica un JWT. Retorna None si es inválido o expirado."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except jwt.PyJWTError:  # firma inválida, expirado, mal formado o sin exp/type/jti
        return None  # no lanza excepción — el que llama esta función decide qué hacer
```

**¿Por qué dos tipos de tokens?**

| Token             | Duración   | Para qué se usa                                        |
| ----------------- | ---------- | ------------------------------------------------------ |
| **Access Token**  | 15 minutos | Autenticar cada petición a la API                      |
| **Refresh Token** | 7 días     | Obtener un nuevo access token sin volver a hacer login |

Si un access token es robado, el atacante solo tiene 15 minutos para usarlo.
Si un refresh token es robado, el sistema puede invalidarlo en la BD.

---

## 12. Dependencias inyectables (`dependencies.py`)

FastAPI tiene un sistema de **inyección de dependencias** que permite reutilizar lógica
(como obtener la sesión de BD o verificar el token JWT) en múltiples endpoints sin copiar código.

```python
# app/dependencies.py

import uuid
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models.token_revocado import TokenRevocado
from app.models.usuario import Usuario
from app.utils.security import decode_token

def get_db():
    """
    Generador que provee una sesión de BD y garantiza su cierre.
    El patrón try/finally asegura que la sesión se cierre aunque ocurra una excepción.
    """
    db = SessionLocal()
    try:
        yield db        # FastAPI inyecta esto en el parámetro del endpoint
    finally:
        db.close()      # siempre se ejecuta, incluso si hay una excepción

# El token puede llegar por dos vías:
#   1. Cookie httpOnly "access_token" — la que usa el navegador con el frontend
#      (RNF-001.9): JavaScript nunca ve el token.
#   2. Header "Authorization: Bearer <token>" — pruebas automáticas o Swagger UI.
# auto_error=False: si no hay header, HTTPBearer no corta la petición con 403;
# deja que se busque la cookie.
http_bearer = HTTPBearer(auto_error=False)

def obtener_token_de_la_peticion(request: Request, credentials) -> str | None:
    if credentials:                                # un header explícito gana
        return credentials.credentials
    return request.cookies.get("access_token")     # si no, la cookie

def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(http_bearer),
    db: Session = Depends(get_db),                 # inyecta la sesión de BD
) -> Usuario:
    """
    Verifica el token JWT y retorna el usuario autenticado.
    Se usa como dependencia en endpoints que requieren autenticación.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudieron validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )
    token = obtener_token_de_la_peticion(request, credentials)
    if not token:
        raise credentials_exception
    payload = decode_token(token)
    if payload is None:
        raise credentials_exception

    # Verificar que es un access token (no un refresh token)
    if payload.get("type") != "access":
        raise credentials_exception

    # HU-008/RQF-007: rechazar un token cuyo "jti" fue revocado por un
    # logout previo, aunque su firma y expiración sigan siendo válidas
    # (ver app/models/token_revocado.py).
    jti = payload.get("jti")
    if jti and db.get(TokenRevocado, uuid.UUID(jti)):
        raise credentials_exception

    email: str | None = payload.get("sub")
    if email is None:
        raise credentials_exception

    stmt = select(Usuario).where(Usuario.correo_electronico == email)
    user = db.execute(stmt).scalar_one_or_none()
    if user is None:
        raise credentials_exception

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Cuenta desactivada")

    return user  # este objeto Usuario llega directo al endpoint como parámetro
```

**Cómo se usa en un endpoint:**

```python
@router.get("/me")
def get_me(current_user: Usuario = Depends(get_current_user)):
    # FastAPI ejecuta get_current_user() automáticamente antes de llamar esta función
    # Si el token es inválido, FastAPI retorna 401 sin siquiera entrar aquí
    return current_user
```

> **¿Por qué "inyección de dependencias" y no simplemente llamar la función?**
> Porque FastAPI maneja el ciclo de vida automáticamente. Si un endpoint anidado usa
> `Depends(get_db)` y otro también, FastAPI reutiliza la misma sesión dentro de la
> misma petición, y la cierra al terminar — sin que el desarrollador tenga que pensarlo.

---

## 13. Servicios (`services/`)

El archivo `auth_service.py` contiene **toda la lógica de negocio** del sistema de autenticación.
Los routers solo reciben la petición y delegan al servicio — nunca contienen lógica directamente.

### 13.1 ¿Por qué separar servicios de routers?

```
❌ SIN separación (anti-patrón):
router.py → valida JWT + consulta BD + hashea contraseña + envía email + retorna respuesta

✅ CON separación (patrón correcto):
router.py    → recibe petición → llama auth_service.register_user() → retorna respuesta
auth_service.py → consulta BD + hashea contraseña + envía email
```

La separación permite **testear la lógica de negocio** independientemente de HTTP,
reutilizar funciones entre endpoints, y cambiar el framework web sin tocar la lógica.

### 13.2 Flujo de registro

```python
# Versión simplificada del flujo real (be/app/services/auth_service.py).
# El código real también crea la fila de perfil (Residente o Reciclador)
# según user_data.rol — Usuario solo guarda los campos de autenticación
# (correo, contraseña, rol); nombre/apellidos viven en esas tablas aparte.
def register_user(db: Session, user_data: UserCreate, background_tasks: BackgroundTasks) -> None:
    # Paso 1: Validar conjunto/código/unidad (Residente) ANTES de mirar el correo,
    #         para que un correo existente no se delate por saltarse estas validaciones
    datos_residente = _validar_datos_residente(db, user_data) if user_data.rol == "residente" else None
    password_hasheada = hash_password(user_data.password)  # en los dos caminos: mismo tiempo

    # Paso 2: Correo duplicado → no se crea nada, se avisa al dueño y se responde igual (issue #373)
    stmt = select(Usuario).where(Usuario.correo_electronico == user_data.correo_electronico)
    if db.execute(stmt).scalar_one_or_none():
        background_tasks.add_task(send_duplicate_registration_email, email=user_data.correo_electronico)
        return

    # Paso 3: Crear usuario INACTIVO con contraseña hasheada
    nuevo_usuario = Usuario(
        correo_electronico=user_data.correo_electronico,
        id_rol=role_id_mapped,                              # RESIDENTE o RECICLADOR
        password=password_hasheada,                         # ← NUNCA texto plano
        is_active=False,                                    # se activa al verificar el correo
    )
    db.add(nuevo_usuario)
    db.flush()  # asigna el id sin hacer commit (aún dentro de la transacción)

    # (aquí el código real crea la fila de Residente o Reciclador correspondiente)

    # Paso 4: Generar token de verificación — en la BD queda solo su sha256
    token_verificacion = str(uuid.uuid4())
    db_token_verif = EmailVerificationToken(
        id_usuario=nuevo_usuario.id_usuario,
        token=hash_token(token_verificacion),
        expires_at=datetime.now(timezone.utc) + timedelta(days=1),
        used=False,
    )
    db.add(db_token_verif)
    db.commit()  # usuario, perfil y token: todos juntos o ninguno

    # Paso 5: El correo (con el token original) sale después de responder
    background_tasks.add_task(
        send_verification_email, email=nuevo_usuario.correo_electronico, token=token_verificacion
    )
```

### 13.3 Flujo de login

```python
# Versión simplificada del flujo real (be/app/services/auth_service.py).
# El código real, además, bloquea la cuenta 15 min tras 5 fallos seguidos
# (RN-003/RQF-001) — respondiendo el mismo 401 que una contraseña
# incorrecta (issue #373) — y siempre corre verify_password() — incluso si el
# usuario no existe, contra un hash señuelo — para que ambas ramas
# tarden lo mismo y no revelen por temporización qué correos existen.
def login_user(db: Session, login_data: UserLogin) -> TokenResponse:
    stmt = select(Usuario).where(Usuario.correo_electronico == login_data.correo_electronico)
    user = db.execute(stmt).scalar_one_or_none()

    # SEGURIDAD: mensaje genérico — no revela si el correo existe o no (anti-enumeración)
    password_hash = user.password if user else DUMMY_PASSWORD_HASH
    if not user or not verify_password(login_data.password, password_hash):
        log_login_fallido(login_data.correo_electronico, "credenciales_invalidas")
        raise HTTPException(401, MENSAJE_CREDENCIALES_INCORRECTAS)

    # Este 403 solo lo ve quien acertó la contraseña: no revela nada a un atacante
    if not user.is_active:
        log_login_fallido(login_data.correo_electronico, "cuenta_no_verificada")
        raise HTTPException(403, "Tu cuenta no ha sido verificada aún.")

    log_login_exitoso(login_data.correo_electronico)

    access_token = create_access_token({"sub": user.correo_electronico, "role_id": user.id_rol})
    refresh_token = create_refresh_token({"sub": user.correo_electronico, "role_id": user.id_rol})
    return TokenResponse(access_token=access_token, refresh_token=refresh_token, token_type="bearer")
```

### 13.4 Flujo de recuperación de contraseña

```python
# Versión simplificada del flujo real (be/app/services/auth_service.py).

# PASO 1 — Solicitar recuperación
def request_password_reset(db: Session, email: str, background_tasks: BackgroundTasks) -> None:
    user = db.query(Usuario).filter(Usuario.correo_electronico == email).first()

    # SEGURIDAD: retorna silenciosamente aunque el correo no exista
    # Así el atacante no puede saber qué correos están registrados en el sistema
    if not user:
        return

    token_str = str(uuid.uuid4())             # 122 bits de entropía — imposible de adivinar
    db_token = PasswordResetToken(
        id_usuario=user.id_usuario,
        token=hash_token(token_str),          # en la BD solo el sha256 (issue #373)
        expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
        used=False,
    )
    db.add(db_token)
    db.commit()
    # El correo sale DESPUÉS de responder: si se esperara aquí, la respuesta
    # tardaría más cuando el correo existe y eso lo delataría (issue #373)
    background_tasks.add_task(send_password_reset_email, email=user.correo_electronico, token=token_str)

# PASO 2 — Restablecer contraseña con el token
def reset_password(db: Session, reset_data: ResetPasswordRequest) -> bool:
    # El filtro "used.is_(False)" ya excluye tokens usados — por eso un
    # token inválido Y uno ya usado comparten el mismo mensaje de error:
    # el atacante no gana información distinguiendo un caso del otro.
    db_token = db.query(PasswordResetToken).filter(
        PasswordResetToken.token == hash_token(reset_data.token),  # se busca por el hash
        PasswordResetToken.used.is_(False),
    ).first()
    if not db_token:
        raise HTTPException(400, "El token es inválido o ya fue utilizado anteriormente.")
    if db_token.expires_at < datetime.now(timezone.utc):
        raise HTTPException(400, "El token de recuperación ha expirado.")

    user = db.query(Usuario).filter(Usuario.id_usuario == db_token.id_usuario).first()

    # Actualizar contraseña y marcar token como usado
    user.password = hash_password(reset_data.new_password)
    db_token.used = True
    db.commit()
    return True
```

---

## 14. Routers y endpoints (`routers/`)

Los routers agrupan los endpoints por dominio. Cada endpoint es una función que:

1. Recibe la petición HTTP (con datos ya validados por Pydantic)
2. Delega al servicio correspondiente
3. Retorna la respuesta

### 14.1 `auth.py` — Endpoints de autenticación

```python
# app/routers/auth.py — Fragmento pedagógico

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

@router.post("/register", response_model=MessageResponse, status_code=201)
@limiter.limit("5/minute")  # máximo 5 registros por minuto por IP
def register(
    request: Request,                   # necesario para el rate limiter
    user_data: UserCreate,              # Pydantic valida automáticamente (422 si inválido)
    background_tasks: BackgroundTasks,  # el correo de verificación sale después de responder
    db: Session = Depends(get_db),      # sesión de BD inyectada
):
    """Registra un usuario. Misma respuesta si el correo ya existía (issue #373, no revela cuentas)."""
    auth_service.register_user(db=db, user_data=user_data, background_tasks=background_tasks)
    return MessageResponse(message="Registro recibido. Revisa tu correo para activar tu cuenta.")

@router.post("/login", response_model=MessageResponse)
@limiter.limit("10/minute")  # más permisivo — el login es más frecuente
def login(request: Request, response: Response, login_data: UserLogin, db: Session = Depends(get_db)):
    """Autentica y deja access + refresh token en cookies httpOnly (RNF-001.9).
    El cuerpo de la respuesta NO trae los tokens: JavaScript nunca los ve."""
    tokens = auth_service.login_user(db=db, login_data=login_data)
    _fijar_cookies_de_sesion(response, tokens)  # httponly, samesite="strict", secure fuera de desarrollo; el refresh_token solo viaja a /api/v1/auth (#403)
    return MessageResponse(message="Sesión iniciada correctamente")

@router.post("/change-password", response_model=MessageResponse)
def change_password(
    password_data: ChangePasswordRequest,
    current_user: Usuario = Depends(get_current_user),  # ← requiere JWT válido
    db: Session = Depends(get_db),
):
    """Cambia la contraseña (usuario debe estar autenticado). A diferencia de
    register/login/refresh, esta lógica vive en el propio router — es corta
    y no la reutiliza ningún otro endpoint, así que no ameritaba un service."""
    if not verify_password(password_data.current_password, current_user.password):
        raise HTTPException(400, "La contraseña actual ingresada es incorrecta.")

    current_user.password = hash_password(password_data.new_password)
    db.commit()

    log_password_cambiada(current_user.correo_electronico)
    return MessageResponse(message="Contraseña actualizada exitosamente")
```

### 14.2 Tabla completa de endpoints

| Método | Ruta                           | Auth | Rate Limit | Descripción                    |
| ------ | ------------------------------ | ---- | ---------- | ------------------------------ |
| POST   | `/api/v1/auth/register`        | No   | 5/min      | Registrar nuevo usuario        |
| POST   | `/api/v1/auth/login`           | No   | 10/min     | Iniciar sesión                 |
| POST   | `/api/v1/auth/refresh`         | No\* | 30/min     | Renovar access token (rota también el refresh token, issue #308) |
| POST   | `/api/v1/auth/change-password` | Sí   | 5/min      | Cambiar contraseña             |
| POST   | `/api/v1/auth/logout`          | Sí   | —          | Cerrar sesión — revoca access y refresh token (HU-008/RQF-007) |
| POST   | `/api/v1/auth/forgot-password` | No   | 5/min      | Solicitar recuperación         |
| POST   | `/api/v1/auth/reset-password`  | No\* | 5/min      | Restablecer contraseña         |
| POST   | `/api/v1/auth/verify-email`    | No\* | 5/min      | Verificar email                |
| GET    | `/api/v1/users/me`             | Sí   | —          | Ver perfil propio              |
| PUT    | `/api/v1/users/me`             | Sí   | —          | Editar nombre, apellidos, teléfono y asociación |
| POST   | `/api/v1/users/me/foto-perfil` | Sí   | —          | Subir o reemplazar la foto de perfil |
| PATCH  | `/api/v1/users/me/locale`      | Sí   | —          | Guardar el idioma preferido    |
| GET    | `/api/v1/health`               | No   | —          | Verificar que la API está viva |

(\*) Requieren un token especial (refresh, recuperación o verificación), pero no el access token estándar.

Los tokens de sesión viajan en cookies `httpOnly` (`access_token`, `refresh_token`), nunca en el cuerpo de la respuesta. Única excepción: la app móvil, que no tiene cookies automáticas. Si `login`, `refresh` o `change-password` reciben la cabecera `X-Client: mobile`, devuelven además `access_token`, `refresh_token` y `token_type` en el cuerpo. En ese modo, `refresh` solo acepta el token enviado en el cuerpo y ignora la cookie, para que un script malicioso (XSS) no pueda pedir los tokens con la cookie del navegador. `change-password` sigue exigiendo la contraseña actual, que un script malicioso no conoce, y sus tokens nuevos permiten que la app conserve su sesión: las demás sesiones de la cuenta se cierran igual.

### 14.3 Otros routers del dominio (resumen)

Las tablas anteriores solo cubrían `auth.py` y `users.py` — el backend real
tiene 15 routers más, casi todos del dominio de reciclaje. En vez de repetir el
fragmento pedagógico completo para cada uno (ver directamente el código,
cada router tiene su propio docstring ¿Qué?/¿Para qué?), aquí va el mapa:

| Router                     | Prefijo                        | Endpoints | Propósito                                                                          |
| --------------------------- | ------------------------------- | :-------: | ----------------------------------------------------------------------------------- |
| `geography.py`              | `/api/v1/geography`             |     4     | Localidades, conjuntos y unidades para llenar formularios dinámicos (registro, filtros). `/localidades` y `/conjuntos/{id_localidad}` son públicos (el registro los usa sin cuenta; el segundo con límite de 120/min por IP); `/conjuntos/todos` y `/conjuntos/sin-administrador` exigen sesión (el primero solo Admin Sistema). `search` mide máximo 255 caracteres (#403) |
| `admin.py`                  | `/api/v1/admin`                 |     5     | Panel exclusivo del Admin del Sistema — vista SQL y procedimiento almacenado (Criterios 6 y 7), listado de Admins de Conjunto y activar/desactivar cuentas |
| `admin_conjunto.py`         | `/api/v1/admin-conjunto`        |     7     | Invitación, desvinculación y reasignación de Administradores de Conjunto (RQF-016) |
| `conjunto_panel.py`         | `/api/v1/conjunto-panel`        |    12     | Panel propio del Admin de Conjunto — solo ve/edita SUS conjuntos, nunca los de otro (datos, código de acceso, agenda del comité y su historial en CSV y PDF, solicitud de desvinculación) |
| `reciclador_conjunto.py`    | `/api/v1/reciclador-conjunto`   |     7     | Invitar, listar, aceptar/rechazar la relación Reciclador↔Conjunto                  |
| `directorio.py`             | `/api/v1/directorio`            |     2     | Directorio público de recicladores y puntos de acopio                              |
| `notificaciones.py`         | `/api/v1/notificaciones`        |    10     | Notificaciones (SHUT lleno/vacío, llegada del reciclador, marcar leídas, avisos de un conjunto paginados, etc.) |
| `auditoria_conjunto.py`     | `/api/v1/auditorias-conjunto`   |     10     | Semáforo de auditoría del Reciclador — registro, detalle, historiales (Residente, Admin de Conjunto y "mis auditorías" del Reciclador), desempeño semanal con su PDF y lista del Admin Sistema con periodo, filtros, orden y páginas, y su resumen semanal (RQF-009, issue #618) |
| `contenido_educativo.py`    | `/api/v1/contenido-educativo`   |     9     | Catálogo de contenido educativo — lectura para todos, gestión y envío manual a conjuntos solo Admin Sistema, lecciones vistas solo Residente (RQF-004/010/013) |
| `busqueda_sin_resultado.py` | `/api/v1/busquedas-sin-resultado` |     4     | Búsquedas sin resultado de «Aprende a reciclar» — cualquiera reporta, decide el Admin Sistema (RQF-010, issue #961) |
| `categoria_educativa.py`    | `/api/v1/categorias-educativas` |     4     | Categorías del contenido educativo — lectura para todos, gestión solo Admin Sistema (RQF-010, issue #959) |
| `comunicados.py`            | `/api/v1/comunicados`           |     5     | Comunicados del conjunto — publica Admin de Conjunto, ven Residente/Reciclador (RQF-014) |
| `novedades.py`              | `/api/v1/novedades`             |     5     | Novedades de toda la plataforma — publica Admin Sistema, ven los demás roles (RQF-015) |
| `novedades_enviadas.py`     | `/api/v1/novedades-enviadas`    |     4     | Novedades que los usuarios le envían al Admin Sistema y su historial propio, y la bandeja de Soporte técnico del Admin Sistema (listar y actualizar estado, prioridad y respuesta) (RQF-021) |
| `puntos_acopio.py`          | `/api/v1/admin/puntos-acopio` |     9     | Gestión de puntos de acopio del Admin Sistema — crear, editar, dar de baja e historial de comentarios (RQF-011) |
| `uploads.py`                | `/api/v1/uploads`               |     1     | Subida genérica de adjuntos (imagen, o PDF/Word/Excel si se pide) para comunicados, novedades, contenido educativo y la foto de los puntos de acopio. Cuota por usuario: Residente/Reciclador 3 por minuto y 5 por día, administradores 30 y 30 (429 al pasarse); cada archivo queda registrado en `archivos_subidos` con su dueño |
| `contact.py`                | `/api/v1/contact`               |     1     | Formulario de contacto de la landing — público, 3/min por IP, reenvía el mensaje a `CONTACT_EMAIL` con `Reply-To` igual al correo de quien escribió (para responderle con "Responder"), con un aviso en el cuerpo de que esa dirección no está verificada (#403), y responde 503 si el correo no sale (#351) |

Todos estos routers están cubiertos por tests en `app/tests/` (ver sección 17).

La lista completa de los 104 endpoints, con quién puede usar cada uno, está en [`docs/api.md`](../docs/api.md).

**Limpieza de adjuntos huérfanos (issue #395).** Quien sube una foto y nunca envía el formulario deja el archivo en `app/uploads/adjuntos/`. Este comando borra los archivos de esa carpeta que tienen más de 24 horas y que ninguna fila de la base de datos referencia. Es manual: nada lo corre solo (programarlo es del issue #317) y trabaja sobre la carpeta de la máquina donde se ejecuta; en Docker, dentro del contenedor del backend. Como borrar no se deshace, primero se corre `--simular`, que solo lista:

```bash
uv run python -m app.limpiar_adjuntos --simular
uv run python -m app.limpiar_adjuntos
```

Las columnas que cuentan como "uso" están en `COLUMNAS_CON_ADJUNTOS` (`app/limpiar_adjuntos.py`). Si un modelo nuevo guarda rutas de `/uploads/adjuntos/`, hay que sumarla ahí o el comando borraría archivos que sí se usan; `test_limpiar_adjuntos.py` falla si aparece una columna de enlace sin clasificar. También cuenta como "uso" una imagen de `/uploads/adjuntos/` escrita dentro del `cuerpo_texto` de un módulo educativo (Markdown `![](ruta)`), no solo las columnas de la lista.

**Retención de las fotos de evidencia de las auditorías (issue #587).** Cada auditoría guarda hasta 3 fotos en `app/uploads/evidencias-auditoria/` y nada las borraba. Este comando borra las fotos de las auditorías con más de 6 meses (180 días, `PLAZO_RETENCION` en `app/limpiar_evidencias.py`) y deja sus tres rutas en `NULL`; **la auditoría se conserva** (nivel, tema, observaciones y fecha), porque el historial y las gráficas del conjunto salen de esos datos, y la pantalla muestra "La foto ya no está disponible". Una foto compartida con una auditoría que se conserva no se borra del disco. Es manual: nada lo corre solo y trabaja sobre la carpeta de la máquina donde se ejecuta (en Docker, dentro del contenedor del backend). Como borrar no se deshace, primero `--simular`:

```bash
uv run python -m app.limpiar_evidencias --simular
uv run python -m app.limpiar_evidencias
```

El plazo es una propuesta pendiente de aprobación del grupo y del profesor (ver `docs/gestion-proyecto/referencia/politica-retencion-fotos-evidencia.md`). Para programarlo en producción hay que agendarlo en el servidor, por ejemplo una tarea mensual que corra `python -m app.limpiar_evidencias` dentro del contenedor del backend (tarjeta #317, igual que los otros dos comandos). Si las fotos se guardan en otro servidor o servicio de archivos, solo hay que cambiar la función `borrar_archivo` de ese archivo. La migración `d606da68c80c` hizo que `auditorias_conjunto.ruta_evidencia` acepte `NULL`; la foto sigue siendo obligatoria al crear una auditoría (la exige el servicio).

**Purga de tokens vencidos (issue #403).** Cuatro tablas solo reciben filas y nada las borraba: `tokens_revocados` (una por cada cierre y cada renovación de sesión), `email_verification_tokens`, `password_reset_tokens` e `invitaciones_admin_conjunto`. Desde `be/`:

```bash
uv run python -m app.purgar_tokens
```

Borra lo que ya venció: `tokens_revocados` apenas vence (ese token se rechazaría igual por vencido), y los tres tipos de enlace cuando llevan más de 7 días vencidos, para que quien abre un correo viejo siga viendo "el enlace ha expirado" y no "enlace inválido". Es manual, igual que la limpieza de adjuntos: programarlo en producción es del issue #317. No toca `invitaciones_reciclador_conjunto`: no tiene token y su estado (aceptada/rechazada) es historial que ve el Admin de Conjunto.

---

## 15. Utilidades adicionales (`utils/`)

### 15.1 `email.py` — Envío de emails

```python
# app/utils/email.py — Fragmento pedagógico
# Backend de email — orden de prioridad:
#   1. SMTP_HOST configurado  → smtplib stdlib (ideal para Mailpit local)
#   2. RESEND_API_KEY          → SDK de Resend (requiere dominio verificado)
#   3. Ninguno                 → imprime el enlace en los logs de uvicorn

import asyncio, smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import resend
from app.config import settings

def _send_email_smtp(to_email: str, subject: str, html: str) -> None:
    """Envía email via smtplib — funciona con Mailpit y cualquier servidor SMTP."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{settings.RESEND_FROM_NAME} <{settings.RESEND_FROM_EMAIL}>"
    msg["To"] = to_email
    msg.attach(MIMEText(html, "html"))
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
        if settings.SMTP_USERNAME:             # Mailpit no requiere auth → se omite
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
        server.send_message(msg)

async def send_verification_email(email: str, token: str) -> None:
    verification_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    subject = "VerdeApp — Verifica tu cuenta"
    html = f'<a href="{verification_url}">Verificar mi cuenta</a>'

    # 1. SMTP disponible (Mailpit en Docker o binario standalone)
    if settings.SMTP_HOST:
        await asyncio.to_thread(_send_email_smtp, email, subject, html)
        return

    # 2. Resend configurado (requiere dominio verificado)
    if settings.RESEND_API_KEY:
        params = {"from": f"{settings.RESEND_FROM_NAME} <{settings.RESEND_FROM_EMAIL}>",
                  "to": [email], "subject": subject, "html": html}
        await asyncio.to_thread(_send_email_sync, params)
        return

    # 3. Sin backend (o si el envío falla) — mostrar el enlace en los logs de
    #    uvicorn, pero SOLO con ENVIRONMENT=development
    if settings.ENVIRONMENT == "development":
        logger.info("📧 ENLACE — Para: %s — Enlace: %s", email, verification_url)
```

> **Simplificado.** En el código real, este bloque vive una sola vez en `_enviar()` y
> lo usan las 4 funciones `send_*_email` (issue #309). El enlace lleva un token de un
> solo uso: fuera de desarrollo, escribirlo en el log le permitiría a cualquiera que lea
> los logs restablecer la contraseña de otra persona. En `production` solo queda
> "falló el envío a `ye***@gmail.com`".

> **¿Por qué `asyncio.to_thread()`?**
> FastAPI es asíncrono (async). Si llamamos una función síncrona bloqueante (como el SDK
> de Resend) directamente, bloqueamos el event loop completo: nadie más puede hacer peticiones
> mientras esperamos el email. Con `asyncio.to_thread()`, la llamada síncrona se ejecuta
> en un hilo separado, y el event loop queda libre para otras peticiones.

### 15.2 `limiter.py` — Rate limiting

```python
# app/utils/limiter.py
from slowapi import Limiter
from slowapi.util import get_remote_address

# Instancia global del limiter — definida aquí para evitar importación circular
# Si estuviera en main.py, auth.py lo importaría generando un ciclo
limiter = Limiter(key_func=get_remote_address)
# key_func=get_remote_address → limita por IP del cliente
```

**Cómo se usa en los routers:**

```python
from app.utils.limiter import limiter

@router.post("/login")
@limiter.limit("10/minute")  # 10 intentos por minuto por IP
async def login(request: Request, ...):
    ...
```

> **¿Por qué limitar peticiones?**
> Sin rate limiting, un atacante puede intentar millones de combinaciones de contraseñas
> en minutos (ataque de fuerza bruta). Limitar a 10 intentos/min hace ese ataque inviable.
> Esto implementa el control **OWASP A07 — Identification and Authentication Failures**.

### 15.3 `audit_log.py` — Registro de eventos de seguridad

```python
# app/utils/audit_log.py
import logging
import json
from datetime import datetime, timezone

audit_logger = logging.getLogger("verdeapp.audit")

def redactar_correo(correo: str) -> str:
    # "residente@correo.com" → "re***@correo.com" — deja lo suficiente para
    # diagnosticar sin exponer el correo completo si el log se filtra
    usuario, _, dominio = correo.partition("@")
    return f"{usuario[:2]}***@{dominio}" if dominio else "***"

def log_login_fallido(correo: str, motivo: str) -> None:
    audit_logger.warning(json.dumps({
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "event": "login_failed",
        "email": redactar_correo(correo),
        "reason": motivo,   # "credenciales_invalidas", "cuenta_no_verificada" o "cuenta_bloqueada"
    }))
    # NUNCA un "reason" distinto para "correo no existe" vs "contraseña incorrecta"
    # — el mensaje HTTP ya es genérico (RN-002 de RQF-001); el log tampoco debe distinguirlos.

def log_login_exitoso(correo: str) -> None: ...
def log_password_cambiada(correo: str) -> None: ...
def log_acceso_denegado(correo: str, endpoint: str, motivo: str) -> None: ...
# Issue #401: eventos de cuenta, solo con el correo redactado. Toda línea del log
# (estas y las demás) lleva además "ip", la IP de origen de la petición.
def log_registro_solicitado(correo: str) -> None: ...
def log_email_verificado(correo: str) -> None: ...
def log_logout(correo: str) -> None: ...

# Issue #376: una sola función para todas las acciones de administración
# (desactivar cuentas, invitar, revocar, resolver solicitudes, regenerar el código...).
# Issue #401: ahora también puntos de acopio, contenido educativo, novedades,
# comunicados, edición del conjunto y desvinculación.
# Se llama desde el router después de que la acción termina bien. Nunca recibe
# contraseñas, tokens, el código de acceso ni motivos escritos a mano.
def log_accion_admin(correo_admin: str, accion: str, **detalles) -> None: ...
```

> **¿Por qué redactar el correo en vez de omitirlo del todo?**
> Los logs suelen almacenarse en servicios de terceros (Datadog, Splunk). Si un atacante
> accede a los logs, no debe poder leer el correo completo de nadie — pero un correo del
> todo irreconocible tampoco sirve para diagnosticar un ataque dirigido a una cuenta
> específica. La redacción parcial (`re***@correo.com`) es el punto medio: suficiente
> para correlacionar eventos, insuficiente para identificar a la persona con certeza.
> Esto implementa **OWASP A09 — Security Logging Failures** (ver `docs/conceptos/owasp-top-10.md`).

> **Dónde se ven estos eventos:** en la consola de uvicorn, gracias a
> `logging.basicConfig(level=logging.INFO)` en `app/main.py` (issue #309). Antes de eso,
> Python descartaba en silencio todo `logger.info()` de la app, así que ningún evento
> de auditoría llegaba a ningún lado. `log_acceso_denegado` se llama desde
> `require_role()` y `require_admin_conjunto()` (`app/dependencies.py`) cada vez que
> niegan un acceso con 403.

---

## 16. Punto de entrada (`main.py`)

```python
# app/main.py — versión condensada (el real registra 17 routers + sirve /uploads)

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler
from app.config import settings
from app.utils.limiter import limiter

# En producción, desactiva Swagger UI (/docs), ReDoc (/redoc) y el propio
# /openapi.json — un atacante no debería ver la documentación de la API
# en producción (OWASP A05).
_es_produccion = settings.ENVIRONMENT == "production"
app = FastAPI(
    title="VerdeApp API",
    docs_url=None if _es_produccion else "/docs",
    redoc_url=None if _es_produccion else "/redoc",
    openapi_url=None if _es_produccion else "/openapi.json",
)

# CORS — lista explícita de orígenes permitidos, NUNCA ["*"]. El origen del
# frontend sale de FRONTEND_URL; en desarrollo se suman los puertos de Vite
# (5173) y del frontend en Docker (3000), y con ENVIRONMENT=production solo
# queda FRONTEND_URL.
ALLOWED_ORIGINS = origenes_permitidos(settings.FRONTEND_URL, _es_produccion)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rate limiter global — sin estas 2 líneas, superar el límite de un router
# se propagaba como un 500 sin manejar en vez de un 429 limpio (OWASP A04).
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Cabeceras de seguridad HTTP en TODA respuesta (OWASP A05)
@app.middleware("http")
async def agregar_cabeceras_seguridad(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response

app.include_router(auth.router)
# ...9 routers más — cada uno del dominio de reciclaje (ver sección 14.3)
```

---

## 17. Tests con pytest

### 17.1 Arquitectura de testing

Los tests usan **rollback por función** para garantizar aislamiento total:

```
Cada test:
  1. INICIA una transacción
  2. EJECUTA el test (crea usuarios, hace peticiones HTTP, etc.)
  3. REVIERTE todo con ROLLBACK
  → La BD queda igual que antes del test, sin importar qué hizo el test
```

Esto es más rápido que re-crear las tablas y garantiza que los tests son independientes
entre sí — pueden correr en cualquier orden sin afectarse.

### 17.2 `conftest.py` — Fixtures compartidos

```python
# app/tests/conftest.py — Fragmento pedagógico

@pytest.fixture(scope="function")
def db():
    """
    Provee una sesión de BD con rollback automático.
    Todos los cambios del test se revierten al terminar.
    """
    connection = engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)

    # Maneja los commits internos del servicio sin que salgan de la transacción
    nested = connection.begin_nested()  # savepoint

    @event.listens_for(session, "after_transaction_end")
    def restart_savepoint(session, transaction):
        if transaction.nested and not transaction._parent.nested:
            session.expire_all()
            nested.rollback()
            connection.begin_nested()  # nuevo savepoint para el siguiente commit

    yield session  # aquí corre el test

    session.close()
    transaction.rollback()  # ← deshace TODO lo que hizo el test
    connection.close()

@pytest.fixture(autouse=True)
def reset_rate_limiter():
    """Reinicia el contador del rate limiter antes de cada test."""
    yield
    try:
        app.state.limiter._storage.reset()
    except Exception:
        pass
    # sin esto, si un test hace 10 peticiones y el límite es 10/min,
    # el siguiente test fallaría aunque haga solo 1 petición
```

### 17.3 Ejecutar los tests

```bash
cd be

# Todos los tests con salida detallada
uv run pytest -v

# Cobertura: ya la mide "uv run pytest" solo (addopts en pyproject.toml) y falla si baja de fail_under
uv run pytest

# Un test específico
uv run pytest app/tests/test_auth.py::TestLogin::test_login_success -v --no-cov

# Un archivo específico
uv run pytest app/tests/test_auth.py -v --no-cov   # --no-cov: un solo archivo no alcanza el umbral
```

### 17.4 Cobertura del proyecto

`uv run pytest` mide la cobertura solo y **falla si baja de `fail_under`** (97, en `pyproject.toml`). En la última medición (20 de noviembre de 2026) el total fue de **97.3 %** de líneas con 1012 pruebas del backend. El detalle por archivo se ve con `uv run pytest --cov-report=term-missing`, y los resultados de cada ejecución están en [`docs/pruebas/`](../docs/pruebas/informe-pruebas-automatizadas.md).

### 17.5 Tests de autenticación (`test_auth.py`)

Esta tabla solo resume `test_auth.py`. La suite completa tiene 35 archivos en `app/tests/`, uno por dominio (comunicados, novedades, auditorías, puntos de acopio, contacto, límites de longitud...), con 915 pruebas en total (3 de noviembre de 2026). Para ver el conteo exacto de hoy: `uv run pytest -q`.

| Clase de test           | Endpoint              | Casos cubiertos                                                                       |
| ----------------------- | --------------------- | ------------------------------------------------------------------------------------- |
| `TestRegister`          | POST /register        | Éxito, email duplicado (misma respuesta + aviso al dueño), token guardado con hash, contraseña débil, email inválido, nombre vacío |
| `TestLogin`             | POST /login           | Éxito, contraseña incorrecta, email inexistente, cuenta bloqueada (mismo 401), cuenta inactiva, email no verificado |
| `TestRefresh`           | POST /refresh         | Éxito, token inválido, usar access token como refresh                                 |
| `TestChangePassword`    | POST /change-password | Éxito + verificar login, contraseña actual incorrecta, sin autenticación              |
| `TestForgotPassword`    | POST /forgot-password | Email existente (token con hash + restablece), email inexistente (mismo mensaje, sin correo) |
| `TestResetPassword`     | POST /reset-password  | Éxito + verificar login, token inválido, token expirado, token usado                  |
| `TestGetMe`             | GET /users/me         | Éxito, sin autenticación, token inválido                                              |
| `TestEmailVerification` | POST /verify-email    | Éxito + login funciona, token inválido, token expirado, token usado                   |
| `TestHealthCheck`       | GET /health           | Sistema saludable                                                                     |

---

## 18. Ejecutar el servidor

### 18.1 Modo desarrollo (con auto-reload)

```bash
cd be

# Arrancar el servidor con recarga automática al guardar cambios
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Verificar que funciona
curl http://localhost:8000/api/v1/health
# Respuesta: {"status":"healthy","project":"VerdeApp","version":"0.1.0"}
```

### 18.2 Swagger UI

Con el servidor corriendo, abre en el navegador:

```
http://localhost:8000/docs
```

Swagger UI te permite probar todos los endpoints directamente desde el navegador,
ver los schemas de request/response y obtener el token JWT para los endpoints protegidos.

> **Recuerda:** En producción (`ENVIRONMENT=production`), Swagger UI está desactivado
> por seguridad. Un atacante no debería tener documentación gratuita de tu API.

### 18.3 Linting con ruff

```bash
# Verificar errores de estilo y problemas de código
uv run ruff check app/

# Formatear el código automáticamente
uv run ruff format app/

# Verificar y formatear de una vez
uv run ruff check --fix app/ && uv run ruff format app/
```

### 18.4 Flujo completo de verificación

```bash
# 1. Base de datos y correo de prueba corriendo (desde la raíz)
docker compose up -d verde_db verde_mailpit

# 2. Entrar a la carpeta del backend (uv usa el entorno del proyecto automáticamente)
cd be

# 3. Aplicar migraciones
uv run alembic upgrade head

# 4. Linting (sin errores antes de testear)
uv run ruff check app/

# 5. Tests completos con cobertura
uv run pytest -v

# 6. Arrancar el servidor
uv run uvicorn app.main:app --reload
```

---

## 19. Ejecutar sin Docker

Si Docker no está disponible en tu entorno (permisos, recursos, o preferencia),
el sistema puede correr completamente sin contenedores.

### 19.1 Opción A — PostgreSQL instalado localmente

```bash
# Ubuntu / Debian
sudo apt update && sudo apt install -y postgresql

# macOS (Homebrew)
brew install postgresql@17 && brew services start postgresql@17

# Crear usuario y base de datos
sudo -u postgres psql <<SQL
CREATE USER verde_user WITH PASSWORD 'verde_password';
CREATE DATABASE verdeapp_db OWNER verde_user;
\q
SQL
```

Edita `be/.env`:

```bash
DATABASE_URL=postgresql://verde_user:verde_password@localhost:5432/verdeapp_db
```

### 19.2 Opción B — Base de datos cloud gratuita

Servicios como **[Neon](https://neon.tech)**, **[Supabase](https://supabase.com)** o
**[Railway](https://railway.app)** ofrecen planes gratuitos de PostgreSQL.

1. Crear una cuenta y un proyecto en cualquiera de esos servicios.
2. Copiar la **connection string** que te dan (formato `postgresql://...`).
3. Pegarla en `be/.env` como `DATABASE_URL`:

```bash
# Ejemplo (Neon)
DATABASE_URL=postgresql://usuario:contraseña@ep-xxx.us-east-1.aws.neon.tech/verdeapp_db
```

### 19.3 Email sin Docker — Mailpit binario standalone

[Mailpit](https://github.com/axllent/mailpit) también funciona como binario independiente,
sin necesitar Docker:

```bash
# Linux (64-bit)
curl -sSL https://github.com/axllent/mailpit/releases/latest/download/mailpit-linux-amd64.tar.gz \
  | tar -xz
chmod +x mailpit
./mailpit
# → SMTP en localhost:1025 | Web UI en http://localhost:8025

# macOS (Homebrew)
brew install axllent/apps/mailpit
mailpit
```

Luego en `be/.env`:

```bash
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_USERNAME=
SMTP_PASSWORD=
```

### 19.4 Flujo completo sin Docker

```bash
# Terminal 1 — Mailpit standalone (para capturar emails, opcional)
./mailpit

# Terminal 2 — Backend
cd be
uv run alembic upgrade head
uv run uvicorn app.main:app --reload

# Terminal 3 — Frontend
cd fe && pnpm dev
```

> **Sin Mailpit:** Si `SMTP_HOST` está vacío y no hay `RESEND_API_KEY`, el enlace de
> verificación aparece en los logs de uvicorn con el prefijo `📧 ENLACE`.
> Cópialo y ábrelo en el navegador manualmente — es el modo más simple para pruebas rápidas.

---

## Glosario rápido

| Término                  | Qué es en este proyecto                                                        |
| ------------------------ | ------------------------------------------------------------------------------ |
| **ORM**                  | Object-Relational Mapper — SQLAlchemy convierte clases Python en tablas SQL    |
| **Migración**            | Archivo Python que describe un cambio en el esquema de la BD (Alembic)         |
| **Schema Pydantic**      | Clase que define y valida la estructura de los datos de entrada/salida         |
| **JWT**                  | JSON Web Token — string firmado que prueba quién eres sin consultar la BD      |
| **Access Token**         | JWT de corta duración (15 min) para autenticar peticiones                      |
| **Refresh Token**        | JWT de larga duración (7 días) para renovar el access token                    |
| **Hash bcrypt**          | Representación cifrada unidireccional de una contraseña — no se puede revertir |
| **Dependency Injection** | FastAPI ejecuta funciones auxiliares automáticamente antes del endpoint        |
| **CORS**                 | Cross-Origin Resource Sharing — controla quién puede llamar a la API           |
| **Rate Limiting**        | Limitar el número de peticiones por IP/tiempo (OWASP A07)                      |

---

> **Recuerda:** La calidad no es una opción, es una obligación.
> Cada línea de código es una oportunidad de aprender y enseñar.
