import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { abrirVideo } from "@/api/abrir-archivo";
import { urlDeArchivo } from "@/api/archivos";
import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { enlaceDeVideo } from "@/api/youtube";
import { ListaPaginada } from "@/components/ListaPaginada";
import { formatearFecha } from "@/fechas/formato";
import { useAbrirImagen } from "@/components/VisorDeImagen";
import { useTheme } from "@/hooks/use-theme";

type Novedad = components["schemas"]["NovedadResponse"];
type Pagina = components["schemas"]["PaginaDeNovedadesResponse"];

async function pedirNovedades(limit: number, offset: number) {
  const { data } = await api.get<Pagina>("/api/v1/novedades/feed", { params: { limit, offset } });
  return data;
}

// ¿Qué? La tarjeta de un aviso del sistema: a quién va dirigido, «Editado», la fecha, el texto (se expande al tocar) y, si tiene,
//       «Ver adjunto» y «Ver video».
// ¿Para qué? Es el aviso de la pestaña «Avisos del sistema» de la web. El texto largo se recorta a cuatro líneas y se despliega con
//           un toque, como el `TextoRecortable` de la web.
// ¿Impacto? «Ver adjunto» solo aparece con una ruta segura (`urlDeArchivo`) y «Ver video» solo con un enlace de YouTube válido
//           (`enlaceDeVideo`). Los botones miden 44 px.
function TarjetaNovedad({ novedad }: { novedad: Novedad }) {
  const theme = useTheme();
  const abrirImagen = useAbrirImagen();
  const { t } = useTranslation();
  const [abierta, setAbierta] = useState(false);
  const hayAdjunto = urlDeArchivo(novedad.url_adjunto) !== null;
  const hayVideo = enlaceDeVideo(novedad.url_video) !== null;
  return (
    <View style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.fila}>
        <View style={[styles.alcance, { backgroundColor: theme.inset }]}>
          <Text style={[styles.menor, { color: theme.text, fontWeight: "600" }]}>
            {t(`novedades.alcances.${novedad.alcance}`)}
          </Text>
        </View>
        {novedad.editado ? (
          <Text style={[styles.menor, { color: theme.textMuted, fontStyle: "italic" }]}>
            {t("comunicados.editedBadge")}
          </Text>
        ) : null}
        <Text style={[styles.menor, styles.fecha, { color: theme.textMuted }]}>
          {formatearFecha(novedad.created_at)}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        accessibilityHint={t(abierta ? "avisos.tocarParaRecoger" : "avisos.tocarParaVerTodo")}
        onPress={() => setAbierta((v) => !v)}
        style={styles.texto}
      >
        <Text numberOfLines={abierta ? undefined : 4} style={{ color: theme.text }}>
          {novedad.texto}
        </Text>
      </Pressable>
      {hayAdjunto ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void abrirImagen(novedad.url_adjunto)}
          style={[styles.boton, { borderColor: theme.borderControl }]}
        >
          <SymbolView
            name={{ ios: "paperclip", android: "attach_file" }}
            size={18}
            tintColor={theme.link}
          />
          <Text style={{ color: theme.link, fontWeight: "600" }}>
            {t("comunicados.viewAttachment")}
          </Text>
        </Pressable>
      ) : null}
      {hayVideo ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void abrirVideo(novedad.url_video)}
          style={[styles.boton, { borderColor: theme.borderControl }]}
        >
          <SymbolView
            name={{ ios: "play.rectangle", android: "play_circle" }}
            size={18}
            tintColor={theme.link}
          />
          <Text style={{ color: theme.link, fontWeight: "600" }}>{t("avisos.verVideo")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ¿Qué? La lista de avisos del sistema (solo lectura), con scroll infinito.
// ¿Para qué? Es la pestaña «Avisos del sistema» de Avisos del Residente y del Reciclador, y el botón «Novedades» del Administrador de
//           Conjunto la reutilizará sin cambios (issue #799).
// ¿Impacto? `GET /novedades/feed` ya viene paginado (`limit` y `offset`): se piden de a 20. Sin avisos dice «No hay novedades
//           activas por ahora.».
export function ListaNovedades() {
  const { t } = useTranslation();
  return (
    <ListaPaginada<Novedad>
      pedir={pedirNovedades}
      clave="novedades-feed"
      keyExtractor={(n) => n.id_novedad}
      renderItem={({ item }) => (
        <View style={styles.item}>
          <TarjetaNovedad novedad={item} />
        </View>
      )}
      vacio={{ titulo: t("novedades.feed.vacioTitulo"), mensaje: t("novedades.feed.empty") }}
    />
  );
}

const styles = StyleSheet.create({
  item: { paddingHorizontal: 16, paddingTop: 12 },
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  alcance: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  menor: { fontSize: 12 },
  fecha: { marginLeft: "auto" },
  texto: { minHeight: 44, justifyContent: "center" },
  boton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
});
