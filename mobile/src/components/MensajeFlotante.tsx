import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";

import { AvisoExito } from "@/components/AvisoExito";
import { Tiempos } from "@/constants/animaciones";
import { Espacios } from "@/constants/theme";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { useTheme } from "@/hooks/use-theme";
import { TriangleAlert } from "lucide-react-native";

export type Mensaje = { texto: string; error: boolean };

// ¿Qué? La respuesta a una acción, flotando abajo de la pantalla: verde (`AvisoExito`) si salió bien, rojo si no.
// ¿Para qué? Dentro del contenido, el mensaje empujaba todo al aparecer y lo devolvía de golpe al irse (issue #888).
// ¿Impacto? No ocupa espacio en la pantalla. Sube y aparece, y se desvanece al bajar; con «Reducir movimiento» sale y se va sin
//           animación. Cuándo se quita lo decide quien lo usa. Va fuera del ScrollView, como último hijo de <Pantalla>.
export function MensajeFlotante({ mensaje }: { mensaje: Mensaje | null }) {
  const theme = useTheme();
  const quieto = useReducirMovimiento();
  if (!mensaje) return null;

  return (
    <Animated.View
      entering={quieto ? undefined : FadeInDown.duration(Tiempos.hoja)}
      exiting={quieto ? undefined : FadeOutDown.duration(Tiempos.hoja)}
      pointerEvents="none"
      style={styles.flotante}
    >
      {mensaje.error ? (
        <View
          accessibilityRole="alert"
          accessible
          style={[styles.error, { backgroundColor: theme.errorSoft, borderColor: theme.error }]}
        >
          <TriangleAlert size={20} color={theme.error} />
          <Text style={[styles.texto, { color: theme.error }]}>{mensaje.texto}</Text>
        </View>
      ) : (
        <AvisoExito texto={mensaje.texto} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flotante: { position: "absolute", left: Espacios.l, right: Espacios.l, bottom: Espacios.l },
  error: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  texto: { flex: 1, fontSize: 15, fontWeight: "600" },
});
