import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La fila de botones fija al pie de un formulario («Cancelar» y «Publicar»).
// ¿Para qué? Que suba pegada al teclado, al mismo tiempo que él (issue #914).
// ¿Impacto? `opened` descuenta el espacio de los gestos del teléfono, que con el teclado abierto ya no hace falta.
export function BotonesFijos({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const margenes = useSafeAreaInsets();
  return (
    <KeyboardStickyView
      offset={{ opened: margenes.bottom }}
      style={[styles.botones, { backgroundColor: theme.inset, borderTopColor: theme.border }]}
    >
      {children}
    </KeyboardStickyView>
  );
}

const styles = StyleSheet.create({
  botones: { flexDirection: "row", gap: Espacios.m, padding: Espacios.l, borderTopWidth: 1 },
});
