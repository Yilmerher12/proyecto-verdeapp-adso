import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { IconoNivel } from "@/components/IconoNivel";
import { Curvas, Tiempos } from "@/constants/animaciones";
import { Espacios } from "@/constants/theme";
import type { NivelDesempeno } from "@/desempeno/calculos";
import { NIVELES } from "@/desempeno/niveles";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La franja de un resultado: color del nivel, carita grande, un título y una línea debajo. Sin nivel sale gris con
//       una carita neutra.
// ¿Para qué? La usan el detalle de una auditoría y el formulario de auditar: quien audita ve el resultado igual que
//           después lo verá el conjunto (issues #929 y #930).
// ¿Impacto? Con `saltar`, la carita da un salto al cambiar de nivel (nada con «Reducir movimiento»). Se lee como un solo
//           elemento: «Título. Subtítulo».
export function FranjaResultado({
  nivel,
  titulo,
  subtitulo,
  saltar = false,
}: {
  nivel: NivelDesempeno | null;
  titulo: string;
  subtitulo: string;
  saltar?: boolean;
}) {
  const theme = useTheme();
  const reducir = useReducirMovimiento();
  const escala = useSharedValue(1);
  const estiloCara = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));
  const color = nivel ? theme[NIVELES[nivel].numero] : theme.text;

  useEffect(() => {
    if (!saltar || !nivel || reducir) return;
    escala.set(
      withSequence(
        withTiming(0.5, { duration: 0 }),
        withTiming(1.15, { duration: Tiempos.salto, easing: Curvas.salida }),
        withTiming(1, { duration: Tiempos.asienta, easing: Curvas.entrada }),
      ),
    );
  }, [saltar, nivel, reducir, escala]);

  return (
    <View
      accessible
      accessibilityLabel={`${titulo}. ${subtitulo}`}
      accessibilityLiveRegion={saltar ? "polite" : "none"}
      style={[
        styles.franja,
        { backgroundColor: nivel ? theme[NIVELES[nivel].relleno] : theme.secundario },
      ]}
      testID="franja-resultado"
    >
      <Animated.View style={estiloCara}>
        <IconoNivel color={color} nivel={nivel ?? "REGULAR"} tamano={44} variante="linea" />
      </Animated.View>
      <View style={styles.textos}>
        <Text style={[styles.titulo, { color }]}>{titulo}</Text>
        <Text style={[styles.subtitulo, { color }]}>{subtitulo}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  franja: { flexDirection: "row", alignItems: "center", gap: Espacios.m, padding: Espacios.l },
  textos: { flex: 1 },
  titulo: { fontSize: 22, fontWeight: "700" },
  subtitulo: { fontSize: 16 },
});
