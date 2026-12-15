import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { ComunicadoAdmin } from "@/comunicados/admin";
import { estaVencido } from "@/comunicados/reglas";
import { EtiquetaTipo } from "@/components/EtiquetaTipo";
import { barraDeTipoComunicado } from "@/components/tonos-de-chip";
import { formatearDiaMes, formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La tarjeta de un comunicado en la lista del administrador: tipo, destinatarios, conjunto, las primeras líneas del mensaje
//       y las fechas (creado, evento si es Convocatoria, y «Expira el» o «Venció el»).
// ¿Para qué? Es una fila de la lista de `AdminConjuntoComunicadosPage.tsx` de la web. Toda la tarjeta abre el comunicado completo.
// ¿Impacto? Un comunicado vencido se distingue por la frase «Venció el» y un borde apagado, no solo por el color. Las fechas del
//           evento y de expiración son de calendario (UTC), igual que las muestra la web.
export function TarjetaComunicadoAdmin({
  comunicado: c,
  alAbrir,
}: {
  comunicado: ComunicadoAdmin;
  alAbrir?: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const vencido = estaVencido(c.fecha_expiracion);
  const expira = formatearDiaMes(c.fecha_expiracion.slice(0, 10));
  const fechas = [
    t("comunicados.admin.creadoEl", { fecha: formatearFecha(c.created_at) }),
    c.tipo === "CONVOCATORIA" && c.fecha_evento
      ? t("comunicados.admin.eventoEl", { fecha: formatearDiaMes(c.fecha_evento) })
      : null,
    vencido
      ? t("comunicados.admin.vencioEl", { fecha: expira })
      : t("comunicados.admin.expiraEl", { fecha: expira }),
  ]
    .filter(Boolean)
    .join(" · ");
  const destinatarios = t(`comunicados.destinatarios.${c.destinatarios}`);

  return (
    <Pressable
      accessibilityRole={alAbrir ? "button" : undefined}
      accessibilityLabel={[
        t(`comunicados.tipos.${c.tipo}`),
        destinatarios,
        c.nombre_conjunto,
        c.texto,
        fechas,
      ].join(", ")}
      disabled={!alAbrir}
      onPress={alAbrir}
      style={[
        styles.tarjeta,
        { backgroundColor: theme.card, borderColor: vencido ? theme.border : theme.borderControl },
        vencido && styles.vencida,
      ]}
    >
      <View style={[styles.barra, { backgroundColor: barraDeTipoComunicado(c.tipo, theme) }]} />
      <View style={styles.contenido}>
        <View style={styles.fila}>
          <EtiquetaTipo tipo={c.tipo} />
          <View style={[styles.chip, { backgroundColor: theme.inset }]}>
            <Text style={[styles.menor, { color: theme.text, fontWeight: "600" }]}>
              {destinatarios}
            </Text>
          </View>
          <View style={[styles.chip, { backgroundColor: theme.inset }]}>
            <Text style={[styles.menor, { color: theme.text }]}>{c.nombre_conjunto}</Text>
          </View>
        </View>
        <Text numberOfLines={3} style={{ color: theme.text }}>
          {c.texto}
        </Text>
        <Text style={[styles.menor, { color: theme.textMuted }]}>{fechas}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: "row",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 64,
  },
  barra: { width: 3, borderRadius: 2 },
  contenido: { flex: 1, gap: 8 },
  vencida: { opacity: 0.85 },
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  menor: { fontSize: 12 },
});
