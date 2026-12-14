import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { formatearDiaMes, formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";
import { diasParaExpirar, type NovedadAdmin } from "@/novedades/reglas";

// ¿Qué? La tarjeta de una novedad en la lista del Administrador del Sistema: a qué rol va, a qué conjuntos, las etiquetas «Expira
//       pronto», «Archivada» y «Editado», las primeras líneas del mensaje y las fechas (creada y expiración).
// ¿Para qué? Es una fila de `AdminNovedadesPage.tsx` de la web. Si recibe `alAbrir`, toda la tarjeta es un botón que abre el detalle.
// ¿Impacto? «Expira pronto» y «Archivada» llevan ícono y palabra, no solo color. Una archivada se ve atenuada y con borde apagado.
//           La fecha de expiración es de calendario (UTC), igual que la muestra la web. Toda la tarjeta se lee como un solo elemento.
export function TarjetaNovedadAdmin({
  novedad: n,
  alAbrir,
}: {
  novedad: NovedadAdmin;
  alAbrir?: (novedad: NovedadAdmin) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const dias = diasParaExpirar(n);
  const alcance = t(`novedades.alcances.${n.alcance}`, { defaultValue: n.alcance });
  const destino =
    n.conjuntos.length === 0
      ? t("novedades.admin.destino.todos")
      : n.conjuntos.length === 1
        ? n.conjuntos[0].nombre_conjunto
        : t("novedades.admin.destino.varios", { count: n.conjuntos.length });
  const fechas = [
    t("novedades.admin.creadoEl", { fecha: formatearFecha(n.created_at) }),
    t("novedades.admin.expiraEl", { fecha: formatearDiaMes(n.fecha_expiracion.slice(0, 10)) }),
  ].join(" · ");
  const etiquetas = [
    dias !== null ? t("novedades.admin.expiraPronto", { count: dias }) : null,
    n.archivada ? t("novedades.admin.archivada") : null,
    n.editado ? t("comunicados.editedBadge") : null,
  ].filter(Boolean);

  return (
    <Pressable
      accessibilityLabel={[alcance, destino, ...etiquetas, n.texto, fechas].join(", ")}
      accessibilityRole={alAbrir ? "button" : undefined}
      disabled={!alAbrir}
      onPress={alAbrir ? () => alAbrir(n) : undefined}
      style={[
        styles.tarjeta,
        {
          backgroundColor: theme.card,
          borderColor: n.archivada ? theme.border : theme.borderControl,
        },
        n.archivada && styles.archivada,
      ]}
    >
      <View style={styles.fila}>
        <View style={[styles.chip, { backgroundColor: theme.inset }]}>
          <Text style={[styles.menor, { color: theme.text, fontWeight: "600" }]}>{alcance}</Text>
        </View>
        <View style={[styles.chip, { backgroundColor: theme.inset }]}>
          <Text style={[styles.menor, { color: theme.text }]}>{destino}</Text>
        </View>
        {dias !== null ? (
          <View style={[styles.chip, styles.conIcono, { backgroundColor: theme.warningSoft }]}>
            <SymbolView
              name={{ ios: "clock", android: "schedule" }}
              size={12}
              tintColor={theme.onWarningSoft}
            />
            <Text style={[styles.menor, { color: theme.onWarningSoft, fontWeight: "600" }]}>
              {t("novedades.admin.expiraPronto", { count: dias })}
            </Text>
          </View>
        ) : null}
        {n.archivada ? (
          <View style={[styles.chip, styles.conIcono, { backgroundColor: theme.inset }]}>
            <SymbolView
              name={{ ios: "archivebox", android: "archive" }}
              size={12}
              tintColor={theme.textMuted}
            />
            <Text style={[styles.menor, { color: theme.textMuted, fontWeight: "600" }]}>
              {t("novedades.admin.archivada")}
            </Text>
          </View>
        ) : null}
        {n.editado ? (
          <Text style={[styles.menor, { color: theme.textMuted, fontStyle: "italic" }]}>
            {t("comunicados.editedBadge")}
          </Text>
        ) : null}
      </View>
      <Text numberOfLines={3} style={{ color: theme.text }}>
        {n.texto}
      </Text>
      <Text style={[styles.menor, { color: theme.textMuted }]}>{fechas}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    minHeight: 64,
    marginHorizontal: 16,
    marginTop: 10,
  },
  archivada: { opacity: 0.65 },
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  conIcono: { flexDirection: "row", alignItems: "center", gap: 4 },
  menor: { fontSize: 12 },
});
