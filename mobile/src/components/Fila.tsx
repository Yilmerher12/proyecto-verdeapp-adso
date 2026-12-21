import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { Espacios, Medidas } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una fila con una línea fina arriba que la separa de la anterior; la primera de un grupo va con `primera`, sin línea.
// ¿Para qué? Agrupar elementos dentro de una `Tarjeta` o en una lista plana sin dibujar una caja por elemento (issue #859).
// ¿Impacto? Solo pone la línea (color `border`) y el espacio vertical. El contenido y el toque son de quien la usa.
export function Fila({
  children,
  primera = false,
  estilo,
}: {
  children: ReactNode;
  primera?: boolean;
  estilo?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.fila,
        primera ? null : { borderTopColor: theme.border, borderTopWidth: Medidas.lineaFina },
        estilo,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { paddingVertical: Espacios.m, gap: Espacios.xs },
});
