import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { ListaPaginada } from "@/components/ListaPaginada";
import { Chip } from "@/components/Chip";
import { tonoDeEstadoSoporte, tonoDePrioridad } from "@/components/tonos-de-chip";
import { useTheme } from "@/hooks/use-theme";
import { formatearFecha } from "@/fechas/formato";

type NovedadEnviada = components["schemas"]["NovedadEnviadaResponse"];
type Pagina = components["schemas"]["PaginaDeNovedadesEnviadasResponse"];

// ¿Qué? «Mis novedades»: lo que la persona le envió al equipo de VerdeApp, con su estado (Enviada, En revisión,
//       Resuelta), su prioridad y la respuesta cuando la hay. Va paginado con scroll infinito.
// ¿Para qué? Es `MisNovedadesEnviadas` de la web. La persona sabe si su consulta se vio y qué le contestaron.
// ¿Impacto? El estado y la prioridad llevan color Y texto: el color no es la única señal. `version` cambia cuando se
//           envía una consulta nueva y hace que la lista se pida de nuevo desde el principio.
const pedirNovedades = async (limit: number, offset: number) => {
  const { data } = await api.get<Pagina>("/api/v1/novedades-enviadas/mias", {
    params: { limit, offset },
  });
  return data;
};

export function MisNovedades({ version }: { version: number }) {
  const { t } = useTranslation();
  return (
    <ListaPaginada<NovedadEnviada>
      clave={`mias-${version}`}
      keyExtractor={(n) => n.id}
      pedir={pedirNovedades}
      renderItem={({ item }) => <Tarjeta novedad={item} />}
      vacio={{ titulo: t("soporte.vaciaTitulo"), mensaje: t("soporte.vaciaMensaje") }}
    />
  );
}

function Tarjeta({ novedad: n }: { novedad: NovedadEnviada }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const estado = t(`soporte.estado.${n.estado}`, { defaultValue: n.estado });
  const prioridad = t(`soporte.prioridad.${n.prioridad}`, { defaultValue: n.prioridad });

  return (
    <View style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {/* ¿Qué? Solo la cabecera y el texto se leen juntos. ¿Para qué? Un grupo accesible esconde sus hijos al lector de pantalla:
          la foto va fuera para que se pueda tocar y ampliar. */}
      <View
        accessible
        accessibilityLabel={`${estado}. ${prioridad}. ${formatearFecha(n.created_at)}. ${n.texto}`}
        style={styles.grupo}
      >
        <View style={styles.cabecera}>
          <Chip texto={estado} tono={tonoDeEstadoSoporte(n.estado)} />
          <Chip texto={prioridad} tono={tonoDePrioridad(n.prioridad)} />
          <Text style={[styles.fecha, { color: theme.textMuted }]}>
            {formatearFecha(n.created_at)}
          </Text>
        </View>
        <Text style={{ color: theme.text, fontSize: 15 }}>{n.texto}</Text>
      </View>
      <MiniaturaImagen estilo={styles.zonaFoto} estiloImagen={styles.foto} ruta={n.url_imagen} />
      {!!n.respuesta && (
        <View style={[styles.respuesta, { backgroundColor: theme.inset }]}>
          <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: "700" }}>
            {t("soporte.respuestaTitulo", {
              fecha: formatearFecha(n.respondida_at ?? n.created_at),
            })}
          </Text>
          <Text style={{ color: theme.text, fontSize: 15 }}>{n.respuesta}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
  },
  cabecera: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  fecha: { marginLeft: "auto", fontSize: 12 },
  grupo: { gap: 8 },
  // ¿Qué? La zona que se toca mide lo mismo que la foto. ¿Para qué? Sin esto el botón ocupa todo el ancho de la tarjeta y la
  //       foto se abre también al tocar el espacio vacío a su lado.
  zonaFoto: { alignSelf: "flex-start" },
  foto: { width: 80, height: 80 },
  respuesta: { borderRadius: 12, padding: 10, gap: 4 },
});
