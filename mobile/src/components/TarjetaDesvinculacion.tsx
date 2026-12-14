import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";
import { nombreDelAdministrador, type SolicitudDesvinculacion } from "@/solicitudes/reglas";

// ¿Qué? La tarjeta de una solicitud de desvinculación: de qué conjunto quiere salir el administrador, quién lo pide, su motivo y los
//       botones «Aprobar» y «Rechazar» lado a lado.
// ¿Para qué? Es la fila de `SolicitudesDesvinculacion.tsx` de la web. El Administrador del Sistema decide si el administrador deja de
//           administrar ese conjunto.
// ¿Impacto? Los botones miden al menos 48 px y su etiqueta de lectura nombra a la persona («Aprobar la solicitud de Ana Pérez»): con
//           varias tarjetas en pantalla, un lector no podría distinguir dos «Aprobar» iguales. Aprobar es de acento y rechazar de rojo, y
//           los dos llevan su palabra: el color no es la única señal. Cada botón abre su ventana de confirmación en la lista.
export function TarjetaDesvinculacion({
  solicitud,
  alAprobar,
  alRechazar,
}: {
  solicitud: SolicitudDesvinculacion;
  alAprobar: (solicitud: SolicitudDesvinculacion) => void;
  alRechazar: (solicitud: SolicitudDesvinculacion) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const nombre = nombreDelAdministrador(solicitud);
  const motivo = solicitud.motivo?.trim() || null;

  return (
    <View style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View
        accessible
        accessibilityLabel={t("solicitudes.desvinculaciones.tarjeta", {
          conjunto: solicitud.nombre_conjunto,
          nombre,
          fecha: formatearFecha(solicitud.created_at),
          motivo: motivo ?? t("solicitudes.desvinculaciones.sinMotivo"),
        })}
        style={styles.datos}
      >
        <Text style={{ color: theme.text, fontWeight: "700", fontSize: 16 }}>
          {solicitud.nombre_conjunto}
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>
          {t("solicitudes.desvinculaciones.solicitadoPor", { nombre })} ·{" "}
          {formatearFecha(solicitud.created_at)}
        </Text>
        <View style={[styles.motivo, { backgroundColor: theme.inset }]}>
          <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: "700" }}>
            {t("solicitudes.desvinculaciones.motivo")}
          </Text>
          <Text style={{ color: theme.text, fontSize: 15 }}>
            {motivo ?? t("solicitudes.desvinculaciones.sinMotivo")}
          </Text>
        </View>
      </View>
      <View style={styles.botones}>
        <Pressable
          accessibilityLabel={t("solicitudes.desvinculaciones.aprobarDe", { nombre })}
          accessibilityRole="button"
          onPress={() => alAprobar(solicitud)}
          style={[styles.boton, { backgroundColor: theme.accent }]}
        >
          <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
            {t("solicitudes.desvinculaciones.aprobar")}
          </Text>
        </Pressable>
        <Pressable
          accessibilityLabel={t("solicitudes.desvinculaciones.rechazarDe", { nombre })}
          accessibilityRole="button"
          onPress={() => alRechazar(solicitud)}
          style={[
            styles.boton,
            { backgroundColor: theme.errorSoft, borderColor: theme.error, borderWidth: 1 },
          ]}
        >
          <Text style={[styles.textoBoton, { color: theme.error }]}>
            {t("solicitudes.desvinculaciones.rechazar")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 12,
    marginHorizontal: 16,
    marginTop: 10,
  },
  datos: { gap: 6 },
  motivo: { borderRadius: 12, padding: 10, gap: 4 },
  botones: { flexDirection: "row", gap: 10 },
  boton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  textoBoton: { fontSize: 16, fontWeight: "700" },
});
