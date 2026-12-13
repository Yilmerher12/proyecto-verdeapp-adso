import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Un título que se toca para abrir o cerrar un texto de ayuda («¿Qué es este directorio?», «¿Qué es una ECA?»).
// ¿Para qué? El prototipo pide estos textos plegados tras un enlace y no abiertos arriba de la lista: así la lista queda a la
//           vista y quien no lo necesita no pierde espacio.
// ¿Impacto? Empieza cerrado. El botón mide 44 px y avisa su estado (`expanded`) a los lectores de pantalla.
export function InfoPlegable({ titulo, children }: { titulo: string; children: ReactNode }) {
  const theme = useTheme();
  const [abierto, setAbierto] = useState(false);
  return (
    <View style={styles.todo}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        onPress={() => setAbierto((v) => !v)}
        style={styles.titulo}
      >
        <Text style={{ color: theme.link, fontWeight: "600" }}>{titulo}</Text>
        <Text accessible={false} style={{ color: theme.link }}>
          {abierto ? "▴" : "▾"}
        </Text>
      </Pressable>
      {abierto ? (
        <View style={[styles.cuerpo, { backgroundColor: theme.inset }]}>{children}</View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { paddingHorizontal: 16 },
  titulo: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  cuerpo: { borderRadius: 12, padding: 12, gap: 8 },
});
