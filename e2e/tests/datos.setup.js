import { test as setup } from "@playwright/test";
import { guardarConjuntoDePrueba } from "./support/conjunto-de-prueba.js";

// ¿Qué? Busca una sola vez el conjunto de prueba (con su código de acceso) y lo guarda en un archivo.
// ¿Para qué? Los tests que registran usuarios lo leen del archivo en vez de consultar la BD
//           en cada test: la consulta tarda unos 12 segundos y hacía pasar de 30 s al segundo test.
// ¿Impacto? Corre en el proyecto "setup" de playwright.config.js, antes de los demás tests.
//           El tiempo máximo sube a 2 minutos porque la consulta compite con otros tests.
setup("busca el conjunto de prueba y lo guarda en un archivo", () => {
  setup.setTimeout(120_000);

  guardarConjuntoDePrueba();
});
