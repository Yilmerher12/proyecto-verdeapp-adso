import "@/i18n";

import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { SesionProvider, useSesion } from "@/auth/SesionProvider";
import { VisorDeImagenProvider } from "@/components/VisorDeImagen";
import { useTheme } from "@/hooks/use-theme";
import { GRUPO_POR_ROL } from "@/navegacion/barras";
import { aplicarPreferenciasGuardadas } from "@/preferencias/preferencias";

// ¿Qué? Navegación de la app: decide qué pantallas se pueden ver según haya sesión y según el rol.
// ¿Para qué? Sin sesión se ve primero la bienvenida (después el login, el registro y olvidé mi contraseña); con sesión, solo la carpeta de rutas del rol de la persona
//           (residente, reciclador, admin-conjunto o admin-sistema). Stack.Protected hace esa redirección sola
//           cuando el estado de la sesión cambia (al entrar, al cerrar sesión o al vencer): no hay ningún
//           router.replace escrito a mano.
// ¿Impacto? Las pantallas de (comun) (cuenta, notificaciones) las ven los cuatro roles, siempre con sesión,
//           y se abren por encima de la barra con flecha de volver. La dirección «/» (index.tsx) manda a la carpeta
//           del rol. Una carpeta de otro rol no existe para la persona: no puede abrir sus rutas. Mientras se leen los
//           tokens guardados (estado "cargando") se muestra una rueda de carga, para no parpadear el login ante
//           alguien que sí tiene sesión. Cada carpeta dibuja su propio encabezado y barra (BarraDePestanas).
// ¿Qué? Pantalla donde cae la app cuando la dirección «/» no está permitida (sin sesión, «/» manda a la raíz con sesión).
// ¿Para qué? Sin sesión, la primera pantalla tiene que ser la bienvenida y no el login (issue #876).
export const unstable_settings = { initialRouteName: "bienvenida" };

function Navegacion() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { estado, perfil } = useSesion();

  if (estado === "cargando") {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.inset,
        }}
      >
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  const haySesion = estado === "con-sesion";
  const grupoDelRol = haySesion && perfil ? GRUPO_POR_ROL[perfil.role_id] : undefined;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.card },
        headerTintColor: theme.text,
        contentStyle: { backgroundColor: theme.inset },
      }}
    >
      {Object.values(GRUPO_POR_ROL).map((grupo) => (
        <Stack.Protected key={grupo} guard={grupoDelRol === grupo}>
          <Stack.Screen name={grupo} options={{ headerShown: false }} />
        </Stack.Protected>
      ))}
      <Stack.Protected guard={haySesion}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(comun)/quiz" options={{ headerShown: false }} />
        <Stack.Screen name="(comun)/cuenta" options={{ title: t("navegacion.cuenta") }} />
        <Stack.Screen name="(comun)/perfil" options={{ title: t("navegacion.perfil") }} />
        <Stack.Screen
          name="(comun)/cambiar-contrasena"
          options={{ title: t("navegacion.cambiarContrasena") }}
        />
        <Stack.Screen name="(comun)/soporte" options={{ title: t("navegacion.soporte") }} />
        <Stack.Screen name="(comun)/comunicado" options={{ title: t("navegacion.comunicado") }} />
        <Stack.Screen name="(comun)/auditoria" options={{ title: t("navegacion.auditoria") }} />
        <Stack.Screen
          name="(comun)/punto-acopio"
          options={{ title: t("navegacion.puntoAcopio") }}
        />
        <Stack.Screen
          name="(comun)/notificaciones"
          options={{ title: t("navegacion.notificaciones") }}
        />
      </Stack.Protected>
      <Stack.Protected guard={!haySesion}>
        <Stack.Screen name="bienvenida" options={{ headerShown: false, statusBarStyle: "light" }} />
        <Stack.Screen
          name="login"
          options={{ title: t("auth.login.submit"), headerShown: false, statusBarStyle: "light" }}
        />
        <Stack.Screen
          name="registro"
          options={{ title: t("navegacion.registro"), headerShown: false, statusBarStyle: "light" }}
        />
        <Stack.Screen
          name="cuenta-administrador"
          options={{ title: t("navegacion.cuentaAdministrador") }}
        />
        <Stack.Screen
          name="olvide-contrasena"
          options={{
            title: t("navegacion.olvideContrasena"),
            headerShown: false,
            statusBarStyle: "light",
          }}
        />
      </Stack.Protected>
    </Stack>
  );
}

// ¿Qué? Raíz de la app: carga i18n (el import de arriba), abre el proveedor de la sesión y dibuja la navegación.
// ¿Impacto? SesionProvider tiene que envolver a Navegacion y a todas las pantallas: ahí vive el estado de la sesión.
export default function RootLayout() {
  // ¿Qué? Aplica el idioma y el tema que la persona eligió en «Cuenta» (si eligió alguno).
  useEffect(() => {
    void aplicarPreferenciasGuardadas();
  }, []);

  return (
    <KeyboardProvider>
      <SesionProvider>
        <VisorDeImagenProvider>
          <Navegacion />
        </VisorDeImagenProvider>
      </SesionProvider>
    </KeyboardProvider>
  );
}
