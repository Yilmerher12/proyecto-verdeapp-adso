import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una fila de opciones donde se elige UNA (por ejemplo «Residentes · Recicladores · Ambos»). La elegida lleva un ✓ además del color.
// ¿Para qué? Con 3 a 5 opciones cortas, verlas todas juntas es más rápido que abrir una lista (igual que el tema y el idioma en «Cuenta»).
// ¿Impacto? Cada opción es un `radio` de 44 px de alto, con `selected` para los lectores de pantalla; el color no es la única señal.
export function OpcionesDeUna<T extends string>({
  etiqueta,
  opciones,
  valor,
  alElegir,
  deshabilitado = false,
}: {
  etiqueta: string;
  opciones: { id: T; texto: string }[];
  valor: T;
  alElegir: (id: T) => void;
  deshabilitado?: boolean;
}) {
  const theme = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>
      <View style={styles.fila}>
        {opciones.map(({ id, texto }) => {
          const elegida = id === valor;
          return (
            <Pressable
              key={id}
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
              ]}
            >
              <Text style={{ color: elegida ? theme.onAccent : theme.text, fontWeight: "600" }}>
                {elegida ? `✓ ${texto}` : texto}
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
  opcion: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
});
