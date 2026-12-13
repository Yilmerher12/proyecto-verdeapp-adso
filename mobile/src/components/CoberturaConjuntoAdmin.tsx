import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { porcentajeRegistrado, type ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? «Apartamentos registrados en VerdeApp»: cuántos de los apartamentos del conjunto ya tienen un residente con cuenta, con una
//       barra, cuántos faltan y cuántos residentes hay.
// ¿Para qué? Es `CoberturaConjunto.tsx` de la web: le dice al administrador a cuántos apartamentos le falta registrarse, para que
//           comparta el código de acceso.
// ¿Impacto? Sin total de apartamentos definido no hay barra ni «faltan»: se explica cómo definirlo (con «Editar datos del conjunto»,
//           que llega en el siguiente paso). La barra se lee como un valor («58 de 100»), no solo con su color.
export function CoberturaConjuntoAdmin({ conjunto }: { conjunto: ConjuntoAdministrado }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminConjunto.cobertura";
  const {
    total_apartamentos: total,
    apartamentos_registrados: registrados,
    residentes_registrados: residentes,
  } = conjunto;
  const porcentaje = porcentajeRegistrado(conjunto);
  const faltan = total ? Math.max(0, total - registrados) : 0;

  return (
    <View style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t(`${k}.title`)}
      </Text>

      <View style={styles.cifra}>
        <Text style={[styles.numero, { color: theme.accent }]}>{registrados}</Text>
        <Text style={[styles.sufijo, { color: theme.textMuted }]}>
          {total ? t(`${k}.ofTotal`, { total }) : t(`${k}.alreadyHaveResidents`)}
        </Text>
      </View>

      {porcentaje !== null && total ? (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t(`${k}.barAria`, { registrados, total })}
          accessibilityValue={{ min: 0, max: 100, now: porcentaje }}
          style={[styles.barra, { backgroundColor: theme.inset }]}
        >
          <View
            style={[styles.relleno, { width: `${porcentaje}%`, backgroundColor: theme.accent }]}
          />
        </View>
      ) : null}

      <View style={styles.numeros}>
        {total ? (
          <View>
            <Text style={[styles.numeroChico, { color: theme.text }]}>{faltan}</Text>
            <Text style={[styles.etiqueta, { color: theme.textMuted }]}>{t(`${k}.missing`)}</Text>
          </View>
        ) : null}
        <View>
          <Text style={[styles.numeroChico, { color: theme.text }]}>{residentes}</Text>
          <Text style={[styles.etiqueta, { color: theme.textMuted }]}>{t(`${k}.residents`)}</Text>
        </View>
      </View>

      {total ? (
        <Text style={[styles.etiqueta, { color: theme.textMuted }]}>{t(`${k}.explain`)}</Text>
      ) : (
        <Text
          style={[styles.aviso, { backgroundColor: theme.warningSoft, color: theme.onWarningSoft }]}
        >
          {t(`${k}.noTotal`)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  titulo: { fontSize: 15, fontWeight: "700" },
  cifra: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", gap: 8 },
  numero: { fontSize: 32, fontWeight: "700" },
  sufijo: { fontSize: 15 },
  barra: { height: 12, borderRadius: 999, overflow: "hidden" },
  relleno: { height: "100%", borderRadius: 999 },
  numeros: { flexDirection: "row", gap: 28 },
  numeroChico: { fontSize: 20, fontWeight: "700" },
  etiqueta: { fontSize: 12 },
  aviso: { fontSize: 13, borderRadius: 8, padding: 10 },
});
