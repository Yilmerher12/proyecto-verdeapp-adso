import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/use-theme";

export type TonoChip = "neutro" | "exito" | "aviso" | "info" | "morado" | "peligro";

// ¿Qué? Una etiqueta pequeña de estado, prioridad o tipo («Resuelta», «Prioridad alta», «Urgente»), con fondo de color suave,
//       borde y texto del mismo tono, y un ícono opcional. Hay seis tonos: «neutro» (sin énfasis), «exito» (verde), «aviso»
//       (ámbar), «info» (azul, como el «En revisión» de la web), «morado» (como «Convocatoria» en la web) y «peligro» (rojo).
// ¿Para qué? Antes los estados eran un borde y un texto grises o todos del mismo verde: no se distinguía «Resuelta» de «Enviada»
//           ni una prioridad alta de una baja (issue #826). Es el equivalente de `Badge` de la web.
// ¿Impacto? El color nunca es la única señal: el chip lleva siempre su texto (y, cuando hay, su ícono). Los colores salen del tema
//           y cada par fondo/texto cumple el contraste en modo claro y oscuro.
export function Chip({
  texto,
  tono = "neutro",
  icono,
}: {
  texto: string;
  tono?: TonoChip;
  icono?: SymbolViewProps["name"];
}) {
  const theme = useTheme();
  const colores =
    tono === "exito"
      ? { fondo: theme.exitoSoft, texto: theme.onExitoSoft, borde: theme.exito }
      : tono === "aviso"
        ? { fondo: theme.warningSoft, texto: theme.onWarningSoft, borde: theme.warning }
        : tono === "info"
          ? { fondo: theme.infoSoft, texto: theme.info, borde: theme.info }
          : tono === "morado"
            ? { fondo: theme.moradoSoft, texto: theme.morado, borde: theme.morado }
            : tono === "peligro"
              ? { fondo: theme.errorSoft, texto: theme.error, borde: theme.error }
              : { fondo: theme.inset, texto: theme.text, borde: theme.borderControl };

  return (
    <View style={[styles.chip, { backgroundColor: colores.fondo, borderColor: colores.borde }]}>
      {icono ? <SymbolView name={icono} size={12} tintColor={colores.texto} /> : null}
      <Text style={[styles.texto, { color: colores.texto }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  texto: { fontSize: 12, fontWeight: "700" },
});
