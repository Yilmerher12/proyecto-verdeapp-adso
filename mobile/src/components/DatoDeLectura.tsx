import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Un dato de solo lectura: etiqueta pequeña arriba y el valor abajo.
// ¿Para qué? Es el InfoField de la web. El perfil lo usa para cada dato; las fichas de otras pantallas también.
// ¿Impacto? Etiqueta y valor se leen juntos como un solo elemento («Correo electrónico, ana@...»).
export function DatoDeLectura({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel={`${etiqueta}, ${valor}`} style={styles.contenedor}>
      <Text style={[styles.etiqueta, { color: theme.textMuted }]}>{etiqueta}</Text>
      <Text style={[styles.valor, { color: theme.text }]}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 2, minHeight: 44, justifyContent: "center" },
  etiqueta: { fontSize: 13 },
  valor: { fontSize: 16 },
});
