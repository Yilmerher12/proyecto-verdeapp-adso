import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { Comunicado, TipoComunicado } from "@/comunicados/organizar";
import { ICONO_TIPO } from "@/comunicados/presentacion";
import { Tarjeta } from "@/components/Tarjeta";
import { formatearDiaMes } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La tarjeta de un comunicado para quien lo lee: tipo con su ícono, «Vence el…», dos líneas del texto y, solo para el
//       Reciclador, el conjunto. Toda la tarjeta es un botón que abre el comunicado completo (issue #907).
// ¿Para qué? El Reciclador puede estar en varios conjuntos; el Residente tiene uno solo y no necesita verlo.
// ¿Impacto? El tipo se reconoce por el ícono del círculo y el nombre, no solo por el color. El urgente lleva el círculo
//           lleno en el color de peligro; los demás, un círculo suave.
export function TarjetaComunicado({
  comunicado,
  conConjunto,
  alAbrir,
}: {
  comunicado: Comunicado;
  conConjunto: boolean;
  alAbrir: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  // Color del nombre del tipo y del círculo con su ícono.
  const colores: Record<TipoComunicado, { texto: string; circulo: string; icono: string }> = {
    URGENTE: { texto: theme.peligro, circulo: theme.peligro, icono: theme.onPeligro },
    INFORMATIVO: { texto: theme.info, circulo: theme.infoSoft, icono: theme.info },
    CONVOCATORIA: { texto: theme.morado, circulo: theme.moradoSoft, icono: theme.morado },
    MANTENIMIENTO: {
      texto: theme.onWarningSoft,
      circulo: theme.warningSoft,
      icono: theme.onWarningSoft,
    },
    RECICLAJE: { texto: theme.onExitoSoft, circulo: theme.exitoSoft, icono: theme.onExitoSoft },
  };
  const color = colores[comunicado.tipo];
  const Icono = ICONO_TIPO[comunicado.tipo];
  const tipo = t(`comunicados.tipos.${comunicado.tipo}`);
  const vence = t("comunicados.admin.expiraEl", {
    fecha: formatearDiaMes(comunicado.fecha_expiracion.slice(0, 10)),
  });
  const conjunto = conConjunto ? comunicado.nombre_conjunto : null;
  return (
    <Tarjeta
      accesibilidad={[tipo, vence, conjunto, comunicado.texto].filter(Boolean).join(", ")}
      alPresionar={alAbrir}
      estilo={styles.tarjeta}
    >
      <View style={[styles.circulo, { backgroundColor: color.circulo }]}>
        <Icono size={20} color={color.icono} />
      </View>
      <View style={styles.contenido}>
        <View style={styles.fila}>
          <Text style={[styles.nombreTipo, { color: color.texto }]}>{tipo}</Text>
          <Text style={[styles.menor, { color: theme.textMuted }]}>{vence}</Text>
        </View>
        <Text numberOfLines={2} style={{ color: theme.text }}>
          {comunicado.texto}
        </Text>
        {conjunto ? (
          <Text style={[styles.menor, { color: theme.textMuted }]}>{conjunto}</Text>
        ) : null}
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { flexDirection: "row", gap: 12, padding: 12, minHeight: 64 },
  circulo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  contenido: { flex: 1, gap: 4 },
  fila: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  nombreTipo: { fontSize: 13, fontWeight: "700" },
  menor: { fontSize: 12 },
});
