import { ScrollView, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";
import { SquarePlay } from "lucide-react-native";

import { abrirVideo } from "@/api/abrir-archivo";
import type { components } from "@/api/esquema-api";
import { enlaceDeVideo } from "@/api/youtube";
import { Boton } from "@/components/Boton";
import { HojaInferior } from "@/components/HojaInferior";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { TarjetaDeDetalles } from "@/components/TarjetaDeDetalles";
import { VisorDeImagenProvider } from "@/components/VisorDeImagen";
import { Espacios } from "@/constants/theme";
import { formatearDiaMes, formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

type Novedad = components["schemas"]["NovedadResponse"];

// ¿Qué? La novedad completa en una hoja que sube desde abajo: texto, «Editado», imagen o adjunto, «Ver video en YouTube» y
//       «Detalles» (para quién, publicado y vence) (issue #908).
// ¿Para qué? La hoja mide lo que mide su contenido: un aviso corto ocupa poco y uno largo se desliza por dentro. Se prefirió a
//           una pantalla completa, que con un aviso corto quedaba casi vacía.
// ¿Impacto? Lleva su propio `VisorDeImagenProvider`: la hoja es un `Modal` y el visor de la app quedaría por detrás (en iPhone
//           no se abriría). `novedad` sigue puesta mientras la hoja baja, para que no se vacíe durante la animación.
export function HojaNovedad({
  novedad,
  visible,
  alCerrar,
}: {
  novedad: Novedad | null;
  visible: boolean;
  alCerrar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <HojaInferior alCerrar={alCerrar} visible={visible}>
      {novedad ? (
        <VisorDeImagenProvider>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.contenido}>
            <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
              {t("novedades.feed.novedad")}
            </Text>
            {novedad.editado ? (
              <Text style={[styles.editado, { color: theme.textMuted }]}>
                {t("comunicados.editedBadge")}
              </Text>
            ) : null}
            <Text selectable style={[styles.texto, { color: theme.text }]}>
              {novedad.texto}
            </Text>
            <MiniaturaImagen ruta={novedad.url_adjunto} />
            {enlaceDeVideo(novedad.url_video) !== null ? (
              <Boton
                etiqueta={t("avisos.verVideoYoutube")}
                icono={SquarePlay}
                variante="secundario"
                alPresionar={() => void abrirVideo(novedad.url_video)}
              />
            ) : null}
            <TarjetaDeDetalles
              titulo={t("comunicados.admin.detalle.titulo")}
              filas={[
                [t("comunicados.admin.detalle.para"), t(`novedades.alcances.${novedad.alcance}`)],
                [t("comunicados.detalle.publicado"), formatearFecha(novedad.created_at)],
                [
                  t("comunicados.admin.detalle.vence"),
                  formatearDiaMes(novedad.fecha_expiracion.slice(0, 10)),
                ],
              ]}
            />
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
  titulo: { fontSize: 18, fontWeight: "700" },
  editado: { fontSize: 12, fontStyle: "italic" },
  texto: { fontSize: 16, lineHeight: 24 },
});
