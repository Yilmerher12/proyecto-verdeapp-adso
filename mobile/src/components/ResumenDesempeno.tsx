import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  regularOMalo,
  temaAReforzar,
  totalBuenas,
  totalTema,
  type DesempenoConjunto,
} from "@/desempeno/calculos";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Los cuatro números de arriba del Desempeño: auditorías del período, cuántas salieron Bueno (con porcentaje), el tema
//       a reforzar y la fecha de la última auditoría.
// ¿Para qué? Es `ResumenDesempeno` de la web: dar la respuesta de un vistazo antes de la gráfica. Van en dos columnas
//           porque en 375 px caben dos tarjetas por fila.
// ¿Impacto? Cada tarjeta se lee entera («Calificadas Bueno: 75 %, 9 de 12»). Sin auditorías muestra «—». El «tema a reforzar»
//           es el primero del ranking y solo si de verdad tiene alguna Regular o Mala.
function Tarjeta({ titulo, valor, detalle }: { titulo: string; valor: string; detalle?: string }) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={[titulo, valor, detalle].filter(Boolean).join(", ")}
      style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}
    >
      <Text style={[styles.titulo, { color: theme.textMuted }]}>{titulo}</Text>
      <Text style={[styles.valor, { color: theme.text }]}>{valor}</Text>
      {detalle ? <Text style={[styles.detalle, { color: theme.textMuted }]}>{detalle}</Text> : null}
    </View>
  );
}

export function ResumenDesempeno({
  desempeno,
  fechaUltima,
}: {
  desempeno: DesempenoConjunto;
  fechaUltima: string | null;
}) {
  const { t } = useTranslation();
  const sinDato = t("desempeno.resumen.sinDato");
  const buenas = totalBuenas(desempeno);
  const porcentaje = desempeno.total === 0 ? null : Math.round((buenas / desempeno.total) * 100);
  const reforzar = temaAReforzar(desempeno.temas);

  return (
    <View style={styles.rejilla}>
      <Tarjeta titulo={t("desempeno.resumen.auditorias")} valor={String(desempeno.total)} />
      <Tarjeta
        titulo={t("desempeno.resumen.bueno")}
        valor={porcentaje === null ? sinDato : `${porcentaje}%`}
        detalle={
          porcentaje === null
            ? undefined
            : t("desempeno.resumen.buenoDetalle", { buenas, total: desempeno.total })
        }
      />
      <Tarjeta
        titulo={t("desempeno.resumen.temaReforzar")}
        valor={
          reforzar
            ? reforzar.tema
            : desempeno.total === 0
              ? sinDato
              : t("desempeno.resumen.sinTemaReforzar")
        }
        detalle={
          reforzar
            ? t("desempeno.resumen.temaReforzarDetalle", {
                cantidad: regularOMalo(reforzar),
                total: totalTema(reforzar),
              })
            : undefined
        }
      />
      <Tarjeta
        titulo={t("desempeno.resumen.ultimaAuditoria")}
        valor={fechaUltima ? formatearFecha(fechaUltima) : sinDato}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rejilla: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tarjeta: { flexGrow: 1, flexBasis: "45%", borderWidth: 1, borderRadius: 12, padding: 12, gap: 2 },
  titulo: { fontSize: 12, fontWeight: "600" },
  valor: { fontSize: 18, fontWeight: "700" },
  detalle: { fontSize: 12 },
});
