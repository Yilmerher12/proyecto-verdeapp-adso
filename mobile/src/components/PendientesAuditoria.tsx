import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { EstadoDeError, EstadoVacio, EsqueletoLista } from "@/components/EstadosComunes";
import { formatearFecha } from "@/fechas/formato";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { necesitaAuditoria, type ConjuntoAutorizado } from "@/reciclador/reglas";
import { CircleCheck } from "lucide-react-native";

// ¿Qué? Una sola tarjeta con cuántos conjuntos están al día (con su barra) y una fila por conjunto: «Falta auditar» con el
//       botón «Auditar», o la fecha de la última con un visto bueno.
// ¿Para qué? Es la pestaña «Por auditar» del Reciclador (issue #931): una auditoría por conjunto cada 7 días.
// ¿Impacto? Usa la misma regla del Inicio (`necesitaAuditoria`: nunca auditado o 7 días o más), por eso no dice «esta
//           semana»: las semanas del historial van de lunes a domingo. Pendiente y al día se distinguen con texto, no solo
//           con color. `conjuntos` en `null` = cargando.
export function PendientesAuditoria({
  conjuntos,
  ultimas,
  error,
  alAuditar,
  alReintentar,
}: {
  conjuntos: ConjuntoAutorizado[] | null;
  ultimas: Record<string, string>;
  error: unknown;
  alAuditar: (idConjunto: string) => void;
  alReintentar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  if (conjuntos === null) return <EsqueletoLista filas={2} />;
  if (error && conjuntos.length === 0) {
    return <EstadoDeError error={error} alReintentar={alReintentar} />;
  }
  if (conjuntos.length === 0) {
    return (
      <EstadoVacio
        titulo={t("inicioReciclador.sinConjuntosTitulo")}
        mensaje={t("inicioReciclador.sinConjuntos")}
      />
    );
  }
  const faltan = conjuntos.filter((c) => necesitaAuditoria(ultimas, c.id_conjunto_residencial));
  const alDia = conjuntos.length - faltan.length;
  const [fondo, texto, lleno] =
    faltan.length > 0
      ? [theme.warningSoft, theme.onWarningSoft, theme.warning]
      : [theme.exitoSoft, theme.onExitoSoft, theme.exito];
  return (
    <View style={styles.bloque}>
      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t("estados.noSePudoCargar")}
        </Text>
      ) : null}
      <View style={[styles.tarjeta, { backgroundColor: theme.card }]}>
        <View style={[styles.resumen, { backgroundColor: fondo }]}>
          <Text accessibilityRole="header" style={[styles.titulo, { color: texto }]}>
            {t("auditorias.alDiaResumen", { n: alDia, count: conjuntos.length })}
          </Text>
          <View style={[styles.barra, { backgroundColor: theme.card }]}>
            <View
              style={[
                styles.avance,
                { backgroundColor: lleno, width: `${(alDia / conjuntos.length) * 100}%` },
              ]}
            />
          </View>
        </View>
        {conjuntos.map((c) => {
          const id = c.id_conjunto_residencial;
          const pendiente = necesitaAuditoria(ultimas, id);
          return (
            <View key={id} style={[styles.fila, { borderTopColor: theme.border }]}>
              <View style={styles.datos}>
                <Text style={[styles.nombre, { color: theme.text }]}>{c.nombre_conjunto}</Text>
                <Text style={{ color: pendiente ? theme.warning : theme.textMuted }}>
                  {pendiente
                    ? t("auditorias.faltaAuditar")
                    : t("auditorias.auditadoEl", { fecha: formatearFecha(ultimas[id]) })}
                </Text>
              </View>
              {pendiente ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("auditorias.auditarAria", { conjunto: c.nombre_conjunto })}
                  onPress={() => alAuditar(id)}
                  style={[styles.boton, { backgroundColor: theme.warning }]}
                >
                  <Text style={[styles.textoBoton, { color: theme.onWarning }]}>
                    {t("auditorias.auditarCorto")}
                  </Text>
                </Pressable>
              ) : (
                <CircleCheck size={24} color={theme.exito} />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: Espacios.s },
  tarjeta: { borderRadius: Radios.tarjeta, overflow: "hidden" },
  resumen: { padding: Espacios.l, gap: Espacios.s },
  titulo: { fontSize: 17, fontWeight: "700" },
  barra: { height: 6, borderRadius: Radios.pildora, overflow: "hidden" },
  avance: { height: 6 },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    minHeight: 64,
    paddingHorizontal: Espacios.l,
    paddingVertical: Espacios.s,
    borderTopWidth: Medidas.lineaFina,
  },
  datos: { flex: 1 },
  nombre: { fontSize: 16, fontWeight: "700" },
  boton: {
    minHeight: Medidas.alturaTactil,
    borderRadius: Radios.pildora,
    justifyContent: "center",
    paddingHorizontal: Espacios.xl,
  },
  textoBoton: { fontSize: 16, fontWeight: "700" },
});
