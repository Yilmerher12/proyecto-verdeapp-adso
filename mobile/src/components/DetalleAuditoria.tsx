import { Image } from "expo-image";
import { isAxiosError } from "axios";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { NIVELES } from "@/desempeno/niveles";
import { formatearFecha } from "@/fechas/formato";
import { useAuditoria, type Auditoria } from "@/hooks/use-auditoria";
import { useAbrirImagen } from "@/components/VisorDeImagen";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una auditoría completa, en su propia pantalla: nivel (ícono, nombre y color), tema, conjunto, fecha, quién la envió, la
//       descripción y las fotos de evidencia.
// ¿Para qué? En «Mis auditorías» cada fila abre su detalle (prototipo del Reciclador, sección 4.3). La fila solo trae lo
//           básico; aquí se ve lo que escribió y las fotos que subió.
// ¿Impacto? Las fotos se arman con `urlDeArchivo` (solo direcciones propias de `/uploads/`) y al tocar una se abre completa en
//           el navegador interno. Una auditoría que no existe o que no es de esa persona (404) dice que no está disponible;
//           cualquier otro fallo ofrece «Reintentar». Cada foto mide más de 44 px y tiene su descripción hablada.
export function DetalleAuditoria({ id }: { id: string }) {
  const { t } = useTranslation();
  const { auditoria, error, recargar } = useAuditoria(id);

  if (error) {
    if (isAxiosError(error) && error.response?.status === 404) {
      return (
        <EstadoVacio
          titulo={t("auditorias.detalle.noDisponibleTitulo")}
          mensaje={t("auditorias.detalle.noDisponibleMensaje")}
        />
      );
    }
    return <EstadoDeError error={error} alReintentar={() => void recargar()} />;
  }
  if (!auditoria) return <EsqueletoLista filas={3} />;
  return <Contenido auditoria={auditoria} />;
}

function Contenido({ auditoria }: { auditoria: Auditoria }) {
  const theme = useTheme();
  const abrirImagen = useAbrirImagen();
  const { t } = useTranslation();
  const nivel = auditoria.nivel_desempeno;
  const rutas = [auditoria.ruta_evidencia, auditoria.ruta_evidencia_2, auditoria.ruta_evidencia_3]
    .map((ruta) => ({ ruta, url: urlDeArchivo(ruta) }))
    .filter((f): f is { ruta: string; url: string } => !!f.ruta && f.url !== null);
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <View
        accessible
        accessibilityLabel={t(`desempeno.niveles.${nivel}`)}
        style={[
          styles.nivel,
          { backgroundColor: theme.inset, borderColor: theme[NIVELES[nivel].relleno] },
        ]}
      >
        <SymbolView name={NIVELES[nivel].icono} size={24} tintColor={theme.text} />
        <Text style={[styles.nivelTexto, { color: theme.text }]}>
          {t(`desempeno.niveles.${nivel}`)}
        </Text>
      </View>
      <Text accessibilityRole="header" style={[styles.tema, { color: theme.text }]}>
        {auditoria.tema_educativo}
      </Text>
      <Text style={{ color: theme.textMuted }}>
        {auditoria.nombre_conjunto} · {formatearFecha(auditoria.created_at)}
      </Text>

      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("auditorias.detalle.descripcionTitulo")}
      </Text>
      <Text selectable style={{ color: theme.text, fontSize: 16, lineHeight: 24 }}>
        {auditoria.descripcion?.trim() || t("auditorias.detalle.sinDescripcion")}
      </Text>

      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("auditorias.detalle.fotosTitulo")}
      </Text>
      {rutas.length === 0 ? (
        <Text style={{ color: theme.textMuted }}>{t("auditorias.detalle.sinFotos")}</Text>
      ) : (
        rutas.map((foto, i) => (
          <Pressable
            key={foto.ruta}
            accessibilityRole="button"
            accessibilityLabel={t("auditorias.detalle.fotoAria", { n: i + 1 })}
            onPress={() => void abrirImagen(foto.ruta)}
          >
            <Image
              source={{ uri: foto.url }}
              contentFit="cover"
              style={[styles.foto, { backgroundColor: theme.inset }]}
            />
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  nivel: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    borderWidth: 2,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  nivelTexto: { fontSize: 16, fontWeight: "700" },
  tema: { fontSize: 22, fontWeight: "700" },
  titulo: { fontSize: 17, fontWeight: "700", marginTop: 8 },
  foto: { width: "100%", aspectRatio: 4 / 3, borderRadius: 12 },
});
