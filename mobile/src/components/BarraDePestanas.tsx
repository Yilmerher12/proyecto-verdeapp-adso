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
//           que regresa a donde estaba la persona, igual que el botón atrás de Android. `insignias` pone un número sobre el ícono de un
//           botón (por ruta), como las solicitudes pendientes del Administrador del Sistema; con 0 o sin dato no se dibuja nada.
export function BarraDePestanas({
  botones,
  internas = [],
  insignias = {},
}: {
  botones: Boton[];
  internas?: { ruta: string; texto: string }[];
  insignias?: Record<string, number | null | undefined>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Tabs
      // ¿Qué? «Atrás» vuelve a la pantalla de donde se vino. Por defecto una barra de pestañas vuelve a la primera (el Inicio).
      // ¿Para qué? Las pantallas internas (detalle de un comunicado, editar, invitar...) se abren desde otra pantalla de la misma
      //           barra: con el valor por defecto, cerrar el detalle de un comunicado llevaba al Inicio y no a la lista.
      // ¿Impacto? Aplica a los cuatro roles. Una pestaña elegida desde la barra de abajo sigue abriendo esa pestaña.
      backBehavior="history"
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
            tabBarBadge: insignias[boton.ruta] ? insignias[boton.ruta]! : undefined,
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
