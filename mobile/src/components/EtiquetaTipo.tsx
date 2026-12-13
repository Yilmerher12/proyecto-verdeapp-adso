import { StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import type { TipoComunicado } from "@/comunicados/organizar";
import { ICONO_TIPO } from "@/comunicados/presentacion";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La etiqueta del tipo de un comunicado: ícono y nombre («Urgente», «Convocatoria»...).
// ¿Para qué? La usan la tarjeta del feed y el detalle. El tipo no depende del color: lleva su ícono y su nombre.
//           Urgente se ve en rojo (`error`), el resto en el color del texto.
export function EtiquetaTipo({ tipo }: { tipo: TipoComunicado }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const color = tipo === "URGENTE" ? theme.error : theme.text;
  return (
    <View style={[styles.etiqueta, { borderColor: color }]}>
      <SymbolView name={ICONO_TIPO[tipo]} size={14} tintColor={color} />
      <Text style={[styles.texto, { color }]}>{t(`comunicados.tipos.${tipo}`)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  texto: { fontSize: 12, fontWeight: "600" },
});
