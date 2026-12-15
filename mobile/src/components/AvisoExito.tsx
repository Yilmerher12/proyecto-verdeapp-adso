import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El aviso de «se guardó» o «se envió»: una franja con fondo verde suave, borde, ícono de visto bueno y el texto, y de forma
//       opcional una acción al lado (por ejemplo «Deshacer»).
// ¿Para qué? Antes el mensaje de éxito era un texto pequeño suelto, del mismo color que un enlace, que se perdía en la pantalla
//           (issue #826). Es el equivalente de `Alert` con tono de éxito de la web.
// ¿Impacto? Se anuncia a los lectores de pantalla (`accessibilityLiveRegion="polite"` y rol de alerta). El visto bueno y el texto
//           dicen «éxito» además del color. Va justo donde estaba el mensaje: arriba de la lista o debajo del botón de enviar.
export function AvisoExito({ texto, children }: { texto: string; children?: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[styles.aviso, { backgroundColor: theme.exitoSoft, borderColor: theme.exito }]}
    >
      <SymbolView
        name={{ ios: "checkmark.circle.fill", android: "check_circle" }}
        size={20}
        tintColor={theme.exito}
      />
      <Text style={[styles.texto, { color: theme.onExitoSoft }]}>{texto}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  aviso: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  texto: { flex: 1, fontSize: 15, fontWeight: "600" },
});
