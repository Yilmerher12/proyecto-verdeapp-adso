import { useState } from "react";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { esImagen, urlDeArchivo } from "@/api/archivos";
import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { HojaConsulta } from "@/components/HojaConsulta";
import { ListaPaginada } from "@/components/ListaPaginada";
import { tonoDeEstadoSoporte } from "@/components/tonos-de-chip";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

type NovedadEnviada = components["schemas"]["NovedadEnviadaResponse"];
type Pagina = components["schemas"]["PaginaDeNovedadesEnviadasResponse"];

// ¿Qué? «Mis novedades»: lo que la persona le envió al equipo de VerdeApp, en filas cortas que abren su detalle.
//       Va paginado con scroll infinito.
// ¿Para qué? Es `MisNovedadesEnviadas` de la web. La persona sabe si su consulta se vio y qué le contestaron.
// ¿Impacto? El estado lleva color Y texto: el color no es la única señal. La lista se pide al montarse, así que volver
//           después de enviar ya trae la consulta nueva.
const pedirNovedades = async (limit: number, offset: number) => {
  const { data } = await api.get<Pagina>("/api/v1/novedades-enviadas/mias", {
    params: { limit, offset },
  });
  return data;
};

export function MisNovedades() {
  const { t } = useTranslation();
  // La consulta se conserva al cerrar para que la hoja no baje vacía.
  const [elegida, setElegida] = useState<NovedadEnviada | null>(null);
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <ListaPaginada<NovedadEnviada>
        agrupada
        clave="mias"
        keyExtractor={(n) => n.id}
        pedir={pedirNovedades}
        renderItem={({ item }) => (
          <FilaEnviada
            novedad={item}
            alAbrir={() => {
              setElegida(item);
              setAbierta(true);
            }}
          />
        )}
        vacio={{ titulo: t("soporte.vaciaTitulo"), mensaje: t("soporte.vaciaMensaje") }}
      />
      <HojaConsulta consulta={elegida} visible={abierta} alCerrar={() => setAbierta(false)} />
    </>
  );
}

// ¿Qué? El color del punto y de la palabra del estado: los mismos tonos de los chips (ámbar, azul y verde).
const COLOR_DE_ESTADO = { aviso: "warning", info: "info", exito: "exito" } as const;

// ¿Qué? Una fila: dos líneas del texto, el estado con punto y palabra, la fecha y la miniatura. Toda la fila es el botón:
//       la foto se amplía en el detalle.
function FilaEnviada({ novedad: n, alAbrir }: { novedad: NovedadEnviada; alAbrir: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const estado = t(`soporte.estado.${n.estado}`, { defaultValue: n.estado });
  const fecha = formatearFecha(n.created_at);
  const foto = esImagen(n.url_imagen) ? urlDeArchivo(n.url_imagen) : null;
  const tono = tonoDeEstadoSoporte(n.estado);
  const color = tono in COLOR_DE_ESTADO ? theme[COLOR_DE_ESTADO[tono as "info"]] : theme.textMuted;

  return (
    <Pressable
      accessibilityLabel={`${estado}. ${fecha}. ${n.texto}`}
      accessibilityRole="button"
      onPress={alAbrir}
      style={styles.fila}
    >
      <View style={styles.contenido}>
        <Text numberOfLines={2} style={{ color: theme.text, fontSize: 15 }}>
          {n.texto}
        </Text>
        <View style={styles.pie}>
          <View style={[styles.punto, { backgroundColor: color }]} />
          <Text style={[styles.estado, { color }]}>{estado}</Text>
          <Text style={[styles.fecha, { color: theme.textMuted }]}>· {fecha}</Text>
        </View>
      </View>
      {foto ? (
        <Image
          accessibilityElementsHidden
          contentFit="cover"
          source={{ uri: foto }}
          style={[styles.foto, { backgroundColor: theme.inset }]}
          testID="miniatura-consulta"
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  contenido: { flex: 1, gap: 6 },
  pie: { flexDirection: "row", alignItems: "center", gap: 6 },
  punto: { width: 8, height: 8, borderRadius: 4 },
  estado: { fontSize: 13, fontWeight: "700" },
  fecha: { fontSize: 13 },
  foto: { width: 52, height: 52, borderRadius: 10 },
});
