import { useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { useNotificaciones, type Notificacion } from "@/hooks/use-notificaciones";
import { useTheme } from "@/hooks/use-theme";
import { tiempoRelativo } from "@/notificaciones/tiempo";

// ¿Qué? Pantalla «Notificaciones» (la abre la campana del encabezado): las últimas 30 notificaciones de la persona,
//       las nuevas marcadas con «Nueva».
// ¿Para qué? Es la lista de notificaciones de la web (NotificationBell y NotificationFeed) en una pantalla propia,
//           común a los cuatro roles. Tocar una la marca como leída.
// ¿Impacto? El backend no pagina esta lista (devuelve las últimas 30). Si no se puede marcar como leída, se avisa y la
//           fila vuelve a «Nueva». Llevar a la pantalla de cada tipo y «Marcar todas leídas» llegan en los siguientes
//           pasos del issue.
export default function Notificaciones() {
  const theme = useTheme();
  const { t } = useTranslation();
  const lista = useNotificaciones();
  const [falloAlMarcar, setFalloAlMarcar] = useState(false);

  async function tocar(n: Notificacion) {
    setFalloAlMarcar(false);
    if (!n.leida && !(await lista.marcarLeida(n.id))) setFalloAlMarcar(true);
  }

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
      {falloAlMarcar && (
        <Text accessibilityRole="alert" style={[styles.aviso, { color: theme.error }]}>
          {t("notificaciones.errorAlMarcar")}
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
        renderItem={({ item }) => <Fila notificacion={item} alTocar={() => void tocar(item)} />}
        style={{ backgroundColor: theme.background }}
      />
    </Pantalla>
  );
}

function Fila({ notificacion: n, alTocar }: { notificacion: Notificacion; alTocar: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const tiempo = tiempoRelativo(n.created_at, t);
  const detalle = [n.nombre_conjunto, tiempo].filter(Boolean).join(" · ");

  return (
    <Pressable
      accessibilityHint={n.leida ? undefined : t("notificaciones.pistaMarcarLeida")}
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
      <Text style={{ color: n.leida ? theme.textMuted : theme.text, fontSize: 15 }}>
        {n.mensaje}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 10, flexGrow: 1 },
  aviso: { paddingHorizontal: 16, paddingTop: 12 },
  fila: { borderRadius: 12, padding: 14, gap: 6, minHeight: 64 },
  cabecera: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
});
