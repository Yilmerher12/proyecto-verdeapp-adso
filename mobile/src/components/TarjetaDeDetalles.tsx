import { StyleSheet, Text, View } from "react-native";

import { Fila } from "@/components/Fila";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una tarjeta con título y filas «nombre · valor».
// ¿Para qué? La usan el detalle de un comunicado del administrador y el de quien lo lee: se ven igual y se cambian una vez.
export function TarjetaDeDetalles({ titulo, filas }: { titulo: string; filas: string[][] }) {
  const theme = useTheme();
  return (
    <Tarjeta>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {titulo}
      </Text>
      {filas.map(([nombre, valor], i) => (
        <Fila key={nombre} primera={i === 0}>
          <View style={styles.dato}>
            <Text style={{ color: theme.textMuted }}>{nombre}</Text>
            <Text style={[styles.valor, { color: theme.text }]}>{valor}</Text>
          </View>
        </Fila>
      ))}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 15, fontWeight: "700" },
  dato: { flexDirection: "row", justifyContent: "space-between", gap: Espacios.m },
  valor: { flexShrink: 1, textAlign: "right", fontWeight: "600" },
});
