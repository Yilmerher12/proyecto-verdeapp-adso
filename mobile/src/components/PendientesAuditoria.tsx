import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { EstadoDeError, EstadoVacio, EsqueletoLista } from "@/components/EstadosComunes";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";
import { necesitaAuditoria, type ConjuntoAutorizado } from "@/reciclador/reglas";

// ¿Qué? «Pendiente esta semana»: una tarjeta por conjunto que dice si la auditoría de la semana está pendiente (con «Auditar
//       ahora») o ya se envió («Ya enviaste la de esta semana (fecha)»).
// ¿Para qué? Es la parte de arriba de la pantalla «Auditorías» del Reciclador (sección 4.1 del prototipo): una auditoría por
//           conjunto por semana, y desde aquí se abre el formulario.
// ¿Impacto? Usa la misma regla del Inicio (`necesitaAuditoria`: nunca auditado o 7 días o más). Pendiente y al día se
//           distinguen con ícono y texto, no solo con color. `conjuntos` en `null` = cargando.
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
  return (
    <View style={styles.bloque}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("auditorias.pendienteTitulo")}
      </Text>
      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t("estados.noSePudoCargar")}
        </Text>
      ) : null}
      {conjuntos.map((c) => {
        const id = c.id_conjunto_residencial;
        const pendiente = necesitaAuditoria(ultimas, id);
        return pendiente ? (
          <View
            key={id}
            style={[
              styles.tarjeta,
              { backgroundColor: theme.warningSoft, borderColor: theme.warning },
            ]}
          >
            <View style={styles.linea}>
              <Text style={[styles.nombre, { color: theme.onWarningSoft }]}>
                {c.nombre_conjunto}
              </Text>
              <View style={styles.etiqueta}>
                <SymbolView
                  name={{ ios: "clock", android: "schedule" }}
                  size={16}
                  tintColor={theme.onWarningSoft}
                />
                <Text style={{ color: theme.onWarningSoft, fontWeight: "600" }}>
                  {t("auditorias.pendiente")}
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("auditorias.auditarAria", { conjunto: c.nombre_conjunto })}
              onPress={() => alAuditar(id)}
              style={[styles.boton, { backgroundColor: theme.warning }]}
            >
              <Text style={[styles.textoBoton, { color: theme.onWarning }]}>
                {t("inicioReciclador.auditarAhora")}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View
            key={id}
            accessible
            style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <View style={styles.linea}>
              <Text style={[styles.nombre, { color: theme.text }]}>{c.nombre_conjunto}</Text>
              <View style={styles.etiqueta}>
                <SymbolView
                  name={{ ios: "checkmark.circle", android: "check_circle" }}
                  size={16}
                  tintColor={theme.text}
                />
                <Text style={{ color: theme.text, fontWeight: "600" }}>
                  {t("auditorias.alDiaEtiqueta")}
                </Text>
              </View>
            </View>
            <Text style={{ color: theme.textMuted }}>
              {t("auditorias.alDia", { fecha: formatearFecha(ultimas[id]) })}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: 8 },
  titulo: { fontSize: 17, fontWeight: "700" },
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  linea: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  nombre: { fontSize: 16, fontWeight: "700", flexShrink: 1 },
  etiqueta: { flexDirection: "row", alignItems: "center", gap: 4 },
  boton: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "700" },
});
