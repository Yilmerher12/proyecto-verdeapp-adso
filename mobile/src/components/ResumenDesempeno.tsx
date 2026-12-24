import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { TriangleAlert } from "lucide-react-native";

import { Tarjeta } from "@/components/Tarjeta";
import { Espacios, Radios } from "@/constants/theme";
import {
  regularOMalo,
  temaAReforzar,
  totalBuenas,
  totalTema,
  type DesempenoConjunto,
} from "@/desempeno/calculos";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El resumen del Desempeño en dos tarjetas: «¿cómo vamos?» (porcentaje que salió Bueno, cuántas fueron, su barra y la
//       fecha de la última) y «¿qué mejorar?» (el tema a reforzar).
// ¿Para qué? Dar las dos respuestas de un vistazo antes de la gráfica (issue #933).
// ¿Impacto? El tema es el primero del ranking y solo si de verdad tiene alguna Regular o Mala; su aviso ámbar no sale si no
//           hay ninguno. Cada tarjeta se lee entera.
export function ResumenDesempeno({
  desempeno,
  fechaUltima,
}: {
  desempeno: DesempenoConjunto;
  fechaUltima: string | null;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const texto = { color: theme.text };
  const suave = { color: theme.textMuted };

  if (desempeno.total === 0) {
    return (
      <Tarjeta>
        <Text style={[styles.fuerte, texto]}>{t("desempeno.resumen.sinAuditorias")}</Text>
      </Tarjeta>
    );
  }

  const buenas = totalBuenas(desempeno);
  const porcentaje = Math.round((buenas / desempeno.total) * 100);
  const reforzar = temaAReforzar(desempeno.temas);
  const titulo = t("desempeno.resumen.bueno");
  const detalle = t("desempeno.resumen.buenoDetalle", { buenas, total: desempeno.total });
  const ultima = fechaUltima
    ? t("desempeno.resumen.ultimaAuditoria", { fecha: formatearFecha(fechaUltima) })
    : null;
  const temaTitulo = t("desempeno.resumen.temaReforzar");
  const tema = reforzar ? reforzar.tema : t("desempeno.resumen.sinTemaReforzar");
  const frase = reforzar
    ? t("desempeno.resumen.temaReforzarDetalle", {
        cantidad: regularOMalo(reforzar),
        total: totalTema(reforzar),
      })
    : null;

  return (
    <View style={styles.dos}>
      <Tarjeta
        accesibilidad={[titulo, `${porcentaje}%`, detalle, ultima].filter(Boolean).join(", ")}
      >
        <Text style={suave}>{titulo}</Text>
        <View style={styles.cifra}>
          <Text style={[styles.porcentaje, texto]}>{`${porcentaje}%`}</Text>
          <Text style={[styles.fuerte, texto]}>{detalle}</Text>
        </View>
        <View style={[styles.barra, { backgroundColor: theme.inset }]}>
          <View
            style={[styles.avance, { backgroundColor: theme.accent, width: `${porcentaje}%` }]}
          />
        </View>
        {ultima ? <Text style={[styles.pequeno, suave]}>{ultima}</Text> : null}
      </Tarjeta>
      <Tarjeta
        accesibilidad={[temaTitulo, tema, frase].filter(Boolean).join(", ")}
        estilo={styles.tema}
      >
        {reforzar ? (
          <View style={[styles.aviso, { backgroundColor: theme.warningSoft }]}>
            <TriangleAlert size={20} color={theme.onWarningSoft} />
          </View>
        ) : null}
        <View style={styles.datos}>
          <Text style={[styles.pequeno, suave]}>{temaTitulo}</Text>
          <Text style={[styles.nombre, texto]}>{tema}</Text>
          {frase ? <Text style={suave}>{frase}</Text> : null}
        </View>
      </Tarjeta>
    </View>
  );
}

const styles = StyleSheet.create({
  dos: { gap: Espacios.m },
  cifra: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: Espacios.s,
  },
  porcentaje: { fontSize: 34, fontWeight: "700" },
  barra: { height: 10, borderRadius: Radios.pildora, overflow: "hidden" },
  avance: { height: 10 },
  tema: { flexDirection: "row", alignItems: "center", gap: Espacios.m },
  aviso: {
    width: 40,
    height: 40,
    borderRadius: Radios.pildora,
    alignItems: "center",
    justifyContent: "center",
  },
  datos: { flex: 1 },
  nombre: { fontSize: 17, fontWeight: "700" },
  pequeno: { fontSize: 12 },
  fuerte: { fontWeight: "700" },
});
