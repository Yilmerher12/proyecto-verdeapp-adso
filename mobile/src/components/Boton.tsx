import { SymbolView, type SymbolViewProps } from "expo-symbols";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useTheme } from "@/hooks/use-theme";

export type VarianteBoton = "principal" | "secundario" | "peligro";

// ¿Qué? El botón común de la app, con tres variantes: «principal» (la acción de la pantalla, color de acento), «secundario»
//       (una acción más, fondo suave y borde) y «peligro» (una acción que borra o quita, rojo). Apagado (`deshabilitado`) se ve
//       desvanecido, no responde al toque y se anuncia como desactivado.
// ¿Para qué? Antes casi todos los botones eran un `Pressable` armado a mano y los secundarios se veían iguales entre sí
//           (Editar, Reactivar, Obtener direcciones, Dejar de administrar): no se notaba cuál era la acción principal ni cuál peligrosa
//           (issue #826). Es el equivalente de `Button` de la web.
// ¿Impacto? Mide al menos 48 px de alto (el mínimo táctil es 44). El color nunca es lo único que dice qué es: lleva siempre su
//           texto. `cargando` apaga el botón y muestra el indicador, para acciones que esperan al servidor.
export function Boton({
  etiqueta,
  alPresionar,
  variante = "principal",
  deshabilitado = false,
  cargando = false,
  icono,
  accesibilidad,
  estilo,
}: {
  etiqueta: string;
  alPresionar: () => void;
  variante?: VarianteBoton;
  deshabilitado?: boolean;
  cargando?: boolean;
  // Ícono a la izquierda del texto (el mismo par ios/android que usa `SymbolView` en el resto de la app).
  icono?: SymbolViewProps["name"];
  // Texto para lectores de pantalla cuando la etiqueta sola no alcanza («Editar», «Editar punto Eca Norte»).
  accesibilidad?: string;
  estilo?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const apagado = deshabilitado || cargando;
  const colores =
    variante === "peligro"
      ? { fondo: theme.peligro, texto: theme.onPeligro, borde: theme.peligro }
      : variante === "secundario"
        ? { fondo: theme.inset, texto: theme.text, borde: theme.borderControl }
        : { fondo: theme.accent, texto: theme.onAccent, borde: theme.accent };

  return (
    <Pressable
      accessibilityLabel={accesibilidad}
      accessibilityRole="button"
      accessibilityState={{ disabled: apagado, busy: cargando }}
      disabled={apagado}
      onPress={alPresionar}
      style={[
        styles.boton,
        { backgroundColor: colores.fondo, borderColor: colores.borde, opacity: apagado ? 0.5 : 1 },
        estilo,
      ]}
    >
      {cargando ? <ActivityIndicator color={colores.texto} /> : null}
      {icono && !cargando ? <SymbolView name={icono} size={18} tintColor={colores.texto} /> : null}
      <Text style={[styles.texto, { color: colores.texto }]}>{etiqueta}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  texto: { fontSize: 16, fontWeight: "600" },
});
