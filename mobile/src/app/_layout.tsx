import { Stack } from "expo-router";

// ¿Qué? Contenedor raíz de la navegación: cada archivo de src/app es una pantalla.
// ¿Para qué? Expo Router arma la navegación a partir de los archivos, como las rutas de la web.
// ¿Impacto? Todas las pantallas nuevas quedan dentro de este Stack hasta que se defina otra estructura.
export default function RootLayout() {
  return <Stack />;
}
