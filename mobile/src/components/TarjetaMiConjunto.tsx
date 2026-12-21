import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { formatearFecha } from "@/fechas/formato";
import type { ResumenConjunto } from "@/hooks/use-resumen-conjunto";
import { SEMANAS_DEL_RESUMEN } from "@/hooks/use-resumen-conjunto";
import { Tarjeta } from "@/components/Tarjeta";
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

  if (error && !resumen) {
    return (
      <Tarjeta estilo={styles.tarjeta}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {titulo}
        </Text>
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t("inicioResidente.conjunto.errorDeCarga")}
        </Text>
        <Pressable accessibilityRole="button" onPress={alReintentar} style={styles.reintentar}>
          <Text style={{ color: theme.link, fontWeight: "700" }}>{t("estados.reintentar")}</Text>
        </Pressable>
      </Tarjeta>
    );
  }

  if (cargando && !resumen) {
    return (
      <Tarjeta accesibilidad={t("common.loading")} estilo={styles.tarjeta}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {titulo}
        </Text>
        <Text style={{ color: theme.textMuted }}>{t("common.loading")}</Text>
      </Tarjeta>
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
    <Tarjeta
      accesibilidad={`${titulo}. ${resumenHablado}`}
      alPresionar={alAbrir}
      estilo={styles.tarjeta}
      pista={t("inicioResidente.conjunto.pistaAbrir")}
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
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 16, gap: 8, minHeight: 48 },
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
