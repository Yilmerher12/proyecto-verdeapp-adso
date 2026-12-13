import { Tabs } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { EncabezadoAcciones } from "@/components/EncabezadoAcciones";
import { useTheme } from "@/hooks/use-theme";
import type { Boton } from "@/navegacion/barras";

// ¿Qué? Barra de pestañas de abajo con los botones que se le pasen, con los colores del tema.
// ¿Para qué? Las cuatro carpetas de rol (residente, reciclador, admin-conjunto, admin-sistema) dibujan la
//           misma barra con distintos botones; así el aspecto se cambia en un solo lugar.
// ¿Impacto? Lleva el encabezado de cada pantalla con su título, la campana y la foto (EncabezadoAcciones).
export function BarraDePestanas({ botones }: { botones: Boton[] }) {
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
    </Tabs>
  );
}
