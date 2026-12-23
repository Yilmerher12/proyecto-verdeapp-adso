import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Megaphone } from "lucide-react-native";

import { esImagen, urlDeArchivo } from "@/api/archivos";
import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { enlaceDeVideo } from "@/api/youtube";
import { CirculoIcono } from "@/components/CirculoIcono";
import { HojaNovedad } from "@/components/HojaNovedad";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Tarjeta } from "@/components/Tarjeta";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

type Novedad = components["schemas"]["NovedadResponse"];
type Pagina = components["schemas"]["PaginaDeNovedadesResponse"];

async function pedirNovedades(limit: number, offset: number) {
  const { data } = await api.get<Pagina>("/api/v1/novedades/feed", { params: { limit, offset } });
  return data;
}

// ¿Qué? Qué trae la novedad además del texto, o `null`. Solo cuenta lo que se puede abrir de forma segura.
function queTrae({ url_adjunto, url_video }: Novedad) {
  const adjunto = urlDeArchivo(url_adjunto) !== null;
  const imagen = adjunto && esImagen(url_adjunto);
  const video = enlaceDeVideo(url_video) !== null;
  if (imagen && video) return "traeImagenYVideo";
  if (imagen) return "traeImagen";
  if (adjunto && video) return "traeArchivoYVideo";
  if (adjunto) return "traeArchivo";
  return video ? "traeVideo" : null;
}

// ¿Qué? La tarjeta de una novedad: «Novedad», la fecha, tres líneas del texto y una línea gris si trae imagen, archivo o video.
//       Toda la tarjeta abre la hoja con el aviso completo (issue #908).
// ¿Para qué? Se ve como la de un comunicado, con el ícono en un círculo.
function TarjetaNovedad({ novedad, alAbrir }: { novedad: Novedad; alAbrir: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const titulo = t("novedades.feed.novedad");
  const fecha = formatearFecha(novedad.created_at);
  const clave = queTrae(novedad);
  const trae = clave ? t(`novedades.feed.${clave}`) : null;
  return (
    <Tarjeta
      accesibilidad={[titulo, fecha, novedad.texto, trae].filter(Boolean).join(", ")}
      alPresionar={alAbrir}
      estilo={styles.tarjeta}
    >
      <CirculoIcono icono={Megaphone} fondo={theme.exitoSoft} color={theme.onExitoSoft} />
      <View style={styles.contenido}>
        <View style={styles.fila}>
          <Text style={[styles.titulo, { color: theme.text }]}>{titulo}</Text>
          <Text style={[styles.menor, { color: theme.textMuted }]}>{fecha}</Text>
        </View>
        <Text numberOfLines={3} style={{ color: theme.text }}>
          {novedad.texto}
        </Text>
        {trae ? <Text style={[styles.menor, { color: theme.textMuted }]}>{trae}</Text> : null}
      </View>
    </Tarjeta>
  );
}

// ¿Qué? La lista de avisos del sistema (solo lectura), con scroll infinito, y la hoja de la novedad que se toca.
// ¿Para qué? Es la pestaña «Avisos del sistema» de Avisos del Residente y del Reciclador, y «Novedades» del Administrador de
//           Conjunto.
// ¿Impacto? `GET /novedades/feed` ya viene paginado (`limit` y `offset`): se piden de a 20. La lista vacía explica que las
//           vencidas se quitan solas.
export function ListaNovedades() {
  const { t } = useTranslation();
  // La novedad se conserva al cerrar para que la hoja no baje vacía.
  const [elegida, setElegida] = useState<Novedad | null>(null);
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <ListaPaginada<Novedad>
        pedir={pedirNovedades}
        clave="novedades-feed"
        keyExtractor={(n) => n.id_novedad}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <TarjetaNovedad
              novedad={item}
              alAbrir={() => {
                setElegida(item);
                setAbierta(true);
              }}
            />
          </View>
        )}
        vacio={{ titulo: t("novedades.feed.vacioTitulo"), mensaje: t("novedades.feed.empty") }}
      />
      <HojaNovedad novedad={elegida} visible={abierta} alCerrar={() => setAbierta(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  item: { paddingHorizontal: 16, paddingTop: 12 },
  tarjeta: { flexDirection: "row", gap: 12, padding: 12, minHeight: 64 },
  contenido: { flex: 1, gap: 4 },
  fila: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  titulo: { fontSize: 13, fontWeight: "700" },
  menor: { fontSize: 12 },
});
