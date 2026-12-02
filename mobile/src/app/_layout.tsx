import "@/i18n";

import { Stack } from "expo-router";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Contenedor raíz de la navegación: cada archivo de src/app es una pantalla.
// ¿Para qué? Expo Router arma la navegación a partir de los archivos, como las rutas de la web.
//           Aquí también se pintan con el tema el encabezado y el fondo de todas las pantallas,
//           y se carga i18n (el import de arriba) antes de dibujar cualquier pantalla.
// ¿Impacto? Todas las pantallas nuevas quedan dentro de este Stack hasta que se defina otra estructura.
//           Sin estos colores, el encabezado se quedaría claro con el teléfono en modo oscuro.
export default function RootLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.card },
        headerTintColor: theme.text,
        contentStyle: { backgroundColor: theme.background },
      }}
    />
  );
}
