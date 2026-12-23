import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { Comunicado } from "@/comunicados/organizar";
import { EtiquetaTipo } from "@/components/EtiquetaTipo";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { Tarjeta } from "@/components/Tarjeta";
import { TarjetaDeDetalles } from "@/components/TarjetaDeDetalles";
import { useSesion } from "@/auth/SesionProvider";
import { Espacios } from "@/constants/theme";
import { formatearDiaMes, formatearFecha } from "@/fechas/formato";
import { useComunicados } from "@/hooks/use-comunicados";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El comunicado completo en dos tarjetas: el aviso (tipo, texto, imagen) y «Detalles» (publicado, vence, fecha del evento
//       en una convocatoria y, para el Reciclador, el conjunto) (issue #907).
// ¿Para qué? Que se sepa hasta cuándo vale el aviso. Se busca por `id` entre los comunicados activos, así también sirve si
//           llegara por una notificación.
// ¿Impacto? Si el comunicado ya no está (venció o lo quitaron) dice que no está disponible. «Ver adjunto» solo aparece si la
//           ruta es segura (`urlDeArchivo`). El evento no tiene hora: el servidor solo guarda el día. El texto se puede copiar.
export function DetalleComunicado({ id }: { id: string }) {
  const { t } = useTranslation();
  const { cargando, comunicados, error, recargar } = useComunicados();

  if (cargando) return <EsqueletoLista filas={3} />;
  if (error) return <EstadoDeError error={error} alReintentar={recargar} />;

  const comunicado = comunicados.find((c) => c.id_comunicado === id);
  if (!comunicado) {
    return (
      <EstadoVacio
        titulo={t("comunicados.detalle.noDisponibleTitulo")}
        mensaje={t("comunicados.detalle.noDisponibleMensaje")}
      />
    );
  }
  return <Contenido comunicado={comunicado} />;
}

function Contenido({ comunicado: c }: { comunicado: Comunicado }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil } = useSesion();
  const filas = [
    ...(perfil?.role_id === 3
      ? [[t("comunicados.admin.detalle.conjunto"), c.nombre_conjunto]]
      : []),
    [t("comunicados.detalle.publicado"), formatearFecha(c.created_at)],
    [t("comunicados.admin.detalle.vence"), formatearDiaMes(c.fecha_expiracion.slice(0, 10))],
    ...(c.tipo === "CONVOCATORIA" && c.fecha_evento
      ? [[t("comunicados.admin.detalle.evento"), formatearDiaMes(c.fecha_evento)]]
      : []),
  ];
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Tarjeta>
        <View style={styles.fila}>
          <EtiquetaTipo tipo={c.tipo} />
          {c.editado ? (
            <Text style={[styles.editado, { color: theme.textMuted }]}>
              {t("comunicados.editedBadge")}
            </Text>
          ) : null}
        </View>
        <Text selectable style={[styles.texto, { color: theme.text }]}>
          {c.texto}
        </Text>
        <MiniaturaImagen ruta={c.url_adjunto} />
      </Tarjeta>

      <TarjetaDeDetalles titulo={t("comunicados.admin.detalle.titulo")} filas={filas} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.m },
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: Espacios.s },
  editado: { fontSize: 12, fontStyle: "italic" },
  texto: { fontSize: 16, lineHeight: 24 },
});
