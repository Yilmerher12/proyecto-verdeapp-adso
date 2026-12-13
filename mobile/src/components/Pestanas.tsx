import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";

export type Pestana<T extends string> = { id: T; texto: string };

// ¿Qué? Una fila de pestañas de texto para cambiar entre dos o tres vistas de la misma pantalla (por ejemplo
//       «Escribir» y «Mis novedades»).
// ¿Para qué? Es el `Pestanas` de la web. Las pestañas de abajo de la app (la barra de cada rol) son otra cosa: esas
//           cambian de pantalla; estas cambian lo que se ve dentro de una.
// ¿Impacto? La elegida se marca con el color de acento y una línea debajo, además de `accessibilityState.selected`:
//           el color no es la única señal. Cada pestaña mide al menos 44 px de alto.
export function Pestanas<T extends string>({
  pestanas,
  activa,
  alElegir,
}: {
  pestanas: Pestana<T>[];
  activa: T;
  alElegir: (id: T) => void;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.fila, { backgroundColor: theme.background, borderBottomColor: theme.border }]}
    >
      {pestanas.map(({ id, texto }) => {
        const elegida = id === activa;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: elegida }}
            onPress={() => alElegir(id)}
            style={[styles.pestana, { borderBottomColor: elegida ? theme.accent : "transparent" }]}
          >
            <Text
              style={{
                color: elegida ? theme.link : theme.textMuted,
                fontWeight: elegida ? "700" : "500",
              }}
            >
              {texto}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", borderBottomWidth: 1 },
  pestana: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    paddingHorizontal: 8,
  },
});
