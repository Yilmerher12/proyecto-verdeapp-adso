import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { formatearFecha } from "@/fechas/formato";
import { Boton } from "@/components/Boton";
import { Tarjeta } from "@/components/Tarjeta";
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
    <Tarjeta estilo={styles.tarjeta}>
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
        <View style={styles.cabecera}>
          <Text style={[styles.conjunto, { color: theme.text }]}>{solicitud.nombre_conjunto}</Text>
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>
            {formatearFecha(solicitud.created_at)}
          </Text>
        </View>
        <Text style={{ color: theme.text }}>
          {t("solicitudes.desvinculaciones.solicitadoPor", { nombre })}
        </Text>
        <Text
          style={[
            styles.motivo,
            { borderColor: theme.border, color: motivo ? theme.text : theme.textMuted },
          ]}
        >
          {motivo ?? t("solicitudes.desvinculaciones.sinMotivo")}
        </Text>
      </View>
      <View style={styles.botones}>
        <Boton
          accesibilidad={t("solicitudes.desvinculaciones.rechazarDe", { nombre })}
          alPresionar={() => alRechazar(solicitud)}
          estilo={styles.boton}
          etiqueta={t("solicitudes.desvinculaciones.rechazar")}
          variante="secundario"
        />
        <Boton
          accesibilidad={t("solicitudes.desvinculaciones.aprobarDe", { nombre })}
          alPresionar={() => alAprobar(solicitud)}
          estilo={styles.boton}
          etiqueta={t("solicitudes.desvinculaciones.aprobar")}
        />
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 14, gap: 12, marginHorizontal: 16, marginTop: 12 },
  datos: { gap: 6 },
  cabecera: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  conjunto: { flex: 1, fontWeight: "700", fontSize: 16 },
  motivo: { borderLeftWidth: 3, paddingLeft: 10, fontSize: 15 },
  botones: { flexDirection: "row", gap: 8 },
  boton: { flex: 1 },
});
