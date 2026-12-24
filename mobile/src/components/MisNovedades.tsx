import { useState } from "react";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { esImagen, urlDeArchivo } from "@/api/archivos";
import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { Chip } from "@/components/Chip";
import { HojaConsulta } from "@/components/HojaConsulta";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Tarjeta } from "@/components/Tarjeta";
import { tonoDeEstadoSoporte } from "@/components/tonos-de-chip";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

type NovedadEnviada = components["schemas"]["NovedadEnviadaResponse"];
type Pagina = components["schemas"]["PaginaDeNovedadesEnviadasResponse"];

// ¿Qué? «Mis novedades»: lo que la persona le envió al equipo de VerdeApp, en tarjetas cortas que abren su detalle.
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
        clave="mias"
        keyExtractor={(n) => n.id}
        pedir={pedirNovedades}
        renderItem={({ item }) => (
          <TarjetaEnviada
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

// ¿Qué? Estado, fecha, dos líneas del texto y la miniatura. Toda la tarjeta es el botón: la foto se amplía en el detalle.
function TarjetaEnviada({ novedad: n, alAbrir }: { novedad: NovedadEnviada; alAbrir: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const estado = t(`soporte.estado.${n.estado}`, { defaultValue: n.estado });
  const fecha = formatearFecha(n.created_at);
  const foto = esImagen(n.url_imagen) ? urlDeArchivo(n.url_imagen) : null;

  return (
    <Tarjeta
      accesibilidad={`${estado}. ${fecha}. ${n.texto}`}
      alPresionar={alAbrir}
      estilo={styles.tarjeta}
    >
      <View style={styles.contenido}>
        <View style={styles.cabecera}>
          <Chip texto={estado} tono={tonoDeEstadoSoporte(n.estado)} />
          <Text style={[styles.fecha, { color: theme.textMuted }]}>{fecha}</Text>
        </View>
        <Text numberOfLines={2} style={{ color: theme.text, fontSize: 15 }}>
          {n.texto}
        </Text>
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
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { flexDirection: "row", gap: 12, padding: 14, marginHorizontal: 16, marginTop: 10 },
  contenido: { flex: 1, gap: 8 },
  cabecera: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  fecha: { fontSize: 12 },
  foto: { width: 64, height: 64, borderRadius: 12 },
});
