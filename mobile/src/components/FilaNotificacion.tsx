import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { Notificacion } from "@/hooks/use-notificaciones";
import { useTheme } from "@/hooks/use-theme";
import { tiempoRelativo } from "@/notificaciones/tiempo";

// ¿Qué? Una fila de notificación: «Nueva» o «Leída», el mensaje, el conjunto y cuánto hace.
// ¿Para qué? La usan la pantalla «Notificaciones» de la campana y la pestaña «Avisos» del detalle de un conjunto
//           (Administrador de Conjunto): la web también comparte `FilaNotificacion` entre las dos.
// ¿Impacto? Las nuevas llevan borde de color además de la palabra «Nueva», para que el color no sea lo único que avisa.
//           `tieneDestino` agrega la flecha y la pista «abre su pantalla»; sin destino, tocarla solo la marca como leída.
export function FilaNotificacion({
  notificacion: n,
  alTocar,
  tieneDestino,
}: {
  notificacion: Notificacion;
  alTocar: () => void;
  tieneDestino: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const tiempo = tiempoRelativo(n.created_at, t);
  const detalle = [n.nombre_conjunto, tiempo].filter(Boolean).join(" · ");

  return (
    <Pressable
      accessibilityHint={
        tieneDestino
          ? t("notificaciones.pistaAbrir")
          : n.leida
            ? undefined
            : t("notificaciones.pistaMarcarLeida")
      }
      accessibilityLabel={`${n.leida ? t("notificaciones.leida") : t("notificaciones.nueva")}. ${n.mensaje}. ${detalle}`}
      accessibilityRole="button"
      onPress={alTocar}
      style={[
        styles.fila,
        {
          backgroundColor: theme.card,
          borderColor: n.leida ? theme.border : theme.accent,
          borderWidth: n.leida ? 1 : 2,
        },
      ]}
    >
      <View style={styles.cabecera}>
        <Text
          style={{ color: n.leida ? theme.textMuted : theme.link, fontWeight: "700", fontSize: 12 }}
        >
          {n.leida ? t("notificaciones.leida") : t("notificaciones.nueva")}
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: 12 }}>{detalle}</Text>
      </View>
      <View style={styles.cuerpo}>
        <Text style={[styles.mensaje, { color: n.leida ? theme.textMuted : theme.text }]}>
          {n.mensaje}
        </Text>
        {tieneDestino && (
          <SymbolView
            name={{ ios: "chevron.right", android: "chevron_right" }}
            size={18}
            tintColor={theme.textMuted}
          />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: { borderRadius: 12, padding: 14, gap: 6, minHeight: 64 },
  cabecera: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  cuerpo: { flexDirection: "row", alignItems: "center", gap: 8 },
  mensaje: { flex: 1, fontSize: 15 },
});
