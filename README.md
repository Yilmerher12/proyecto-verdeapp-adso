# ♻️ Verde App — Sistema de Gestión de Residuos

> **Proyecto de Formación Titulada** — SENA ADSO | Año 2026
> **Versión:** `v1.0.0-dev` (Fase de Desarrollo)
> **Estado de Acreditación Académica:** Sincronizado con los criterios de evaluación del trimestre.

**Verde App** es una plataforma tecnológica e integral (Full Stack) diseñada para incentivar, coordinar y optimizar la separación de residuos en la fuente dentro de los conjuntos residenciales de Bogotá. El sistema actúa como un canal de comunicación directo y seguro entre los residentes locales y los recicladores de oficio oficiales de cada zona, permitiendo mitigar el impacto ambiental y formalizar los flujos de recolección selectiva en la ciudad.

---

## 👥 Integrantes del Proyecto (Grupo de Trabajo)

* **Yilmer Hernández Camargo** — Aprendiz ADSO
* **Juan Barajas** — Aprendiz ADSO
* **Eisin Yordan Castro** — Aprendiz ADSO
* **Jose Guerrero** — Aprendiz ADSO

---

## 📋 Arquitectura y Modularidad del Repositorio

El proyecto utiliza una estructura de arquitectura limpia y desacoplada, facilitando que cualquier desarrollador o instructor pueda entender e implementar el ecosistema completo sin configuraciones complejas:

* **`be/` (Backend):** API REST robusta construida sobre Python y FastAPI. Administra la lógica de negocio modular, la seguridad criptográfica, autenticación mediante tokens mutables y el mapeo objeto-relacional (ORM).
* **`fe/` (Frontend):** Aplicación de una sola página (SPA) interactiva y de alta fidelidad visual (Estilo Figma) desarrollada en React con tipado estricto en TypeScript y componentes estilizados mediante utilidades de TailwindCSS.
* **`docs/` (Documentación Técnica):** Contiene los artefactos del ciclo de vida del software, incluyendo especificaciones de Requisitos Funcionales (RF), Esquema de Entidad-Relación de la Base de Datos, y configuraciones de despliegue.

---

## 🛠️ Stack Tecnológico y Control de Versiones

| Capa / Componente             | Elemento Tecnológico    | Versión de Referencia   | Impacto Operativo                                                                 |
| :----------------------------- | :---------------------- | :----------------------- | :-------------------------------------------------------------------------------- |
| Backend Core                  | Python & FastAPI        | 3.12-slim / 0.135+      | Ejecución asíncrona de alto rendimiento para endpoints corporativos.              |
| Gestor de Paquetes (Backend)  | uv                      | —                        | Resuelve e instala las dependencias exactas de `pyproject.toml`/`uv.lock` — reemplazó a pip + requirements.txt por resolución más rápida y reproducible. |
| Persistencia / ORM            | PostgreSQL & SQLAlchemy | 17-alpine / 2.0+         | Motor relacional robusto con consultas tipadas y transacciones atómicas.          |
| Control de BD                 | Alembic                 | 1.18+                    | El esquema (tablas y cambios futuros) se crea y versiona con migraciones de Alembic al arrancar el backend; los datos de prueba se siembran aparte con `be/app/seed.py`. |
| Seguridad                     | PyJWT & bcrypt          | 2.15 / 5.0               | Cifrado de contraseñas en hash y tokens de sesión (JWT) con claims de roles inyectados. |
| Frontend Core                 | React & TypeScript      | 19.3 / 5.9+              | Interfaz reactiva basada en componentes modulares y tipado seguro.                |
| Empaquetador Frontend         | Vite                    | 7.3+                     | Servidor de desarrollo con recarga instantánea (HMR) y build de producción optimizado. |
| Estilos UI                    | TailwindCSS             | 4.3+                     | Paradigma Utility-First para diseño adaptivo y consistente con Figma.             |
| Gestor de Paquetes (Frontend) | pnpm (Corepack)         | 11.0.9                   | Resolución eficiente de dependencias mediante almacenamiento enlazado.            |
| Infraestructura               | Docker & Docker Compose | 24+ / 2.20+              | Contenedores herméticos que aseguran el funcionamiento idéntico en cualquier PC.  |
| Servidor Web FE               | Nginx                   | 1.27-alpine              | Servidor de alto rendimiento para la distribución de los estáticos del Frontend.  |
| Servidor SMTP Dev             | Mailpit                 | v1.31 | Captura local de correos (verificación, recuperación, invitaciones) en el puerto 8025. |

---

## ✅ Prerrequisitos del Sistema

Para garantizar que el proyecto se ejecute de forma inmediata en cualquier máquina (Windows, macOS o Linux), se asegura contar con:

* Docker Desktop (Esencial para la inicialización automática de servicios).
* Node.js (Versión 20 LTS o superior).
* pnpm (Habilitado globalmente mediante `corepack enable`).
* Git Bash (Requerido estrictamente en sistemas Windows para la ejecución nativa de scripts y comandos de consola).

---


## 🚀 Cómo ejecutar el proyecto

Hay dos formas de correr la aplicación. Elegir la que mejor que se adapte o se desee:

---

### Método A: Todo con Docker (recomendado para sustentación / demo)

Con este método, un solo comando levanta todo: base de datos, backend, frontend y correo. No se necesita instalar Python ni Node.js.

**Requisito:** tener Docker Desktop instalado y corriendo.

**Pasos:**

```bash
# 1. Clonar el repositorio
git clone https://github.com/Yilmerher12/proyecto-verdeapp-adso.git
cd proyecto-verdeapp-adso

# 2. Copiar los archivos de configuración (no hay que editarlos, funcionan tal cual)
cp be/.env.example be/.env
cp fe/.env.example fe/.env

# 3. Construir y encender todos los servicios
docker compose up -d --build
```

Para verificar que todo quedó encendido:

```bash
docker compose ps
```

Deben aparecer 4 servicios activos (`Up` o `healthy`):
- `verde_db` — Base de datos PostgreSQL
- `verde_be` — Backend (API)
- `verde_fe` — Frontend (interfaz web)
- `verde_mailpit` — Servidor de correo local

Una vez encendido, la aplicación está disponible en:

| Qué | Dirección |
|---|---|
| Aplicación web | http://localhost:3000 |
| API / documentación | http://localhost:8000/docs |
| Bandeja de correos (Mailpit) | http://localhost:8025 |
| Base de datos | `localhost:5433` |

> 🔒 Estos puertos solo aceptan conexiones desde tu propio computador (`docker-compose.yml` los publica en `127.0.0.1`). Nadie más en tu misma red wifi puede entrar a tu base de datos ni a tu bandeja de Mailpit. Si alguna vez necesitas abrir la app desde tu celular en la misma red, eso se hace a propósito y por separado; no es el comportamiento por defecto.

Para apagar todo cuando termines:

```bash
docker compose down
```

---

### Método B: Modo desarrollo local (backend y frontend sin Docker)

Con este método, la base de datos corre en Docker pero el backend y el frontend corren directamente en tu máquina. Sirve para ver los cambios en tiempo real mientras programamos.

**Requisitos:** Docker Desktop, [uv](https://docs.astral.sh/uv/getting-started/installation/) (instala Python 3.12 automáticamente si hace falta) y Node.js 20 instalados.

#### Paso 1 — Encender solo la base de datos y el correo

```bash
docker compose up -d verde_db verde_mailpit
```

#### Paso 2 — Configurar el backend

```bash
# Copiar el archivo de configuración
cp be/.env.example be/.env
```

Luego abrir `be/.env` y verificar que estas dos líneas estén así (deben estar así por defecto):

```dotenv
DATABASE_URL=postgresql://verde_user:verde_password@localhost:5433/verdeapp_db
SMTP_HOST=localhost
```

#### Paso 3 — Encender el backend (Terminal 1 — PowerShell)

> ⚠️ **Importante:** el Paso 1 (encender `verde_db`) tiene que estar hecho y corriendo *antes* de este paso. Si el backend arranca sin la base de datos disponible, falla con un error de conexión rechazada en el puerto 5433.

```powershell
cd be

# Solo la primera vez: instalar dependencias exactas del uv.lock (uv crea el
# entorno virtual solo, no hace falta crearlo ni activarlo a mano)
uv sync

# Aplicar las migraciones de Alembic (crea las tablas)
uv run alembic upgrade head

# Sembrar los datos de prueba (roles, usuarios de ejemplo, conjuntos, etc.)
# Es seguro correrlo varias veces: si la base ya tiene datos, no hace nada.
uv run python -m app.seed

# Encender el servidor
uv run uvicorn app.main:app --reload --port 8000
```

> **Datos de demostración (opcional, para presentar el proyecto):** después del seed normal, `uv run python -m app.seed_demo` agrega 3 conjuntos con residentes, recicladores, 8 semanas de auditorías con fotos, comunicados, novedades, soporte y agenda, para que ningún panel se vea vacío. Los usuarios inventados terminan en `@demo.verdeapp.com` y comparten la contraseña de las cuentas de prueba. Las fechas son relativas al día en que se corre, así que conviene correrlo justo antes de presentar. Las fotos viven en `be/app/data/demo/fotos/`. Si ya hay usuarios `@demo.verdeapp.com`, no hace nada.

> **Correos de las ECA (opcional):** el seed carga las 798 ECA del inventario de la UAESP (Resolución 698 de 2023, versión corregida que la UAESP mandó el 1 de diciembre de 2026; fuente y licencia en `docs/gestion-proyecto/datos/fuente-datos-puntos-acopio-eca.md`), con su nombre, dirección y coordenadas, pero **sin correo de contacto**. Los correos están en `be/app/data/eca_correos_uaesp.csv`, un archivo que **no se sube al repositorio** (es público y algunos correos son personales; está en `.gitignore`, igual que el `.env`) y que el equipo se pasa por otro medio. Si lo tienes, ponlo en esa ruta y corre `uv run python -m app.seed` otra vez: rellena los correos vacíos sin duplicar nada. Sin ese archivo todo funciona igual, solo que las fichas no muestran correo.

> En ejecuciones siguientes normalmente solo hace falta encender uvicorn (uv usa el entorno correcto solo). Repetir `uv run python -m app.seed` no hace daño, pero solo es necesario si empezaste con una base de datos nueva (ej: borraste el volumen de Docker):
> ```powershell
> uv run uvicorn app.main:app --reload --port 8000
> ```

#### Paso 4 — Encender el frontend (Terminal 2 — PowerShell)

```powershell
cd fe

# Solo la primera vez: instalar dependencias
pnpm install

# Encender el servidor de desarrollo
pnpm dev
```

Una vez encendido, la aplicación está disponible en:

| Qué | Dirección |
|---|---|
| Aplicación web | http://localhost:5173 |
| API / documentación | http://localhost:8000/docs |
| Bandeja de correos (Mailpit) | http://localhost:8025 |
| Base de datos | `localhost:5433` |

---

## 🔁 Reiniciar todo desde cero (presentación / demo)

<!--
  ¿Qué? Pasos para dejar el proyecto exactamente como recién clonado: base
        de datos vacía + migraciones + seed (4 usuarios de prueba,
        localidades, conjuntos reales), sin fotos ni adjuntos viejos.
  ¿Para qué? Antes de una sustentación o demo, o cuando la base quedó en un
            estado raro después de pruebas manuales. Antes solo existía un
            "Caso especial" dentro de "Actualizar Migraciones", que servía
            solo para el Método B y no limpiaba las fotos (issue #368).
  ¿Impacto? Borra TODOS los datos: usuarios creados a mano, comunicados,
            auditorías, fotos, todo. No hay forma de recuperarlos.
-->

> ⚠️ **Esto borra todos los datos** (usuarios que creaste, comunicados, auditorías, fotos subidas). Al terminar solo quedan los datos del seed: las 4 [cuentas de prueba](#-usuarios-de-prueba-precargados), las localidades, los conjuntos reales de Bogotá y las 798 ECA del inventario de la UAESP.

> 🆕 **Si tu base de datos se sembró antes del 3 de diciembre de 2026** (con las 799 ECA del inventario anterior), reiníciala con estos pasos: el seed no reemplaza filas que ya existen, así que sin reiniciar seguirías con las dos filas que la UAESP declaró erróneas (ARUMAM 2 y RECOREC CAMARGO) y con los números `105-2` y `605-2`. Después de reiniciar, vuelve a poner en `be/app/data/eca_correos_uaesp.csv` la versión actualizada del archivo de correos, que el equipo se pasa por otro medio (en ella los números 105 y 605 ya apuntan a las organizaciones correctas).

Sigue solo el caso del método con el que corres el proyecto.

### Si usas el Método A (todo con Docker) — recomendado para la sustentación

Desde la raíz del proyecto:

```bash
docker compose down -v
```

```bash
docker compose up -d --build
```

- El primero apaga todos los servicios y, con `-v`, borra sus volúmenes: la base de datos (`db_data`) y las fotos y adjuntos subidos (`be_uploads`).
- El segundo vuelve a levantar todo. Al arrancar, el backend aplica las migraciones y siembra los datos solo (ver el `CMD` de `be/Dockerfile`) — no hay que correr nada más.

Espera a que `docker compose ps` muestre los 4 servicios como `Up` o `healthy` antes de abrir http://localhost:3000.

### Si usas el Método B (backend y frontend en consola)

Antes de empezar, apaga el backend (`Ctrl + C` en la terminal donde corre `uvicorn`). El frontend puede seguir encendido.

**1. Borrar la base de datos y volver a levantarla vacía** (desde la raíz del proyecto):

```bash
docker compose down verde_db
```

```bash
docker volume rm proyecto-verdeapp-adso_db_data
```

```bash
docker compose up -d verde_db
```

> El nombre del volumen depende de la carpeta donde clonaste el repo (`<carpeta>_db_data`). Si el comando falla con "no such volume", revisa el nombre real con `docker volume ls`.

**2. Esperar a que la base de datos esté lista.** Corre este comando hasta que `verde_db` aparezca como `healthy` (con el volumen nuevo, Postgres tarda unos segundos en iniciar; si sigues antes, el siguiente paso falla con `connection to server ... failed`):

```bash
docker ps
```

**3. La base de datos de pruebas no necesita nada.** `pytest` usa su propio contenedor (`verde_db_test`, puerto 5434), que no usa el volumen que acabas de borrar. Si no está encendido, mira la sección "Pruebas y cobertura" más abajo.

**4. Borrar las fotos y adjuntos viejos** (en el Método B se guardan en `be/app/uploads/`, no en un volumen de Docker). Desde la raíz del proyecto, en PowerShell:

```powershell
Remove-Item -Recurse -Force be/app/uploads/adjuntos
```

```powershell
Remove-Item -Recurse -Force be/app/uploads/evidencias-auditoria
```

```powershell
Remove-Item -Recurse -Force be/app/uploads/perfiles
```

> Si alguna carpeta no existe (nadie subió nada de ese tipo), PowerShell muestra un error que se puede ignorar. El backend vuelve a crear cada carpeta la próxima vez que alguien sube un archivo. No borres el archivo `be/app/uploads/.gitkeep`.

**5. Aplicar las migraciones y sembrar los datos** — desde `be/` (desde la raíz, `uv` no encuentra `alembic`):

```bash
cd be
```

```bash
uv run alembic upgrade head
```

```bash
uv run python -m app.seed
```

**6. Encender de nuevo el backend:**

```bash
uv run uvicorn app.main:app --reload --port 8000
```

---

## 🧯 Solución de Problemas Comunes

<!--
  ¿Qué? Antes el README solo cubría un caso puntual (encender la BD antes
        que el backend) y el reinicio total de la base de datos — nada
        general para alguien clonando el proyecto por primera vez.
  ¿Para qué? Que un error al levantar el proyecto no deje a la persona sin
             ninguna pista de por dónde empezar a buscar.
  ¿Impacto? Reduce cuántas veces alguien del equipo tiene que preguntar
            "¿a alguien más le pasó esto?" en el chat del grupo.
-->

**Un puerto ya está en uso** (`3000`, `5173`, `8000`, `5433` u `8025`)

Suele pasar si dejaste corriendo una instancia anterior del proyecto, u otro programa en tu máquina ya usa ese puerto (por ejemplo, un PostgreSQL instalado localmente compite por el `5432`, por eso VerdeApp usa `5433`). Revisa qué proceso lo tiene ocupado y ciérralo, o apaga los contenedores anteriores con `docker compose down` antes de volver a encender.

**`pnpm dev` termina con `Port 5173 is already in use`**

Otro programa (casi siempre un `pnpm dev` anterior que dejaste abierto) tiene el puerto `5173`. Vite ya no se pasa solo al `5174`: antes lo hacía y el login fallaba con un error que el navegador muestra como "CORS", porque el backend solo acepta los orígenes `:5173` y `:3000` (`ALLOWED_ORIGINS` en `be/app/main.py`). Libera el puerto y vuelve a correr `pnpm dev`. En Windows (PowerShell), primero mira qué proceso lo usa; el número que sale al final de la línea es el PID:

```powershell
netstat -ano | findstr :5173
```

Luego ciérralo con ese número (reemplaza `1234`):

```powershell
taskkill /PID 1234 /F
```

**`uv` o `pnpm` no se reconocen como comando**

Significa que no están instalados, o que instalaste una versión distinta a la que espera el proyecto. Revisa la tabla de la sección "🛠️ Stack Tecnológico y Control de Versiones" más arriba para la versión exacta, e instálalos siguiendo la documentación oficial de cada herramienta.

**El backend falla con "conexión rechazada" al arrancar**

El backend necesita la base de datos (`verde_db`) corriendo *antes* de encenderse — ver la advertencia en el Paso 1 más arriba. Enciende primero `docker compose up -d verde_db` y espera unos segundos a que el contenedor esté listo, antes de correr `uvicorn`.

**La app arranca pero falla con errores de configuración faltante**

Casi siempre significa que falta el archivo `.env` (backend) o que le faltan variables. Copia `be/.env.example` a `be/.env` si no lo has hecho, y compara que tengas todas las variables que pide `be/app/config.py` — ninguna puede quedar vacía.

**Docker no arranca, o los contenedores se quedan reiniciando en bucle**

Confirma que Docker Desktop esté corriendo (no solo instalado) antes de cualquier comando `docker compose`. Si un contenedor sigue reiniciándose, revisa sus logs con `docker compose logs <nombre-del-servicio>` — casi siempre señala el problema real (una variable de entorno faltante, un puerto ocupado, etc.).

**Nada de esto resolvió el problema**

Antes de perder mucho tiempo solo, pregunta en el chat del grupo — es más probable que ya le haya pasado a alguien más de lo que parece.

---

## 🗄️ Conexión a la Base de Datos

La base de datos vive dentro de Docker pero se puede consultar desde tu máquina. Antes de conectarnos, asegurarse de que el contenedor `verde_db` esté corriendo.

**Datos de conexión:**

| Campo | Valor |
|---|---|
| Host | `localhost` |
| Puerto | `5433` |
| Base de datos | `verdeapp_db` |
| Usuario | `verde_user` |
| Contraseña | `verde_password` |
| SSL | `disable` |

> El puerto es `5433` y no `5432` para evitar conflictos con instalaciones locales de PostgreSQL.

---

### Opción 1: pgAdmin

1. Abrir pgAdmin
2. Clic derecho en **Servers** → **Register** → **Server**
3. Pestaña **General** → escribir como nombre: `VerdeApp`
4. Pestaña **Connection** → llenar los datos de la tabla de arriba
5. Pestaña **SSL** → SSL mode: `disable`
6. Clic en **Save**

---

### Opción 2: Extensión de VS Code (SQLTools)

El repositorio ya incluye la conexión preconfigurada en `.vscode/settings.json`. Solo necesitas:

1. Instalar la extensión **SQLTools** y **SQLTools PostgreSQL Driver** en VS Code
2. Abrir el panel de SQLTools (ícono de base de datos en la barra lateral)
3. Aparecerá la conexión **VerdeApp** lista para usar — solo hacer clic en **Connect**

---

### Opción 3: Desde la terminal (sin instalar nada extra)

```bash
docker exec -it verde_db psql -U verde_user -d verdeapp_db
```

Comandos útiles dentro de la consola de PostgreSQL:

```sql
\dt                       -- ver todas las tablas
SELECT * FROM usuarios;   -- ver usuarios registrados
SELECT * FROM roles;      -- ver roles disponibles
\q                        -- salir
```

## 🔄 Actualizar Migraciones de Alembic (proyecto ya clonado)

Esta sección es para cuando **ya tienes el proyecto funcionando localmente** y necesitas ponerlo al día después de traer cambios nuevos con `git pull` (o al cambiar de rama a una que agregó/modificó una migración) — no es parte del primer arranque, ver [🚀 Cómo ejecutar el proyecto](#-cómo-ejecutar-el-proyecto) para eso.

### Caso normal — aplicar migraciones nuevas

El caso de todos los días: alguien agregó una migración nueva (una tabla, una columna) y la trajiste con `git pull`. Tu base de datos actual **no se borra ni se toca** — solo se le aplican los cambios pendientes:

```bash
cd be
uv run alembic upgrade head
```

Es seguro correrlo aunque no haya nada nuevo — si ya estás al día, no hace nada.

> Para ver en qué migración está tu base de datos ahora mismo (útil si algo no cuadra): `uv run alembic current`. Para ver el historial completo de migraciones del proyecto: `uv run alembic history`.

### Caso especial — reiniciar la base de datos desde cero

Solo hace falta si tu base de datos quedó en un estado raro (por ejemplo, después de haber probado algo manual directamente sobre ella, o un conflicto de migraciones que no se resuelve con `upgrade head`). Los pasos completos, para el Método A y el Método B, están en [🔁 Reiniciar todo desde cero](#-reiniciar-todo-desde-cero-presentación--demo).

---

## 🔑 Usuarios de Prueba Precargados

Cada vez que se siembra la base de datos (`uv run python -m app.seed`, o automáticamente al levantar con Docker), quedan creadas estas 4 cuentas de prueba. Todas comparten la misma contraseña.

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador del Sistema | `admin@verdeapp.com` | `AdminVerde2026*` |
| Administrador de Conjunto | `admin.conjunto.prueba@verdeapp.com` | `AdminVerde2026*` |
| Reciclador | `reciclador.prueba@verdeapp.com` | `AdminVerde2026*` |
| Residente | `residente.prueba@verdeapp.com` | `AdminVerde2026*` |

> ⚠️ **Importante:** Administrador del Sistema y Administrador de Conjunto **no tienen registro público** — solo existen estas cuentas sembradas (el Admin de Conjunto se crea normalmente por invitación del Admin del Sistema, ver [HU-018](docs/requisitos/HUs/HU-018_admin_sistema_invita_admin_conjunto.md); en el registro, la opción "¿Administras un conjunto?" explica cómo pedir esa invitación, ver [HU-002](docs/requisitos/HUs/HU-002_registro_de_cuenta.md) CA-002.7). Si olvidas estas credenciales en un equipo nuevo (p. ej. en el SENA), no hay forma de crear otra cuenta de esos dos roles desde la interfaz — hay que volver a esta tabla.
>
> Residente y Reciclador sí tienen registro público (`/register`), así que para esos dos roles siempre puedes crear una cuenta nueva si lo necesitas.

---

## 📁 Estructura Detallada del Proyecto

A continuación se detalla la organización exacta del monorepositorio alojado en GitHub. Cabe destacar que, por seguridad y rendimiento, los archivos de entorno (`.env`), módulos de Node (`node_modules`) y entornos virtuales de Python (`.venv`) están excluidos mediante el `.gitignore`.

```plaintext
verde-app/
├── .github/                 # Configuraciones del repositorio y flujos de trabajo
├── .vscode/                 # Configuraciones de interfaz y entorno para VS Code
├── scripts/                 # Utilidades Bash (start.sh, stop.sh) para automatizar contenedores
├── be/                      # Backend (Python + FastAPI)
│   ├── app/                 # Código fuente principal de la API
│   │   ├── data/            # CSV de conjuntos residenciales reales y de las 798 ECA de la UAESP, y el JSON de los módulos educativos (lo usa seed.py)
│   │   ├── models/          # Entidades e imperativos relacionales de SQLAlchemy
│   │   ├── routers/         # Controladores de endpoints divididos por recursos
│   │   ├── schemas/         # Modelos de validación estricta de Pydantic (DTOs)
│   │   ├── services/        # Lógica de negocio pura encapsulada
│   │   ├── tests/           # Entorno de pruebas automatizadas (pytest)
│   │   ├── uploads/         # Imágenes subidas por los usuarios, servidas en /uploads
│   │   ├── utils/           # Helpers de infraestructura (seguridad, correo, imágenes, logs)
│   │   ├── seed.py          # Siembra roles, localidades, cuentas de prueba, conjuntos reales, ECA de la UAESP y módulos educativos
│   │   ├── database.py      # Configuración de la sesión y conexión con la BD
│   │   ├── dependencies.py  # Inyección de dependencias (Autenticación, Sesión DB)
│   │   └── main.py          # Punto de entrada y configuración central de FastAPI
│   ├── .env.example         # Plantilla de variables de entorno (Sin datos sensibles)
│   ├── alembic/versions/    # Migraciones: el esquema solo cambia por aquí, nunca con create_all()
│   ├── alembic.ini          # Configuración de Alembic
│   ├── Dockerfile           # Instrucciones de empaquetado para la imagen Docker
│   ├── pyproject.toml       # Manifiesto de dependencias (lo lee uv)
│   └── uv.lock              # Versiones EXACTAS resueltas de cada dependencia
├── fe/                      # Frontend (React + TypeScript + Vite)
│   ├── src/                 # Código fuente de la interfaz
│   │   ├── __tests__/       # Entorno de pruebas del Frontend
│   │   ├── api/             # Instancia de Axios (cookies de sesión, renovación) y endpoints de auth
│   │   ├── components/      # Componentes UI reutilizables (ui/), layouts (layout/) y piezas de los paneles
│   │   ├── config/          # Ícono y color de cada rol, semáforo de auditorías, categorías educativas
│   │   ├── context/         # Proveedores de estado global (Context API)
│   │   ├── hooks/           # Ganchos personalizados (Lógica reutilizable)
│   │   ├── lib/             # Un cliente por recurso (*Api.ts), fechas, validaciones, eventos entre componentes
│   │   ├── locales/         # Textos de la interfaz en español e inglés
│   │   ├── pages/           # Una vista por ruta; dashboards/ tiene el panel de cada rol
│   │   └── types/           # Definiciones estrictas de interfaces TypeScript
│   ├── .env.example         # Plantilla de variables de entorno del Frontend
│   ├── Dockerfile           # Instrucciones de empaquetado para la imagen Docker
│   ├── nginx.conf           # Configuración del servidor Nginx para despliegue
│   ├── package.json         # Manifiesto de dependencias y scripts de Node.js
│   ├── pnpm-lock.yaml       # Árbol de dependencias bloqueado (Instalaciones exactas)
│   └── vite.config.ts       # Configuración del empaquetador Vite
├── e2e/                     # Pruebas E2E con Playwright (navegador real contra front + back + BD)
│   ├── tests/               # Un archivo *.spec.js por flujo probado
│   └── playwright.config.js # URL del frontend y cómo levantarlo
├── docs/                    # Requisitos (HU/RF/RNF), conceptos, UML y gestión del proyecto
├── .gitignore               # Reglas de exclusión de Git (Ignora credenciales y cachés)
├── docker-compose.yml       # Archivo maestro de orquestación de contenedores Docker
├── LICENSE                  # Licencia del proyecto (CC BY-NC-SA 4.0)
└── README.md                # Documento principal de presentación y guía (Este archivo)
```

## 📏 Convenciones del Equipo de Desarrollo

### Código Limpio e Idioma Homogéneo

El código (variables, funciones, nombres de archivo, rutas de API) se escribe en inglés. Los comentarios, la documentación y los mensajes de commit descriptivos se escriben en español — regla documentada en [`docs/requisitos/restricciones.md`](docs/requisitos/restricciones.md) y aplicada de forma consistente en todo el proyecto.

### Documentación Estructural Obligatoria

Los bloques funcionales y métodos de negocio del backend y frontend deben incorporar comentarios bajo el estándar pedagógico de responder de manera explícita:

* **¿Qué hace?**: Propósito inmediato del bloque de código.
* **¿Para qué sirve?**: Justificación de su existencia en la regla de negocio.
* **¿Impacto técnico?**: Comportamiento en memoria, base de datos o UI.

### Gobernanza del Gestor de Paquetes

Queda estrictamente restringido el uso de npm o yarn en el directorio frontend. Toda adición de bibliotecas debe ejecutarse a través de pnpm para salvaguardar la integridad estructural del archivo `pnpm-lock.yaml`.

---

## 🌿 Modelo de Ramas y Commits

El proyecto usa tres ramas permanentes y ramas de trabajo temporales:

* **`main`** — versión estable, la que se etiqueta para cada entrega (ej. `v1.0.0`). Nunca se trabaja directo aquí.
* **`stg`** (staging) — rama intermedia de verificación. Recibe una copia de `develop` y ahí se prueba ese conjunto exacto de cambios antes de pasarlo a `main`. Nunca se trabaja directo aquí.
* **`develop`** — rama de integración. Todo el trabajo en curso se fusiona aquí primero.
* **Ramas de trabajo** — una por cada tarjeta/tarea, siempre creada a partir de `develop`, nunca directo sobre `develop` o `main`. El prefijo indica el tipo de cambio:

| Prefijo | Se usa para |
|---|---|
| `feat/` | Una funcionalidad nueva |
| `fix/` | Corregir un error o comportamiento incorrecto |
| `docs/` | Solo documentación, sin cambios de código |
| `chore/` | Mantenimiento (dependencias, configuración) sin efecto funcional |
| `content/` | Cambios de contenido (textos, datos de ejemplo) sin lógica nueva |
| `test/` | Solo pruebas (ej. los retos semanales del bootcamp de testing: `test/semana-01`) |

**Flujo normal:** crear la rama desde `develop` → hacer el cambio → abrir un Pull Request hacia `develop` → esperar a que el CI (pruebas automáticas) pase en verde → fusionar. `main` solo recibe código a través de `stg`, y `stg` solo recibe código de `develop`:

```
rama de trabajo → develop → stg → main
```

**Flujo de entrega:** cuando se prepara una entrega se abre un Pull Request de `develop` hacia `stg`, se prueba ahí el conjunto completo (CI en verde y revisión manual con las 4 cuentas de prueba) y, si todo está bien, se abre un Pull Request de `stg` hacia `main` y se etiqueta la versión. Si en `stg` aparece un error, **no se corrige en `stg`**: se arregla en una rama de trabajo desde `develop` y se vuelve a pasar a `stg`, para que `stg` y `develop` nunca queden distintas.

**Mensajes de commit:** siguen [Conventional Commits](https://www.conventionalcommits.org/) — `tipo: descripción en español`, por ejemplo `fix: bloquear reportes repetidos sin espera` o `docs: actualizar diagramas UML`. El tipo (`feat`, `fix`, `docs`, `chore`, `test`) coincide con el prefijo de la rama.

---

## 📚 Índice de Documentación

Toda la documentación vive en `docs/`, en Markdown, versionada junto con el código:

| Carpeta | Contenido |
|---|---|
| [`docs/README.md`](docs/README.md) | **El mapa de toda la carpeta `docs/`:** qué hay en cada lugar y a cuál ir según lo que busques |
| [`docs/requisitos/HUs/`](docs/requisitos/HUs/) | Historias de Usuario — una por funcionalidad concreta desde la perspectiva del usuario |
| [`docs/requisitos/RFs/`](docs/requisitos/RFs/) | Requisitos Funcionales (RQF) — qué debe hacer el sistema, con reglas de negocio y endpoints asociados |
| [`docs/requisitos/RNFs/`](docs/requisitos/RNFs/) | Requisitos No Funcionales — seguridad, disponibilidad, rendimiento, usabilidad, accesibilidad, mantenibilidad |
| [`docs/requisitos/restricciones.md`](docs/requisitos/restricciones.md) | Reglas transversales del proyecto (idioma del código, convención de ramas/commits, versionado de dependencias) |
| [`docs/arquitectura.md`](docs/arquitectura.md) | Diagramas de la arquitectura: el sistema completo, las capas del backend, la estructura del frontend, una petición autenticada y el flujo de ramas con el CI |
| [`docs/conceptos/`](docs/conceptos/) | Explicación pedagógica de OWASP Top 10, accesibilidad (ARIA/WCAG) y patrones de arquitectura, con evidencia real de archivo y línea |
| [`docs/referencia-proyecto/diagramas-UML/`](docs/referencia-proyecto/diagramas-UML/) | Modelo entidad-relación, modelo relacional (MR), diagrama de clases y catálogo de casos de uso |
| [`docs/gestion-proyecto/`](docs/gestion-proyecto/README.md) | Investigaciones, decisiones, ideas, auditorías, prototipos, planeación y referencia, cada una en su subcarpeta con su índice. Auditoría de dependencias, seguimiento de sprints y decisiones de alcance. En [`informes-scrum/`](docs/gestion-proyecto/planeacion/informes-scrum/) están los informes semanales del Scrum Master |
| [`docs/matriz-rotacion.md`](docs/matriz-rotacion.md) | Bootcamp de testing: capa de cada integrante por semana y cobertura registrada |
| [`docs/despliegue.md`](docs/despliegue.md) | Cómo arranca el backend, variables de entorno de cada parte, errores de arranque y cómo se desplegaría el proyecto |
| [`docs/api.md`](docs/api.md) | Lista completa de los 104 endpoints del backend: qué hace cada uno y quién puede usarlo |

Cada HU/RF/RNF tiene un campo **Estado** (`Implementada`, `Parcial`, `Por implementar`) que se actualiza cada vez que su funcionalidad cambia de verdad — es la fuente de verdad más confiable sobre qué tan avanzado está el proyecto, más que cualquier resumen (incluido este README).

---

## 📊 Estado del Proyecto

| Métrica | Avance |
|---|---|
| Historias de Usuario | 53 / 53 implementadas |
| Requisitos Funcionales | 21 / 21 implementados |
| Requisitos No Funcionales | 4 / 6 completos (2 parciales — de naturaleza continua: se miden, no se "terminan") |
| Pruebas backend (pytest) | 915 (3 de noviembre de 2026; conteo de hoy: `uv run pytest -q` desde `be/`) |
| Pruebas frontend (vitest) | 899 (3 de noviembre de 2026; conteo de hoy: `pnpm test` desde `fe/`) |

---

## 🧪 Pruebas y cobertura

| Tipo | Dónde | Comando |
|---|---|---|
| API e integración (BD real `verdeapp_test_db`) | `be/app/tests/` | `uv run pytest` desde `be/` |
| Componentes React | `fe/src/__tests__/` | `pnpm test` desde `fe/` |
| E2E (navegador real) | `e2e/tests/` | `pnpm test` desde `e2e/` |

**BD de pruebas del backend** (contenedor `verde_db_test`, puerto 5434, sin volumen: no guarda nada al apagarse). Requiere `TEST_DATABASE_URL` en `be/.env` (el valor está en `be/.env.example`). Tres comandos, desde la raíz del proyecto:

```bash
docker compose up -d --wait verde_db_test
```

```bash
cd be
```

```bash
uv run pytest -q
```

Para apagarla y borrar todo rastro (desde la raíz):

```bash
docker compose down -v verde_db_test
```

Si `pytest` se detiene con "Falta TEST_DATABASE_URL", agrega esa variable a `be/.env`. Si falla con "connection refused" en el puerto 5434, enciende la BD con el primer comando.

**Documentación de las pruebas** (`docs/pruebas/`): el [plan de pruebas](docs/pruebas/plan-de-pruebas.md) (alcance, niveles, ambiente y criterios), el [informe de pruebas automatizadas](docs/pruebas/informe-pruebas-automatizadas.md) (resultados y casos de una ejecución real) y el [reporte de ejecución y defectos](docs/pruebas/reporte-ejecucion-y-defectos.md) (defectos con su severidad y su estado).

**Última ejecución documentada (20 de noviembre de 2026):** 2138 pruebas automatizadas (1012 del backend, 1124 del frontend y 2 E2E), 2137 pasaron y 1 quedó omitida a propósito por un defecto conocido (issue #685, corregido después en el PR #693: el frontend quedó en 1127 de 1127 pruebas en verde). La cobertura fue de 97.3 % de líneas en el backend y 89.4 % en el frontend. El detalle está en el [informe de pruebas automatizadas](docs/pruebas/informe-pruebas-automatizadas.md).

**Cobertura**: `uv run pytest` y `pnpm test` (en `fe/`) miden siempre qué porcentaje del código ejecutan las pruebas, y **fallan** si baja del umbral configurado (`fail_under` en `be/pyproject.toml`, `thresholds` en `fe/vite.config.ts`). El CI corre esos mismos comandos, así que un PR que baje la cobertura queda en rojo. El umbral solo sube; su historial está en [`docs/matriz-rotacion.md`](docs/matriz-rotacion.md).

**E2E, primera vez** (desde `e2e/`): `pnpm install`, luego `pnpm exec playwright install chromium` (descarga el navegador) y copia `e2e/.env.example` como `e2e/.env` (las cuentas de prueba que leen los tests; ese archivo no se sube a Git). Antes de `pnpm test`, el backend y la BD deben estar encendidos (Método B); el frontend lo levanta Playwright solo. `pnpm codegen` abre un navegador que graba lo que haces y lo convierte en código de test.

**E2E que crean sus propios datos** (`e2e/tests/registro-residente.spec.js`): registran un Residente nuevo desde la pantalla (correo único por ejecución), abren el enlace de verificación que llega a Mailpit e inician sesión. No usan cuentas del seed. Para que corran sobre la BD de pruebas y no sobre la de desarrollo, desde la raíz: `docker compose up -d --wait verde_db_test` y `docker compose up -d verde_mailpit`. Luego, en una terminal PowerShell desde `be/`, apunta el backend a la BD de pruebas con `$env:DATABASE_URL = "postgresql://verde_user:verde_password@localhost:5434/verdeapp_test_db"` (solo vale en esa terminal) y apaga el límite de peticiones con `$env:RATE_LIMIT_ENABLED = "false"` (los E2E salen todos desde la misma IP y, con `--repeat-each`, agotarían el límite de 5 registros por minuto y recibirían 429 sin que la app tenga un defecto; con `ENVIRONMENT=production` el backend no arranca si está apagado), corre `uv run alembic upgrade head`, `uv run python -m app.seed` y `uv run uvicorn app.main:app --port 8000` (el backend de desarrollo en el 8000 debe estar apagado). Por último `pnpm test` desde `e2e/`. La prueba lee el código de acceso del conjunto con `docker exec verde_db_test psql`, así que el contenedor debe llamarse `verde_db_test`. `pytest` vacía `verde_db_test` cada vez que corre: no lo uses mientras tienes esa BD preparada para los E2E, y si lo corriste, vuelve a ejecutar `uv run alembic upgrade head` y `uv run python -m app.seed` antes de los E2E.

**E2E: sesión y datos que se preparan una vez** (`e2e/tests/*.setup.js`): antes de los demás tests, Playwright corre el proyecto `setup`, que inicia sesión como Administrador de Conjunto del seed y busca el conjunto de prueba para registrarse. Los dos resultados quedan en `e2e/.auth/` (en `.gitignore`: lo crea cada computador y trae una sesión, nunca se sube a Git) y los tests solo los leen; un test que necesite esa sesión usa `test.use({ storageState: SESION_ADMIN_CONJUNTO })` (de `tests/support/sesiones.js`). Si ya tenías un `e2e/.env`, agrégale las variables `E2E_ADMIN_CONJUNTO_EMAIL` y `E2E_ADMIN_CONJUNTO_PASSWORD` de `e2e/.env.example`. Las ayudas compartidas (verificar el correo en Mailpit, registrar un Residente) viven en `e2e/tests/support/`. Para comprobar que la suite es estable: `pnpm exec playwright test --repeat-each=5`.

**E2E y el CI**: las carpetas `e2e/playwright-report/` y `e2e/test-results/` **no se suben como artefacto** del CI (ya están en `.gitignore`). Las trazas de Playwright guardan paso a paso lo que hizo el navegador, y pueden incluir el correo y la contraseña de las cuentas de prueba. Si algún día el CI sube esos reportes, hay que revisar primero qué contienen. Las dependencias de `e2e/` las vigilan Dependabot y un paso `pnpm audit` del CI, igual que las de `fe/`.

---

## 🎓 Contexto Formativo

Este software se desarrolla bajo la metodología activa de "Apropiación de Conocimiento Mediante Proyectos" en cumplimiento con las fases de análisis, diseño y desarrollo del programa de formación tecnológica ADSO del SENA. Su distribución tiene fines netamente pedagógicos, ilustrativos y demostrativos para el portafolio de evidencias del equipo de trabajo.
