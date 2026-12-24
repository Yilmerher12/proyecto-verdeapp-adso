import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ChevronDown, ChevronUp, Info } from "lucide-react-native";

import { CirculoIcono } from "@/components/CirculoIcono";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una tarjeta con un ícono de información y un título que se toca para abrir o cerrar un texto de ayuda («¿Qué es este
//       directorio?», «¿Qué es una ECA?»).
// ¿Para qué? El prototipo pide estos textos plegados tras un enlace y no abiertos arriba de la lista: así la lista queda a la
//           vista y quien no lo necesita no pierde espacio.
//           Suelto sobre el fondo se perdía: por eso es una tarjeta, con el círculo azul que la app usa para «Informativo» (issue #939).
// ¿Impacto? Empieza cerrado. El botón mide 64 px y avisa su estado (`expanded`) a los lectores de pantalla.
export function InfoPlegable({ titulo, children }: { titulo: string; children: ReactNode }) {
  const theme = useTheme();
  const [abierto, setAbierto] = useState(false);
  return (
    <Tarjeta estilo={styles.tarjeta}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        onPress={() => setAbierto((v) => !v)}
        style={styles.titulo}
      >
        <CirculoIcono icono={Info} fondo={theme.infoSoft} color={theme.info} />
        <Text style={[styles.texto, { color: theme.text }]}>{titulo}</Text>
        {abierto ? (
          <ChevronUp size={20} color={theme.textMuted} />
        ) : (
          <ChevronDown size={20} color={theme.textMuted} />
        )}
      </Pressable>
      {abierto ? <View style={styles.cuerpo}>{children}</View> : null}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { marginHorizontal: Espacios.l, padding: 0, gap: 0 },
  titulo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    minHeight: 64,
    paddingHorizontal: Espacios.m,
  },
  texto: { flex: 1, fontSize: 16, fontWeight: "600" },
  cuerpo: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.l, gap: Espacios.s },
});
