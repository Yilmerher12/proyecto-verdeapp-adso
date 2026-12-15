import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import type { Notificacion } from "@/hooks/use-notificaciones";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Los dos avisos de arriba del Inicio del Administrador de Conjunto: «Nueva auditoría de tu conjunto» (con «Ver», que abre el
//       resultado) y «Desvinculación aprobada» (con «Entendido»). Cada uno se quita al marcarlo como leído.
// ¿Para qué? Son los banners `AuditoriaResultadoBanner` y `DesvinculacionAprobadaBanner` de la web: avisos que piden reacción y por eso
//           no se mezclan con la lista de la campana. Se leen de las mismas notificaciones que ya carga la pantalla.
// ¿Impacto? `idsConjuntos` es la lista de conjuntos que administra hoy, o `null` si todavía no se sabe (cargando o con error): el aviso
//           de desvinculación solo sale cuando se sabe que ese conjunto ya no está en la lista (regla de la web), para no mostrar un
//           aviso falso mientras carga. Si marcar como leído falla, se avisa y el banner se queda. El botón «Ver» abre el resultado y
//           lo marca como leído al momento (la web lo marca al cerrar la ventana; aquí el resultado es otra pantalla).
export function BannersInicioAdmin({
  notificaciones,
  idsConjuntos,
  alVerAuditoria,
  alMarcarLeida,
}: {
  notificaciones: Notificacion[];
  idsConjuntos: string[] | null;
  alVerAuditoria: (idAuditoria: string) => void;
  alMarcarLeida: (idNotificacion: string) => Promise<boolean>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [falloAccion, setFalloAccion] = useState(false);

  const auditorias = notificaciones.filter(
    (n) => n.tipo === "AUDITORIA_PUBLICADA" && !n.leida && n.id_referencia,
  );
  const desvinculaciones =
    idsConjuntos === null
      ? []
      : notificaciones.filter(
          (n) =>
            n.tipo === "DESVINCULACION_APROBADA" &&
            !n.leida &&
            !idsConjuntos.includes(n.id_conjunto_residencial ?? ""),
        );

  async function marcar(id: string) {
    setFalloAccion(!(await alMarcarLeida(id)));
  }

  if (auditorias.length === 0 && desvinculaciones.length === 0) return null;

  return (
    <View style={styles.grupo}>
      {auditorias.length > 0 ? (
        <View style={[styles.banner, { backgroundColor: theme.panel, borderColor: theme.accent }]}>
          <View style={styles.titulo}>
            <SymbolView
              name={{ ios: "checklist", android: "fact_check" }}
              size={20}
              tintColor={theme.accent}
            />
            <Text accessibilityRole="header" style={[styles.tituloTexto, { color: theme.text }]}>
              {t("inicioAdminConjunto.auditoriaTitulo")}
            </Text>
          </View>
          {auditorias.map((n) => (
            <View key={n.id} style={[styles.fila, { backgroundColor: theme.card }]}>
              {n.nombre_conjunto ? (
                <Text style={[styles.conjunto, { color: theme.textMuted }]}>
                  {n.nombre_conjunto}
                </Text>
              ) : null}
              <Text style={[styles.mensaje, { color: theme.text }]}>{n.mensaje}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  alVerAuditoria(n.id_referencia as string);
                  void marcar(n.id);
                }}
                style={[styles.boton, { backgroundColor: theme.accent }]}
              >
                <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
                  {t("inicioAdminConjunto.verAuditoria")}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {desvinculaciones.length > 0 ? (
        <View style={[styles.banner, { backgroundColor: theme.inset, borderColor: theme.border }]}>
          <View style={styles.titulo}>
            <SymbolView
              name={{ ios: "link.badge.plus", android: "link_off" }}
              size={20}
              tintColor={theme.textMuted}
            />
            <Text accessibilityRole="header" style={[styles.tituloTexto, { color: theme.text }]}>
              {t("inicioAdminConjunto.desvinculacionTitulo")}
            </Text>
          </View>
          {desvinculaciones.map((n) => (
            <View key={n.id} style={[styles.fila, { backgroundColor: theme.card }]}>
              <Text style={[styles.mensaje, { color: theme.text }]}>{n.mensaje}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void marcar(n.id)}
                style={[styles.boton, { backgroundColor: theme.accent }]}
              >
                <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
                  {t("inicioAdminConjunto.entendido")}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {falloAccion ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t("inicioAdminConjunto.errorAccion")}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 12 },
  banner: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  titulo: { flexDirection: "row", alignItems: "center", gap: 8 },
  tituloTexto: { fontSize: 16, fontWeight: "700", flex: 1 },
  fila: { borderRadius: 10, padding: 12, gap: 10 },
  conjunto: { fontSize: 13, fontWeight: "700" },
  mensaje: { fontSize: 14 },
  boton: { minHeight: 44, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  textoBoton: { fontSize: 15, fontWeight: "600" },
});
