import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una fila de opciones donde se elige UNA (por ejemplo «Residentes · Recicladores · Ambos»). La elegida lleva un ✓ además del color.
// ¿Para qué? Con 3 a 5 opciones cortas, verlas todas juntas es más rápido que abrir una lista (igual que el tema y el idioma en «Cuenta»).
// ¿Impacto? Con `unaFila` las opciones se reparten una sola línea dentro de una píldora, sin el título a la vista (issue #933).
//           Cada opción es un `radio` de 44 px de alto, con `selected` para los lectores de pantalla; el color no es la única señal.
export function OpcionesDeUna<T extends string>({
  etiqueta,
  opciones,
  valor,
  alElegir,
  deshabilitado = false,
  unaFila = false,
}: {
  etiqueta: string;
  // `accesibilidad`: lo que lee el lector de pantalla cuando el texto a la vista es más corto.
  opciones: { id: T; texto: string; accesibilidad?: string }[];
  valor: T;
  alElegir: (id: T) => void;
  deshabilitado?: boolean;
  unaFila?: boolean;
}) {
  const theme = useTheme();
  return (
    <View accessibilityLabel={etiqueta} accessibilityRole="radiogroup" style={styles.grupo}>
      {unaFila ? null : <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>}
      <View style={unaFila ? [styles.segmentos, { backgroundColor: theme.card }] : styles.fila}>
        {opciones.map(({ id, texto, accesibilidad }) => {
          const elegida = id === valor;
          return (
            <Pressable
              key={id}
              accessibilityLabel={accesibilidad}
              accessibilityRole="radio"
              accessibilityState={{ selected: elegida, disabled: deshabilitado }}
              disabled={deshabilitado}
              onPress={() => alElegir(id)}
              style={[
                styles.opcion,
                {
                  backgroundColor: elegida ? theme.accent : theme.inset,
                  borderColor: elegida ? theme.accent : theme.borderControl,
                  opacity: deshabilitado ? 0.6 : 1,
                },
                unaFila && styles.segmento,
                unaFila && !elegida && { backgroundColor: theme.card },
              ]}
            >
              <Text style={{ color: elegida ? theme.onAccent : theme.text, fontWeight: "600" }}>
                {elegida && !unaFila ? `✓ ${texto}` : texto}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  segmentos: { flexDirection: "row", borderRadius: 999, padding: 4 },
  segmento: { flex: 1, borderWidth: 0, paddingHorizontal: 4, alignItems: "center" },
  opcion: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
});
