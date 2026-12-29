// ¿Qué? Reemplazo de la librería de zoom en las pruebas.
// ¿Para qué? `react-native-zoom-toolkit` carga Reanimated y Worklets, que necesitan código nativo y no existen en Jest: sin este
//           reemplazo cualquier prueba que arme la app (el visor de imágenes está en el _layout) falla al cargar (issue #828).
// ¿Impacto? En las pruebas el zoom solo muestra a su hijo tal cual; el pellizcar y arrastrar de verdad se prueba en el teléfono.
jest.mock("react-native-zoom-toolkit", () => ({
  ResumableZoom: ({ children }) => children,
  // La galería del visor dibuja solo la foto con la que se abrió.
  Gallery: ({ data, initialIndex, renderItem }) => renderItem(data[initialIndex], initialIndex),
}));

// ¿Qué? Reemplazo de Reanimated en las pruebas, con solo lo que usa la app.
// ¿Para qué? Reanimated y Worklets necesitan código nativo que no existe en Jest, y sus propios reemplazos (`/mock`) también cargan
//           ese código: cualquier prueba que dibuje un componente animado fallaba al cargar (issue #860).
// ¿Impacto? En las pruebas las animaciones terminan al instante: `withTiming(x)` es `x`, `entering` no hace nada y `useReducedMotion`
//           dice `false`. Si la app empieza a usar otra función de Reanimated, se agrega aquí. Que algo se mueva de verdad se prueba
//           en el teléfono.
function mockDeReanimated() {
  const { View } = require("react-native");
  // Los constructores de animación (`FadeIn.duration(150).delay(60)`) se encadenan: cada llamada devuelve el mismo objeto.
  const encadenable = new Proxy({}, { get: () => () => encadenable });
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (componente) => componente },
    useReducedMotion: () => false,
    useSharedValue: (valor) => ({
      value: valor,
      get() {
        return this.value;
      },
      set(nuevo) {
        this.value = nuevo;
      },
    }),
    useAnimatedStyle: (estilo) => estilo(),
    useAnimatedProps: (props) => props(),
    withTiming: (valor) => valor,
    withDelay: (_espera, valor) => valor,
    withRepeat: (valor) => valor,
    withSequence: (...valores) => valores[valores.length - 1],
    Easing: { out: (f) => f, in: (f) => f, cubic: (x) => x },
    FadeIn: encadenable,
    FadeInDown: encadenable,
    FadeOutDown: encadenable,
    LinearTransition: encadenable,
    SlideInDown: encadenable,
    SlideOutDown: encadenable,
    FadeOut: encadenable,
    Keyframe: function Keyframe() {
      return encadenable;
    },
  };
}

// `expo-router/testing-library` (`renderRouter`) intenta cargar `react-native-reanimated/mock` y, si falla, deja la librería vacía: se le
// da el mismo reemplazo para que las pruebas de pantallas completas también lo vean.
jest.mock("react-native-reanimated", () => mockDeReanimated());
jest.mock("react-native-reanimated/mock", () => mockDeReanimated());

// La librería del teclado usa código nativo: en las pruebas va el reemplazo que ella misma trae (issue #914).
jest.mock("react-native-keyboard-controller", () =>
  require("react-native-keyboard-controller/jest"),
);

// Márgenes del teléfono: las pantallas sin sesión los piden y en una prueba aislada no hay quien los dé.
jest.mock("react-native-safe-area-context", () =>
  require("react-native-safe-area-context/jest/mock").default,
);

// El video de las lecciones usa una vista web nativa: en las pruebas es una vista vacía (issue #963).
jest.mock("react-native-webview", () => ({ WebView: () => null }));

// La librería de Markdown publica JSX sin compilar y Jest no la puede leer: en las pruebas muestra el texto tal cual.
jest.mock("@ronradtke/react-native-markdown-display", () => {
  const { Text } = require("react-native");
  const { createElement } = require("react");
  return { __esModule: true, default: ({ children }) => createElement(Text, null, children) };
});
