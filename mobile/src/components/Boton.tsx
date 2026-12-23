import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { Curvas, Escalas, Tiempos } from "@/constants/animaciones";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { useTheme } from "@/hooks/use-theme";
import { type LucideIcon } from "lucide-react-native";

// ¿Qué? El mismo `Pressable`, pero que Reanimated puede mover (achicarlo mientras se presiona).
const PressableAnimado = Animated.createAnimatedComponent(Pressable);

export type VarianteBoton = "principal" | "secundario" | "peligro";

// ¿Qué? El botón común de la app, con tres variantes: «principal» (la acción de la pantalla, color de acento), «secundario»
//       (una acción más, relleno `secundario`: se distingue del fondo de pantalla y de una tarjeta) y «peligro» (una acción que borra o quita, rojo). Apagado (`deshabilitado`) se ve
//       desvanecido, no responde al toque y se anuncia como desactivado.
// ¿Para qué? Antes casi todos los botones eran un `Pressable` armado a mano y los secundarios se veían iguales entre sí
//           (Editar, Reactivar, Obtener direcciones, Dejar de administrar): no se notaba cuál era la acción principal ni cuál peligrosa
//           (issue #826). Es el equivalente de `Button` de la web.
// ¿Impacto? Es una píldora (esquinas totalmente redondeadas) y no lleva borde: cada variante se distingue por su relleno y su texto
//           (rediseño #847, sección 9.2, issue #859). Mide al menos 48 px de alto (el mínimo táctil es 44). El color nunca es lo único que dice qué es: lleva siempre su
//           texto. Mientras se presiona se achica un poco (100 ms; con «Reducir movimiento» no se mueve, issue #860). `cargando` apaga el botón y muestra el indicador, para acciones que esperan al servidor.
export function Boton({
  etiqueta,
  alPresionar,
  variante = "principal",
  deshabilitado = false,
  cargando = false,
  icono: Icono,
  accesibilidad,
  estilo,
  pequeno = false,
}: {
  etiqueta: string;
  alPresionar: () => void;
  variante?: VarianteBoton;
  deshabilitado?: boolean;
  cargando?: boolean;
  // Ícono a la izquierda del texto: un componente de `lucide-react-native` (por ejemplo `Flag`).
  icono?: LucideIcon;
  // Texto para lectores de pantalla cuando la etiqueta sola no alcanza («Editar», «Editar punto Eca Norte»).
  accesibilidad?: string;
  estilo?: StyleProp<ViewStyle>;
  // Más bajo y con letra menor, para dos botones en una misma línea (issue #890). Sigue midiendo 44 px.
  pequeno?: boolean;
}) {
  const theme = useTheme();
  const sinMovimiento = useReducirMovimiento();
  const escala = useSharedValue(1);
  const estiloEscala = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));
  const moverA = (meta: number) => {
    if (!sinMovimiento) {
      escala.set(withTiming(meta, { duration: Tiempos.boton, easing: Curvas.salida }));
    }
  };
  const apagado = deshabilitado || cargando;
  const colores =
    variante === "peligro"
      ? { fondo: theme.peligro, texto: theme.onPeligro }
      : variante === "secundario"
        ? { fondo: theme.secundario, texto: theme.text }
        : { fondo: theme.accent, texto: theme.onAccent };

  return (
    <PressableAnimado
      accessibilityLabel={accesibilidad}
      accessibilityRole="button"
      accessibilityState={{ disabled: apagado, busy: cargando }}
      disabled={apagado}
      onPress={alPresionar}
      onPressIn={() => moverA(Escalas.boton)}
      onPressOut={() => moverA(1)}
      style={[
        styles.boton,
        { backgroundColor: colores.fondo, opacity: apagado ? 0.5 : 1 },
        pequeno && styles.pequeno,
        estilo,
        estiloEscala,
      ]}
    >
      {cargando ? <ActivityIndicator color={colores.texto} /> : null}
      {Icono && !cargando ? <Icono size={18} color={colores.texto} /> : null}
      <Text style={[styles.texto, pequeno && styles.textoPequeno, { color: colores.texto }]}>
        {etiqueta}
      </Text>
    </PressableAnimado>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: Medidas.alturaTactil,
    borderRadius: Radios.pildora,
    flexDirection: "row",
    gap: Espacios.s,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Espacios.xl,
  },
  texto: { fontSize: 16, fontWeight: "600", textAlign: "center" },
  pequeno: { minHeight: 44, paddingHorizontal: Espacios.m },
  textoPequeno: { fontSize: 14 },
});
