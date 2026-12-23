import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { FilaNotificacion } from "@/components/FilaNotificacion";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { useSesion } from "@/auth/SesionProvider";
import { Pantalla } from "@/components/Pantalla";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useNotificaciones, type Notificacion } from "@/hooks/use-notificaciones";
import { useTheme } from "@/hooks/use-theme";
import { rutaDeNotificacion } from "@/notificaciones/ruta";

// ¿Qué? Pantalla «Notificaciones» (la abre la campana del encabezado): las últimas 30 notificaciones de la persona,
//       las nuevas con un punto verde.
// ¿Para qué? Es la lista de notificaciones de la web (NotificationBell y NotificationFeed) en una pantalla propia,
//           común a los cuatro roles. Tocar una la marca como leída.
// ¿Impacto? El backend no pagina esta lista (devuelve las últimas 30). Si no se puede marcar como leída, se avisa y la
//           fila vuelve a «Nueva». Si el aviso tiene una pantalla propia (ver notificaciones/ruta.ts), tocarlo lleva
//           ahí sin esperar a la respuesta del servidor. «Marcar todas como leídas» (verde) y «Borrar leídas» (rojo)
//           van como texto arriba de la lista. La ventana de borrar dice cuántas son solo si la app las tiene todas; si el servidor
//           llegó a su tope de 30, avisa que también se borran las más antiguas.
export default function Notificaciones() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { perfil } = useSesion();
  const lista = useNotificaciones();
  const [aviso, setAviso] = useState<string | null>(null);

  async function tocar(n: Notificacion) {
    setAviso(null);
    const ruta = perfil ? rutaDeNotificacion(n.tipo, perfil.role_id, n.id_referencia) : null;
    // ¿Qué? Con destino se navega de una vez y el marcado queda en segundo plano; sin destino se espera para poder
    //       avisar si falló, porque la persona se queda en esta pantalla.
    const marcado = n.leida ? Promise.resolve(true) : lista.marcarLeida(n.id);
    if (ruta) {
      router.push(ruta);
      return;
    }
    if (!(await marcado)) setAviso(t("notificaciones.errorAlMarcar"));
  }

  async function marcarTodas() {
    setAviso(null);
    if (!(await lista.marcarTodasLeidas())) setAviso(t("common.actionError"));
  }

  const cuantasLeidas = lista.items.filter((n) => n.leida).length;

  // ¿Qué? Borrar quita las leídas de la lista y no se puede deshacer: siempre pide confirmación.
  const { pedirConfirmacion, ventana } = useConfirmar();
  const confirmarLimpieza = () =>
    pedirConfirmacion({
      titulo: lista.completa
        ? t("notificaciones.limpiarTitulo", { count: cuantasLeidas })
        : t("notificaciones.limpiarTituloSinNumero"),
      mensaje: t(`notificaciones.${lista.completa ? "limpiarMensaje" : "limpiarMensajeAntiguas"}`),
      confirmar: t("notificaciones.limpiarConfirmar"),
      alConfirmar: () => {
        setAviso(null);
        void lista.limpiarLeidas().then((ok) => {
          if (!ok) setAviso(t("common.actionError"));
        });
      },
    });

  const hayNuevas = lista.items.some((n) => !n.leida);
  const hayLeidas = cuantasLeidas > 0;

  if (lista.estado === "cargando") {
    return (
      <Pantalla>
        <EsqueletoLista />
      </Pantalla>
    );
  }
  if (lista.estado === "error") {
    return (
      <Pantalla>
        <EstadoDeError error={lista.error} alReintentar={lista.reintentar} />
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      {lista.items.length > 0 && (
        <View style={[styles.acciones, { backgroundColor: theme.inset }]}>
          <BotonDeAccion
            activo={hayNuevas}
            alTocar={() => void marcarTodas()}
            color={theme.link}
            texto={t("notificaciones.marcarTodas")}
          />
          <BotonDeAccion
            activo={hayLeidas}
            alTocar={confirmarLimpieza}
            color={theme.error}
            texto={t("notificaciones.limpiarLeidas")}
          />
        </View>
      )}
      {!!aviso && (
        <Text accessibilityRole="alert" style={[styles.aviso, { color: theme.error }]}>
          {aviso}
        </Text>
      )}
      <FlatList
        contentContainerStyle={styles.contenido}
        data={lista.items}
        keyExtractor={(n) => n.id}
        ListEmptyComponent={
          <EstadoVacio
            titulo={t("notificaciones.vaciaTitulo")}
            mensaje={t("notificaciones.vaciaMensaje")}
          />
        }
        refreshControl={
          <RefreshControl onRefresh={() => void lista.recargar()} refreshing={lista.recargando} />
        }
        renderItem={({ item }) => (
          <FilaNotificacion
            alTocar={() => void tocar(item)}
            notificacion={item}
            tieneDestino={
              !!perfil && rutaDeNotificacion(item.tipo, perfil.role_id, item.id_referencia) !== null
            }
          />
        )}
        style={{ backgroundColor: theme.inset }}
      />
      {ventana}
    </Pantalla>
  );
}

// ¿Qué? Una acción de la fila, como texto de color y sin borde (issue #906). Apagada si no hay nada que hacer.
function BotonDeAccion({
  texto,
  color,
  activo,
  alTocar,
}: {
  texto: string;
  color: string;
  activo: boolean;
  alTocar: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !activo }}
      disabled={!activo}
      onPress={alTocar}
      style={[styles.botonAccion, { opacity: activo ? 1 : 0.4 }]}
    >
      <Text style={{ color, fontWeight: "700" }}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 10, flexGrow: 1 },
  acciones: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: 16,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  botonAccion: { minHeight: 44, justifyContent: "center" },
  aviso: { paddingHorizontal: 16, paddingTop: 12 },
});
