import { createContext, useContext, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Cómo se dibuja una `Tarjeta` que va dentro de otra: sin esquinas y con una línea arriba (`linea`) o sin ella (`plana`).
// ¿Para qué? Que las pestañas y lo que cambian se vean como una sola tarjeta, no como varias sueltas (issue #917).
export const EnTarjeta = createContext<"linea" | "plana" | null>(null);

// ¿Qué? Una sola tarjeta que junta varias partes; las `Tarjeta` de adentro pasan a ser secciones separadas por líneas.
export function GrupoDeTarjeta({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.grupo, { backgroundColor: theme.card }]}>
      <EnTarjeta.Provider value="linea">{children}</EnTarjeta.Provider>
    </View>
  );
}

// ¿Qué? La tarjeta común de la app: relleno del color `card`, esquinas de 16 y sin borde. Si se le pasa `alPresionar`, se puede tocar. Con `accesibilidad` se lee como un solo elemento.
// ¿Para qué? Reemplaza a las cajas con borde de 1 px que cada pantalla armaba a mano (rediseño #847, sección 9.1, issue #859).
//           Se separa del fondo de la pantalla (`inset`) por el color, no por una línea.
// ¿Impacto? `color` cambia el relleno para una tarjeta de aviso (`errorSoft`, `warningSoft`...). Con `alPresionar` se dibuja
//           como botón; `accesibilidad` es el texto que lee el lector de pantalla. El espacio interno es 16 y se cambia con `estilo`.
export function Tarjeta({
  children,
  alPresionar,
  accesibilidad,
  pista,
  color,
  estilo,
  deshabilitado = false,
}: {
  children: ReactNode;
  alPresionar?: () => void;
  accesibilidad?: string;
  pista?: string;
  color?: string;
  estilo?: StyleProp<ViewStyle>;
  deshabilitado?: boolean;
}) {
  const theme = useTheme();
  const enTarjeta = useContext(EnTarjeta);
  const fondo = [
    { backgroundColor: color ?? theme.card },
    enTarjeta && styles.seccion,
    enTarjeta === "linea" && { borderTopWidth: Medidas.lineaFina, borderTopColor: theme.border },
  ];

  if (alPresionar) {
    return (
      <Pressable
        accessibilityHint={pista}
        accessibilityLabel={accesibilidad}
        accessibilityRole="button"
        accessibilityState={{ disabled: deshabilitado }}
        disabled={deshabilitado}
        onPress={alPresionar}
        style={[styles.tarjeta, fondo, estilo]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View
      accessibilityLabel={accesibilidad}
      accessible={accesibilidad ? true : undefined}
      style={[styles.tarjeta, fondo, estilo]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderRadius: Radios.tarjeta, padding: Espacios.l, gap: Espacios.s },
  seccion: { borderRadius: 0 },
  grupo: { borderRadius: Radios.tarjeta, overflow: "hidden" },
});
