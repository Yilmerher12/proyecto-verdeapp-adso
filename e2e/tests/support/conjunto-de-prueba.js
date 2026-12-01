import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// ¿Qué? Archivo donde datos.setup.js guarda el conjunto de prueba que encontró.
// ¿Para qué? Registrarse exige elegir un conjunto y escribir su código de acceso. Buscarlo
//           en la BD tarda unos 12 segundos (consulta sobre los 14515 conjuntos del seed);
//           se hace UNA vez por corrida y los tests solo leen este archivo.
// ¿Impacto? Vive en e2e/.auth/ (en .gitignore): cada computador lo crea solo.
const ARCHIVO = path.join(import.meta.dirname, "..", "..", ".auth", "conjunto-de-prueba.json");

// ¿Qué? Busca en la BD de pruebas un conjunto verificado cuyo nombre sea único
//       en su localidad, junto con su código de acceso.
// ¿Para qué? Registrarse exige elegir un conjunto y escribir su código, que
//           reparte el Admin de Conjunto fuera de la app. Aquí no hay Admin de
//           Conjunto sembrado que usar, así que el código se lee de la BD.
// ¿Impacto? Entra al contenedor verde_db_test por docker (sin librería nueva).
//           Si esa BD no está encendida, falla aquí con un error claro en vez de
//           fallar más adelante en el formulario. Solo lo llama datos.setup.js.
function consultarConjuntoDePrueba() {
  const consulta = `
    SELECT c.nombre_conjunto, l.nombre_localidad, c.codigo_acceso
    FROM conjuntos_residenciales c
    JOIN localidades l USING (id_localidad)
    WHERE c.verificado
      AND c.nombre_conjunto ~ '^[A-Za-z]+( [A-Za-z]+)*$'
      AND (SELECT count(*) FROM conjuntos_residenciales x
           WHERE x.id_localidad = c.id_localidad
             AND x.nombre_conjunto ILIKE '%' || c.nombre_conjunto || '%') = 1
    ORDER BY c.nombre_conjunto
    LIMIT 1`;
  const salida = execFileSync(
    "docker",
    ["exec", "verde_db_test", "psql", "-U", "verde_user", "-d", "verdeapp_test_db", "-t", "-A", "-F", "|", "-c", consulta],
    { encoding: "utf8" },
  ).trim();
  const [nombre, localidad, codigo] = salida.split("|");
  if (!codigo) throw new Error("La BD de pruebas no tiene conjuntos: corre `uv run python -m app.seed` apuntando a verdeapp_test_db.");
  return { nombre, localidad, codigo };
}

// ¿Qué? Busca el conjunto de prueba y lo guarda en ARCHIVO.
// ¿Para qué? Que el resto de los tests no repitan la consulta lenta.
// ¿Impacto? Lo llama el proyecto "setup" de playwright.config.js, antes de los demás tests.
export function guardarConjuntoDePrueba() {
  mkdirSync(path.dirname(ARCHIVO), { recursive: true });
  writeFileSync(ARCHIVO, JSON.stringify(consultarConjuntoDePrueba()));
}

// ¿Qué? Lee el conjunto que dejó guardado guardarConjuntoDePrueba().
// ¿Para qué? Rellenar el formulario de registro con un conjunto y un código reales.
// ¿Impacto? Si el archivo no existe es porque no corrió el proyecto "setup" (por ejemplo,
//           con --no-deps): el error dice qué hacer en vez de fallar más adelante.
export function leerConjuntoDePrueba() {
  try {
    return JSON.parse(readFileSync(ARCHIVO, "utf8"));
  } catch {
    throw new Error("No existe e2e/.auth/conjunto-de-prueba.json: corre `pnpm test` sin --no-deps para que el proyecto setup lo cree.");
  }
}
