import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { porcentajeRegistrado, type ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import { HojaEditarConjunto } from "@/components/HojaEditarConjunto";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? «Información del conjunto»: cuántos apartamentos ya tienen un residente con cuenta (con barra, cuántos faltan y cuántos
//       residentes hay), el NIT, y «Editar» en el encabezado.
// ¿Para qué? Es `CoberturaConjunto.tsx` de la web: le dice al administrador a cuántos apartamentos le falta registrarse, para que
//           comparta el código de acceso.
// ¿Impacto? Sin total de apartamentos definido no hay barra ni «faltan»: se explica cómo definirlo (con «Editar datos del conjunto»,
//           «Editar», que sube `HojaEditarConjunto`). La barra se lee como un valor («58 de 100»), no solo con su color.
export function CoberturaConjuntoAdmin({
  conjunto,
  alActualizado,
}: {
  conjunto: ConjuntoAdministrado;
  alActualizado: () => Promise<void> | void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  // ¿Qué? `apertura` cambia en cada apertura para que la hoja empiece con lo guardado, no con lo escrito la vez anterior.
  const [editando, setEditando] = useState(false);
  const [apertura, setApertura] = useState(0);
  const k = "adminConjunto.cobertura";
  const {
    total_apartamentos: total,
    apartamentos_registrados: registrados,
    residentes_registrados: residentes,
  } = conjunto;
  const porcentaje = porcentajeRegistrado(conjunto);
  const faltan = total ? Math.max(0, total - registrados) : 0;

  return (
    <Tarjeta estilo={styles.tarjeta}>
      <View style={styles.encabezado}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t(`${k}.title`)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(`${k}.editAria`)}
          hitSlop={12}
          onPress={() => {
            setApertura((n) => n + 1);
            setEditando(true);
          }}
        >
          <Text style={[styles.editar, { color: theme.link }]}>{t(`${k}.edit`)}</Text>
        </Pressable>
      </View>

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

      <Text style={{ color: theme.text }}>
        {t(`${k}.nit`, { valor: conjunto.nit || t(`${k}.sinDefinir`) })}
      </Text>

      {total ? (
        <Text style={[styles.etiqueta, { color: theme.textMuted }]}>{t(`${k}.explain`)}</Text>
      ) : (
        <Text
          style={[styles.aviso, { backgroundColor: theme.warningSoft, color: theme.onWarningSoft }]}
        >
          {t(`${k}.noTotal`)}
        </Text>
      )}
      <HojaEditarConjunto
        key={`${conjunto.id_conjunto_residencial}-${apertura}`}
        alCerrar={() => setEditando(false)}
        alGuardado={alActualizado}
        conjunto={conjunto}
        visible={editando}
      />
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 14, gap: 10 },
  encabezado: { flexDirection: "row", alignItems: "center", gap: 8 },
  titulo: { flex: 1, fontSize: 15, fontWeight: "700" },
  editar: { fontSize: 15, fontWeight: "600" },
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
