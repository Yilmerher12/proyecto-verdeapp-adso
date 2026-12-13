import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { useSesion } from "@/auth/SesionProvider";
import { Pantalla } from "@/components/Pantalla";
import { useNotificaciones, type Notificacion } from "@/hooks/use-notificaciones";
import { useTheme } from "@/hooks/use-theme";
import { rutaDeNotificacion } from "@/notificaciones/ruta";
import { tiempoRelativo } from "@/notificaciones/tiempo";

// ¿Qué? Pantalla «Notificaciones» (la abre la campana del encabezado): las últimas 30 notificaciones de la persona,
//       las nuevas marcadas con «Nueva».
// ¿Para qué? Es la lista de notificaciones de la web (NotificationBell y NotificationFeed) en una pantalla propia,
//           común a los cuatro roles. Tocar una la marca como leída.
// ¿Impacto? El backend no pagina esta lista (devuelve las últimas 30). Si no se puede marcar como leída, se avisa y la
//           fila vuelve a «Nueva». Si el aviso tiene una pantalla propia (ver notificaciones/ruta.ts), tocarlo lleva
//           ahí sin esperar a la respuesta del servidor. «Marcar todas leídas» y «Limpiar leídas» van arriba de la lista.
export default function Notificaciones() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { perfil } = useSesion();
  const lista = useNotificaciones();
  const [aviso, setAviso] = useState<string | null>(null);

  async function tocar(n: Notificacion) {
    setAviso(null);
    const ruta = perfil ? rutaDeNotificacion(n.tipo, perfil.role_id) : null;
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

  // ¿Qué? Limpiar quita las leídas de la lista y no se puede deshacer: siempre pide confirmación.
  const confirmarLimpieza = () =>
    Alert.alert(t("notificaciones.limpiarTitulo"), t("notificaciones.limpiarMensaje"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("notificaciones.limpiarConfirmar"),
        style: "destructive",
        onPress: () => {
          setAviso(null);
          void lista.limpiarLeidas().then((ok) => {
            if (!ok) setAviso(t("common.actionError"));
          });
        },
      },
    ]);

  const hayNuevas = lista.items.some((n) => !n.leida);
  const hayLeidas = lista.items.some((n) => n.leida);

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
        <View style={[styles.acciones, { backgroundColor: theme.background }]}>
          <BotonDeAccion
            activo={hayNuevas}
            alTocar={() => void marcarTodas()}
            texto={t("notificaciones.marcarTodas")}
          />
          <BotonDeAccion
            activo={hayLeidas}
            alTocar={confirmarLimpieza}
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
        refreshControl={<RefreshControl onRefresh={lista.recargar} refreshing={lista.recargando} />}
        renderItem={({ item }) => (
          <Fila
            alTocar={() => void tocar(item)}
            notificacion={item}
            tieneDestino={!!perfil && rutaDeNotificacion(item.tipo, perfil.role_id) !== null}
          />
        )}
        style={{ backgroundColor: theme.background }}
      />
    </Pantalla>
  );
}

function BotonDeAccion({
  texto,
  activo,
  alTocar,
}: {
  texto: string;
  activo: boolean;
  alTocar: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !activo }}
      disabled={!activo}
      onPress={alTocar}
      style={[
        styles.botonAccion,
        {
          backgroundColor: theme.inset,
          borderColor: theme.borderControl,
          opacity: activo ? 1 : 0.5,
        },
      ]}
    >
      <Text style={{ color: theme.text, fontWeight: "600" }}>{texto}</Text>
    </Pressable>
  );
}

function Fila({
  notificacion: n,
  alTocar,
  tieneDestino,
}: {
  notificacion: Notificacion;
  alTocar: () => void;
  tieneDestino: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const tiempo = tiempoRelativo(n.created_at, t);
  const detalle = [n.nombre_conjunto, tiempo].filter(Boolean).join(" · ");

  return (
    <Pressable
      accessibilityHint={
        tieneDestino
          ? t("notificaciones.pistaAbrir")
          : n.leida
            ? undefined
            : t("notificaciones.pistaMarcarLeida")
      }
      accessibilityLabel={`${n.leida ? t("notificaciones.leida") : t("notificaciones.nueva")}. ${n.mensaje}. ${detalle}`}
      accessibilityRole="button"
      onPress={alTocar}
      style={[
        styles.fila,
        {
          backgroundColor: theme.card,
          borderColor: n.leida ? theme.border : theme.accent,
          borderWidth: n.leida ? 1 : 2,
        },
      ]}
    >
      <View style={styles.cabecera}>
        <Text
          style={{ color: n.leida ? theme.textMuted : theme.link, fontWeight: "700", fontSize: 12 }}
        >
          {n.leida ? t("notificaciones.leida") : t("notificaciones.nueva")}
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: 12 }}>{detalle}</Text>
      </View>
      <View style={styles.cuerpo}>
        <Text style={[styles.mensaje, { color: n.leida ? theme.textMuted : theme.text }]}>
          {n.mensaje}
        </Text>
        {tieneDestino && (
          <SymbolView
            name={{ ios: "chevron.right", android: "chevron_right" }}
            size={18}
            tintColor={theme.textMuted}
          />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 10, flexGrow: 1 },
  acciones: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  botonAccion: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  aviso: { paddingHorizontal: 16, paddingTop: 12 },
  fila: { borderRadius: 12, padding: 14, gap: 6, minHeight: 64 },
  cabecera: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  cuerpo: { flexDirection: "row", alignItems: "center", gap: 8 },
  mensaje: { flex: 1, fontSize: 15 },
});
