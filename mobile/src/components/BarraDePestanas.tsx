import { Tabs } from "expo-router";
import { Pressable } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { EncabezadoAcciones } from "@/components/EncabezadoAcciones";
import { useTheme } from "@/hooks/use-theme";
import type { Boton } from "@/navegacion/barras";

// ¿Qué? Barra de pestañas de abajo con los botones que se le pasen, con los colores del tema.
// ¿Para qué? Las cuatro carpetas de rol (residente, reciclador, admin-conjunto, admin-sistema) dibujan la
//           misma barra con distintos botones; así el aspecto se cambia en un solo lugar.
// ¿Impacto? Lleva el encabezado de cada pantalla con su título, la campana y la foto (EncabezadoAcciones). `internas` son
//           pantallas de la misma carpeta que no llevan botón en la barra (por ejemplo Desempeño, que se abre desde la
//           tarjeta «Mi conjunto»): se pueden abrir, pero no se ven abajo.
//           Se esconden con `tabBarButton: () => null` y no con `href: null`: en Expo Router 58 una pestaña con `href: null`
//           queda «oculta» y no se puede navegar a ella (redirige). Llevan una flecha de volver en el encabezado (44 px)
//           que regresa a donde estaba la persona, igual que el botón atrás de Android.
export function BarraDePestanas({
  botones,
  internas = [],
}: {
  botones: Boton[];
  internas?: { ruta: string; texto: string }[];
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.card },
        headerTintColor: theme.text,
        headerRight: () => <EncabezadoAcciones />,
        sceneStyle: { backgroundColor: theme.background },
        tabBarStyle: { backgroundColor: theme.card, borderTopColor: theme.border },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
      }}
    >
      {botones.map((boton) => (
        <Tabs.Screen
          key={boton.ruta}
          name={boton.ruta}
          options={{
            title: t(boton.texto),
            tabBarIcon: ({ color, size }) => (
              <SymbolView name={boton.icono} tintColor={color} size={size} />
            ),
          }}
        />
      ))}
      {internas.map((interna) => (
        <Tabs.Screen
          key={interna.ruta}
          name={interna.ruta}
          options={({ navigation }) => ({
            tabBarButton: () => null,
            title: t(interna.texto),
            headerLeft: () => (
              <Pressable
                accessibilityLabel={t("common.back")}
                accessibilityRole="button"
                onPress={() => navigation.goBack()}
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              >
                <SymbolView
                  name={{ ios: "chevron.left", android: "arrow_back" }}
                  tintColor={theme.text}
                  size={22}
                />
              </Pressable>
            ),
          })}
        />
      ))}
    </Tabs>
  );
}
