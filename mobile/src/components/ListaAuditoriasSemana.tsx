import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { EsqueletoLista, EstadoVacio } from "@/components/EstadosComunes";
import { FilaMiAuditoria } from "@/components/FilaMiAuditoria";
import { Medidas } from "@/constants/theme";
import type { AuditoriaConjunto } from "@/hooks/use-auditorias-semana";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Las auditorías de una semana (o de un período) con su título y cantidad, en sus tres estados: cargando, con
//       error o vacía, y la lista.
// ¿Para qué? Es `ListaAuditoriasSemana` de la web. Tocar una fila abre el detalle de la auditoría (issue #842); antes no hacía nada.
// ¿Impacto? `auditorias`: `undefined` = cargando, `null` = falló, lista = lista (puede venir vacía).
export function ListaAuditoriasSemana({
  titulo,
  auditorias,
  mensajeVacio,
}: {
  titulo: string;
  auditorias: AuditoriaConjunto[] | null | undefined;
  mensajeVacio: string;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View accessibilityLabel={titulo} style={styles.bloque}>
      <View style={styles.cabecera}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {titulo}
        </Text>
        {auditorias && auditorias.length > 0 ? (
          <Text style={[styles.fecha, { color: theme.textMuted }]}>
            {t("desempeno.semana.cantidad", { count: auditorias.length })}
          </Text>
        ) : null}
      </View>
      {auditorias === undefined ? (
        <EsqueletoLista forma="fila" filas={3} />
      ) : auditorias === null ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t("desempeno.semana.errorCarga")}
        </Text>
      ) : auditorias.length === 0 ? (
        <EstadoVacio titulo={t("desempeno.semana.sinAuditorias")} mensaje={mensajeVacio} />
      ) : (
        auditorias.map((a) => (
          <View key={a.id_auditoria} style={[styles.fila, { borderTopColor: theme.border }]}>
            <FilaMiAuditoria
              auditoria={a}
              mostrarConjunto={false}
              alAbrir={() =>
                router.push({ pathname: "/auditoria", params: { id: a.id_auditoria } })
              }
            />
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: 8 },
  cabecera: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  titulo: { fontSize: 17, fontWeight: "700" },
  fila: { borderTopWidth: Medidas.lineaFina },
  fecha: { fontSize: 12 },
});
