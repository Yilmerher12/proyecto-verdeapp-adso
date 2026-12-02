import "@/i18n";

import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useTranslation } from "react-i18next";

import { SesionProvider, useSesion } from "@/auth/SesionProvider";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Navegación de la app: decide qué pantallas se pueden ver según haya sesión o no.
// ¿Para qué? Con sesión solo se ve la pantalla inicial; sin sesión, solo el login. Stack.Protected hace
//           esa redirección sola cuando el estado de la sesión cambia (al entrar, al cerrar sesión o al
//           vencer): no hay ningún router.replace escrito a mano.
// ¿Impacto? Mientras se leen los tokens guardados (estado "cargando") se muestra una rueda de carga, para
//           no parpadear el login ante alguien que sí tiene sesión. El encabezado y el fondo usan el tema.
function Navegacion() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { estado } = useSesion();

  if (estado === "cargando") {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.background,
        }}
      >
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  const haySesion = estado === "con-sesion";

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.card },
        headerTintColor: theme.text,
        contentStyle: { backgroundColor: theme.background },
      }}
    >
      <Stack.Protected guard={haySesion}>
        <Stack.Screen name="index" options={{ title: "VerdeApp" }} />
      </Stack.Protected>
      <Stack.Protected guard={!haySesion}>
        <Stack.Screen name="login" options={{ title: t("auth.login.submit") }} />
      </Stack.Protected>
    </Stack>
  );
}

// ¿Qué? Raíz de la app: carga i18n (el import de arriba), abre el proveedor de la sesión y dibuja la navegación.
// ¿Impacto? SesionProvider tiene que envolver a Navegacion y a todas las pantallas: ahí vive el estado de la sesión.
export default function RootLayout() {
  return (
    <SesionProvider>
      <Navegacion />
    </SesionProvider>
  );
}
