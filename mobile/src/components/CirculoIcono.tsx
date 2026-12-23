import { StyleSheet, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";

// ¿Qué? Un ícono dentro de un círculo de color, a la izquierda de la tarjeta de un aviso.
// ¿Para qué? Las tarjetas de «Comunicados» y de «Avisos del sistema» se ven iguales (issues #907 y #908).
export function CirculoIcono({
  icono: Icono,
  fondo,
  color,
}: {
  icono: LucideIcon;
  fondo: string;
  color: string;
}) {
  return (
    <View style={[styles.circulo, { backgroundColor: fondo }]}>
      <Icono size={20} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  circulo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
