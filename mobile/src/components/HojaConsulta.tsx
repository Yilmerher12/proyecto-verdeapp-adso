import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { components } from "@/api/esquema-api";
import { Chip } from "@/components/Chip";
import { HojaInferior } from "@/components/HojaInferior";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { tonoDeEstadoSoporte, tonoDePrioridad } from "@/components/tonos-de-chip";
import { VisorDeImagenProvider } from "@/components/VisorDeImagen";
import { Espacios, Radios } from "@/constants/theme";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

type Consulta = components["schemas"]["NovedadEnviadaResponse"];

// ¿Qué? El detalle de una consulta enviada, en una hoja que crece con su contenido: estado, prioridad, texto, foto
//       ampliable y la respuesta, o el aviso de que todavía no hay (issue #923).
// ¿Para qué? La tarjeta de la lista es corta; aquí se lee completo. Es la misma forma de `HojaNovedad` (issue #908).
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
            <View style={styles.chips}>
              <Chip
                texto={t(`soporte.estado.${consulta.estado}`, { defaultValue: consulta.estado })}
                tono={tonoDeEstadoSoporte(consulta.estado)}
              />
              <Chip
                texto={t(`soporte.prioridad.${consulta.prioridad}`, {
                  defaultValue: consulta.prioridad,
                })}
                tono={tonoDePrioridad(consulta.prioridad)}
              />
              <Text style={[styles.fecha, { color: theme.textMuted }]}>
                {formatearFecha(consulta.created_at)}
              </Text>
            </View>
            <Text selectable style={[styles.texto, { color: theme.text }]}>
              {consulta.texto}
            </Text>
            <MiniaturaImagen ruta={consulta.url_imagen} />
            {consulta.respuesta ? (
              <View style={[styles.respuesta, { backgroundColor: theme.inset }]}>
                <Text style={[styles.tituloRespuesta, { color: theme.textMuted }]}>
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
          </ScrollView>
        </VisorDeImagenProvider>
      ) : null}
    </HojaInferior>
  );
}

const styles = StyleSheet.create({
  // Sin crecer: la hoja se queda del alto de su contenido y solo se desliza si no cabe.
  scroll: { flexGrow: 0 },
  contenido: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl, gap: Espacios.m },
  chips: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  fecha: { marginLeft: "auto", fontSize: 12 },
  texto: { fontSize: 16, lineHeight: 24 },
  respuesta: { borderRadius: Radios.tarjeta, padding: Espacios.m, gap: Espacios.xs },
  tituloRespuesta: { fontSize: 12, fontWeight: "700" },
});
