// ¿Qué? Reemplazo de la librería de zoom en las pruebas.
// ¿Para qué? `react-native-zoom-toolkit` carga Reanimated y Worklets, que necesitan código nativo y no existen en Jest: sin este
//           reemplazo cualquier prueba que arme la app (el visor de imágenes está en el _layout) falla al cargar (issue #828).
// ¿Impacto? En las pruebas el zoom solo muestra a su hijo tal cual; el pellizcar y arrastrar de verdad se prueba en el teléfono.
jest.mock("react-native-zoom-toolkit", () => ({
  ResumableZoom: ({ children }) => children,
}));
