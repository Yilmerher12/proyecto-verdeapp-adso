import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { formatearFecha } from "@/fechas/formato";
import type { ResumenConjunto } from "@/hooks/use-resumen-conjunto";
import { SEMANAS_DEL_RESUMEN } from "@/hooks/use-resumen-conjunto";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Tarjeta «Mi conjunto · últimas 8 semanas» del Inicio del Residente: cuántas auditorías salieron Bueno sobre el
//       total («9 de 12 Bueno») y la fecha de la última. Toda la tarjeta es un botón que abre Desempeño.
// ¿Para qué? Es el resumen del panel de Desempeño de la web en un solo vistazo; el detalle y la gráfica van en su pantalla.
// ¿Impacto? Sin auditorías en el período dice «Aún no hay auditorías en tu conjunto». Si falló cargar, la tarjeta pide
//           «Reintentar» en vez de abrir Desempeño. El número va en texto, no solo en color.
export function TarjetaMiConjunto({
  resumen,
  cargando,
  error,
  alAbrir,
  alReintentar,
}: {
  resumen: ResumenConjunto | null;
  cargando: boolean;
  error: boolean;
  alAbrir: () => void;
  alReintentar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const titulo = t("inicioResidente.conjunto.titulo", { semanas: SEMANAS_DEL_RESUMEN });
  const marco = [styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }];

  if (error && !resumen) {
    return (
      <View style={marco}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {titulo}
        </Text>
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t("inicioResidente.conjunto.errorDeCarga")}
        </Text>
        <Pressable accessibilityRole="button" onPress={alReintentar} style={styles.reintentar}>
          <Text style={{ color: theme.link, fontWeight: "700" }}>{t("estados.reintentar")}</Text>
        </Pressable>
      </View>
    );
  }

  if (cargando && !resumen) {
    return (
      <View accessibilityLabel={t("common.loading")} style={marco}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {titulo}
        </Text>
        <Text style={{ color: theme.textMuted }}>{t("common.loading")}</Text>
      </View>
    );
  }

  const sinAuditorias = !resumen || resumen.total === 0;
  const resumenHablado = sinAuditorias
    ? t("inicioResidente.conjunto.sinAuditorias")
    : `${t("inicioResidente.conjunto.buenas", { buenas: resumen.buenas, total: resumen.total })}${
        resumen.ultima
          ? `. ${t("inicioResidente.conjunto.ultima", { fecha: formatearFecha(resumen.ultima) })}`
          : ""
      }`;

  return (
    <Pressable
      accessibilityHint={t("inicioResidente.conjunto.pistaAbrir")}
      accessibilityLabel={`${titulo}. ${resumenHablado}`}
      accessibilityRole="button"
      onPress={alAbrir}
      style={marco}
    >
      <Text accessible={false} style={[styles.titulo, { color: theme.text }]}>
        {titulo}
      </Text>
      {sinAuditorias ? (
        <Text accessible={false} style={{ color: theme.textMuted }}>
          {t("inicioResidente.conjunto.sinAuditorias")}
        </Text>
      ) : (
        <View accessible={false} style={styles.fila}>
          <Text style={[styles.cifra, { color: theme.text }]}>
            {t("inicioResidente.conjunto.buenas", { buenas: resumen.buenas, total: resumen.total })}
          </Text>
          {!!resumen.ultima && (
            <Text style={{ color: theme.textMuted }}>
              {t("inicioResidente.conjunto.ultima", { fecha: formatearFecha(resumen.ultima) })}
            </Text>
          )}
        </View>
      )}
      <View accessible={false} style={styles.ver}>
        <Text style={{ color: theme.link, fontWeight: "700" }}>
          {t("inicioResidente.conjunto.ver")}
        </Text>
        <SymbolView
          name={{ ios: "chevron.right", android: "chevron_right" }}
          size={16}
          tintColor={theme.link}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 8, minHeight: 48 },
  titulo: { fontSize: 18, fontWeight: "700" },
  fila: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap",
  },
  cifra: { fontSize: 20, fontWeight: "700" },
  ver: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32 },
  reintentar: { minHeight: 44, justifyContent: "center" },
});
