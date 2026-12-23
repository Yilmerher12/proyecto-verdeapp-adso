import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { Notificacion } from "@/hooks/use-notificaciones";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";
import { tiempoRelativo } from "@/notificaciones/tiempo";
import { ChevronRight } from "lucide-react-native";

// ¿Qué? Una fila de notificación: el mensaje, el conjunto y cuánto hace. La nueva lleva un punto verde y el texto en negrita.
// ¿Para qué? La usan la pantalla «Notificaciones» de la campana y la pestaña «Avisos» del detalle de un conjunto
//           (Administrador de Conjunto): la web también comparte `FilaNotificacion` entre las dos.
// ¿Impacto? La leída se lee igual de clara (solo pierde el punto y el peso), para que no parezca apagada. El color no es la
//           única señal: cambia el peso del texto y el lector de pantalla dice «Nueva» o «Leída». `tieneDestino` agrega la
//           flecha y la pista «abre su pantalla»; sin destino, tocarla solo la marca como leída.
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
    <Tarjeta
      accesibilidad={`${n.leida ? t("notificaciones.leida") : t("notificaciones.nueva")}. ${n.mensaje}. ${detalle}`}
      alPresionar={alTocar}
      estilo={styles.fila}
      pista={
        tieneDestino
          ? t("notificaciones.pistaAbrir")
          : n.leida
            ? undefined
            : t("notificaciones.pistaMarcarLeida")
      }
    >
      <View style={[styles.punto, !n.leida && { backgroundColor: theme.accent }]} />
      <View style={styles.cuerpo}>
        <Text style={[styles.mensaje, { color: theme.text, fontWeight: n.leida ? "400" : "700" }]}>
          {n.mensaje}
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: 12 }}>{detalle}</Text>
      </View>
      {tieneDestino && <ChevronRight size={18} color={theme.textMuted} />}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", padding: 14, gap: 10, minHeight: 64 },
  // Sin color en las leídas: el hueco se queda para que los textos sigan alineados.
  punto: { width: 10, height: 10, borderRadius: 5 },
  cuerpo: { flex: 1, gap: 4 },
  mensaje: { fontSize: 15 },
});
