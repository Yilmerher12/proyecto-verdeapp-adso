import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { components } from "@/api/esquema-api";
import { HojaInferior } from "@/components/HojaInferior";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { VisorDeImagenProvider } from "@/components/VisorDeImagen";
import { Espacios, Radios } from "@/constants/theme";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

type Consulta = components["schemas"]["NovedadEnviadaResponse"];

// ¿Qué? El detalle de una consulta enviada, en una hoja que crece con su contenido: el avance del estado, lo que
//       escribió la persona con su foto, la respuesta (o el aviso de que todavía no hay) y la prioridad (issue #923).
// ¿Para qué? La fila de la lista es corta; aquí se lee completo. Se parece a una conversación, pero no lo es: cada
//           consulta tiene una sola respuesta y no se puede contestar.
// ¿Impacto? Lleva su propio `VisorDeImagenProvider`: la hoja es un `Modal` y el visor de la app quedaría por detrás.
//           `consulta` sigue puesta mientras la hoja baja, para que no se vacíe durante la animación.
export function HojaConsulta({
  consulta,
  visible,
  alCerrar,
}: {
  consulta: Consulta | null;
  visible: boolean;
  alCerrar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <HojaInferior alCerrar={alCerrar} visible={visible}>
      {consulta ? (
        <VisorDeImagenProvider>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.contenido}>
            <Avance estado={consulta.estado} />
            <View style={[styles.mensaje, styles.mio, { backgroundColor: theme.secundario }]}>
              <Text style={[styles.autor, { color: theme.textMuted }]}>
                {t("soporte.tu", { fecha: formatearFecha(consulta.created_at) })}
              </Text>
              <Text selectable style={[styles.texto, { color: theme.text }]}>
                {consulta.texto}
              </Text>
              <MiniaturaImagen ruta={consulta.url_imagen} />
            </View>
            {consulta.respuesta ? (
              <View style={[styles.mensaje, styles.suyo, { backgroundColor: theme.inset }]}>
                <Text style={[styles.autor, { color: theme.textMuted }]}>
                  {t("soporte.respuestaTitulo", {
                    fecha: formatearFecha(consulta.respondida_at ?? consulta.created_at),
                  })}
                </Text>
                <Text selectable style={[styles.texto, { color: theme.text }]}>
                  {consulta.respuesta}
                </Text>
              </View>
            ) : (
              <Text style={{ color: theme.textMuted }}>{t("soporte.sinRespuesta")}</Text>
            )}
            <Text style={[styles.autor, { color: theme.textMuted }]}>
              {t(`soporte.prioridad.${consulta.prioridad}`, { defaultValue: consulta.prioridad })}
            </Text>
          </ScrollView>
        </VisorDeImagenProvider>
      ) : null}
    </HojaInferior>
  );
}

const ESTADOS = ["NUEVA", "EN_REVISION", "RESUELTA"] as const;

// ¿Qué? Los tres estados en línea, marcados hasta el actual. Sale solo de `estado`: si el Administrador del Sistema
//       reabre la consulta, vuelve a «En revisión».
// ¿Impacto? El actual va en negrita, no solo en color, y el lector de pantalla lee su nombre.
// ¿Qué? `textos` dice de dónde salen los nombres: quien escribió ve «Enviada» y el Administrador del Sistema, «Nueva».
export function Avance({
  estado,
  textos = "soporte.estado",
}: {
  estado: string;
  textos?: "soporte.estado" | "solicitudes.estado";
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const actual = ESTADOS.findIndex((e) => e === estado);
  return (
    <View
      accessible
      accessibilityLabel={t(`${textos}.${estado}`, { defaultValue: estado })}
      style={styles.avance}
      testID="avance"
    >
      {ESTADOS.map((e, i) => {
        const color = i <= actual ? theme.accent : theme.border;
        return (
          <View key={e} style={styles.hito}>
            {i < ESTADOS.length - 1 ? (
              <View
                style={[
                  styles.tramo,
                  { backgroundColor: i < actual ? theme.accent : theme.border },
                ]}
              />
            ) : null}
            <View style={[styles.punto, { backgroundColor: color }]} />
            <Text
              style={{
                color: i === actual ? theme.text : theme.textMuted,
                fontWeight: i === actual ? "700" : "400",
                fontSize: 12,
              }}
            >
              {t(`${textos}.${e}`)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Sin crecer: la hoja se queda del alto de su contenido y solo se desliza si no cabe.
  scroll: { flexGrow: 0 },
  contenido: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl, gap: Espacios.m },
  avance: { flexDirection: "row" },
  hito: { flex: 1, alignItems: "center", gap: 6 },
  // La línea va de este punto al siguiente. Así los dos puntos se dibujan después y quedan encima de ella.
  tramo: { position: "absolute", top: 5, left: "50%", width: "100%", height: 2 },
  punto: { width: 12, height: 12, borderRadius: 6 },
  mensaje: { borderRadius: Radios.tarjeta, padding: Espacios.m, gap: Espacios.s },
  mio: { marginLeft: Espacios.xl },
  suyo: { marginRight: Espacios.xl },
  autor: { fontSize: 12, fontWeight: "700" },
  texto: { fontSize: 15, lineHeight: 22 },
});
