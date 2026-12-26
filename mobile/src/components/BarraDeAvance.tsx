import { StyleSheet, Text, View } from "react-native";

import { Espacios, Radios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La barra de avance de un formulario por pasos: una raya por paso (las ya alcanzadas en verde), «Paso 2 de 3» y el nombre del paso.
// ¿Para qué? Que la persona sepa en qué paso va y cuántos faltan (registro por pasos, rediseño #847, sección 6.2, issue #878).
// ¿Impacto? Se anuncia a los lectores de pantalla como una barra de progreso (`accessibilityValue`). El color nunca es lo único que
//           dice el avance: lleva siempre el texto «Paso X de N». `actual` empieza en 1.
export function BarraDeAvance({
  actual,
  total,
  texto,
  titulo,
  enCabecera = false,
}: {
  actual: number;
  total: number;
  texto: string;
  titulo: string;
  // Sobre la cabecera verde: solo las rayas, en blanco; el título y «Paso 1 de 3» los escribe la cabecera.
  enCabecera?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityLabel={`${texto}. ${titulo}`}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: total, now: actual }}
      accessible
      style={styles.contenedor}
    >
      <View style={styles.rayas}>
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={[
              styles.raya,
              enCabecera
                ? { backgroundColor: theme.onCabecera, opacity: i < actual ? 1 : 0.3 }
                : { backgroundColor: i < actual ? theme.accent : theme.border },
            ]}
          />
        ))}
      </View>
      {enCabecera ? null : (
        <>
          <Text style={[styles.texto, { color: theme.textMuted }]}>{texto}</Text>
          <Text style={[styles.titulo, { color: theme.text }]}>{titulo}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: Espacios.s },
  rayas: { flexDirection: "row", gap: Espacios.xs },
  raya: { flex: 1, height: 4, borderRadius: Radios.pildora },
  texto: { fontSize: 14 },
  titulo: { fontSize: 22, fontWeight: "700" },
});
